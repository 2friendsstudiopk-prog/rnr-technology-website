import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { VendorApplicationForm } from "@/components/portal/VendorApplicationForm";
import { requireUser } from "@/lib/auth";
import {
  getVendorByUserId,
  listVendorInquiries,
  listVendorListings,
  vendorInventoryUnits,
  vendorListingCounts,
} from "@/lib/data/marketplace";
import { formatDate, listingStatusMeta } from "@/lib/format";

export const metadata: Metadata = { title: "Seller overview" };
export const dynamic = "force-dynamic";

const LIFECYCLE = ["pending", "approved", "changes_requested", "rejected", "suspended"];

export default async function PortalOverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser("/portal");
  if (user.role === "admin") redirect("/admin");

  const vendor = await getVendorByUserId(user.id);
  const applied = params.applied === "1";

  if (!vendor) {
    return (
      <div className="grid gap-5">
        {applied ? (
          <div
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
            role="status"
          >
            Application received. The marketplace desk reviews seller profiles within one business
            day.
          </div>
        ) : null}

        <div className="card overflow-hidden">
          <div className="border-b border-mist-200 bg-navy-900 px-6 py-7 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-electric-300">
              Multi-vendor marketplace
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">
              Sell your hardware through RNR Technology
            </h2>
            <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/65">
              List stock against your own seller profile, keep quantities current, and receive buyer
              inquiries routed by product. RNR Technology issues the quotation and settles with you — there is
              no checkout or commission engine in this release.
            </p>
          </div>

          <div className="grid gap-6 p-6 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <h3 className="text-sm font-semibold">Seller application</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mist-500">
                We verify trade references and stock authenticity before a profile is approved.
              </p>
              <div className="mt-5">
                <VendorApplicationForm
                  defaults={{
                    name: user.company || user.fullName,
                    email: user.email,
                    phone: user.phone,
                    country: user.country,
                    contactName: user.fullName,
                    addressLine1: user.addressLine1,
                    city: user.city,
                    region: user.region,
                    postalCode: user.postalCode,
                  }}
                />
              </div>
            </div>

            <ol className="grid content-start gap-4 rounded-xl bg-mist-50 p-5 text-[12.5px] leading-relaxed text-mist-600">
              <li>
                <span className="font-mono text-[11px] font-semibold text-electric-600">01</span>
                <p className="mt-1 font-semibold text-navy-900">Apply with your trading details</p>
                <p>Company name, contact email and the categories you actually hold stock in.</p>
              </li>
              <li>
                <span className="font-mono text-[11px] font-semibold text-electric-600">02</span>
                <p className="mt-1 font-semibold text-navy-900">Get approved by the desk</p>
                <p>An administrator reviews the profile before any listing can be submitted.</p>
              </li>
              <li>
                <span className="font-mono text-[11px] font-semibold text-electric-600">03</span>
                <p className="mt-1 font-semibold text-navy-900">Submit listings for review</p>
                <p>Every product starts as Pending. Only approved listings reach the catalogue.</p>
              </li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  const [counts, units, inquiries, listings] = await Promise.all([
    vendorListingCounts(vendor.id),
    vendorInventoryUnits(vendor.id),
    listVendorInquiries(vendor.id),
    listVendorListings(vendor.id),
  ]);

  const openInquiries = inquiries.filter(
    (inquiry) => inquiry.status === "new" || inquiry.status === "reviewing",
  ).length;
  const inReview = counts.pending + counts.changes_requested;

  const stats = [
    { label: "Listings", value: counts.all, hint: "All statuses" },
    { label: "Live in catalogue", value: counts.approved, hint: "Approved and visible" },
    { label: "In review", value: inReview, hint: "Pending or changes requested" },
    { label: "Units on hand", value: units, hint: "Across all listings" },
    { label: "Open inquiries", value: openInquiries, hint: "New or in review" },
  ];

  return (
    <div className="grid gap-5">
      {applied ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          Application received. You will be notified once the marketplace desk approves the profile.
        </div>
      ) : null}

      {vendor.status === "pending" ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5">
          <p className="text-[13px] font-semibold text-amber-900">Seller profile under review</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-amber-800">
            Listing submission unlocks once an administrator approves the profile. You can review the
            dashboard and agreement terms in the meantime.
          </p>
        </div>
      ) : null}

      {vendor.status === "suspended" ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5">
          <p className="text-[13px] font-semibold text-rose-900">Selling is paused</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-rose-800">
            {vendor.statusReason ||
              "Your seller profile has been suspended. Contact the marketplace desk to resolve it."}
          </p>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((stat) => (
          <div key={stat.label} className="card p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
              {stat.label}
            </p>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight">{stat.value}</p>
            <p className="mt-1 text-[11.5px] text-mist-500">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-mist-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold">Recent listings</h2>
            <Link href="/portal/products" className="text-[12px] font-semibold text-electric-600 hover:underline">
              Manage products
            </Link>
          </div>

          {listings.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-semibold">No listings yet</p>
              <p className="mx-auto mt-1 max-w-xs text-[12.5px] leading-relaxed text-mist-500">
                Listings start as Pending and appear publicly only after review.
              </p>
              <Link href="/portal/products/new" className="btn btn-primary btn-sm mt-4">
                Add your first product
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-mist-100">
              {listings.slice(0, 5).map((listing) => (
                <li key={listing.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <Link
                      href={`/portal/products/${listing.id}/edit`}
                      className="block truncate text-[13px] font-semibold hover:text-electric-600"
                    >
                      {listing.name}
                    </Link>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-mist-400">
                      {listing.sku} · {listing.categoryName}
                    </p>
                  </div>
                  <StatusBadge status={listing.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-mist-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold">Customer inquiries</h2>
            <Link href="/portal/inquiries" className="text-[12px] font-semibold text-electric-600 hover:underline">
              Open queue
            </Link>
          </div>

          {inquiries.length === 0 ? (
            <p className="px-5 py-10 text-center text-[12.5px] leading-relaxed text-mist-500">
              No inquiries yet. Buyer requests on your approved listings appear here, routed by
              product.
            </p>
          ) : (
            <ul className="divide-y divide-mist-100">
              {inquiries.slice(0, 5).map((inquiry) => (
                <li key={inquiry.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[13px] font-semibold">{inquiry.productName}</p>
                    <StatusBadge status={inquiry.status} kind="inquiry" />
                  </div>
                  <p className="mt-1 text-[11.5px] text-mist-500">
                    {inquiry.company} · {inquiry.quantity} units · {formatDate(inquiry.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card p-5">
        <h2 className="text-sm font-semibold">How listing approval works</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {LIFECYCLE.map((status) => {
            const meta = listingStatusMeta(status);
            return (
              <div key={status} className="rounded-lg border border-mist-200 p-3">
                <StatusBadge status={status} />
                <p className="mt-2 text-[11.5px] leading-relaxed text-mist-500">{meta.description}</p>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-[12px] leading-relaxed text-mist-500">
          Editing an approved listing returns it to Pending until a reviewer accepts the change.
          Inventory quantities are exempt — stock updates take effect immediately.
        </p>
      </section>
    </div>
  );
}
