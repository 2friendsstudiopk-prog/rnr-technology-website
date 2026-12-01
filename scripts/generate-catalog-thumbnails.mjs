// Generates a downscaled card thumbnail for every image in the applied catalog
// image set, stores it beside the original under the same
// catalog/<productId>/images/<sha256>/ key, and points thumbnail_url at it.
//
//   node scripts/generate-catalog-thumbnails.mjs --target local   (default)
//   node scripts/generate-catalog-thumbnails.mjs --target remote
//
// Resumable: each uploaded thumbnail is recorded in a progress file, so a rerun
// continues where the previous run stopped.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const args = process.argv.slice(2);
const target = args.includes("--target") ? args[args.indexOf("--target") + 1] : "local";
const remote = target === "remote";
const MANIFEST = "artifacts/catalog-images/apply-manifest.json";
const PROGRESS = `artifacts/catalog-images/thumb-progress-${target}.json`;
const THUMBS = "artifacts/catalog-images/thumbs";
const WORK = "artifacts/catalog-images/downloads";
const BUCKET = "freebuff-next-files-local";
const CONFIG = "freebuff.wrangler.jsonc";
const WIDTH = 480;
const QUALITY = 78;

mkdirSync(THUMBS, { recursive: true });
const progress = existsSync(PROGRESS) ? JSON.parse(readFileSync(PROGRESS, "utf8")) : {};
const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
const quote = (v) => `'${String(v).replace(/'/g, "''")}'`;

const statements = [];
let uploaded = 0;
let skipped = 0;
let totalBytes = 0;

for (const entry of manifest.entries) {
  const source = entry.file ?? `${WORK}/${entry.productId}.jpg`;
  if (!existsSync(source)) {
    console.log(`skip ${entry.productId}: source missing (${source})`);
    continue;
  }
  const original = readFileSync(source);
  // Same key derivation as scripts/apply-catalog-image-set.mjs, so the thumbnail
  // lands inside the existing image's folder.
  const checksum = createHash("sha256").update(original).digest("hex");
  const root = `catalog/${entry.productId}/images/${checksum}`;
  const thumbFile = `${THUMBS}/${entry.productId}.jpg`;
  const thumbKey = `${root}/thumb.jpg`;

  const buffer = await sharp(original)
    .rotate()
    .resize({ width: WIDTH, withoutEnlargement: true })
    .jpeg({ quality: QUALITY, mozjpeg: true, progressive: true })
    .toBuffer();
  writeFileSync(thumbFile, buffer);
  totalBytes += buffer.length;

  if (progress[entry.productId] !== checksum) {
    execFileSync(
      "npx",
      ["wrangler", "r2", "object", "put", `${BUCKET}/${thumbKey}`, "--file", thumbFile, "--content-type", "image/jpeg", "--config", CONFIG, ...(remote ? [] : ["--local"])],
      { stdio: ["ignore", "ignore", "pipe"] },
    );
    progress[entry.productId] = checksum;
    writeFileSync(PROGRESS, JSON.stringify(progress, null, 1));
    uploaded += 1;
  } else {
    skipped += 1;
  }
  console.log(`thumb ${entry.productId}: ${buffer.length} bytes (original ${original.length})`);

  statements.push(
    `UPDATE product_images SET thumbnail_url = '/media/${thumbKey}'\nWHERE product_id = ${entry.productId} AND url = '/media/${root}/detail.jpg';`,
  );
}

const sqlFile = `artifacts/catalog-images/thumbs-${target}.sql`;
writeFileSync(sqlFile, statements.join("\n\n") + "\n");
execFileSync(
  "npx",
  ["wrangler", "d1", "execute", "freebuff-next-db-local", "--config", CONFIG, "--file", sqlFile, remote ? "--remote" : "--local"],
  { stdio: "inherit" },
);

console.log(
  `target=${target} entries=${manifest.entries.length} uploaded=${uploaded} skipped=${skipped} rows=${statements.length} avgThumb=${Math.round(totalBytes / Math.max(statements.length, 1))}B`,
);
