#!/usr/bin/env node
/**
 * Offline preflight for the Phase 5 HP publication bundle.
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
    productId: 2,
    catalogueCorrectionRequired: true,
    sku: "NX-HP-450G10",
    name: "HP EliteBook 650 G10 Business Laptop",
    brand: "HP",
    mpn: "85B15EA",
    gtin: "0197497749465",
    icecatId: "110095049",
    sourceUrl: "https://images.icecat.biz/img/gallery/f544de7030ac578663d58abd13d7302864d6f08d.jpg",
  },
  {
    productId: 12,
    catalogueCorrectionRequired: true,
    sku: "NX-HP-400G9MT",
    name: "HP EliteBook 655 G9 Business Laptop",
    brand: "HP",
    mpn: "6A1C6EA",
    gtin: "0196548756759",
    icecatId: "97334735",
    sourceUrl: "https://images.icecat.biz/img/gallery/945e513198da9f19fa644fad05e2b9fb5dce1719.jpg",
  },
];

const outRoot = path.join("artifacts", "phase-5", "hp-bundle");
await fs.mkdir(outRoot, { recursive: true });

function sha256(buffer) {
  return crypto.createHash("sha256").update(Buffer.from(buffer)).digest("hex");
}

async function variant(source, edge, quality) {
  const result = await collect(transform(source, { width: edge, height: edge, quality }));
  return Buffer.from(result.data);
}

const manifest = { generatedAt: new Date().toISOString(), source: "Icecat Open Catalog", products: [] };

for (const product of products) {
  const dir = path.join(outRoot, String(product.productId));
  const localPath = path.join(dir, "original.jpg");
  const body = await fs.readFile(localPath);
  if (body.byteLength > MAX_BYTES) throw new Error(`Product ${product.productId}: image exceeds 8 MB.`);

  const inspection = await inspect(body);
  const info = inspection.info;
  if (!["jpeg", "png", "webp", "avif"].includes(info.format)) {
    throw new Error(`Product ${product.productId}: unsupported format ${info.format}.`);
  }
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
  await fs.writeFile(path.join(dir, "detail.jpg"), detail);
  await fs.writeFile(path.join(dir, "thumb.jpg"), thumb);

  manifest.products.push({
    ...product,
    sourceHost: new URL(product.sourceUrl).hostname,
    licence: {
      name: "Open Icecat Fair Use Policy",
      url: "https://iceclog.com/open-icecat-fair-use-policy/",
      attribution: "Specs Icecat — https://icecat.biz",
      sourceId: 3,
      rightsAttested: true,
    },
    original: {
      contentType: "image/jpeg",
      format: info.format,
      width: info.width,
      height: info.height,
      byteSize: body.byteLength,
      sha256: sha256(body),
      path: path.relative(process.cwd(), localPath),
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
    identity: {
      verified: true,
      basis: "Exact HP ProductCode resolved to this Icecat record; listing title matches the record.",
      catalogueCorrectionRequired: product.catalogueCorrectionRequired,
    },
    publication: {
      status: "prepared",
      reason: "Production publication requires an authenticated admin session; production was not modified.",
      requiredAction: product.catalogueCorrectionRequired
        ? "Correct the HP identity, then upload the exact-match feed to the Icecat source."
        : "Upload the exact-match feed to the Icecat source in /admin/images.",
    },
  });
}

await fs.writeFile(path.join(outRoot, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify(manifest, null, 2));
