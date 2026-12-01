#!/usr/bin/env node
/**
 * Automated product-identifier research for the RNR Technology catalogue.
 *
 * Primary source: Icecat Open Catalog (brand-approved, licensed product data).
 * Lookups are exact brand + manufacturer part code / manufacturer model only.
 * A provider response is not accepted until the returned BrandPartCode and the
 * product identity agree with the catalogue row. GTINs are check-digit valid.
 *
 * Usage:
 *   node scripts/research-identifiers.mjs
 *   node scripts/research-identifiers.mjs --apply
 *   node scripts/research-identifiers.mjs --refresh
 *
 * `--apply` writes the staged rows to local D1 through Wrangler. It never
 * changes products.mpn/gtin/upc/ean and never publishes an image.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const dataDir = path.join(root, "artifacts", "product-identification");
const productsPath = path.join(dataDir, "products.json");
const cachePath = path.join(dataDir, "icecat-results.json");
const researchPath = path.join(dataDir, "identifier-research.json");
const sqlPath = path.join(dataDir, "identifier-research.sql");
const refresh = process.argv.includes("--refresh");
const apply = process.argv.includes("--apply");

const SERIES = [
  "probook", "elitebook", "prodesk", "elitedesk",
  "thinkpad", "thinkcentre", "thinkstation", "thinksystem",
  "poweredge", "precision", "optiplex", "latitude", "xps",
  "ultrasharp", "smart-ups", "netshelter", "omada", "catalyst",
  "thinkvision",
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function text(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function norm(value) {
  return text(value).toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function validGtin(value) {
  const digits = text(value).replace(/\D/g, "");
  if (![8, 12, 13, 14].includes(digits.length)) return false;
  const nums = digits.split("").map(Number);
  const check = nums.pop();
  let sum = 0;
  for (let i = 0; i < nums.length; i += 1) {
    sum += nums[nums.length - 1 - i] * (i % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10 === check;
}

function gtinKey(value) {
  return text(value).replace(/\D/g, "").replace(/^0+/, "") || "0";
}

function candidateCode(model) {
  const value = text(model);
  const parenthetical = [...value.matchAll(/\(([^)]+)\)/g)]
    .map((match) => text(match[1]))
    .find(
      (part) =>
        /[A-Z0-9]/i.test(part) &&
        !/^\d+\s*-\s*pack$/i.test(part) &&
        !/^nce\s+annual$/i.test(part) &&
        !/^annual$/i.test(part),
    );
  if (parenthetical) return parenthetical;
  const stripped = value.replace(/\s*\([^)]*\)/g, "").trim();
  if (/^(microsoft 365|windows 11 pro upgrade|windows server 2022)/i.test(stripped)) return "";
  return stripped;
}

const BRAND_ALIASES = {
  HP: ["HP"],
  Dell: ["Dell"],
  Lenovo: ["Lenovo"],
  ASUS: ["ASUS"],
  Acer: ["Acer"],
  HPE: ["HPE", "Hewlett Packard Enterprise"],
  Cisco: ["Cisco"],
  "TP-Link": ["TP-Link"],
  Samsung: ["Samsung"],
  Kingston: ["Kingston"],
  Logitech: ["Logitech"],
  Intel: ["Intel"],
  AMD: ["AMD"],
  NVIDIA: ["NVIDIA"],
  APC: ["APC", "APC by Schneider Electric", "Schneider Electric"],
  Microsoft: ["Microsoft"],
};

function loadProducts() {
  const raw = JSON.parse(fs.readFileSync(productsPath, "utf8"));
  const rows = Array.isArray(raw?.[0]?.results)
    ? raw[0].results
    : Array.isArray(raw)
      ? raw
      : null;
  if (!Array.isArray(rows) || rows.length !== 82) {
    throw new Error(`Expected 82 products in ${productsPath}, got ${rows?.length ?? 0}`);
  }
  return rows;
}

function loadCache() {
  if (!fs.existsSync(cachePath)) return {};
  return JSON.parse(fs.readFileSync(cachePath, "utf8"));
}

async function lookupIcecat(product, code) {
  const brands = BRAND_ALIASES[product.brand] ?? [product.brand];
  let last = null;

  for (const brand of brands) {
    const url =
      "https://live.icecat.biz/api/?UserName=openicecat&Language=en" +
      `&Brand=${encodeURIComponent(brand)}&ProductCode=${encodeURIComponent(code)}`;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const response = await fetch(url, {
          headers: {
            "user-agent": "Mozilla/5.0 (compatible; RNR-catalog-research/1.0)",
          },
          signal: AbortSignal.timeout(25_000),
        });
        const body = await response.text();
        let parsed = null;
        try {
          parsed = JSON.parse(body);
        } catch {
          // Keep the HTTP status below; a non-JSON response is not a product record.
        }
        if (response.status === 429) {
          await sleep(5_000);
          continue;
        }
        last = {
          productId: product.id,
          brand,
          code,
          status: response.status,
          sourceUrl: url,
          data: parsed,
          note: parsed?.Message ?? parsed?.Error ?? "",
        };
        break;
      } catch (error) {
        last = {
          productId: product.id,
          brand,
          code,
          status: 0,
          sourceUrl: url,
          note: String(error?.message ?? error),
        };
        await sleep(1_500);
      }
    }

    if (last && [200, 403].includes(last.status)) break;
    await sleep(800);
  }

  if (!last) {
    return { productId: product.id, code, status: "error", note: "No provider response" };
  }
  if (last.status !== 200 || !last.data?.data?.GeneralInfo) {
    const restricted =
      last.status === 403 || /brand restrictions|access is limited|app_key is required/i.test(last.note);
    return {
      productId: product.id,
      code,
      brandUsed: last.brand,
      status: restricted ? "restricted" : last.status === 404 ? "not_found" : "error",
      sourceUrl: last.sourceUrl,
      note: last.note,
    };
  }

  const data = last.data.data;
  const general = data.GeneralInfo;
  const approved = Array.isArray(general.GTINs)
    ? general.GTINs.filter((entry) => entry && entry.IsApproved !== false)
    : [];
  const rawGtins = [
    ...approved.map((entry) => entry.GTIN),
    ...(Array.isArray(general.GTIN) ? general.GTIN : [general.GTIN]),
  ]
    .map((value) => text(value).replace(/\D/g, ""))
    .filter(validGtin);
  const gtins = [...new Set(rawGtins)];
  const gallery = Array.isArray(data.Gallery) ? data.Gallery : [];
  const productImages = gallery.filter((entry) => {
    const type = text(entry?.Type).toLowerCase();
    return !/logo|banner|icon|award|review|energy|feature/.test(type);
  });

  return {
    productId: product.id,
    code,
    brandUsed: last.brand,
    status: "found",
    sourceUrl: last.sourceUrl,
    icecatId: general.IcecatId,
    icecatBrand: general.Brand,
    returnedMpn: text(general.BrandPartCode),
    productName: text(general.ProductName),
    title: text(general.Title),
    gtins,
    images: productImages.length,
    mainImage: text(data.Image?.HighPic),
    sourceType: "Open Icecat",
  };
}

function providerTitle(record) {
  return `${record.title ?? ""} ${record.productName ?? ""}`.toLowerCase();
}

function classify(product, record) {
  const code = candidateCode(product.model);
  const base = {
    productId: product.id,
    sku: product.sku,
    brand: product.brand,
    model: product.model,
    name: product.name,
    category: product.category,
    candidateMpn: code,
    resolvedMpn: "",
    gtin: "",
    upc: "",
    ean: "",
    gtinVariants: [],
    sourceName: "Icecat Open Catalog",
    sourceType: "licensed_product_database",
    sourceUrl: record?.sourceUrl ?? "",
    sourceProductId: "",
    sourceTitle: "",
    matchStatus: "missing",
    confidence: "none",
    rightsStatus: "unknown",
    imageCount: 0,
    mainImageUrl: "",
    notes: "",
    retrievedAt: new Date().toISOString(),
  };

  if (!code) {
    return {
      ...base,
      matchStatus: "no_code",
      rightsStatus: "no_identifier",
      notes: "No manufacturer part code exists in the catalogue model. No identifier was inferred from the title.",
    };
  }

  if (!record || record.status === "error" || record.status === "network") {
    return {
      ...base,
      matchStatus: "error",
      rightsStatus: "provider_error",
      notes: record?.note || "Provider lookup failed.",
    };
  }

  if (record.status === "restricted") {
    return {
      ...base,
      matchStatus: "restricted",
      rightsStatus: "full_icecat_or_brand_access_required",
      notes: record.note || "The provider requires brand permission or Full Icecat access.",
    };
  }

  if (record.status === "not_found") {
    if (/brand restrictions|access is limited/i.test(record.note || "")) {
      return {
        ...base,
        matchStatus: "restricted",
        rightsStatus: "full_icecat_or_brand_access_required",
        notes: record.note,
      };
    }
    return {
      ...base,
      matchStatus: "not_found",
      rightsStatus: "no_open_icecat_asset",
      notes: record.note || "No Open Icecat record for this exact part code.",
    };
  }

  if (record.status === "no_code") {
    return {
      ...base,
      matchStatus: "no_code",
      rightsStatus: "no_identifier",
      notes: record.note || "No manufacturer part code.",
    };
  }

  if (record.status !== "found") {
    return {
      ...base,
      matchStatus: "error",
      rightsStatus: "provider_error",
      notes: record.note || `Unexpected provider status: ${record.status}`,
    };
  }

  const title = providerTitle(record);
  const catalogue = `${product.name} ${product.model}`.toLowerCase();
  const catalogueSeries = SERIES.filter((series) => catalogue.includes(series));
  const providerOtherSeries = SERIES.find(
    (series) => title.includes(series) && !catalogueSeries.includes(series),
  );

  const candidate = norm(code);
  const returned = norm(record.returnedMpn);
  const gtins = [...new Set((record.gtins ?? []).filter(validGtin))];
  const logical = [...new Map(gtins.map((value) => [gtinKey(value), value])).values()];
  const one = logical.length === 1 ? logical[0] : "";
  const upc = gtins.filter((value) => value.length === 12).join(" | ");
  const ean = gtins.filter((value) => value.length === 13).join(" | ");

  const common = {
    ...base,
    resolvedMpn: record.returnedMpn,
    gtin: one,
    upc,
    ean,
    gtinVariants: gtins,
    sourceProductId: String(record.icecatId ?? ""),
    sourceTitle: record.title ?? "",
    imageCount: Number(record.images ?? 0),
    mainImageUrl: record.mainImage ?? "",
    retrievedAt: new Date().toISOString(),
  };

  if (catalogueSeries.length > 0 && providerOtherSeries) {
    return {
      ...common,
      resolvedMpn: "",
      gtin: "",
      upc: "",
      ean: "",
      matchStatus: "conflict",
      confidence: "none",
      rightsStatus: "blocked_identity_conflict",
      notes:
        `Identity conflict: the catalogue says "${catalogueSeries.join(", ")}" but the Icecat record is a "${providerOtherSeries}" product (${record.productName || record.title}). ` +
        "The provider identifiers and images were NOT accepted.",
    };
  }

  if (!returned) {
    return {
      ...common,
      resolvedMpn: "",
      gtin: "",
      upc: "",
      ean: "",
      matchStatus: "conflict",
      confidence: "none",
      rightsStatus: "blocked_identity_conflict",
      notes: "The provider record has no BrandPartCode; no identifier was accepted.",
    };
  }

  if (candidate !== returned) {
    return {
      ...common,
      matchStatus: "review_model_match",
      confidence: "medium",
      rightsStatus: common.imageCount > 0 ? "open_icecat_review_required" : "open_icecat_no_image",
      notes:
        `Manufacturer model matched the provider record; Icecat returned official part code ${record.returnedMpn}. ` +
        "The model was not an exact part-code lookup, so this is held for manual review.",
    };
  }

  if (logical.length > 1) {
    return {
      ...common,
      matchStatus: "verified_multiple_gtins",
      confidence: "high",
      rightsStatus: common.imageCount > 0 ? "open_icecat_eligible_review" : "open_icecat_no_image",
      notes:
        `Exact brand + MPN. The provider lists ${logical.length} regional/logical GTIN variants; no single GTIN was selected automatically.`,
    };
  }

  if (logical.length === 0) {
    return {
      ...common,
      matchStatus: "verified_mpn_no_gtin",
      confidence: "high",
      rightsStatus: common.imageCount > 0 ? "open_icecat_eligible_review" : "open_icecat_no_image",
      notes: "Exact brand + MPN. The provider record contains no valid GTIN/UPC/EAN.",
    };
  }

  return {
    ...common,
    matchStatus: "verified",
    confidence: "high",
    rightsStatus: common.imageCount > 0 ? "open_icecat_eligible_review" : "open_icecat_no_image",
    notes: "Exact brand + MPN and a single provider-listed GTIN.",
  };
}

function csvCell(value) {
  const string = Array.isArray(value) ? value.join(" | ") : text(value);
  if (/[",\n\r]/.test(string)) return `"${string.replace(/"/g, '""')}"`;
  return string;
}

function toCsv(headers, rows) {
  return (
    [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n"
  );
}

function sqlString(value) {
  return `'${String(value ?? "").replace(/'/g, "''")}'`;
}

function escapePipe(value) {
  return text(value).replace(/\|/g, "\\|");
}

function gtinDisplay(row) {
  if (row.gtinVariants.length === 0) return "—";
  if (row.gtinVariants.length <= 3) return row.gtinVariants.join(", ");
  return `${row.gtinVariants.slice(0, 3).join(", ")} +${row.gtinVariants.length - 3}`;
}

function sourceLink(row) {
  if (!row.sourceUrl) return "—";
  return `[Icecat](${row.sourceUrl})`;
}

function buildMarkdown(rows, counts, byBrand) {
  const verified = rows.filter((row) =>
    ["verified", "verified_multiple_gtins", "verified_mpn_no_gtin"].includes(row.matchStatus),
  );
  const review = rows.filter((row) => row.matchStatus === "review_model_match");
  const conflict = rows.filter((row) => row.matchStatus === "conflict");
  const restricted = rows.filter((row) => row.matchStatus === "restricted");
  const missing = rows.filter((row) => ["not_found", "no_code", "error"].includes(row.matchStatus));

  const table = (items) => {
    if (items.length === 0) return "_None._\n";
    return [
      "| ID | SKU | Brand | Catalogue model | Provider-returned MPN | GTIN / variants | Image count | Status | Source |",
      "|---:|---|---|---|---|---|---:|---|---|",
      ...items.map(
        (row) =>
          `| ${row.productId} | ${escapePipe(row.sku)} | ${escapePipe(row.brand)} | ${escapePipe(row.model)} | ${escapePipe(row.resolvedMpn || "—")} | ${escapePipe(gtinDisplay(row))} | ${row.imageCount} | ${escapePipe(row.matchStatus)} | ${sourceLink(row)} |`,
      ),
    ].join("\n") + "\n";
  };

  return `# RNR Technology — 82-Product Identification Report

**Run:** ${new Date().toISOString()}  
**Catalogue:** 82 products  
**Primary provider:** Icecat Open Catalog, exact brand + manufacturer part code lookup  
**Publication state:** No product identifiers were written to the live product master. No image was published.

## Result

| Products scanned | Exact identifiers accepted | Model matches awaiting review | Identity conflicts | Provider-restricted | No exact record / no code | Open Icecat image records |
|---:|---:|---:|---:|---:|---:|---:|
| 82 | ${verified.length} | ${review.length} | ${conflict.length} | ${restricted.length} | ${missing.length} | ${rows.filter((row) => row.imageCount > 0).length} |

- **Exact identifiers accepted:** ${verified.length}. These have a provider-returned MPN matching the catalogue candidate and a consistent product identity.
- **GTIN coverage:** ${rows.filter((row) => row.gtinVariants.length > 0 && ["verified", "verified_multiple_gtins", "verified_mpn_no_gtin"].includes(row.matchStatus)).length} accepted rows have at least one provider-listed GTIN/UPC/EAN; ${rows.filter((row) => row.matchStatus === "verified_multiple_gtins").length} have multiple regional variants and no single code was chosen automatically.
- **Model matches awaiting review:** ${review.length}. The catalogue gives a marketing model, and Icecat returned a different official part code; these are not auto-accepted.
- **Identity conflicts:** ${conflict.length}. The part code exists but points to a different product family; its identifiers and images were rejected.
- **Provider restrictions:** ${restricted.length}. Cisco, Microsoft and some Logitech records require Full Icecat/brand permission.
- **Still missing identifiers:** ${missing.length}. These remain in the missing-images queue. No identifier was inferred from a product title.

## Exact identifiers accepted

${table(verified)}

## Model matches requiring manual review

${table(review)}

### Identity conflicts — rejected

${table(conflict)}

### Provider-restricted records

${table(restricted)}

### No exact provider record / no part code — still missing

${table(missing)}

## Brand coverage

| Brand | Products | Exact accepted | Review | Conflicts | Restricted | Missing |
|---|---:|---:|---:|---:|---:|---:|
${Object.entries(byBrand)
  .map(
    ([brand, value]) =>
      `| ${escapePipe(brand)} | ${value.total} | ${value.verified} | ${value.review} | ${value.conflict} | ${value.restricted} | ${value.missing} |`,
  )
  .join("\n")}

## Source and matching rules

1. The only lookup key sent to Icecat is the brand plus the part code already present in the catalogue model field, or the manufacturer model when no bracketed code exists.
2. A result is accepted only when Icecat returns a valid \`BrandPartCode\`, the normalized code agrees with the lookup, and the provider title does not contradict a named product family.
3. GTINs are accepted only after length and GS1 check-digit validation. Multiple provider GTIN variants are preserved, not collapsed into a guessed single code.
4. No title-only similarity match, no Google Images thumbnail, no retailer image and no Ingram host is used.
5. The original provider URL and Icecat product ID are recorded for every row. The complete 82-row source table is in \`product-identification-report.csv\`.

## Deliverables

- \`82-product-export.csv\` — brand, model, SKU, title, descriptions and specs for all 82 products.
- \`product-identification-report.csv\` — one row per product with candidate, resolved identifiers, source URL, status, image count and rights status.
- \`identifier-research.json\` — machine-readable research records.
- \`image-provider-coverage-report.md\` — provider investigation and image-rights coverage.
`;
}

function buildProviderReport(rows, counts, byBrand) {
  const exact = rows.filter((row) =>
    ["verified", "verified_multiple_gtins", "verified_mpn_no_gtin"].includes(row.matchStatus),
  );
  const review = rows.filter((row) => row.matchStatus === "review_model_match");
  const imageRecords = rows.filter((row) => row.imageCount > 0);
  const exactWithImages = exact.filter((row) => row.imageCount > 0);
  const reviewWithImages = review.filter((row) => row.imageCount > 0);
  const restricted = rows.filter((row) => row.matchStatus === "restricted");
  const conflict = rows.filter((row) => row.matchStatus === "conflict");
  const missing = rows.filter((row) => ["not_found", "no_code", "error"].includes(row.matchStatus));

  return `# Image Provider Coverage Report

**Date:** ${new Date().toISOString()}  
**Scope:** 82 RNR Technology catalogue products  
**Published images:** **0** — no image was published by this research run.

## Executive result

- **${exactWithImages.length} products** have an exact, source-backed identifier and at least one Open Icecat image asset. These are **eligible for a commercial-rights review**, not automatically cleared for publication.
- **${reviewWithImages.length} products** have an Open Icecat image record that matched by manufacturer model, but the part-code result differs from the catalogue string. They require manual approval before any use.
- **${conflict.length} products** have an Icecat part-code record that points to a different product identity. Their identifiers and images are rejected.
- **${restricted.length} products** hit provider/brand restrictions and need Full Icecat or direct brand permission.
- **${missing.length} products** have no Open Icecat record or no exact part code. They remain in the missing-images queue.

## Provider coverage

| Provider | Type | Access / cost | Exact coverage in this run | Image rights position | Decision |
|---|---|---|---:|---|---|
| **Icecat Open Catalog** | Licensed product-content database | Free Open Icecat; public \`openicecat\` research endpoint responded without a paid key | **${exact.length} exact identifiers accepted** | Brand-approved Open Icecat content; commercial use still subject to Icecat terms, brand restrictions and an internal rights attestation | **Primary provider** |
| **Icecat Full** | Licensed product-content database | Paid subscription; \`app_key\` / Full Icecat account; brand permissions | **${restricted.length} records are currently blocked** (Cisco, Microsoft, Logitech) | Broader brand coverage; still needs licence confirmation | **Escalation for restricted/missing brands** |
| **UPCitemdb** | Barcode/product database | Free trial, 100 requests/day; API key required for production volumes | Trial corroborated the Lenovo 21HD0088US EAN; not used as the primary source | Images are aggregated from listings; commercial image rights are not established | **Identifier corroboration only** |
| **GS1 US Data Hub** | Authoritative GTIN registry | Paid subscription; API add-on/trial requires a GS1 US account | 0 — no credentials | Brand-owner GTIN data, but image rights are not a general image licence | **Future GTIN verification** |
| **Barcode Lookup** | Barcode/product database | Paid API key | 0 — no key | Aggregated listing images; rights not established | **Not selected** |
| **Go-UPC** | Barcode database / bulk lookup | Commercial API / bulk service | 0 — no key | Aggregated data; rights not established | **Not selected** |
| **Manufacturer partner feeds** (HP, Dell, Lenovo, Cisco, ASUS) | Official manufacturer content | Partner/reseller credentials and brand approval | 0 — no partner credentials | Highest authority where granted; brand-specific terms | **Needed for restricted and missing brands** |
| **Ingram Micro** | Distributor | Access restricted | 0 | Explicitly excluded | **Prohibited / not accessed** |

## What “commercially authorised” means here

Open Icecat is a licensed, brand-approved content repository, but access alone is not a blanket right to publish every asset. For the ${exactWithImages.length} exact rows, the image is **provider-eligible**; publication still requires the existing rights attestation and a final brand/terms check. For the ${reviewWithImages.length} model-review rows, the product identity must be approved first. For the ${conflict.length} conflicts, the image cannot be used because it belongs to a different product identity.

## Coverage by brand

| Brand | Products | Exact accepted | Image-capable exact | Review | Blocked / conflict | Missing |
|---|---:|---:|---:|---:|---:|---:|
${Object.entries(byBrand)
  .map(
    ([brand, value]) =>
      `| ${escapePipe(brand)} | ${value.total} | ${value.verified} | ${value.verifiedImages} | ${value.review} | ${value.conflict + value.restricted} | ${value.missing} |`,
  )
  .join("\n")}

## Recommended next actions

1. **Rights review (${exactWithImages.length} rows):** attach the Icecat source URL/Icecat ID, confirm the brand's Open Icecat terms and approve the image set. Do not publish until that approval exists.
2. **Manual model review (${reviewWithImages.length} rows):** confirm the marketing model against the returned official part code; only then move the row to exact.
3. **Full Icecat or brand access (${restricted.length} rows):** resolve Cisco, Microsoft and Logitech restrictions through the relevant brand/partner account.
4. **Identifier enrichment (${missing.length} rows):** obtain exact manufacturer part numbers from the authorised distributor/manufacturer feed or GS1. The research process deliberately leaves these blank rather than deriving codes from titles.
5. **Re-run discovery** only after identifiers and rights are approved. The existing image pipeline still refuses unverified images.

## Safety outcome

- No image was downloaded into the storefront.
- No image URL was published.
- No identifier was invented.
- No Ingram host was accessed.
- No Google Images thumbnail or unlicensed retailer image was used.
- The ${conflict.length} conflicting part codes were explicitly rejected.
`;
}

async function main() {
  const products = loadProducts();
  const cache = loadCache();
  const rows = [];

  for (const product of products) {
    let record = cache[product.id];
    const code = candidateCode(product.model);
    if (refresh || !record || (record.status === "error" && code)) {
      record = await lookupIcecat(product, code);
      cache[product.id] = record;
      fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2));
      await sleep(700);
    }
    rows.push(classify(product, record));
  }

  const counts = rows.reduce((acc, row) => {
    acc[row.matchStatus] = (acc[row.matchStatus] ?? 0) + 1;
    return acc;
  }, {});

  const byBrand = {};
  for (const row of rows) {
    const entry = (byBrand[row.brand] ??= {
      total: 0,
      verified: 0,
      verifiedImages: 0,
      review: 0,
      conflict: 0,
      restricted: 0,
      missing: 0,
    });
    entry.total += 1;
    if (["verified", "verified_multiple_gtins", "verified_mpn_no_gtin"].includes(row.matchStatus)) {
      entry.verified += 1;
      if (row.imageCount > 0) entry.verifiedImages += 1;
    } else if (row.matchStatus === "review_model_match") {
      entry.review += 1;
    } else if (row.matchStatus === "conflict") {
      entry.conflict += 1;
    } else if (row.matchStatus === "restricted") {
      entry.restricted += 1;
    } else {
      entry.missing += 1;
    }
  }

  fs.writeFileSync(researchPath, JSON.stringify({ generatedAt: new Date().toISOString(), counts, rows }, null, 2));

  const exportCsv = toCsv(
    ["Product ID", "SKU", "Brand", "Model", "Title", "Category", "MPN", "GTIN", "UPC", "EAN", "Short specs", "Description"],
    products.map((product) => [
      product.id,
      product.sku,
      product.brand,
      product.model,
      product.name,
      product.category,
      product.mpn,
      product.gtin,
      product.upc,
      product.ean,
      product.short_specs,
      product.description,
    ]),
  );
  fs.writeFileSync(path.join(dataDir, "82-product-export.csv"), exportCsv);

  const identificationCsv = toCsv(
    [
      "Product ID", "SKU", "Brand", "Catalogue model", "Catalogue title",
      "Candidate MPN", "Provider-returned MPN", "Accepted?", "GTIN", "UPC", "EAN", "GTIN variants",
      "Match status", "Confidence", "Provider", "Source URL", "Provider product ID",
      "Provider title", "Image count", "Rights status", "Notes", "Retrieved at",
    ],
    rows.map((row) => [
      row.productId,
      row.sku,
      row.brand,
      row.model,
      row.name,
      row.candidateMpn,
      row.resolvedMpn,
      ["verified", "verified_multiple_gtins", "verified_mpn_no_gtin"].includes(row.matchStatus) ? "yes" : "no",
      row.gtin,
      row.upc,
      row.ean,
      row.gtinVariants.join(" | "),
      row.matchStatus,
      row.confidence,
      row.sourceName,
      row.sourceUrl,
      row.sourceProductId,
      row.sourceTitle,
      row.imageCount,
      row.rightsStatus,
      row.notes,
      row.retrievedAt,
    ]),
  );
  fs.writeFileSync(path.join(dataDir, "product-identification-report.csv"), identificationCsv);
  fs.writeFileSync(path.join(dataDir, "product-identification-report.md"), buildMarkdown(rows, counts, byBrand));
  fs.writeFileSync(path.join(dataDir, "image-provider-coverage-report.md"), buildProviderReport(rows, counts, byBrand));

  const sql = [
    "CREATE TABLE IF NOT EXISTS product_identifier_research (",
    "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "  product_id INTEGER NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,",
    "  candidate_mpn TEXT NOT NULL DEFAULT '',",
    "  resolved_mpn TEXT NOT NULL DEFAULT '',",
    "  gtin TEXT NOT NULL DEFAULT '',",
    "  upc TEXT NOT NULL DEFAULT '',",
    "  ean TEXT NOT NULL DEFAULT '',",
    "  gtin_variants TEXT NOT NULL DEFAULT '[]',",
    "  source_name TEXT NOT NULL DEFAULT '',",
    "  source_type TEXT NOT NULL DEFAULT '',",
    "  source_url TEXT NOT NULL DEFAULT '',",
    "  source_product_id TEXT NOT NULL DEFAULT '',",
    "  source_title TEXT NOT NULL DEFAULT '',",
    "  match_status TEXT NOT NULL DEFAULT 'missing',",
    "  confidence TEXT NOT NULL DEFAULT 'none',",
    "  rights_status TEXT NOT NULL DEFAULT 'unknown',",
    "  image_count INTEGER NOT NULL DEFAULT 0,",
    "  main_image_url TEXT NOT NULL DEFAULT '',",
    "  notes TEXT NOT NULL DEFAULT '',",
    "  evidence TEXT NOT NULL DEFAULT '{}',",
    "  retrieved_at TEXT NOT NULL DEFAULT '',",
    "  created_at TEXT NOT NULL DEFAULT (datetime('now')),",
    "  updated_at TEXT NOT NULL DEFAULT (datetime('now'))",
    ");",
    "CREATE INDEX IF NOT EXISTS idx_identifier_research_status ON product_identifier_research(match_status);",
    "CREATE INDEX IF NOT EXISTS idx_identifier_research_source ON product_identifier_research(source_name);",
    ...rows.map((row) => {
      const values = [
        row.productId,
        row.candidateMpn,
        row.resolvedMpn,
        row.gtin,
        row.upc,
        row.ean,
        JSON.stringify(row.gtinVariants),
        row.sourceName,
        row.sourceType,
        row.sourceUrl,
        row.sourceProductId,
        row.sourceTitle,
        row.matchStatus,
        row.confidence,
        row.rightsStatus,
        row.imageCount,
        row.mainImageUrl,
        row.notes,
        JSON.stringify({ candidate: row.candidateMpn, resolved: row.resolvedMpn, gtins: row.gtinVariants }),
        row.retrievedAt,
      ].map(sqlString);
      return (
        "INSERT INTO product_identifier_research (" +
        "product_id, candidate_mpn, resolved_mpn, gtin, upc, ean, gtin_variants, source_name, source_type, " +
        "source_url, source_product_id, source_title, match_status, confidence, rights_status, image_count, " +
        "main_image_url, notes, evidence, retrieved_at" +
        ") VALUES (" +
        values.join(", ") +
        ") ON CONFLICT(product_id) DO UPDATE SET " +
        "candidate_mpn=excluded.candidate_mpn, resolved_mpn=excluded.resolved_mpn, gtin=excluded.gtin, " +
        "upc=excluded.upc, ean=excluded.ean, gtin_variants=excluded.gtin_variants, " +
        "source_name=excluded.source_name, source_type=excluded.source_type, source_url=excluded.source_url, " +
        "source_product_id=excluded.source_product_id, source_title=excluded.source_title, " +
        "match_status=excluded.match_status, confidence=excluded.confidence, rights_status=excluded.rights_status, " +
        "image_count=excluded.image_count, main_image_url=excluded.main_image_url, notes=excluded.notes, " +
        "evidence=excluded.evidence, retrieved_at=excluded.retrieved_at, updated_at=datetime('now');"
      );
    }),
    "",
  ].join("\n");
  fs.writeFileSync(sqlPath, sql);

  console.log(JSON.stringify({ counts, byBrand, sqlPath, researchPath }, null, 2));

  if (apply) {
    execFileSync(
      "npx",
      ["wrangler", "d1", "execute", "DB", "--local", "--config", "freebuff.wrangler.jsonc", "--file", sqlPath],
      { stdio: "inherit" },
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
