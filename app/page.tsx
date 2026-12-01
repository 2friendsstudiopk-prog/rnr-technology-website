import Link from "next/link";

import { ProductCard } from "@/components/catalog/ProductCard";
import { asDeviceKind, DeviceArt } from "@/components/catalog/DeviceArt";
import { getContent } from "@/lib/data/admin";
import { isPricingEnabled } from "@/lib/db/schema";
import {
  listBrands,
  listCategories,
  listFeatured,
  listGenerations,
  listProducts,
  listSubcategories,
  type CategorySummary,
} from "@/lib/data/catalog";

export const dynamic = "force-dynamic";

const SERVICE_POINTS = [
  {
    title: "Stock visibility",
    body: "Availability confirmed against our distribution inventory before we quote.",
  },
  {
    title: "Multi-product quotes",
    body: "One reference for endpoints, infrastructure, accessories and licensing.",
  },
  {
    title: "USA & UK delivery",
    body: "Trade supply and delivery across the United States and United Kingdom.",
  },
  {
    title: "Configuration desk",
    body: "Memory, storage, imaging and asset tagging before hardware ships.",
  },
];

const DEPARTMENT_LINKS = [
  { label: "Laptops", href: "/categories/laptops-computers" },
  { label: "Servers", href: "/categories/servers-workstations" },
  { label: "Networking", href: "/categories/networking-equipment" },
  { label: "Storage", href: "/categories/storage-solutions" },
  { label: "LTO Tape", href: "/categories/lto-tape-storage" },
  { label: "Displays", href: "/categories/monitors-displays" },
  { label: "Components", href: "/categories/components-peripherals" },
];

