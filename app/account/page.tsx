import type { Metadata } from "next";
import Link from "next/link";

import { QuoteCard } from "@/components/account/QuoteCard";
import { requireBuyerAccount } from "@/lib/auth";
import { listQuoteRequestsForBuyer } from "@/lib/data/quotes";
import { userStatusLabel } from "@/lib/format";
import { marketFromCountry } from "@/lib/market";

export const metadata: Metadata = {
  title: "Buyer account",
  description: "Quotation history, desk updates and delivery details for your RNR Technology trade account.",
};

export const dynamic = "force-dynamic";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireBuyerAccount("/account");
  const quotes = await listQuoteRequestsForBuyer({ userId: user.id, email: user.email });

  const market = marketFromCountry(user.country);
  const open = quotes.filter((quote) => ["new", "reviewing", "quoted"].includes(quote.status)).length;
  const responded = quotes.filter((quote) => quote.quotes.some((entry) => entry.price !== null)).length;

  return (
    <div className="bg-mist-50">
      <div className="border-b border-mist-200 bg-white">
        <div className="container-x py-9 lg:py-11">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Buyer account</p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
                {user.company || user.fullName}
              </h1>
              <p className="mt-2 text-sm text-mist-500">
                {user.email} · {market?.country ?? user.country} · {market?.currency ?? "USD"} quotations
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/quote" className="btn btn-primary btn-md">
                New quotation
              </Link>
              <Link href="/products" className="btn btn-outline btn-md">
                Browse catalogue
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container-x grid gap-6 py-9 lg:grid-cols-[1fr_18rem] lg:items-start lg:py-11">
        <div className="grid gap-4">
          {params.message === "sent" ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
              Message sent. The RNR Technology desk can see it on this quotation.
            </div>
          ) : null}
          {params.error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700" role="alert">
              {params.error === "notfound"
                ? "That quotation is not on this account."
                : "Enter a message before sending."}
            </div>
          ) : null}

          <div id="quotes" className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold tracking-tight">Quote history</h2>
            <p className="text-[12px] text-mist-500">
              {open} open · {responded} with a RNR Technology response
            </p>
          </div>

          {quotes.length === 0 ? (
            <div className="card px-6 py-14 text-center">
              <p className="text-sm font-semibold">No quotation requests yet</p>
              <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-mist-500">
                Build a list from the catalogue and submit one request. Updates from our desk and
                private pricing will appear here.
              </p>
              <Link href="/products" className="btn btn-primary btn-sm mt-4">
                Browse hardware
              </Link>
            </div>
          ) : (
            <div className="grid gap-3">
              {quotes.map((quote, index) => (
                <QuoteCard key={quote.id} quote={quote} allowMessages defaultOpen={index === 0} />
              ))}
            </div>
          )}

          <div className="card p-5">
            <h2 className="text-sm font-semibold">Need a quote you submitted as a guest?</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-mist-500">
              Use the reference and email from the confirmation to view status and desk updates
              without signing in.
            </p>
            <Link href="/quote/status" className="btn btn-outline btn-sm mt-3">
              Look up a quotation
            </Link>
          </div>
        </div>

        <aside id="profile" className="grid gap-4">
          <div className="card p-5">
            <h2 className="text-sm font-semibold">Account details</h2>
            <dl className="mt-3 grid gap-2.5 text-[12.5px]">
              <div className="flex justify-between gap-3">
                <dt className="text-mist-500">Contact</dt>
                <dd className="text-right font-medium">{user.fullName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-mist-500">Company</dt>
                <dd className="text-right font-medium">{user.company}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-mist-500">Phone</dt>
                <dd className="text-right font-medium">{user.phone || "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-mist-500">Market</dt>
                <dd className="text-right font-medium">{market?.country ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-mist-500">Timezone</dt>
                <dd className="text-right font-medium">{market?.timezoneLabel ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-mist-500">Status</dt>
                <dd className="text-right font-medium">{userStatusLabel(user.status)}</dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-mist-100 pt-3 text-[11.5px] leading-relaxed text-mist-500">
              {user.addressLine1 ? (
                <>
                  {user.addressLine1}
                  <br />
                  {[user.city, user.region, user.postalCode].filter(Boolean).join(", ")}
                  <br />
                  {market?.country ?? user.country}
                </>
              ) : (
                "Delivery addresses are confirmed on each quotation."
              )}
            </p>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold">Preferred markets</h2>
            <ul className="mt-3 grid gap-2 text-[12.5px] text-mist-600">
              <li className="flex justify-between gap-3">
                <span>United States</span>
                <span className="font-medium">USD · ET/PT</span>
              </li>
              <li className="flex justify-between gap-3">
                <span>United Kingdom</span>
                <span className="font-medium">GBP · GMT/BST</span>
              </li>
            </ul>
            <p className="mt-3 text-[11.5px] leading-relaxed text-mist-400">
              Accounts and delivery addresses are limited to the USA and UK. Contact the desk to change
              your registered company or email.
            </p>
          </div>

          <div className="rounded-2xl bg-navy-900 p-5 text-white">
            <h2 className="text-sm font-semibold">Compare before you quote</h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/60">
              Shortlist up to four products, then compare condition, warranty, stock and delivery
              side by side.
            </p>
            <Link href="/compare" className="btn btn-ghost-light btn-sm mt-3 w-full">
              Open comparison
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
