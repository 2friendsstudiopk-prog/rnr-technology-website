import { queryAll, queryOne, run } from "@/lib/db";
import { slugify } from "@/lib/format";

import type { Spec } from "./types";
import type { HouseProductInput } from "@/lib/validation/product";

export interface HouseProduct {
  id: number;
  slug: string;
  sku: string;
  mpn: string;
  name: string;
  brandId: number;
  brandName: string;
  categoryId: number;
  categoryName: string;
  model: string;
  gtin: string;
  upc: string;
  ean: string;
  shortSpecs: string;
  description: string;
  features: string[];
  specs: Spec[];
  warranty: string;
  condition: string;
  availability: string;
  stock: number;
  price: number | null;
  currency: string;
  shipsFrom: string;
  featured: boolean;
  createdAt: string;
  imageUrl: string | null;
}

interface HouseRow {
  id: number;
  slug: string;
  sku: string;
  mpn: string;
  name: string;
  brand_id: number;
  brand_name: string;
  category_id: number;
  category_name: string;
  model: string;
  gtin: string;
  upc: string;
  ean: string;
  short_specs: string;
  description: string;
  features: string;
  specs: string;
  warranty: string;
  condition: string;
  availability: string;
  stock: number;
  price: number | null;
  currency: string;
  ships_from: string;
  featured: number;
  created_at: string;
  image_url: string | null;
}

const HOUSE_SELECT = `SELECT p.id, p.slug, p.sku, p.mpn, p.name,
  p.brand_id, b.name AS brand_name, p.category_id, c.name AS category_name,
  p.model, p.gtin, p.upc, p.ean, p.short_specs, p.description, p.features, p.specs, p.warranty, p.condition,
  p.availability, p.stock, p.price, p.currency, p.ships_from, p.featured, p.created_at,
  (SELECT i.url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image_url
  FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = p.category_id`;

function parseJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function mapHouse(row: HouseRow): HouseProduct {
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    mpn: row.mpn || row.model,
    name: row.name,
    brandId: row.brand_id,
    brandName: row.brand_name,
    categoryId: row.category_id,
    categoryName: row.category_name,
    model: row.model,
    gtin: row.gtin,
    upc: row.upc,
    ean: row.ean,
    shortSpecs: row.short_specs,
    description: row.description,
    features: parseJson<string[]>(row.features, []),
    specs: parseJson<Spec[]>(row.specs, []),
    warranty: row.warranty,
    condition: row.condition,
    availability: row.availability,
    stock: row.stock,
    price: row.price,
    currency: row.currency,
    shipsFrom: row.ships_from,
    featured: Boolean(row.featured),
    createdAt: row.created_at,
    imageUrl: row.image_url,
  };
}

export async function listHouseProducts(options: { q?: string; featured?: boolean } = {}): Promise<HouseProduct[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (options.q?.trim()) {
    const like = `%${options.q.trim()}%`;
    where.push("(p.name LIKE ? OR p.sku LIKE ? OR p.mpn LIKE ? OR p.model LIKE ? OR b.name LIKE ?)");
    params.push(like, like, like, like, like);
  }
  if (options.featured) where.push("p.featured = 1");

  const rows = await queryAll<HouseRow>(
    `${HOUSE_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY p.featured DESC, p.created_at DESC, p.id DESC LIMIT 300`,
    params,
  );
  return rows.map(mapHouse);
}

export async function getHouseProduct(id: number): Promise<HouseProduct | null> {
  const row = await queryOne<HouseRow>(`${HOUSE_SELECT} WHERE p.id = ?`, [id]);
  return row ? mapHouse(row) : null;
}

async function uniqueProductSlug(name: string, excludeId = 0): Promise<string> {
  const root = (slugify(name) || "product").slice(0, 68);
  let candidate = root;
  let counter = 1;
  for (;;) {
    const clash = await queryOne<{ hit: number }>(
      `SELECT 1 AS hit FROM products WHERE slug = ? AND id != ?
       UNION ALL
       SELECT 1 AS hit FROM vendor_products WHERE slug = ?`,
      [candidate, excludeId, candidate],
    );
    if (!clash) return candidate;
    counter += 1;
    candidate = `${root}-${counter}`;
  }
}

async function assertSlugFree(slug: string, excludeId = 0): Promise<void> {
  const clash = await queryOne<{ id: number }>(
    `SELECT id FROM products WHERE slug = ? AND id != ?
     UNION ALL
     SELECT id FROM vendor_products WHERE slug = ?
     LIMIT 1`,
    [slug, excludeId, slug],
  );
  if (clash) throw new Error("Another product or seller listing already uses that URL slug.");
}

