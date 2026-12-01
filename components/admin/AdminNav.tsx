"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cx } from "@/lib/format";

const ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/products", label: "Company products" },
  { href: "/admin/images", label: "Product images" },
  { href: "/admin/suppliers", label: "Supplier feeds" },
  { href: "/admin/catalog", label: "Catalogue" },
  { href: "/admin/vendors", label: "Sellers" },
  { href: "/admin/marketplace", label: "Listing review" },
  { href: "/admin/quotes", label: "Quotations" },
  { href: "/admin/inquiries", label: "Seller inquiries" },
  { href: "/admin/buyers", label: "Buyer accounts" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/emails", label: "Email log" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Operations administration"
      className="flex gap-1 overflow-x-auto rounded-xl border border-mist-200 bg-white p-1.5 lg:sticky lg:top-24 lg:flex-col lg:overflow-visible"
    >
      {ITEMS.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "shrink-0 whitespace-nowrap rounded-lg px-3 py-2.5 text-[13px] font-semibold transition",
              active
                ? "bg-navy-900 text-white"
                : "text-mist-600 hover:bg-mist-50 hover:text-navy-900",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
