import { collect, inspect, transform } from "@standardagents/sip";

import { getEnvString } from "@/lib/db";

/**
 * Everything that touches a supplier-hosted image lives here. URLs are only
 * fetched after an authorised source has approved the host, and every redirect
 * hop is re-checked. The original bytes are retained; two JPEG derivatives are
 * generated for the storefront.
 */

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MIN_IMAGE_EDGE = 300;
export const MAX_IMAGE_EDGE = 12_000;
export const MAX_IMAGE_PIXELS = 60_000_000;
export const MAX_ASPECT_RATIO = 4;
export const DETAIL_EDGE = 1400;
export const THUMB_EDGE = 480;

const ALLOWED_KINDS = new Set([
  "manufacturer_feed",
  "licensed_provider",
  "approved_database",
]);

const FORMAT_META: Record<string, { mime: string; extension: string }> = {
  jpeg: { mime: "image/jpeg", extension: "jpg" },
  png: { mime: "image/png", extension: "png" },
  webp: { mime: "image/webp", extension: "webp" },
  avif: { mime: "image/avif", extension: "avif" },
};

export interface ImageSourcePolicy {
  id: number;
  name: string;
  kind: string;
  licenseName: string;
  licenseUrl: string;
  attribution: string;
  allowedHosts: string;
  active: boolean;
  rightsAttested: boolean;
}

export interface PreparedImage {
  sourceUrl: string;
  mimeType: string;
  format: string;
  width: number;
  height: number;
  byteSize: number;
  checksum: string;
  original: ArrayBuffer;
  detail: ArrayBuffer;
  thumb: ArrayBuffer;
  detailWidth: number;
  detailHeight: number;
  thumbWidth: number;
  thumbHeight: number;
}

const HOST_NAME = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** Accepts a DNS hostname, not a URL, IP address, port or bare TLD. */
export function isValidImageHost(value: string): boolean {
  const host = value.trim().toLowerCase().replace(/^\*\./, "");
  return HOST_NAME.test(host);
}

export function parseAllowedHosts(value: string): string[] {
  return value
    .split(/[\s,]+/)
    .map((entry) => entry.trim().toLowerCase())
    .map((entry) => entry.replace(/^https?:\/\//, "").replace(/\/.*$/, ""))
    .filter(isValidImageHost);
}

export function sourcePolicyError(source: ImageSourcePolicy): string | null {
  if (!source.active) return "The image source is inactive.";
  if (!source.rightsAttested) return "The image source has no publication-rights attestation.";
  if (!ALLOWED_KINDS.has(source.kind)) return "The image source type is not authorised.";
  if (!source.licenseName.trim()) return "The image source has no licence recorded.";
  const hosts = parseAllowedHosts(source.allowedHosts);
  if (hosts.length === 0) return "The image source has no approved image hosts.";
  if (hosts.some(isProhibitedHost)) return "Ingram Micro image hosts are prohibited.";
  return null;
}

/** Ingram Micro imagery is explicitly prohibited unless separately licensed. */
export function isProhibitedHost(host: string): boolean {
  const value = host.toLowerCase();
  return value === "ingrammicro.com" || value.endsWith(".ingrammicro.com") || value.includes("ingrammicro");
}

function allowedHost(host: string, allowedHosts: string[]): boolean {
  const value = host.toLowerCase();
  if (isProhibitedHost(value)) return false;
  return allowedHosts.some((allowed) => {
    const candidate = allowed.replace(/^\*\./, "");
    return value === candidate || value.endsWith(`.${candidate}`);
  });
}

export function authorisedImageUrl(
  raw: string,
  source: ImageSourcePolicy,
): { ok: true; url: URL } | { ok: false; reason: string } {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, reason: "The image URL is malformed." };
  }
  if (url.protocol !== "https:") return { ok: false, reason: "Image URLs must use HTTPS." };
  if (url.username || url.password) return { ok: false, reason: "Image URLs must not contain credentials." };
  if (isProhibitedHost(url.hostname)) {
    return { ok: false, reason: "Ingram Micro image hosts are prohibited." };
  }
  if (/(?:^|[/_.-])(logo|banner|icon|sprite|placeholder)(?:[/_.-]|$)/i.test(url.pathname)) {
    return {
      ok: false,
      reason: "The image URL points to a logo, banner, icon or placeholder rather than a product photograph.",
    };
  }
  if (!allowedHost(url.hostname, parseAllowedHosts(source.allowedHosts))) {
    return { ok: false, reason: `Image host ${url.hostname} is not approved for this source.` };
  }
  return { ok: true, url };
}

