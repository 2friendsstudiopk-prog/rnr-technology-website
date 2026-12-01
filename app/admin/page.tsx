import type { Metadata } from "next";
import Link from "next/link";

import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { dashboardStats } from "@/lib/data/catalog";
import { listInquiriesForAdmin, listListingsForAdmin } from "@/lib/data/marketplace";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Admin overview" };
export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [stats, pending, inquiries] = await Promise.all([
    dashboardStats(),
    listListingsForAdmin({ status: "pending" }),
    listInquiriesForAdmin(),
  ]);

  const kpis = [
    {
      label: "Listings in review",
      value: stats.listingsInReview,
      hint: "Pending or changes requested",
      href: "/admin/marketplace?status=pending",
    },
    {
      label: "Approved listings",
      value: stats.approvedListings,
      hint: "Private sourcing records",
      href: "/admin/marketplace?status=approved",
    },
    {
      label: "Sellers awaiting approval",
      value: stats.pendingVendors,
      hint: `${stats.vendors} seller profiles total`,
      href: "/admin/vendors",
    },
    {
      label: "Seller inquiries",
      value: stats.vendorInquiries,
      hint: "Routed to seller accounts",
      href: "/admin/inquiries",
    },
    {
      label: "Open quote requests",
      value: stats.openQuotes,
      hint: `${stats.quotes} requests all time`,
      href: "/admin/quotes",
    },
    {
      label: "Company products",
      value: Math.max(0, stats.products - stats.approvedListings),
      hint: "RNR Technology-owned SKUs",
      href: "/admin/products",
    },
  ];

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Operations overview</h2>
          <p className="mt-1 text-[12.5px] text-mist-500">
            Review seller listings, approve seller profiles and manage every routed inquiry.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/quotes" className="btn btn-outline btn-sm">
            Quotations
          </Link>
          <Link href="/admin/marketplace" className="btn btn-primary btn-sm">
            Review listings
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => (
          <Link key={kpi.label} href={kpi.href} className="card p-4 transition hover:border-mist-300">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
              {kpi.label}
            </p>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight">{kpi.value}</p>
            <p className="mt-1 text-[11.5px] text-mist-500">{kpi.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-mist-200 px-5 py-3.5">
            <h3 className="text-sm font-semibold">Awaiting review</h3>
            <Link href="/admin/marketplace" className="text-[12px] font-semibold text-electric-600 hover:underline">
              All listings
            </Link>
          </div>

          {pending.length === 0 ? (
            <p className="px-5 py-10 text-center text-[12.5px] text-mist-500">
              The review queue is empty. Approved listings are live in the catalogue.
            </p>
          ) : (
            <ul className="divide-y divide-mist-100">
              {pending.slice(0, 5).map((listing) => (
                <li key={listing.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/marketplace/${listing.id}`}
                      className="text-[13px] font-semibold hover:text-electric-600"
                    >
                      {listing.name}
                    </Link>
                    <p className="mt-0.5 text-[11.5px] text-mist-500">
                      {listing.vendorName} · {listing.brandName} · {listing.quantity} units
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-mist-400">
                      {listing.sku} · {formatDate(listing.submittedAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] font-semibold">
                      {formatMoney(listing.askingPrice, listing.currency) ?? "No asking price"}
                    </p>
                    <p className="text-[10.5px] text-mist-400">Private</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-mist-200 px-5 py-3.5">
            <h3 className="text-sm font-semibold">Latest inquiries</h3>
            <Link href="/admin/inquiries" className="text-[12px] font-semibold text-electric-600 hover:underline">
              Manage all
            </Link>
          </div>

          {inquiries.length === 0 ? (
            <p className="px-5 py-10 text-center text-[12.5px] leading-relaxed text-mist-500">
              No seller-routed inquiries yet. Buyer quote requests on approved listings appear here.
            </p>
          ) : (
            <ul className="divide-y divide-mist-100">
              {inquiries.slice(0, 5).map((inquiry) => (
                <li key={inquiry.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[12.5px] font-semibold">{inquiry.productName}</p>
                    <StatusBadge status={inquiry.status} kind="inquiry" />
                  </div>
                  <p className="mt-1 text-[11px] text-mist-500">
                    {inquiry.company} → {inquiry.vendorName} · {inquiry.quantity} units
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card p-5">
        <h3 className="text-sm font-semibold">Catalogue rules in force</h3>
        <ul className="mt-3 grid gap-2 text-[12px] leading-relaxed text-mist-600 sm:grid-cols-2">
          <li>
            Seller listings are public only when both the listing and the seller profile are approved.
          </li>
          <li>
            Private asking prices never enter the public catalogue view; only administrators and the
            owning seller can read them.
          </li>
          <li>
            Editing an approved listing returns it to Pending; inventory changes do not.
          </li>
          <li>
            Every seller query is scoped by the seller id resolved from the session — never a
            client-supplied id.
          </li>
        </ul>
      </section>
    </div>
  );
}
