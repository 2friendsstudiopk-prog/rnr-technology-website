import { getDb, getFiles, queryAll, queryOne, run } from "@/lib/db";
import { ensureSchema } from "@/lib/db/schema";
import type { D1PreparedStatement } from "@/lib/db/types";

import { logImageAudit } from "./audit";
import { parseImageFeed } from "./feed";
import {
  getIcecatConfigStatus,
  ICECAT_SOURCE_SLUG,
  lookupIcecatProduct,
} from "./icecat";
import {
  buildProductIndex,
  codeKey,
  matchIdentity,
  validGtin,
  type CatalogIdentity,
} from "./matcher";
import {
  authorisedImageUrl,
  isProhibitedHost,
  isValidImageHost,
  originalExtension,
  prepareImage,
  sourcePolicyError,
  type ImageSourcePolicy,
} from "./processor";

type ImageStatus = "verified" | "review" | "missing";

interface ImageSourceRow {
  id: number;
  slug: string;
  name: string;
  kind: string;
  license_name: string;
  license_url: string;
  attribution: string;
  allowed_hosts: string;
  active: number;
  rights_attested: number;
  created_at: string;
}

interface CandidateRow {
  id: number;
  product_id: number;
  source_id: number;
  source_url: string;
  source_reference: string;
  source_brand: string;
  source_mpn: string;
  source_gtin: string;
  source_upc: string;
  source_ean: string;
  source_model: string;
  matched_by: string;
  match_value: string;
  status: string;
  rejection_reason: string;
  validation_note: string;
  mime_type: string;
  width: number;
  height: number;
  byte_size: number;
  checksum: string;
  original_key: string;
  detail_key: string;
  thumb_key: string;
  license_name: string;
  license_url: string;
  attribution: string;
  attempts: number;
  last_error: string;
  next_retry_at: string | null;
  fetched_at: string | null;
  reviewed_by: number | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

function sourceFromRow(row: ImageSourceRow): ImageSourcePolicy {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    licenseName: row.license_name,
    licenseUrl: row.license_url,
    attribution: row.attribution,
    allowedHosts: row.allowed_hosts,
    active: Boolean(row.active),
    rightsAttested: Boolean(row.rights_attested),
  };
}

async function getSource(id: number): Promise<ImageSourceRow | null> {
  return queryOne<ImageSourceRow>("SELECT * FROM image_sources WHERE id = ?", [id]);
}

function retryAt(attempts: number): string {
  const hours = Math.min(72, 2 ** Math.min(attempts, 6));
  return new Date(Date.now() + hours * 3_600_000).toISOString().replace("T", " ").slice(0, 19);
}

async function setMissing(
  productId: number,
  note: string,
  error = "",
  nextRetry: string | null = null,
  attempts = 0,
): Promise<void> {
  await run(
    `INSERT INTO product_image_status
      (product_id, status, note, last_error, attempts, checked_at, next_retry_at)
     VALUES (?, 'missing', ?, ?, ?, datetime('now'), ?)
     ON CONFLICT(product_id) DO UPDATE SET status = 'missing', matched_by = '',
       match_value = '', candidate_id = NULL, source_id = NULL, note = excluded.note,
       last_error = excluded.last_error,
       attempts = MAX(product_image_status.attempts, excluded.attempts),
       checked_at = datetime('now'), next_retry_at = excluded.next_retry_at`,
    [productId, note.slice(0, 500), error.slice(0, 500), attempts, nextRetry],
  );
}

/** Recalculates one product from published images and candidate states. */
export async function recomputeProductStatus(productId: number): Promise<ImageStatus> {
  const published = await queryOne<{
    candidate_id: number | null;
    source_id: number | null;
    source_name: string | null;
  }>(
    `SELECT i.candidate_id, i.source_id, s.name AS source_name
     FROM product_images i LEFT JOIN image_sources s ON s.id = i.source_id
     WHERE i.product_id = ? ORDER BY i.sort_order, i.id LIMIT 1`,
    [productId],
  );

  if (published) {
    await run(
      `INSERT INTO product_image_status
        (product_id, status, candidate_id, source_id, note, last_error, checked_at)
       VALUES (?, 'verified', ?, ?, ?, '', datetime('now'))
       ON CONFLICT(product_id) DO UPDATE SET status = 'verified',
         candidate_id = excluded.candidate_id, source_id = excluded.source_id,
         matched_by = CASE WHEN excluded.candidate_id IS NULL THEN 'published' ELSE product_image_status.matched_by END,
         note = excluded.note, last_error = '', checked_at = datetime('now'), next_retry_at = NULL`,
      [
        productId,
        published.candidate_id,
        published.source_id,
        published.source_name
          ? `Verified image published from ${published.source_name}.`
          : "A verified catalogue image is published.",
      ],
    );
    return "verified";
  }

  const review = await queryOne<CandidateRow>(
    `SELECT * FROM product_image_candidates WHERE product_id = ? AND status = 'review'
     ORDER BY id ASC LIMIT 1`,
    [productId],
  );
  if (review) {
    await run(
      `INSERT INTO product_image_status
        (product_id, status, matched_by, match_value, candidate_id, source_id, note, last_error, attempts, checked_at)
       VALUES (?, 'review', ?, ?, ?, ?, ?, '', ?, datetime('now'))
       ON CONFLICT(product_id) DO UPDATE SET status = 'review', matched_by = excluded.matched_by,
         match_value = excluded.match_value, candidate_id = excluded.candidate_id,
         source_id = excluded.source_id, note = excluded.note, last_error = '',
         attempts = MAX(product_image_status.attempts, excluded.attempts),
         checked_at = datetime('now'), next_retry_at = NULL`,
      [
        productId,
        review.matched_by,
        review.match_value,
        review.id,
        review.source_id,
        review.validation_note || "A possible match needs a human review.",
        review.attempts,
      ],
    );
    return "review";
  }

  const failed = await queryOne<CandidateRow>(
    `SELECT * FROM product_image_candidates WHERE product_id = ? AND status = 'failed'
     ORDER BY id DESC LIMIT 1`,
    [productId],
  );
  if (failed) {
    await setMissing(
      productId,
      "Authorised candidates were found but none passed image validation.",
      failed.last_error,
      failed.next_retry_at,
      failed.attempts,
    );
    return "missing";
  }

  const activeSources = await queryOne<{ total: number }>(
    "SELECT COUNT(*) AS total FROM image_sources WHERE active = 1 AND rights_attested = 1",
  );
  await setMissing(
    productId,
    activeSources?.total
      ? "No authorised image candidate has been supplied for this product."
      : "No authorised image source is configured.",
  );
  return "missing";
}

