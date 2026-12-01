import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { StockPill } from "@/components/catalog/ProductCard";
import { updateInventoryAction } from "@/lib/actions/vendor";
import { requireUser } from "@/lib/auth";
import { getVendorByUserId, listVendorListings } from "@/lib/data/marketplace";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Inventory" };
export const dynamic = "force-dynamic";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser("/portal/inventory");
  if (user.role === "admin") redirect("/admin");

  const vendor = await getVendorByUserId(user.id);
  if (!vendor) redirect("/portal");

  const listings = await listVendorListings(vendor.id);
  const savedId = typeof params.saved === "string" ? params.saved : "";
  const error = typeof params.error === "string" ? params.error : "";

  const totalUnits = listings.reduce((sum, listing) => sum + listing.quantity, 0);
  const lowCount = listings.filter(
    (listing) => listing.quantity > 0 && listing.quantity < listing.lowStockThreshold,
  ).length;
  const outCount = listings.filter((listing) => listing.quantity <= 0).length;

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">Inventory management</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
          Stock changes take effect immediately and do not require re-approval. Availability in the
          catalogue is derived from these numbers: zero units publishes as backorder, and anything
          below your threshold shows as low stock.
        </p>
      </div>

      {savedId ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          Inventory updated.
        </div>
      ) : null}

      {error ? (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
          role="alert"
        >
          {error === "missing"
            ? "That listing is not on your account."
            : error === "invalid"
              ? "Enter whole numbers for quantity and threshold."
              : error}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Units on hand</p>
          <p className="mt-2 font-display text-2xl font-bold">{totalUnits}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Low stock</p>
          <p className="mt-2 font-display text-2xl font-bold">{lowCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Out of stock</p>
          <p className="mt-2 font-display text-2xl font-bold">{outCount}</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-mist-200 px-4 py-3">
          <h3 className="text-sm font-semibold">Listings and stock</h3>
        </div>

        {listings.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold">No listings to stock yet</p>
            <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-mist-500">
              Add a product first, then keep its quantity current here.
            </p>
            <Link href="/portal/products/new" className="btn btn-primary btn-sm mt-4">
              Add product
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-mist-100">
            {listings.map((listing) => {
              const availability =
                listing.quantity <= 0
                  ? "backorder"
                  : listing.quantity < listing.lowStockThreshold
                    ? "low_stock"
                    : "in_stock";
              const suspended = listing.status === "suspended";

              return (
                <li key={listing.id} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/portal/products/${listing.id}/edit`}
                        className="text-[13px] font-semibold hover:text-electric-600"
                      >
                        {listing.name}
                      </Link>
                      <p className="mt-0.5 font-mono text-[11px] text-mist-400">
                        {listing.sku} · {listing.categoryName}
                      </p>
                      <p className="mt-1 text-[11px] text-mist-400">
                        Updated {formatDate(listing.updatedAt)}
                      </p>
                    </div>
                    <StockPill availability={availability} stock={listing.quantity} />
                  </div>

                  {suspended ? (
                    <p className="mt-3 rounded-lg bg-mist-50 px-3 py-2 text-[11.5px] text-mist-500">
                      Inventory is frozen while this listing is suspended.
                    </p>
                  ) : (
                    <form action={updateInventoryAction} className="mt-3 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="listingId" value={listing.id} />
                      <div>
                        <label htmlFor={`qty-${listing.id}`} className="label mb-1 text-[10px]">
                          Quantity
                        </label>
                        <input
                          id={`qty-${listing.id}`}
                          name="quantity"
                          type="number"
                          min={0}
                          step={1}
                          defaultValue={listing.quantity}
                          className="field h-9 w-24 text-[12.5px]"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`threshold-${listing.id}`} className="label mb-1 text-[10px]">
                          Low at
                        </label>
                        <input
                          id={`threshold-${listing.id}`}
                          name="lowStockThreshold"
                          type="number"
                          min={0}
                          step={1}
                          defaultValue={listing.lowStockThreshold}
                          className="field h-9 w-20 text-[12.5px]"
                          required
                        />
                      </div>
                      <button type="submit" className="btn btn-dark btn-sm">
                        Save
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
