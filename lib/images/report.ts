import { queryAll } from "@/lib/db";
import { ensureSchema } from "@/lib/db/schema";

export interface ImageReportRow {
  productId: number;
  sku: string;
  productName: string;
  brandName: string;
  mpn: string;
  gtin: string;
  status: string;
  matchedBy: string;
  matchValue: string;
  sourceName: string;
  licenseName: string;
  imageUrl: string;
  thumbnailUrl: string;
  lastError: string;
  nextRetryAt: string;
}

interface ImageReportQueryRow {
  product_id: number;
  sku: string;
  product_name: string;
  brand_name: string;
  mpn: string;
  gtin: string;
  status: string;
  matched_by: string | null;
  match_value: string | null;
  source_name: string | null;
  license_name: string | null;
  image_url: string | null;
  thumbnail_url: string | null;
  last_error: string | null;
  next_retry_at: string | null;
}

/** One row per catalogue product, including images that are not published. */
export async function listImageReportRows(): Promise<ImageReportRow[]> {
  await ensureSchema();
  const rows = await queryAll<ImageReportQueryRow>(
    `SELECT p.id AS product_id, p.sku, p.name AS product_name, b.name AS brand_name,
       p.mpn, p.gtin,
       CASE
         WHEN pi.url IS NOT NULL THEN 'verified'
         WHEN COALESCE(s.status, 'missing') = 'missing'
           AND EXISTS (SELECT 1 FROM product_image_candidates r
                       WHERE r.product_id = p.id AND r.status = 'rejected')
           AND NOT EXISTS (SELECT 1 FROM product_image_candidates q
                           WHERE q.product_id = p.id AND q.status IN ('review','pending'))
           THEN 'rejected'
         ELSE COALESCE(s.status, 'missing')
       END AS status,
       s.matched_by, s.match_value, src.name AS source_name,
       COALESCE(pi.license_name, src.license_name, '') AS license_name,
       pi.url AS image_url, pi.thumbnail_url,
       s.last_error, s.next_retry_at
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     LEFT JOIN product_image_status s ON s.product_id = p.id
     LEFT JOIN product_images pi ON pi.id = (
       SELECT i.id FROM product_images i
       WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1
     )
     LEFT JOIN image_sources src ON src.id = COALESCE(pi.source_id, s.source_id)
     ORDER BY p.sku ASC`,
  );

  return rows.map((row) => ({
    productId: row.product_id,
    sku: row.sku,
    productName: row.product_name,
    brandName: row.brand_name,
    mpn: row.mpn,
    gtin: row.gtin,
    status: row.status,
    matchedBy: row.matched_by ?? "",
    matchValue: row.match_value ?? "",
    sourceName: row.source_name ?? "",
    licenseName: row.license_name ?? "",
    imageUrl: row.image_url ?? "",
    thumbnailUrl: row.thumbnail_url ?? "",
    lastError: row.last_error ?? "",
    nextRetryAt: row.next_retry_at ?? "",
  }));
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function imageReportCsv(rows: ImageReportRow[]): string {
  const headers = [
    "Product ID",
    "SKU",
    "Brand",
    "Product",
    "MPN",
    "GTIN",
    "Status",
    "Matched by",
    "Match value",
    "Authorised source",
    "Licence",
    "Published image",
    "Thumbnail",
    "Last error",
    "Next retry",
  ];
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((row) =>
      [
        row.productId,
        row.sku,
        row.brandName,
        row.productName,
        row.mpn,
        row.gtin,
        row.status,
        row.matchedBy,
        row.matchValue,
        row.sourceName,
        row.licenseName,
        row.imageUrl,
        row.thumbnailUrl,
        row.lastError,
        row.nextRetryAt,
      ]
        .map(csvCell)
        .join(","),
    ),
  ];
  return lines.join("\r\n");
}