async function assertSkuFree(sku: string, excludeId = 0): Promise<void> {
  const clash = await queryOne<{ id: number }>(
    "SELECT id FROM products WHERE sku = ? AND id != ?",
    [sku, excludeId],
  );
  if (clash) throw new Error("Another house product already uses that SKU.");
}

export async function createHouseProduct(input: HouseProductInput): Promise<number> {
  await assertSkuFree(input.sku);
  const slug = input.slug || (await uniqueProductSlug(input.name));
  if (input.slug) await assertSlugFree(input.slug);
  const result = await run(
    `INSERT INTO products
      (slug, sku, mpn, gtin, upc, ean, name, brand_id, category_id, model, short_specs, description,
       features, specs, warranty, condition, availability, stock, price, currency, ships_from, featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      slug,
      input.sku,
      input.mpn,
      input.gtin,
      input.upc,
      input.ean,
      input.name,
      input.brandId,
      input.categoryId,
      input.model,
      input.shortSpecs,
      input.description,
      JSON.stringify(input.features),
      JSON.stringify(input.specs),
      input.warranty,
      input.condition,
      input.availability,
      input.stock,
      input.price,
      input.currency,
      input.shipsFrom,
      input.featured ? 1 : 0,
    ],
  );
  return result.meta.last_row_id ?? 0;
}

export async function updateHouseProduct(id: number, input: HouseProductInput): Promise<boolean> {
  const existing = await getHouseProduct(id);
  if (!existing) return false;
  await assertSkuFree(input.sku, id);
  if (input.slug) await assertSlugFree(input.slug, id);
  const slug = input.slug || existing.slug || (await uniqueProductSlug(input.name, id));
  const result = await run(
    `UPDATE products SET slug = ?, sku = ?, mpn = ?, gtin = ?, upc = ?, ean = ?, name = ?,
       brand_id = ?, category_id = ?, model = ?, short_specs = ?, description = ?, features = ?,
       specs = ?, warranty = ?, condition = ?, availability = ?, stock = ?, price = ?, currency = ?,
       ships_from = ?, featured = ? WHERE id = ?`,
    [
      slug,
      input.sku,
      input.mpn,
      input.gtin,
      input.upc,
      input.ean,
      input.name,
      input.brandId,
      input.categoryId,
      input.model,
      input.shortSpecs,
      input.description,
      JSON.stringify(input.features),
      JSON.stringify(input.specs),
      input.warranty,
      input.condition,
      input.availability,
      input.stock,
      input.price,
      input.currency,
      input.shipsFrom,
      input.featured ? 1 : 0,
      id,
    ],
  );
  return (result.meta.changes ?? 0) > 0;
}

export async function deleteHouseProduct(id: number): Promise<boolean> {
  const result = await run("DELETE FROM products WHERE id = ?", [id]);
  return (result.meta.changes ?? 0) > 0;
}

export async function toggleHouseFeatured(id: number): Promise<boolean> {
  const result = await run("UPDATE products SET featured = CASE featured WHEN 1 THEN 0 ELSE 1 END WHERE id = ?", [id]);
  return (result.meta.changes ?? 0) > 0;
}

/* ------------------------------------------------------------------ buyers */

export interface BuyerRow {
  id: number;
  email: string;
  fullName: string;
  company: string;
  phone: string;
  city: string;
  region: string;
  country: string;
  status: string;
  createdAt: string;
  quoteCount: number;
  vendorName: string | null;
  vendorStatus: string | null;
}

export async function listBuyers(q = ""): Promise<BuyerRow[]> {
  const params: unknown[] = [];
  let filter = "";
  if (q.trim()) {
    filter = "AND (u.email LIKE ? OR u.full_name LIKE ? OR u.company LIKE ?)";
    const like = `%${q.trim()}%`;
    params.push(like, like, like);
  }
  const rows = await queryAll<{
    id: number;
    email: string;
    full_name: string;
    company: string;
    phone: string;
    city: string;
    region: string;
    country: string;
    status: string;
    created_at: string;
    quote_count: number;
    vendor_name: string | null;
    vendor_status: string | null;
  }>(
    `SELECT u.id, u.email, u.full_name, u.company, u.phone, u.city, u.region, u.country,
       u.status, u.created_at,
       (SELECT COUNT(*) FROM quote_requests qr WHERE qr.user_id = u.id OR LOWER(qr.email) = LOWER(u.email)) AS quote_count,
       v.name AS vendor_name, v.status AS vendor_status
     FROM users u LEFT JOIN vendors v ON v.user_id = u.id
     WHERE u.role != 'admin' ${filter}
     ORDER BY u.created_at DESC LIMIT 200`,
    params,
  );
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    company: row.company,
    phone: row.phone,
    city: row.city,
    region: row.region,
    country: row.country,
    status: row.status,
    createdAt: row.created_at,
    quoteCount: row.quote_count,
    vendorName: row.vendor_name,
    vendorStatus: row.vendor_status,
  }));
}

export async function setBuyerStatus(id: number, status: string): Promise<boolean> {
  if (!["pending", "active", "suspended"].includes(status)) return false;
  const result = await run("UPDATE users SET status = ? WHERE id = ? AND role != 'admin'", [status, id]);
  return (result.meta.changes ?? 0) > 0;
}

/* --------------------------------------------------------------- taxonomy */

export async function listTaxonomy(): Promise<{
  categories: { id: number; slug: string; name: string; description: string; art: string; productCount: number }[];
  brands: { id: number; slug: string; name: string; tagline: string; accent: string; country: string; productCount: number }[];
}> {
  const categories = await queryAll<{
    id: number;
    slug: string;
    name: string;
    description: string;
    art: string;
    product_count: number;
  }>(
    `SELECT c.id, c.slug, c.name, c.description, c.art,
       (SELECT COUNT(*) FROM public_catalog pc WHERE pc.category_id = c.id) AS product_count
     FROM categories c ORDER BY c.sort_order, c.name`,
  );
  const brands = await queryAll<{
    id: number;
    slug: string;
    name: string;
    tagline: string;
    accent: string;
    country: string;
    product_count: number;
  }>(
    `SELECT b.id, b.slug, b.name, b.tagline, b.accent, b.country,
       (SELECT COUNT(*) FROM public_catalog pc WHERE pc.brand_slug = b.slug) AS product_count
     FROM brands b ORDER BY b.featured DESC, b.name`,
  );
  return {
    categories: categories.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      art: row.art,
      productCount: row.product_count,
    })),
    brands: brands.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      tagline: row.tagline,
      accent: row.accent,
      country: row.country,
      productCount: row.product_count,
    })),
  };
}

export async function createCategory(input: {
  name: string;
  description: string;
  art: string;
}): Promise<number> {
  const slug = slugify(input.name);
  const existing = await queryOne<{ id: number }>("SELECT id FROM categories WHERE slug = ?", [slug]);
  if (existing) throw new Error("A category with that name already exists.");
  const max = await queryOne<{ max: number }>("SELECT COALESCE(MAX(sort_order), 0) AS max FROM categories");
  const result = await run(
    "INSERT INTO categories (slug, name, description, art, icon, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
    [slug, input.name, input.description, input.art, input.art, (max?.max ?? 0) + 1],
  );
  return result.meta.last_row_id ?? 0;
}

export async function updateCategory(
  id: number,
  input: { name: string; description: string; art: string },
): Promise<boolean> {
  const result = await run("UPDATE categories SET name = ?, description = ?, art = ?, icon = ? WHERE id = ?", [
    input.name,
    input.description,
    input.art,
    input.art,
    id,
  ]);
  return (result.meta.changes ?? 0) > 0;
}

export async function deleteCategory(id: number): Promise<string | null> {
  const used = await queryOne<{ total: number }>(
    `SELECT (SELECT COUNT(*) FROM products WHERE category_id = ?) +
       (SELECT COUNT(*) FROM vendor_products WHERE category_id = ?) AS total`,
    [id, id],
  );
  if ((used?.total ?? 0) > 0) return "Move or delete products in this category first.";
  await run("DELETE FROM categories WHERE id = ?", [id]);
  return null;
}

export async function createBrand(input: {
  name: string;
  tagline: string;
  accent: string;
  country: string;
}): Promise<number> {
  const slug = slugify(input.name);
  const existing = await queryOne<{ id: number }>("SELECT id FROM brands WHERE slug = ?", [slug]);
  if (existing) throw new Error("A brand with that name already exists.");
  const result = await run(
    "INSERT INTO brands (slug, name, tagline, description, accent, country, featured) VALUES (?, ?, ?, '', ?, ?, 1)",
    [slug, input.name, input.tagline, input.accent, input.country],
  );
  return result.meta.last_row_id ?? 0;
}

export async function updateBrand(
  id: number,
  input: { name: string; tagline: string; accent: string; country: string },
): Promise<boolean> {
  const result = await run("UPDATE brands SET name = ?, tagline = ?, accent = ?, country = ? WHERE id = ?", [
    input.name,
    input.tagline,
    input.accent,
    input.country,
    id,
  ]);
  return (result.meta.changes ?? 0) > 0;
}

export async function deleteBrand(id: number): Promise<string | null> {
  const used = await queryOne<{ total: number }>(
    `SELECT (SELECT COUNT(*) FROM products WHERE brand_id = ?) +
       (SELECT COUNT(*) FROM vendor_products WHERE brand_id = ?) AS total`,
    [id, id],
  );
  if ((used?.total ?? 0) > 0) return "Move or delete products from this brand first.";
  await run("DELETE FROM brands WHERE id = ?", [id]);
  return null;
}

/* --------------------------------------------------------------- analytics */

export async function marketplaceAnalytics(): Promise<{
  quotesByMarket: { market: string; total: number }[];
  quotesByStatus: { status: string; total: number }[];
  supplierQuoteCount: number;
  quotedValues: { currency: string; total: number }[];
  topCategories: { name: string; total: number }[];
  sellers: { approved: number; pending: number; suspended: number };
  buyers: { total: number; active: number };
  listings: { status: string; total: number }[];
}> {
  const [quotesByMarket, quotesByStatus, supplierQuotes, quotedValues, topCategories, sellers, buyers, listings] =
    await Promise.all([
      queryAll<{ market: string; total: number }>(
        "SELECT market, COUNT(*) AS total FROM quote_requests GROUP BY market",
      ),
      queryAll<{ status: string; total: number }>(
        "SELECT status, COUNT(*) AS total FROM quote_requests GROUP BY status",
      ),
      queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM vendor_inquiries WHERE quote_price IS NOT NULL"),
      queryAll<{ currency: string; total: number }>(
        "SELECT quote_currency AS currency, COALESCE(SUM(quote_price * COALESCE(quote_quantity, 1)), 0) AS total FROM vendor_inquiries WHERE quote_price IS NOT NULL GROUP BY quote_currency",
      ),
      queryAll<{ name: string; total: number }>(
        `SELECT category_name AS name, COUNT(*) AS total FROM public_catalog GROUP BY category_name ORDER BY total DESC LIMIT 6`,
      ),
      queryAll<{ status: string; total: number }>("SELECT status, COUNT(*) AS total FROM vendors GROUP BY status"),
      queryOne<{ total: number; active: number }>(
        "SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active FROM users WHERE role != 'admin'",
      ),
      queryAll<{ status: string; total: number }>(
        "SELECT status, COUNT(*) AS total FROM vendor_products GROUP BY status",
      ),
    ]);

  const sellerMap = new Map(sellers.map((row) => [row.status, row.total]));
  const listingMap = new Map(listings.map((row) => [row.status, row.total]));

  return {
    quotesByMarket,
    quotesByStatus,
    supplierQuoteCount: supplierQuotes?.total ?? 0,
    quotedValues,
    topCategories,
    sellers: {
      approved: sellerMap.get("approved") ?? 0,
      pending: sellerMap.get("pending") ?? 0,
      suspended: sellerMap.get("suspended") ?? 0,
    },
    buyers: { total: buyers?.total ?? 0, active: buyers?.active ?? 0 },
    listings: Array.from(listingMap.entries()).map(([status, total]) => ({ status, total })),
  };
}

/* ----------------------------------------------------------------- content */

export const CONTENT_DEFAULTS = {
  announcement: "USA & UK trade supply · USD & GBP quotations · Net 30 terms for approved accounts",
  hero_eyebrow: "US-based IT distribution · USA & UK",
  hero_title: "Your Trusted Partner in IT Hardware Distribution",
  hero_subtitle:
    "Business laptops, servers, networking and storage from the brands your customers ask for — held, configured and dispatched by RNR Technology. Stock visibility, configuration services and a named account manager behind every order.",
  sales_email: "sales@rnrtechnologies.net",
  buyer_email: "buyer@rnrtechnologies.net",
  sales_phone_us: "+1 201-431-6433",
  hq_address: "2771 Jerusalem Ave, North Bellmore, NY 11710, USA",
  support_hours: "Monday–Friday · 08:00–18:00 ET (New York)",
};

export type ContentKey = keyof typeof CONTENT_DEFAULTS;

export async function getContent(): Promise<Record<ContentKey, string>> {
  const rows = await queryAll<{ key: string; value: string }>("SELECT key, value FROM settings");
  const map = new Map(rows.map((row) => [row.key, row.value]));
  const result = { ...CONTENT_DEFAULTS };
  for (const key of Object.keys(CONTENT_DEFAULTS) as ContentKey[]) {
    const value = map.get(key);
    if (value) result[key] = value;
  }
  return result;
}

export async function listEmailOutbox(): Promise<
  {
    id: number;
    to: string;
    subject: string;
    body: string;
    kind: string;
    status: string;
    error: string;
    reference: string;
    createdAt: string;
  }[]
> {
  return queryAll<{
    id: number;
    to: string;
    subject: string;
    body: string;
    kind: string;
    status: string;
    error: string;
    reference: string;
    createdAt: string;
  }>(
    `SELECT id, to_email AS "to", subject, body, kind, status, error, reference, created_at AS createdAt
     FROM email_outbox ORDER BY id DESC LIMIT 100`,
  );
}
