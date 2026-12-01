import { queryAll, queryOne, run } from "@/lib/db";
import { slugify } from "@/lib/format";

import type { Spec } from "./types";

export type VendorStatus = "pending" | "approved" | "suspended";
export type ListingStatus = "pending" | "approved" | "rejected" | "changes_requested" | "suspended";
export type InquiryStatus = "new" | "reviewing" | "quoted" | "closed";

export const LISTING_STATUSES: ListingStatus[] = [
  "pending",
  "approved",
  "rejected",
  "changes_requested",
  "suspended",
];

export const VENDOR_STATUSES: VendorStatus[] = ["pending", "approved", "suspended"];

export class MarketplaceError extends Error {
  field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = "MarketplaceError";
    this.field = field;
  }
}

export interface Vendor {
  id: number;
  userId: number;
  slug: string;
  name: string;
  description: string;
  website: string;
  phone: string;
  email: string;
  country: string;
  contactName: string;
  addressLine1: string;
  city: string;
  region: string;
  postalCode: string;
  verification: string;
  shipsTo: string;
  leadTime: string;
  shippingNotes: string;
  featured: boolean;
  status: VendorStatus;
  statusReason: string;
  createdAt: string;
  approvedAt: string | null;
}

export interface VendorProfileInput {
  name: string;
  description: string;
  website: string;
  phone: string;
  email: string;
  country: string;
  contactName: string;
  addressLine1: string;
  city: string;
  region: string;
  postalCode: string;
  verification: string;
  shipsTo: string;
  leadTime: string;
  shippingNotes: string;
}

export interface VendorListing {
  id: number;
  vendorId: number;
  slug: string;
  sku: string;
  name: string;
  model: string;
  mpn: string;
  shipsFrom: string;
  leadTime: string;
  shippingNotes: string;
  featured: boolean;
  brandId: number;
  brandName: string;
  categoryId: number;
  categoryName: string;
  shortSpecs: string;
  description: string;
  features: string[];
  specs: Spec[];
  warranty: string;
  condition: string;
  countryOfStock: string;
  askingPrice: number | null;
  currency: string;
  status: ListingStatus;
  statusReason: string;
  submittedAt: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  quantity: number;
  lowStockThreshold: number;
  images: ListingImage[];
}

export interface ListingImage {
  id: number;
  url: string;
  alt: string;
}

export interface VendorListingInput {
  name: string;
  brandId: number;
  categoryId: number;
  model: string;
  mpn: string;
  shipsFrom: string;
  leadTime: string;
  shippingNotes: string;
  featured: boolean;
  sku: string;
  shortSpecs: string;
  description: string;
  features: string[];
  specs: Spec[];
  warranty: string;
  condition: string;
  countryOfStock: string;
  askingPrice: number | null;
  currency: string;
  quantity: number;
  lowStockThreshold: number;
  newImages: { url: string; alt: string }[];
  removedImageIds: number[];
}

export interface VendorInquiry {
  id: number;
  vendorId: number;
  vendorName: string;
  vendorProductId: number | null;
  productName: string;
  quantity: number;
  requirements: string;
  status: InquiryStatus;
  vendorResponse: string;
  quotePrice: number | null;
  quoteCurrency: string;
  quoteQuantity: number | null;
  quoteLeadTime: string;
  quoteShipping: number | null;
  quoteWarranty: string;
  quoteValidUntil: string;
  quoteNotes: string;
  quotedAt: string | null;
  reference: string;
  requestCurrency: string;
  requestMarket: string;
  company: string;
  contactName: string;
  city: string;
  country: string;
  buyerEmail: string;
  buyerPhone: string;
  createdAt: string;
}

interface VendorRow {
  id: number;
  user_id: number;
  slug: string;
  name: string;
  description: string;
  website: string;
  phone: string;
  email: string;
  country: string;
  contact_name: string;
  address_line1: string;
  city: string;
  region: string;
  postal_code: string;
  verification: string;
  ships_to: string;
  lead_time: string;
  shipping_notes: string;
  featured: number;
  status: string;
  status_reason: string;
  created_at: string;
  approved_at: string | null;
}

interface ListingRow {
  id: number;
  vendor_id: number;
  vendor_name?: string;
  vendor_slug?: string;
  vendor_email?: string;
  slug: string;
  sku: string;
  name: string;
  model: string;
  mpn: string;
  ships_from: string;
  lead_time: string;
  shipping_notes: string;
  featured: number;
  brand_id: number;
  brand_name: string;
  category_id: number;
  category_name: string;
  short_specs: string;
  description: string;
  features: string;
  specs: string;
  warranty: string;
  condition: string;
  country_of_stock: string;
  asking_price: number | null;
  currency: string;
  status: string;
  status_reason: string;
  submitted_at: string;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  quantity: number | null;
  low_stock_threshold: number | null;
}

