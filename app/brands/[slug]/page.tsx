import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/catalog/ProductCard";
import { getBrand, listProducts, parseNumber } from "@/lib/data/catalog";
import { isPricingEnabled } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const brand = await getBrand(slug);
  if (!brand) return { title: "Brand not found" };
  return {
    title: `${brand.name} hardware`,
    description: brand.description,
    alternates: { canonical: `/brands/${brand.slug}` },
  };
}

export default async function BrandPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const brand = await getBrand(slug);
  if (!brand) notFound();

  const q = (typeof query.q === "string" ? query.q : "").trim();
  const page = parseNumber(typeof query.page === "string" ? query.page : undefined) ?? 1;
  const pricingEnabled = await isPricingEnabled();
  const result = await listProducts({ brand: slug, q, page, perPage: 24, pricingEnabled });

  return (
    <div className="bg-white">
      <div className="border-b border-mist-200 bg-mist-50">
        <div className="container-x py-10 lg:py-14">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-400">
            <Link href="/" className="transition hover:text-navy-800">
              Home
            </Link>
            <span className="mx-2">/</span>
            <Link href="/brands" className="transition hover:text-navy-800">
              Brands
            </Link>
            <span className="mx-2">/</span>
            <span className="text-mist-600">{brand.name}</span>
          </nav>

          <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
            <span
              className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl font-display text-xl font-bold text-white shadow-card"
              style={{ backgroundColor: brand.accent }}
              aria-hidden="true"
            >
              {brand.name.slice(0, 2)}
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {brand.name}
              </h1>
              <p className="mt-2 text-sm font-medium text-electric-600">{brand.tagline}</p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist-600">
                {brand.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="chip">{brand.productCount} products in stock</span>
                <span className="chip">Founded {brand.founded}</span>
                <span className="chip">{brand.country}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-x py-10 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">
              {q ? `“${q}” in ${brand.name}` : `${brand.name} catalogue`}
            </h2>
            <p className="mt-1 text-sm text-mist-500">
              {result.total} {result.total === 1 ? "product" : "products"}
            </p>
          </div>
          <form action={`/brands/${brand.slug}`} role="search" className="flex w-full max-w-sm gap-2">
            <label htmlFor="brand-search" className="sr-only">
              Search {brand.name} products
            </label>
            <input
              id="brand-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder={`Search ${brand.name}`}
              className="field"
            />
            <button type="submit" className="btn btn-dark btn-md shrink-0">
              Search
            </button>
          </form>
        </div>

        {result.items.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
            <h3 className="text-lg font-semibold">No matching {brand.name} products</h3>
            <p className="max-w-sm text-sm text-mist-500">
              We can source most {brand.name} lines to order, including items not listed here. Send
              the part numbers and the team will confirm lead times.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Link href={`/brands/${brand.slug}`} className="btn btn-outline btn-sm">
                Clear search
              </Link>
              <Link href="/contact" className="btn btn-primary btn-sm">
                Ask the sales desk
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {result.items.map((product) => (
              <ProductCard key={product.id} product={product} pricingEnabled={pricingEnabled} />
            ))}
          </div>
        )}

        {result.totalPages > 1 ? (
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3">
            {result.page > 1 ? (
              <Link
                href={`/brands/${brand.slug}?page=${result.page - 1}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className="btn btn-outline btn-sm"
              >
                Previous
              </Link>
            ) : null}
            <span className="text-xs text-mist-500">
              Page {result.page} of {result.totalPages}
            </span>
            {result.page < result.totalPages ? (
              <Link
                href={`/brands/${brand.slug}?page=${result.page + 1}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className="btn btn-outline btn-sm"
              >
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
