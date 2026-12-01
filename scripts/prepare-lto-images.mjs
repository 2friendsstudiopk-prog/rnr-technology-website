// Normalises approved manufacturer photography into catalogue-ready assets:
// a 1200 px white-background JPEG for the product page and a 480 px thumbnail,
// with a SHA-256 checksum for the product_images record.
//
//   node scripts/prepare-lto-images.mjs
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const MANIFEST = "artifacts/catalog-images/lto/image-manifest.json";
const OUT = "artifacts/catalog-images/lto/final";
mkdirSync(OUT, { recursive: true });

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
const results = [];

for (const entry of manifest.images) {
  if (!existsSync(entry.source)) {
    results.push({ ...entry, status: "missing-source" });
    continue;
  }
  const key = entry.key;
  const detail = join(OUT, `${key}.jpg`);
  const thumb = join(OUT, `${key}-480.jpg`);

  const meta = await sharp(entry.source)
    .resize({ width: 1200, height: 1200, fit: "contain", background: "#ffffff", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(detail);

  await sharp(detail)
    .resize({ width: 480, height: 480, fit: "contain", background: "#ffffff" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(thumb);

  const bytes = readFileSync(detail);
  const checksum = createHash("sha256").update(bytes).digest("hex");

  results.push({
    key,
    mpn: entry.mpn,
    detail,
    thumb,
    width: meta.width,
    height: meta.height,
    thumbWidth: 480,
    bytes: bytes.length,
    checksum,
    status: "ok",
  });
}

writeFileSync(`${OUT}/prepared.json`, JSON.stringify(results, null, 2));
console.log(
  JSON.stringify(
    results.map((r) => ({ key: r.key, mpn: r.mpn, status: r.status, size: `${r.width}x${r.height}` })),
    null,
    1,
  ),
);
