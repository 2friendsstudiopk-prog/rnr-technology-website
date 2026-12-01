import Link from "next/link";

import { addBuyerMessageAction } from "@/lib/actions/account";
import type { QuoteRequest } from "@/lib/data/quotes";
import { cx, formatDate, formatMoney, quoteStatusMeta } from "@/lib/format";
import { marketFromCode } from "@/lib/market";

export function QuoteCard({
  quote,
  allowMessages = false,
  defaultOpen = false,
}: {
  quote: QuoteRequest;
  allowMessages?: boolean;
  defaultOpen?: boolean;
}) {
  const status = quoteStatusMeta(quote.status);
  const market = marketFromCode(quote.market);
  const quotedCount = quote.quotes.filter((entry) => entry.price !== null).length;
  const ctaHref = "/contact";

  return (
    <details className="card overflow-hidden" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[13px] font-semibold">{quote.reference}</p>
            <span className={cx("rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold", status.chip)}>
              {status.label}
            </span>
            <span className="rounded-full bg-mist-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-mist-500">
              {market?.currency ?? quote.currency}
            </span>
          </div>
          <p className="mt-1 text-[12px] text-mist-500">
            {formatDate(quote.createdAt)} · {quote.items.length} line
            {quote.items.length === 1 ? "" : "s"} · {quotedCount} RNR Technology price update
            {quotedCount === 1 ? "" : "s"}
          </p>
        </div>
        <span className="text-[11px] font-semibold text-mist-400">
          {quotedCount ? "Pricing ready" : "Desk review"}
        </span>
      </summary>

      <div className="grid gap-5 border-t border-mist-100 px-5 py-5">
        <div className="grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Products</p>
            <ul className="mt-2 grid gap-1.5">
              {quote.items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                  <span className="min-w-0">
                    <span className="font-medium text-navy-900">{item.productName}</span>
                    {item.sku ? <span className="ml-2 font-mono text-[11px] text-mist-400">{item.sku}</span> : null}
                  </span>
                  <span className="text-[12px] text-mist-500">
                    {item.quantity} {item.quantity === 1 ? "unit" : "units"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Delivery</p>
            <p className="mt-2 whitespace-pre-line text-[12.5px] leading-relaxed text-mist-600">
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
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
            RNR Technology quotations
          </p>
          {quote.quotes.length === 0 ? (
            <p className="mt-2 rounded-lg bg-mist-50 px-3 py-2.5 text-[12.5px] text-mist-500">
              Our desk is confirming stock and will publish your private pricing here.
            </p>
          ) : (
            <ul className="mt-2 grid gap-3">
              {quote.quotes.map((entry) => (
                <li key={entry.id} className="rounded-xl border border-mist-200 bg-mist-50/50 p-3.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-semibold">RNR Technology</p>
                      <p className="text-[11.5px] text-mist-500">{entry.productName}</p>
                    </div>
                    {entry.price !== null ? (
                      <p className="font-display text-lg font-bold text-navy-900">
                        {formatMoney(entry.price, entry.currency)}
                        <span className="ml-1 text-[10px] font-medium uppercase tracking-[0.08em] text-mist-400">
                          / unit
                        </span>
                      </p>
                    ) : (
                      <p className="text-[11.5px] text-mist-500">Preparing response</p>
                    )}
                  </div>
                  {entry.price !== null ? (
                    <dl className="mt-2 grid gap-x-4 gap-y-1.5 text-[12px] sm:grid-cols-2">
                      <div className="flex justify-between gap-3">
                        <dt className="text-mist-500">Available</dt>
                        <dd className="font-medium">
                          {entry.quoteQuantity ?? entry.quantity}{" "}
                          {(entry.quoteQuantity ?? entry.quantity) === 1 ? "unit" : "units"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-mist-500">Lead time</dt>
                        <dd className="font-medium">{entry.leadTime || "Confirmed on order"}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-mist-500">Shipping</dt>
                        <dd className="font-medium">
                          {entry.shipping && entry.shipping > 0
                            ? formatMoney(entry.shipping, entry.currency)
                            : "Included"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-mist-500">Warranty</dt>
                        <dd className="font-medium">{entry.warranty || "As listed"}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-mist-500">Valid until</dt>
                        <dd className="font-medium">{entry.validUntil || "30 days"}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-mist-500">Issued</dt>
                        <dd className="font-medium">{formatDate(entry.quotedAt)}</dd>
                      </div>
                    </dl>
                  ) : null}
                  {entry.notes ? (
                    <p className="mt-2 border-t border-mist-200 pt-2 text-[12px] leading-relaxed text-mist-600">
                      {entry.notes}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        {quote.messages.length > 0 ? (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Messages</p>
            <ul className="mt-2 grid gap-2">
              {quote.messages.map((message) => (
                <li
                  key={message.id}
                  className={cx(
                    "rounded-lg px-3 py-2 text-[12.5px] leading-relaxed",
                    message.authorRole === "buyer"
                      ? "ml-6 bg-electric-500/10 text-navy-900"
                      : "mr-6 bg-mist-100 text-mist-700",
                  )}
                >
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-mist-400">
                    {message.authorRole === "buyer" ? "You" : "RNR Technology desk"} · {formatDate(message.createdAt)}
                  </p>
                  <p className="mt-0.5 whitespace-pre-line">{message.body}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-mist-100 pt-4">
          <p className="text-[11.5px] text-mist-500">
            {allowMessages
              ? "Reply to the RNR Technology desk below. Pricing stays private to your account."
              : "Sign in with this email to reply and track responses."}
          </p>
          <Link href={ctaHref} className="btn btn-outline btn-sm">
            {ctaHref === "/contact" ? "Contact the desk" : "Browse hardware"}
          </Link>
        </div>

        {allowMessages ? (
          <form action={addBuyerMessageAction} className="grid gap-2">
            <input type="hidden" name="reference" value={quote.reference} />
            <label htmlFor={`message-${quote.id}`} className="sr-only">
              Message about {quote.reference}
            </label>
            <textarea
              id={`message-${quote.id}`}
              name="body"
              rows={2}
              required
              maxLength={2000}
              className="field text-[12.5px]"
              placeholder="Ask about lead time, configuration or delivery…"
            />
            <div className="flex justify-end">
              <button type="submit" className="btn btn-dark btn-sm">
                Send message
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </details>
  );
}