async function failCandidate(candidate: CandidateRow, message: string): Promise<void> {
  const attempts = candidate.attempts + 1;
  await run(
    `UPDATE product_image_candidates SET status = 'failed', attempts = ?, last_error = ?,
       next_retry_at = ?, updated_at = datetime('now') WHERE id = ?`,
    [attempts, message.slice(0, 900), retryAt(attempts), candidate.id],
  );
}

async function publishCandidate(
  candidate: CandidateRow,
  productName: string,
  source: ImageSourcePolicy,
): Promise<boolean> {
  const existing = await queryOne<{ id: number }>(
    "SELECT id FROM product_images WHERE candidate_id = ? LIMIT 1",
    [candidate.id],
  );
  if (existing) return true;

  const duplicate = await queryOne<{ product_id: number }>(
    `SELECT product_id FROM product_image_candidates
     WHERE checksum = ? AND product_id != ? AND status IN ('verified','review')
     UNION ALL
     SELECT product_id FROM product_images WHERE checksum = ? AND product_id != ?
     LIMIT 1`,
    [candidate.checksum, candidate.product_id, candidate.checksum, candidate.product_id],
  );
  if (duplicate) return false;

  const total = await queryOne<{ total: number }>(
    "SELECT COUNT(*) AS total FROM product_images WHERE product_id = ?",
    [candidate.product_id],
  );
  if ((total?.total ?? 0) >= 5) return false;

  await run(
    `INSERT INTO product_images
      (product_id, url, thumbnail_url, alt, sort_order, width, height, format, checksum,
       source_id, candidate_id, license_name, license_url, attribution, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'jpeg', ?, ?, ?, ?, ?, ?, datetime('now'))`,
    [
      candidate.product_id,
      `/media/${candidate.detail_key}`,
      `/media/${candidate.thumb_key}`,
      `${productName} product image`,
      total?.total ?? 0,
      candidate.width,
      candidate.height,
      candidate.checksum,
      source.id,
      candidate.id,
      candidate.license_name,
      candidate.license_url,
      candidate.attribution,
    ],
  );

  await logImageAudit({
    entityType: "product",
    entityId: candidate.product_id,
    action: "image_published",
    detail: `Candidate ${candidate.id} from ${source.name}; licence ${candidate.license_name || source.licenseName}; source URL retained on candidate.`,
  });
  return true;
}

