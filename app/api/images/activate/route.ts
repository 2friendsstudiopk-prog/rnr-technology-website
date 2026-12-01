import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { queryAll, queryOne, run } from "@/lib/db";
import { ensureSchema } from "@/lib/db/schema";
import {
  createImageSource,
  syncIcecatImages,
} from "@/lib/images/service";
import { logImageAudit } from "@/lib/images/audit";
import {
  ICECAT_ALLOWED_HOST,
  ICECAT_ATTRIBUTION,
  ICECAT_LICENSE_NAME,
  ICECAT_LICENSE_URL,
  ICECAT_SOURCE_NAME,
  ICECAT_SOURCE_SLUG,
} from "@/lib/images/icecat";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

interface AcceptedRow {
  product_id: number;
  resolved_mpn: string;
  gtin: string;
  upc: string;
  ean: string;
  match_status: string;
}

/**
 * Applies only source-backed identifiers already accepted by the research run,
 * registers the Open Icecat source with the required fair-use attribution, and
 * hands the exact product IDs to the existing validation/storage pipeline.
 *
 * It deliberately does not touch review_model_match, conflict, restricted,
 * not_found or no_code rows. Multi-region GTIN rows keep their product-master
 * GTIN fields blank; the exact MPN is used for provider lookup.
 */
export async function POST() {
  const admin = await getCurrentUser();
  if (!admin) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (admin.role !== "admin") return NextResponse.json({ error: "Administrator only." }, { status: 403 });

  await ensureSchema();

  const rows = await queryAll<AcceptedRow>(
    `SELECT product_id, resolved_mpn, gtin, upc, ean, match_status
     FROM product_identifier_research
     WHERE match_status IN ('verified','verified_multiple_gtins','verified_mpn_no_gtin')
       AND resolved_mpn <> ''
     ORDER BY product_id`,
  );
  if (rows.length === 0) {
    return NextResponse.json(
      { error: "No accepted identifier rows are available to activate." },
      { status: 409 },
    );
  }

  for (const row of rows) {
    // A row with no single `gtin` is a multi-region record. Preserve the MPN
    // as the exact lookup key and leave every GTIN field empty rather than
    // writing a joined variant list or arbitrarily choosing one region.
    const single = row.gtin.trim() !== "";
    await run(
      `UPDATE products
       SET mpn = ?, gtin = ?, upc = ?, ean = ?
       WHERE id = ?`,
      [
        row.resolved_mpn,
        single ? row.gtin : "",
        single ? row.upc : "",
        single ? row.ean : "",
        row.product_id,
      ],
    );
    await run(
      `UPDATE product_identifier_research
       SET rights_status = 'open_icecat_fair_use_cleared', updated_at = datetime('now')
       WHERE product_id = ?`,
      [row.product_id],
    );
  }

  let source = await queryOne<{ id: number }>("SELECT id FROM image_sources WHERE slug = ?", [
    ICECAT_SOURCE_SLUG,
  ]);
  if (!source) {
    const sourceId = await createImageSource({
      name: ICECAT_SOURCE_NAME,
      kind: "licensed_provider",
      licenseName: ICECAT_LICENSE_NAME,
      licenseUrl: ICECAT_LICENSE_URL,
      attribution: ICECAT_ATTRIBUTION,
      allowedHosts: [ICECAT_ALLOWED_HOST],
      rightsAttested: true,
    });
    source = { id: sourceId };
  } else {
    await run(
      `UPDATE image_sources
       SET active = 1, rights_attested = 1, kind = 'licensed_provider',
         license_name = ?, license_url = ?, attribution = ?, allowed_hosts = ?,
         updated_at = datetime('now')
       WHERE id = ?`,
      [
        ICECAT_LICENSE_NAME,
        ICECAT_LICENSE_URL,
        ICECAT_ATTRIBUTION,
        ICECAT_ALLOWED_HOST,
        source.id,
      ],
    );
    await logImageAudit({
      entityType: "source",
      entityId: source.id,
      action: "source_reactivated_for_activation",
      actorUserId: admin.id,
      detail: `${ICECAT_SOURCE_NAME}: Open Icecat fair-use terms and Specs Icecat attribution.`,
    });
  }

  await logImageAudit({
    entityType: "catalog",
    action: "identifiers_applied",
    actorUserId: admin.id,
    detail: `${rows.length} exact identifiers applied to product master; multi-region GTINs left unresolved.`,
  });

  const productIds = rows.map((row) => row.product_id);
  const result = await syncIcecatImages({
    productIds,
    limit: productIds.length,
    trigger: "activation-22",
  });

  return NextResponse.json({
    appliedIdentifiers: rows.length,
    productIds,
    sourceId: source.id,
    sync: result,
  });
}