function mapVendor(row: VendorRow): Vendor {
  return {
    id: row.id,
    userId: row.user_id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    website: row.website,
    phone: row.phone,
    email: row.email,
    country: row.country,
    contactName: row.contact_name,
    addressLine1: row.address_line1,
    city: row.city,
    region: row.region,
    postalCode: row.postal_code,
    verification: row.verification,
    shipsTo: row.ships_to,
    leadTime: row.lead_time,
    shippingNotes: row.shipping_notes,
    featured: Boolean(row.featured),
    status: (row.status as VendorStatus) ?? "pending",
    statusReason: row.status_reason,
    createdAt: row.created_at,
    approvedAt: row.approved_at,
  };
}

function parseJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function mapListing(row: ListingRow, images: ListingImage[] = []): VendorListing {
  return {
    id: row.id,
    vendorId: row.vendor_id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    model: row.model,
    mpn: row.mpn || row.model,
    shipsFrom: row.ships_from,
    leadTime: row.lead_time,
    shippingNotes: row.shipping_notes,
    featured: Boolean(row.featured),
    brandId: row.brand_id,
    brandName: row.brand_name,
    categoryId: row.category_id,
    categoryName: row.category_name,
    shortSpecs: row.short_specs,
    description: row.description,
    features: parseJson<string[]>(row.features, []),
    specs: parseJson<Spec[]>(row.specs, []),
    warranty: row.warranty,
    condition: row.condition,
    countryOfStock: row.country_of_stock,
    askingPrice: row.asking_price,
    currency: row.currency,
    status: (row.status as ListingStatus) ?? "pending",
    statusReason: row.status_reason,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    quantity: row.quantity ?? 0,
    lowStockThreshold: row.low_stock_threshold ?? 10,
    images,
  };
}

const LISTING_SELECT = `SELECT vp.id, vp.vendor_id, vp.slug, vp.sku, vp.name, vp.model, vp.mpn,
  vp.ships_from, vp.lead_time, vp.shipping_notes, vp.featured,
  vp.brand_id, b.name AS brand_name, vp.category_id, c.name AS category_name,
  vp.short_specs, vp.description, vp.features, vp.specs, vp.warranty, vp.condition,
  vp.country_of_stock, vp.asking_price, vp.currency, vp.status, vp.status_reason,
  vp.submitted_at, vp.reviewed_at, vp.created_at, vp.updated_at,
  COALESCE(vi.quantity, 0) AS quantity, COALESCE(vi.low_stock_threshold, 10) AS low_stock_threshold
  FROM vendor_products vp
  JOIN brands b ON b.id = vp.brand_id
  JOIN categories c ON c.id = vp.category_id
  LEFT JOIN vendor_inventory vi ON vi.vendor_product_id = vp.id`;

const LISTING_SELECT_ADMIN = `SELECT vp.id, vp.vendor_id, vp.slug, vp.sku, vp.name, vp.model, vp.mpn,
  vp.ships_from, vp.lead_time, vp.shipping_notes, vp.featured,
  vp.brand_id, b.name AS brand_name, vp.category_id, c.name AS category_name,
  vp.short_specs, vp.description, vp.features, vp.specs, vp.warranty, vp.condition,
  vp.country_of_stock, vp.asking_price, vp.currency, vp.status, vp.status_reason,
  vp.submitted_at, vp.reviewed_at, vp.created_at, vp.updated_at,
  COALESCE(vi.quantity, 0) AS quantity, COALESCE(vi.low_stock_threshold, 10) AS low_stock_threshold,
  v.status AS vendor_status, v.slug AS vendor_slug, v.name AS vendor_name
  FROM vendor_products vp
  JOIN vendors v ON v.id = vp.vendor_id
  JOIN brands b ON b.id = vp.brand_id
  JOIN categories c ON c.id = vp.category_id
  LEFT JOIN vendor_inventory vi ON vi.vendor_product_id = vp.id`;

async function loadImages(listingIds: number[]): Promise<Map<number, ListingImage[]>> {
  const map = new Map<number, ListingImage[]>();
  if (listingIds.length === 0) return map;
  const placeholders = listingIds.map(() => "?").join(", ");
  const rows = await queryAll<{ id: number; vendor_product_id: number; url: string; alt: string }>(
    `SELECT id, vendor_product_id, url, alt FROM vendor_product_images
     WHERE vendor_product_id IN (${placeholders}) ORDER BY sort_order, id`,
    listingIds,
  );
  for (const row of rows) {
    const list = map.get(row.vendor_product_id) ?? [];
    list.push({ id: row.id, url: row.url, alt: row.alt });
    map.set(row.vendor_product_id, list);
  }
  return map;
}