async function processCandidate(candidate: CandidateRow): Promise<void> {
  const [sourceRow, product] = await Promise.all([
    getSource(candidate.source_id),
    queryOne<{ id: number; name: string }>("SELECT id, name FROM products WHERE id = ?", [
      candidate.product_id,
    ]),
  ]);
  if (!sourceRow || !product) {
    await failCandidate(candidate, "The product or image source no longer exists.");
    return;
  }

  const source = sourceFromRow(sourceRow);
  const policyError = sourcePolicyError(source);
  if (policyError) {
    await failCandidate(candidate, policyError);
    return;
  }

  const initialUrl = authorisedImageUrl(candidate.source_url, source);
  if (!initialUrl.ok) {
    await failCandidate(candidate, initialUrl.reason);
    return;
  }

  const attempts = candidate.attempts + 1;
  await run(
    "UPDATE product_image_candidates SET attempts = ?, updated_at = datetime('now') WHERE id = ?",
    [attempts, candidate.id],
  );

  try {
    const prepared = await prepareImage(candidate.source_url, source);

    const duplicate = await queryOne<{ product_id: number }>(
      `SELECT product_id FROM product_image_candidates
       WHERE checksum = ? AND product_id != ? AND status IN ('verified','review')
       UNION ALL
       SELECT product_id FROM product_images WHERE checksum = ? AND product_id != ?
       LIMIT 1`,
      [prepared.checksum, candidate.product_id, prepared.checksum, candidate.product_id],
    );
    if (duplicate) {
      throw new Error("The same image is already linked to another product.");
    }

    const existing = await queryOne<{ id: number }>(
      `SELECT id FROM product_image_candidates
       WHERE checksum = ? AND product_id = ? AND id != ? AND status IN ('verified','review')
       UNION ALL
       SELECT id FROM product_images WHERE checksum = ? AND product_id = ?
       LIMIT 1`,
      [prepared.checksum, candidate.product_id, candidate.id, prepared.checksum, candidate.product_id],
    );
    if (existing) {
      await run(
        "UPDATE product_image_candidates SET status = 'rejected', rejection_reason = ?, updated_at = datetime('now') WHERE id = ?",
        ["Duplicate of an existing image for this product.", candidate.id],
      );
      return;
    }

    const bucket = await getFiles();
    if (!bucket) throw new Error("Image storage is not configured.");

    const root = `catalog/${candidate.product_id}/images/${prepared.checksum}`;
    const originalKey = `${root}/original.${originalExtension(prepared.format)}`;
    const detailKey = `${root}/detail.jpg`;
    const thumbKey = `${root}/thumb.jpg`;
    const licenseName = candidate.license_name || source.licenseName;
    const licenseUrl = candidate.license_url || source.licenseUrl;
    const attribution = candidate.attribution || source.attribution;

    await Promise.all([
      bucket.put(originalKey, prepared.original, {
        httpMetadata: { contentType: prepared.mimeType, cacheControl: "public, max-age=31536000, immutable" },
        customMetadata: { origin: candidate.source_url, license: licenseName },
      }),
      bucket.put(detailKey, prepared.detail, {
        httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" },
        customMetadata: { origin: candidate.source_url, license: licenseName },
      }),
      bucket.put(thumbKey, prepared.thumb, {
        httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" },
        customMetadata: { origin: candidate.source_url, license: licenseName },
      }),
    ]);

    const review = candidate.matched_by === "brand_model";
    const status = review ? "review" : "verified";
    const validationNote = review
      ? candidate.validation_note || "Exact model only; MPN or GTIN is required for automatic publishing."
      : `Verified by ${candidate.matched_by.replace("_", " + ")} against ${candidate.match_value}.`;

    await run(
      `UPDATE product_image_candidates SET status = ?, mime_type = ?, width = ?, height = ?,
        byte_size = ?, checksum = ?, original_key = ?, detail_key = ?, thumb_key = ?,
        license_name = ?, license_url = ?, attribution = ?, validation_note = ?,
        last_error = '', next_retry_at = NULL, fetched_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ?`,
      [
        status,
        prepared.mimeType,
        prepared.detailWidth,
        prepared.detailHeight,
        prepared.byteSize,
        prepared.checksum,
        originalKey,
        detailKey,
        thumbKey,
        licenseName,
        licenseUrl,
        attribution,
        validationNote,
        candidate.id,
      ],
    );

    const updated: CandidateRow = {
      ...candidate,
      status,
      width: prepared.detailWidth,
      height: prepared.detailHeight,
      checksum: prepared.checksum,
      original_key: originalKey,
      detail_key: detailKey,
      thumb_key: thumbKey,
      license_name: licenseName,
      license_url: licenseUrl,
      attribution,
      attempts,
    };

    if (status === "verified") {
      const published = await publishCandidate(updated, product.name, source);
      if (!published) {
        await run(
          `UPDATE product_image_candidates SET status = 'rejected', rejection_reason = ?,
             validation_note = ?, updated_at = datetime('now') WHERE id = ?`,
          [
            "The product already has five published images.",
            "Validated, but not published because the five-image limit was reached.",
            candidate.id,
          ],
        );
      }
    }
  } catch (error) {
    await failCandidate(
      candidate,
      error instanceof Error ? error.message : "The image could not be processed.",
    );
  }
}

export interface ImageMatchBatchResult {
  runId: number;
  processed: number;
  verified: number;
  review: number;
  missing: number;
  failed: number;
}

/**
 * Processes a bounded batch so a 10,000-product import never tries to download
 * thousands of images in one request. The retry endpoint picks up the rest.
 */
export async function runImageMatchingBatch({
  productIds,
  limit = 25,
  trigger = "manual",
  forceRetry = false,
}: {
  productIds?: number[];
  limit?: number;
  trigger?: string;
  forceRetry?: boolean;
} = {}): Promise<ImageMatchBatchResult> {
  await ensureSchema();
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
  const runRow = await run(
    "INSERT INTO image_match_runs (trigger, status) VALUES (?, 'running')",
    [trigger.slice(0, 40)],
  );
  const runId = runRow.meta.last_row_id;

  try {
    let ids = Array.from(new Set((productIds ?? []).filter((id) => Number.isInteger(id) && id > 0)));

    if (ids.length === 0) {
      const due = await queryAll<{ id: number }>(
        `SELECT p.id FROM products p
         LEFT JOIN product_image_status s ON s.product_id = p.id
         WHERE s.product_id IS NULL
            OR EXISTS (
              SELECT 1 FROM product_image_candidates c
              WHERE c.product_id = p.id AND c.status = 'pending'
            )
            OR (s.status = 'missing' AND (
              (s.next_retry_at IS NOT NULL AND s.next_retry_at <= datetime('now'))
              OR (? = 1 AND EXISTS (
                SELECT 1 FROM product_image_candidates c
                WHERE c.product_id = p.id AND c.status = 'failed'
              ))
            ))
         ORDER BY COALESCE(s.next_retry_at, s.checked_at, p.created_at) ASC
         LIMIT ?`,
        [forceRetry ? 1 : 0, safeLimit],
      );
      ids = due.map((row) => row.id);
    }
    ids = ids.slice(0, safeLimit);

    let verified = 0;
    let review = 0;
    let missing = 0;
    let failed = 0;

    for (const productId of ids) {
      const candidates = await queryAll<CandidateRow>(
        `SELECT * FROM product_image_candidates
         WHERE product_id = ? AND (
           status = 'pending'
           OR (status = 'failed' AND (? = 1 OR next_retry_at IS NULL OR next_retry_at <= datetime('now')))
         )
         ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, id ASC
         LIMIT 6`,
        [productId, forceRetry ? 1 : 0],
      );

      for (const candidate of candidates) {
        await processCandidate(candidate);
      }

      const status = await recomputeProductStatus(productId);
      if (status === "verified") verified += 1;
      else if (status === "review") review += 1;
      else missing += 1;

      const failedRow = await queryOne<{ total: number }>(
        "SELECT COUNT(*) AS total FROM product_image_candidates WHERE product_id = ? AND status = 'failed'",
        [productId],
      );
      failed += failedRow?.total ?? 0;
    }

    const result: ImageMatchBatchResult = {
      runId,
      processed: ids.length,
      verified,
      review,
      missing,
      failed,
    };
    await run(
      `UPDATE image_match_runs SET status = 'succeeded', processed = ?, verified = ?, review = ?,
        missing = ?, failed = ?, finished_at = datetime('now') WHERE id = ?`,
      [result.processed, result.verified, result.review, result.missing, result.failed, runId],
    );
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Image matching failed.";
    await run(
      "UPDATE image_match_runs SET status = 'failed', error = ?, finished_at = datetime('now') WHERE id = ?",
      [message.slice(0, 1500), runId],
    );
    throw error;
  }
}

