import { queryAll, queryOne } from "@/lib/db";

export interface SupplierSummary {
  id: number;
  slug: string;
  name: string;
  legalName: string;
  feedFormat: string;
  active: boolean;
  notes: string;
  productCount: number;
  lastImportStatus: string | null;
  lastImportAt: string | null;
}

export interface SupplierImportRun {
  id: number;
  supplierId: number | null;
  supplierName: string;
  status: string;
  received: number;
  created: number;
  updated: number;
  skipped: number;
  error: string;
  startedAt: string;
  finishedAt: string | null;
}

export interface SupplierStats {
  suppliers: number;
  sourcedProducts: number;
  lastImportAt: string | null;
}

export interface SourcedProduct {
  productId: number;
  productName: string;
  sku: string;
  supplierName: string;
  supplierSku: string;
  cost: number | null;
  currency: string;
  stock: number;
  leadTime: string;
  lastSeenAt: string;
}

export async function listSuppliers(): Promise<SupplierSummary[]> {
  const rows = await queryAll<{
    id: number;
    slug: string;
    name: string;
    legal_name: string;
    feed_format: string;
    active: number;
    notes: string;
    product_count: number;
    last_status: string | null;
    last_at: string | null;
  }>(
    `SELECT s.id, s.slug, s.name, s.legal_name, s.feed_format, s.active, s.notes,
       (SELECT COUNT(*) FROM supplier_products sp WHERE sp.supplier_id = s.id) AS product_count,
       (SELECT r.status FROM supplier_import_runs r WHERE r.supplier_id = s.id ORDER BY r.id DESC LIMIT 1) AS last_status,
       (SELECT COALESCE(r.finished_at, r.started_at) FROM supplier_import_runs r WHERE r.supplier_id = s.id ORDER BY r.id DESC LIMIT 1) AS last_at
     FROM suppliers s
     ORDER BY s.active DESC, s.name COLLATE NOCASE ASC`,
  );

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    legalName: row.legal_name,
    feedFormat: row.feed_format,
    active: Boolean(row.active),
    notes: row.notes,
    productCount: row.product_count,
    lastImportStatus: row.last_status,
    lastImportAt: row.last_at,
  }));
}

export async function listSupplierImportRuns(limit = 12): Promise<SupplierImportRun[]> {
  const rows = await queryAll<{
    id: number;
    supplier_id: number | null;
    supplier_name: string | null;
    status: string;
    received: number;
    created: number;
    updated: number;
    skipped: number;
    error: string;
    started_at: string;
    finished_at: string | null;
  }>(
    `SELECT r.id, r.supplier_id, s.name AS supplier_name, r.status, r.received, r.created,
       r.updated, r.skipped, r.error, r.started_at, r.finished_at
     FROM supplier_import_runs r
     LEFT JOIN suppliers s ON s.id = r.supplier_id
     ORDER BY r.id DESC
     LIMIT ?`,
    [Math.min(Math.max(limit, 1), 50)],
  );

  return rows.map((row) => ({
    id: row.id,
    supplierId: row.supplier_id,
    supplierName: row.supplier_name ?? "Unassigned",
    status: row.status,
    received: row.received,
    created: row.created,
    updated: row.updated,
    skipped: row.skipped,
    error: row.error,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
  }));
}

export async function listSourcedProducts(limit = 10): Promise<SourcedProduct[]> {
  const rows = await queryAll<{
    product_id: number;
    product_name: string;
    sku: string;
    supplier_name: string;
    supplier_sku: string;
    cost: number | null;
    currency: string;
    stock: number;
    lead_time: string;
    last_seen_at: string;
  }>(
    `SELECT sp.product_id, p.name AS product_name, p.sku, s.name AS supplier_name,
       sp.supplier_sku, sp.cost, sp.currency, sp.stock, sp.lead_time, sp.last_seen_at
     FROM supplier_products sp
     JOIN products p ON p.id = sp.product_id
     JOIN suppliers s ON s.id = sp.supplier_id
     ORDER BY sp.last_seen_at DESC, sp.id DESC
     LIMIT ?`,
    [Math.min(Math.max(limit, 1), 50)],
  );

  return rows.map((row) => ({
    productId: row.product_id,
    productName: row.product_name,
    sku: row.sku,
    supplierName: row.supplier_name,
    supplierSku: row.supplier_sku,
    cost: row.cost,
    currency: row.currency,
    stock: row.stock,
    leadTime: row.lead_time,
    lastSeenAt: row.last_seen_at,
  }));
}

export async function supplierStats(): Promise<SupplierStats> {
  const [suppliers, sourced, last] = await Promise.all([
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM suppliers"),
    queryOne<{ total: number }>("SELECT COUNT(DISTINCT product_id) AS total FROM supplier_products"),
    queryOne<{ at: string | null }>(
      "SELECT MAX(COALESCE(finished_at, started_at)) AS at FROM supplier_import_runs",
    ),
  ]);

  return {
    suppliers: suppliers?.total ?? 0,
    sourcedProducts: sourced?.total ?? 0,
    lastImportAt: last?.at ?? null,
  };
}
