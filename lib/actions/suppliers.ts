"use server";

import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { getEnvString } from "@/lib/db";
import { runSupplierImport } from "@/lib/import/supplier-import";

const MAX_FEED_BYTES = 8 * 1024 * 1024;

function allowedFeedUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return true;
    if (
      process.env.NODE_ENV !== "production" &&
      (url.hostname === "127.0.0.1" || url.hostname === "localhost")
    ) {
      return true;
    }
    // A data URL is useful for local smoke tests and never available in production.
    return process.env.NODE_ENV !== "production" && url.protocol === "data:";
  } catch {
    return false;
  }
}

/**
 * Admin-only pull import from an authorised supplier endpoint.
 * Credentials and the rights attestation live in environment secrets, never in
 * the database or the browser.
 */
export async function importSupplierFeedAction(): Promise<void> {
  await requireAdmin();

  const [feedUrl, token, rightsConfirmed, configuredName, supplierKey, formatOverride] =
    await Promise.all([
      getEnvString("SUPPLIER_FEED_URL"),
      getEnvString("SUPPLIER_FEED_TOKEN"),
      getEnvString("SUPPLIER_FEED_RIGHTS_CONFIRMED"),
      getEnvString("SUPPLIER_NAME"),
      getEnvString("SUPPLIER_KEY"),
      getEnvString("SUPPLIER_FEED_FORMAT"),
    ]);

  if (!feedUrl) {
    redirect("/admin/suppliers?error=missing-url");
  }
  if (rightsConfirmed.trim().toLowerCase() !== "true") {
    redirect("/admin/suppliers?error=rights");
  }
  if (!allowedFeedUrl(feedUrl)) {
    redirect("/admin/suppliers?error=url");
  }

  let result: Awaited<ReturnType<typeof runSupplierImport>> | null = null;
  let failure = "";

  try {
    const response = await fetch(feedUrl, {
      headers: token ? { authorization: `Bearer ${token}`, accept: "application/json, text/csv" } : {
        accept: "application/json, text/csv",
      },
      signal: AbortSignal.timeout(30_000),
      redirect: "follow",
    });

    if (!response.ok) {
      throw new Error(`Feed request failed with HTTP ${response.status}.`);
    }

    const declaredSize = Number(response.headers.get("content-length") ?? 0);
    if (declaredSize > MAX_FEED_BYTES) {
      throw new Error("Feed is larger than the 8 MB import limit.");
    }

    const payload = await response.text();
    if (new TextEncoder().encode(payload).byteLength > MAX_FEED_BYTES) {
      throw new Error("Feed is larger than the 8 MB import limit.");
    }

    const contentType =
      formatOverride.trim().toLowerCase() === "csv"
        ? "text/csv"
        : formatOverride.trim().toLowerCase() === "json"
          ? "application/json"
          : response.headers.get("content-type") ?? "application/json";

    result = await runSupplierImport({
      payload,
      contentType,
      supplierKey: supplierKey || "primary-supplier",
      fallbackSupplierName: configuredName || "Authorised supplier",
    });
  } catch (error) {
    failure = error instanceof Error ? error.message : "Supplier import failed.";
  }

  if (failure || !result) {
    redirect(`/admin/suppliers?error=import&detail=${encodeURIComponent(failure.slice(0, 300))}`);
  }

  const params = new URLSearchParams({
    imported: "1",
    created: String(result.created),
    updated: String(result.updated),
    skipped: String(result.skipped),
    warnings: String(result.warnings.length),
  });
  redirect(`/admin/suppliers?${params.toString()}`);
}