export interface ImageFeedIngestResult {
  sourceName: string;
  received: number;
  queued: number;
  skipped: number;
  warnings: string[];
  productIds: number[];
}

export async function ingestImageFeed({
  sourceId,
  payload,
  contentType,
}: {
  sourceId: number;
  payload: string;
  contentType: string;
}): Promise<ImageFeedIngestResult> {
  await ensureSchema();
  const sourceRow = await getSource(sourceId);
  if (!sourceRow) throw new Error("The image source does not exist.");
  const source = sourceFromRow(sourceRow);
  const policyError = sourcePolicyError(source);
  if (policyError) throw new Error(policyError);

  const parsed = parseImageFeed(payload, contentType);
  const products = await queryAll<CatalogIdentity>(
    `SELECT p.id, p.brand_id AS brandId, b.name AS brandName, p.mpn, p.gtin, p.upc, p.ean, p.model
     FROM products p JOIN brands b ON b.id = p.brand_id`,
  );
  const index = buildProductIndex(products);
  const db = await getDb();
  const statements: D1PreparedStatement[] = [];
  const productIds = new Set<number>();
  const warnings = [...parsed.errors];
  let queued = 0;
  let skipped = 0;

  for (const record of parsed.records) {
    const urlCheck = authorisedImageUrl(record.imageUrl, source);
    if (!urlCheck.ok) {
      skipped += 1;
      warnings.push(`Row ${record.row}: ${urlCheck.reason}`);
      continue;
    }

    const match = matchIdentity(record, index);
    if (match.status === "reject" || match.status === "none") {
      skipped += 1;
      warnings.push(`Row ${record.row}: ${match.reason}`);
      continue;
    }

    statements.push(
      db
        .prepare(
          `INSERT INTO product_image_candidates
            (product_id, source_id, source_url, source_reference, source_brand, source_mpn,
             source_gtin, source_upc, source_ean, source_model, matched_by, match_value, status,
             validation_note, license_name, license_url, attribution)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
           ON CONFLICT(source_id, source_url) DO UPDATE SET
             source_reference = excluded.source_reference,
             status = CASE WHEN product_image_candidates.status = 'failed' THEN 'pending' ELSE product_image_candidates.status END,
             last_error = CASE WHEN product_image_candidates.status = 'failed' THEN '' ELSE product_image_candidates.last_error END,
             updated_at = datetime('now')`,
        )
        .bind(
          match.productId,
          source.id,
          record.imageUrl,
          record.sourceReference,
          record.brand,
          record.mpn,
          record.gtin,
          record.upc,
          record.ean,
          record.model,
          match.method,
          match.value,
          match.status === "review" ? match.reason : "",
          source.licenseName,
          source.licenseUrl,
          source.attribution,
        ),
    );
    productIds.add(match.productId);
    queued += 1;
  }

  for (let index = 0; index < statements.length; index += 40) {
    await db.batch(statements.slice(index, index + 40));
  }

  return {
    sourceName: source.name,
    received: parsed.records.length + parsed.errors.length,
    queued,
    skipped,
    warnings: warnings.slice(0, 30),
    productIds: Array.from(productIds),
  };
}

export interface IcecatSyncResult {
  configured: boolean;
  sourceReady: boolean;
  processed: number;
  found: number;
  queued: number;
  skipped: number;
  verified: number;
  review: number;
  missing: number;
  warnings: string[];
}

/**
 * Pulls exact-identifier imagery from Icecat for products that have no published
 * image. The provider response still goes through the same match, validation,
 * licence and duplicate checks as an uploaded feed.
 */
