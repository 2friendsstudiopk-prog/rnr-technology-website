import type { Metadata } from "next";
import Link from "next/link";

import { countProducts, listBrands } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "RNR Technology is a US-based B2B distributor supplying business computing and infrastructure to resellers and IT teams in the USA and UK.",
  alternates: { canonical: "/about" },
};

export const dynamic = "force-dynamic";

const CAPABILITIES = [
  {
    title: "Configure before dispatch",
    body: "Memory, storage, imaging, BIOS settings and asset tagging completed in our depot, so devices arrive deployable and serial numbers arrive in a spreadsheet.",
  },
  {
    title: "Stock you can quote against",
    body: "Inventory is held in San Jose, Dallas and London. Availability shown in the catalogue is the same data our sales desk quotes from — not a marketing estimate.",
  },
  {
    title: "One quotation, many products",
    body: "A single requirement covering laptops, servers and networking is consolidated into one reference with one lead time and one account manager.",
  },
  {
    title: "Warranty admin absorbed",
    body: "We raise manufacturer cases, arrange collection and chase credits. Your team stays on delivery, not on hold.",
  },
];

const PROCESS = [
  { step: "01", title: "Share the requirement", body: "Model, quantity, delivery window. A spreadsheet or a part number is enough." },
  { step: "02", title: "Receive a quotation", body: "Availability, trade price and lead time in one document, typically within 24 hours." },
  { step: "03", title: "Approve and configure", body: "We build to your spec and confirm serials before anything ships." },
  { step: "04", title: "Delivery and aftercare", body: "Consolidated delivery to site, with RMA handling for the life of the warranty." },
];

export default async function AboutPage() {
  const [products, brands] = await Promise.all([countProducts(), listBrands()]);

  return (
    <div className="bg-white">
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="absolute inset-0 grid-noise opacity-60" aria-hidden="true" />
        <div className="container-x relative py-16 lg:py-24">
          <p className="eyebrow text-electric-400">About RNR Technology</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] sm:text-5xl">
            A distribution business built around the quote, not the catalogue
          </h1>
          <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-white/65">
            RNR Technology is headquartered in North Bellmore, New York, and supplies business computing
            and infrastructure to resellers, MSPs and in-house IT teams in the United States and United
            Kingdom only. We catalogue {products} live SKUs and hold the positions we publish.
          </p>
          <div className="mt-10 grid max-w-2xl grid-cols-2 gap-6 border-t border-white/10 pt-7 sm:grid-cols-4">
            {[
              { value: "2009", label: "Founded" },
              { value: String(brands.length), label: "Manufacturer lines" },
              { value: "2", label: "Distribution hubs" },
              { value: "24h", label: "Quote turnaround" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-2xl font-bold">{stat.value}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-white/40">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-16 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="eyebrow">How we operate</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">
              Distribution is a service business
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-mist-600">
              Anyone can list a part number. What resellers actually need is certainty: that the
              stock is there, that the configuration is right, and that someone answers when a
              delivery goes wrong.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-mist-600">
              We keep two hubs, a configuration bench and a small named sales team so accounts get a
              person rather than a ticket queue.
            </p>
            <Link href="/contact" className="btn btn-dark btn-md mt-6">
              Meet the sales desk
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {CAPABILITIES.map((item) => (
              <div key={item.title} className="card p-5">
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-mist-500">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-mist-200 bg-mist-50">
        <div className="container-x py-16 lg:py-20">
          <p className="eyebrow">Process</p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">
            From requirement to delivery
          </h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map((item) => (
              <li key={item.step} className="card p-5">
                <span className="font-mono text-[11px] font-semibold text-electric-600">
                  {item.step}
                </span>
                <h3 className="mt-2 text-sm font-semibold">{item.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-mist-500">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-x py-16 lg:py-20">
        <div className="relative overflow-hidden rounded-md bg-navy-950 px-6 py-10 text-white sm:px-10">
          <div className="absolute inset-0 grid-noise opacity-50" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Open a trade account
              </h2>
              <p className="mt-2 max-w-xl text-sm text-white/60">
                Registration takes two minutes. Verification usually completes the same business day.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className="btn btn-primary btn-md">
                Open a Trade Account
              </Link>
              <Link href="/contact" className="btn btn-ghost-light btn-md">
                Contact sales
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
