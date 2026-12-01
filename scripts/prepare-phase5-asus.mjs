#!/usr/bin/env node
/**
 * Offline preflight for the Phase 5 ASUS publication bundle.
 *
 * Uses the same @standardagents/sip primitives and limits as
 * lib/images/processor.ts, but writes only to artifacts/. It never writes D1,
 * R2 or the production catalogue, and never bypasses the admin pipeline.
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { collect, inspect, transform } from "@standardagents/sip";

const MAX_BYTES = 8 * 1024 * 1024;
const MIN_EDGE = 300;
const MAX_EDGE = 12_000;
const MAX_PIXELS = 60_000_000;
const MAX_ASPECT = 4;
const DETAIL_EDGE = 1400;
const THUMB_EDGE = 480;

const products = [
  {
    productId: 54,
    sku: "NX-AS-B650E-F",
    name: "ASUS ROG Strix B650E-F Gaming WiFi Motherboard",
    brand: "ASUS",
    mpn: "90MB1BQ0-M0EAY0",
    gtin: "4711081944034",
    icecatId: "102190611",
    sourceUrl: "https://images.icecat.biz/img/gallery/a68df748c60ed3f3bd0975be97fa686e43624e58.jpg",
  },
  {
    productId: 55,
    sku: "NX-AS-RTX4060",
    name: "ASUS Dual GeForce RTX 4060 OC 8 GB",
    brand: "ASUS",
    mpn: "90YV0JC0-M0NA00",
    gtin: "4711387223734",
    icecatId: "112655354",
    sourceUrl: "https://images.icecat.biz/img/gallery/db1fad3d15f6b32331964901c7af1b6dfb7d0ba8.jpg",
  },
];

const outRoot = path.join("artifacts", "phase-5", "asus-bundle");
await fs.mkdir(outRoot, { recursive: true });

function sha256(buffer) {
  return crypto.createHash("sha256").update(Buffer.from(buffer)).digest("hex");
}

async function readEvidence(product) {
  const localPath = path.join(
    "artifacts",
    "product-identification",
    "phase-4-evidence",
    `${product.productId}.jpg`,
  );
  const body = await fs.readFile(localPath);
  if (body.byteLength > MAX_BYTES) throw new Error("Image exceeds 8 MB.");
  return { body, contentType: "image/jpeg", localPath };
}

async function variant(source, edge, quality) {
  const result = await collect(transform(source, { width: edge, height: edge, quality }));
  return Buffer.from(result.data);
}

const manifest = { generatedAt: new Date().toISOString(), source: "Icecat Open Catalog", products: [] };

for (const product of products) {
  const { body, contentType, localPath } = await readEvidence(product);
  const inspection = await inspect(body);
  const info = inspection.info;
  if (info.width < MIN_EDGE || info.height < MIN_EDGE) {
    throw new Error(`Product ${product.productId}: ${info.width}x${info.height} below ${MIN_EDGE}px.`);
  }
  if (info.width > MAX_EDGE || info.height > MAX_EDGE || info.width * info.height > MAX_PIXELS) {
    throw new Error(`Product ${product.productId}: dimensions exceed pipeline limits.`);
  }
  if (Math.max(info.width / info.height, info.height / info.width) > MAX_ASPECT) {
    throw new Error(`Product ${product.productId}: aspect ratio exceeds ${MAX_ASPECT}.`);
  }
  const [detail, thumb] = await Promise.all([
    variant(inspection.source, DETAIL_EDGE, 82),
    variant(inspection.source, THUMB_EDGE, 76),
  ]);
  const detailInfo = (await inspect(detail)).info;
  const thumbInfo = (await inspect(thumb)).info;
  const dir = path.join(outRoot, String(product.productId));
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `original.${info.format === "jpeg" ? "jpg" : info.format}`), body);
  await fs.writeFile(path.join(dir, "detail.jpg"), detail);
  await fs.writeFile(path.join(dir, "thumb.jpg"), thumb);

  manifest.products.push({
    ...product,
    sourceHost: new URL(product.sourceUrl).hostname,
    localEvidencePath: localPath,
    licence: {
      name: "Open Icecat Fair Use Policy",
      url: "https://iceclog.com/open-icecat-fair-use-policy/",
      attribution: "Specs Icecat — https://icecat.biz",
      sourceId: 3,
      rightsAttested: true,
    },
    original: {
      contentType,
      format: info.format,
      width: info.width,
      height: info.height,
      byteSize: body.byteLength,
      sha256: sha256(body),
      path: path.relative(process.cwd(), path.join(dir, `original.${info.format === "jpeg" ? "jpg" : info.format}`)),
    },
    detail: {
      width: detailInfo.width,
      height: detailInfo.height,
      byteSize: detail.byteLength,
      sha256: sha256(detail),
      path: path.relative(process.cwd(), path.join(dir, "detail.jpg")),
    },
    thumb: {
      width: thumbInfo.width,
      height: thumbInfo.height,
      byteSize: thumb.byteLength,
      sha256: sha256(thumb),
      path: path.relative(process.cwd(), path.join(dir, "thumb.jpg")),
    },
    publication: {
      status: "blocked",
      reason: "No authorised production admin session is available; production was not modified.",
      requiredAction: "Run the existing exact-match pipeline with an authenticated admin session.",
    },
  });
}

await fs.writeFile(path.join(outRoot, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify(manifest, null, 2));
