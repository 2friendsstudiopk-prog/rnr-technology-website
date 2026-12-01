import Link from "next/link";

import { PRIMARY_NAV } from "@/lib/navigation";
import { cx } from "@/lib/format";

export function PrimaryNav() {
  return (
    <nav aria-label="Primary" className="relative hidden lg:block">
      <ul className="flex items-stretch">
        {PRIMARY_NAV.map((menu, index) => {
          const hasMenu = menu.columns.length > 0;
          return (
            <li key={menu.label} className="group">
              <Link
                href={menu.href}
                className={cx(
                  "flex h-11 items-center gap-1 whitespace-nowrap border-b-2 border-transparent px-1.5 text-[11px] font-semibold text-white/90 transition hover:border-white/80 hover:bg-white/10 hover:text-white xl:gap-1.5 xl:px-2.5 xl:text-[12.5px]",
                  index === 0 && "pl-0",
                )}
              >
                {menu.label}
                {hasMenu ? (
                  <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 text-white/55" fill="none" aria-hidden="true">
                    <path d="M2 3.5L5 6.5l3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
              </Link>

              {hasMenu ? (
                <div
                  className="invisible absolute left-0 top-full z-50 translate-y-1 pt-0 opacity-0 transition duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100"
                >
                  <div
                    className={cx(
                      "overflow-hidden rounded-b-md border border-t-0 border-mist-200 bg-white shadow-[0_24px_70px_-24px_rgba(8,17,32,0.4)]",
                      menu.columns.length >= 3
                        ? "w-[min(56rem,calc(100vw-2rem))]"
                        : "w-[min(40rem,calc(100vw-2rem))]",
                    )}
                  >
                    <div
                      className={cx(
                        "grid gap-0",
                        menu.columns.length >= 3 ? "grid-cols-3" : "grid-cols-2",
                      )}
                    >
                      {menu.columns.map((column) => (
                        <div key={column.title} className="border-r border-mist-100 p-5 last:border-r-0">
                          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-electric-700">
                            {column.title}
                          </p>
                          <ul className="mt-3 space-y-1">
                            {column.links.map((link) => (
                              <li key={`${column.title}-${link.label}`}>
                                <Link
                                  href={link.href}
                                  className="block rounded px-1.5 py-1.5 text-[13px] leading-snug text-mist-600 transition hover:bg-mist-50 hover:text-electric-700"
                                >
                                  {link.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      {menu.callout ? (
                        <div className="border-r border-mist-100 bg-navy-950 p-5 text-white last:border-r-0">
                          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-electric-400">
                            {menu.callout.eyebrow}
                          </p>
                          <p className="mt-3 font-display text-lg font-bold leading-snug">
                            {menu.callout.title}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-white/60">{menu.callout.body}</p>
                          <Link
                            href={menu.callout.href}
                            className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-electric-400 hover:text-white"
                          >
                            {menu.callout.cta}
                            <span aria-hidden="true">→</span>
                          </Link>
                        </div>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between border-t border-mist-200 bg-mist-50 px-5 py-2.5">
                      <Link href={menu.href} className="text-xs font-bold text-electric-700 hover:underline">
                        View all {menu.label.toLowerCase()}
                      </Link>
                      <Link href="/products" className="text-xs font-semibold text-mist-500 hover:text-navy-900">
                        Full catalog →
                      </Link>
                    </div>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
