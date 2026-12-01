import type { Availability, Spec } from "@/lib/data/types";

/**
 * Parser for an authorised supplier product feed. The importer accepts JSON or
 * CSV and deliberately does not know supplier-specific credentials: those live
 * in environment variables in `lib/actions/suppliers.ts`.
 *
 * Public product fields are separated from private sourcing fields here. A
 * supplier SKU and cost are retained for `supplier_products`, while the public
 * catalogue gets a generated RNR Technology SKU and no price.
 */

export interface FeedProduct {
  supplierSku: string;
  name: string;
  brand: string;
  category: string;
  model: string;
  mpn: string;
  gtin: string;
  upc: string;
  ean: string;
  shortSpecs: string;
  description: string;
  features: string[];
  specs: Spec[];
  warranty: string;
  condition: string;
  availability: Availability;
  stock: number;
  cost: number | null;
  currency: string;
  leadTime: string;
  shipsFrom: string;
  images: string[];
}

export interface FeedParseResult {
  supplierName: string;
  products: FeedProduct[];
  errors: string[];
}

type RawRecord = Record<string, unknown>;

const FIELD_ALIASES = {
  name: ["name", "title", "product_name", "product_title"],
  brand: ["brand", "manufacturer", "brand_name", "manufacturer_name", "make"],
  category: ["category", "category_name", "product_type", "family"],
  model: ["model", "model_number", "model_name"],
  mpn: ["mpn", "manufacturer_part_number", "manufacturer_sku", "part_number", "part_no"],
  gtin: ["gtin", "gtin14", "gtin_14", "global_trade_item_number"],
  upc: ["upc", "upc_code", "upca"],
  ean: ["ean", "ean_code", "ean13"],
  supplierSku: ["supplier_sku", "supplier_part_number", "vendor_sku", "sku", "item_id", "id"],
  shortSpecs: ["short_specs", "short_description", "summary", "tagline"],
  description: ["description", "long_description", "product_description", "body"],
  features: ["features", "key_features", "bullets"],
  specs: ["specs", "specifications", "attributes"],
  warranty: ["warranty", "warranty_term", "guarantee"],
  condition: ["condition", "item_condition", "grade"],
  stock: ["stock", "quantity", "available_quantity", "qty", "inventory"],
  availability: ["availability", "stock_status"],
  cost: ["cost", "cost_price", "price", "trade_price", "unit_cost"],
  currency: ["currency", "currency_code"],
  leadTime: ["lead_time", "leadtime", "delivery_time", "dispatch_time"],
  shipsFrom: ["ships_from", "ship_from", "warehouse", "stock_location"],
  images: ["images", "image_urls", "image_url", "image", "photos"],
} as const;

function firstValue(row: RawRecord, keys: readonly string[]): unknown {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== "") return row[key];
  }
  return undefined;
}

function text(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function numberValue(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const raw = text(value).replace(/[^0-9.-]/g, "");
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function stringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((entry) => text(entry)).filter(Boolean);
  }
  const raw = text(value);
  if (!raw) return [];
  if (raw.startsWith("[") || raw.startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((entry) => text(entry)).filter(Boolean);
    } catch {
      // Fall through to delimiter parsing.
    }
  }
  return raw
    .split(/\s*\|\s*|\r?\n/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseSpecs(value: unknown): Spec[] {
  let parsed: unknown = value;
  if (typeof value === "string") {
    const raw = value.trim();
    if (!raw) return [];
    try {
      parsed = JSON.parse(raw);
    } catch {
      return raw
        .split(/\s*\|\s*|\r?\n/)
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry): Spec | null => {
          const separator = entry.indexOf(":");
          if (separator < 0) return null;
          const label = entry.slice(0, separator).trim();
          const specification = entry.slice(separator + 1).trim();
          return label && specification ? ["Specifications", label, specification] : null;
        })
        .filter((entry): entry is Spec => entry !== null);
    }
  }

  if (Array.isArray(parsed)) {
    const specs: Spec[] = [];
    for (const entry of parsed) {
      if (Array.isArray(entry)) {
        const values = entry.map((value) => text(value));
        if (values.length >= 3 && values[0] && values[1] && values[2]) {
          specs.push([values[0], values[1], values[2]]);
        } else if (values.length === 2 && values[0] && values[1]) {
          specs.push(["Specifications", values[0], values[1]]);
        }
      } else if (entry && typeof entry === "object") {
        const record = entry as RawRecord;
        const label = text(record.label ?? record.name ?? record.key);
        const specification = text(record.value ?? record.val);
        const group = text(record.group ?? record.section) || "Specifications";
        if (label && specification) specs.push([group, label, specification]);
      }
    }
    return specs;
  }

  if (parsed && typeof parsed === "object") {
    return Object.entries(parsed as RawRecord)
      .map(([label, value]): Spec | null => {
        const specification = text(value);
        return label && specification ? ["Specifications", label, specification] : null;
      })
      .filter((entry): entry is Spec => entry !== null);
  }

  return [];
}

