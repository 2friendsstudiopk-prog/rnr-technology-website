"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cx } from "@/lib/format";

const ITEMS = [
  { href: "/portal", label: "Overview" },
  { href: "/portal/products", label: "My products" },
  { href: "/portal/products/new", label: "Add new product" },
  { href: "/portal/inventory", label: "Inventory" },
  { href: "/portal/inquiries", label: "Customer inquiries" },
  { href: "/portal/profile", label: "Seller profile" },
];

export function PortalNav({ hasVendor }: { hasVendor: boolean }) {
  const pathname = usePathname();
  const items = hasVendor ? ITEMS : [{ href: "/portal", label: "Seller application" }];

  return (
    <nav
      aria-label="Seller dashboard"
      className="flex gap-1 overflow-x-auto rounded-xl border border-mist-200 bg-white p-1.5 lg:sticky lg:top-24 lg:flex-col lg:overflow-visible"
    >
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/portal" && pathname.startsWith(`${item.href}/`));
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
