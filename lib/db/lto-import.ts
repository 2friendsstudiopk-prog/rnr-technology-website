import { SEED_BRANDS } from "../data/brands";
import { SEED_CATEGORIES } from "../data/categories";
import { LTO_IMAGE_LICENSE, ltoImageForMpn } from "../data/lto-images";
import { LTO_PRODUCTS } from "../data/products/lto";
import { getDb } from "./index";
import { ensureSchema } from "./schema";

/**
 * One-time, additive import of the LTO tape range.
 *
 * The storefront catalogue was seeded before this range existed, so the boot
 * seed (`seedCatalog`) intentionally no-ops on a populated database. This module
 * adds only what is missing:
 *
 *  - brands, category and products are inserted `ON CONFLICT DO NOTHING`, so an
 *    existing row is never updated or deleted;
 *  - an image row is written only when the product has no image yet;
 *  - the run is recorded in `settings`, so it happens once per database.
 *
 * Products whose approved photograph is missing are counted and left out of the
 * catalogue rather than published with a placeholder.
 */

const IMPORT_FLAG = "lto_catalog_import_v1";
const LTO_CATEGORY_SLUG = "lto-tape-storage";
const LTO_BRAND_SLUGS = new Set(["hpe", "ibm", "quantum", "fujifilm"]);

export interface LtoImportResult {
  imported: boolean;
  brands: number;
  category: number;
  products: number;
  images: number;
  awaitingImage: number;
}

const EMPTY_RESULT: LtoImportResult = {
  imported: false,
  brands: 0,
  category: 0,
  products: 0,
  images: 0,
  awaitingImage: 0,
};

async function runImport(): Promise<LtoImportResult> {
  const db = await getDb();

  const flag = await db
    .prepare("SELECT value FROM settings WHERE key = ?")
    .bind(IMPORT_FLAG)
    .first<{ value: string }>();
  if (flag?.value) return { ...EMPTY_RESULT, imported: true };

  let brands = 0;
  for (const brand of SEED_BRANDS.filter((entry) => LTO_BRAND_SLUGS.has(entry.slug))) {
    const result = await db
      .prepare(
        `INSERT INTO brands (slug, name, tagline, description, accent, country, founded, featured)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO NOTHING`,
      )
      .bind(
        brand.slug,
        brand.name,
        brand.tagline,
        brand.description,
        brand.accent,
        brand.country,
        brand.founded,
        brand.featured,
      )
      .run();
    brands += result.meta.changes ?? 0;
  }

  let category = 0;
  const ltoCategory = SEED_CATEGORIES.find((entry) => entry.slug === LTO_CATEGORY_SLUG);
  if (ltoCategory) {
    const result = await db
      .prepare(
        `INSERT INTO categories (slug, name, description, art, icon, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO NOTHING`,
      )
      .bind(
        ltoCategory.slug,
        ltoCategory.name,
        ltoCategory.description,
        ltoCategory.art,
        ltoCategory.icon,
        ltoCategory.sortOrder,
      )
      .run();
    category += result.meta.changes ?? 0;
  }

  const brandRows = await db.prepare("SELECT id, slug FROM brands").all<{ id: number; slug: string }>();
  const categoryRows = await db
    .prepare("SELECT id, slug FROM categories")
    .all<{ id: number; slug: string }>();
  const brandIds = new Map((brandRows.results ?? []).map((row) => [row.slug, row.id]));
  const categoryIds = new Map((categoryRows.results ?? []).map((row) => [row.slug, row.id]));

  const categoryId = categoryIds.get(LTO_CATEGORY_SLUG);
  if (!categoryId) return { ...EMPTY_RESULT, brands, category, imported: false };

  let products = 0;
  let images = 0;
  let awaitingImage = 0;

  for (const product of LTO_PRODUCTS) {
    const brandId = brandIds.get(product.brand);
    const image = ltoImageForMpn(product.mpn ?? "");
    if (!brandId) continue;
    if (!image) {
      awaitingImage += 1;
      continue;
    }

    const inserted = await db
      .prepare(
        `INSERT INTO products (
           slug, sku, name, brand_id, category_id, model, mpn, lto_generation, short_specs,
           description, features, specs, warranty, availability, condition, stock, price, featured, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', ?, NULL, 0, datetime('now', ?))
         ON CONFLICT(slug) DO NOTHING`,
      )
      .bind(
        product.slug,
        product.sku,
        product.name,
        brandId,
        categoryId,
        product.model,
        product.mpn ?? "",
        product.ltoGeneration ?? "",
        product.shortSpecs,
        product.description,
        JSON.stringify(product.features),
        JSON.stringify(product.specs),
        product.warranty,
        product.availability,
        product.stock,
        `-${product.ageDays} days`,
      )
      .run();
    products += inserted.meta.changes ?? 0;

    const row = await db
      .prepare("SELECT id FROM products WHERE slug = ?")
      .bind(product.slug)
      .first<{ id: number }>();
    if (!row) continue;

    const detail = `/lto-media/${image.key}.jpg`;
    const thumb = `/lto-media/${image.key}-480.jpg`;
    const attribution = `${image.brand} product photograph for ${image.mpn} — source ${image.sourcePage}`;
    const imageResult = await db
      .prepare(
        `INSERT INTO product_images (
           product_id, url, thumbnail_url, alt, sort_order, width, height, format, checksum,
           license_name, license_url, attribution, created_at
         )
         SELECT ?, ?, ?, ?, 0, ?, ?, 'jpeg', ?, ?, '', ?, datetime('now')
         WHERE NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = ?)`,
      )
      .bind(
        row.id,
        detail,
        thumb,
        `${image.brand} ${product.name} product photograph`,
        image.width,
        image.height,
        image.checksum,
        LTO_IMAGE_LICENSE,
        attribution,
        row.id,
      )
      .run();
    images += imageResult.meta.changes ?? 0;
  }

  await db
    .prepare(
      "INSERT INTO settings (key, value) VALUES (?, '1') ON CONFLICT(key) DO UPDATE SET value = '1'",
    )
    .bind(IMPORT_FLAG)
    .run();

  return { imported: true, brands, category, products, images, awaitingImage };
}

let inFlight: Promise<LtoImportResult> | null = null;

/**
 * Runs the import at most once per isolate. Failures are logged and swallowed so
 * a catalogue import problem can never take the storefront down; the flag is
 * only written when the run completes.
 *
 * Schema DDL is only applied when the database predates the LTO columns, so the
 * storefront's hot path does not repeat `ensureSchema` on every cold isolate.
 */
export function ensureLtoCatalogOnce(): Promise<LtoImportResult> {
  if (!inFlight) {
    inFlight = (async () => {
      try {
        return await runImport();
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!/no such table|no such column/i.test(message)) throw error;
        await ensureSchema();
        return runImport();
      }
    })().catch((error: unknown) => {
      console.error(
        JSON.stringify({
          event: "lto_catalog_import_failed",
          message: error instanceof Error ? error.message : "Unknown error",
        }),
      );
      inFlight = null;
      return EMPTY_RESULT;
    });
  }
  return inFlight;
}
