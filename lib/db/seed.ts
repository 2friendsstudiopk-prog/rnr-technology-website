import { SEED_BRANDS } from "../data/brands";
import { SEED_CATEGORIES } from "../data/categories";
import { SEED_PRODUCTS } from "../data/products";
import { hashPassword } from "../auth/password";
import { getDb } from "./index";

export interface SeedResult {
  skipped: boolean;
  brands: number;
  categories: number;
  products: number;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

const BRAND_SQL = `INSERT INTO brands (id, slug, name, tagline, description, accent, country, founded, featured)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(slug) DO UPDATE SET
  name = excluded.name,
  tagline = excluded.tagline,
  description = excluded.description,
  accent = excluded.accent,
  country = excluded.country,
  founded = excluded.founded,
  featured = excluded.featured`;

const CATEGORY_SQL = `INSERT INTO categories (id, slug, name, description, art, icon, sort_order)
VALUES (?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(slug) DO UPDATE SET
  name = excluded.name,
  description = excluded.description,
  art = excluded.art,
  icon = excluded.icon,
  sort_order = excluded.sort_order`;

const PRODUCT_SQL = `INSERT INTO products (
  id, slug, sku, name, brand_id, category_id, model, mpn, lto_generation, short_specs, description,
  features, specs, warranty, availability, condition, stock, price, featured, created_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', ?, ?, ?, datetime('now', ?))
ON CONFLICT(slug) DO UPDATE SET
  sku = excluded.sku,
  name = excluded.name,
  brand_id = excluded.brand_id,
  category_id = excluded.category_id,
  model = excluded.model,
  mpn = excluded.mpn,
  lto_generation = excluded.lto_generation,
  short_specs = excluded.short_specs,
  description = excluded.description,
  features = excluded.features,
  specs = excluded.specs,
  warranty = excluded.warranty,
  availability = excluded.availability,
  stock = excluded.stock,
  price = excluded.price,
  featured = excluded.featured`;

/**
 * Seeds the catalogue. Safe to call repeatedly: it no-ops when products exist
 * unless `force` is set, in which case catalogue rows are rebuilt. Quote history
 * survives a rebuild because `quote_items.product_id` is `ON DELETE SET NULL`
 * and each line keeps its denormalised product name and SKU.
 */
export async function seedCatalog(options: { force?: boolean } = {}): Promise<SeedResult> {
  const db = await getDb();
  const existing = await db
    .prepare("SELECT COUNT(*) AS total FROM products")
    .first<{ total: number }>();

  if ((existing?.total ?? 0) > 0 && !options.force) {
    return { skipped: true, brands: 0, categories: 0, products: 0 };
  }

  if (options.force) {
    // Brands and categories are upserted below so existing seller/supplier rows keep
    // their taxonomy references. Only the public product rows are rebuilt.
    await db.batch([
      db.prepare("DELETE FROM product_images"),
      db.prepare("DELETE FROM products"),
    ]);
  }

  for (const group of chunk(SEED_BRANDS, 20)) {
    await db.batch(
      group.map((brand) =>
        db
          .prepare(BRAND_SQL)
          .bind(
            brand.id,
            brand.slug,
            brand.name,
            brand.tagline,
            brand.description,
            brand.accent,
            brand.country,
            brand.founded,
            brand.featured,
          ),
      ),
    );
  }

  for (const group of chunk(SEED_CATEGORIES, 20)) {
    await db.batch(
      group.map((category) =>
        db
          .prepare(CATEGORY_SQL)
          .bind(
            category.id,
            category.slug,
            category.name,
            category.description,
            category.art,
            category.icon,
            category.sortOrder,
          ),
      ),
    );
  }

  const brandIds = new Map(SEED_BRANDS.map((brand) => [brand.slug, brand.id]));
  const categoryIds = new Map(SEED_CATEGORIES.map((category) => [category.slug, category.id]));

  const productStatements = SEED_PRODUCTS.map((product, index) => {
    const brandId = brandIds.get(product.brand);
    const categoryId = categoryIds.get(product.category);
    if (!brandId || !categoryId) {
      throw new Error(
        `Seed product "${product.slug}" references an unknown brand or category (${product.brand}/${product.category}).`,
      );
    }
    return db
      .prepare(PRODUCT_SQL)
      .bind(
        index + 1,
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
        product.price ?? null,
        product.featured ? 1 : 0,
        `-${product.ageDays} days`,
      );
  });

  for (const group of chunk(productStatements, 25)) {
    await db.batch(group);
  }

  return {
    skipped: false,
    brands: SEED_BRANDS.length,
    categories: SEED_CATEGORIES.length,
    products: SEED_PRODUCTS.length,
  };
}

const DEMO_USERS = [
  {
    email: "admin@rnrtechnology.example",
    fullName: "Priya Raman",
    company: "RNR Technology",
    phone: "+1 415 555 0110",
    city: "San Jose",
    country: "United States",
    role: "admin",
    status: "active",
  },
  {
    email: "buyer@acme.example",
    fullName: "Daniel Okafor",
    company: "Acme Systems Ltd",
    phone: "+1 646 555 0182",
    city: "New York",
    country: "United States",
    role: "reseller",
    status: "active",
  },
  {
    email: "ops@northwind.example",
    fullName: "Sara Lindqvist",
    company: "Northwind IT Partners",
    phone: "+44 20 7946 0144",
    city: "London",
    country: "United Kingdom",
    role: "reseller",
    status: "pending",
  },
];

/**
 * Seeds the demo accounts used by the login screen. Runs once: any existing
 * user rows short-circuit it so admin-created accounts are never overwritten.
 */
export async function seedDemoUsers(): Promise<number> {
  // Demo accounts are opt-in and require a local-only password. They must never
  // be inserted into a production deployment.
  const demoPassword = process.env.SEED_DEMO_PASSWORD;
  if (
    !demoPassword ||
    process.env.SEED_DEMO_DATA !== "true" ||
    process.env.NODE_ENV === "production"
  ) {
    return 0;
  }

  const db = await getDb();
  const existing = await db.prepare("SELECT COUNT(*) AS total FROM users").first<{ total: number }>();
  if ((existing?.total ?? 0) > 0) return 0;

  const statements = [];
  for (const user of DEMO_USERS) {
    statements.push(
      db
        .prepare(
          `INSERT INTO users (email, password_hash, full_name, company, phone, city, country, role, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(email) DO NOTHING`,
        )
        .bind(
          user.email,
          await hashPassword(demoPassword),
          user.fullName,
          user.company,
          user.phone,
          user.city,
          user.country,
          user.role,
          user.status,
        ),
    );
  }

  await db.batch(statements);
  return statements.length;
}

/**
 * Seeds a small marketplace so the review queue, seller dashboard and routed
 * inquiries are demoable on a fresh database. Runs once: any existing seller
 * profile short-circuits it so real applications are never touched.
 */
export async function seedMarketplace(): Promise<{
  skipped: boolean;
  vendors: number;
  listings: number;
  inquiries: number;
}> {
  if (process.env.SEED_DEMO_DATA !== "true" || process.env.NODE_ENV === "production") {
    return { skipped: true, vendors: 0, listings: 0, inquiries: 0 };
  }

  const db = await getDb();
  const existing = await db.prepare("SELECT COUNT(*) AS total FROM vendors").first<{ total: number }>();
  if ((existing?.total ?? 0) > 0) {
    return { skipped: true, vendors: 0, listings: 0, inquiries: 0 };
  }

  const users = await db
    .prepare("SELECT id, email FROM users WHERE email IN ('buyer@acme.example', 'ops@northwind.example')")
    .all<{ id: number; email: string }>();
  const buyer = users.results?.find((row) => row.email === "buyer@acme.example");
  const pendingSeller = users.results?.find((row) => row.email === "ops@northwind.example");
  if (!buyer) {
    return { skipped: true, vendors: 0, listings: 0, inquiries: 0 };
  }

  const brandRows = await db.prepare("SELECT id, slug FROM brands").all<{ id: number; slug: string }>();
  const categoryRows = await db
    .prepare("SELECT id, slug FROM categories")
    .all<{ id: number; slug: string }>();
  const brandIds = new Map((brandRows.results ?? []).map((row) => [row.slug, row.id]));
  const categoryIds = new Map((categoryRows.results ?? []).map((row) => [row.slug, row.id]));

  const acmeBrands = ["dell", "lenovo", "cisco", "hp"];
  if (acmeBrands.some((slug) => !brandIds.has(slug))) {
    return { skipped: true, vendors: 0, listings: 0, inquiries: 0 };
  }

  const acmeVendor = await db
    .prepare(
      `INSERT INTO vendors
        (user_id, slug, name, description, website, phone, email, country, contact_name,
         address_line1, city, region, postal_code, verification, ships_to, lead_time, shipping_notes,
         featured, status, approved_at)
       VALUES (?, 'acme-systems', 'Acme Systems Ltd', ?, 'https://acme.example', '+1 646 555 0182',
         'buyer@acme.example', 'United States', 'Daniel Okafor', '250 Hudson Street', 'New York',
         'NY', '10013', 'US-EIN-84-5512093', 'United States, United Kingdom', '2–4 business days',
         'UPS ground and pallet freight from New York. Collection available by appointment.',
         1, 'approved', datetime('now'))`,
    )
    .bind(
      buyer.id,
      "Refurbished and new enterprise hardware from our New York and London hubs. Tested, graded and shipped with a 12-month replacement warranty.",
    )
    .run();

  if (pendingSeller) {
    await db
      .prepare(
        `INSERT INTO vendors
          (user_id, slug, name, description, website, phone, email, country, contact_name,
           address_line1, city, region, postal_code, verification, ships_to, lead_time, status)
         VALUES (?, 'northwind-it-partners', 'Northwind IT Partners',
           'UK stock of networking and endpoint hardware, dispatched from London.', '', '+44 20 7946 0144',
           'ops@northwind.example', 'United Kingdom', 'Sara Lindqvist', '18 Finsbury Circus',
           'London', 'Greater London', 'EC2M 7EB', 'UK-CRN-08842119',
           'United Kingdom', '1–3 business days', 'pending')`,
      )
      .bind(pendingSeller.id)
      .run();
  }

  let listingCount = 0;

  const listing = async (input: {
    slug: string;
    sku: string;
    name: string;
    brand: string;
    category: string;
    model: string;
    shortSpecs: string;
    description: string;
    features: string[];
    specs: [string, string, string][];
    warranty: string;
    condition: string;
    country: string;
    mpn: string;
    shipsFrom: string;
    leadTime: string;
    askingPrice: number;
    quantity: number;
    status: string;
    reason?: string;
    daysAgo: number;
  }) => {
    const brandId = brandIds.get(input.brand);
    const categoryId = categoryIds.get(input.category);
    if (!brandId || !categoryId) {
      throw new Error(
        `Marketplace seed listing "${input.slug}" references an unknown brand or category (${input.brand}/${input.category}).`,
      );
    }

    const inserted = await db
      .prepare(
        `INSERT INTO vendor_products
          (vendor_id, slug, sku, name, brand_id, category_id, model, mpn, short_specs, description,
           features, specs, warranty, condition, country_of_stock, ships_from, lead_time,
           asking_price, currency, status, status_reason, submitted_at, reviewed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'USD', ?, ?, datetime('now', ?),
           CASE WHEN ? = 'pending' THEN NULL ELSE datetime('now') END, datetime('now', ?), datetime('now', ?))`,
      )
      .bind(
        acmeVendor.meta.last_row_id,
        input.slug,
        input.sku,
        input.name,
        brandId,
        categoryId,
        input.model,
        input.mpn,
        input.shortSpecs,
        input.description,
        JSON.stringify(input.features),
        JSON.stringify(input.specs),
        input.warranty,
        input.condition,
        input.country,
        input.shipsFrom,
        input.leadTime,
        input.askingPrice,
        input.status,
        input.reason ?? "",
        `-${input.daysAgo} days`,
        input.status,
        `-${input.daysAgo} days`,
        `-${input.daysAgo} days`,
      )
      .run();

    await db
      .prepare(
        "INSERT INTO vendor_inventory (vendor_product_id, quantity, low_stock_threshold) VALUES (?, ?, 4)",
      )
      .bind(inserted.meta.last_row_id, input.quantity)
      .run();

    listingCount += 1;
    return inserted.meta.last_row_id;
  };

  const approvedListingId = await listing({
    slug: "acme-dell-poweredge-r750-refurbished",
    sku: "ACME-R750-8SFF",
    name: "Dell PowerEdge R750 2U Rack Server",
    brand: "dell",
    category: "servers-workstations",
    model: "R750-4310-8SFF",
    shortSpecs: "2× Xeon Gold 5318Y, 256 GB DDR4, 8× 2.5\" SFF bays, dual 1400 W PSU",
    description:
      "Graded-A refurbished PowerEdge R750 pulled from a single-tenant datacentre refresh. Fully tested under load with a fresh BIOS and iDRAC9 firmware, supplied with rails and cable management arm. Suitable for virtualisation, private cloud and database workloads.",
    features: [
      "Dual Xeon Gold 5318Y with 24 cores per socket",
      "256 GB DDR4-3200 in 8 DIMMs, expandable to 32",
      "8 × 2.5-inch hot-plug bays with PERC H755 controller",
      "Redundant 1400 W titanium power supplies",
    ],
    specs: [
      ["Processor", "CPU", "2 × Intel Xeon Gold 5318Y (48 cores total)"],
      ["Memory", "Installed", "256 GB DDR4-3200 ECC"],
      ["Storage", "Bays", "8 × 2.5-inch SFF hot-plug"],
      ["Power", "Supplies", "2 × 1400 W titanium, redundant"],
      ["Management", "Controller", "iDRAC9 Enterprise"],
    ],
    warranty: "12-month seller replacement warranty",
    condition: "Refurbished",
    country: "United States",
    mpn: "R750-4310-8SFF",
    shipsFrom: "United States",
    leadTime: "2–4 business days",
    askingPrice: 5450,
    quantity: 8,
    status: "approved",
    daysAgo: 6,
  });

  await listing({
    slug: "acme-lenovo-thinkpad-t14-gen-4",
    sku: "ACME-T14G4-32",
    name: "Lenovo ThinkPad T14 Gen 4 Business Laptop",
    brand: "lenovo",
    category: "laptops-computers",
    model: "21HD0088US",
    shortSpecs: "Core i7-1355U, 32 GB RAM, 1 TB SSD, 14\" WUXGA, Windows 11 Pro",
    description:
      "Sealed retail stock of the T14 Gen 4, configured for business deployment with 32 GB memory and a 1 TB NVMe drive. Includes original box, 65 W USB-C adapter and Lenovo warranty documentation.",
    features: [
      "13th-generation Intel Core i7-1355U",
      "32 GB soldered LPDDR5 memory",
      "14-inch WUXGA IPS anti-glare display",
      "Windows 11 Pro pre-installed",
    ],
    specs: [
      ["Processor", "CPU", "Intel Core i7-1355U"],
      ["Memory", "Installed", "32 GB LPDDR5-5200"],
      ["Storage", "Drive", "1 TB PCIe Gen4 NVMe"],
      ["Display", "Panel", "14-inch WUXGA (1920 × 1200) IPS"],
    ],
    warranty: "3-year Lenovo depot warranty",
    condition: "New",
    country: "United Kingdom",
    mpn: "21HD0088US",
    shipsFrom: "United Kingdom",
    leadTime: "1–3 business days",
    askingPrice: 1180,
    quantity: 24,
    status: "pending",
    daysAgo: 1,
  });

  await listing({
    slug: "acme-cisco-catalyst-9200l-48p",
    sku: "ACME-C9200L-48P",
    name: "Cisco Catalyst 9200L 48-Port PoE+ Switch",
    brand: "cisco",
    category: "networking-equipment",
    model: "C9200L-48P-4G-E",
    shortSpecs: "48× 1G PoE+, 4× 1G SFP uplinks, 740 W PoE budget, IOS-XE",
    description:
      "New sealed Catalyst 9200L stack member with 48 PoE+ ports and four SFP uplinks. Suitable for access-layer refresh in branch and campus deployments.",
    features: [
      "48 PoE+ access ports with 740 W budget",
      "4 × 1G SFP uplinks",
      "Stackable up to 8 members",
    ],
    specs: [
      ["Ports", "Access", "48 × 1 GbE PoE+"],
      ["Ports", "Uplink", "4 × 1 GbE SFP"],
      ["Power", "PoE budget", "740 W"],
    ],
    warranty: "Limited lifetime hardware warranty",
    condition: "New",
    country: "United States",
    mpn: "C9200L-48P-4G-E",
    shipsFrom: "United States",
    leadTime: "3–5 business days",
    askingPrice: 3120,
    quantity: 2,
    status: "changes_requested",
    reason: "Confirm the IOS-XE licence tier and add the exact PoE budget to the specification table.",
    daysAgo: 3,
  });

  await listing({
    slug: "acme-hp-elitebook-840-g10-lot",
    sku: "ACME-840G10-LOT40",
    name: "HP EliteBook 840 G10 — Lot of 40",
    brand: "hp",
    category: "laptops-computers",
    model: "840G10-i5-16-512",
    shortSpecs: "Core i5-1335U, 16 GB RAM, 512 GB SSD, 14\" WUXGA, lot of 40 units",
    description:
      "Single-owner corporate fleet, 40 identical EliteBook 840 G10 units with chargers. Cosmetic grade B with minor lid marks; batteries report above 85% design capacity.",
    features: ["40 identical units", "Chargers included", "Battery health above 85%"],
    specs: [
      ["Processor", "CPU", "Intel Core i5-1335U"],
      ["Memory", "Installed", "16 GB DDR5"],
    ],
    warranty: "6-month seller warranty",
    condition: "Refurbished",
    country: "United States",
    mpn: "840G10-i5-16-512",
    shipsFrom: "United States",
    leadTime: "5–7 business days",
    askingPrice: 21400,
    quantity: 40,
    status: "rejected",
    reason: "Photographs show a different chassis generation. Resubmit with images of the actual lot.",
    daysAgo: 9,
  });

  let inquiries = 0;
  if (approvedListingId) {
    const request = await db
      .prepare(
        `INSERT INTO quote_requests
          (reference, user_id, full_name, company, email, phone, city, region, postal_code,
           address_line1, market, currency, country, notes, status)
         VALUES ('RFQ-2026-DEMO01', NULL, 'Lena Fischer', 'Helios Data Systems',
           'lena@helios.example', '+44 20 7946 0166', 'London', 'Greater London', 'EC2V 7HH',
           '30 Gresham Street', 'GB', 'GBP', 'United Kingdom',
           'Twelve units with rails, delivery to London before the end of the quarter.', 'new')`,
      )
      .run();

    await db.batch([
      db
        .prepare(
          `INSERT INTO quote_items
            (request_id, product_id, product_name, sku, quantity, note, vendor_id, vendor_product_id)
           VALUES (?, NULL, 'Dell PowerEdge R750 2U Rack Server', 'ACME-R750-8SFF', 12, '', ?, ?)`,
        )
        .bind(request.meta.last_row_id, acmeVendor.meta.last_row_id, approvedListingId),
      db
        .prepare(
          `INSERT INTO vendor_inquiries
            (vendor_id, vendor_product_id, quote_request_id, product_name, quantity, requirements, status)
           VALUES (?, ?, ?, 'Dell PowerEdge R750 2U Rack Server', 12,
             'Twelve units with rails, delivery to London before the end of the quarter.', 'new')`,
        )
        .bind(acmeVendor.meta.last_row_id, approvedListingId, request.meta.last_row_id),
    ]);
    inquiries = 1;
  }

  return { skipped: false, vendors: pendingSeller ? 2 : 1, listings: listingCount, inquiries };
}
