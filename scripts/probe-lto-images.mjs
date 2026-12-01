// Research helper: find manufacturer product pages for LTO media part numbers
// and report their declared product image (og:image / JSON-LD image).
//
//   node scripts/probe-lto-images.mjs search "HPE Q2079A"
//   node scripts/probe-lto-images.mjs page https://www.hpe.com/...
import { writeFileSync } from "node:fs";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

async function get(url, timeout = 25_000) {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml" },
    redirect: "follow",
    signal: AbortSignal.timeout(timeout),
  });
  return { status: res.status, url: res.url, html: await res.text() };
}

function decode(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function meta(html, patterns) {
  for (const pattern of patterns) {
    const match = pattern.exec(html);
    if (match) return decode(match[1]);
  }
  return "";
}

function images(html, base) {
  const found = [];
  const push = (value) => {
    if (!value || value.startsWith("data:")) return;
    try {
      const url = new URL(decode(value), base).toString();
      if (!found.includes(url)) found.push(url);
    } catch {}
  };
  push(
    meta(html, [
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    ]),
  );
  push(
    meta(html, [
      /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    ]),
  );
  for (const match of html.matchAll(/"image"\s*:\s*(?:"([^"]+)"|\[([^\]]+)\])/g)) {
    if (match[1]) push(match[1]);
    else
      for (const inner of match[2].matchAll(/"([^"]+)"/g)) push(inner[1]);
  }
  // Manufacturer DAM thumbnails often appear as bare relative asset paths.
  for (const match of html.matchAll(
    /(?:src|data-src|href)=["']([^"']+\.(?:jpg|jpeg|png|webp))["']/gi,
  )) {
    push(match[1]);
  }
  return found;
}

async function search(query) {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const { html } = await get(url);
  const results = [];
  for (const match of html.matchAll(
    /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
  )) {
    let href = decode(match[1]);
    const uddg = /[?&]uddg=([^&]+)/.exec(href);
    if (uddg) href = decodeURIComponent(uddg[1]);
    const title = decode(match[2].replace(/<[^>]+>/g, "")).trim();
    if (/^https?:/.test(href)) results.push({ title, href });
  }
  return results.slice(0, 8);
}

const [mode, target] = process.argv.slice(2);
if (mode === "search") {
  const results = await search(target);
  console.log(JSON.stringify(results, null, 2));
} else if (mode === "page") {
  const { status, url, html } = await get(target);
  const title = meta(html, [/<title[^>]*>([\s\S]*?)<\/title>/i]).trim();
  const body = images(html, url).slice(0, 25);
  console.log(JSON.stringify({ status, url, title, images: body }, null, 2));
  writeFileSync("artifacts/catalog-images/lto/page-last.html", html);
}