export async function syncIcecatImages({
  limit = 10,
  trigger = "icecat-sync",
  productIds: requestedProductIds,
}: {
  limit?: number;
  trigger?: string;
  productIds?: number[];
} = {}): Promise<IcecatSyncResult> {
  await ensureSchema();
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
  const targetIds = Array.from(
    new Set((requestedProductIds ?? []).filter((id) => Number.isInteger(id) && id > 0)),
  );
  const status = await getIcecatConfigStatus();
  if (!status.configured || !status.config) {
    throw new Error(
      `Icecat credentials are incomplete: ${status.missing.join(", ")}.`,
    );
  }

  const sourceRow = await queryOne<ImageSourceRow>(
    "SELECT * FROM image_sources WHERE slug = ?",
    [ICECAT_SOURCE_SLUG],
  );
  if (!sourceRow) {
    throw new Error("Register the Icecat Open Catalog source and attest its rights before fetching.");
  }
  const source = sourceFromRow(sourceRow);
  const policyError = sourcePolicyError(source);
  if (policyError) throw new Error(policyError);

  const idFilter = targetIds.length
    ? `AND p.id IN (${targetIds.map(() => "?").join(",")})`
    : "";
  const products = await queryAll<CatalogIdentity & { name: string }>(
    `SELECT p.id, p.name, p.brand_id AS brandId, b.name AS brandName,
       p.mpn, p.gtin, p.upc, p.ean, p.model
     FROM products p JOIN brands b ON b.id = p.brand_id
     LEFT JOIN product_images i ON i.product_id = p.id
     WHERE i.id IS NULL ${idFilter}
     ORDER BY p.created_at ASC, p.id ASC
     LIMIT ?`,
    [...targetIds, safeLimit],
  );

  const allProducts = await queryAll<CatalogIdentity>(
    `SELECT p.id, p.brand_id AS brandId, b.name AS brandName, p.mpn, p.gtin, p.upc, p.ean, p.model
     FROM products p JOIN brands b ON b.id = p.brand_id`,
  );
  const index = buildProductIndex(allProducts);
  const db = await getDb();
  const productIds = new Set<number>();
  const warnings: string[] = [];
  let found = 0;
  let queued = 0;
  let skipped = 0;

  for (const product of products) {
    const validCode = [product.gtin, product.upc, product.ean]
      .map((value) => codeKey(value))
      .find((value) => value && validGtin(value));
    const mpn = product.mpn || product.model;

    if (!validCode && (!product.brandName || !mpn)) {
      skipped += 1;
      warnings.push(`${product.name}: no GTIN, UPC, EAN or brand + MPN for an exact lookup.`);
      await setMissing(
        product.id,
        "Icecat lookup skipped because the product has no exact identifier.",
      );
      continue;
    }

    const lookup = await lookupIcecatProduct({
      gtin: validCode ?? "",
      brand: product.brandName,
      mpn,
      config: status.config,
    });

    if (lookup.status !== "ok") {
      skipped += 1;
      warnings.push(`${product.name}: ${lookup.reason}`);
      await setMissing(product.id, `Icecat: ${lookup.reason}`, lookup.status === "error" ? lookup.reason : "");
      continue;
    }

    found += 1;
    const statements: D1PreparedStatement[] = [];
    for (const asset of lookup.assets) {
      const urlCheck = authorisedImageUrl(asset.url, source);
      if (!urlCheck.ok) {
        warnings.push(`${product.name}: ${urlCheck.reason}`);
        continue;
      }

      const record = {
        brand: product.brandName,
        mpn: product.mpn,
        gtin: product.gtin,
        upc: product.upc,
        ean: product.ean,
        model: product.model,
        imageUrl: asset.url,
        sourceReference: lookup.reference,
      };
      const match = matchIdentity(record, index);
      if (match.status === "reject" || match.status === "none") {
        warnings.push(`${product.name}: ${match.reason}`);
        continue;
      }

      statements.push(
        db
          .prepare(
            `INSERT INTO product_image_candidates
              (product_id, source_id, source_url, source_reference, source_brand, source_mpn,
               source_gtin, source_upc, source_ean, source_model, matched_by, match_value, status,
               validation_note, license_name, license_url, attribution)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
             ON CONFLICT(source_id, source_url) DO UPDATE SET
               source_reference = excluded.source_reference,
               status = CASE WHEN product_image_candidates.status = 'failed' THEN 'pending' ELSE product_image_candidates.status END,
               last_error = CASE WHEN product_image_candidates.status = 'failed' THEN '' ELSE product_image_candidates.last_error END,
               updated_at = datetime('now')`,
          )
          .bind(
            product.id,
            source.id,
            asset.url,
            lookup.reference,
            product.brandName,
            product.mpn,
            product.gtin,
            product.upc,
            product.ean,
            product.model,
            match.method,
            match.value,
            match.status === "review" ? match.reason : "",
            source.licenseName,
            source.licenseUrl,
            source.attribution,
          ),
      );
      productIds.add(product.id);
      queued += 1;
    }

    if (statements.length === 0) {
      await setMissing(product.id, "Icecat returned no image that passed exact matching.");
    }
    for (let index = 0; index < statements.length; index += 40) {
      await db.batch(statements.slice(index, index + 40));
    }
  }

  const batch = productIds.size
    ? await runImageMatchingBatch({
        productIds: Array.from(productIds),
        limit: Math.min(productIds.size, 25),
        trigger,
      })
    : { verified: 0, review: 0, missing: 0 };

  return {
    configured: true,
    sourceReady: true,
    processed: products.length,
    found,
    queued,
    skipped,
    verified: batch.verified,
    review: batch.review,
    missing: batch.missing,
    warnings: warnings.slice(0, 30),
  };
}

export interface CatalogImageScan {
  dryRun: boolean;
  total: number;
  withIdentifiers: number;
  missingIdentifiers: number;
  withCandidates: number;
  exactMatches: number;
  published: number;
  review: number;
  missing: number;
  rejected: number;
  sources: number;
}

/** Read-only by default; a real scan also recalculates every product's status. */
export async function scanCatalogImages({
  dryRun = false,
  actorUserId = null,
}: {
  dryRun?: boolean;
  actorUserId?: number | null;
} = {}): Promise<CatalogImageScan> {
  await ensureSchema();
  const rows = await queryAll<{
    id: number;
    has_identifier: number;
    images: number;
    candidates: number;
    exact_candidates: number;
    review_candidates: number;
    rejected_candidates: number;
  }>(
    `SELECT p.id,
       CASE WHEN TRIM(p.mpn) <> '' OR TRIM(p.gtin) <> '' OR TRIM(p.upc) <> '' OR TRIM(p.ean) <> ''
         THEN 1 ELSE 0 END AS has_identifier,
       (SELECT COUNT(*) FROM product_images i WHERE i.product_id = p.id) AS images,
       (SELECT COUNT(*) FROM product_image_candidates c WHERE c.product_id = p.id) AS candidates,
       (SELECT COUNT(*) FROM product_image_candidates c WHERE c.product_id = p.id AND c.status = 'verified') AS exact_candidates,
       (SELECT COUNT(*) FROM product_image_candidates c WHERE c.product_id = p.id AND c.status = 'review') AS review_candidates,
       (SELECT COUNT(*) FROM product_image_candidates c WHERE c.product_id = p.id AND c.status = 'rejected') AS rejected_candidates
     FROM products p ORDER BY p.id`,
  );

  let published = 0;
  let review = 0;
  let missing = 0;
  let exactMatches = 0;
  let withCandidates = 0;
  let withIdentifiers = 0;
  let rejected = 0;

  for (const row of rows) {
    if (row.has_identifier) withIdentifiers += 1;
    if (row.candidates > 0) withCandidates += 1;
    exactMatches += row.exact_candidates;
    rejected += row.rejected_candidates;
    if (row.images > 0) published += 1;
    else if (row.review_candidates > 0) review += 1;
    else missing += 1;

    if (!dryRun) await recomputeProductStatus(row.id);
  }

  const sources = await queryOne<{ total: number }>(
    "SELECT COUNT(*) AS total FROM image_sources WHERE active = 1 AND rights_attested = 1",
  );

  const result: CatalogImageScan = {
    dryRun,
    total: rows.length,
    withIdentifiers,
    missingIdentifiers: rows.length - withIdentifiers,
    withCandidates,
    exactMatches,
    published,
    review,
    missing,
    rejected,
    sources: sources?.total ?? 0,
  };

  if (!dryRun) {
    await logImageAudit({
      entityType: "catalog",
      action: "catalog_scanned",
      actorUserId,
      detail: JSON.stringify(result),
    });
  }
  return result;
}