function parseImages(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        if (typeof entry === "string") return entry.trim();
        if (entry && typeof entry === "object") {
          return text((entry as RawRecord).url ?? (entry as RawRecord).src);
        }
        return "";
      })
      .filter(Boolean)
      .slice(0, 5);
  }
  return stringList(value)
    .filter((entry) => /^https?:\/\//i.test(entry))
    .slice(0, 5);
}

function availabilityFor(available: unknown, stock: number): Availability {
  const raw = text(available).toLowerCase();
  if (raw.includes("back") || raw.includes("out of stock")) return "backorder";
  if (raw.includes("pre") || raw.includes("incoming")) return "pre_order";
  if (raw.includes("low") || raw.includes("limited")) return "low_stock";
  if (raw.includes("stock") || raw.includes("available")) return "in_stock";
  if (stock <= 0) return "backorder";
  if (stock < 10) return "low_stock";
  return "in_stock";
}

function truncate(value: string, length: number): string {
  if (value.length <= length) return value;
  return `${value.slice(0, length - 1).trimEnd()}…`;
}

function normaliseRecord(row: RawRecord, index: number): FeedProduct | string {
  const supplierSku = text(firstValue(row, FIELD_ALIASES.supplierSku));
  const name = text(firstValue(row, FIELD_ALIASES.name));
  const brand = text(firstValue(row, FIELD_ALIASES.brand));
  const category = text(firstValue(row, FIELD_ALIASES.category));

  if (!supplierSku) return `Row ${index + 1}: missing supplier SKU.`;
  if (!name) return `Row ${index + 1}: missing product name.`;
  if (!brand) return `Row ${index + 1}: missing manufacturer brand.`;
  if (!category) return `Row ${index + 1}: missing category.`;

  const description = text(firstValue(row, FIELD_ALIASES.description));
  const shortSpecs =
    text(firstValue(row, FIELD_ALIASES.shortSpecs)) ||
    truncate(description || `${brand} ${name}`, 150);
  const stock = numberValue(firstValue(row, FIELD_ALIASES.stock)) ?? 0;
  const cost = numberValue(firstValue(row, FIELD_ALIASES.cost));
  const currencyRaw = text(firstValue(row, FIELD_ALIASES.currency)).toUpperCase();

  return {
    supplierSku,
    name,
    brand,
    category,
    model: text(firstValue(row, FIELD_ALIASES.model)),
    mpn: text(firstValue(row, FIELD_ALIASES.mpn)),
    gtin: text(firstValue(row, FIELD_ALIASES.gtin)),
    upc: text(firstValue(row, FIELD_ALIASES.upc)),
    ean: text(firstValue(row, FIELD_ALIASES.ean)),
    shortSpecs,
    description,
    features: stringList(firstValue(row, FIELD_ALIASES.features)),
    specs: parseSpecs(firstValue(row, FIELD_ALIASES.specs)),
    warranty: text(firstValue(row, FIELD_ALIASES.warranty)) || "3-year manufacturer warranty",
    condition: text(firstValue(row, FIELD_ALIASES.condition)) || "New",
    availability: availabilityFor(firstValue(row, FIELD_ALIASES.availability), stock),
    stock: Math.max(0, Math.trunc(stock)),
    cost: cost !== null && cost >= 0 ? cost : null,
    currency: currencyRaw === "GBP" ? "GBP" : "USD",
    leadTime: text(firstValue(row, FIELD_ALIASES.leadTime)) || "Ships in 2–3 business days",
    shipsFrom: text(firstValue(row, FIELD_ALIASES.shipsFrom)) || "United States",
    images: parseImages(firstValue(row, FIELD_ALIASES.images)),
  };
}

