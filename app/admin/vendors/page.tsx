import type { Metadata } from "next";

import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { toggleVendorFeaturedAction } from "@/lib/actions/admin-catalog";
import { setVendorStatusAction } from "@/lib/actions/admin";
import { listVendors } from "@/lib/data/marketplace";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Sellers" };
export const dynamic = "force-dynamic";

export default async function AdminVendorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const vendors = await listVendors();
  const updated = typeof params.updated === "string" ? params.updated : "";
  const error = typeof params.error === "string" ? params.error : "";

  const pending = vendors.filter((vendor) => vendor.status === "pending").length;

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">Seller profiles</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
          Only approved sellers can submit listings, and their listings stay hidden while the profile is
          suspended. {pending} profile{pending === 1 ? "" : "s"} awaiting approval.
        </p>
      </div>

      {updated ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          Seller status updated.
        </div>
      ) : null}

      {error ? (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
          role="alert"
        >
          {error === "reason"
            ? "Add a short reason before suspending a seller."
            : "That seller status could not be updated."}
        </div>
      ) : null}

      {vendors.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="text-sm font-semibold">No seller profiles yet</p>
          <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-mist-500">
            Resellers apply from their portal. Applications appear here for approval.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {vendors.map((vendor) => (
            <li key={vendor.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13.5px] font-semibold">{vendor.name}</p>
                    <StatusBadge status={vendor.status} kind="vendor" />
                    {vendor.featured ? (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-amber-700">
                        Featured
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-[11.5px] text-mist-500">
                    {vendor.userName} ·{" "}
                    <a href={`mailto:${vendor.email}`} className="hover:underline">
                      {vendor.email}
                    </a>
                    {vendor.phone ? ` · ${vendor.phone}` : ""}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-mist-400">
                    VND-{String(vendor.id).padStart(4, "0")} · {vendor.country || "—"} ·{" "}
                    {vendor.listingCount} listing{vendor.listingCount === 1 ? "" : "s"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-mist-400">
                    Ships to {vendor.shipsTo} · {vendor.leadTime}
                    {vendor.verification ? ` · ${vendor.verification}` : ""}
                  </p>
                  <p className="mt-0.5 text-[11px] text-mist-400">
                    Applied {formatDate(vendor.createdAt)}
                    {vendor.approvedAt ? ` · approved ${formatDate(vendor.approvedAt)}` : ""}
                  </p>
                  {vendor.description ? (
                    <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-mist-600">
                      {vendor.description}
                    </p>
                  ) : null}
                  {vendor.statusReason ? (
                    <p className="mt-2 rounded-lg bg-mist-50 px-3 py-2 text-[11.5px] leading-relaxed text-mist-600">
                      <span className="font-semibold">Note: </span>
                      {vendor.statusReason}
                    </p>
                  ) : null}
                </div>

                <div className="w-full max-w-xs">
                  <form action={toggleVendorFeaturedAction} className="mb-2 flex justify-end">
                    <input type="hidden" name="id" value={vendor.id} />
                    <input type="hidden" name="next" value={vendor.featured ? "0" : "1"} />
                    <button type="submit" className="text-[11px] font-semibold text-mist-500 hover:text-electric-600">
                      {vendor.featured ? "Remove from homepage" : "Feature on homepage"}
                    </button>
                  </form>
                  {vendor.status !== "approved" ? (
                    <form action={setVendorStatusAction} className="flex justify-end">
                      <input type="hidden" name="id" value={vendor.id} />
                      <input type="hidden" name="status" value="approved" />
                      <button type="submit" className="btn btn-primary btn-sm">
                        {vendor.status === "pending" ? "Approve seller" : "Reinstate seller"}
                      </button>
                    </form>
                  ) : (
                    <details className="text-right">
                      <summary className="inline-flex cursor-pointer rounded-full border border-rose-200 px-3 py-1.5 text-[11.5px] font-semibold text-rose-600">
                        Suspend seller
                      </summary>
                      <form action={setVendorStatusAction} className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-left">
                        <input type="hidden" name="id" value={vendor.id} />
                        <input type="hidden" name="status" value="suspended" />
                        <label htmlFor={`suspend-${vendor.id}`} className="label mb-1 text-[10px]">
                          Reason
                        </label>
                        <textarea
                          id={`suspend-${vendor.id}`}
                          name="reason"
                          rows={2}
                          className="field text-[12px]"
                          placeholder="Shared with the seller in their dashboard."
                          required
                        />
                        <button
                          type="submit"
                          className="btn btn-sm mt-2 w-full bg-rose-600 text-white hover:bg-rose-700"
                        >
                          Confirm suspension
                        </button>
                      </form>
                    </details>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