/* ------------------------------------------------------------------ vendors */

export async function getVendorByUserId(userId: number): Promise<Vendor | null> {
  const row = await queryOne<VendorRow>("SELECT * FROM vendors WHERE user_id = ?", [userId]);
  return row ? mapVendor(row) : null;
}

export async function getVendorById(vendorId: number): Promise<Vendor | null> {
  const row = await queryOne<VendorRow>("SELECT * FROM vendors WHERE id = ?", [vendorId]);
  return row ? mapVendor(row) : null;
}

async function uniqueVendorSlug(name: string): Promise<string> {
  const base = slugify(name) || "seller";
  let candidate = base;
  let counter = 1;
  while (await queryOne<{ id: number }>("SELECT id FROM vendors WHERE slug = ?", [candidate])) {
    counter += 1;
    candidate = `${base}-${counter}`;
  }
  return candidate;
}

export async function createVendorApplication(
  userId: number,
  input: VendorProfileInput,
): Promise<Vendor> {
  const existing = await getVendorByUserId(userId);
  if (existing) throw new MarketplaceError("This account already has a seller profile.");

  const slug = await uniqueVendorSlug(input.name);
  const inserted = await run(
    `INSERT INTO vendors
      (user_id, slug, name, description, website, phone, email, country,
       contact_name, address_line1, city, region, postal_code, verification, ships_to, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      userId,
      slug,
      input.name,
      input.description,
      input.website,
      input.phone,
      input.email,
      input.country,
      input.contactName,
      input.addressLine1,
      input.city,
      input.region,
      input.postalCode,
      input.verification,
      input.shipsTo || "United States, United Kingdom",
    ],
  );

  const vendor = await getVendorById(inserted.meta.last_row_id);
  if (!vendor) throw new MarketplaceError("The seller profile could not be created.");
  return vendor;
}

export async function updateVendorProfile(
  vendorId: number,
  input: VendorProfileInput,
): Promise<void> {
  await run(
    `UPDATE vendors SET name = ?, description = ?, website = ?, phone = ?, email = ?, country = ?,
       contact_name = ?, address_line1 = ?, city = ?, region = ?, postal_code = ?, ships_to = ?,
       lead_time = ?, shipping_notes = ?
     WHERE id = ?`,
    [
      input.name,
      input.description,
      input.website,
      input.phone,
      input.email,
      input.country,
      input.contactName,
      input.addressLine1,
      input.city,
      input.region,
      input.postalCode,
      input.shipsTo,
      input.leadTime,
      input.shippingNotes,
      vendorId,
    ],
  );
}

export async function setVendorFeatured(vendorId: number, featured: boolean): Promise<boolean> {
  const result = await run("UPDATE vendors SET featured = ? WHERE id = ?", [featured ? 1 : 0, vendorId]);
  return (result.meta.changes ?? 0) > 0;
}

export async function listFeaturedVendors(limit = 3): Promise<Vendor[]> {
  const rows = await queryAll<VendorRow>(
    "SELECT * FROM vendors WHERE status = 'approved' AND featured = 1 ORDER BY approved_at DESC LIMIT ?",
    [limit],
  );
  return rows.map(mapVendor);
}

export async function listVendors(): Promise<(Vendor & { listingCount: number; userName: string })[]> {
  const rows = await queryAll<VendorRow & { listing_count: number; user_name: string }>(
    `SELECT v.*, u.full_name AS user_name,
       (SELECT COUNT(*) FROM vendor_products vp WHERE vp.vendor_id = v.id) AS listing_count
     FROM vendors v JOIN users u ON u.id = v.user_id
     ORDER BY CASE v.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, v.name ASC`,
  );
  return rows.map((row) => ({
    ...mapVendor(row),
    listingCount: row.listing_count,
    userName: row.user_name,
  }));
}

export async function setVendorStatus(
  adminUserId: number,
  vendorId: number,
  status: VendorStatus,
  reason: string,
): Promise<void> {
  if (!VENDOR_STATUSES.includes(status)) throw new MarketplaceError("Unknown seller status.");
  await run(
    `UPDATE vendors SET status = ?, status_reason = ?,
       approved_at = CASE WHEN ? = 'approved' THEN COALESCE(approved_at, datetime('now')) ELSE approved_at END
     WHERE id = ?`,
    [status, reason, status, vendorId],
  );
  void adminUserId;
}

/* ---------------------------------------------------------------- listings */

async function assertApprovedVendor(vendorId: number): Promise<Vendor> {
  const vendor = await getVendorById(vendorId);
  if (!vendor) throw new MarketplaceError("Seller profile not found.");
  if (vendor.status !== "approved") {
    throw new MarketplaceError(
      vendor.status === "pending"
        ? "Your seller account is awaiting approval before listings can be published."
        : "Your seller account is suspended. Contact the marketplace team.",
    );
  }
  return vendor;
}

async function uniqueListingSlug(base: string): Promise<string> {
  const root = (slugify(base) || "listing").slice(0, 68);
  let candidate = root;
  let counter = 1;
  for (;;) {
    const clash = await queryOne<{ hit: number }>(
      `SELECT 1 AS hit FROM products WHERE slug = ?
       UNION ALL
       SELECT 1 AS hit FROM vendor_products WHERE slug = ?`,
      [candidate, candidate],
    );
    if (!clash) return candidate;
    counter += 1;
    candidate = `${root}-${counter}`;
  }
}

async function assertSkuAvailable(vendorId: number, sku: string, excludeId?: number) {
  const clash = await queryOne<{ id: number }>(
    "SELECT id FROM vendor_products WHERE vendor_id = ? AND sku = ? AND id != ?",
    [vendorId, sku, excludeId ?? 0],
  );
  if (clash) throw new MarketplaceError("You already have a listing with that SKU.", "sku");
}

async function insertImages(
  listingId: number,
  images: { url: string; alt: string }[],
  startOrder = 0,
): Promise<void> {
  for (const [index, image] of images.entries()) {
    await run(
      "INSERT INTO vendor_product_images (vendor_product_id, url, alt, sort_order) VALUES (?, ?, ?, ?)",
      [listingId, image.url, image.alt, startOrder + index],
    );
  }
}

async function removeImages(listingId: number, imageIds: number[]): Promise<void> {
  if (imageIds.length === 0) return;
  const placeholders = imageIds.map(() => "?").join(", ");
  await run(
    `DELETE FROM vendor_product_images WHERE vendor_product_id = ? AND id IN (${placeholders})`,
    [listingId, ...imageIds],
  );
}

export async function listVendorListings(
  vendorId: number,
  options: { status?: string; q?: string } = {},
): Promise<VendorListing[]> {
  const where = ["vp.vendor_id = ?"];
  const params: unknown[] = [vendorId];

  if (options.status && LISTING_STATUSES.includes(options.status as ListingStatus)) {
    where.push("vp.status = ?");
    params.push(options.status);
  }
  if (options.q?.trim()) {
    const like = `%${options.q.trim()}%`;
    where.push("(vp.name LIKE ? OR vp.sku LIKE ? OR b.name LIKE ?)");
    params.push(like, like, like);
  }

  const rows = await queryAll<ListingRow>(
    `${LISTING_SELECT} WHERE ${where.join(" AND ")} ORDER BY vp.updated_at DESC, vp.id DESC`,
    params,
  );
  const images = await loadImages(rows.map((row) => row.id));
  return rows.map((row) => mapListing(row, images.get(row.id) ?? []));
}

export async function getVendorListing(vendorId: number, listingId: number): Promise<VendorListing | null> {
  const row = await queryOne<ListingRow>(
    `${LISTING_SELECT} WHERE vp.id = ? AND vp.vendor_id = ?`,
    [listingId, vendorId],
  );
  if (!row) return null;
  const images = await loadImages([row.id]);
  return mapListing(row, images.get(row.id) ?? []);
}

export async function createVendorListing(
  vendorId: number,
  input: VendorListingInput,
): Promise<VendorListing> {
  await assertApprovedVendor(vendorId);
  await assertSkuAvailable(vendorId, input.sku);

  const slug = await uniqueListingSlug(`${input.name} ${input.sku}`);
  const inserted = await run(
    `INSERT INTO vendor_products
      (vendor_id, slug, sku, name, brand_id, category_id, model, mpn, short_specs, description,
       features, specs, warranty, condition, country_of_stock, ships_from, lead_time, shipping_notes,
       asking_price, currency, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      vendorId,
      slug,
      input.sku,
      input.name,
      input.brandId,
      input.categoryId,
      input.model,
      input.mpn,
      input.shortSpecs,
      input.description,
      JSON.stringify(input.features),
      JSON.stringify(input.specs),
      input.warranty,
      input.condition,
      input.countryOfStock,
      input.shipsFrom,
      input.leadTime,
      input.shippingNotes,
      input.askingPrice,
      input.currency,
    ],
  );

  const listingId = inserted.meta.last_row_id;
  await run(
    "INSERT INTO vendor_inventory (vendor_product_id, quantity, low_stock_threshold) VALUES (?, ?, ?)",
    [listingId, input.quantity, input.lowStockThreshold],
  );
  await insertImages(listingId, input.newImages);

  const created = await getVendorListing(vendorId, listingId);
  if (!created) throw new MarketplaceError("The listing could not be created.");
  return created;
}

