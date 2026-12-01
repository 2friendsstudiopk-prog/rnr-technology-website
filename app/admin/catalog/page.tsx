import type { Metadata } from "next";
import Link from "next/link";

import {
  deleteBrandAction,
  deleteCategoryAction,
  saveBrandAction,
  saveCategoryAction,
} from "@/lib/actions/admin-catalog";
import { listTaxonomy } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Categories and brands" };
export const dynamic = "force-dynamic";

const ART_OPTIONS = ["laptop", "desktop", "server", "network", "storage", "monitor", "accessory", "component"];

export default async function AdminCatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const taxonomy = await listTaxonomy();

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">Categories and brands</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
          Taxonomy drives catalogue navigation, filtering and the category counts on the storefront.
          New products and seller listings choose from these lists.
        </p>
      </div>

      {params.saved ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Taxonomy saved.
        </div>
      ) : null}
      {params.deleted ? (
        <div className="rounded-xl border border-mist-200 bg-mist-50 px-4 py-3 text-[13px] font-medium text-mist-700" role="status">
          {params.deleted === "brand" ? "Brand deleted." : "Category deleted."}
        </div>
      ) : null}
      {params.error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700" role="alert">
          {String(params.error)}
        </div>
      ) : null}

      <section className="card p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold">Categories</h3>
            <p className="text-[12px] text-mist-500">{taxonomy.categories.length} categories</p>
          </div>
          <Link href="/categories" className="text-[12px] font-semibold text-electric-600 hover:underline">
            View public page
          </Link>
        </div>

        <form action={saveCategoryAction} className="mt-4 grid gap-3 rounded-xl bg-mist-50 p-3 sm:grid-cols-[1fr_1.4fr_9rem_auto] sm:items-end">
          <div>
            <label htmlFor="new-category-name" className="label text-[10px]">
              New category
            </label>
            <input id="new-category-name" name="name" className="field h-9 text-[12.5px]" required placeholder="Data centre equipment" />
          </div>
          <div>
            <label htmlFor="new-category-description" className="label text-[10px]">
              Description
            </label>
            <input id="new-category-description" name="description" className="field h-9 text-[12.5px]" />
          </div>
          <div>
            <label htmlFor="new-category-art" className="label text-[10px]">
              Artwork
            </label>
            <select id="new-category-art" name="art" className="field h-9 text-[12.5px]">
              {ART_OPTIONS.map((art) => (
                <option key={art} value={art}>
                  {art}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-dark btn-sm">
            Add
          </button>
        </form>

        <ul className="mt-4 divide-y divide-mist-100">
          {taxonomy.categories.map((category) => (
            <li key={category.id} className="py-3">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
                  <div>
                    <p className="text-[13px] font-semibold">{category.name}</p>
                    <p className="text-[11px] text-mist-500">
                      /{category.slug} · {category.productCount} products · {category.art}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-mist-400">Edit</span>
                </summary>
                <div className="mt-3 grid gap-2 rounded-lg bg-mist-50 p-3">
                  <form action={saveCategoryAction} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_9rem_auto] sm:items-end">
                    <input type="hidden" name="id" value={category.id} />
                    <input name="name" defaultValue={category.name} className="field h-9 text-[12.5px]" required />
                    <input name="description" defaultValue={category.description} className="field h-9 text-[12.5px]" />
                    <select name="art" defaultValue={category.art} className="field h-9 text-[12.5px]">
                      {ART_OPTIONS.map((art) => (
                        <option key={art} value={art}>
                          {art}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-dark btn-sm">
                      Save
                    </button>
                  </form>
                  <form action={deleteCategoryAction} className="flex justify-end">
                    <input type="hidden" name="id" value={category.id} />
                    <button type="submit" className="text-[11px] font-semibold text-rose-600 hover:underline">
                      Delete category
                    </button>
                  </form>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold">Brands</h3>
            <p className="text-[12px] text-mist-500">{taxonomy.brands.length} brands</p>
          </div>
          <Link href="/brands" className="text-[12px] font-semibold text-electric-600 hover:underline">
            View public page
          </Link>
        </div>

        <form action={saveBrandAction} className="mt-4 grid gap-3 rounded-xl bg-mist-50 p-3 sm:grid-cols-[1fr_1.4fr_7rem_8rem_auto] sm:items-end">
          <div>
            <label htmlFor="new-brand-name" className="label text-[10px]">
              New brand
            </label>
            <input id="new-brand-name" name="name" className="field h-9 text-[12.5px]" required />
          </div>
          <div>
            <label htmlFor="new-brand-tagline" className="label text-[10px]">
              Tagline
            </label>
            <input id="new-brand-tagline" name="tagline" className="field h-9 text-[12.5px]" />
          </div>
          <div>
            <label htmlFor="new-brand-accent" className="label text-[10px]">
              Accent
            </label>
            <input id="new-brand-accent" name="accent" type="color" defaultValue="#2F6BFF" className="field h-9 p-1" />
          </div>
          <div>
            <label htmlFor="new-brand-country" className="label text-[10px]">
              Country
            </label>
            <input id="new-brand-country" name="country" className="field h-9 text-[12.5px]" />
          </div>
          <button type="submit" className="btn btn-dark btn-sm">
            Add
          </button>
        </form>

        <ul className="mt-4 divide-y divide-mist-100">
          {taxonomy.brands.map((brand) => (
            <li key={brand.id} className="py-3">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: brand.accent }} aria-hidden="true" />
                    <div>
                      <p className="text-[13px] font-semibold">{brand.name}</p>
                      <p className="text-[11px] text-mist-500">
                        {brand.productCount} products · {brand.country || "—"}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-mist-400">Edit</span>
                </summary>
                <div className="mt-3 grid gap-2 rounded-lg bg-mist-50 p-3">
                  <form action={saveBrandAction} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_7rem_8rem_auto] sm:items-end">
                    <input type="hidden" name="id" value={brand.id} />
                    <input name="name" defaultValue={brand.name} className="field h-9 text-[12.5px]" required />
                    <input name="tagline" defaultValue={brand.tagline} className="field h-9 text-[12.5px]" />
                    <input name="accent" type="color" defaultValue={brand.accent} className="field h-9 p-1" />
                    <input name="country" defaultValue={brand.country} className="field h-9 text-[12.5px]" />
                    <button type="submit" className="btn btn-dark btn-sm">
                      Save
                    </button>
                  </form>
                  <form action={deleteBrandAction} className="flex justify-end">
                    <input type="hidden" name="id" value={brand.id} />
                    <button type="submit" className="text-[11px] font-semibold text-rose-600 hover:underline">
                      Delete brand
                    </button>
                  </form>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