export interface ImageDiscoveryResult {
  blocked: string;
  configured: boolean;
  sourceReady: boolean;
  processed: number;
  found: number;
  queued: number;
  verified: number;
  review: number;
  missing: number;
  warnings: string[];
}

export async function discoverCatalogImages({
  limit = 10,
  actorUserId = null,
}: {
  limit?: number;
  actorUserId?: number | null;
} = {}): Promise<ImageDiscoveryResult> {
  const config = await getIcecatConfigStatus();
  if (!config.configured) {
    return {
      blocked: `No discovery provider is configured. Missing: ${config.missing.join(", ")}.`,
      configured: false,
      sourceReady: false,
      processed: 0,
      found: 0,
      queued: 0,
      verified: 0,
      review: 0,
      missing: 0,
      warnings: [],
    };
  }

  const source = await queryOne<{ id: number }>("SELECT id FROM image_sources WHERE slug = ?", [
    ICECAT_SOURCE_SLUG,
  ]);
  if (!source) {
    return {
      blocked: "Icecat is configured but its source is not registered and attested.",
      configured: true,
      sourceReady: false,
      processed: 0,
      found: 0,
      queued: 0,
      verified: 0,
      review: 0,
      missing: 0,
      warnings: [],
    };
  }

  const result = await syncIcecatImages({ limit, trigger: "admin-discovery" });
  await logImageAudit({
    entityType: "catalog",
    action: "image_discovery",
    actorUserId,
    detail: JSON.stringify({ provider: "icecat", ...result }),
  });
  return {
    blocked: "",
    configured: true,
    sourceReady: true,
    processed: result.processed,
    found: result.found,
    queued: result.queued,
    verified: result.verified,
    review: result.review,
    missing: result.missing,
    warnings: result.warnings,
  };
}

export async function setImageSourceActive(
  sourceId: number,
  active: boolean,
  adminId: number,
): Promise<boolean> {
  const sourceRow = await getSource(sourceId);
  if (!sourceRow) return false;
  if (active) {
    const policyError = sourcePolicyError({ ...sourceFromRow(sourceRow), active: true });
    if (policyError) return false;
  }
  await run("UPDATE image_sources SET active = ?, updated_at = datetime('now') WHERE id = ?", [
    active ? 1 : 0,
    sourceId,
  ]);
  await logImageAudit({
    entityType: "source",
    entityId: sourceId,
    action: active ? "source_activated" : "source_paused",
    actorUserId: adminId,
    detail: sourceRow.name,
  });
  return true;
}

/** Only exact candidates can be bulk-approved; model-only review stays manual. */
export async function bulkApproveExactCandidates(adminId: number): Promise<{
  approved: number;
  skipped: number;
}> {
  const candidates = await queryAll<{ id: number }>(
    `SELECT id FROM product_image_candidates
     WHERE status = 'review' AND matched_by IN ('brand_mpn','gtin','upc','ean')
     ORDER BY id ASC LIMIT 50`,
  );
  let approved = 0;
  let skipped = 0;
  for (const candidate of candidates) {
    if (await approveImageCandidate(candidate.id, adminId)) approved += 1;
    else skipped += 1;
  }
  await logImageAudit({
    entityType: "catalog",
    action: "bulk_approval",
    actorUserId: adminId,
    detail: `${approved} approved, ${skipped} skipped.`,
  });
  return { approved, skipped };
}

export async function approveImageCandidate(candidateId: number, adminId: number): Promise<boolean> {
  const candidate = await queryOne<CandidateRow>(
    "SELECT * FROM product_image_candidates WHERE id = ?",
    [candidateId],
  );
  if (!candidate || candidate.status !== "review" || !candidate.detail_key || !candidate.thumb_key) {
    return false;
  }

  const sourceRow = await getSource(candidate.source_id);
  const product = await queryOne<{ name: string }>("SELECT name FROM products WHERE id = ?", [
    candidate.product_id,
  ]);
  if (!sourceRow || !product) return false;
  const source = sourceFromRow(sourceRow);
  if (sourcePolicyError(source)) return false;

  const published = await publishCandidate(candidate, product.name, source);
  if (!published) return false;

  await run(
    `UPDATE product_image_candidates SET status = 'verified', reviewed_by = ?, reviewed_at = datetime('now'),
       validation_note = 'Approved after manual review of exact model evidence.', updated_at = datetime('now')
     WHERE id = ?`,
    [adminId, candidate.id],
  );
  await logImageAudit({
    entityType: "candidate",
    entityId: candidate.id,
    action: "candidate_approved",
    actorUserId: adminId,
    detail: `Approved for product ${candidate.product_id}.`,
  });
  await recomputeProductStatus(candidate.product_id);
  return true;
}

