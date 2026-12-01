/**
 * Icecat Open Catalog connector.
 *
 * Icecat is only queried after an administrator has registered the source and
 * attested that the manufacturer image rights cover this catalogue. The
 * connector never searches by product name, follows arbitrary links, or treats
 * a provider response as proof by itself: the existing exact-identifier matcher
 * still validates every returned asset.
 */

import { getEnvString } from "@/lib/db";

import { mpnKey } from "./matcher";

export const ICECAT_SOURCE_SLUG = "icecat-open-catalog";
export const ICECAT_SOURCE_NAME = "Icecat Open Catalog";
export const ICECAT_ALLOWED_HOST = "images.icecat.biz";
export const ICECAT_LICENSE_NAME = "Open Icecat Fair Use Policy";
export const ICECAT_LICENSE_URL = "https://iceclog.com/open-icecat-fair-use-policy/";
export const ICECAT_ATTRIBUTION = "Specs Icecat — https://icecat.biz";
export const ICECAT_OPEN_CATALOG_USER = "openicecat";

const ICECAT_API = "https://live.icecat.biz/api";
const ICECAT_IMAGE_HOSTS = new Set(["images.icecat.biz"]);

export interface IcecatConfig {
  username: string;
  apiToken: string;
  contentToken: string;
  appKey: string;
  /** Open Icecat is public; Full Icecat needs the tokens and app key. */
  mode: "open" | "full";
}

export interface IcecatConfigStatus {
  configured: boolean;
  mode: "open" | "full";
  missing: string[];
  config: IcecatConfig | null;
}

export interface IcecatAsset {
  url: string;
  width: number;
  height: number;
  size: number;
}

export type IcecatLookup =
  | { status: "ok"; assets: IcecatAsset[]; reference: string }
  | { status: "not_found"; reason: string }
  | { status: "rejected"; reason: string }
  | { status: "error"; reason: string };

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function finite(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/** Secrets stay in env / Worker bindings and are never written to D1. */
export async function getIcecatConfigStatus(): Promise<IcecatConfigStatus> {
  const [username, apiToken, contentToken, appKey] = await Promise.all([
    getEnvString("ICECAT_USERNAME"),
    getEnvString("ICECAT_API_TOKEN"),
    getEnvString("ICECAT_CONTENT_TOKEN"),
    getEnvString("ICECAT_APP_KEY"),
  ]);

  const missing: string[] = [];
  if (!username) missing.push("ICECAT_USERNAME");
  if (!apiToken && !appKey) missing.push("ICECAT_API_TOKEN (or legacy ICECAT_APP_KEY)");
  if (!contentToken) missing.push("ICECAT_CONTENT_TOKEN");

  if (!username && !apiToken && !contentToken && !appKey) {
    return {
      configured: true,
      mode: "open",
      missing: [],
      config: {
        username: ICECAT_OPEN_CATALOG_USER,
        apiToken: "",
        contentToken: "",
        appKey: "",
        mode: "open",
      },
    };
  }

  return {
    configured: missing.length === 0,
    mode: "full",
    missing,
    config:
      missing.length === 0
        ? {
            username,
            apiToken,
            contentToken,
            appKey,
            mode: "full",
          }
        : null,
  };
}

function cleanAssetUrl(value: string, width: number, height: number, size: number): IcecatAsset | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !ICECAT_IMAGE_HOSTS.has(url.hostname)) return null;

  // Never retain an asset token in the candidate URL or the database.
  url.searchParams.delete("content_token");
  return {
    url: url.toString(),
    width,
    height,
    size,
  };
}

function imageAsset(value: unknown): IcecatAsset | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const url = text(row.Pic) || text(row.HighPic) || text(row.Pic500x500);
  if (!url) return null;
  return cleanAssetUrl(
    url,
    finite(row.PicWidth) || finite(row.HighPicWidth) || finite(row.Pic500x500Width),
    finite(row.PicHeight) || finite(row.HighPicHeight) || finite(row.Pic500x500Height),
    finite(row.Size) || finite(row.HighPicSize) || finite(row.Pic500x500Size),
  );
}

