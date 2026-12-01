// Extracts JPEG streams embedded in a PDF (DCTDecode images). Used to pull the
// cartridge photographs out of manufacturer datasheets, so every catalogue
// image comes from the manufacturer's own published material.
//
//   node scripts/extract-pdf-jpegs.mjs <file.pdf> <outdir> [minBytes]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const [file, outDir = "artifacts/catalog-images/lto/pdf", minArg = "20000"] = process.argv.slice(2);
if (!file) {
  console.error("usage: node scripts/extract-pdf-jpegs.mjs <file.pdf> <outdir> [minBytes]");
  process.exit(1);
}

const buffer = readFileSync(file);
const minBytes = Number(minArg);
mkdirSync(outDir, { recursive: true });

const prefix = basename(file, ".pdf").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
let index = 0;
let offset = 0;
const written = [];

while (offset < buffer.length - 3) {
  if (buffer[offset] === 0xff && buffer[offset + 1] === 0xd8 && buffer[offset + 2] === 0xff) {
    // Walk forward to the matching EOI marker.
    let end = offset + 3;
    while (end < buffer.length - 1) {
      if (buffer[end] === 0xff && buffer[end + 1] === 0xd9) {
        const length = end + 2 - offset;
        if (length >= minBytes) {
          const target = join(outDir, `${prefix}-${String(index).padStart(2, "0")}.jpg`);
          writeFileSync(target, buffer.subarray(offset, end + 2));
          written.push({ file: target, bytes: length });
          index += 1;
        }
        offset = end + 2;
        break;
      }
      end += 1;
    }
    if (end >= buffer.length - 1) break;
  } else {
    offset += 1;
  }
}

console.log(JSON.stringify({ source: file, extracted: written.length, images: written }, null, 2));