/**
 * Vendor edits always return the listing to review, except when it is suspended —
 * suspended listings are frozen until an administrator reinstates them.
 */
export async function updateVendorListing(
  vendorId: number,
  listingId: number,
  input: VendorListingInput,
): Promise<VendorListing> {
  const existing = await getVendorListing(vendorId, listingId);
  if (!existing) throw new MarketplaceError("Listing not found.");

  await assertApprovedVendor(vendorId);
  if (existing.status === "suspended") {
    throw new MarketplaceError("This listing is suspended and can no longer be edited.");
  }
  await assertSkuAvailable(vendorId, input.sku, listingId);

  await run(
    `UPDATE vendor_products SET
       sku = ?, name = ?, brand_id = ?, category_id = ?, model = ?, mpn = ?, short_specs = ?,
       description = ?, features = ?, specs = ?, warranty = ?, condition = ?, country_of_stock = ?,
       ships_from = ?, lead_time = ?, shipping_notes = ?,
       asking_price = ?, currency = ?, status = 'pending', status_reason = '',
       reviewed_at = NULL, reviewed_by = NULL, updated_at = datetime('now')
     WHERE id = ? AND vendor_id = ?`,
    [
      input.sku,
      input.name,
      input.brandId,
      input.categoryId,
      input.model,
      input.mpn,
      input.shortSpecs,
      input.description,
      JSON.stringify(input.features),
      JSON.stringify(input.specs),
      input.warranty,
      input.condition,
      input.countryOfStock,
      input.shipsFrom,
      input.leadTime,
      input.shippingNotes,
      input.askingPrice,
      input.currency,
      listingId,
      vendorId,
    ],
  );

  await run(
    `INSERT INTO vendor_inventory (vendor_product_id, quantity, low_stock_threshold)
     VALUES (?, ?, ?)
     ON CONFLICT(vendor_product_id) DO UPDATE SET
       quantity = excluded.quantity,
       low_stock_threshold = excluded.low_stock_threshold,
       updated_at = datetime('now')`,
    [listingId, input.quantity, input.lowStockThreshold],
  );

  await removeImages(listingId, input.removedImageIds);
  await insertImages(listingId, input.newImages, existing.images.length);

  const updated = await getVendorListing(vendorId, listingId);
  if (!updated) throw new MarketplaceError("The listing could not be saved.");
  return updated;
}

