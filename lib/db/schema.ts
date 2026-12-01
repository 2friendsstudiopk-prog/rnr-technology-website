import { getDb } from "./index";

/**
 * Schema mirrors the production model in `supabase/marketplace.sql`, expressed for
 * SQLite/D1. The storefront is a first-party catalogue: only `products` flow into the
 * `public_catalog` view, while private supplier and legacy seller records stay in their
 * own tables for sourcing and administration.
 */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS brands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    accent TEXT NOT NULL DEFAULT '#2F6BFF',
    country TEXT NOT NULL DEFAULT '',
    founded TEXT NOT NULL DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    art TEXT NOT NULL DEFAULT 'component',
    icon TEXT NOT NULL DEFAULT 'cube',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE RESTRICT,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    model TEXT NOT NULL DEFAULT '',
    mpn TEXT NOT NULL DEFAULT '',
    lto_generation TEXT NOT NULL DEFAULT '',
    gtin TEXT NOT NULL DEFAULT '',
    upc TEXT NOT NULL DEFAULT '',
    ean TEXT NOT NULL DEFAULT '',
    short_specs TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    features TEXT NOT NULL DEFAULT '[]',
    specs TEXT NOT NULL DEFAULT '[]',
    warranty TEXT NOT NULL DEFAULT '3-year manufacturer warranty',
    availability TEXT NOT NULL DEFAULT 'in_stock',
    condition TEXT NOT NULL DEFAULT 'New',
    stock INTEGER NOT NULL DEFAULT 0,
    price REAL,
    currency TEXT NOT NULL DEFAULT 'USD',
    ships_from TEXT NOT NULL DEFAULT 'United States',
    featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS product_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    thumbnail_url TEXT NOT NULL DEFAULT '',
    alt TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    width INTEGER NOT NULL DEFAULT 0,
    height INTEGER NOT NULL DEFAULT 0,
    format TEXT NOT NULL DEFAULT '',
    checksum TEXT NOT NULL DEFAULT '',
    source_id INTEGER,
    candidate_id INTEGER,
    license_name TEXT NOT NULL DEFAULT '',
    license_url TEXT NOT NULL DEFAULT '',
    attribution TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL DEFAULT '',
    company TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    region TEXT NOT NULL DEFAULT '',
    postal_code TEXT NOT NULL DEFAULT '',
    address_line1 TEXT NOT NULL DEFAULT '',
    address_line2 TEXT NOT NULL DEFAULT '',
    timezone TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'reseller',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS saved_products (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, product_id)
  )`,
  `CREATE TABLE IF NOT EXISTS quote_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT NOT NULL UNIQUE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    company TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    region TEXT NOT NULL DEFAULT '',
    postal_code TEXT NOT NULL DEFAULT '',
    address_line1 TEXT NOT NULL DEFAULT '',
    market TEXT NOT NULL DEFAULT 'US',
    currency TEXT NOT NULL DEFAULT 'USD',
    country TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS quote_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    sku TEXT NOT NULL DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 1,
    note TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT ''
  )`,

  // ---- Marketplace -------------------------------------------------------
  `CREATE TABLE IF NOT EXISTS vendors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    website TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    contact_name TEXT NOT NULL DEFAULT '',
    address_line1 TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    region TEXT NOT NULL DEFAULT '',
    postal_code TEXT NOT NULL DEFAULT '',
    verification TEXT NOT NULL DEFAULT '',
    ships_to TEXT NOT NULL DEFAULT 'United States, United Kingdom',
    lead_time TEXT NOT NULL DEFAULT '3–5 business days',
    shipping_notes TEXT NOT NULL DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    status_reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    approved_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS vendor_products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE,
    sku TEXT NOT NULL,
    name TEXT NOT NULL,
    brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE RESTRICT,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    model TEXT NOT NULL DEFAULT '',
    mpn TEXT NOT NULL DEFAULT '',
    short_specs TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    features TEXT NOT NULL DEFAULT '[]',
    specs TEXT NOT NULL DEFAULT '[]',
    warranty TEXT NOT NULL DEFAULT '',
    condition TEXT NOT NULL DEFAULT 'New',
    country_of_stock TEXT NOT NULL DEFAULT '',
    ships_from TEXT NOT NULL DEFAULT 'United States',
    lead_time TEXT NOT NULL DEFAULT '3–5 business days',
    shipping_notes TEXT NOT NULL DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 0,
    asking_price REAL,
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'pending',
    status_reason TEXT NOT NULL DEFAULT '',
    submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
    reviewed_at TEXT,
    reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (vendor_id, sku)
  )`,
  `CREATE TABLE IF NOT EXISTS vendor_inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_product_id INTEGER NOT NULL UNIQUE REFERENCES vendor_products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 0,
    low_stock_threshold INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS vendor_product_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_product_id INTEGER NOT NULL REFERENCES vendor_products(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    alt TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS vendor_inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    vendor_product_id INTEGER REFERENCES vendor_products(id) ON DELETE SET NULL,
    quote_request_id INTEGER NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
    product_name TEXT NOT NULL DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 1,
    requirements TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'new',
    vendor_response TEXT NOT NULL DEFAULT '',
    quote_price REAL,
    quote_currency TEXT NOT NULL DEFAULT '',
    quote_quantity INTEGER,
    quote_lead_time TEXT NOT NULL DEFAULT '',
    quote_shipping REAL,
    quote_warranty TEXT NOT NULL DEFAULT '',
    quote_valid_until TEXT NOT NULL DEFAULT '',
    quote_notes TEXT NOT NULL DEFAULT '',
    quoted_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS vendor_payout_settings (
    vendor_id INTEGER PRIMARY KEY REFERENCES vendors(id) ON DELETE CASCADE,
    payout_method TEXT NOT NULL DEFAULT 'bank_transfer',
    account_name TEXT NOT NULL DEFAULT '',
    bank_name TEXT NOT NULL DEFAULT '',
    account_last4 TEXT NOT NULL DEFAULT '',
    currency TEXT NOT NULL DEFAULT 'USD',
    tax_id TEXT NOT NULL DEFAULT '',
    billing_email TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,

  // Buyer ↔ supplier conversation on a quotation. Buyer contact details stay
  // private; all parties write into the same thread the desk can audit.
  `CREATE TABLE IF NOT EXISTS quote_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quote_request_id INTEGER NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
    vendor_id INTEGER REFERENCES vendors(id) ON DELETE SET NULL,
    inquiry_id INTEGER REFERENCES vendor_inquiries(id) ON DELETE SET NULL,
    author_role TEXT NOT NULL DEFAULT 'buyer',
    author_name TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,

  // Notifications are written first, then delivered through the configured
  // provider. Without RESEND_API_KEY they stay queued for the desk to inspect.
  `CREATE TABLE IF NOT EXISTS email_outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    to_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT '',
    reference TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'queued',
    error TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    sent_at TEXT
  )`,

  // Private sourcing records. Supplier identity, cost and supplier part numbers
  // are never joined into the public catalogue view.
  `CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    legal_name TEXT NOT NULL DEFAULT '',
    feed_format TEXT NOT NULL DEFAULT 'json',
    active INTEGER NOT NULL DEFAULT 1,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS supplier_products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    supplier_sku TEXT NOT NULL,
    cost REAL,
    currency TEXT NOT NULL DEFAULT 'USD',
    stock INTEGER NOT NULL DEFAULT 0,
    lead_time TEXT NOT NULL DEFAULT '',
    last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(supplier_id, supplier_sku),
    UNIQUE(supplier_id, product_id)
  )`,
  `CREATE TABLE IF NOT EXISTS supplier_import_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'running',
    received INTEGER NOT NULL DEFAULT 0,
    created INTEGER NOT NULL DEFAULT 0,
    updated INTEGER NOT NULL DEFAULT 0,
    skipped INTEGER NOT NULL DEFAULT 0,
    error TEXT NOT NULL DEFAULT '',
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    finished_at TEXT
  )`,

  // ---- Authorised product images -----------------------------------------
  // A source must be explicitly registered and attested by an administrator.
  // Matching never discovers sources on its own and never follows arbitrary URLs.
  `CREATE TABLE IF NOT EXISTS image_sources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'manufacturer_feed',
    license_name TEXT NOT NULL DEFAULT '',
    license_url TEXT NOT NULL DEFAULT '',
    attribution TEXT NOT NULL DEFAULT '',
    allowed_hosts TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    rights_attested INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS product_image_candidates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    source_id INTEGER NOT NULL REFERENCES image_sources(id) ON DELETE CASCADE,
    source_url TEXT NOT NULL,
    source_reference TEXT NOT NULL DEFAULT '',
    source_brand TEXT NOT NULL DEFAULT '',
    source_mpn TEXT NOT NULL DEFAULT '',
    source_gtin TEXT NOT NULL DEFAULT '',
    source_upc TEXT NOT NULL DEFAULT '',
    source_ean TEXT NOT NULL DEFAULT '',
    source_model TEXT NOT NULL DEFAULT '',
    matched_by TEXT NOT NULL DEFAULT '',
    match_value TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    rejection_reason TEXT NOT NULL DEFAULT '',
    validation_note TEXT NOT NULL DEFAULT '',
    mime_type TEXT NOT NULL DEFAULT '',
    width INTEGER NOT NULL DEFAULT 0,
    height INTEGER NOT NULL DEFAULT 0,
    byte_size INTEGER NOT NULL DEFAULT 0,
    checksum TEXT NOT NULL DEFAULT '',
    original_key TEXT NOT NULL DEFAULT '',
    detail_key TEXT NOT NULL DEFAULT '',
    thumb_key TEXT NOT NULL DEFAULT '',
    license_name TEXT NOT NULL DEFAULT '',
    license_url TEXT NOT NULL DEFAULT '',
    attribution TEXT NOT NULL DEFAULT '',
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error TEXT NOT NULL DEFAULT '',
    next_retry_at TEXT,
    fetched_at TEXT,
    reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(source_id, source_url)
  )`,
  `CREATE TABLE IF NOT EXISTS product_image_status (
    product_id INTEGER PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'missing',
    matched_by TEXT NOT NULL DEFAULT '',
    match_value TEXT NOT NULL DEFAULT '',
    candidate_id INTEGER REFERENCES product_image_candidates(id) ON DELETE SET NULL,
    source_id INTEGER REFERENCES image_sources(id) ON DELETE SET NULL,
    note TEXT NOT NULL DEFAULT '',
    last_error TEXT NOT NULL DEFAULT '',
    attempts INTEGER NOT NULL DEFAULT 0,
    checked_at TEXT NOT NULL DEFAULT (datetime('now')),
    next_retry_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS image_match_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trigger TEXT NOT NULL DEFAULT 'manual',
    status TEXT NOT NULL DEFAULT 'running',
    processed INTEGER NOT NULL DEFAULT 0,
    verified INTEGER NOT NULL DEFAULT 0,
    review INTEGER NOT NULL DEFAULT 0,
    missing INTEGER NOT NULL DEFAULT 0,
    failed INTEGER NOT NULL DEFAULT 0,
    error TEXT NOT NULL DEFAULT '',
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    finished_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS image_audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_type TEXT NOT NULL,
    entity_id INTEGER,
    action TEXT NOT NULL,
    actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    detail TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS product_identifier_research (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
    candidate_mpn TEXT NOT NULL DEFAULT '',
    resolved_mpn TEXT NOT NULL DEFAULT '',
    gtin TEXT NOT NULL DEFAULT '',
    upc TEXT NOT NULL DEFAULT '',
    ean TEXT NOT NULL DEFAULT '',
    gtin_variants TEXT NOT NULL DEFAULT '[]',
    source_name TEXT NOT NULL DEFAULT '',
    source_type TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT '',
    source_product_id TEXT NOT NULL DEFAULT '',
    source_title TEXT NOT NULL DEFAULT '',
    match_status TEXT NOT NULL DEFAULT 'missing',
    confidence TEXT NOT NULL DEFAULT 'none',
    rights_status TEXT NOT NULL DEFAULT 'unknown',
    image_count INTEGER NOT NULL DEFAULT 0,
    main_image_url TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    evidence TEXT NOT NULL DEFAULT '{}',
    retrieved_at TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)`,
  `CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id)`,
  `CREATE INDEX IF NOT EXISTS idx_products_availability ON products(availability)`,
  `CREATE INDEX IF NOT EXISTS idx_quote_items_request ON quote_items(request_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_vendor_products_vendor ON vendor_products(vendor_id)`,
  `CREATE INDEX IF NOT EXISTS idx_vendor_products_status ON vendor_products(status)`,
  `CREATE INDEX IF NOT EXISTS idx_vendor_products_category ON vendor_products(category_id)`,
  `CREATE INDEX IF NOT EXISTS idx_vendor_products_brand ON vendor_products(brand_id)`,
  `CREATE INDEX IF NOT EXISTS idx_vendor_inquiries_vendor ON vendor_inquiries(vendor_id)`,
  `CREATE INDEX IF NOT EXISTS idx_vendor_inquiries_request ON vendor_inquiries(quote_request_id)`,
  `CREATE INDEX IF NOT EXISTS idx_vendor_images_listing ON vendor_product_images(vendor_product_id)`,
  `CREATE INDEX IF NOT EXISTS idx_quote_messages_request ON quote_messages(quote_request_id)`,
  `CREATE INDEX IF NOT EXISTS idx_quote_messages_inquiry ON quote_messages(inquiry_id)`,
  `CREATE INDEX IF NOT EXISTS idx_email_outbox_status ON email_outbox(status)`,
  `CREATE INDEX IF NOT EXISTS idx_users_country ON users(country)`,
  `CREATE INDEX IF NOT EXISTS idx_vendors_status ON vendors(status)`,
  `CREATE INDEX IF NOT EXISTS idx_supplier_products_product ON supplier_products(product_id)`,
  `CREATE INDEX IF NOT EXISTS idx_supplier_products_supplier ON supplier_products(supplier_id)`,
  `CREATE INDEX IF NOT EXISTS idx_supplier_import_runs_started ON supplier_import_runs(started_at)`,
  `CREATE INDEX IF NOT EXISTS idx_image_candidates_product ON product_image_candidates(product_id)`,
  `CREATE INDEX IF NOT EXISTS idx_image_candidates_source ON product_image_candidates(source_id)`,
  `CREATE INDEX IF NOT EXISTS idx_image_candidates_status ON product_image_candidates(status)`,
  `CREATE INDEX IF NOT EXISTS idx_image_candidates_checksum ON product_image_candidates(checksum)`,
  `CREATE INDEX IF NOT EXISTS idx_image_status_status ON product_image_status(status)`,
  `CREATE INDEX IF NOT EXISTS idx_image_status_retry ON product_image_status(next_retry_at)`,
  `CREATE INDEX IF NOT EXISTS idx_image_runs_started ON image_match_runs(started_at)`,
  `CREATE INDEX IF NOT EXISTS idx_image_audit_created ON image_audit_log(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_image_audit_entity ON image_audit_log(entity_type, entity_id)`,
  `CREATE INDEX IF NOT EXISTS idx_identifier_research_status ON product_identifier_research(match_status)`,
  `CREATE INDEX IF NOT EXISTS idx_identifier_research_source ON product_identifier_research(source_name)`,
];

/**
 * The public catalogue is the only read path for browse and detail pages. It contains
 * RNR Technology-owned catalogue products only: marketplace listings are intentionally excluded
 * so supplier and seller identity can never leak through a public query. Prices are also
 * forced to NULL because this catalogue is quotation-only.
 */
export const PUBLIC_CATALOG_VIEW = `CREATE VIEW public_catalog AS
  SELECT
    'house' AS source,
    p.id AS listing_id,
    p.slug AS slug,
    p.sku AS sku,
    p.name AS name,
    p.model AS model,
    p.mpn AS mpn,
    p.lto_generation AS lto_generation,
    p.ships_from AS ships_from,
    'United States' AS supplier_country,
    'Ships in 1–2 business days' AS lead_time,
    '' AS shipping_notes,
    p.short_specs AS short_specs,
    p.description AS description,
    p.features AS features,
    p.specs AS specs,
    p.warranty AS warranty,
    p.condition AS condition,
    p.availability AS availability,
    p.stock AS stock,
    NULL AS price,
    p.featured AS featured,
    p.created_at AS created_at,
    b.name AS brand_name,
    b.slug AS brand_slug,
    b.accent AS brand_accent,
    b.tagline AS brand_tagline,
    b.description AS brand_description,
    b.country AS brand_country,
    b.founded AS brand_founded,
    c.id AS category_id,
    c.name AS category_name,
    c.slug AS category_slug,
    c.art AS category_art,
    c.description AS category_description,
    CASE
      WHEN c.slug = 'laptops-computers' AND (lower(p.name) LIKE '%workstation%' OR lower(p.name) LIKE '%precision%') THEN 'Mobile Workstations'
      WHEN c.slug = 'laptops-computers' AND (lower(p.name) LIKE '%tablet%' OR lower(p.name) LIKE '%detachable%') THEN 'Tablets & Detachables'
      WHEN c.slug = 'laptops-computers' THEN 'Business Laptops'
      WHEN c.slug = 'desktop-pcs' AND lower(p.name) LIKE '%workstation%' THEN 'Workstations'
      WHEN c.slug = 'desktop-pcs' AND (lower(p.name) LIKE '%tiny%' OR lower(p.name) LIKE '%micro%' OR lower(p.name) LIKE '%mini%') THEN 'Micro & Tiny PCs'
      WHEN c.slug = 'desktop-pcs' THEN 'Desktop PCs'
      WHEN c.slug = 'servers-workstations' AND lower(p.name) LIKE '%tower%' THEN 'Tower Servers'
      WHEN c.slug = 'servers-workstations' THEN 'Rack Servers'
      WHEN c.slug = 'networking-equipment' AND (lower(p.name) LIKE '%access point%' OR lower(p.name) LIKE '%wi-fi%') THEN 'Wireless'
      WHEN c.slug = 'networking-equipment' AND lower(p.name) LIKE '%router%' THEN 'Routers'
      WHEN c.slug = 'networking-equipment' THEN 'Switches'
      WHEN c.slug = 'storage-solutions' AND (lower(p.name) LIKE '%nas%' OR lower(p.name) LIKE '%synology%' OR lower(p.name) LIKE '%qnap%') THEN 'NAS & Shared Storage'
      WHEN c.slug = 'storage-solutions' THEN 'SSDs & Storage'
      WHEN c.slug = 'lto-tape-storage' AND p.lto_generation <> '' THEN p.lto_generation || ' media'
      WHEN c.slug = 'lto-tape-storage' THEN 'LTO media'
      WHEN c.slug = 'monitors-displays' THEN 'Business Monitors'
      WHEN c.slug = 'computer-accessories' AND lower(p.name) LIKE '%dock%' THEN 'Docking Stations'
      WHEN c.slug = 'computer-accessories' AND (lower(p.name) LIKE '%headset%' OR lower(p.name) LIKE '%webcam%' OR lower(p.name) LIKE '%rally%') THEN 'Audio & Video'
      WHEN c.slug = 'computer-accessories' THEN 'Input Devices'
      WHEN c.slug = 'components-peripherals' AND lower(p.name) LIKE '%ssd%' THEN 'SSDs'
      WHEN c.slug = 'components-peripherals' AND (lower(p.name) LIKE '%transceiver%' OR lower(p.name) LIKE '%adapter%') THEN 'Adapters & Transceivers'
      WHEN c.slug = 'components-peripherals' AND lower(p.name) LIKE '%motherboard%' THEN 'Motherboards'
      WHEN c.slug = 'components-peripherals' THEN 'Components'
      WHEN c.slug = 'memory-ram' THEN 'Server Memory'
      WHEN c.slug = 'processors-cpus' AND (lower(p.name) LIKE '%xeon%' OR lower(p.name) LIKE '%epyc%') THEN 'Server CPUs'
      WHEN c.slug = 'processors-cpus' THEN 'Desktop CPUs'
      WHEN c.slug = 'gpus-graphics' AND lower(p.name) LIKE '%l40s%' THEN 'Data Centre GPUs'
      WHEN c.slug = 'gpus-graphics' THEN 'Workstation GPUs'
      WHEN c.slug = 'enterprise-hardware' AND lower(p.name) LIKE '%ups%' THEN 'UPS & Power'
      WHEN c.slug = 'enterprise-hardware' THEN 'Infrastructure'
      WHEN c.slug = 'data-center-equipment' AND lower(p.name) LIKE '%rack%' THEN 'Racks & Enclosures'
      WHEN c.slug = 'data-center-equipment' THEN 'Data Centre'
      WHEN c.slug = 'software-licensing' THEN 'Software Licensing'
      ELSE 'Other'
    END AS subcategory,
    NULL AS vendor_id,
    NULL AS vendor_name,
    NULL AS vendor_slug,
    (SELECT i.url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image_url,
    (SELECT COALESCE(NULLIF(i.thumbnail_url, ''), i.url) FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image_thumb_url
  FROM products p
  JOIN brands b ON b.id = p.brand_id
  JOIN categories c ON c.id = p.category_id`;

/**
 * Columns added after a table was first deployed. `CREATE TABLE IF NOT EXISTS`
 * cannot add them to an existing database, so each is applied individually and a
 * duplicate-column error is ignored. Anything else is re-thrown.
 */
const COLUMN_MIGRATIONS: string[] = [
  "ALTER TABLE quote_items ADD COLUMN vendor_product_id INTEGER REFERENCES vendor_products(id) ON DELETE SET NULL",
  "ALTER TABLE quote_items ADD COLUMN vendor_id INTEGER REFERENCES vendors(id) ON DELETE SET NULL",
  "ALTER TABLE products ADD COLUMN mpn TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE products ADD COLUMN lto_generation TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE products ADD COLUMN gtin TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE products ADD COLUMN upc TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE products ADD COLUMN ean TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE products ADD COLUMN currency TEXT NOT NULL DEFAULT 'USD'",
  "ALTER TABLE products ADD COLUMN ships_from TEXT NOT NULL DEFAULT 'United States'",
  "ALTER TABLE users ADD COLUMN region TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE users ADD COLUMN postal_code TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE users ADD COLUMN address_line1 TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE users ADD COLUMN address_line2 TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE users ADD COLUMN timezone TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE quote_requests ADD COLUMN region TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE quote_requests ADD COLUMN postal_code TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE quote_requests ADD COLUMN address_line1 TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE quote_requests ADD COLUMN market TEXT NOT NULL DEFAULT 'US'",
  "ALTER TABLE quote_requests ADD COLUMN currency TEXT NOT NULL DEFAULT 'USD'",
  "ALTER TABLE vendors ADD COLUMN contact_name TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendors ADD COLUMN address_line1 TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendors ADD COLUMN city TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendors ADD COLUMN region TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendors ADD COLUMN postal_code TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendors ADD COLUMN verification TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendors ADD COLUMN ships_to TEXT NOT NULL DEFAULT 'United States, United Kingdom'",
  "ALTER TABLE vendors ADD COLUMN lead_time TEXT NOT NULL DEFAULT '3–5 business days'",
  "ALTER TABLE vendors ADD COLUMN shipping_notes TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendors ADD COLUMN featured INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE vendor_products ADD COLUMN mpn TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendor_products ADD COLUMN ships_from TEXT NOT NULL DEFAULT 'United States'",
  "ALTER TABLE vendor_products ADD COLUMN lead_time TEXT NOT NULL DEFAULT '3–5 business days'",
  "ALTER TABLE vendor_products ADD COLUMN shipping_notes TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendor_products ADD COLUMN featured INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE vendor_inquiries ADD COLUMN quote_price REAL",
  "ALTER TABLE vendor_inquiries ADD COLUMN quote_currency TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendor_inquiries ADD COLUMN quote_quantity INTEGER",
  "ALTER TABLE vendor_inquiries ADD COLUMN quote_lead_time TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendor_inquiries ADD COLUMN quote_shipping REAL",
  "ALTER TABLE vendor_inquiries ADD COLUMN quote_warranty TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendor_inquiries ADD COLUMN quote_valid_until TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendor_inquiries ADD COLUMN quote_notes TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE vendor_inquiries ADD COLUMN quoted_at TEXT",
  "ALTER TABLE product_images ADD COLUMN thumbnail_url TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE product_images ADD COLUMN width INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE product_images ADD COLUMN height INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE product_images ADD COLUMN format TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE product_images ADD COLUMN checksum TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE product_images ADD COLUMN source_id INTEGER",
  "ALTER TABLE product_images ADD COLUMN candidate_id INTEGER",
  "ALTER TABLE product_images ADD COLUMN license_name TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE product_images ADD COLUMN license_url TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE product_images ADD COLUMN attribution TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE product_images ADD COLUMN created_at TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE product_image_candidates ADD COLUMN next_retry_at TEXT",
];

let schemaPromise: Promise<void> | null = null;

/**
 * Serialises schema setup inside an isolate. Several Server Components can call
 * this concurrently; without the shared promise they race on the view rebuild.
 */
export function ensureSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = applySchema().catch((error: unknown) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

async function applySchema(): Promise<void> {
  const db = await getDb();
  await db.batch(SCHEMA_STATEMENTS.map((statement) => db.prepare(statement)));

  for (const migration of COLUMN_MIGRATIONS) {
    try {
      await db.prepare(migration).run();
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!/duplicate column|already exists/i.test(message)) throw error;
    }
  }

  // These indexes reference columns added by the migrations above, so they must
  // run after the additive migrations on databases that predate those columns.
  for (const statement of [
    "CREATE INDEX IF NOT EXISTS idx_products_gtin ON products(gtin)",
    "CREATE INDEX IF NOT EXISTS idx_products_upc ON products(upc)",
    "CREATE INDEX IF NOT EXISTS idx_products_ean ON products(ean)",
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_product_images_candidate ON product_images(candidate_id) WHERE candidate_id IS NOT NULL",
  ]) {
    await db.prepare(statement).run();
  }

  await db.prepare("DROP VIEW IF EXISTS public_catalog").run();
  await db.prepare(PUBLIC_CATALOG_VIEW).run();
}

export async function hasSeedData(): Promise<boolean> {
  const db = await getDb();
  const row = await db.prepare("SELECT COUNT(*) AS total FROM products").first<{ total: number }>();
  return (row?.total ?? 0) > 0;
}

export async function getSetting(key: string, fallback = ""): Promise<string> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT value FROM settings WHERE key = ?")
    .bind(key)
    .first<{ value: string }>();
  return row?.value ?? fallback;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db
    .prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .bind(key, value)
    .run();
}

export async function isPricingEnabled(): Promise<boolean> {
  // The catalogue is quotation-only by company policy. Even if a legacy setting
  // says otherwise, public pages must never render a price.
  return false;
}
