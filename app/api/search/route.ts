import { NextResponse } from "next/server";

import { listProducts } from "@/lib/data/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }

  const result = await listProducts({ q, perPage: 7, sort: "featured" });

  return NextResponse.json({
    items: result.items.map((product) => ({
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      mpn: product.mpn,
      brandName: product.brandName,
      categoryName: product.categoryName,
      categoryArt: product.categoryArt,
      brandAccent: product.brandAccent,
    })),
  });
}