export async function deleteVendorListing(vendorId: number, listingId: number): Promise<boolean> {
  const existing = await getVendorListing(vendorId, listingId);
  if (!existing) return false;
  await run("DELETE FROM vendor_products WHERE id = ? AND vendor_id = ?", [listingId, vendorId]);
  return true;
}

export async function updateVendorInventory(
  vendorId: number,
  listingId: number,
  quantity: number,
  lowStockThreshold: number,
): Promise<boolean> {
  const existing = await getVendorListing(vendorId, listingId);
  if (!existing) return false;
  if (existing.status === "suspended") {
    throw new MarketplaceError("Suspended listings cannot take stock updates.");
  }
  await run(
    `INSERT INTO vendor_inventory (vendor_product_id, quantity, low_stock_threshold)
     VALUES (?, ?, ?)
     ON CONFLICT(vendor_product_id) DO UPDATE SET
       quantity = excluded.quantity,
       low_stock_threshold = excluded.low_stock_threshold,
       updated_at = datetime('now')`,
    [listingId, quantity, lowStockThreshold],
  );
  return true;
}

export interface VendorListingCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
  changes_requested: number;
  suspended: number;
}

export async function vendorListingCounts(vendorId: number): Promise<VendorListingCounts> {
  const rows = await queryAll<{ status: string; total: number }>(
    "SELECT status, COUNT(*) AS total FROM vendor_products WHERE vendor_id = ? GROUP BY status",
    [vendorId],
  );
  const counts: VendorListingCounts = {
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    changes_requested: 0,
    suspended: 0,
  };
  for (const row of rows) {
    counts.all += row.total;
    if (row.status in counts) counts[row.status as ListingStatus] = row.total;
  }
  return counts;
}

export async function vendorInventoryUnits(vendorId: number): Promise<number> {
  const row = await queryOne<{ total: number }>(
    `SELECT COALESCE(SUM(vi.quantity), 0) AS total
     FROM vendor_inventory vi JOIN vendor_products vp ON vp.id = vi.vendor_product_id
     WHERE vp.vendor_id = ?`,
    [vendorId],
  );
  return row?.total ?? 0;
}

/* --------------------------------------------------------------- inquiries */

