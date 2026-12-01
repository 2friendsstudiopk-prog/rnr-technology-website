import type { Metadata } from "next";

import { marketplaceAnalytics } from "@/lib/data/admin";
import { dashboardStats } from "@/lib/data/catalog";
import { formatMoney, quoteStatusMeta } from "@/lib/format";

export const metadata: Metadata = { title: "Marketplace analytics" };
export const dynamic = "force-dynamic";

function Bar({ label, value, max, hint }: { label: string; value: number; max: number; hint?: string }) {
  const width = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
  return (
    <li>
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <span className="font-medium capitalize">{label}</span>
        <span className="tabular-nums text-mist-500">{hint ?? value}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist-100">
        <div className="h-full rounded-full bg-electric-500" style={{ width: `${width}%` }} />
      </div>
    </li>
  );
}

export default async function AdminAnalyticsPage() {
  const [analytics, stats] = await Promise.all([marketplaceAnalytics(), dashboardStats()]);

  const marketMax = Math.max(1, ...analytics.quotesByMarket.map((row) => row.total));
  const statusMax = Math.max(1, ...analytics.quotesByStatus.map((row) => row.total));
  const categoryMax = Math.max(1, ...analytics.topCategories.map((row) => row.total));

  const kpis = [
    { label: "Quotation requests", value: stats.quotes, hint: `${stats.openQuotes} open` },
    { label: "Company SKUs", value: stats.products - stats.approvedListings, hint: "RNR Technology-owned catalogue" },
    { label: "Approved seller listings", value: stats.approvedListings, hint: `${stats.vendorListings} total submitted` },
    { label: "Supplier quotations", value: analytics.supplierQuoteCount, hint: "Private responses issued" },
    { label: "Buyer accounts", value: analytics.buyers.total, hint: `${analytics.buyers.active} active` },
    { label: "Approved sellers", value: analytics.sellers.approved, hint: `${analytics.sellers.pending} awaiting approval` },
  ];

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">Marketplace analytics</h2>
        <p className="mt-1 text-[12.5px] text-mist-500">
          Demand, supply and response activity across the USA and UK marketplace.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">{kpi.label}</p>
            <p className="mt-1.5 font-display text-2xl font-bold">{kpi.value}</p>
            <p className="text-[11.5px] text-mist-500">{kpi.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h3 className="text-sm font-semibold">Requests by market</h3>
          {analytics.quotesByMarket.length === 0 ? (
            <p className="mt-3 text-[12px] text-mist-500">No requests yet.</p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {analytics.quotesByMarket.map((row) => (
                <Bar
                  key={row.market}
                  label={row.market === "GB" ? "United Kingdom" : "United States"}
                  value={row.total}
                  max={marketMax}
                />
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h3 className="text-sm font-semibold">Requests by status</h3>
          <ul className="mt-3 grid gap-3">
            {analytics.quotesByStatus.map((row) => (
              <Bar
                key={row.status}
                label={quoteStatusMeta(row.status).label}
                value={row.total}
                max={statusMax}
              />
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <h3 className="text-sm font-semibold">Catalogue depth by category</h3>
          <ul className="mt-3 grid gap-3">
            {analytics.topCategories.map((row) => (
              <Bar key={row.name} label={row.name} value={row.total} max={categoryMax} />
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <h3 className="text-sm font-semibold">Supplier quotation value</h3>
          {analytics.quotedValues.length === 0 ? (
            <p className="mt-3 text-[12px] text-mist-500">No supplier quotations issued yet.</p>
          ) : (
            <ul className="mt-3 grid gap-2 text-[12.5px]">
              {analytics.quotedValues.map((row) => (
                <li key={row.currency} className="flex justify-between gap-3 rounded-lg bg-mist-50 px-3 py-2">
                  <span className="text-mist-500">Quoted ({row.currency})</span>
                  <span className="font-semibold">{formatMoney(row.total, row.currency || "USD")}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[11px] leading-relaxed text-mist-400">
            Quotation values are indicative: they exclude freight adjustments and are not invoices. No
            checkout or commission settlement runs on this platform.
          </p>
        </section>
      </div>

      <section className="card p-5">
        <h3 className="text-sm font-semibold">Seller listings by status</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {analytics.listings.map((row) => (
            <span key={row.status} className="rounded-full border border-mist-200 bg-white px-3 py-1 text-[11.5px] font-semibold text-mist-600">
              {row.status.replace("_", " ")} · {row.total}
            </span>
          ))}
          {analytics.listings.length === 0 ? <span className="text-[12px] text-mist-500">No seller listings yet.</span> : null}
        </div>
      </section>
    </div>
  );
}
