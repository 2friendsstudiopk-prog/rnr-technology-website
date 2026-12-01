import type { Metadata } from "next";
import Link from "next/link";

import { getContent } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact the RNR Technology sales desk for quotations, sourcing, order status and warranty support.",
  alternates: { canonical: "/contact" },
};

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const content = await getContent();
  const channels = [
    {
      title: "Sales & quotations",
      email: content.sales_email,
      phone: content.sales_phone_us,
      body: "Trade pricing, availability, sourcing of non-listed SKUs and multi-product quotations.",
    },
    {
      title: "Buyers & purchase orders",
      email: content.buyer_email,
      phone: content.sales_phone_us,
      body: "Purchase orders, order confirmations, delivery scheduling and account paperwork.",
    },
  ];
  const telHref = `tel:${content.sales_phone_us.replace(/[^+\d]/g, "")}`;

  return (
    <div className="bg-white">
      <div className="border-b border-mist-200 bg-mist-50">
        <div className="container-x py-12 lg:py-16">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-400">
            <Link href="/" className="transition hover:text-navy-800">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-mist-600">Contact</span>
          </nav>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Talk to the sales desk
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist-600">
            Every account is assigned a named manager. For a formal requirement, the quotation form
            captures everything we need in one pass — including multiple products on a single
            reference.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/quote" className="btn btn-primary btn-md">
              Request a Quote
            </Link>
            <a href={`mailto:${content.sales_email}`} className="btn btn-outline btn-md">
              Email sales directly
            </a>
          </div>
        </div>
      </div>

      <div className="container-x py-12 lg:py-16">
        <div className="grid gap-4 lg:grid-cols-2">
          {channels.map((channel) => (
            <div key={channel.title} className="card flex flex-col p-6">
              <h2 className="text-sm font-semibold">{channel.title}</h2>
              <p className="mt-2 flex-1 text-[13px] leading-relaxed text-mist-500">{channel.body}</p>
              <div className="mt-5 space-y-1.5 border-t border-mist-100 pt-4 text-[13px]">
                <a
                  href={`mailto:${channel.email}`}
                  className="block font-medium text-electric-600 transition hover:text-electric-700"
                >
                  {channel.email}
                </a>
                <a href={`tel:${channel.phone.replace(/[^+\d]/g, "")}`} className="block text-mist-600">
                  {channel.phone}
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="card p-6 lg:p-8">
            <h2 className="font-display text-lg font-bold">Headquarters &amp; contact</h2>
            <div className="mt-5 grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-mist-400">
                  Address
                </p>
                <address className="mt-2 text-sm not-italic leading-relaxed text-mist-600">
                  {content.hq_address}
                </address>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-mist-400">
                  Direct lines
                </p>
                <div className="mt-2 space-y-1.5 text-sm text-mist-600">
                  <a href={`mailto:${content.sales_email}`} className="block font-medium text-electric-600">
                    {content.sales_email}
                  </a>
                  <a href={`mailto:${content.buyer_email}`} className="block font-medium text-electric-600">
                    {content.buyer_email}
                  </a>
                  <a href={telHref} className="block font-medium text-electric-600">
                    {content.sales_phone_us}
                  </a>
                </div>
              </div>
            </div>
            <div className="mt-6 border-t border-mist-200 pt-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-mist-400">
                Opening hours
              </p>
              <p className="mt-2 text-sm text-mist-600">
                {content.support_hours}. Order cut-off for next-day dispatch is 15:00 ET. We deliver
                across the USA and UK.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-navy-900 p-6 text-white lg:p-8">
            <p className="eyebrow text-electric-400">Before you write</p>
            <h2 className="mt-3 font-display text-xl font-bold">What speeds up a quote</h2>
            <ul className="mt-4 space-y-3 text-[13px] leading-relaxed text-white/65">
              <li>Manufacturer part numbers or our RNR Technology SKUs</li>
              <li>Quantities per line, even if approximate</li>
              <li>Delivery city and required-by date</li>
              <li>Any configuration: memory, storage, imaging, asset tags</li>
              <li>Whether pricing needs to be reseller-tier or end-user</li>
            </ul>
            <Link href="/quote" className="btn btn-primary btn-md mt-6 w-full">
              Start a quotation
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