interface InquiryRow {
  id: number;
  vendor_id: number;
  vendor_name: string;
  vendor_product_id: number | null;
  quote_request_id: number;
  request_currency: string;
  request_market: string;
  product_name: string;
  quantity: number;
  requirements: string;
  status: string;
  vendor_response: string;
  quote_price: number | null;
  quote_currency: string;
  quote_quantity: number | null;
  quote_lead_time: string;
  quote_shipping: number | null;
  quote_warranty: string;
  quote_valid_until: string;
  quote_notes: string;
  quoted_at: string | null;
  reference: string;
  company: string;
  full_name: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  created_at: string;
}

const INQUIRY_SELECT = `SELECT vi.id, vi.vendor_id, v.name AS vendor_name, vi.vendor_product_id,
  vi.quote_request_id, vi.product_name, vi.quantity, vi.requirements, vi.status, vi.vendor_response,
  vi.quote_price, vi.quote_currency, vi.quote_quantity, vi.quote_lead_time, vi.quote_shipping,
  vi.quote_warranty, vi.quote_valid_until, vi.quote_notes, vi.quoted_at,
  qr.reference, qr.currency AS request_currency, qr.market AS request_market,
  qr.company, qr.full_name, qr.city, qr.country, qr.email, qr.phone, vi.created_at
  FROM vendor_inquiries vi
  JOIN vendors v ON v.id = vi.vendor_id
  JOIN quote_requests qr ON qr.id = vi.quote_request_id`;

// Buyer contact details are deliberately not selected for seller views: the
// marketplace desk owns the quotation and the buyer relationship.
const INQUIRY_SELECT_VENDOR = `SELECT vi.id, vi.vendor_id, v.name AS vendor_name, vi.vendor_product_id,
  vi.quote_request_id, vi.product_name, vi.quantity, vi.requirements, vi.status, vi.vendor_response,
  vi.quote_price, vi.quote_currency, vi.quote_quantity, vi.quote_lead_time, vi.quote_shipping,
  vi.quote_warranty, vi.quote_valid_until, vi.quote_notes, vi.quoted_at,
  qr.reference, qr.currency AS request_currency, qr.market AS request_market,
  qr.company, qr.full_name, qr.city, qr.country, '' AS email, '' AS phone,
  vi.created_at
  FROM vendor_inquiries vi
  JOIN vendors v ON v.id = vi.vendor_id
  JOIN quote_requests qr ON qr.id = vi.quote_request_id`;

function mapInquiry(row: InquiryRow): VendorInquiry {
  return {
    id: row.id,
    vendorId: row.vendor_id,
    vendorName: row.vendor_name,
    vendorProductId: row.vendor_product_id,
    productName: row.product_name,
    quantity: row.quantity,
    requirements: row.requirements,
    status: (row.status as InquiryStatus) ?? "new",
    vendorResponse: row.vendor_response,
    quotePrice: row.quote_price,
    quoteCurrency: row.quote_currency,
    quoteQuantity: row.quote_quantity,
    quoteLeadTime: row.quote_lead_time,
    quoteShipping: row.quote_shipping,
    quoteWarranty: row.quote_warranty,
    quoteValidUntil: row.quote_valid_until,
    quoteNotes: row.quote_notes,
    quotedAt: row.quoted_at,
    reference: row.reference,
    requestCurrency: row.request_currency || "USD",
    requestMarket: row.request_market || "US",
    company: row.company,
    contactName: row.full_name,
    city: row.city,
    country: row.country,
    buyerEmail: row.email,
    buyerPhone: row.phone,
    createdAt: row.created_at,
  };
}

export async function listVendorInquiries(
  vendorId: number,
  status?: string,
): Promise<VendorInquiry[]> {
  const params: unknown[] = [vendorId];
  let filter = "";
  if (status && ["new", "reviewing", "quoted", "closed"].includes(status)) {
    filter = " AND vi.status = ?";
    params.push(status);
  }
  const rows = await queryAll<InquiryRow>(
    `${INQUIRY_SELECT_VENDOR} WHERE vi.vendor_id = ?${filter} ORDER BY vi.created_at DESC, vi.id DESC`,
    params,
  );
  return rows.map(mapInquiry);
}

export async function listInquiriesForAdmin(status?: string): Promise<VendorInquiry[]> {
  const params: unknown[] = [];
  let filter = "";
  if (status && ["new", "reviewing", "quoted", "closed"].includes(status)) {
    filter = " WHERE vi.status = ?";
    params.push(status);
  }
  const rows = await queryAll<InquiryRow>(
    `${INQUIRY_SELECT}${filter} ORDER BY vi.created_at DESC, vi.id DESC`,
    params,
  );
  return rows.map(mapInquiry);
}

