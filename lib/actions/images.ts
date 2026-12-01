"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import {
  approveImageCandidate,
  bulkApproveExactCandidates,
  createImageSource,
  discoverCatalogImages,
  rejectImageCandidate,
  runImageMatchingBatch,
  scanCatalogImages,
  setImageSourceActive,
  syncIcecatImages,
} from "@/lib/images/service";
import { parseAllowedHosts, isProhibitedHost } from "@/lib/images/processor";
import {
  ICECAT_ALLOWED_HOST,
  ICECAT_ATTRIBUTION,
  ICECAT_LICENSE_NAME,
  ICECAT_LICENSE_URL,
  ICECAT_SOURCE_NAME,
} from "@/lib/images/icecat";

const SOURCE_KINDS = new Set(["manufacturer_feed", "licensed_provider", "approved_database"]);

function fail(message: string): never {
  redirect(`/admin/images?error=${encodeURIComponent(message.slice(0, 300))}`);
}

export async function createImageSourceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const kind = String(formData.get("kind") ?? "");
  const licenseName = String(formData.get("licenseName") ?? "").trim();
  const licenseUrl = String(formData.get("licenseUrl") ?? "").trim();
  const attribution = String(formData.get("attribution") ?? "").trim();
  const allowedHosts = parseAllowedHosts(String(formData.get("allowedHosts") ?? ""));
  const rightsAttested = formData.get("rightsAttested") === "on";

  if (name.length < 2) fail("Enter the authorised source name.");
  if (!SOURCE_KINDS.has(kind)) fail("Choose an authorised source type.");
  if (!licenseName) fail("Record the licence or agreement name.");
  if (licenseUrl && !/^https:\/\//i.test(licenseUrl)) fail("The licence URL must use HTTPS.");
  if (allowedHosts.length === 0) fail("Add at least one approved image host.");
  if (allowedHosts.some(isProhibitedHost)) {
    fail("Ingram Micro image hosts are prohibited.");
  }
  if (!rightsAttested) fail("Confirm the publication rights before registering this source.");

  try {
    await createImageSource({
      name,
      kind,
      licenseName,
      licenseUrl,
      attribution,
      allowedHosts,
      rightsAttested,
    });
  } catch (error) {
    fail(error instanceof Error ? error.message : "The image source could not be saved.");
  }

  revalidatePath("/admin/images");
  redirect("/admin/images?source=saved");
}

export async function registerIcecatSourceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  if (formData.get("rightsAttested") !== "on") {
    fail("Confirm the Icecat and manufacturer image rights before connecting the provider.");
  }

  try {
    await createImageSource({
      name: ICECAT_SOURCE_NAME,
      kind: "licensed_provider",
      licenseName: ICECAT_LICENSE_NAME,
      licenseUrl: ICECAT_LICENSE_URL,
      attribution: ICECAT_ATTRIBUTION,
      allowedHosts: [ICECAT_ALLOWED_HOST],
      rightsAttested: true,
    });
  } catch (error) {
    fail(error instanceof Error ? error.message : "The Icecat source could not be registered.");
  }

  revalidatePath("/admin/images");
  redirect("/admin/images?icecat=registered");
}

export async function syncIcecatImagesAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const requested = Number(formData.get("limit") ?? 10);
  const limit = Number.isFinite(requested) ? Math.min(Math.max(Math.trunc(requested), 1), 25) : 10;

  let result: Awaited<ReturnType<typeof syncIcecatImages>>;
  try {
    result = await syncIcecatImages({ limit, trigger: "admin-icecat" });
  } catch (error) {
    fail(error instanceof Error ? error.message : "The Icecat sync could not run.");
  }

  revalidatePath("/admin/images");
  revalidatePath("/products");
  revalidatePath("/");
  const params = new URLSearchParams({
    icecat: "synced",
    processed: String(result.processed),
    found: String(result.found),
    queued: String(result.queued),
    verified: String(result.verified),
    review: String(result.review),
    missing: String(result.missing),
    warnings: String(result.warnings.length),
  });
  redirect(`/admin/images?${params.toString()}`);
}

