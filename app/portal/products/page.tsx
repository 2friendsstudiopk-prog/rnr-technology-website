import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { StockPill } from "@/components/catalog/ProductCard";
import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { deleteListingAction } from "@/lib/actions/vendor";
import { requireUser } from "@/lib/auth";
import {
  getVendorByUserId,
  listVendorListings,
  vendorListingCounts,
} from "@/lib/data/marketplace";
import { cx, formatDate, formatMoney, listingStatusMeta } from "@/lib/format";

export const metadata: Metadata = { title: "My products" };
export const dynamic = "force-dynamic";

const TABS = [
  { key: "", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "changes_requested", label: "Changes" },
  { key: "rejected", label: "Rejected" },
  { key: "suspended", label: "Suspended" },
];

export default async function PortalProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser("/portal/products");
  if (user.role === "admin") redirect("/admin");

  const vendor = await getVendorByUserId(user.id);
  if (!vendor) redirect("/portal");

  const status = typeof params.status === "string" ? params.status : "";
  const q = typeof params.q === "string" ? params.q : "";

  const [listings, counts] = await Promise.all([
    listVendorListings(vendor.id, { status, q }),
    vendorListingCounts(vendor.id),
  ]);

  const notice =
    params.created === "1"
      ? "Listing submitted. It is now pending marketplace review."
      : params.updated === "1"
        ? "Listing saved and returned to the review queue."
        : params.deleted === "1"
          ? "Listing deleted."
          : "";

  const error = typeof params.error === "string" ? params.error : "";

  function href(nextStatus: string) {
    const search = new URLSearchParams();
    if (nextStatus) search.set("status", nextStatus);
    if (q.trim()) search.set("q", q.trim());
    const qs = search.toString();
    return qs ? `/portal/products?${qs}` : "/portal/products";
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">My products</h2>
          <p className="mt-1 text-[12.5px] text-mist-500">
            {counts.all} listing{counts.all === 1 ? "" : "s"} · {counts.approved} live in the public
            catalogue
          </p>
        </div>
        {vendor.status === "approved" ? (
          <Link href="/portal/products/new" className="btn btn-primary btn-sm">
            Add new product
          </Link>
        ) : (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-700">
            Seller profile {vendor.status}
          </span>
        )}
      </div>

      {notice ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          {notice}
        </div>
      ) : null}

      {error ? (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
          role="alert"
        >
          That listing could not be found on your account.
        </div>
      ) : null}

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-mist-200 px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((tab) => (
              <Link
                key={tab.key || "all"}
                href={href(tab.key)}
                className={cx(
                  "rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition",
                  status === tab.key
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-mist-200 text-mist-600 hover:border-mist-300 hover:text-navy-900",
                )}
              >
                {tab.label}
                {tab.key === "" ? ` (${counts.all})` : ""}
              </Link>
            ))}
          </div>

          <form action="/portal/products" className="flex gap-2">
            {status ? <input type="hidden" name="status" value={status} /> : null}
            <input
              name="q"
              defaultValue={q}
              placeholder="Search name, SKU or brand"
              className="field h-9 w-56 text-[12.5px]"
              aria-label="Search your listings"
            />
            <button type="submit" className="btn btn-outline btn-sm">
              Search
            </button>
          </form>
        </div>

        {listings.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold">
              {counts.all === 0 ? "No listings yet" : "Nothing matches this view"}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-mist-500">
              {counts.all === 0
                ? "Submit a product and it enters the private sourcing review queue. Supplier identity and private pricing are never published on the storefront."
                : "Clear the status filter or try a different search term."}
            </p>
            {counts.all === 0 && vendor.status === "approved" ? (
              <Link href="/portal/products/new" className="btn btn-primary btn-sm mt-4">
                Add your first product
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-mist-200 bg-mist-50 text-[10px] uppercase tracking-[0.12em] text-mist-500">
                  <th scope="col" className="px-4 py-2.5 font-bold">Product</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Status</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Stock</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Asking price</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Updated</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {listings.map((listing) => {
                  const availability =
                    listing.quantity <= 0
                      ? "backorder"
                      : listing.quantity < listing.lowStockThreshold
                        ? "low_stock"
                        : "in_stock";
                  const meta = listingStatusMeta(listing.status);
                  return (
                    <tr key={listing.id} className="border-b border-mist-100 last:border-0 align-top">
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/portal/products/${listing.id}/edit`}
                          className="font-semibold hover:text-electric-600"
                        >
                          {listing.name}
                        </Link>
                        <p className="mt-0.5 font-mono text-[11px] text-mist-400">{listing.sku}</p>
                        <p className="mt-0.5 text-[11.5px] text-mist-500">
                          {listing.brandName} · {listing.categoryName}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={listing.status} />
                        {listing.status !== "approved" && listing.statusReason ? (
                          <p className="mt-1.5 max-w-[13rem] text-[11px] leading-relaxed text-mist-500">
                            {listing.statusReason}
                          </p>
                        ) : (
                          <p className="mt-1.5 max-w-[13rem] text-[11px] leading-relaxed text-mist-400">
                            {meta.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StockPill availability={availability} stock={listing.quantity} />
                        <p className="mt-1.5 text-[11px] text-mist-400">
                          {listing.quantity} units · low at {listing.lowStockThreshold}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold">
                          {formatMoney(listing.askingPrice, listing.currency) ?? "On request"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-mist-400">Private · not published</p>
                      </td>
                      <td className="px-4 py-3.5 text-[11.5px] text-mist-500">
                        {formatDate(listing.updatedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-end gap-1.5">
                          <Link
                            href={`/portal/products/${listing.id}/edit`}
                            className="text-[11.5px] font-semibold text-electric-600 hover:underline"
                          >
                            Edit
                          </Link>
                          <details className="text-right">
                            <summary className="cursor-pointer text-[11.5px] font-semibold text-rose-600">
                              Delete
                            </summary>
                            <div className="mt-2 w-52 rounded-lg border border-rose-200 bg-rose-50 p-3 text-left">
                              <p className="text-[11px] leading-relaxed text-rose-800">
                                Deleting removes the listing and its images. Past inquiries keep their
                                product name.
                              </p>
                              <form action={deleteListingAction} className="mt-2">
                                <input type="hidden" name="id" value={listing.id} />
                                <button
                                  type="submit"
                                  className="btn btn-sm w-full bg-rose-600 text-white hover:bg-rose-700"
                                >
                                  Confirm delete
                                </button>
                              </form>
                            </div>
                          </details>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
