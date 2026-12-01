import type { Metadata } from "next";
import Link from "next/link";

import { QuoteForm } from "@/components/quote/QuoteForm";
import { getCurrentUser } from "@/lib/auth";
import { getContent } from "@/lib/data/admin";
import { getProduct } from "@/lib/data/catalog";
import { isSupportedCountry } from "@/lib/market";

export const metadata: Metadata = {
  title: "Request a Quote",
  description:
    "Send one multi-product requirement to the RNR Technology desk. Private quotations in USD or GBP for USA and UK delivery.",
  alternates: { canonical: "/quote" },
};

export const dynamic = "force-dynamic";

export default async function QuotePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const slug = typeof params.product === "string" ? params.product : "";
  const [product, user, content] = await Promise.all([
    slug ? getProduct(slug) : null,
    getCurrentUser(),
    getContent(),
  ]);

  return (
    <div className="bg-mist-50">
      <div className="border-b border-mist-200 bg-white">
        <div className="container-x py-10 lg:py-12">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-400">
            <Link href="/" className="transition hover:text-navy-800">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-mist-600">Request a Quote</span>
          </nav>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Request a quotation
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist-600">
            One reference for a mixed requirement. We check our stock across the USA and UK, then issue
            private pricing in USD or GBP. No public price list, no checkout.
          </p>
        </div>
      </div>

      <div className="container-x py-10 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
          <QuoteForm
            defaultItem={
              product
                ? { slug: product.slug, name: product.name, sku: product.sku, quantity: 1 }
                : undefined
            }
            defaults={
              user
                ? {
                    fullName: user.fullName,
                    company: user.company,
                    email: user.email,
                    phone: user.phone,
                    country: isSupportedCountry(user.country) ? user.country : "United States",
                  }
                : undefined
            }
          />

          <aside className="grid gap-4">
            {product ? (
              <div className="card p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-mist-400">
                  Quoting for
                </p>
                <p className="mt-2 text-sm font-semibold leading-snug">{product.name}</p>
                <p className="mt-1 font-mono text-[11px] text-mist-500">{product.sku}</p>
                <p className="mt-3 text-[13px] leading-relaxed text-mist-500">
                  {product.shortSpecs}
                </p>
                <p className="mt-2 text-[11.5px] text-mist-500">
                  Ships from {product.shipsFrom} · {product.leadTime}
                </p>
                <Link
                  href={`/products/${product.slug}`}
                  className="mt-3 inline-block text-[12px] font-semibold text-electric-600 hover:underline"
                >
                  View product
                </Link>
              </div>
            ) : null}

            <div className="card p-5">
              <h2 className="text-sm font-semibold">What happens next</h2>
              <ol className="mt-3 space-y-3 text-[13px] text-mist-600">
                <li className="flex gap-2.5">
                  <span className="font-mono text-[11px] font-semibold text-electric-600">01</span>
                  Every line is checked against our live catalogue stock.
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono text-[11px] font-semibold text-electric-600">02</span>
                  Our desk confirms availability, configuration and lead time under your one reference.
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono text-[11px] font-semibold text-electric-600">03</span>
                  Private quotations in USD or GBP appear in your account; you approve and we ship.
                </li>
              </ol>
              <p className="mt-4 rounded-lg bg-mist-50 px-3 py-2 text-[12px] text-mist-500">
                Typical turnaround: one business day. Sales desk{" "}
                <a
                  href={`tel:${content.sales_phone_us.replace(/[^+\d]/g, "")}`}
                  className="font-medium text-navy-800"
                >
                  {content.sales_phone_us}
                </a>
                {" "}·{" "}
                <a href={`mailto:${content.sales_email}`} className="font-medium text-navy-800">
                  {content.sales_email}
                </a>
                .
              </p>
            </div>

            <div className="rounded-2xl bg-navy-900 p-5 text-white">
              <h2 className="text-sm font-semibold">Buying for several sites?</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-white/60">
                Add every model to the quote list, set a quantity per line and submit once. USA orders
                ship from San Jose or Dallas; UK orders from London or Manchester.
              </p>
              <Link href="/products" className="btn btn-ghost-light btn-sm mt-4 w-full">
                Build a quote list
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
