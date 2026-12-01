import type { Metadata } from "next";
import Link from "next/link";

import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { setListingStatusAction } from "@/lib/actions/admin";
import { listListingsForAdmin } from "@/lib/data/marketplace";
import { cx, formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Listing review" };
export const dynamic = "force-dynamic";

const TABS = [
  { key: "", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "changes_requested", label: "Changes requested" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "suspended", label: "Suspended" },
];

export default async function AdminMarketplacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "";
  const q = typeof params.q === "string" ? params.q : "";

  const [all, rows] = await Promise.all([
    listListingsForAdmin(),
    listListingsForAdmin({ status, q }),
  ]);

  const counts: Record<string, number> = { "": all.length };
  for (const listing of all) counts[listing.status] = (counts[listing.status] ?? 0) + 1;

  const notice =
    params.deleted === "1"
      ? "Listing removed."
      : params.updated === "1"
        ? "Listing status updated."
        : "";
  const error = typeof params.error === "string" ? params.error : "";

  function href(nextStatus: string) {
    const search = new URLSearchParams();
    if (nextStatus) search.set("status", nextStatus);
    if (q.trim()) search.set("q", q.trim());
    const qs = search.toString();
    return qs ? `/admin/marketplace?${qs}` : "/admin/marketplace";
  }

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">Listing review</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
          Approved seller records stay in the private sourcing queue and never appear on the
          storefront. Review the private asking price before approving or suspending a record.
        </p>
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
          {error === "reason"
            ? "A reason is required when rejecting or requesting changes."
            : error === "missing"
              ? "That listing no longer exists."
              : "That status change could not be applied."}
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
                {tab.label} ({counts[tab.key] ?? 0})
              </Link>
            ))}
          </div>

          <form action="/admin/marketplace" className="flex gap-2">
            {status ? <input type="hidden" name="status" value={status} /> : null}
            <input
              name="q"
              defaultValue={q}
              placeholder="Search product, SKU or seller"
              className="field h-9 w-56 text-[12.5px]"
              aria-label="Search listings"
            />
            <button type="submit" className="btn btn-outline btn-sm">
              Search
            </button>
          </form>
        </div>

        {rows.length === 0 ? (
          <p className="px-6 py-14 text-center text-[12.5px] text-mist-500">
            No listings match this view.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-mist-200 bg-mist-50 text-[10px] uppercase tracking-[0.12em] text-mist-500">
                  <th scope="col" className="px-4 py-2.5 font-bold">Product</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Seller</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Status</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Asking price</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Submitted</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((listing) => (
                  <tr key={listing.id} className="border-b border-mist-100 align-top last:border-0">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/admin/marketplace/${listing.id}`}
                        className="font-semibold hover:text-electric-600"
                      >
                        {listing.name}
                      </Link>
                      <p className="mt-0.5 font-mono text-[11px] text-mist-400">{listing.sku}</p>
                      <p className="mt-0.5 text-[11.5px] text-mist-500">
                        {listing.brandName} · {listing.categoryName} · {listing.quantity} units
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium">{listing.vendorName}</p>
                      <p className="mt-0.5 text-[11px] text-mist-400">
                        Seller {listing.vendorStatus}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={listing.status} />
                      {listing.statusReason ? (
                        <p className="mt-1.5 max-w-[12rem] text-[11px] leading-relaxed text-mist-500">
                          {listing.statusReason}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold">
                        {formatMoney(listing.askingPrice, listing.currency) ?? "—"}
                      </p>
                      <p className="text-[10.5px] text-mist-400">Private</p>
                    </td>
                    <td className="px-4 py-3.5 text-[11.5px] text-mist-500">
                      {formatDate(listing.submittedAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-end gap-2">
                        <Link
                          href={`/admin/marketplace/${listing.id}`}
                          className="text-[11.5px] font-semibold text-electric-600 hover:underline"
                        >
                          Review
                        </Link>
                        {listing.status === "pending" || listing.status === "changes_requested" ? (
                          <form action={setListingStatusAction}>
                            <input type="hidden" name="id" value={listing.id} />
                            <input type="hidden" name="status" value="approved" />
                            <button type="submit" className="btn btn-dark btn-sm">
                              Approve
                            </button>
                          </form>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
