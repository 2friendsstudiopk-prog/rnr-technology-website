import Link from "next/link";

import { Logo } from "@/components/layout/SiteHeader";
import { FOOTER_SHOP } from "@/lib/navigation";

const CATEGORIES = [
  { href: "/categories/servers-workstations", label: "Servers & workstations" },
  { href: "/categories/networking-equipment", label: "Networking equipment" },
  { href: "/categories/storage-solutions", label: "Storage solutions" },
  { href: "/categories/monitors-displays", label: "Monitors & displays" },
  { href: "/categories/computer-accessories", label: "Accessories" },
  { href: "/categories/software-licensing", label: "Software & licensing" },
];

const COMPANY = [
  { href: "/about", label: "About RNR Technology" },
  { href: "/brands", label: "Manufacturer lines" },
  { href: "/contact", label: "Contact our desk" },
  { href: "/register", label: "Open a trade account" },
  { href: "/login", label: "Trade login" },
];

const SUPPORT = [
  { href: "/quote", label: "Request a quote" },
  { href: "/quote/status", label: "Track a quote" },
  { href: "/shipping", label: "Shipping & delivery" },
  { href: "/terms", label: "Terms & conditions" },
  { href: "/privacy", label: "Privacy policy" },
];

export function SiteFooter({ content }: { content: Record<string, string> }) {
  return (
    <footer className="border-t-4 border-electric-600 bg-navy-950 text-white">
      <div className="container-x py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.55fr_0.85fr_0.85fr_0.9fr_1.1fr]">
          <div>
            <Logo inverted />
            <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-white/55">
              A US-headquartered B2B distributor of business computing, infrastructure, networking
              and software, serving trade buyers in the United States and United Kingdom.
            </p>
            <div className="mt-5 space-y-1.5 text-[12px] text-white/55">
              <p>
                <a href={`mailto:${content.sales_email}`} className="transition hover:text-white">
                  {content.sales_email}
                </a>
              </p>
              <p>
                <a href={`mailto:${content.buyer_email}`} className="transition hover:text-white">
                  {content.buyer_email}
                </a>
              </p>
              <p>
                <a
                  href={`tel:${content.sales_phone_us.replace(/[^+\d]/g, "")}`}
                  className="transition hover:text-white"
                >
                  {content.sales_phone_us}
                </a>
              </p>
              <p className="max-w-xs leading-relaxed text-white/45">{content.hq_address}</p>
              <p className="max-w-xs leading-relaxed text-white/40">{content.support_hours}</p>
            </div>
          </div>

          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Shop</h2>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_SHOP.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-[12.5px] text-white/60 transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Categories</h2>
            <ul className="mt-4 space-y-2.5">
              {CATEGORIES.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-[12.5px] text-white/60 transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Company</h2>
            <ul className="mt-4 space-y-2.5">
              {COMPANY.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-[12.5px] text-white/60 transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">
              Account support
            </h2>
            <ul className="mt-4 space-y-2.5">
              {SUPPORT.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-[12.5px] text-white/60 transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-5 border border-white/10 bg-white/[0.04] p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-electric-400">
                Trade only
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-white/50">
                Account verification is required before quotation pricing is released.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-5 text-[11px] text-white/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>© {new Date().getFullYear()} RNR Technology. All rights reserved.</p>
            <p>USA &amp; UK only · No public pricing · Quotation-only catalog</p>
          </div>
          <p>
            Manufacturer names and trademarks identify the products we supply and remain the property
            of their respective owners. Catalog artwork and copy are original RNR Technology content.
          </p>
        </div>
      </div>
    </footer>
  );
}