/** RFC 4180-style CSV parser, including quoted commas, newlines and escaped quotes. */
function parseCsv(textValue: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < textValue.length; index += 1) {
    const char = textValue[index];
    if (char === '"') {
      if (inQuotes && textValue[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (char === "," && !inQuotes) {
      row.push(field);
      field = "";
      continue;
    }
    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && textValue[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
      continue;
    }
    field += char;
  }

  row.push(field);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function normaliseHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^\ufeff/, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function recordsFromCsv(textValue: string): RawRecord[] {
  const rows = parseCsv(textValue);
  if (rows.length < 2) return [];
  const headers = rows[0].map(normaliseHeader);
  return rows.slice(1).map((values) => {
    const record: RawRecord = {};
    headers.forEach((header, index) => {
      if (header) record[header] = values[index] ?? "";
    });
    return record;
  });
}

export function parseSupplierFeed(
  payload: string,
  contentType: string,
  fallbackSupplierName = "Primary supplier",
): FeedParseResult {
  const errors: string[] = [];
  const trimmed = payload.trim().replace(/^\ufeff/, "");
  if (!trimmed) {
    return { supplierName: fallbackSupplierName, products: [], errors: ["The feed was empty."] };
  }

  let records: RawRecord[] = [];
  let supplierName = fallbackSupplierName;
  const looksJson =
    contentType.toLowerCase().includes("json") ||
    trimmed.startsWith("{") ||
    trimmed.startsWith("[");

  try {
    if (looksJson) {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        records = parsed.filter((entry): entry is RawRecord => Boolean(entry) && typeof entry === "object");
      } else if (parsed && typeof parsed === "object") {
        const root = parsed as RawRecord;
        const list = root.products ?? root.items ?? root.data;
        if (!Array.isArray(list)) {
          return {
            supplierName,
            products: [],
            errors: ["JSON must be an array or contain a products/items/data array."],
          };
        }
        records = list.filter((entry): entry is RawRecord => Boolean(entry) && typeof entry === "object");
        const supplier = root.supplier;
        supplierName =
          text(root.supplierName) ||
          (supplier && typeof supplier === "object" ? text((supplier as RawRecord).name) : "") ||
          fallbackSupplierName;
      }
    } else {
      records = recordsFromCsv(trimmed);
      if (records.length === 0) {
        return {
          supplierName,
          products: [],
          errors: ["CSV must include a header row and at least one product row."],
        };
      }
    }
  } catch (error) {
    return {
      supplierName,
      products: [],
      errors: [error instanceof Error ? `Could not parse feed: ${error.message}` : "Could not parse feed."],
    };
  }

  if (records.length > 5000) {
    errors.push("Feed exceeds 5,000 rows; only the first 5,000 were considered.");
    records = records.slice(0, 5000);
  }

  const products: FeedProduct[] = [];
  records.forEach((record, index) => {
    const normalised = normaliseRecord(record, index);
    if (typeof normalised === "string") {
      errors.push(normalised);
    } else {
      products.push(normalised);
    }
  });

  return { supplierName, products, errors };
}
