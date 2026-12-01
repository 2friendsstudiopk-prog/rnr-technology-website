/**
 * Exact-identifier matcher. Product-name similarity is intentionally not used
 * anywhere in this module.
 *
 * Confidence rules:
 * - brand + exact MPN, or an exact GTIN/UPC/EAN -> verified
 * - brand + exact model -> review (model alone is secondary evidence)
 * - conflicting or ambiguous identifiers -> reject
 */

export interface CatalogIdentity {
  id: number;
  brandId: number;
  brandName: string;
  mpn: string;
  gtin: string;
  upc: string;
  ean: string;
  model: string;
}

export interface FeedIdentity {
  brand: string;
  mpn: string;
  gtin: string;
  upc: string;
  ean: string;
  model: string;
}

export type MatchMethod = "brand_mpn" | "gtin" | "upc" | "ean" | "brand_model";

export type ExactMatch =
  | { status: "verified"; productId: number; method: MatchMethod; value: string }
  | { status: "review"; productId: number; method: "brand_model"; value: string; reason: string }
  | { status: "reject"; reason: string }
  | { status: "none"; reason: string };

export function brandKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function mpnKey(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, " ");
}

export function modelKey(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** GTIN/UPC/EAN are digits only; length and check digit are validated. */
export function codeKey(value: string): string {
  return value.replace(/\D/g, "");
}

export function validGtin(value: string): boolean {
  const code = codeKey(value);
  if (![8, 12, 13, 14].includes(code.length)) return false;
  const digits = code.split("").map(Number);
  const check = digits.pop();
  if (check === undefined) return false;
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    const positionFromRight = digits.length - index;
    sum += digits[index] * (positionFromRight % 2 === 1 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10 === check;
}

function addToIndex(index: Map<string, Set<number>>, key: string, id: number): void {
  if (!key) return;
  const existing = index.get(key);
  if (existing) existing.add(id);
  else index.set(key, new Set([id]));
}

export interface ProductIndex {
  brands: Map<string, number>;
  byMpn: Map<string, Set<number>>;
  byCode: Map<string, Set<number>>;
  byModel: Map<string, Set<number>>;
  products: Map<number, CatalogIdentity>;
}

export function buildProductIndex(rows: CatalogIdentity[]): ProductIndex {
  const index: ProductIndex = {
    brands: new Map(),
    byMpn: new Map(),
    byCode: new Map(),
    byModel: new Map(),
    products: new Map(),
  };

  for (const product of rows) {
    index.products.set(product.id, product);
    index.brands.set(brandKey(product.brandName), product.brandId);
    addToIndex(index.byMpn, `${product.brandId}|${mpnKey(product.mpn)}`, product.id);
    addToIndex(index.byCode, codeKey(product.gtin), product.id);
    addToIndex(index.byCode, codeKey(product.upc), product.id);
    addToIndex(index.byCode, codeKey(product.ean), product.id);
    addToIndex(index.byModel, `${product.brandId}|${modelKey(product.model)}`, product.id);
  }

  return index;
}

function one(index: ProductIndex, ids: Set<number>): CatalogIdentity | null {
  if (ids.size !== 1) return null;
  return index.products.get(Array.from(ids)[0]) ?? null;
}

function brandCompatible(index: ProductIndex, product: CatalogIdentity, requestedBrand: string): boolean {
  if (!requestedBrand) return true;
  return brandKey(product.brandName) === brandKey(requestedBrand);
}

export function matchIdentity(record: FeedIdentity, index: ProductIndex): ExactMatch {
  const brand = brandKey(record.brand);
  const suppliedMpn = mpnKey(record.mpn);
  const suppliedModel = modelKey(record.model);
  let brandId: number | undefined;

  if (record.brand) {
    brandId = index.brands.get(brand);
    if (!brandId) {
      return { status: "none", reason: `Unknown manufacturer "${record.brand}".` };
    }
  }

  for (const [label, value] of [
    ["GTIN", record.gtin],
    ["UPC", record.upc],
    ["EAN", record.ean],
  ] as const) {
    if (value && !validGtin(value)) {
      return { status: "reject", reason: `${label} ${value} is not a valid identifier.` };
    }
  }

  const codeSets: { method: "gtin" | "upc" | "ean"; value: string; ids: Set<number> }[] = [];
  for (const [method, value] of [
    ["gtin", record.gtin],
    ["upc", record.upc],
    ["ean", record.ean],
  ] as const) {
    if (!value) continue;
    codeSets.push({ method, value: codeKey(value), ids: index.byCode.get(codeKey(value)) ?? new Set() });
  }

  const codeProducts = new Set<number>();
  for (const set of codeSets) {
    for (const id of set.ids) codeProducts.add(id);
  }

  const mpnProducts =
    brandId && suppliedMpn ? index.byMpn.get(`${brandId}|${suppliedMpn}`) ?? new Set<number>() : new Set<number>();
  const modelProducts =
    brandId && suppliedModel
      ? index.byModel.get(`${brandId}|${suppliedModel}`) ?? new Set<number>()
      : new Set<number>();

  if (codeProducts.size > 1) {
    return { status: "reject", reason: "One exact identifier maps to multiple catalogue products." };
  }

  if (codeProducts.size === 1 && mpnProducts.size > 0 && !Array.from(mpnProducts).some((id) => codeProducts.has(id))) {
    return { status: "reject", reason: "GTIN/UPC/EAN and MPN point to different products." };
  }

  const matchedIds = new Set<number>([...codeProducts, ...mpnProducts]);
  if (matchedIds.size > 1) {
    return { status: "reject", reason: "Multiple exact identifiers point to different products." };
  }

  const exact = one(index, matchedIds);
  if (exact) {
    if (!brandCompatible(index, exact, record.brand)) {
      return { status: "reject", reason: "Manufacturer does not match the catalogue product." };
    }
    if (suppliedMpn && exact.mpn && mpnKey(exact.mpn) !== suppliedMpn) {
      return { status: "reject", reason: "MPN conflicts with the matched product." };
    }
    if (suppliedModel && exact.model && modelKey(exact.model) !== suppliedModel) {
      return { status: "reject", reason: "Model conflicts with the matched product." };
    }
    for (const set of codeSets) {
      if (set.ids.size > 0 && !set.ids.has(exact.id)) {
        return { status: "reject", reason: `${set.method.toUpperCase()} points to a different product.` };
      }
      if (set.ids.size === 0) {
        const knownCodes = [exact.gtin, exact.upc, exact.ean].map(codeKey).filter(Boolean);
        if (knownCodes.length > 0 && !knownCodes.includes(set.value)) {
          return {
            status: "reject",
            reason: `${set.method.toUpperCase()} conflicts with the identifiers stored for this product.`,
          };
        }
      }
    }

    const method: MatchMethod =
      codeSets.find((set) => set.ids.has(exact.id))?.method ?? "brand_mpn";
    return {
      status: "verified",
      productId: exact.id,
      method,
      value:
        method === "brand_mpn"
          ? suppliedMpn
          : codeSets.find((set) => set.method === method)?.value ?? record.gtin,
    };
  }

  if (modelProducts.size > 1) {
    return { status: "reject", reason: "Exact model maps to more than one product." };
  }

  const modelProduct = one(index, modelProducts);
  if (modelProduct) {
    if (!brandCompatible(index, modelProduct, record.brand)) {
      return { status: "reject", reason: "Manufacturer does not match the catalogue product." };
    }
    return {
      status: "review",
      productId: modelProduct.id,
      method: "brand_model",
      value: suppliedModel,
      reason: "Exact model is secondary evidence; MPN or GTIN is required for automatic publishing.",
    };
  }

  return {
    status: "none",
    reason: "No exact manufacturer + MPN, GTIN/UPC/EAN or brand + model match.",
  };
}
