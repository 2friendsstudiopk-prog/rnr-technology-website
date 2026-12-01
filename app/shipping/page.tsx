import type { Metadata } from "next";
import Link from "next/link";

import { MARKETS, MARKET_CODES } from "@/lib/market";

export const metadata: Metadata = {
  title: "Shipping & delivery",
  description:
    "Shipping and delivery information for RNR Technology hardware orders in the United States and United Kingdom: hubs, transit times, address formats and freight.",
  alternates: { canonical: "/shipping" },
};

export default function ShippingPage() {
  return (
    <div className="bg-white">
      <div className="border-b border-mist-200 bg-mist-50">
        <div className="container-x py-10 lg:py-12">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-400">
            <Link href="/" className="hover:text-navy-800">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-mist-600">Shipping &amp; delivery</span>
          </nav>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Shipping &amp; delivery
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist-600">
            We ship to businesses in the United States and United Kingdom only. Freight, transit and
            any special handling are confirmed on your quotation before dispatch.
          </p>
        </div>
      </div>

      <div className="container-x grid max-w-5xl gap-5 py-10 lg:grid-cols-2 lg:py-14">
        {MARKET_CODES.map((code) => {
          const market = MARKETS[code];
          return (
            <section key={code} className="card p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold tracking-tight">{market.country}</h2>
                <span className="rounded-full border border-mist-200 bg-mist-50 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-mist-500">
                  {market.currency}
                </span>
              </div>
              <dl className="mt-4 grid gap-3 text-[13px]">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Dispatch hubs</dt>
                  <dd className="mt-0.5 font-medium">{market.dispatch}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Transit</dt>
                  <dd className="mt-0.5 font-medium">{market.transit}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Address format</dt>
                  <dd className="mt-0.5 font-medium">
                    {market.regionLabel}, {market.postalLabel} ({market.postalHint})
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Business hours</dt>
                  <dd className="mt-0.5 font-medium">{market.timezoneLabel}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Delivery phone</dt>
                  <dd className="mt-0.5 font-medium">{market.phoneHint}</dd>
                </div>
              </dl>
            </section>
          );
        })}

        <section className="card p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-bold tracking-tight">What to expect</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-[13px] font-semibold">Stock and lead times</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mist-500">
                All stock ships from the RNR Technology hub shown on the product page. The lead time on each
                quotation reflects current availability. Mixed baskets may arrive in separate
                shipments from our US or UK hub.
              </p>
            </div>
            <div>
              <h3 className="text-[13px] font-semibold">Freight and pallets</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mist-500">
                Servers, switches and bulk laptop lots may ship palletised. Quotations state whether
                freight is included; special delivery, timed slots and inside delivery are quoted
                separately.
              </p>
            </div>
            <div>
              <h3 className="text-[13px] font-semibold">Address restrictions</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mist-500">
                We cannot deliver to addresses outside the USA or UK, PO boxes for pallet freight, or
                unverified freight forwarders. ZIP codes and UK postcodes are validated when a quote is
                submitted.
              </p>
            </div>
            <div>
              <h3 className="text-[13px] font-semibold">Receiving goods</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mist-500">
                Check cartons on arrival and note damage with the carrier. Report shortages or transit
                damage within five business days with photographs and the quotation reference.
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-mist-200 pt-4">
            <Link href="/quote" className="btn btn-primary btn-sm">
              Request a quotation
            </Link>
            <Link href="/contact" className="btn btn-outline btn-sm">
              Ask about delivery
            </Link>
            <Link href="/terms" className="btn btn-outline btn-sm">
              Terms &amp; conditions
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