async function readCapped(response: Response, maxBytes: number): Promise<ArrayBuffer> {
  const declared = Number(response.headers.get("content-length") ?? 0);
  if (declared > maxBytes) throw new Error("The image exceeds the 8 MB limit.");

  const body = response.body;
  if (!body) throw new Error("The image response had no body.");

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel("image too large");
      throw new Error("The image exceeds the 8 MB limit.");
    }
    chunks.push(value);
  }
  if (total === 0) throw new Error("The image response was empty.");

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes.buffer;
}

async function assetFetchUrl(url: URL): Promise<URL> {
  // Icecat assets require the content token as a query parameter. Add it only
  // for the provider's image hosts so the token never reaches D1 or the page.
  if (!["images.icecat.biz", "objects.icecat.biz"].includes(url.hostname)) return url;
  const token = await getEnvString("ICECAT_CONTENT_TOKEN");
  if (!token) return url;
  const signed = new URL(url);
  signed.searchParams.set("content_token", token);
  return signed;
}

async function fetchAuthorised(
  raw: string,
  source: ImageSourcePolicy,
): Promise<{ response: Response; finalUrl: string }> {
  let current = raw;
  for (let hop = 0; hop < 4; hop += 1) {
    const check = authorisedImageUrl(current, source);
    if (!check.ok) throw new Error(check.reason);

    const response = await fetch(await assetFetchUrl(check.url), {
      redirect: "manual",
      headers: {
        accept: "image/avif,image/webp,image/png,image/jpeg",
        "user-agent": "RNRTechnologyCatalogImageMatcher/1.0",
      },
      signal: AbortSignal.timeout(20_000),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) throw new Error("The image redirected without a destination.");
      current = new URL(location, check.url).toString();
      continue;
    }

    if (!response.ok) throw new Error(`The image request failed with HTTP ${response.status}.`);
    const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (contentType && !contentType.startsWith("image/")) {
      throw new Error("The URL did not return an image.");
    }
    return { response, finalUrl: check.url.toString() };
  }
  throw new Error("The image exceeded the maximum redirect limit.");
}

async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function variant(
  source: Awaited<ReturnType<typeof inspect>>["source"],
  edge: number,
  quality: number,
): Promise<ArrayBuffer> {
  return collect(transform(source, { width: edge, height: edge, quality })).then(
    (result) => result.data,
  );
}

export async function prepareImage(rawUrl: string, source: ImageSourcePolicy): Promise<PreparedImage> {
  const policyError = sourcePolicyError(source);
  if (policyError) throw new Error(policyError);

  const { response, finalUrl } = await fetchAuthorised(rawUrl, source);
  const original = await readCapped(response, MAX_IMAGE_BYTES);
  const inspection = await inspect(original);
  const info = inspection.info;

  if (!FORMAT_META[info.format]) {
    throw new Error("The file is not a supported JPEG, PNG, WebP or AVIF image.");
  }
  if (info.width < MIN_IMAGE_EDGE || info.height < MIN_IMAGE_EDGE) {
    throw new Error(`The image is too small (${info.width}×${info.height}; minimum ${MIN_IMAGE_EDGE}px).`);
  }
  if (info.width > MAX_IMAGE_EDGE || info.height > MAX_IMAGE_EDGE) {
    throw new Error(`The image dimensions are too large (${info.width}×${info.height}).`);
  }
  if (info.width * info.height > MAX_IMAGE_PIXELS) {
    throw new Error(`The image has too many pixels (${info.width}×${info.height}).`);
  }
  const ratio = Math.max(info.width / info.height, info.height / info.width);
  if (ratio > MAX_ASPECT_RATIO) {
    throw new Error("The image aspect ratio is too extreme for a product photograph.");
  }

  const [detail, thumb, checksum] = await Promise.all([
    variant(inspection.source, DETAIL_EDGE, 82),
    variant(inspection.source, THUMB_EDGE, 76),
    sha256Hex(original),
  ]);

  const detailInfo = await inspect(detail);
  const thumbInfo = await inspect(thumb);

  return {
    sourceUrl: finalUrl,
    mimeType: FORMAT_META[info.format].mime,
    format: info.format,
    width: info.width,
    height: info.height,
    byteSize: original.byteLength,
    checksum,
    original,
    detail,
    thumb,
    detailWidth: detailInfo.info.width,
    detailHeight: detailInfo.info.height,
    thumbWidth: thumbInfo.info.width,
    thumbHeight: thumbInfo.info.height,
  };
}

export function originalExtension(format: string): string {
  return FORMAT_META[format]?.extension ?? "bin";
}