function mainAsset(image: unknown): IcecatAsset | null {
  if (!image || typeof image !== "object") return null;
  const row = image as Record<string, unknown>;
  const high = cleanAssetUrl(
    text(row.HighPic),
    finite(row.HighPicWidth),
    finite(row.HighPicHeight),
    finite(row.HighPicSize),
  );
  if (high && (high.size === 0 || high.size <= 8 * 1024 * 1024)) return high;

  return cleanAssetUrl(
    text(row.Pic500x500),
    finite(row.Pic500x500Width),
    finite(row.Pic500x500Height),
    finite(row.Pic500x500Size),
  );
}

function collectAssets(data: Record<string, unknown>): IcecatAsset[] {
  const assets: IcecatAsset[] = [];
  const seen = new Set<string>();

  const add = (asset: IcecatAsset | null): void => {
    if (!asset || seen.has(asset.url)) return;
    seen.add(asset.url);
    assets.push(asset);
  };

  add(mainAsset(data.Image));
  if (Array.isArray(data.Gallery)) {
    for (const item of data.Gallery) {
      if (!item || typeof item !== "object") continue;
      const type = text((item as Record<string, unknown>).Type).toLowerCase();
      if (/logo|banner|icon|award|review|energy|feature/.test(type)) continue;
      add(imageAsset(item));
    }
  }

  return assets.slice(0, 5);
}

/**
 * One Icecat datasheet request for one exact identifier. GTIN is preferred;
 * Brand + ProductCode (MPN) is the fallback when no valid GTIN is stored.
 */
export async function lookupIcecatProduct({
  gtin,
  brand,
  mpn,
  config,
}: {
  gtin: string;
  brand: string;
  mpn: string;
  config: IcecatConfig;
}): Promise<IcecatLookup> {
  if (!gtin && (!brand || !mpn)) {
    return {
      status: "rejected",
      reason: "An exact GTIN or manufacturer + MPN is required for an Icecat lookup.",
    };
  }

  const params = new URLSearchParams();
  if (config.mode === "open") {
    params.set("UserName", config.username);
    params.set("Language", "en");
  } else {
    params.set("lang", "en");
    params.set("shopname", config.username);
    params.set("content", "essentialinfo,gallery");
  }
  if (gtin) params.set("GTIN", gtin);
  else {
    params.set("Brand", brand);
    params.set("ProductCode", mpn);
  }
  if (!config.apiToken && config.appKey) params.set("app_key", config.appKey);

  const headers: Record<string, string> = {
    accept: "application/json",
    "user-agent": "RNRTechnologyCatalogImageMatcher/1.0",
  };
  if (config.apiToken) headers["api-token"] = config.apiToken;
  if (config.contentToken) headers["content-token"] = config.contentToken;

  let response: Response;
  try {
    response = await fetch(`${ICECAT_API}?${params.toString()}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return { status: "error", reason: "The Icecat request could not be completed." };
  }

  if (!response.ok) {
    return {
      status: response.status === 404 ? "not_found" : "error",
      reason: `Icecat returned HTTP ${response.status}.`,
    };
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    return { status: "error", reason: "Icecat returned a response that was not valid JSON." };
  }

  const message = text(payload.msg) || text(payload.message);
  const statusCode = finite(payload.statusCode);
  if (message && message.toUpperCase() !== "OK") {
    if ([4, 8].includes(statusCode)) {
      return { status: "not_found", reason: "Icecat has no datasheet for this exact identifier." };
    }
    return { status: "error", reason: `Icecat rejected the request: ${message.slice(0, 200)}` };
  }

  const data =
    payload.data && typeof payload.data === "object" ? (payload.data as Record<string, unknown>) : null;
  if (!data) return { status: "not_found", reason: "Icecat returned no product data." };

  const general =
    data.GeneralInfo && typeof data.GeneralInfo === "object"
      ? (data.GeneralInfo as Record<string, unknown>)
      : {};
  const returnedMpn = text(general.BrandPartCode);
  if (mpn && returnedMpn && mpnKey(returnedMpn) !== mpnKey(mpn)) {
    return {
      status: "rejected",
      reason: "Icecat returned a different manufacturer part number.",
    };
  }

  const assets = collectAssets(data);
  if (assets.length === 0) {
    return { status: "not_found", reason: "Icecat has a datasheet but no usable product image." };
  }

  return {
    status: "ok",
    assets,
    reference: `icecat:${text(general.IcecatId) || "datasheet"}`,
  };
}
