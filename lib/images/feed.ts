/**
 * Parser for an authorised manufacturer image feed or licensed image-provider
 * export. This is deliberately an offline feed import: the matcher never searches
 * the web, invents an image URL, or follows links discovered by name similarity.
 */

export interface ImageFeedRecord {
  row: number;
  brand: string;
  mpn: string;
  gtin: string;
  upc: string;
  ean: string;
  model: string;
  imageUrl: string;
  sourceReference: string;
}

export interface ImageFeedParseResult {
  records: ImageFeedRecord[];
  errors: string[];
}

type RawRecord = Record<string, unknown>;

const ALIASES = {
  brand: ["brand", "manufacturer", "brand_name", "manufacturer_name", "make"],
  mpn: ["mpn", "manufacturer_part_number", "manufacturer_sku", "part_number", "part_no"],
  gtin: ["gtin", "gtin14", "gtin_14", "global_trade_item_number"],
  upc: ["upc", "upc_code", "upca"],
  ean: ["ean", "ean_code", "ean13"],
  model: ["model", "model_number", "model_name"],
  imageUrl: ["image_url", "image", "image_uri", "url", "photo_url"],
  sourceReference: ["source_reference", "asset_id", "image_id", "provider_id", "reference"],
} as const;

function cell(row: RawRecord, keys: readonly string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function parseCsv(payload: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < payload.length; index += 1) {
    const char = payload[index];
    if (char === '"') {
      if (quoted && payload[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }
    if (char === "," && !quoted) {
      row.push(field);
      field = "";
      continue;
    }
    if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && payload[index + 1] === "\n") index += 1;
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

function csvRecords(payload: string): { records: RawRecord[]; errors: string[] } {
  const rows = parseCsv(payload);
  if (rows.length < 2) {
    return { records: [], errors: ["The image feed needs a header row and at least one image row."] };
  }

  const headers = rows[0].map(normaliseHeader);
  if (!headers.some((header) => ALIASES.imageUrl.includes(header as never))) {
    return {
      records: [],
      errors: ["The image feed has no image_url column."],
    };
  }

  return {
    records: rows.slice(1).map((values) => {
      const record: RawRecord = {};
      headers.forEach((header, index) => {
        if (header) record[header] = values[index] ?? "";
      });
      return record;
    }),
    errors: [],
  };
}

function jsonRecords(payload: string): { records: RawRecord[]; errors: string[] } {
  try {
    const parsed: unknown = JSON.parse(payload);
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object"
        ? (parsed as RawRecord).images ??
          (parsed as RawRecord).items ??
          (parsed as RawRecord).data ??
          (parsed as RawRecord).products
        : null;

    if (!Array.isArray(list)) {
      return { records: [], errors: ["JSON must be an array or contain an images/items/data array."] };
    }

    return {
      records: list.filter(
        (entry): entry is RawRecord => Boolean(entry) && typeof entry === "object",
      ),
      errors: [],
    };
  } catch (error) {
    return {
      records: [],
      errors: [error instanceof Error ? `Could not parse JSON: ${error.message}` : "Could not parse JSON."],
    };
  }
}

export function parseImageFeed(payload: string, contentType = ""): ImageFeedParseResult {
  const trimmed = payload.trim().replace(/^\ufeff/, "");
  if (!trimmed) return { records: [], errors: ["The image feed was empty."] };

  const looksJson =
    contentType.toLowerCase().includes("json") || trimmed.startsWith("[") || trimmed.startsWith("{");
  const parsed = looksJson ? jsonRecords(trimmed) : csvRecords(trimmed);
  const errors = [...parsed.errors];
  const records: ImageFeedRecord[] = [];

  if (parsed.records.length > 10_000) {
    errors.push("The image feed exceeds 10,000 rows; only the first 10,000 were considered.");
  }

  parsed.records.slice(0, 10_000).forEach((raw, index) => {
    const record: ImageFeedRecord = {
      row: index + 2,
      brand: cell(raw, ALIASES.brand),
      mpn: cell(raw, ALIASES.mpn),
      gtin: cell(raw, ALIASES.gtin),
      upc: cell(raw, ALIASES.upc),
      ean: cell(raw, ALIASES.ean),
      model: cell(raw, ALIASES.model),
      imageUrl: cell(raw, ALIASES.imageUrl),
      sourceReference: cell(raw, ALIASES.sourceReference),
    };

    if (!record.imageUrl) {
      errors.push(`Row ${record.row}: missing image_url.`);
      return;
    }
    if (!record.gtin && !record.upc && !record.ean && !(record.brand && record.mpn) && !(record.brand && record.model)) {
      errors.push(
        `Row ${record.row}: needs brand + MPN, a GTIN/UPC/EAN, or brand + exact model to match safely.`,
      );
      return;
    }
    records.push(record);
  });

  return { records, errors };
}