function CategoryTile({
  category,
  subcategories,
}: {
  category: CategorySummary;
  subcategories: { name: string; productCount: number }[];
}) {
  return (
    <div className="group flex min-h-[9.5rem] flex-col rounded-md border border-mist-200 bg-white p-3.5 transition hover:border-electric-300 hover:shadow-[0_8px_24px_-18px_rgba(8,17,32,0.35)]">
      <div className="flex items-start gap-3">
        <span className="h-12 w-14 shrink-0 overflow-hidden rounded border border-mist-100 bg-mist-50">
          <DeviceArt kind={asDeviceKind(category.art)} label={category.name} />
        </span>
        <span className="min-w-0">
          <Link
            href={`/categories/${category.slug}`}
            className="block text-[13px] font-bold leading-snug text-navy-900 transition hover:text-electric-700"
          >
            {category.name}
          </Link>
          <span className="mt-0.5 block text-[10.5px] text-mist-400">{category.productCount} products</span>
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-mist-100 pt-2.5">
        {subcategories.slice(0, 3).map((subcategory) => (
          <Link
            key={subcategory.name}
            href={`/categories/${category.slug}?type=${encodeURIComponent(subcategory.name)}`}
            className="text-[10.5px] text-mist-500 transition hover:text-electric-700"
          >
            {subcategory.name}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default async function HomePage() {
  const [categories, featured, latest, brands, subcategories, content, pricingEnabled, ltoMedia, generations] =
    await Promise.all([
      listCategories(),
      listFeatured(4),
      listProducts({ perPage: 4, sort: "newest" }),
      listBrands(),
      listSubcategories(),
      getContent(),
      isPricingEnabled(),
      listProducts({ category: "lto-tape-storage", perPage: 8, sort: "featured" }),
      listGenerations(),
    ]);

  const totalProducts = categories.reduce((sum, category) => sum + category.productCount, 0);
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
  const subcategoriesByCategory = new Map<string, { name: string; productCount: number }[]>();
  for (const subcategory of subcategories) {
    const current = subcategoriesByCategory.get(subcategory.categorySlug) ?? [];
    current.push({ name: subcategory.name, productCount: subcategory.productCount });
    subcategoriesByCategory.set(subcategory.categorySlug, current);
  }

  const heroCategories = ["servers-workstations", "networking-equipment", "laptops-computers"]
    .map((slug) => categoryBySlug.get(slug))
    .filter((category): category is CategorySummary => Boolean(category));

  return (
    <>
      <section className="border-b border-mist-200 bg-[#eef3f9]">
        <div className="container-x py-5">
          <nav aria-label="Departments" className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-mist-500">
            <span className="font-bold uppercase tracking-[0.12em] text-electric-700">Shop departments</span>
            {DEPARTMENT_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="transition hover:text-navy-900">
                {item.label}
              </Link>
            ))}
            <Link href="/categories" className="ml-auto hidden text-electric-700 hover:underline sm:block">
              All categories →
            </Link>
          </nav>

          <div className="grid gap-4 lg:grid-cols-[1fr_370px]">
            <div className="relative min-h-[390px] overflow-hidden rounded-md bg-navy-950 p-6 text-white sm:p-9 lg:min-h-[430px]">
              <div className="grid-noise absolute inset-0 opacity-60" aria-hidden="true" />
              <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-electric-500/25 blur-[100px]" aria-hidden="true" />
              <div className="relative z-10 max-w-[34rem]">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-electric-400">
                  {content.hero_eyebrow || "RNR Technology"}
                </p>
                <h1 className="mt-4 font-display text-[2.05rem] font-extrabold leading-[1.06] tracking-[-0.045em] sm:text-[3.2rem]">
                  The technology behind business, delivered.
                </h1>
                <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-white/65 sm:text-sm">
                  {content.hero_subtitle ||
                    "Business computing, networking, infrastructure and licensing for trade buyers in the USA and UK. Built around accurate availability and one consolidated quotation."}
                </p>
                <div className="mt-7 flex flex-wrap gap-2.5">
                  <Link href="/products" className="btn btn-primary btn-md">
                    Shop the catalog
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link href="/quote" className="btn btn-ghost-light btn-md">
                    Request a quote
                  </Link>
                </div>
                <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-white/10 pt-5">
                  <div>
                    <dt className="text-[9.5px] uppercase tracking-[0.14em] text-white/40">Catalog SKUs</dt>
                    <dd className="mt-1 font-display text-xl font-bold">{totalProducts}</dd>
                  </div>
                  <div>
                    <dt className="text-[9.5px] uppercase tracking-[0.14em] text-white/40">Manufacturer lines</dt>
                    <dd className="mt-1 font-display text-xl font-bold">{brands.length}</dd>
                  </div>
                  <div>
                    <dt className="text-[9.5px] uppercase tracking-[0.14em] text-white/40">Trade markets</dt>
                    <dd className="mt-1 font-display text-xl font-bold">US · UK</dd>
                  </div>
                </dl>
              </div>
              <div className="absolute bottom-0 right-0 hidden w-[44%] translate-x-6 translate-y-3 opacity-90 lg:block" aria-hidden="true">
                <div className="aspect-[4/3]">
                  <DeviceArt kind="server" tone="dark" accent="#5B8CFF" label="Enterprise server infrastructure" />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <Link
                href="/categories/servers-workstations"
                className="group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-md border border-mist-200 bg-white p-5 transition hover:border-electric-300"
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-electric-700">Infrastructure</p>
                  <h2 className="mt-2 font-display text-xl font-bold leading-snug">Servers, storage and data-center power</h2>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-mist-500">
                    Rack-ready infrastructure from {heroCategories[0]?.productCount ?? 0} server configurations.
                  </p>
                </div>
                <span className="mt-4 text-xs font-bold text-electric-700">Shop infrastructure →</span>
                <span className="absolute -bottom-8 -right-8 h-36 w-36 opacity-90 transition group-hover:scale-105">
                  <DeviceArt kind="server" label="Servers" />
                </span>
              </Link>

              <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2 lg:col-span-1 lg:grid-cols-2">
                <Link
                  href="/categories/networking-equipment"
                  className="group rounded-md border border-mist-200 bg-white p-4 transition hover:border-electric-300"
                >
                  <span className="block h-9 w-11 overflow-hidden rounded border border-mist-100 bg-mist-50">
                    <DeviceArt kind="network" label="Networking" />
                  </span>
                  <h2 className="mt-3 text-[13px] font-bold leading-snug">Networking</h2>
                  <p className="mt-1 text-[10.5px] text-mist-500">
                    {heroCategories[1]?.productCount ?? 0} switches, APs and routers
                  </p>
                </Link>
                <Link
                  href="/categories/laptops-computers"
                  className="group rounded-md border border-mist-200 bg-white p-4 transition hover:border-electric-300"
                >
                  <span className="block h-9 w-11 overflow-hidden rounded border border-mist-100 bg-mist-50">
                    <DeviceArt kind="laptop" label="Computers and laptops" />
                  </span>
                  <h2 className="mt-3 text-[13px] font-bold leading-snug">Computers & laptops</h2>
                  <p className="mt-1 text-[10.5px] text-mist-500">
                    {heroCategories[2]?.productCount ?? 0} business models
                  </p>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-mist-200 bg-white">
        <div className="container-x grid grid-cols-1 divide-y divide-mist-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          {SERVICE_POINTS.map((point) => (
            <div key={point.title} className="flex gap-3 px-1 py-4 sm:px-5">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-electric-100 text-electric-700">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                  <path d="M3 8.5l3 3 7-7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <h2 className="text-[12px] font-bold">{point.title}</h2>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-mist-500">{point.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x py-10 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-mist-200 pb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-electric-700">Catalog</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight">Shop by category</h2>
          </div>
          <Link href="/categories" className="btn btn-outline btn-sm">
            View all categories
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            "laptops-computers",
            "desktops-pcs",
            "servers-workstations",
            "networking-equipment",
            "storage-solutions",
            "lto-tape-storage",
            "monitors-displays",
            "components-peripherals",
            "software-licensing",
          ]
            .map((slug) => categories.find((category) => category.slug === slug))
            .filter((category): category is CategorySummary => Boolean(category))
            .map((category) => (
            <CategoryTile
              key={category.slug}
              category={category}
              subcategories={subcategoriesByCategory.get(category.slug) ?? []}
            />
          ))}
        </div>
      </section>

      {ltoMedia.items.length > 0 ? (
        <section className="border-b border-mist-200 bg-white">
          <div className="container-x py-10 lg:py-14">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-mist-200 pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-electric-700">
                  Tape storage
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight">
                  Featured LTO media
                </h2>
                <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-mist-500">
                  Cartridges, WORM media and barcode labels from HPE, IBM and Fujifilm, photographed
                  from the manufacturer part number.
                </p>
              </div>
              <Link href="/categories/lto-tape-storage" className="btn btn-outline btn-sm">
                Shop LTO tape
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
                Generation
              </span>
              {generations.map((generation) => (
                <Link
                  key={generation.generation}
                  href={`/products?category=lto-tape-storage&generation=${encodeURIComponent(generation.generation)}`}
                  className="rounded border border-mist-200 px-2.5 py-1.5 text-[11px] font-semibold text-mist-600 transition hover:border-electric-300 hover:text-electric-700"
                >
                  {generation.generation} ({generation.productCount})
                </Link>
              ))}
              <Link
                href="/products?category=lto-tape-storage"
                className="ml-auto text-[11px] font-bold text-electric-700 hover:underline"
              >
                All LTO products →
              </Link>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ltoMedia.items.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} pricingEnabled={pricingEnabled} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="border-y border-mist-200 bg-mist-50">
        <div className="container-x py-9 lg:py-11">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-electric-700">Manufacturers</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight">Popular brands</h2>
            </div>
            <Link href="/brands" className="text-xs font-bold text-electric-700 hover:underline">
              All manufacturer lines →
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-mist-200 bg-mist-200 sm:grid-cols-3 lg:grid-cols-5">
            {brands.slice(0, 10).map((brand) => (
              <Link
                key={brand.slug}
                href={`/brands/${brand.slug}`}
                className="group flex min-h-[82px] flex-col items-center justify-center bg-white px-3 py-4 text-center transition hover:bg-mist-50"
              >
                <span className="font-display text-[17px] font-extrabold tracking-tight text-navy-900 transition group-hover:text-electric-700">
                  {brand.name}
                </span>
                <span className="mt-1 text-[9.5px] uppercase tracking-[0.1em] text-mist-400">
                  {brand.productCount} products
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-10 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-mist-200 pb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-electric-700">Recommended</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight">Featured products</h2>
          </div>
          <Link href="/products?sort=featured" className="btn btn-outline btn-sm">
            Shop all featured
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} pricingEnabled={pricingEnabled} />
          ))}
        </div>
      </section>

      <section className="container-x pb-10 lg:pb-14">
        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="relative overflow-hidden rounded-md bg-electric-700 p-6 text-white sm:p-8">
            <div className="absolute -right-6 -top-12 h-56 w-56 rounded-full border-[32px] border-white/10" aria-hidden="true" />
            <div className="relative max-w-lg">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">Solutions desk</p>
              <h2 className="mt-2 font-display text-2xl font-bold leading-tight sm:text-3xl">
                Infrastructure configured before it ships.
              </h2>
              <p className="mt-3 text-[13px] leading-relaxed text-white/70">
                Send us the workload, site and delivery window. We will return a consolidated
                configuration with availability, licensing and lead times.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/quote" className="btn btn-light btn-sm">
                  Build a quote
                </Link>
                <Link href="/contact" className="btn btn-ghost-light btn-sm">
                  Talk to a specialist
                </Link>
              </div>
            </div>
          </div>
          <div className="rounded-md border border-mist-200 bg-mist-50 p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-electric-700">Workplace</p>
            <h2 className="mt-2 font-display text-xl font-bold leading-snug">
              Standardise the endpoint estate.
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-mist-500">
              Business laptops, docks, displays and accessories from the manufacturer lines your
              service desk already supports.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/categories/laptops-computers" className="rounded border border-mist-200 bg-white px-3 py-2 text-[11px] font-semibold hover:border-electric-300">
                Laptops →
              </Link>
              <Link href="/categories/monitors-displays" className="rounded border border-mist-200 bg-white px-3 py-2 text-[11px] font-semibold hover:border-electric-300">
                Displays →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-mist-200 bg-white">
        <div className="container-x py-10 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-mist-200 pb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-electric-700">Latest arrivals</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight">New in the catalog</h2>
            </div>
            <Link href="/products?sort=newest" className="text-xs font-bold text-electric-700 hover:underline">
              View all new arrivals →
            </Link>
          </div>
          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            {latest.items.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} view="list" />
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-10 lg:py-14">
        <div className="grid gap-6 border-y border-mist-200 py-7 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "One account", body: "Catalog access, quotations and order history in one place." },
            { title: "One reference", body: "A single quotation reference across every product line." },
            { title: "One desk", body: "Named support for availability, configuration and delivery." },
            { title: "Two markets", body: "Trade supply into the USA and UK from one team." },
          ].map((item) => (
            <div key={item.title}>
              <h2 className="font-display text-lg font-bold">{item.title}</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-mist-500">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-navy-950 text-white">
        <div className="container-x flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between lg:py-12">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-electric-400">Ready to source?</p>
            <h2 className="mt-2 font-display text-2xl font-bold leading-tight sm:text-3xl">
              Send the requirement. We will build the quote.
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-white/55">
              Model numbers, quantities and a delivery window are enough to start.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link href="/quote" className="btn btn-primary btn-md">
              Request a Quote
            </Link>
            <Link href="/register" className="btn btn-ghost-light btn-md">
              Open a trade account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
