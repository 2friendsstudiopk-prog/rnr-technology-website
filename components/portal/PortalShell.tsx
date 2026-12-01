import Link from "next/link";

import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { PortalNav } from "@/components/portal/PortalNav";
import { logoutAction } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/auth";
import type { Vendor } from "@/lib/data/marketplace";

export function PortalShell({
  user,
  vendor,
  children,
}: {
  user: SessionUser;
  vendor: Vendor | null;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[75vh] bg-mist-50">
      <div className="border-b border-mist-200 bg-white">
        <div className="container-x flex flex-wrap items-start justify-between gap-4 py-6">
          <div>
            <p className="eyebrow">Seller dashboard</p>
            <h1 className="mt-1.5 font-display text-xl font-bold tracking-tight sm:text-2xl">
              {vendor ? vendor.name : "Marketplace onboarding"}
            </h1>
            <p className="mt-1 text-[12px] text-mist-500">
              {user.fullName} · {user.email}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {vendor ? <StatusBadge status={vendor.status} kind="vendor" /> : null}
            <Link href="/products" className="btn btn-outline btn-sm">
              Public catalogue
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="btn btn-outline btn-sm">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="container-x grid gap-6 py-8 lg:grid-cols-[14.5rem_1fr] lg:items-start">
        <PortalNav hasVendor={Boolean(vendor)} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
