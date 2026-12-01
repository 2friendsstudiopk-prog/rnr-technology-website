import Link from "next/link";

import { CatalogSearch } from "@/components/layout/CatalogSearch";
import { PrimaryNav } from "@/components/layout/PrimaryNav";
import { CompareCountLink, QuoteCountLink } from "@/components/quote/QuoteActions";
import { logoutAction } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/auth";
import { PRIMARY_NAV } from "@/lib/navigation";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-2.5">
      <span className="grid h-10 w-10 place-items-center rounded-[5px] bg-gradient-to-br from-electric-400 to-electric-700 shadow-[0_5px_16px_-8px_rgba(23,64,184,0.8)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path d="M7 18.5V5.5h5.5a4 4 0 0 1 0 8H7m5.5 0 4.5 5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span
        className={
          inverted
            ? "font-display text-[1.3rem] font-extrabold tracking-[-0.045em] text-white"
            : "font-display text-[1.3rem] font-extrabold tracking-[-0.045em] text-navy-950"
        }
      >
        RNR <span className="text-electric-500">Technology</span>
      </span>
    </span>
  );
}

function Chevron({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="none" aria-hidden="true">
      <path d="M3 4.5L6 7.5l3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function AccountSummary({ user, initials }: { user: SessionUser; initials: string }) {
  return (
    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-1.5 py-1.5 transition hover:bg-mist-50 [&::-webkit-details-marker]:hidden">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-navy-900 text-[11px] font-bold text-white">
        {initials || "R"}
      </span>
      <span className="hidden min-w-0 text-left xl:block">
        <span className="block text-[9.5px] font-bold uppercase tracking-[0.12em] text-mist-400">
          Trade account
        </span>
        <span className="block max-w-[8.5rem] truncate text-xs font-semibold text-navy-900">
          {user.company || user.fullName}
        </span>
      </span>
      <Chevron className="hidden h-3 w-3 text-mist-400 xl:block" />
    </summary>
  );
}

export function SiteHeader({
  user,
  announcement,
  salesEmail,
  phone,
}: {
  user: SessionUser | null;
  announcement?: string;
  salesEmail?: string;
  phone?: string;
}) {
  const email = salesEmail ?? "sales@rnrtechnologies.net";
  const phoneDisplay = phone ?? "+1 201-431-6433";
  const initials = user
    ? (user.fullName || user.email)
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "";

  return (
    <header className="sticky top-0 z-50 bg-white shadow-[0_1px_0_rgba(8,17,32,0.08),0_8px_28px_-24px_rgba(8,17,32,0.3)]">
      <div className="bg-navy-950 text-white">
        <div className="container-x flex h-8 items-center justify-between gap-4 text-[10.5px]">
          <p className="flex min-w-0 items-center gap-2 text-white/65">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="truncate">{announcement ?? "US & UK trade distribution · Multi-product quotations"}</span>
          </p>
          <div className="hidden items-center gap-4 sm:flex">
            <a className="text-white/60 transition hover:text-white" href={`mailto:${email}`}>
              {email}
            </a>
            <a
              className="text-white/60 transition hover:text-white"
              href={`tel:${phoneDisplay.replace(/[^+\d]/g, "")}`}
            >
              {phoneDisplay}
            </a>
            <Link href="/contact" className="font-semibold text-white/80 transition hover:text-white">
              Contact
            </Link>
          </div>
        </div>
      </div>

      <div className="border-b border-mist-200">
        <div className="container-x flex h-[70px] items-center gap-4 lg:gap-7">
          <Link href="/" aria-label="RNR Technology home" className="shrink-0">
            <Logo />
          </Link>

          <CatalogSearch className="hidden min-w-0 flex-1 md:block" />

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <CompareCountLink className="hidden h-9 w-9 place-items-center rounded-md text-mist-500 transition hover:bg-mist-50 hover:text-navy-900 sm:flex" />
            <QuoteCountLink className="hidden h-9 w-9 place-items-center rounded-md text-mist-500 transition hover:bg-mist-50 hover:text-navy-900 sm:flex" />

            {user ? (
              <details className="group relative hidden sm:block">
                <AccountSummary user={user} initials={initials} />
                <div className="absolute right-0 top-[calc(100%+8px)] w-64 overflow-hidden rounded-md border border-mist-200 bg-white p-1.5 shadow-xl">
                  <div className="px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-navy-900">{user.fullName}</p>
                    <p className="truncate text-xs text-mist-500">{user.email}</p>
                    {user.status === "pending" ? (
                      <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-700">
                        Account pending verification
                      </p>
                    ) : null}
                  </div>
                  <div className="my-1 h-px bg-mist-100" />
                  <Link href="/products" className="block rounded px-3 py-2 text-sm text-mist-600 hover:bg-mist-50 hover:text-navy-900">
                    Browse catalog
                  </Link>
                  <Link
                    href={user.role === "admin" ? "/admin/quotes" : "/account"}
                    className="block rounded px-3 py-2 text-sm text-mist-600 hover:bg-mist-50 hover:text-navy-900"
                  >
                    {user.role === "admin" ? "Quotation requests" : "My quotes & account"}
                  </Link>
                  {user.role === "admin" ? (
                    <Link href="/admin" className="block rounded px-3 py-2 text-sm text-mist-600 hover:bg-mist-50 hover:text-navy-900">
                      Operations admin
                    </Link>
                  ) : null}
                  <form action={logoutAction}>
                    <button type="submit" className="w-full rounded px-3 py-2 text-left text-sm text-mist-600 hover:bg-mist-50 hover:text-navy-900">
                      Sign out
                    </button>
                  </form>
                </div>
              </details>
            ) : (
              <Link
                href="/login"
                className="hidden items-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold text-mist-600 transition hover:bg-mist-50 hover:text-navy-900 sm:flex"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" aria-hidden="true">
                  <circle cx="10" cy="6.5" r="3.2" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M4 17c.6-3.2 2.7-4.8 6-4.8s5.4 1.6 6 4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <span className="hidden xl:inline">Sign in</span>
              </Link>
            )}

            <Link href="/quote" className="btn btn-primary btn-sm hidden md:inline-flex">
              Request a Quote
            </Link>

            <details className="relative lg:hidden">
              <summary
                aria-label="Open menu"
                className="grid h-9 w-9 cursor-pointer list-none place-items-center rounded-md border border-mist-200 text-navy-800 transition hover:bg-mist-50 [&::-webkit-details-marker]:hidden"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" aria-hidden="true">
                  <path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </summary>
              <div className="absolute right-0 top-[calc(100%+9px)] z-[60] max-h-[calc(100vh-9rem)] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-md border border-mist-200 bg-white p-2 shadow-2xl">
                <div className="mb-2 flex items-center justify-between gap-2 rounded bg-mist-50 px-3 py-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-500">Main menu</span>
                  <Link href="/contact" className="text-[11px] font-semibold text-electric-700">Contact us</Link>
                </div>
                <nav aria-label="Mobile" className="grid gap-0.5">
                  {PRIMARY_NAV.map((menu) =>
                    menu.columns.length > 0 ? (
                      <details key={menu.label} className="group/mobile rounded">
                        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-sm font-semibold text-navy-900 hover:bg-mist-50 [&::-webkit-details-marker]:hidden">
                          {menu.label}
                          <Chevron className="h-3 w-3 text-mist-400" />
                        </summary>
                        <div className="mb-1 border-l-2 border-electric-100 pl-3">
                          {menu.columns.map((column) => (
                            <div key={column.title} className="py-1.5">
                              <p className="px-2 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-mist-400">
                                {column.title}
                              </p>
                              {column.links.map((link) => (
                                <Link
                                  key={`${column.title}-${link.label}`}
                                  href={link.href}
                                  className="block rounded px-2 py-1.5 text-[13px] text-mist-600 hover:bg-mist-50 hover:text-electric-700"
                                >
                                  {link.label}
                                </Link>
                              ))}
                            </div>
                          ))}
                        </div>
                      </details>
                    ) : (
                      <Link
                        key={menu.label}
                        href={menu.href}
                        className="rounded px-3 py-2.5 text-sm font-semibold text-navy-900 hover:bg-mist-50"
                      >
                        {menu.label}
                      </Link>
                    ),
                  )}
                </nav>
                <div className="mt-2 grid gap-1.5 border-t border-mist-200 pt-2">
                  <Link href="/quote" className="btn btn-primary btn-sm w-full">
                    Request a Quote
                  </Link>
                  <Link href="/compare" className="btn btn-outline btn-sm w-full">
                    Compare products
                  </Link>
                  {user ? (
                    <>
                      <Link href={user.role === "admin" ? "/admin/quotes" : "/account"} className="btn btn-outline btn-sm w-full">
                        {user.role === "admin" ? "Quotation requests" : "My account"}
                      </Link>
                      <form action={logoutAction}>
                        <button type="submit" className="btn btn-outline btn-sm w-full">Sign out</button>
                      </form>
                    </>
                  ) : (
                    <Link href="/login" className="btn btn-outline btn-sm w-full">Trade login</Link>
                  )}
                </div>
              </div>
            </details>
          </div>
        </div>

        <div className="container-x pb-3 md:hidden">
          <CatalogSearch placeholder="Search catalog or part number" />
        </div>
      </div>

      <div className="hidden bg-electric-700 lg:block">
        <div className="container-x flex items-center justify-between">
          <PrimaryNav />
          <div className="hidden items-center gap-4 text-[11px] font-semibold text-white/75 xl:flex">
            <Link href="/quote/status" className="hover:text-white">Track a quote</Link>
            <span className="h-3 w-px bg-white/25" aria-hidden="true" />
            <Link href="/register" className="hover:text-white">Open a trade account</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
