import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth";
import { ingestImageFeed, runImageMatchingBatch } from "@/lib/images/service";

export const dynamic = "force-dynamic";

const MAX_FEED_BYTES = 8 * 1024 * 1024;
const MAX_FEED_FILES = 5;
const MAX_TOTAL_BYTES = 24 * 1024 * 1024;

export async function POST(request: Request): Promise<Response> {
  await requireAdmin();

  try {
    const form = await request.formData();
    const sourceId = Number(form.get("sourceId") ?? 0);
    const files = form
      .getAll("feed")
      .filter((value): value is File => value instanceof File && value.size > 0);

    if (!Number.isInteger(sourceId) || sourceId <= 0) {
      throw new Error("Choose an authorised image source.");
    }
    if (files.length === 0) {
      throw new Error("Choose at least one JSON or CSV image feed.");
    }
    if (files.length > MAX_FEED_FILES) {
      throw new Error(`Upload at most ${MAX_FEED_FILES} feed files at a time.`);
    }
    if (files.some((file) => file.size > MAX_FEED_BYTES)) {
      throw new Error("Each image feed must be 8 MB or smaller.");
    }
    if (files.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_BYTES) {
      throw new Error("The combined image feeds must be 24 MB or smaller.");
    }

    let queued = 0;
    let skipped = 0;
    let warnings = 0;
    const productIds = new Set<number>();

    for (const file of files) {
      const payload = await file.text();
      if (new TextEncoder().encode(payload).byteLength > MAX_FEED_BYTES) {
        throw new Error(`${file.name} is larger than the 8 MB limit.`);
      }

      const contentType =
        file.type || (file.name.toLowerCase().endsWith(".csv") ? "text/csv" : "application/json");
      const ingest = await ingestImageFeed({ sourceId, payload, contentType });
      queued += ingest.queued;
      skipped += ingest.skipped;
      warnings += ingest.warnings.length;
      for (const productId of ingest.productIds) productIds.add(productId);
    }

    const batch = await runImageMatchingBatch({
      productIds: Array.from(productIds),
      limit: 25,
      trigger: "image-feed-bulk",
    });

    const params = new URLSearchParams({
      imported: "1",
      queued: String(queued),
      skipped: String(skipped),
      warnings: String(warnings),
      processed: String(batch.processed),
      verified: String(batch.verified),
      review: String(batch.review),
      missing: String(batch.missing),
    });

    return NextResponse.redirect(new URL(`/admin/images?${params.toString()}`, request.url), 303);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The image feed could not be imported.";
    return NextResponse.redirect(
      new URL(`/admin/images?error=${encodeURIComponent(message.slice(0, 300))}`, request.url),
      303,
    );
  }
}
