import type { Metadata } from "next";
import Link from "next/link";

import { asDeviceKind, DeviceArt } from "@/components/catalog/DeviceArt";
import { deleteHouseProductAction, toggleHouseFeaturedAction } from "@/lib/actions/admin-catalog";
import { listHouseProducts } from "@/lib/data/admin";
import { formatMoney, stockMeta } from "@/lib/format";

export const metadata: Metadata = { title: "Company products" };
export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const products = await listHouseProducts({ q });

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Company products</h2>
          <p className="mt-1 text-[12.5px] text-mist-500">
            RNR Technology-owned stock, managed separately from seller listings. {products.length} shown.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action="/admin/products" className="flex gap-2">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search name, SKU, MPN"
              className="field h-9 w-56 text-[12.5px]"
              aria-label="Search company products"
            />
            <button type="submit" className="btn btn-outline btn-sm">
              Search
            </button>
          </form>
          <Link href="/admin/products/new" className="btn btn-primary btn-sm">
            Add product
          </Link>
        </div>
      </div>

      {params.saved ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Product saved.
        </div>
      ) : null}
      {params.deleted ? (
        <div className="rounded-xl border border-mist-200 bg-mist-50 px-4 py-3 text-[13px] font-medium text-mist-700" role="status">
          Product deleted.
        </div>
      ) : null}

      {products.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="text-sm font-semibold">No company products match</p>
          <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-mist-500">
            Adjust the search or create a new company-owned product.
          </p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {products.map((product) => {
            const availability = stockMeta(product.availability);
            return (
              <li key={product.id} className="card flex flex-wrap items-center gap-4 p-3 sm:p-4">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-mist-50">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <DeviceArt kind={asDeviceKind("component")} label={product.name} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/products/${product.id}`} className="text-[13.5px] font-semibold hover:text-electric-600">
                      {product.name}
                    </Link>
                    <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-white">
                      Company
                    </span>
                    {product.featured ? (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-amber-700">
                        Featured
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-mist-500">
                    {product.brandName} · {product.categoryName} · {product.shipsFrom}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-mist-400">
                    {product.sku} · {product.mpn || "no MPN"} · {product.stock} units
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${availability.chip}`}>
                    {availability.label}
                  </span>
                  <span className="text-[12px] text-mist-600">
                    {formatMoney(product.price, product.currency) ?? "No price"}
                  </span>
                  <form action={toggleHouseFeaturedAction}>
                    <input type="hidden" name="id" value={product.id} />
                    <button type="submit" className="text-[11px] font-semibold text-mist-500 hover:text-electric-600">
                      {product.featured ? "Unfeature" : "Feature"}
                    </button>
                  </form>
                  <Link href={`/admin/products/${product.id}`} className="btn btn-outline btn-sm">
                    Edit
                  </Link>
                  <details>
                    <summary className="cursor-pointer text-[11px] font-semibold text-rose-600">Delete</summary>
                    <form action={deleteHouseProductAction} className="mt-2">
                      <input type="hidden" name="id" value={product.id} />
                      <button type="submit" className="btn btn-sm bg-rose-600 text-white hover:bg-rose-700">
                        Confirm delete
                      </button>
                    </form>
                  </details>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
