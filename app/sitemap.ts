import type { MetadataRoute } from "next";

import { listBrands, listCategories, listSitemapProducts } from "@/lib/data/catalog";

// The catalogue lives in D1, so the sitemap is generated per request rather than
// frozen at build time.
export const dynamic = "force-dynamic";

const siteOrigin = (process.env.APP_ORIGIN ?? "https://rnrtechnologies.net").replace(/\/$/, "");

type ChangeFrequency = "daily" | "weekly" | "monthly" | "yearly";

interface StaticRoute {
  path: string;
  changeFrequency: ChangeFrequency;
  priority: number;
}

// Public, indexable pages only: account, portal, admin and search-result URLs are
// deliberately left out.
const STATIC_ROUTES: StaticRoute[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/products", changeFrequency: "daily", priority: 0.9 },
  { path: "/categories", changeFrequency: "weekly", priority: 0.8 },
  { path: "/brands", changeFrequency: "weekly", priority: 0.7 },
  { path: "/quote", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.6 },
  { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  { path: "/become-a-reseller", changeFrequency: "monthly", priority: 0.5 },
  { path: "/shipping", changeFrequency: "monthly", priority: 0.4 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
];

function absolute(path: string): string {
  return `${siteOrigin}${path}`;
}

/** D1 stores `datetime('now')` as `YYYY-MM-DD HH:MM:SS` in UTC; normalise to a real instant. */
function toDate(value: string): Date | undefined {
  if (!value) return undefined;
  const iso = value.includes("T") ? value : value.replace(" ", "T");
  const withZone = /(Z|[+-]\d{2}:?\d{2})$/.test(iso) ? iso : `${iso}Z`;
  const parsed = new Date(withZone);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: absolute(route.path),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  try {
    const [categories, brands, products] = await Promise.all([
      listCategories(),
      listBrands(),
      listSitemapProducts(),
    ]);

    for (const category of categories) {
      entries.push({
        url: absolute(`/categories/${category.slug}`),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }

    for (const brand of brands) {
      entries.push({
        url: absolute(`/brands/${brand.slug}`),
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }

    for (const product of products) {
      entries.push({
        url: absolute(`/products/${product.slug}`),
        lastModified: toDate(product.lastModified),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch (error) {
    // A catalogue outage must not take the sitemap down with it; the static
    // pages are still worth advertising.
    console.error("sitemap: catalogue lookup failed", error);
  }

  return entries;
}
