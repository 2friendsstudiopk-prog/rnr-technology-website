import type { Metadata } from "next";
import Link from "next/link";

import { QuoteCard } from "@/components/account/QuoteCard";
import { getQuoteRequestForBuyer } from "@/lib/data/quotes";

export const metadata: Metadata = {
  title: "Quote status",
  description: "Look up a RNR Technology quotation by reference and the email used on the request.",
  alternates: { canonical: "/quote/status" },
};

export const dynamic = "force-dynamic";

export default async function QuoteStatusPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const reference = typeof params.reference === "string" ? params.reference.trim() : "";
  const email = typeof params.email === "string" ? params.email.trim() : "";

  const quote =
    reference && email
      ? await getQuoteRequestForBuyer(reference, { email })
      : null;

  return (
    <div className="bg-mist-50">
      <div className="border-b border-mist-200 bg-white">
        <div className="container-x py-10 lg:py-12">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-400">
            <Link href="/" className="hover:text-navy-800">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-mist-600">Quote status</span>
          </nav>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight">Quotation status</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist-600">
            Enter the reference from your confirmation together with the business email used on the
            request. Private pricing stays tied to the matching account.
          </p>
        </div>
      </div>

      <div className="container-x grid max-w-4xl gap-6 py-10 lg:py-12">
        <form action="/quote/status" method="get" className="card grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="reference" className="label">
              Quotation reference
            </label>
            <input
              id="reference"
              name="reference"
              defaultValue={reference}
              placeholder="RFQ-2026-000123"
              className="field font-mono"
              required
            />
          </div>
          <div>
            <label htmlFor="email" className="label">
              Business email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              defaultValue={email}
              placeholder="you@company.com"
              className="field"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-md">
            Check status
          </button>
        </form>

        {reference && email ? (
          quote ? (
            <QuoteCard quote={quote} defaultOpen />
          ) : (
            <div className="card px-6 py-10 text-center">
              <p className="text-sm font-semibold">No quotation matches those details</p>
              <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-mist-500">
                Check the reference and use the exact email the request was submitted with. If it still
                does not appear, contact the desk and we will trace it.
              </p>
              <Link href="/contact" className="btn btn-outline btn-sm mt-4">
                Contact the desk
              </Link>
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}