export interface VendorQuoteInput {
  price: number;
  currency: string;
  quantity: number;
  leadTime: string;
  shipping: number;
  warranty: string;
  validUntil: string;
  notes: string;
  message: string;
}

/**
 * A structured supplier quotation. The buyer sees these fields in their account;
 * the listing's asking price is never part of the public catalogue.
 */
export async function submitVendorQuote(
  vendorId: number,
  inquiryId: number,
  input: VendorQuoteInput,
): Promise<boolean> {
  const inquiry = await queryOne<{ id: number; quote_request_id: number; vendor_id: number }>(
    "SELECT id, quote_request_id, vendor_id FROM vendor_inquiries WHERE id = ? AND vendor_id = ?",
    [inquiryId, vendorId],
  );
  if (!inquiry) return false;

  const result = await run(
    `UPDATE vendor_inquiries SET
       status = 'quoted', quote_price = ?, quote_currency = ?, quote_quantity = ?, quote_lead_time = ?,
       quote_shipping = ?, quote_warranty = ?, quote_valid_until = ?, quote_notes = ?,
       vendor_response = ?, quoted_at = datetime('now'), updated_at = datetime('now')
     WHERE id = ? AND vendor_id = ?`,
    [
      input.price,
      input.currency,
      input.quantity,
      input.leadTime,
      input.shipping,
      input.warranty,
      input.validUntil,
      input.notes,
      input.notes.slice(0, 500),
      inquiryId,
      vendorId,
    ],
  );
  if ((result.meta.changes ?? 0) === 0) return false;

  const message = input.message.trim();
  if (message) {
    await run(
      `INSERT INTO quote_messages (quote_request_id, vendor_id, inquiry_id, author_role, author_name, body)
       VALUES (?, ?, ?, 'vendor', (SELECT name FROM vendors WHERE id = ?), ?)`,
      [inquiry.quote_request_id, vendorId, inquiryId, vendorId, message.slice(0, 2000)],
    );
  }

  // The buyer's single request moves to "quoted" as soon as private supplier
  // pricing is available; administrators can still override the status.
  await run(
    `UPDATE quote_requests SET status = 'quoted', updated_at = datetime('now')
     WHERE id = ? AND status IN ('new', 'reviewing')`,
    [inquiry.quote_request_id],
  );
  return true;
}

export async function setInquiryReviewStatus(
  vendorId: number,
  inquiryId: number,
  status: InquiryStatus,
): Promise<boolean> {
  if (!["new", "reviewing", "closed"].includes(status)) return false;
  const result = await run(
    `UPDATE vendor_inquiries SET status = ?, updated_at = datetime('now')
     WHERE id = ? AND vendor_id = ?`,
    [status, inquiryId, vendorId],
  );
  return (result.meta.changes ?? 0) > 0;
}

export async function setInquiryStatus(
  adminUserId: number,
  inquiryId: number,
  status: InquiryStatus,
): Promise<boolean> {
  if (!["new", "reviewing", "quoted", "closed"].includes(status)) return false;
  const result = await run(
    "UPDATE vendor_inquiries SET status = ?, updated_at = datetime('now') WHERE id = ?",
    [status, inquiryId],
  );
  void adminUserId;
  return (result.meta.changes ?? 0) > 0;
}

/* ------------------------------------------------------------ admin review */

export interface AdminListingFilter {
  status?: string;
  q?: string;
  vendorId?: number;
}

export async function listListingsForAdmin(filter: AdminListingFilter = {}): Promise<
  (VendorListing & { vendorName: string; vendorSlug: string; vendorStatus: string })[]
> {
  const where: string[] = [];
  const params: unknown[] = [];

  if (filter.status && LISTING_STATUSES.includes(filter.status as ListingStatus)) {
    where.push("vp.status = ?");
    params.push(filter.status);
  }
  if (filter.vendorId) {
    where.push("vp.vendor_id = ?");
    params.push(filter.vendorId);
  }
  if (filter.q?.trim()) {
    const like = `%${filter.q.trim()}%`;
    where.push("(vp.name LIKE ? OR vp.sku LIKE ? OR v.name LIKE ?)");
    params.push(like, like, like);
  }

  const rows = await queryAll<ListingRow & { vendor_status: string; vendor_slug: string; vendor_name: string }>(
    `${LISTING_SELECT_ADMIN} ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY CASE vp.status WHEN 'pending' THEN 0 WHEN 'changes_requested' THEN 1 ELSE 2 END,
       vp.submitted_at DESC, vp.id DESC`,
    params,
  );
  const images = await loadImages(rows.map((row) => row.id));
  return rows.map((row) => ({
    ...mapListing(row, images.get(row.id) ?? []),
    vendorName: row.vendor_name ?? "",
    vendorSlug: row.vendor_slug ?? "",
    vendorStatus: row.vendor_status ?? "pending",
  }));
}

