import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { markInquiryStatusAction, submitVendorQuoteAction } from "@/lib/actions/vendor";
import { requireUser } from "@/lib/auth";
import { getVendorByUserId, listVendorInquiries } from "@/lib/data/marketplace";
import { cx, formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Customer inquiries" };
export const dynamic = "force-dynamic";

const TABS = [
  { key: "", label: "All" },
  { key: "new", label: "New" },
  { key: "reviewing", label: "Reviewing" },
  { key: "quoted", label: "Quoted" },
  { key: "closed", label: "Closed" },
];

export default async function VendorInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser("/portal/inquiries");
  if (user.role === "admin") redirect("/admin");

  const vendor = await getVendorByUserId(user.id);
  if (!vendor) redirect("/portal");

  const status = typeof params.status === "string" ? params.status : "";
  const all = await listVendorInquiries(vendor.id);
  const inquiries = status ? all.filter((inquiry) => inquiry.status === status) : all;

  const saved = typeof params.saved === "string" ? params.saved : "";
  const counts: Record<string, number> = { "": all.length };
  for (const inquiry of all) counts[inquiry.status] = (counts[inquiry.status] ?? 0) + 1;

  function href(nextStatus: string) {
    return nextStatus ? `/portal/inquiries?status=${nextStatus}` : "/portal/inquiries";
  }

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">My customer inquiries</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
          Buyer requests on your approved listings are routed here by product. Quote privately with
          price, currency, quantity, lead time and shipping; the buyer and the RNR Technology desk see the
          response. Buyer contact details stay on the platform.
        </p>
      </div>

      {saved ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          Inquiry updated and the buyer quotation recorded.
        </div>
      ) : null}
      {params.error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700" role="alert">
          {params.error === "quote"
            ? "Check the quotation fields: price, currency, quantity, lead time and shipping are required."
            : "That inquiry could not be updated."}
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
            {all.length === 0 ? "No inquiries yet" : "Nothing in this status"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-mist-500">
            {all.length === 0
              ? "When a buyer requests a quote on one of your approved listings, the request appears here with the product, quantity and requirements."
              : "Try another status filter."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {inquiries.map((inquiry) => (
            <li key={inquiry.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13.5px] font-semibold">{inquiry.productName}</p>
                    <StatusBadge status={inquiry.status} kind="inquiry" />
                  </div>
                  <p className="mt-1 text-[11.5px] text-mist-500">
                    {inquiry.company} · {inquiry.city}
                    {inquiry.country ? `, ${inquiry.country}` : ""} · {inquiry.quantity} units ·{" "}
                    {inquiry.requestCurrency}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-mist-400">
                    {inquiry.reference} · {formatDate(inquiry.createdAt)}
                  </p>
                </div>

                {inquiry.vendorProductId ? (
                  <Link
                    href={`/portal/products/${inquiry.vendorProductId}/edit`}
                    className="text-[11.5px] font-semibold text-electric-600 hover:underline"
                  >
                    View listing
                  </Link>
                ) : null}
              </div>

              {inquiry.quotePrice !== null ? (
                <div className="border-t border-mist-100 bg-emerald-50/40 px-5 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                    Your quotation
                  </p>
                  <p className="mt-1 text-[13px] font-semibold">
                    {formatMoney(inquiry.quotePrice, inquiry.quoteCurrency || inquiry.requestCurrency)} / unit
                    {" · "}
                    {inquiry.quoteQuantity ?? inquiry.quantity} units
                    {" · "}
                    {inquiry.quoteLeadTime || "lead time confirmed"}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-mist-500">
                    Shipping{" "}
                    {inquiry.quoteShipping && inquiry.quoteShipping > 0
                      ? formatMoney(inquiry.quoteShipping, inquiry.quoteCurrency || inquiry.requestCurrency)
                      : "included"}{" "}
                    · {inquiry.quoteWarranty || "warranty as listed"} · valid until{" "}
                    {inquiry.quoteValidUntil || "30 days"} · issued {formatDate(inquiry.quotedAt)}
                  </p>
                </div>
              ) : null}

              <details className="border-t border-mist-100">
                <summary className="cursor-pointer px-5 py-2.5 text-[11.5px] font-semibold text-mist-600">
                  Requirements and private quotation
                </summary>
                <div className="grid gap-4 px-5 pb-5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
                      Buyer requirements
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-mist-600">
                      {inquiry.requirements || "No additional requirements were provided."}
                    </p>
                  </div>

                  <form action={submitVendorQuoteAction} className="grid gap-3">
                    <input type="hidden" name="id" value={inquiry.id} />
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label htmlFor={`price-${inquiry.id}`} className="label mb-1 text-[10px]">
                          Unit price
                        </label>
                        <input
                          id={`price-${inquiry.id}`}
                          name="price"
                          type="number"
                          min={0.01}
                          step="0.01"
                          defaultValue={inquiry.quotePrice ?? ""}
                          className="field h-9 text-[12.5px]"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`currency-${inquiry.id}`} className="label mb-1 text-[10px]">
                          Currency
                        </label>
                        <select
                          id={`currency-${inquiry.id}`}
                          name="currency"
                          defaultValue={inquiry.quoteCurrency || inquiry.requestCurrency}
                          className="field h-9 text-[12.5px]"
                        >
                          <option value="USD">USD</option>
                          <option value="GBP">GBP</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`qty-${inquiry.id}`} className="label mb-1 text-[10px]">
                          Quantity available
                        </label>
                        <input
                          id={`qty-${inquiry.id}`}
                          name="quantity"
                          type="number"
                          min={1}
                          max={1000000}
                          defaultValue={inquiry.quoteQuantity ?? inquiry.quantity}
                          className="field h-9 text-[12.5px]"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`lead-${inquiry.id}`} className="label mb-1 text-[10px]">
                          Estimated delivery
                        </label>
                        <input
                          id={`lead-${inquiry.id}`}
                          name="leadTime"
                          defaultValue={inquiry.quoteLeadTime}
                          placeholder="5–7 business days"
                          className="field h-9 text-[12.5px]"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`shipping-${inquiry.id}`} className="label mb-1 text-[10px]">
                          Shipping cost
                        </label>
                        <input
                          id={`shipping-${inquiry.id}`}
                          name="shipping"
                          type="number"
                          min={0}
                          step="0.01"
                          defaultValue={inquiry.quoteShipping ?? 0}
                          className="field h-9 text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label htmlFor={`valid-${inquiry.id}`} className="label mb-1 text-[10px]">
                          Valid until
                        </label>
                        <input
                          id={`valid-${inquiry.id}`}
                          name="validUntil"
                          type="date"
                          defaultValue={inquiry.quoteValidUntil}
                          className="field h-9 text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label htmlFor={`warranty-${inquiry.id}`} className="label mb-1 text-[10px]">
                          Warranty
                        </label>
                        <input
                          id={`warranty-${inquiry.id}`}
                          name="warranty"
                          defaultValue={inquiry.quoteWarranty}
                          placeholder="12-month replacement"
                          className="field h-9 text-[12.5px]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor={`notes-${inquiry.id}`} className="label mb-1 text-[10px]">
                          Quote notes (visible to buyer)
                        </label>
                        <input
                          id={`notes-${inquiry.id}`}
                          name="notes"
                          defaultValue={inquiry.quoteNotes}
                          className="field h-9 text-[12.5px]"
                          placeholder="Condition, included accessories, exclusions…"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label htmlFor={`message-${inquiry.id}`} className="label mb-1 text-[10px]">
                          Message to buyer (optional)
                        </label>
                        <textarea
                          id={`message-${inquiry.id}`}
                          name="message"
                          rows={2}
                          className="field text-[12.5px]"
                          placeholder="Ask about configuration, delivery split or quantity breaks."
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] text-mist-400">
                        Issuing a quotation notifies the buyer that a private price is ready.
                      </p>
                      <button type="submit" className="btn btn-dark btn-sm">
                        {inquiry.quotePrice !== null ? "Update quotation" : "Submit quotation"}
                      </button>
                    </div>
                  </form>

                  <div className="flex flex-wrap gap-2 border-t border-mist-100 pt-3">
                    <form action={markInquiryStatusAction}>
                      <input type="hidden" name="id" value={inquiry.id} />
                      <input type="hidden" name="status" value="reviewing" />
                      <button type="submit" className="btn btn-outline btn-sm">
                        Mark reviewing
                      </button>
                    </form>
                    <form action={markInquiryStatusAction}>
                      <input type="hidden" name="id" value={inquiry.id} />
                      <input type="hidden" name="status" value="closed" />
                      <button type="submit" className="btn btn-outline btn-sm">
                        Close inquiry
                      </button>
                    </form>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
