import type { Metadata } from "next";
import Link from "next/link";

import { listBrands } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Manufacturer lines",
  description:
    "Browse the manufacturer brands available through RNR Technology, including Dell, HP, Lenovo, Cisco, HPE, Intel, AMD, NVIDIA, Samsung and Microsoft.",
  alternates: { canonical: "/brands" },
};

export const dynamic = "force-dynamic";

export default async function BrandsPage() {
  const brands = await listBrands();
  const featured = brands.filter((brand) => brand.featured).slice(0, 8);

  return (
    <div className="bg-white">
      <div className="border-b border-mist-200 bg-[#eef3f9]">
        <div className="container-x py-8 lg:py-10">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-500">
            <Link href="/" className="hover:text-navy-900">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-mist-700">Brands</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-electric-700">Manufacturer lines</p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Technology brands we carry
              </h1>
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-mist-600">
                {brands.length} manufacturer lines across workplace computing, infrastructure,
                components, power and commercial software.
              </p>
            </div>
            <Link href="/products" className="btn btn-dark btn-sm">Shop all products</Link>
          </div>
        </div>
      </div>

      <div className="container-x py-8 lg:py-12">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-mist-200 pb-5">
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Featured brands</span>
          {featured.map((brand) => (
            <Link
              key={brand.slug}
              href={`/brands/${brand.slug}`}
              className="font-display text-lg font-extrabold tracking-tight text-navy-900 transition hover:text-electric-700"
            >
              {brand.name}
            </Link>
          ))}
          <span className="ml-auto text-[11px] text-mist-400">{brands.length} lines</span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {brands.map((brand) => (
            <Link
              key={brand.slug}
              href={`/brands/${brand.slug}`}
              className="group flex flex-col rounded-md border border-mist-200 bg-white p-4 transition hover:border-electric-300 hover:shadow-[0_10px_28px_-22px_rgba(8,17,32,0.4)]"
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className="grid h-11 w-11 place-items-center rounded-[4px] text-[12px] font-bold text-white"
                  style={{ backgroundColor: brand.accent }}
                  aria-hidden="true"
                >
                  {brand.name.slice(0, 2)}
                </span>
                <span className="rounded border border-mist-200 px-2 py-0.5 text-[9.5px] font-semibold text-mist-500">
                  {brand.productCount} SKUs
                </span>
              </div>
              <h2 className="mt-4 font-display text-lg font-bold leading-none text-navy-900 group-hover:text-electric-700">
                {brand.name}
              </h2>
              <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-mist-500">
                {brand.tagline}
              </p>
              <p className="mt-auto pt-4 text-[10px] text-mist-400">
                {brand.country} · since {brand.founded}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
