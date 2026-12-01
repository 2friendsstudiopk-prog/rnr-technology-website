// Applies a reviewed image set (manufacturer photos + AI illustrations) to the
// product image database and object store.
//
//   node scripts/apply-catalog-image-set.mjs --target local   (default)
//   node scripts/apply-catalog-image-set.mjs --target remote
//
// Resumable: each uploaded object is recorded in a progress file, so a rerun
// continues where the previous run stopped. Records are only inserted when the
// product has no image yet, and objects use the same
// catalog/<productId>/images/<sha256>/ key convention as the /admin/images
// pipeline, so the catalogue view serves them unchanged.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";

const args = process.argv.slice(2);
const target = args.includes("--target") ? args[args.indexOf("--target") + 1] : "local";
const remote = target === "remote";
const MANIFEST = "artifacts/catalog-images/apply-manifest.json";
const PROGRESS = `artifacts/catalog-images/apply-progress-${target}.json`;
const BUCKET = "freebuff-next-files-local";
const CONFIG = "freebuff.wrangler.jsonc";
const WORK = "artifacts/catalog-images/downloads";

mkdirSync(WORK, { recursive: true });
const progress = existsSync(PROGRESS) ? JSON.parse(readFileSync(PROGRESS, "utf8")) : {};

function jpegSize(buffer) {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) return null;
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return null;
}

async function download(url, file) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      return;
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  }
}

function load(entry) {
  let file = entry.file;
  if (entry.url) {
    file = `${WORK}/${entry.productId}.jpg`;
    if (!existsSync(file)) throw new Error("needs download");
  }
  const buffer = readFileSync(file);
  const size = jpegSize(buffer);
  if (!size) throw new Error(`${entry.productId}: not a readable JPEG (${file})`);
  return { file, size, checksum: createHash("sha256").update(buffer).digest("hex") };
}

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
// Download remote sources up front so a failure there cannot stop the upload run.
for (const entry of manifest.entries) {
  if (!entry.url) continue;
  const file = `${WORK}/${entry.productId}.jpg`;
  if (existsSync(file)) continue;
  try {
    await download(entry.url, file);
    console.log(`downloaded ${entry.productId}`);
  } catch (error) {
    console.log(`download failed ${entry.productId}: ${error}`);
  }
}

const statements = [];
const quote = (v) => `'${String(v).replace(/'/g, "''")}'`;
let uploaded = 0;
let skipped = 0;

for (const entry of manifest.entries) {
  let prepared;
  try {
    prepared = load(entry);
  } catch (error) {
    console.log(`skip ${entry.productId}: ${error.message}`);
    continue;
  }
  const { file, size, checksum } = prepared;
  const root = `catalog/${entry.productId}/images/${checksum}`;
  // One object per image: the card thumbnail points at the same file rather than
  // a downscaled copy, which keeps this review pass inside the object-store limits.
  if (progress[entry.productId] !== checksum) {
    execFileSync(
      "npx",
      ["wrangler", "r2", "object", "put", `${BUCKET}/${root}/detail.jpg`, "--file", file, "--content-type", "image/jpeg", "--config", CONFIG, ...(remote ? [] : ["--local"])],
      { stdio: ["ignore", "ignore", "pipe"] },
    );
    progress[entry.productId] = checksum;
    writeFileSync(PROGRESS, JSON.stringify(progress, null, 1));
    uploaded += 1;
    console.log(`stored ${entry.productId}`);
  } else {
    skipped += 1;
  }
  statements.push(
    `INSERT INTO product_images (product_id, url, thumbnail_url, alt, sort_order, width, height, format, checksum, source_id, candidate_id, license_name, license_url, attribution, created_at)
SELECT ${entry.productId}, '/media/${root}/detail.jpg', '/media/${root}/detail.jpg', ${quote(entry.alt)}, 0, ${size.width}, ${size.height}, 'jpeg', ${quote(checksum)}, ${entry.sourceId ?? "NULL"}, NULL, ${quote(entry.license)}, ${quote(entry.licenseUrl ?? "")}, ${quote(entry.attribution)}, datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = ${entry.productId});`,
  );
}

const sqlFile = `artifacts/catalog-images/apply-${target}.sql`;
writeFileSync(sqlFile, statements.join("\n\n") + "\n");
execFileSync(
  "npx",
  ["wrangler", "d1", "execute", "freebuff-next-db-local", "--config", CONFIG, "--file", sqlFile, remote ? "--remote" : "--local"],
  { stdio: "inherit" },
);

console.log(`target=${target} entries=${manifest.entries.length} uploaded=${uploaded} skipped=${skipped} rows=${statements.length}`);
