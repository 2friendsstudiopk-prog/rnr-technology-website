import { getDb, queryAll, queryOne, run } from "@/lib/db";
import { ensureSchema } from "@/lib/db/schema";
import type { D1PreparedStatement } from "@/lib/db/types";
import { runImageMatchingBatch } from "@/lib/images/service";
import { parseSupplierFeed, type FeedProduct } from "./supplier-feed";

/**
 * Server-side importer for authorised product feeds.
 *
 * The public catalogue (`products`) is owned by RNR Technology. Supplier SKUs, costs and
 * stock positions are written to the private `supplier_products` table and are
 * never selected by public pages. Supplier feed image URLs are deliberately
 * ignored; images can only enter through an attested source under Product images.
 */

export interface ImportResult {
  supplierName: string;
  supplierId: number;
  received: number;
  created: number;
  updated: number;
  skipped: number;
  warnings: string[];
  runId: number;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 90) || "item"
  );
}

function stableSuffix(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).toUpperCase().slice(0, 6);
}

function uniqueSlug(base: string, used: Set<string>): string {
  let candidate = base;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

function uniqueSku(base: string, used: Set<string>): string {
  let candidate = base;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

/** Public shipping region only; never expose the supplier warehouse name. */
function publicShipsFrom(value: string): "United States" | "United Kingdom" {
  const normalised = value.toLowerCase();
  if (
    normalised.includes("uk") ||
    normalised.includes("united kingdom") ||
    normalised.includes("england") ||
    normalised.includes("london")
  ) {
    return "United Kingdom";
  }
  return "United States";
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Feed copy sometimes names the source company. Replace it with our brand so a
 * stray supplier reference cannot reach a product name or description.
 */
function scrubText(value: string, supplierName: string): string {
  if (!value || !supplierName.trim()) return value;
  return value.replace(new RegExp(escapeRegExp(supplierName.trim()), "gi"), "RNR Technology").trim();
}

function scrubProduct(product: FeedProduct, supplierName: string): FeedProduct {
  return {
    ...product,
    name: scrubText(product.name, supplierName),
    model: scrubText(product.model, supplierName),
    shortSpecs: scrubText(product.shortSpecs, supplierName),
    description: scrubText(product.description, supplierName),
    warranty: scrubText(product.warranty, supplierName),
    features: product.features.map((feature) => scrubText(feature, supplierName)),
    specs: product.specs.map((spec) => [
      scrubText(spec[0], supplierName),
      scrubText(spec[1], supplierName),
      scrubText(spec[2], supplierName),
    ]),
  };
}

interface ExistingProduct {
  id: number;
  slug: string;
  sku: string;
  mpn: string;
  gtin: string;
  upc: string;
  ean: string;
  brand_id: number;
}

export async function runSupplierImport({
  payload,
  contentType,
  supplierKey,
  fallbackSupplierName,
}: {
  payload: string;
  contentType: string;
  supplierKey: string;
  fallbackSupplierName: string;
}): Promise<ImportResult> {
  await ensureSchema();
  const db = await getDb();
  const parsed = parseSupplierFeed(payload, contentType, fallbackSupplierName);
  const supplierName = parsed.supplierName || fallbackSupplierName;
  const slug = slugify(supplierKey || supplierName);

  await run(
    `INSERT INTO suppliers (slug, name, legal_name, feed_format, active, notes)
     VALUES (?, ?, '', ?, 1, '')
     ON CONFLICT(slug) DO UPDATE SET name = excluded.name, feed_format = excluded.feed_format,
       active = 1, updated_at = datetime('now')`,
    [slug, supplierName, contentType.toLowerCase().includes("csv") ? "csv" : "json"],
  );
  const supplier = await queryOne<{ id: number }>("SELECT id FROM suppliers WHERE slug = ?", [slug]);
  if (!supplier) throw new Error("Could not create the private supplier record.");

  const runRow = await run(
    `INSERT INTO supplier_import_runs (supplier_id, status, received, error)
     VALUES (?, 'running', ?, ?)`,
    [supplier.id, parsed.products.length + parsed.errors.length, parsed.errors.slice(0, 8).join(" ")],
  );
  const runId = runRow.meta.last_row_id;

  try {
    const [brands, categories, products, mappings, maxId] = await Promise.all([
      queryAll<{ id: number; slug: string; name: string }>("SELECT id, slug, name FROM brands"),
      queryAll<{ id: number; slug: string; name: string }>("SELECT id, slug, name FROM categories"),
      queryAll<ExistingProduct>("SELECT id, slug, sku, mpn, gtin, upc, ean, brand_id FROM products"),
      queryAll<{ supplier_sku: string; product_id: number }>(
        "SELECT supplier_sku, product_id FROM supplier_products WHERE supplier_id = ?",
        [supplier.id],
      ),
      queryOne<{ id: number }>("SELECT COALESCE(MAX(id), 0) AS id FROM products"),
    ]);

    const brandBySlug = new Map(brands.map((brand) => [brand.slug, brand]));
    const brandByName = new Map(brands.map((brand) => [brand.name.toLowerCase(), brand]));
    const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
    const categoryByName = new Map(categories.map((category) => [category.name.toLowerCase(), category]));

    const slugSet = new Set(products.map((product) => product.slug));
    const skuSet = new Set(products.map((product) => product.sku));
    const productById = new Map(products.map((product) => [product.id, product]));
    const productByMpn = new Map<string, ExistingProduct>();
    for (const product of products) {
      if (product.mpn) {
        productByMpn.set(`${product.brand_id}|${product.mpn.trim().toLowerCase()}`, product);
      }
    }
    const mappingBySku = new Map(mappings.map((mapping) => [mapping.supplier_sku.toLowerCase(), mapping.product_id]));

    const statements: D1PreparedStatement[] = [];
    const touchedProductIds = new Set<number>();
    const warnings: string[] = [...parsed.errors];
    let created = 0;
    let updated = 0;
    let skipped = 0;
    let nextId = (maxId?.id ?? 0) + 1;

    const productInsert = db.prepare(
      `INSERT INTO products (
        id, slug, sku, name, brand_id, category_id, model, mpn, gtin, upc, ean,
        short_specs, description, features, specs, warranty, availability, condition, stock,
        price, currency, ships_from, featured, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 0, datetime('now'))`,
    );
    const productUpdate = db.prepare(
      `UPDATE products SET name = ?, brand_id = ?, category_id = ?, model = ?, mpn = ?,
        gtin = ?, upc = ?, ean = ?, short_specs = ?, description = ?, features = ?, specs = ?,
        warranty = ?, availability = ?, condition = ?, stock = ?, price = NULL, currency = ?,
        ships_from = ? WHERE id = ?`,
    );
    const productStockUpdate = db.prepare(
      "UPDATE products SET availability = ?, stock = ? WHERE id = ?",
    );
    const productIdentifierUpdate = db.prepare(
      `UPDATE products SET gtin = CASE WHEN gtin = '' THEN ? ELSE gtin END,
        upc = CASE WHEN upc = '' THEN ? ELSE upc END,
        ean = CASE WHEN ean = '' THEN ? ELSE ean END WHERE id = ?`,
    );
    const sourceUpsert = db.prepare(
      `INSERT INTO supplier_products (
        supplier_id, product_id, supplier_sku, cost, currency, stock, lead_time, last_seen_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(supplier_id, product_id) DO UPDATE SET
        supplier_sku = excluded.supplier_sku, cost = excluded.cost, currency = excluded.currency,
        stock = excluded.stock, lead_time = excluded.lead_time, last_seen_at = datetime('now')`,
    );

    const seenInFeed = new Set<string>();

    for (const rawProduct of parsed.products) {
      const feedProduct = scrubProduct(rawProduct, supplierName);
      if (seenInFeed.has(feedProduct.supplierSku.toLowerCase())) {
        skipped += 1;
        warnings.push(`Duplicate supplier SKU in feed: ${feedProduct.supplierSku}`);
        continue;
      }
      seenInFeed.add(feedProduct.supplierSku.toLowerCase());

      const brand =
        brandBySlug.get(slugify(feedProduct.brand)) ?? brandByName.get(feedProduct.brand.toLowerCase());
      const category =
        categoryBySlug.get(slugify(feedProduct.category)) ??
        categoryByName.get(feedProduct.category.toLowerCase());

      if (!brand) {
        skipped += 1;
        warnings.push(`Skipped ${feedProduct.supplierSku}: unknown brand "${feedProduct.brand}".`);
        continue;
      }
      if (!category) {
        skipped += 1;
        warnings.push(`Skipped ${feedProduct.supplierSku}: unknown category "${feedProduct.category}".`);
        continue;
      }

      const mappedId = mappingBySku.get(feedProduct.supplierSku.toLowerCase());
      let target = mappedId ? productById.get(mappedId) : undefined;
      let mode: "mapped" | "mpn" | "new" = target ? "mapped" : "new";

      if (!target && feedProduct.mpn) {
        target = productByMpn.get(`${brand.id}|${feedProduct.mpn.trim().toLowerCase()}`);
        if (target) mode = "mpn";
      }

      const fields = {
        name: feedProduct.name,
        brandId: brand.id,
        categoryId: category.id,
        model: feedProduct.model || feedProduct.mpn || feedProduct.name,
        mpn: feedProduct.mpn,
        gtin: feedProduct.gtin,
        upc: feedProduct.upc,
        ean: feedProduct.ean,
        shortSpecs: feedProduct.shortSpecs,
        description: feedProduct.description || feedProduct.shortSpecs,
        features: JSON.stringify(feedProduct.features),
        specs: JSON.stringify(feedProduct.specs),
        warranty: feedProduct.warranty,
        availability: feedProduct.availability,
        condition: feedProduct.condition,
        stock: feedProduct.stock,
        currency: feedProduct.currency,
        shipsFrom: publicShipsFrom(feedProduct.shipsFrom),
      };

      let productId: number;

      if (!target) {
        productId = nextId;
        nextId += 1;
        const namedProduct = feedProduct.name.toLowerCase().startsWith(brand.name.toLowerCase())
          ? feedProduct.name
          : `${brand.name} ${feedProduct.name}`;
        const baseSlug = slugify(
          `${namedProduct}-${feedProduct.mpn || feedProduct.model || feedProduct.supplierSku}`,
        );
        const publicSlug = uniqueSlug(baseSlug, slugSet);
        const publicSku = uniqueSku(
          `NX-${brand.slug.slice(0, 3).toUpperCase()}-${stableSuffix(
            `${feedProduct.supplierSku}|${feedProduct.name}`,
          )}`,
          skuSet,
        );

        statements.push(
          productInsert.bind(
            productId,
            publicSlug,
            publicSku,
            fields.name,
            fields.brandId,
            fields.categoryId,
            fields.model,
            fields.mpn,
            fields.gtin,
            fields.upc,
            fields.ean,
            fields.shortSpecs,
            fields.description,
            fields.features,
            fields.specs,
            fields.warranty,
            fields.availability,
            fields.condition,
            fields.stock,
            fields.currency,
            fields.shipsFrom,
          ),
        );
        target = {
          id: productId,
          slug: publicSlug,
          sku: publicSku,
          mpn: feedProduct.mpn,
          gtin: feedProduct.gtin,
          upc: feedProduct.upc,
          ean: feedProduct.ean,
          brand_id: brand.id,
        };
        productById.set(productId, target);
        productByMpn.set(`${brand.id}|${(feedProduct.mpn || "").trim().toLowerCase()}`, target);
        created += 1;
      } else {
        productId = target.id;
        if (mode === "mpn") {
          statements.push(productStockUpdate.bind(fields.availability, fields.stock, productId));
          statements.push(
            productIdentifierUpdate.bind(fields.gtin, fields.upc, fields.ean, productId),
          );
        } else {
          statements.push(
            productUpdate.bind(
              fields.name,
              fields.brandId,
              fields.categoryId,
              fields.model,
              fields.mpn,
              fields.gtin,
              fields.upc,
              fields.ean,
              fields.shortSpecs,
              fields.description,
              fields.features,
              fields.specs,
              fields.warranty,
              fields.availability,
              fields.condition,
              fields.stock,
              fields.currency,
              fields.shipsFrom,
              productId,
            ),
          );
        }
        updated += 1;
      }

      touchedProductIds.add(productId);
      mappingBySku.set(feedProduct.supplierSku.toLowerCase(), productId);
      statements.push(
        sourceUpsert.bind(
          supplier.id,
          productId,
          feedProduct.supplierSku,
          feedProduct.cost,
          feedProduct.currency,
          feedProduct.stock,
          feedProduct.leadTime,
        ),
      );

    }

    for (const group of chunk(statements, 30)) {
      await db.batch(group);
    }

    // Automatic matching reads only candidates already imported from an
    // attested image source. Supplier feed URLs are never published directly.
    if (touchedProductIds.size > 0) {
      try {
        await runImageMatchingBatch({
          productIds: Array.from(touchedProductIds),
          limit: 20,
          trigger: "catalog-import",
        });
      } catch (error) {
        warnings.push(
          error instanceof Error
            ? `Products imported; image matching will retry: ${error.message}`
            : "Products imported; image matching will retry.",
        );
      }
    }

    const status = skipped > 0 || warnings.length > 0 ? "partial" : "succeeded";
    await run(
      `UPDATE supplier_import_runs SET status = ?, received = ?, created = ?, updated = ?,
        skipped = ?, error = ?, finished_at = datetime('now') WHERE id = ?`,
      [
        status,
        parsed.products.length + parsed.errors.length,
        created,
        updated,
        skipped,
        warnings.slice(0, 12).join(" ").slice(0, 2000),
        runId,
      ],
    );

    return {
      supplierName,
      supplierId: supplier.id,
      received: parsed.products.length + parsed.errors.length,
      created,
      updated,
      skipped,
      warnings: warnings.slice(0, 20),
      runId,
    };
  } catch (error) {
    await run(
      `UPDATE supplier_import_runs SET status = 'failed', error = ?, finished_at = datetime('now')
       WHERE id = ?`,
      [error instanceof Error ? error.message.slice(0, 2000) : "Import failed.", runId],
    );
    throw error;
  }
}

