import { queryAll, queryOne } from "@/lib/db";
import { ensureLtoCatalogOnce } from "@/lib/db/lto-import";

import type { Availability, Spec } from "./types";

export type SortKey = "newest" | "az" | "brand" | "featured";
export type ProductSource = "house" | "vendor";

export interface ProductSummary {
  /** Listing id inside its own table — unique together with `source`, not across both. */
  id: number;
  source: ProductSource;
  slug: string;
  name: string;
  sku: string;
  model: string;
  mpn: string;
  /** LTO generation ("LTO-9" etc.); empty for non-tape products. */
  ltoGeneration: string;
  shortSpecs: string;
  shipsFrom: string;
  supplierCountry: string;
  leadTime: string;
  availability: Availability;
  stock: number;
  price: number | null;
  featured: boolean;
  createdAt: string;
  brandName: string;
  brandSlug: string;
  brandAccent: string;
  categoryName: string;
  categorySlug: string;
  categoryArt: string;
  subcategory: string;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  vendorId: number | null;
  vendorName: string | null;
}

export interface ProductDetail extends ProductSummary {
  categoryId: number;
  description: string;
  features: string[];
  specs: Spec[];
  warranty: string;
  condition: string;
  brandTagline: string;
  brandDescription: string;
  brandCountry: string;
  brandFounded: string;
  categoryDescription: string;
  vendorSlug: string | null;
  shippingNotes: string;
  images: { url: string; thumbnailUrl: string; alt: string; attribution: string; licenseUrl: string }[];
}

export interface ProductQuery {
  q?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  generation?: string;
  condition?: string;
  supplierCountry?: string;
  availability?: string;
  sort?: string;
  page?: number;
  perPage?: number;
  minPrice?: number;
  maxPrice?: number;
  pricingEnabled?: boolean;
  featuredOnly?: boolean;
  source?: ProductSource;
}

