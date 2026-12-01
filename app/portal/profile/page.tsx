import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { VendorProfileForm } from "@/components/portal/VendorProfileForm";
import { requireUser } from "@/lib/auth";
import { getVendorByUserId } from "@/lib/data/marketplace";
import { formatDate, userStatusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Seller profile" };
export const dynamic = "force-dynamic";

export default async function SellerProfilePage() {
  const user = await requireUser("/portal/profile");
  if (user.role === "admin") redirect("/admin");

  const vendor = await getVendorByUserId(user.id);
  if (!vendor) redirect("/portal");

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">Seller profile</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
          These details identify your marketplace listings and are shared with the RNR Technology desk. Changes
          are saved immediately and do not affect listing status.
        </p>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
              Seller reference
            </p>
            <p className="mt-1 font-mono text-[13px] font-semibold">
              VND-{String(vendor.id).padStart(4, "0")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={vendor.status} kind="vendor" />
            <span className="text-[11.5px] text-mist-400">
              {vendor.approvedAt ? `Approved ${formatDate(vendor.approvedAt)}` : "Not yet approved"}
            </span>
          </div>
        </div>
        {vendor.status === "pending" ? (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-800">
            Your application is in review. Listings can be prepared after approval and still require
            individual product review before they appear publicly.
          </p>
        ) : null}
        {vendor.status === "suspended" ? (
          <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-[12px] leading-relaxed text-rose-800">
            {vendor.statusReason || "Your seller profile is suspended. Contact the marketplace desk."}
          </p>
        ) : null}
        <div className="mt-5 border-t border-mist-100 pt-5">
          <VendorProfileForm
            vendor={{
              name: vendor.name,
              description: vendor.description,
              website: vendor.website,
              phone: vendor.phone,
              email: vendor.email,
              country: vendor.country,
              contactName: vendor.contactName,
              addressLine1: vendor.addressLine1,
              city: vendor.city,
              region: vendor.region,
              postalCode: vendor.postalCode,
              verification: vendor.verification,
              shipsTo: vendor.shipsTo,
              leadTime: vendor.leadTime,
              shippingNotes: vendor.shippingNotes,
            }}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <h3 className="text-sm font-semibold">Account</h3>
          <dl className="mt-3 grid gap-2.5 text-[12.5px]">
            <div className="flex justify-between gap-3">
              <dt className="text-mist-500">Account holder</dt>
              <dd className="font-medium">{user.fullName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-mist-500">Email</dt>
              <dd className="font-medium">{user.email}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-mist-500">Company</dt>
              <dd className="font-medium">{user.company}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-mist-500">Account status</dt>
              <dd className="font-medium">{userStatusLabel(user.status)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[11.5px] leading-relaxed text-mist-400">
            Account details are managed by the marketplace desk. Contact sales to change the registered
            company or email.
          </p>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold">Settlement details</h3>
          <p className="mt-2 text-[12.5px] leading-relaxed text-mist-500">
            Marketplace settlement is not enabled in this release: there is no automated payment,
            commission or checkout. When settlements launch, bank and tax details will be collected in
            this panel and stored against your vendor record.
          </p>
          <p className="mt-3 rounded-lg bg-mist-50 px-3 py-2 text-[11.5px] leading-relaxed text-mist-500">
            No payout configuration is stored yet. The payout settings table is reserved for that
            release, so nothing is collected before it exists.
          </p>
        </div>
      </div>
    </div>
  );
}
