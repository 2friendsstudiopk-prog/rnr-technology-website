import Link from "next/link";

import { AdminNav } from "@/components/admin/AdminNav";
import { logoutAction } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/auth";

export function AdminShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[75vh] bg-mist-50">
      <div className="border-b border-white/10 bg-navy-900 text-white">
        <div className="container-x flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-electric-300">
              RNR Technology operations
            </p>
            <h1 className="mt-1 font-display text-xl font-bold tracking-tight">Administration</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden text-[11.5px] text-white/50 sm:block">{user.email}</span>
            <Link href="/products" className="btn btn-ghost-light btn-sm">
              Public catalogue
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="btn btn-ghost-light btn-sm">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="container-x grid gap-6 py-8 lg:grid-cols-[14.5rem_1fr] lg:items-start">
        <AdminNav />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
