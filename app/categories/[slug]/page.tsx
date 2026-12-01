import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { asDeviceKind, DeviceArt } from "@/components/catalog/DeviceArt";
import { ProductCard } from "@/components/catalog/ProductCard";
import {
  getCategory,
  listProducts,
  listSubcategories,
  parseNumber,
  type SubcategorySummary,
} from "@/lib/data/catalog";
import { isPricingEnabled } from "@/lib/db/schema";
import { cx } from "@/lib/format";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: `${category.name} catalog`,
    description: category.description,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const category = await getCategory(slug);
  if (!category) notFound();

  const page = parseNumber(first(query.page)) ?? 1;
  const type = first(query.type);
  const [pricingEnabled, subcategories] = await Promise.all([
    isPricingEnabled(),
    listSubcategories(slug),
  ]);
  const activeType = subcategories.some((item) => item.name === type) ? type : "";
  const result = await listProducts({
    category: slug,
    subcategory: activeType || undefined,
    page,
    perPage: 24,
    pricingEnabled,
  });

  function pageHref(nextPage: number) {
    const params = new URLSearchParams();
    if (activeType) params.set("type", activeType);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/categories/${slug}?${qs}` : `/categories/${slug}`;
  }

  return (
    <div className="bg-white">
      <div className="border-b border-mist-200 bg-[#eef3f9]">
        <div className="container-x py-6 lg:py-8">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-500">
            <Link href="/" className="transition hover:text-navy-900">Home</Link>
            <span className="mx-2">/</span>
            <Link href="/categories" className="transition hover:text-navy-900">Categories</Link>
            <span className="mx-2">/</span>
            <span className="text-mist-700">{category.name}</span>
          </nav>

          <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_280px] lg:items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-electric-700">Department</p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-[2.4rem]">
                {category.name}
              </h1>
              <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-mist-600">
                {category.description}
              </p>
              <p className="mt-3 text-[11.5px] font-semibold text-mist-500">
                {category.productCount} products · manufacturer part numbers shown · quotation only
              </p>
            </div>
            <div className="hidden h-[150px] overflow-hidden rounded-md border border-mist-200 bg-white lg:block">
              <DeviceArt kind={asDeviceKind(category.art)} label={category.name} />
            </div>
          </div>
        </div>
      </div>

      <div className="border-b border-mist-200 bg-white">
        <div className="container-x flex flex-wrap items-center gap-2 py-3">
          <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
            Product type
          </span>
          <Link
            href={`/categories/${slug}`}
            className={cx(
              "rounded border px-2.5 py-1.5 text-[11px] font-semibold transition",
              !activeType
                ? "border-electric-700 bg-electric-700 text-white"
                : "border-mist-200 text-mist-600 hover:border-electric-300 hover:text-electric-700",
            )}
          >
            All ({category.productCount})
          </Link>
          {subcategories.map((subcategory: SubcategorySummary) => (
            <Link
              key={subcategory.name}
              href={`/categories/${slug}?type=${encodeURIComponent(subcategory.name)}`}
              className={cx(
                "rounded border px-2.5 py-1.5 text-[11px] font-semibold transition",
                activeType === subcategory.name
                  ? "border-electric-700 bg-electric-700 text-white"
                  : "border-mist-200 text-mist-600 hover:border-electric-300 hover:text-electric-700",
              )}
            >
              {subcategory.name} ({subcategory.productCount})
            </Link>
          ))}
          <Link href={`/products?category=${slug}`} className="ml-auto text-[11px] font-bold text-electric-700 hover:underline">
            Refine in full catalog →
          </Link>
        </div>
      </div>

      <div className="container-x py-7 lg:py-10">
        {result.items.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
            <h2 className="text-lg font-semibold">Nothing in this product type yet</h2>
            <p className="max-w-sm text-sm text-mist-500">
              We can still source this hardware — send the requirement and the sales desk will come
              back with options and lead times.
            </p>
            <Link href="/contact" className="btn btn-primary btn-sm mt-2">Request sourcing</Link>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[12px] text-mist-500">
                Showing <span className="font-semibold text-navy-900">{result.items.length}</span> of{" "}
                <span className="font-semibold text-navy-900">{result.total}</span>{" "}
                {activeType ? activeType.toLowerCase() : "products"}
              </p>
              <Link href="/products" className="text-[11px] font-bold text-electric-700 hover:underline">
                Search all products →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {result.items.map((product) => (
                <ProductCard key={product.id} product={product} pricingEnabled={pricingEnabled} />
              ))}
            </div>

            {result.totalPages > 1 ? (
              <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-mist-200 pt-5">
                {result.page > 1 ? (
                  <Link href={pageHref(result.page - 1)} className="btn btn-outline btn-sm">Previous</Link>
                ) : (
                  <span className="btn btn-outline btn-sm pointer-events-none opacity-40">Previous</span>
                )}
                <span className="text-[11px] text-mist-500">Page {result.page} of {result.totalPages}</span>
                {result.page < result.totalPages ? (
                  <Link href={pageHref(result.page + 1)} className="btn btn-outline btn-sm">Next</Link>
                ) : (
                  <span className="btn btn-outline btn-sm pointer-events-none opacity-40">Next</span>
                )}
              </nav>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