export async function rejectImageCandidate(candidateId: number, adminId: number): Promise<boolean> {
  const candidate = await queryOne<CandidateRow>(
    "SELECT * FROM product_image_candidates WHERE id = ?",
    [candidateId],
  );
  if (!candidate || !["review", "failed"].includes(candidate.status)) return false;

  await run(
    `UPDATE product_image_candidates SET status = 'rejected', reviewed_by = ?, reviewed_at = datetime('now'),
       rejection_reason = 'Rejected during manual review.', updated_at = datetime('now') WHERE id = ?`,
    [adminId, candidate.id],
  );
  await logImageAudit({
    entityType: "candidate",
    entityId: candidate.id,
    action: "candidate_rejected",
    actorUserId: adminId,
    detail: `Rejected for product ${candidate.product_id}.`,
  });
  await recomputeProductStatus(candidate.product_id);
  return true;
}

export interface ImageSourceSummary {
  id: number;
  name: string;
  kind: string;
  licenseName: string;
  licenseUrl: string;
  attribution: string;
  allowedHosts: string;
  active: boolean;
  rightsAttested: boolean;
  candidateCount: number;
  verifiedCount: number;
}

export interface ImageDashboard {
  stats: {
    totalProducts: number;
    verified: number;
    review: number;
    missing: number;
    failed: number;
    pending: number;
    published: number;
    rejected: number;
    successRate: number;
    sources: number;
  };
  reviewItems: {
    id: number;
    productId: number;
    productName: string;
    productSku: string;
    brandName: string;
    mpn: string;
    previewUrl: string;
    matchedBy: string;
    matchValue: string;
    note: string;
    sourceName: string;
    licenseName: string;
    licenseUrl: string;
    width: number;
    height: number;
  }[];
  missingItems: {
    productId: number;
    productName: string;
    sku: string;
    brandName: string;
    note: string;
    lastError: string;
    attempts: number;
    checkedAt: string | null;
    nextRetryAt: string | null;
  }[];
  sources: ImageSourceSummary[];
  runs: {
    id: number;
    trigger: string;
    status: string;
    processed: number;
    verified: number;
    review: number;
    missing: number;
    failed: number;
    error: string;
    startedAt: string;
    finishedAt: string | null;
  }[];
  audit: {
    id: number;
    entityType: string;
    entityId: number | null;
    action: string;
    detail: string;
    actorEmail: string;
    createdAt: string;
  }[];
}