export async function scanAllProductsAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const dryRun = formData.get("dryRun") === "1";
  const result = await scanCatalogImages({ dryRun, actorUserId: admin.id });
  revalidatePath("/admin/images");
  const params = new URLSearchParams({
    scanned: "1",
    dryRun: dryRun ? "1" : "0",
    total: String(result.total),
    identifiers: String(result.withIdentifiers),
    missingIdentifiers: String(result.missingIdentifiers),
    candidates: String(result.withCandidates),
    exact: String(result.exactMatches),
    published: String(result.published),
    review: String(result.review),
    missing: String(result.missing),
    rejected: String(result.rejected),
  });
  redirect(`/admin/images?${params.toString()}`);
}

export async function discoverImagesAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const requested = Number(formData.get("limit") ?? 10);
  const limit = Number.isFinite(requested) ? Math.min(Math.max(Math.trunc(requested), 1), 25) : 10;
  const result = await discoverCatalogImages({ limit, actorUserId: admin.id });
  if (result.blocked) fail(result.blocked);
  revalidatePath("/admin/images");
  revalidatePath("/products");
  revalidatePath("/");
  const params = new URLSearchParams({
    discovered: "1",
    processed: String(result.processed),
    found: String(result.found),
    queued: String(result.queued),
    verified: String(result.verified),
    review: String(result.review),
    missing: String(result.missing),
    warnings: String(result.warnings.length),
  });
  redirect(`/admin/images?${params.toString()}`);
}

export async function toggleImageSourceAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const sourceId = Number(formData.get("sourceId") ?? 0);
  const active = formData.get("active") === "1";
  if (!Number.isInteger(sourceId) || sourceId <= 0) fail("Choose an image source.");
  const ok = await setImageSourceActive(sourceId, active, admin.id);
  if (!ok) fail("That source cannot be activated without an active licence and rights attestation.");
  revalidatePath("/admin/images");
  redirect(`/admin/images?source=${active ? "activated" : "paused"}`);
}

export async function bulkApproveExactAction(): Promise<void> {
  const admin = await requireAdmin();
  const result = await bulkApproveExactCandidates(admin.id);
  revalidatePath("/admin/images");
  revalidatePath("/products");
  revalidatePath("/");
  redirect(
    `/admin/images?bulk=1&approved=${result.approved}&skipped=${result.skipped}`,
  );
}

export async function retryImageMatchingAction(): Promise<void> {
  await requireAdmin();
  let result: Awaited<ReturnType<typeof runImageMatchingBatch>>;
  try {
    result = await runImageMatchingBatch({
      limit: 30,
      trigger: "admin-retry",
      forceRetry: true,
    });
  } catch (error) {
    fail(error instanceof Error ? error.message : "Image matching could not run.");
  }
  revalidatePath("/admin/images");
  revalidatePath("/products");
  redirect(
    `/admin/images?retried=1&processed=${result.processed}&verified=${result.verified}&review=${result.review}&missing=${result.missing}`,
  );
}

export async function approveImageCandidateAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = Number(formData.get("candidateId") ?? 0);
  if (!Number.isInteger(id) || id <= 0) fail("Choose an image to approve.");

  const ok = await approveImageCandidate(id, admin.id);
  revalidatePath("/admin/images");
  revalidatePath("/products");
  revalidatePath("/");
  if (!ok) fail("That image cannot be approved. It may already be decided or missing its derivatives.");
  redirect("/admin/images?approved=1");
}

export async function rejectImageCandidateAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = Number(formData.get("candidateId") ?? 0);
  if (!Number.isInteger(id) || id <= 0) fail("Choose an image to reject.");

  const ok = await rejectImageCandidate(id, admin.id);
  revalidatePath("/admin/images");
  if (!ok) fail("That image is not waiting for review.");
  redirect("/admin/images?rejected=1");
}
