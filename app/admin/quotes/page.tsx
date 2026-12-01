import type { Metadata } from "next";
import Link from "next/link";

import { updateQuoteStatusAction } from "@/lib/actions/admin-catalog";
import { listQuoteRequestsForAdmin } from "@/lib/data/quotes";
import { cx, formatDate, formatMoney, quoteStatusMeta } from "@/lib/format";
import { marketFromCode } from "@/lib/market";

export const metadata: Metadata = { title: "Quotation requests" };
export const dynamic = "force-dynamic";

const STATUSES = ["new", "reviewing", "quoted", "closed"];

export default async function AdminQuotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const status = typeof params.status === "string" ? params.status : "";
  const quotes = await listQuoteRequestsForAdmin({ q, status });

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Quotation requests</h2>
          <p className="mt-1 text-[12.5px] text-mist-500">
            Every buyer request with its items, routed supplier inquiries and private responses.
          </p>
        </div>
        <form action="/admin/quotes" className="flex flex-wrap gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Reference, company, email, product"
            className="field h-9 w-64 text-[12.5px]"
            aria-label="Search quotations"
          />
          <select name="status" defaultValue={status} className="field h-9 w-32 text-[12.5px]" aria-label="Filter status">
            <option value="">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {quoteStatusMeta(value).label}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-outline btn-sm">
            Filter
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Link
          href="/admin/quotes"
          className={cx(
            "rounded-full border px-3 py-1.5 text-[11.5px] font-semibold",
            !status ? "border-navy-900 bg-navy-900 text-white" : "border-mist-200 bg-white text-mist-600",
          )}
        >
          All
        </Link>
        {STATUSES.map((value) => (
          <Link
            key={value}
            href={`/admin/quotes?status=${value}`}
            className={cx(
              "rounded-full border px-3 py-1.5 text-[11.5px] font-semibold",
              status === value
                ? "border-navy-900 bg-navy-900 text-white"
                : "border-mist-200 bg-white text-mist-600 hover:border-mist-300",
            )}
          >
            {quoteStatusMeta(value).label}
          </Link>
        ))}
      </div>

      {quotes.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="text-sm font-semibold">No quotation requests match</p>
          <p className="mt-1 text-[12.5px] text-mist-500">Try clearing the filters.</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {quotes.map((quote) => {
            const meta = quoteStatusMeta(quote.status);
            const market = marketFromCode(quote.market);
            return (
              <li key={quote.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-[13px] font-semibold">{quote.reference}</p>
                      <span className={cx("rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold", meta.chip)}>
                        {meta.label}
                      </span>
                      <span className="rounded-full bg-mist-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-mist-500">
                        {quote.currency}
                      </span>
                    </div>
                    <p className="mt-1 text-[12.5px] text-mist-600">
                      {quote.company} · {quote.fullName} ·{" "}
                      <a href={`mailto:${quote.email}`} className="text-electric-600 hover:underline">
                        {quote.email}
                      </a>{" "}
                      · {quote.phone}
                    </p>
                    <p className="mt-0.5 text-[11px] text-mist-400">
                      {formatDate(quote.createdAt)} · {market?.country ?? quote.country} · {quote.itemCount}{" "}
                      {quote.itemCount === 1 ? "item" : "items"} · {quote.vendorCount} seller
                      {quote.vendorCount === 1 ? "" : "s"} · {quote.messages.length}{" "}
                      {quote.messages.length === 1 ? "message" : "messages"}
                    </p>
                  </div>
                  <form action={updateQuoteStatusAction} className="flex items-center gap-1.5">
                    <input type="hidden" name="reference" value={quote.reference} />
                    <select name="status" defaultValue={quote.status} className="field h-8 w-28 text-[11.5px]">
                      {STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {quoteStatusMeta(value).label}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-outline btn-sm">
                      Update
                    </button>
                  </form>
                </div>

                <details className="border-t border-mist-100">
                  <summary className="cursor-pointer px-5 py-2.5 text-[11.5px] font-semibold text-mist-600">
                    Items, delivery, supplier responses and messages
                  </summary>
                  <div className="grid gap-4 px-5 pb-5 lg:grid-cols-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Items</p>
                      <ul className="mt-2 grid gap-1.5 text-[12.5px]">
                        {quote.items.map((item) => (
                          <li key={item.id} className="flex justify-between gap-3">
                            <span>{item.productName}</span>
                            <span className="shrink-0 text-mist-500">
                              {item.quantity} {item.quantity === 1 ? "unit" : "units"}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Delivery</p>
                      <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-mist-600">
                        {quote.addressLine1}
                        {"\n"}
                        {[quote.city, quote.region, quote.postalCode].filter(Boolean).join(", ")}
                        {"\n"}
                        {market?.country ?? quote.country}
                      </p>
                      {quote.notes ? (
                        <p className="mt-2 text-[12px] leading-relaxed text-mist-500">
                          <span className="font-semibold text-navy-800">Notes:</span> {quote.notes}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
                        Supplier responses
                      </p>
                      {quote.quotes.length === 0 ? (
                        <p className="mt-2 text-[12px] text-mist-500">No supplier inquiries.</p>
                      ) : (
                        <ul className="mt-2 grid gap-2">
                          {quote.quotes.map((entry) => (
                            <li key={entry.id} className="rounded-lg border border-mist-200 bg-mist-50/60 p-2.5 text-[12px]">
                              <div className="flex justify-between gap-2">
                                <span className="font-semibold">{entry.vendorName}</span>
                                <span className="font-semibold">
                                  {entry.price !== null ? formatMoney(entry.price, entry.currency) : "Awaiting quote"}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-mist-500">
                                {entry.quoteQuantity ?? entry.quantity}{" "}
                                {(entry.quoteQuantity ?? entry.quantity) === 1 ? "unit" : "units"} ·{" "}
                                {entry.leadTime || "lead time TBC"} ·{" "}
                                {entry.warranty || "warranty as listed"}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}

                      {quote.messages.length ? (
                        <>
                          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
                            Messages
                          </p>
                          <ul className="mt-1.5 grid gap-1.5">
                            {quote.messages.map((message) => (
                              <li key={message.id} className="rounded-lg bg-mist-100 px-2.5 py-1.5 text-[11.5px]">
                                <span className="font-semibold">
                                  {message.authorName || message.vendorName} ({message.authorRole}):
                                </span>{" "}
                                {message.body}
                              </li>
                            ))}
                          </ul>
                        </>
                      ) : null}
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