export async function getListingForAdmin(
  listingId: number,
): Promise<(VendorListing & { vendorName: string; vendorSlug: string; vendorStatus: string }) | null> {
  const row = await queryOne<ListingRow & { vendor_status: string; vendor_slug: string; vendor_name: string }>(
    `${LISTING_SELECT_ADMIN} WHERE vp.id = ?`,
    [listingId],
  );
  if (!row) return null;
  const images = await loadImages([row.id]);
  return {
    ...mapListing(row, images.get(row.id) ?? []),
    vendorName: row.vendor_name,
    vendorSlug: row.vendor_slug,
    vendorStatus: row.vendor_status,
  };
}

export async function setListingStatus(
  adminUserId: number,
  listingId: number,
  status: ListingStatus,
  reason: string,
): Promise<boolean> {
  if (!LISTING_STATUSES.includes(status)) return false;
  const result = await run(
    `UPDATE vendor_products SET status = ?, status_reason = ?, reviewed_at = datetime('now'),
       reviewed_by = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [status, reason, adminUserId, listingId],
  );
  return (result.meta.changes ?? 0) > 0;
}

export async function updateListingAsAdmin(
  adminUserId: number,
  listingId: number,
  input: Omit<VendorListingInput, "newImages" | "removedImageIds">,
  newImages: { url: string; alt: string }[],
  removedImageIds: number[],
): Promise<boolean> {
  const existing = await getListingForAdmin(listingId);
  if (!existing) return false;

  await run(
    `UPDATE vendor_products SET
       sku = ?, name = ?, brand_id = ?, category_id = ?, model = ?, mpn = ?, short_specs = ?,
       description = ?, features = ?, specs = ?, warranty = ?, condition = ?, country_of_stock = ?,
       ships_from = ?, lead_time = ?, shipping_notes = ?, featured = ?,
       asking_price = ?, currency = ?, reviewed_by = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [
      input.sku,
      input.name,
      input.brandId,
      input.categoryId,
      input.model,
      input.mpn,
      input.shortSpecs,
      input.description,
      JSON.stringify(input.features),
      JSON.stringify(input.specs),
      input.warranty,
      input.condition,
      input.countryOfStock,
      input.shipsFrom,
      input.leadTime,
      input.shippingNotes,
      input.featured ? 1 : 0,
      input.askingPrice,
      input.currency,
      adminUserId,
      listingId,
    ],
  );

  await run(
    `INSERT INTO vendor_inventory (vendor_product_id, quantity, low_stock_threshold)
     VALUES (?, ?, ?)
     ON CONFLICT(vendor_product_id) DO UPDATE SET
       quantity = excluded.quantity,
       low_stock_threshold = excluded.low_stock_threshold,
       updated_at = datetime('now')`,
    [listingId, input.quantity, input.lowStockThreshold],
  );

  await removeImages(listingId, removedImageIds);
  await insertImages(listingId, newImages, existing.images.length);
  return true;
}

/* ------------------------------------------------------- quotation routing */

export interface QuoteTarget {
  source: "house" | "vendor";
  houseProductId: number | null;
  vendorProductId: number | null;
  vendorId: number | null;
  vendorName: string | null;
  productName: string;
  sku: string;
}

/**
 * Resolves a public slug to whichever table owns it. Only approved seller
 * listings are resolvable, so a suspended listing cannot collect new quotes.
 */
export async function resolveQuoteTarget(slug: string): Promise<QuoteTarget | null> {
  const house = await queryOne<{ id: number; name: string; sku: string }>(
    "SELECT id, name, sku FROM products WHERE slug = ?",
    [slug],
  );
  if (house) {
    return {
      source: "house",
      houseProductId: house.id,
      vendorProductId: null,
      vendorId: null,
      vendorName: null,
      productName: house.name,
      sku: house.sku,
    };
  }

  const listing = await queryOne<{ id: number; vendor_id: number; name: string; sku: string; vendor_name: string }>(
    `SELECT vp.id, vp.vendor_id, vp.name, vp.sku, v.name AS vendor_name
     FROM vendor_products vp JOIN vendors v ON v.id = vp.vendor_id
     WHERE vp.slug = ? AND vp.status = 'approved' AND v.status = 'approved'`,
    [slug],
  );
  if (!listing) return null;

  return {
    source: "vendor",
    houseProductId: null,
    vendorProductId: listing.id,
    vendorId: listing.vendor_id,
    vendorName: listing.vendor_name,
    productName: listing.name,
    sku: listing.sku,
  };
}
