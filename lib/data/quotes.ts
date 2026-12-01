import { queryAll, queryOne, run } from "@/lib/db";

export interface QuoteItem {
  id: number;
  productId: number | null;
  vendorId: number | null;
  vendorProductId: number | null;
  productName: string;
  sku: string;
  quantity: number;
  note: string;
}

export interface SupplierQuote {
  id: number;
  vendorId: number;
  vendorName: string;
  productName: string;
  quantity: number;
  requirements: string;
  status: string;
  price: number | null;
  currency: string;
  quoteQuantity: number | null;
  leadTime: string;
  shipping: number | null;
  warranty: string;
  validUntil: string;
  notes: string;
  quotedAt: string | null;
}

export interface QuoteMessage {
  id: number;
  vendorId: number | null;
  vendorName: string;
  authorRole: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface QuoteRequest {
  id: number;
  reference: string;
  userId: number | null;
  fullName: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  region: string;
  postalCode: string;
  addressLine1: string;
  market: string;
  currency: string;
  country: string;
  notes: string;
  status: string;
  createdAt: string;
  items: QuoteItem[];
  quotes: SupplierQuote[];
  messages: QuoteMessage[];
}

interface RequestRow {
  id: number;
  reference: string;
  user_id: number | null;
  full_name: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  region: string;
  postal_code: string;
  address_line1: string;
  market: string;
  currency: string;
  country: string;
  notes: string;
  status: string;
  created_at: string;
}

const REQUEST_COLUMNS = `id, reference, user_id, full_name, company, email, phone, city, region,
  postal_code, address_line1, market, currency, country, notes, status, created_at`;

function mapRequest(row: RequestRow): Omit<QuoteRequest, "items" | "quotes" | "messages"> {
  return {
    id: row.id,
    reference: row.reference,
    userId: row.user_id,
    fullName: row.full_name,
    company: row.company,
    email: row.email,
    phone: row.phone,
    city: row.city,
    region: row.region,
    postalCode: row.postal_code,
    addressLine1: row.address_line1,
    market: row.market,
    currency: row.currency,
    country: row.country,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
  };
}

async function hydrate(rows: RequestRow[]): Promise<QuoteRequest[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const placeholders = ids.map(() => "?").join(", ");

  const items = await queryAll<{
    id: number;
    request_id: number;
    product_id: number | null;
    vendor_id: number | null;
    vendor_product_id: number | null;
    product_name: string;
    sku: string;
    quantity: number;
    note: string;
  }>(
    `SELECT id, request_id, product_id, vendor_id, vendor_product_id, product_name, sku, quantity, note
     FROM quote_items WHERE request_id IN (${placeholders}) ORDER BY id`,
    ids,
  );

  const quotes = await queryAll<{
    id: number;
    quote_request_id: number;
    vendor_id: number;
    vendor_name: string;
    product_name: string;
    quantity: number;
    requirements: string;
    status: string;
    quote_price: number | null;
    quote_currency: string;
    quote_quantity: number | null;
    quote_lead_time: string;
    quote_shipping: number | null;
    quote_warranty: string;
    quote_valid_until: string;
    quote_notes: string;
    quoted_at: string | null;
  }>(
    `SELECT vi.id, vi.quote_request_id, vi.vendor_id, v.name AS vendor_name, vi.product_name,
       vi.quantity, vi.requirements, vi.status, vi.quote_price, vi.quote_currency, vi.quote_quantity,
       vi.quote_lead_time, vi.quote_shipping, vi.quote_warranty, vi.quote_valid_until, vi.quote_notes,
       vi.quoted_at
     FROM vendor_inquiries vi JOIN vendors v ON v.id = vi.vendor_id
     WHERE vi.quote_request_id IN (${placeholders}) ORDER BY vi.id`,
    ids,
  );

  // Messages are only ever inside an authenticated buyer view or the admin desk,
  // so both sides of a supplier conversation can be shown together.
  const messages = await queryAll<{
    id: number;
    quote_request_id: number;
    vendor_id: number | null;
    vendor_name: string;
    author_role: string;
    author_name: string;
    body: string;
    created_at: string;
  }>(
    `SELECT qm.id, qm.quote_request_id, qm.vendor_id, COALESCE(v.name, 'RNR Technology desk') AS vendor_name,
       qm.author_role, qm.author_name, qm.body, qm.created_at
     FROM quote_messages qm LEFT JOIN vendors v ON v.id = qm.vendor_id
     WHERE qm.quote_request_id IN (${placeholders}) ORDER BY qm.id`,
    ids,
  );

  return rows.map((row) => ({
    ...mapRequest(row),
    items: items
      .filter((item) => item.request_id === row.id)
      .map((item) => ({
        id: item.id,
        productId: item.product_id,
        vendorId: item.vendor_id,
        vendorProductId: item.vendor_product_id,
        productName: item.product_name,
        sku: item.sku,
        quantity: item.quantity,
        note: item.note,
      })),
    quotes: quotes
      .filter((quote) => quote.quote_request_id === row.id)
      .map((quote) => ({
        id: quote.id,
        vendorId: quote.vendor_id,
        vendorName: quote.vendor_name,
        productName: quote.product_name,
        quantity: quote.quantity,
        requirements: quote.requirements,
        status: quote.status,
        price: quote.quote_price,
        currency: quote.quote_currency || "USD",
        quoteQuantity: quote.quote_quantity,
        leadTime: quote.quote_lead_time,
        shipping: quote.quote_shipping,
        warranty: quote.quote_warranty,
        validUntil: quote.quote_valid_until,
        notes: quote.quote_notes,
        quotedAt: quote.quoted_at,
      })),
    messages: messages
      .filter((message) => message.quote_request_id === row.id)
      .map((message) => ({
        id: message.id,
        vendorId: message.vendor_id,
        vendorName: message.vendor_name,
        authorRole: message.author_role,
        authorName: message.author_name,
        body: message.body,
        createdAt: message.created_at,
      })),
  }));
}

export async function listQuoteRequestsForBuyer(input: {
  userId?: number | null;
  email: string;
}): Promise<QuoteRequest[]> {
  const email = input.email.trim().toLowerCase();
  const clauses = ["LOWER(qr.email) = ?"];
  const params: unknown[] = [email];
  if (input.userId) {
    clauses.push("qr.user_id = ?");
    params.push(input.userId);
  }

  const rows = await queryAll<RequestRow>(
    `SELECT ${REQUEST_COLUMNS} FROM quote_requests qr
     WHERE ${clauses.join(" OR ")} ORDER BY qr.created_at DESC, qr.id DESC LIMIT 50`,
    params,
  );
  return hydrate(rows);
}

export async function getQuoteRequestForBuyer(
  reference: string,
  input: { userId?: number | null; email: string },
): Promise<QuoteRequest | null> {
  const rows = await queryAll<RequestRow>(
    `SELECT ${REQUEST_COLUMNS} FROM quote_requests qr
     WHERE qr.reference = ? AND (LOWER(qr.email) = ? OR qr.user_id = ?)`,
    [reference.trim().toUpperCase(), input.email.trim().toLowerCase(), input.userId ?? 0],
  );
  const hydrated = await hydrate(rows);
  return hydrated[0] ?? null;
}

export async function listQuoteRequestsForAdmin(filters: { q?: string; status?: string } = {}): Promise<
  (QuoteRequest & { vendorCount: number; itemCount: number })[]
> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (filters.q?.trim()) {
    const like = `%${filters.q.trim()}%`;
    where.push(
      "(qr.reference LIKE ? OR qr.company LIKE ? OR qr.email LIKE ? OR qr.full_name LIKE ? OR EXISTS (SELECT 1 FROM quote_items qi WHERE qi.request_id = qr.id AND qi.product_name LIKE ?))",
    );
    params.push(like, like, like, like, like);
  }
  if (filters.status && ["new", "reviewing", "quoted", "closed"].includes(filters.status)) {
    where.push("qr.status = ?");
    params.push(filters.status);
  }

