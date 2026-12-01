#!/usr/bin/env node
/**
 * Offline HP/HPE identity audit against Icecat Open Catalog.
 *
 * Reads the manufacturer codes declared on the existing HP/HPE catalogue rows,
 * resolves each one by exact ProductCode and records the authoritative identity
 * so mismatches can be corrected before photographs are attached.
 *
 * Writes only local evidence under artifacts/phase-5/hp-audit/.
 * It does not touch production, D1 or R2.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "artifacts", "phase-5", "hp-audit");

const rows = [
  { id: 1, brand: "HP", code: "86Q91EA", listed: "HP EliteBook 840 G10 Business Laptop" },
  { id: 2, brand: "HP", code: "85B15EA", listed: "HP ProBook 450 G10 Notebook" },
  { id: 11, brand: "HP", code: "6B2E4EA", listed: "HP EliteDesk 800 G9 Small Form Factor PC" },
  { id: 12, brand: "HP", code: "6A1C6EA", listed: "HP ProDesk 400 G9 Microtower PC" },
  { id: 22, brand: "HPE", code: "P51933-421", listed: "HPE ProLiant DL380 Gen11 Server" },
  { id: 23, brand: "HPE", code: "P53566-421", listed: "HPE ProLiant ML350 Gen11 Tower Server" },
  { id: 42, brand: "HP", code: "6N6E9AA", listed: "HP E24 G5 24\" FHD Business Monitor" },
  { id: 49, brand: "HP", code: "26D32AA", listed: "HP USB-C Dock G5 Docking Station" },
  { id: 66, brand: "HP", code: "A1LU2PT", listed: "HP EliteBook 660 G11 16-inch Business Laptop" },
  { id: 69, brand: "HP", code: "A1NM5PT", listed: "HP Elite Mini 800 G9 Desktop PC" },
];

const base = "https://live.icecat.biz/api/";

async function fetchJson(params, attempt = 1) {
  const url = `${base}?${new URLSearchParams({ UserName: "openicecat", Language: "en", ...params })}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    const text = await res.text();
    try {
      return { url, status: res.status, body: JSON.parse(text) };
    } catch {
      return { url, status: res.status, body: null, raw: text.slice(0, 400) };
    }
  } catch (error) {
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      return fetchJson(params, attempt + 1);
    }
    return { url, error: String(error) };
  }
}

function summarise(result) {
  const data = result?.body?.data ?? null;
  if (!data) {
    return { found: false, reason: result?.body?.Message ?? result?.body?.msg ?? result?.raw ?? result?.error };
  }
  const info = data.GeneralInfo ?? null;
  if (!info) {
    return { found: false, reason: "no GeneralInfo", contentErrors: data.ContentErrors };
  }
  return {
    found: true,
    icecatId: info.IcecatId ?? null,
    title: info.Title ?? null,
    generatedTitle: info.TitleInfo?.GeneratedIntTitle ?? null,
    brand: info.Brand ?? info.BrandName ?? null,
    mpn: info.ProductCode ?? info.MPN ?? null,
    gtin: info.GTIN ?? info.EAN ?? null,
    releaseDate: info.ReleaseDate ?? null,
    endOfLifeDate: info.EndOfLifeDate ?? null,
    category: info.Category?.Name?.Value ?? info.Category?.Value ?? null,
  };
}

await mkdir(outDir, { recursive: true });
const results = [];

for (const row of rows) {
  const lookup = await fetchJson({ Brand: row.brand, ProductCode: row.code, Content: "GeneralInfo" });
  const summary = summarise(lookup);
  let extended = null;
  if (summary.found && summary.icecatId) {
    const extra = await fetchJson({ icecat_id: String(summary.icecatId), Content: "GeneralInfo,Image" });
    const data = extra?.body?.data ?? null;
    extended = {
      productInfo: data?.GeneralInfo?.ProductInfo ?? null,
      image: data?.Image ?? null,
      contentErrors: data?.ContentErrors ?? null,
    };
  }
  results.push({ ...row, lookupUrl: lookup.url, ...summary, extended });
  console.log(
    `${row.id}\t${row.code}\t${summary.found ? "FOUND" : "MISSING"}\t${summary.generatedTitle ?? summary.reason ?? ""}`,
  );
}

await writeFile(join(outDir, "lookup.json"), JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));
console.log(`\nWrote ${join(outDir, "lookup.json")}`);
