import type { Metadata } from "next";
import Link from "next/link";

import { ActiveFilters, FilterPanel, type ActiveFilterValues } from "@/components/catalog/FilterPanel";
import { ProductCard } from "@/components/catalog/ProductCard";
import {
  listBrands,
  listCategories,
  listGenerations,
  listProducts,
  parseNumber,
} from "@/lib/data/catalog";
import { CONDITIONS, cx } from "@/lib/format";

export const metadata: Metadata = {
  title: "All products",
  description:
    "Browse the full RNR Technology catalogue: business laptops, desktops, servers, networking, storage, displays, accessories and components.",
  alternates: { canonical: "/products" },
};

export const dynamic = "force-dynamic";

const SORTS = [
  { key: "newest", label: "Newest" },
  { key: "az", label: "A–Z" },
  { key: "brand", label: "Brand" },
  { key: "featured", label: "Featured" },
];

const AVAILABILITY_VALUES = ["in_stock", "low_stock", "pre_order", "backorder"];

type Params = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const q = (first(params.q) ?? "").trim();
  const sortParam = first(params.sort) ?? "newest";
  const sort = SORTS.some((option) => option.key === sortParam) ? sortParam : "newest";
  const view = first(params.view) === "list" ? "list" : "grid";
  const page = parseNumber(first(params.page)) ?? 1;

  const availabilityParam = first(params.availability) ?? "";
  const availability = AVAILABILITY_VALUES.includes(availabilityParam) ? availabilityParam : "";
  const category = first(params.category) ?? "";
  const brand = first(params.brand) ?? "";
  const generation = first(params.generation) ?? "";
  const conditionParam = first(params.condition) ?? "";
  const condition = (CONDITIONS as readonly string[]).includes(conditionParam) ? conditionParam : "";

  const [categories, brands, generations] = await Promise.all([
    listCategories(),
    listBrands(),
    listGenerations(),
  ]);

  const result = await listProducts({
    q,
    sort,
    page,
    perPage: 24,
    category,
    brand,
    generation,
    availability,
    condition,
  });

  const active: ActiveFilterValues = {
    category,
    brand,
    generation,
    availability,
    condition,
  };

  const filterProps = {
    categories,
    brands,
    generations,
    q,
    sort,
    view,
    active,
    conditionOptions: [...CONDITIONS],
  };

  function href(overrides: Record<string, string | undefined>) {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (sort !== "newest") next.set("sort", sort);
    if (view !== "grid") next.set("view", view);
    if (category) next.set("category", category);
    if (brand) next.set("brand", brand);
    if (generation) next.set("generation", generation);
    if (availability) next.set("availability", availability);
    if (condition) next.set("condition", condition);

    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) next.delete(key);
      else next.set(key, value);
    }

    const qs = next.toString();
    return qs ? `/products?${qs}` : "/products";
  }

  return (
    <div className="bg-mist-50">
      <div className="border-b border-mist-200 bg-white">
        <div className="container-x py-10 lg:py-14">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-400">
            <Link href="/" className="transition hover:text-navy-800">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-mist-600">Products</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {q ? `Results for “${q}”` : "All products"}
              </h1>
              <p className="mt-2 text-sm text-mist-500">
                {result.total} {result.total === 1 ? "product" : "products"} across {categories.length}{" "}
                categories and two markets. Trade pricing is quoted per account.
              </p>
            </div>
            <form action="/products" role="search" className="flex w-full max-w-sm gap-2">
              <label htmlFor="catalog-search" className="sr-only">
                Search the catalogue
              </label>
              <input
                id="catalog-search"
                name="q"
                type="search"
                defaultValue={q}
                placeholder="Search SKU, model or brand"
                className="field"
              />
              <button type="submit" className="btn btn-dark btn-md shrink-0">
                Search
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="container-x py-8 lg:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[17rem_1fr] lg:items-start lg:gap-8">
          <FilterPanel {...filterProps} />

          <div>
            <div className="flex flex-col gap-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-mist-400">
                  Sort
                </span>
                {SORTS.map((item) => (
                  <Link
                    key={item.key}
                    href={href({ sort: item.key === "newest" ? undefined : item.key, page: undefined })}
                    className={cx(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                      sort === item.key
                        ? "border-navy-900 bg-navy-900 text-white"
                        : "border-mist-200 bg-white text-mist-600 hover:border-mist-300 hover:text-navy-900",
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="flex items-center gap-1 rounded-full border border-mist-200 bg-white p-1">
                {[
                  { key: "grid", label: "Grid" },
                  { key: "list", label: "List" },
                ].map((option) => (
                  <Link
                    key={option.key}
                    href={href({
                      view: option.key === "grid" ? undefined : option.key,
                      page: undefined,
                    })}
                    className={cx(
                      "rounded-full px-3 py-1.5 text-xs font-semibold transition",
                      view === option.key
                        ? "bg-navy-900 text-white"
                        : "text-mist-500 hover:text-navy-900",
                    )}
                  >
                    {option.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="pb-5">
              <ActiveFilters {...filterProps} />
            </div>

            {result.items.length === 0 ? (
              <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-mist-100 text-mist-500">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </span>
                <h2 className="text-lg font-semibold">No products match those filters</h2>
                <p className="max-w-sm text-sm text-mist-500">
                  Try removing a filter or a broader search term. If you are looking for a specific
                  configuration we can source it to order.
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  <Link href={href({ category: undefined, brand: undefined, generation: undefined, availability: undefined, condition: undefined })} className="btn btn-outline btn-sm">
                    Clear filters
                  </Link>
                  <Link href="/contact" className="btn btn-primary btn-sm">
                    Ask us to source it
                  </Link>
                </div>
              </div>
            ) : (
              <div
                className={cx(
                  "grid gap-4",
                  view === "grid"
                    ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    : "grid-cols-1",
                )}
              >
                {result.items.map((product) => (
                  <ProductCard key={product.id} product={product} view={view} />
                ))}
              </div>
            )}

            {result.totalPages > 1 ? (
              <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-between gap-3">
                {result.page > 1 ? (
                  <Link href={href({ page: String(result.page - 1) })} className="btn btn-outline btn-sm">
                    Previous
                  </Link>
                ) : (
                  <span className="btn btn-outline btn-sm pointer-events-none opacity-40">Previous</span>
                )}
                <div className="flex min-w-0 flex-wrap items-center justify-center gap-1.5">
                  {Array.from({ length: result.totalPages }, (_, index) => index + 1).map(
                    (pageNumber) => (
                      <Link
                        key={pageNumber}
                        href={href({ page: pageNumber === 1 ? undefined : String(pageNumber) })}
                        aria-current={pageNumber === result.page ? "page" : undefined}
                        className={cx(
                          "grid h-9 min-w-9 place-items-center rounded-full px-2 text-xs font-semibold transition",
                          pageNumber === result.page
                            ? "bg-navy-900 text-white"
                            : "border border-mist-200 bg-white text-mist-600 hover:border-mist-300",
                        )}
                      >
                        {pageNumber}
                      </Link>
                    ),
                  )}
                </div>
                {result.page < result.totalPages ? (
                  <Link href={href({ page: String(result.page + 1) })} className="btn btn-outline btn-sm">
                    Next
                  </Link>
                ) : (
                  <span className="btn btn-outline btn-sm pointer-events-none opacity-40">Next</span>
                )}
              </nav>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