  const rows = await queryAll<RequestRow>(
    `SELECT ${REQUEST_COLUMNS} FROM quote_requests qr
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY qr.created_at DESC, qr.id DESC LIMIT 100`,
    params,
  );
  const hydrated = await hydrate(rows);
  return hydrated.map((request) => ({
    ...request,
    vendorCount: new Set(request.quotes.map((quote) => quote.vendorId)).size,
    itemCount: request.items.length,
  }));
}

export async function getQuoteRequestByReference(reference: string): Promise<QuoteRequest | null> {
  const rows = await queryAll<RequestRow>(
    `SELECT ${REQUEST_COLUMNS} FROM quote_requests WHERE reference = ?`,
    [reference.trim().toUpperCase()],
  );
  const hydrated = await hydrate(rows);
  return hydrated[0] ?? null;
}

export async function addQuoteMessage(input: {
  requestId: number;
  role: "buyer" | "vendor" | "admin";
  authorName: string;
  body: string;
  vendorId?: number | null;
  inquiryId?: number | null;
}): Promise<void> {
  await run(
    `INSERT INTO quote_messages (quote_request_id, vendor_id, inquiry_id, author_role, author_name, body)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.requestId,
      input.vendorId ?? null,
      input.inquiryId ?? null,
      input.role,
      input.authorName.slice(0, 120),
      input.body.trim().slice(0, 2000),
    ],
  );
}

export async function getQuoteRequestOwnedByVendor(
  vendorId: number,
  requestId: number,
): Promise<{ id: number; reference: string; email: string; full_name: string } | null> {
  return queryOne<{ id: number; reference: string; email: string; full_name: string }>(
    `SELECT qr.id, qr.reference, qr.email, qr.full_name
     FROM quote_requests qr
     WHERE qr.id = ? AND EXISTS (
       SELECT 1 FROM vendor_inquiries vi WHERE vi.quote_request_id = qr.id AND vi.vendor_id = ?
     )`,
    [requestId, vendorId],
  );
}

export async function getQuoteRequestForInquiry(
  vendorId: number,
  inquiryId: number,
): Promise<{ id: number; reference: string; email: string; full_name: string } | null> {
  return queryOne<{ id: number; reference: string; email: string; full_name: string }>(
    `SELECT qr.id, qr.reference, qr.email, qr.full_name
     FROM vendor_inquiries vi JOIN quote_requests qr ON qr.id = vi.quote_request_id
     WHERE vi.id = ? AND vi.vendor_id = ?`,
    [inquiryId, vendorId],
  );
}

export async function updateQuoteStatus(reference: string, status: string): Promise<boolean> {
  if (!["new", "reviewing", "quoted", "closed"].includes(status)) return false;
  const result = await run("UPDATE quote_requests SET status = ? WHERE reference = ?", [
    status,
    reference,
  ]);
  return (result.meta.changes ?? 0) > 0;
}