export interface ProductListResult {
  items: ProductSummary[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface CategorySummary {
  id: number;
  slug: string;
  name: string;
  description: string;
  art: string;
  icon: string;
  productCount: number;
}

export interface BrandSummary {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  country: string;
  founded: string;
  featured: boolean;
  productCount: number;
}

const PRODUCT_COLUMNS = `p.listing_id AS id, p.source, p.slug, p.name, p.sku, p.model, p.mpn,
  p.short_specs, p.ships_from, p.supplier_country, p.lead_time,
  p.availability, p.stock, p.price, p.featured, p.created_at,
  p.brand_name, p.brand_slug, p.brand_accent,
  p.category_name, p.category_slug, p.category_art, p.subcategory, p.image_url, p.image_thumb_url,
  p.vendor_id, p.vendor_name`;

const PRODUCT_FROM = "FROM public_catalog p";

const SORTS: Record<SortKey, string> = {
  newest: "p.created_at DESC, p.listing_id DESC",
  az: "p.name COLLATE NOCASE ASC",
  brand: "p.brand_name COLLATE NOCASE ASC, p.name COLLATE NOCASE ASC",
  featured: "p.featured DESC, p.created_at DESC, p.listing_id DESC",
};

const AVAILABILITY_VALUES = new Set(["in_stock", "low_stock", "pre_order", "backorder"]);

interface ProductRow {
  id: number;
  source: string;
  slug: string;
  name: string;
  sku: string;
  model: string;
  mpn: string;
  lto_generation: string;
  short_specs: string;
  ships_from: string;
  supplier_country: string;
  lead_time: string;
  availability: string;
  stock: number;
  price: number | null;
  featured: number;
  created_at: string;
  brand_name: string;
  brand_slug: string;
  brand_accent: string;
  category_name: string;
  category_slug: string;
  category_art: string;
  subcategory: string;
  image_url: string | null;
  image_thumb_url: string | null;
  vendor_id: number | null;
  vendor_name: string | null;
}

function mapProduct(row: ProductRow): ProductSummary {
  return {
    id: row.id,
    source: row.source === "vendor" ? "vendor" : "house",
    slug: row.slug,
    name: row.name,
    sku: row.sku,
    model: row.model,
    mpn: row.mpn || row.model,
    ltoGeneration: row.lto_generation || "",
    shortSpecs: row.short_specs,
    shipsFrom: row.ships_from,
    supplierCountry: row.supplier_country,
    leadTime: row.lead_time,
    availability: (row.availability as Availability) ?? "in_stock",
    stock: row.stock,
    price: row.price,
    featured: Boolean(row.featured),
    createdAt: row.created_at,
    brandName: row.brand_name,
    brandSlug: row.brand_slug,
    brandAccent: row.brand_accent,
    categoryName: row.category_name,
    categorySlug: row.category_slug,
    categoryArt: row.category_art,
    subcategory: row.subcategory || "Other",
    imageUrl: row.image_url,
    thumbnailUrl: row.image_thumb_url,
    vendorId: row.vendor_id,
    vendorName: row.vendor_name,
  };
}

function normaliseSort(sort: string | undefined): SortKey {
  return sort && sort in SORTS ? (sort as SortKey) : "newest";
}

export function parseNumber(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function listProducts(query: ProductQuery = {}): Promise<ProductListResult> {
  await ensureLtoCatalogOnce();
  const perPage = Math.min(Math.max(query.perPage ?? 12, 1), 48);
  const page = Math.max(query.page ?? 1, 1);
  const where: string[] = [];
  const params: unknown[] = [];

  const term = query.q?.trim();
  if (term) {
    const like = `%${term}%`;
    where.push(
      "(p.name LIKE ? OR p.sku LIKE ? OR p.model LIKE ? OR p.mpn LIKE ? OR p.short_specs LIKE ? OR p.brand_name LIKE ? OR p.category_name LIKE ?)",
    );
    params.push(like, like, like, like, like, like, like);
  }

  if (query.category) {
    where.push("p.category_slug = ?");
    params.push(query.category);
  }

  if (query.subcategory) {
    where.push("p.subcategory = ?");
    params.push(query.subcategory);
  }

  if (query.brand) {
    where.push("p.brand_slug = ?");
    params.push(query.brand);
  }

  if (query.generation) {
    where.push("p.lto_generation = ?");
    params.push(query.generation);
  }

  if (query.condition) {
    where.push("p.condition = ?");
    params.push(query.condition);
  }

  if (query.supplierCountry) {
    where.push("p.supplier_country = ?");
    params.push(query.supplierCountry);
  }

  if (query.availability && AVAILABILITY_VALUES.has(query.availability)) {
    where.push("p.availability = ?");
    params.push(query.availability);
  }

  if (query.featuredOnly) {
    where.push("p.featured = 1");
  }

  if (query.source) {
    where.push("p.source = ?");
    params.push(query.source);
  }

  if (
    query.pricingEnabled &&
    (typeof query.minPrice === "number" || typeof query.maxPrice === "number")
  ) {
    // Seller listings never expose a public price, so a price band intentionally
    // matches house stock only.
    where.push("p.price IS NOT NULL");
    if (typeof query.minPrice === "number") {
      where.push("p.price >= ?");
      params.push(query.minPrice);
    }
    if (typeof query.maxPrice === "number") {
      where.push("p.price <= ?");
      params.push(query.maxPrice);
    }
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const orderSql = SORTS[normaliseSort(query.sort)];

  const totalRow = await queryOne<{ total: number }>(
    `SELECT COUNT(*) AS total ${PRODUCT_FROM} ${whereSql}`,
    params,
  );
  const total = totalRow?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * perPage;

  const rows = await queryAll<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} ${PRODUCT_FROM} ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`,
    [...params, perPage, offset],
  );

  return {
    items: rows.map(mapProduct),
    total,
    page: safePage,
    perPage,
    totalPages,
  };
}

export interface SubcategorySummary {
  categorySlug: string;
  name: string;
  productCount: number;
}

export interface GenerationSummary {
  generation: string;
  productCount: number;
}

/** LTO generations present in the catalogue, ordered newest first. */
export async function listGenerations(): Promise<GenerationSummary[]> {
  await ensureLtoCatalogOnce();
  const rows = await queryAll<{ generation: string; product_count: number }>(
    `SELECT lto_generation AS generation, COUNT(*) AS product_count
     FROM public_catalog
     WHERE lto_generation <> ''
     GROUP BY lto_generation
     ORDER BY lto_generation DESC`,
  );
  return rows.map((row) => ({ generation: row.generation, productCount: row.product_count }));
}

export async function listSubcategories(categorySlug?: string): Promise<SubcategorySummary[]> {
  const rows = await queryAll<{ category_slug: string; subcategory: string; product_count: number }>(
    `SELECT category_slug, subcategory, COUNT(*) AS product_count
     FROM public_catalog
     ${categorySlug ? "WHERE category_slug = ?" : ""}
     GROUP BY category_slug, subcategory
     ORDER BY category_slug ASC, product_count DESC, subcategory ASC`,
    categorySlug ? [categorySlug] : [],
  );
  return rows.map((row) => ({
    categorySlug: row.category_slug,
    name: row.subcategory,
    productCount: row.product_count,
  }));
}

export async function listFeatured(limit = 8): Promise<ProductSummary[]> {
  await ensureLtoCatalogOnce();
  const rows = await queryAll<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} ${PRODUCT_FROM} WHERE p.featured = 1
     ORDER BY p.created_at DESC LIMIT ?`,
    [limit],
  );
  return rows.map(mapProduct);
}

export async function listRelated(productSlug: string, categorySlug: string, limit = 4) {
  const rows = await queryAll<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} ${PRODUCT_FROM}
     WHERE p.category_slug = ? AND p.slug != ?
     ORDER BY p.featured DESC, p.created_at DESC LIMIT ?`,
    [categorySlug, productSlug, limit],
  );
  return rows.map(mapProduct);
}

interface ProductDetailRow extends ProductRow {
  description: string;
  features: string;
  specs: string;
  warranty: string;
  condition: string;
  category_id: number;
  brand_tagline: string;
  brand_description: string;
  brand_country: string;
  brand_founded: string;
  category_description: string;
  vendor_slug: string | null;
  shipping_notes: string;
}

function parseJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  await ensureLtoCatalogOnce();
  const row = await queryOne<ProductDetailRow>(
    `SELECT ${PRODUCT_COLUMNS}, p.description, p.features, p.specs, p.warranty, p.condition,
       p.category_id, p.brand_tagline, p.brand_description, p.brand_country, p.brand_founded,
       p.category_description, p.vendor_slug, p.shipping_notes
     ${PRODUCT_FROM} WHERE p.slug = ?`,
    [slug],
  );
  if (!row) return null;

  const images =
    row.source === "vendor"
      ? await queryAll<{
          url: string;
          thumbnail_url: string;
          alt: string;
          attribution?: string;
          license_url?: string;
        }>(
          "SELECT url, url AS thumbnail_url, alt FROM vendor_product_images WHERE vendor_product_id = ? ORDER BY sort_order, id",
          [row.id],
        )
      : await queryAll<{
          url: string;
          thumbnail_url: string;
          alt: string;
          attribution?: string;
          license_url?: string;
        }>(
          "SELECT url, thumbnail_url, alt, attribution, license_url FROM product_images WHERE product_id = ? ORDER BY sort_order, id",
          [row.id],
        );

  return {
    ...mapProduct(row),
    categoryId: row.category_id,
    description: row.description,
    features: parseJson<string[]>(row.features, []),
    specs: parseJson<Spec[]>(row.specs, []),
    warranty: row.warranty,
    condition: row.condition,
    brandTagline: row.brand_tagline,
    brandDescription: row.brand_description,
    brandCountry: row.brand_country,
    brandFounded: row.brand_founded,
    categoryDescription: row.category_description,
    vendorSlug: row.vendor_slug,
    shippingNotes: row.shipping_notes,
    images: images.map((image) => ({
      url: image.url,
      thumbnailUrl: image.thumbnail_url || image.url,
      alt: image.alt,
      attribution: image.attribution || "",
      licenseUrl: image.license_url || "",
    })),
  };
}

export async function getProductsBySlugs(slugs: string[]): Promise<ProductDetail[]> {
  const unique = Array.from(new Set(slugs.filter(Boolean))).slice(0, 4);
  if (unique.length === 0) return [];
  const products = await Promise.all(unique.map((slug) => getProduct(slug)));
  return products.filter((product): product is ProductDetail => product !== null);
}

export async function listCategories(): Promise<CategorySummary[]> {
  await ensureLtoCatalogOnce();
  const rows = await queryAll<{
    id: number;
    slug: string;
    name: string;
    description: string;
    art: string;
    icon: string;
    product_count: number;
  }>(
    `SELECT c.id, c.slug, c.name, c.description, c.art, c.icon,
       (SELECT COUNT(*) FROM public_catalog pc WHERE pc.category_id = c.id) AS product_count
     FROM categories c ORDER BY c.sort_order ASC, c.name ASC`,
  );
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    art: row.art,
    icon: row.icon,
    productCount: row.product_count,
  }));
}

export async function getCategory(slug: string): Promise<CategorySummary | null> {
  const categories = await listCategories();
  return categories.find((category) => category.slug === slug) ?? null;
}

export async function listBrands(): Promise<BrandSummary[]> {
  const rows = await queryAll<{
    id: number;
    slug: string;
    name: string;
    tagline: string;
    description: string;
    accent: string;
    country: string;
    founded: string;
    featured: number;
    product_count: number;
  }>(
    `SELECT b.id, b.slug, b.name, b.tagline, b.description, b.accent, b.country, b.founded,
       b.featured,
       (SELECT COUNT(*) FROM public_catalog pc WHERE pc.brand_slug = b.slug) AS product_count
     FROM brands b ORDER BY b.featured DESC, b.name ASC`,
  );
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    accent: row.accent,
    country: row.country,
    founded: row.founded,
    featured: Boolean(row.featured),
    productCount: row.product_count,
  }));
}

export async function getBrand(slug: string): Promise<BrandSummary | null> {
  const brands = await listBrands();
  return brands.find((brand) => brand.slug === slug) ?? null;
}

export interface SitemapProduct {
  slug: string;
  lastModified: string;
}

/** Published slugs for the sitemap, read from the same public view as the browse pages. */
export async function listSitemapProducts(): Promise<SitemapProduct[]> {
  const rows = await queryAll<{ slug: string; created_at: string }>(
    "SELECT p.slug, p.created_at FROM public_catalog p ORDER BY p.slug",
  );
  return rows.map((row) => ({ slug: row.slug, lastModified: row.created_at }));
}

export async function countProducts(): Promise<number> {
  const row = await queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM public_catalog");
  return row?.total ?? 0;
}

export interface DashboardStats {
  products: number;
  categories: number;
  brands: number;
  lowStock: number;
  quotes: number;
  openQuotes: number;
  resellers: number;
  pendingResellers: number;
  vendorListings: number;
  listingsInReview: number;
  approvedListings: number;
  vendors: number;
  pendingVendors: number;
  vendorInquiries: number;
}

export async function dashboardStats(): Promise<DashboardStats> {
  const [
    products,
    categories,
    brands,
    lowStock,
    quotes,
    openQuotes,
    resellers,
    pendingResellers,
    vendorListings,
    listingsInReview,
    approvedListings,
    vendors,
    pendingVendors,
    vendorInquiries,
  ] = await Promise.all([
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM public_catalog"),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM categories"),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM brands"),
    queryOne<{ total: number }>(
      "SELECT COUNT(*) AS total FROM public_catalog WHERE availability IN ('low_stock','backorder') OR stock < 20",
    ),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM quote_requests"),
    queryOne<{ total: number }>(
      "SELECT COUNT(*) AS total FROM quote_requests WHERE status IN ('new','reviewing')",
    ),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM users WHERE role = 'reseller'"),
    queryOne<{ total: number }>(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'reseller' AND status = 'pending'",
    ),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM vendor_products"),
    queryOne<{ total: number }>(
      "SELECT COUNT(*) AS total FROM vendor_products WHERE status IN ('pending','changes_requested')",
    ),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM vendor_products WHERE status = 'approved'"),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM vendors"),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM vendors WHERE status = 'pending'"),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM vendor_inquiries"),
  ]);

  return {
    products: products?.total ?? 0,
    categories: categories?.total ?? 0,
    brands: brands?.total ?? 0,
    lowStock: lowStock?.total ?? 0,
    quotes: quotes?.total ?? 0,
    openQuotes: openQuotes?.total ?? 0,
    resellers: resellers?.total ?? 0,
    pendingResellers: pendingResellers?.total ?? 0,
    vendorListings: vendorListings?.total ?? 0,
    listingsInReview: listingsInReview?.total ?? 0,
    approvedListings: approvedListings?.total ?? 0,
    vendors: vendors?.total ?? 0,
    pendingVendors: pendingVendors?.total ?? 0,
    vendorInquiries: vendorInquiries?.total ?? 0,
  };
}