export async function getImageDashboard(limit = 20): Promise<ImageDashboard> {
  await ensureSchema();
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const [total, statuses, failed, pending, published, rejectedCandidates, sources, reviewItems, missingItems, runs, audit] =
    await Promise.all([
      queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM products"),
      queryAll<{ status: string; total: number }>(
        "SELECT status, COUNT(*) AS total FROM product_image_status GROUP BY status",
      ),
      queryOne<{ total: number }>(
        "SELECT COUNT(*) AS total FROM product_image_candidates WHERE status = 'failed'",
      ),
      queryOne<{ total: number }>(
        "SELECT COUNT(*) AS total FROM product_image_candidates WHERE status = 'pending'",
      ),
      queryOne<{ total: number }>(
        "SELECT COUNT(DISTINCT product_id) AS total FROM product_images",
      ),
      queryOne<{ total: number }>(
        "SELECT COUNT(*) AS total FROM product_image_candidates WHERE status = 'rejected'",
      ),
      queryAll<{
        id: number;
        name: string;
        kind: string;
        license_name: string;
        license_url: string;
        attribution: string;
        allowed_hosts: string;
        active: number;
        rights_attested: number;
        candidate_count: number;
        verified_count: number;
      }>(
        `SELECT s.*,
          (SELECT COUNT(*) FROM product_image_candidates c WHERE c.source_id = s.id) AS candidate_count,
          (SELECT COUNT(*) FROM product_image_candidates c WHERE c.source_id = s.id AND c.status = 'verified') AS verified_count
         FROM image_sources s ORDER BY s.active DESC, s.name`,
      ),
      queryAll<{
        id: number;
        product_id: number;
        product_name: string;
        product_sku: string;
        brand_name: string;
        mpn: string;
        detail_key: string;
        thumb_key: string;
        matched_by: string;
        match_value: string;
        validation_note: string;
        source_name: string;
        license_name: string;
        license_url: string;
        width: number;
        height: number;
      }>(
        `SELECT c.id, c.product_id, p.name AS product_name, p.sku AS product_sku, b.name AS brand_name,
           p.mpn, c.detail_key, c.thumb_key, c.matched_by, c.match_value, c.validation_note,
           s.name AS source_name, c.license_name, c.license_url, c.width, c.height
         FROM product_image_candidates c
         JOIN products p ON p.id = c.product_id
         JOIN brands b ON b.id = p.brand_id
         JOIN image_sources s ON s.id = c.source_id
         WHERE c.status = 'review'
         ORDER BY c.id ASC LIMIT ?`,
        [safeLimit],
      ),
      queryAll<{
        product_id: number;
        product_name: string;
        sku: string;
        brand_name: string;
        note: string;
        last_error: string;
        attempts: number;
        checked_at: string | null;
        next_retry_at: string | null;
      }>(
        `SELECT p.id AS product_id, p.name AS product_name, p.sku, b.name AS brand_name,
           COALESCE(s.note, 'Image matching has not run yet.') AS note,
           COALESCE(s.last_error, '') AS last_error, COALESCE(s.attempts, 0) AS attempts,
           s.checked_at, s.next_retry_at
         FROM products p JOIN brands b ON b.id = p.brand_id
         LEFT JOIN product_image_status s ON s.product_id = p.id
         WHERE s.product_id IS NULL OR s.status = 'missing'
         ORDER BY p.created_at DESC, p.id DESC LIMIT ?`,
        [safeLimit],
      ),
      queryAll<{
        id: number;
        trigger: string;
        status: string;
        processed: number;
        verified: number;
        review: number;
        missing: number;
        failed: number;
        error: string;
        started_at: string;
        finished_at: string | null;
      }>(
        `SELECT id, trigger, status, processed, verified, review, missing, failed, error,
           started_at, finished_at FROM image_match_runs ORDER BY id DESC LIMIT 10`,
      ),
      queryAll<{
        id: number;
        entity_type: string;
        entity_id: number | null;
        action: string;
        detail: string;
        actor_email: string;
        created_at: string;
      }>(
        `SELECT a.id, a.entity_type, a.entity_id, a.action, a.detail,
           COALESCE(u.email, 'system') AS actor_email, a.created_at
         FROM image_audit_log a LEFT JOIN users u ON u.id = a.actor_user_id
         ORDER BY a.id DESC LIMIT 20`,
      ),
    ]);

  const totalProducts = total?.total ?? 0;
  const byStatus = new Map(statuses.map((row) => [row.status, row.total]));
  const verified = byStatus.get("verified") ?? 0;
  const review = byStatus.get("review") ?? 0;
  const missing = Math.max(0, totalProducts - verified - review);

  return {
    stats: {
      totalProducts,
      verified,
      review,
      missing,
      failed: failed?.total ?? 0,
      pending: pending?.total ?? 0,
      published: published?.total ?? 0,
      rejected: rejectedCandidates?.total ?? 0,
      successRate: totalProducts > 0 ? Math.round((verified / totalProducts) * 1000) / 10 : 0,
      sources: sources.filter((source) => source.active).length,
    },
    reviewItems: reviewItems.map((row) => ({
      id: row.id,
      productId: row.product_id,
      productName: row.product_name,
      productSku: row.product_sku,
      brandName: row.brand_name,
      mpn: row.mpn,
      previewUrl: `/media/${row.thumb_key || row.detail_key}`,
      matchedBy: row.matched_by,
      matchValue: row.match_value,
      note: row.validation_note,
      sourceName: row.source_name,
      licenseName: row.license_name,
      licenseUrl: row.license_url,
      width: row.width,
      height: row.height,
    })),
    missingItems: missingItems.map((row) => ({
      productId: row.product_id,
      productName: row.product_name,
      sku: row.sku,
      brandName: row.brand_name,
      note: row.note,
      lastError: row.last_error,
      attempts: row.attempts,
      checkedAt: row.checked_at,
      nextRetryAt: row.next_retry_at,
    })),
    sources: sources.map((source) => ({
      id: source.id,
      name: source.name,
      kind: source.kind,
      licenseName: source.license_name,
      licenseUrl: source.license_url,
      attribution: source.attribution,
      allowedHosts: source.allowed_hosts,
      active: Boolean(source.active),
      rightsAttested: Boolean(source.rights_attested),
      candidateCount: source.candidate_count,
      verifiedCount: source.verified_count,
    })),
    runs: runs.map((row) => ({
      id: row.id,
      trigger: row.trigger,
      status: row.status,
      processed: row.processed,
      verified: row.verified,
      review: row.review,
      missing: row.missing,
      failed: row.failed,
      error: row.error,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
    })),
    audit: audit.map((row) => ({
      id: row.id,
      entityType: row.entity_type,
      entityId: row.entity_id,
      action: row.action,
      detail: row.detail,
      actorEmail: row.actor_email,
      createdAt: row.created_at,
    })),
  };
}

export async function createImageSource(input: {
  name: string;
  kind: string;
  licenseName: string;
  licenseUrl: string;
  attribution: string;
  allowedHosts: string[];
  rightsAttested: boolean;
}): Promise<number> {
  await ensureSchema();
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
  if (!slug) throw new Error("Enter a source name.");
  if (!["manufacturer_feed", "licensed_provider", "approved_database"].includes(input.kind)) {
    throw new Error("Choose an authorised source type.");
  }
  if (!input.rightsAttested) throw new Error("Confirm the source is authorised before registering it.");
  if (!input.licenseName.trim()) throw new Error("Record the licence name.");
  if (input.allowedHosts.length === 0 || input.allowedHosts.some((host) => !isValidImageHost(host))) {
    throw new Error("Add at least one valid approved image hostname.");
  }
  if (input.allowedHosts.some(isProhibitedHost)) {
    throw new Error("Ingram Micro image hosts are prohibited.");
  }

  const existing = await queryOne<{ id: number }>("SELECT id FROM image_sources WHERE slug = ?", [slug]);
  if (existing) throw new Error("A source with that name already exists.");

  const result = await run(
    `INSERT INTO image_sources
      (slug, name, kind, license_name, license_url, attribution, allowed_hosts, active, rights_attested)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1)`,
    [
      slug,
      input.name.trim().slice(0, 120),
      input.kind,
      input.licenseName.trim().slice(0, 180),
      input.licenseUrl.trim().slice(0, 500),
      input.attribution.trim().slice(0, 300),
      input.allowedHosts.join(","),
    ],
  );
  const sourceId = result.meta.last_row_id;
  await logImageAudit({
    entityType: "source",
    entityId: sourceId,
    action: "source_registered",
    detail: `${input.name.trim().slice(0, 120)}; hosts ${input.allowedHosts.join(", ")}; licence ${input.licenseName.trim().slice(0, 180)}.`,
  });
  return sourceId;
}
