import type { Metadata } from "next";
import Link from "next/link";

import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { setInquiryStatusAction } from "@/lib/actions/admin";
import { listInquiriesForAdmin } from "@/lib/data/marketplace";
import { cx, formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Marketplace inquiries" };
export const dynamic = "force-dynamic";

const TABS = [
  { key: "", label: "All" },
  { key: "new", label: "New" },
  { key: "reviewing", label: "Reviewing" },
  { key: "quoted", label: "Quoted" },
  { key: "closed", label: "Closed" },
];

export default async function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "";

  const all = await listInquiriesForAdmin();
  const inquiries = status ? all.filter((inquiry) => inquiry.status === status) : all;

  const counts: Record<string, number> = { "": all.length };
  for (const inquiry of all) counts[inquiry.status] = (counts[inquiry.status] ?? 0) + 1;

  const updated = typeof params.updated === "string" ? params.updated : "";
  const error = typeof params.error === "string" ? params.error : "";

  function href(nextStatus: string) {
    return nextStatus ? `/admin/inquiries?status=${nextStatus}` : "/admin/inquiries";
  }

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">Marketplace inquiries</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
          Every buyer request on a seller listing is recorded against the product and the seller, then
          routed to that seller&apos;s dashboard. Administrators see the full queue, including buyer
          contact details.
        </p>
      </div>

      {updated ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          Inquiry status updated.
        </div>
      ) : null}

      {error ? (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
          role="alert"
        >
          That inquiry could not be updated.
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((tab) => (
          <Link
            key={tab.key || "all"}
            href={href(tab.key)}
            className={cx(
              "rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition",
              status === tab.key
                ? "border-navy-900 bg-navy-900 text-white"
                : "border-mist-200 bg-white text-mist-600 hover:border-mist-300 hover:text-navy-900",
            )}
          >
            {tab.label} ({counts[tab.key] ?? 0})
          </Link>
        ))}
      </div>

      {inquiries.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="text-sm font-semibold">
            {all.length === 0 ? "No marketplace inquiries yet" : "Nothing in this status"}
          </p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-mist-500">
            A buyer requesting a quote on an approved seller listing creates an inquiry here and in the
            seller&apos;s dashboard.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {inquiries.map((inquiry) => (
            <li key={inquiry.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13.5px] font-semibold">{inquiry.productName}</p>
                    <StatusBadge status={inquiry.status} kind="inquiry" />
                  </div>
                  <p className="mt-1 text-[11.5px] text-mist-500">
                    {inquiry.quantity} units · seller {inquiry.vendorName}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-mist-400">
                    {inquiry.reference} · {formatDate(inquiry.createdAt)}
                  </p>
                </div>

                <form action={setInquiryStatusAction} className="flex items-end gap-2">
                  <input type="hidden" name="id" value={inquiry.id} />
                  <div>
                    <label htmlFor={`inquiry-status-${inquiry.id}`} className="sr-only">
                      Inquiry status
                    </label>
                    <select
                      id={`inquiry-status-${inquiry.id}`}
                      name="status"
                      defaultValue={inquiry.status}
                      className="field h-9 w-36 text-[12px]"
                    >
                      <option value="new">New</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="quoted">Quoted</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                  <button type="submit" className="btn btn-dark btn-sm">
                    Save
                  </button>
                </form>
              </div>

              <div className="mt-4 grid gap-4 border-t border-mist-100 pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
                    Buyer
                  </p>
                  <p className="mt-1 text-[12.5px] font-medium">
                    {inquiry.contactName} · {inquiry.company}
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-mist-500">
                    {inquiry.city}
                    {inquiry.country ? `, ${inquiry.country}` : ""}
                  </p>
                  <p className="mt-1 text-[11.5px] text-mist-500">
                    <a href={`mailto:${inquiry.buyerEmail}`} className="hover:underline">
                      {inquiry.buyerEmail}
                    </a>
                    {inquiry.buyerPhone ? ` · ${inquiry.buyerPhone}` : ""}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
                    Requirements
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-mist-600">
                    {inquiry.requirements || "None provided."}
                  </p>
                  {inquiry.vendorResponse ? (
                    <p className="mt-2 rounded-lg bg-mist-50 px-3 py-2 text-[11.5px] leading-relaxed text-mist-600">
                      <span className="font-semibold">Seller note: </span>
                      {inquiry.vendorResponse}
                    </p>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
