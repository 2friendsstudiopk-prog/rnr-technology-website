import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { asDeviceKind, DeviceArt } from "@/components/catalog/DeviceArt";
import { ProductCard, StockPill } from "@/components/catalog/ProductCard";
import { AddToQuoteButton, CompareButton } from "@/components/quote/QuoteActions";
import { getProduct, listRelated } from "@/lib/data/catalog";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found" };

  return {
    title: `${product.name} — ${product.sku}`,
    description: `${product.brandName} ${product.name}: ${product.shortSpecs}. ${product.categoryName} available from RNR Technology.`,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${product.name} (${product.sku})`,
      description: product.shortSpecs,
      type: "website",
    },
  };
}

const AVAILABILITY_SCHEMA: Record<string, string> = {
  in_stock: "https://schema.org/InStock",
  low_stock: "https://schema.org/LimitedAvailability",
  pre_order: "https://schema.org/PreOrder",
  backorder: "https://schema.org/BackOrder",
};

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const related = await listRelated(product.slug, product.categorySlug, 4);
  const groups: { name: string; rows: [string, string][] }[] = [];
  for (const [group, label, value] of product.specs) {
    let bucket = groups.find((entry) => entry.name === group);
    if (!bucket) {
      bucket = { name: group, rows: [] };
      groups.push(bucket);
    }
    bucket.rows.push([label, value]);
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    mpn: product.mpn || product.model,
    description: product.shortSpecs,
    category: product.categoryName,
    brand: { "@type": "Brand", name: product.brandName },
    offers: {
      "@type": "Offer",
      availability: AVAILABILITY_SCHEMA[product.availability] ?? AVAILABILITY_SCHEMA.in_stock,
      itemCondition:
        product.condition === "New"
          ? "https://schema.org/NewCondition"
          : "https://schema.org/RefurbishedCondition",
      seller: { "@type": "Organization", name: "RNR Technology" },
    },
  };

  return (
    <div className="bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="border-b border-mist-200 bg-mist-50">
        <div className="container-x py-5">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[11px] text-mist-500">
            <Link href="/" className="transition hover:text-navy-900">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/products" className="transition hover:text-navy-900">
              Products
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/categories/${product.categorySlug}`}
              className="transition hover:text-navy-900"
            >
              {product.categoryName}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="max-w-[16rem] truncate text-mist-700">{product.name}</span>
          </nav>
        </div>
      </div>

      <div className="container-x py-10 pb-24 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.95fr] lg:gap-14">
          <div>
            <div className="overflow-hidden rounded-2xl border border-mist-200 bg-mist-50">
              <div className="aspect-[4/3]">
                {product.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.imageUrl}
                    srcSet={
                      product.images[0]?.thumbnailUrl
                        ? `${product.images[0].thumbnailUrl} 480w, ${product.imageUrl} 1400w`
                        : undefined
                    }
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    alt={`${product.brandName} ${product.name}`}
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-contain p-4"
                  />
                ) : (
                  <DeviceArt
                    kind={asDeviceKind(product.categoryArt)}
                    accent={product.brandAccent}
                    label={`${product.brandName} ${product.name}`}
                  />
                )}
              </div>
            </div>
            {product.images[0]?.attribution ? (
              <p className="mt-2 text-[10.5px] leading-relaxed text-mist-400">
                Image source:{" "}
                {/icecat/i.test(product.images[0].attribution) ? (
                  <a
                    href="https://icecat.biz"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-electric-600 hover:underline"
                  >
                    Specs Icecat
                  </a>
                ) : (
                  product.images[0].attribution
                )}
                . Product content is provided “as is”; manufacturer terms may apply.
              </p>
            ) : null}
            {product.images.length > 0 ? (
              <div className="mt-3 grid grid-cols-5 gap-3">
                {product.images.slice(0, 5).map((image) => (
                  <div
                    key={image.url}
                    className="overflow-hidden rounded-lg border border-mist-200 bg-mist-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.thumbnailUrl}
                      alt={image.alt || product.name}
                      loading="lazy"
                      decoding="async"
                      className="aspect-square h-full w-full object-contain p-1.5"
                    />
                  </div>
                ))}
              </div>
            ) : null}

            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-mist-200 p-3">
                <dt className="text-[10px] uppercase tracking-[0.12em] text-mist-400">Condition</dt>
                <dd className="mt-1 text-sm font-semibold">{product.condition}</dd>
              </div>
              <div className="rounded-xl border border-mist-200 p-3">
                <dt className="text-[10px] uppercase tracking-[0.12em] text-mist-400">Warranty</dt>
                <dd className="mt-1 text-[13px] font-semibold leading-snug">{product.warranty}</dd>
              </div>
              <div className="rounded-xl border border-mist-200 p-3">
                <dt className="text-[10px] uppercase tracking-[0.12em] text-mist-400">Stock</dt>
                <dd className="mt-1 text-sm font-semibold">
                  {product.stock > 0 ? `${product.stock} units` : "On allocation"}
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <Link
              href={`/brands/${product.brandSlug}`}
              className="text-[11px] font-bold uppercase tracking-[0.16em] text-electric-600 transition hover:text-electric-700"
            >
              {product.brandName}
            </Link>
            <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight sm:text-[2.4rem]">
              {product.name}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-mist-600">{product.shortSpecs}</p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StockPill availability={product.availability} stock={product.stock} />
              <span className="chip">{product.categoryName}</span>
              <span className="chip font-mono">{product.sku}</span>
              <span className="chip border-electric-100 bg-electric-100/50 text-electric-700">
                RNR Technology catalogue
              </span>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-xl border border-mist-200 bg-mist-50 p-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-900 text-[11px] font-bold text-white">
                NX
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
                  Fulfilled by
                </p>
                <p className="mt-0.5 text-[13px] font-semibold">RNR Technology</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-mist-500">
                  Stock is held and dispatched by RNR Technology. Your quotation, configuration and delivery
                  are managed by our account desk.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-mist-200 bg-mist-50 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-mist-400">Model</p>
                    <p className="mt-1 font-mono text-[12.5px] font-medium text-navy-900">
                      {product.model || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-mist-400">MPN</p>
                    <p className="mt-1 font-mono text-[12.5px] font-medium text-navy-900">
                      {product.mpn || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-mist-400">SKU</p>
                    <p className="mt-1 font-mono text-[12.5px] font-medium text-navy-900">{product.sku}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-mist-400">Fulfilment</p>
                    <p className="mt-1 text-[12.5px] font-medium text-navy-900">RNR Technology</p>
                  </div>
                </div>
                <p className="max-w-[11rem] text-right text-[11px] leading-relaxed text-mist-500">
                  Trade pricing is shared with your account manager on quotation.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <Link href={`/quote?product=${product.slug}`} className="btn btn-primary btn-lg">
                Request a Quote
              </Link>
              <Link href="/contact" className="btn btn-outline btn-lg">
                Ask about configuration
              </Link>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <AddToQuoteButton slug={product.slug} name={product.name} sku={product.sku} className="justify-center" />
              <CompareButton slug={product.slug} className="justify-center" />
            </div>

            <div className="mt-5 rounded-xl border border-mist-200 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
                Shipping &amp; delivery
              </p>
              <dl className="mt-2 grid gap-2 text-[12.5px] sm:grid-cols-2">
                <div>
                  <dt className="text-mist-500">Dispatch</dt>
                  <dd className="font-medium">Ships from {product.shipsFrom}</dd>
                </div>
                <div>
                  <dt className="text-mist-500">Estimated lead time</dt>
                  <dd className="font-medium">{product.leadTime}</dd>
                </div>
                <div>
                  <dt className="text-mist-500">Delivery area</dt>
                  <dd className="font-medium">USA &amp; UK only</dd>
                </div>
                <div>
                  <dt className="text-mist-500">Shipping terms</dt>
                  <dd className="font-medium">{product.shippingNotes || "Quoted per destination"}</dd>
                </div>
              </dl>
              <p className="mt-2 text-[11px] leading-relaxed text-mist-400">
                Freight and transit are confirmed on your quotation. We do not ship outside the United
                States or United Kingdom.
              </p>
            </div>

            <ul className="mt-6 grid gap-2.5 text-[13px] text-mist-600">
              <li className="flex items-start gap-2">
                <CheckIcon />
                {`Original ${product.brandName} hardware — warranty terms confirmed on quotation`}
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon />
                {product.availability === "in_stock"
                  ? `In stock now — estimated ${product.leadTime}`
                  : product.availability === "low_stock"
                    ? "Limited allocation — confirm quantity with the sales desk"
                    : "Lead time confirmed on quotation"}
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon />
                Depot configuration, imaging and asset tagging available
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_0.95fr] lg:gap-14">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">Overview</h2>
            <div className="prose-body mt-3 max-w-prose text-[14px]">
              {product.description.split("\n").map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>
            <p className="mt-4 text-[13px] leading-relaxed text-mist-500">
              Part of our {product.categoryName.toLowerCase()} range from{" "}
              <Link href={`/brands/${product.brandSlug}`} className="font-medium text-electric-600 hover:underline">
                {product.brandName}
              </Link>
              . {product.brandTagline}.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">Key features</h2>
            <ul className="mt-4 grid gap-2.5">
              {product.features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2.5 rounded-lg border border-mist-200 bg-mist-50/60 p-3 text-[13px] leading-relaxed text-mist-700"
                >
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-electric-500/10 text-electric-600">
                    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" aria-hidden="true">
                      <path d="M2.5 6.2l2.3 2.3 4.7-4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14">
          <h2 className="font-display text-xl font-bold tracking-tight">Technical specifications</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {groups.map((group) => (
              <div key={group.name} className="card overflow-hidden">
                <h3 className="border-b border-mist-200 bg-mist-50 px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-mist-500">
                  {group.name}
                </h3>
                <table className="w-full text-[13px]">
                  <tbody>
                    {group.rows.map(([label, value]) => (
                      <tr key={`${group.name}-${label}`} className="border-b border-mist-100 last:border-0">
                        <th
                          scope="row"
                          className="w-[38%] px-4 py-2.5 text-left font-medium text-mist-500"
                        >
                          {label}
                        </th>
                        <td className="px-4 py-2.5 text-navy-900">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>

        {related.length > 0 ? (
          <div className="mt-16 border-t border-mist-200 pt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-display text-xl font-bold tracking-tight">
                Related {product.categoryName.toLowerCase()}
              </h2>
              <Link href={`/categories/${product.categorySlug}`} className="btn btn-outline btn-sm">
                View category
              </Link>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-mist-200 bg-white/95 p-2.5 shadow-[0_-8px_24px_-18px_rgba(8,17,32,0.4)] backdrop-blur lg:hidden">
        <div className="container-x flex gap-2">
          <Link href={`/quote?product=${product.slug}`} className="btn btn-primary btn-md flex-1">
            Request a Quote
          </Link>
          <Link href="/contact" className="btn btn-outline btn-md">
            Ask the desk
          </Link>
        </div>
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" fill="none" aria-hidden="true">
      <path d="M2.5 8.4l3.4 3.4L13.5 4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
