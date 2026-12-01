import type { MetadataRoute } from "next";

const siteOrigin = (process.env.APP_ORIGIN ?? "https://rnrtechnologies.net").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/portal", "/account", "/login", "/register"],
      },
    ],
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
