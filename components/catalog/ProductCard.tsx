import Link from "next/link";

import { asDeviceKind, DeviceArt } from "@/components/catalog/DeviceArt";
import { AddToQuoteButton, CompareButton } from "@/components/quote/QuoteActions";
import type { ProductSummary } from "@/lib/data/catalog";
import { cx, stockMeta } from "@/lib/format";

interface ProductCardProps {
  product: ProductSummary;
  view?: "grid" | "list";
  pricingEnabled?: boolean;
}

export function StockPill({ availability, stock }: { availability: string; stock: number }) {
  const meta = stockMeta(availability);
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10.5px] font-semibold",
        meta.chip,
      )}
    >
      <span className={cx("h-1.5 w-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {meta.label}
      {stock > 0 && stock < 30 ? <span className="font-medium opacity-70">· {stock}</span> : null}
    </span>
  );
}

function ProductArt({ product }: { product: ProductSummary }) {
  if (product.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={product.thumbnailUrl ?? product.imageUrl}
        alt={`${product.brandName} ${product.name}`}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain p-3"
      />
    );
  }
  return (
    <DeviceArt
      kind={asDeviceKind(product.categoryArt)}
      accent={product.brandAccent}
      label={`${product.brandName} ${product.name}`}
    />
  );
}

export function ProductCard({ product, view = "grid" }: ProductCardProps) {
  if (view === "list") {
    return (
      <article className="group flex flex-col gap-4 rounded-md border border-mist-200 bg-white p-3 transition hover:border-mist-300 hover:shadow-[0_10px_30px_-20px_rgba(8,17,32,0.4)] sm:flex-row sm:items-stretch sm:gap-5">
        <Link
          href={`/products/${product.slug}`}
          className="block w-full shrink-0 overflow-hidden rounded border border-mist-100 bg-mist-50 sm:w-[190px]"
        >
          <span className="block aspect-[4/3]">
            <ProductArt product={product} />
          </span>
        </Link>
        <div className="min-w-0 flex-1 py-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-electric-700">
              {product.brandName}
            </span>
            <span className="text-[10.5px] text-mist-400">{product.categoryName}</span>
          </div>
          <h3 className="mt-1 text-[15px] font-semibold leading-snug">
            <Link href={`/products/${product.slug}`} className="transition hover:text-electric-700">
              {product.name}
            </Link>
          </h3>
          <p className="mt-1.5 line-clamp-1 text-[12.5px] text-mist-500">{product.shortSpecs}</p>
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[10.5px]">
            <div className="flex gap-1.5">
              <dt className="font-semibold uppercase tracking-[0.08em] text-mist-400">MPN</dt>
              <dd className="font-mono text-mist-600">{product.mpn || product.model || "—"}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="font-semibold uppercase tracking-[0.08em] text-mist-400">SKU</dt>
              <dd className="font-mono text-mist-600">{product.sku}</dd>
            </div>
          </dl>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <StockPill availability={product.availability} stock={product.stock} />
            <span className="text-[10.5px] text-mist-400">{product.leadTime}</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-row flex-wrap items-center gap-2 border-t border-mist-100 pt-3 sm:w-[158px] sm:flex-col sm:items-stretch sm:justify-center sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <Link href={`/quote?product=${product.slug}`} className="btn btn-primary btn-sm">
            Request a Quote
          </Link>
          <Link href={`/products/${product.slug}`} className="btn btn-outline btn-sm">
            View details
          </Link>
          <div className="flex items-center justify-between gap-3 px-1 text-[10.5px]">
            <AddToQuoteButton slug={product.slug} name={product.name} sku={product.sku} className="!h-auto !border-0 !p-0 !text-[10.5px]" />
            <CompareButton slug={product.slug} compact />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-md border border-mist-200 bg-white transition duration-150 hover:border-mist-300 hover:shadow-[0_12px_32px_-22px_rgba(8,17,32,0.45)]">
      <Link
        href={`/products/${product.slug}`}
        className="relative block overflow-hidden border-b border-mist-100 bg-mist-50"
        aria-label={`View ${product.name}`}
      >
        <span className="block aspect-[16/10] p-2.5">
          <ProductArt product={product} />
        </span>
        <span className="absolute left-2.5 top-2.5 rounded-sm border border-mist-200 bg-white/95 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.09em] text-navy-800">
          {product.brandName}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-3.5">
        <p className="text-[10px] font-medium text-mist-400">{product.categoryName}</p>
        <h3 className="mt-1 line-clamp-2 min-h-[2.45rem] text-[13.5px] font-semibold leading-snug">
          <Link href={`/products/${product.slug}`} className="transition hover:text-electric-700">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-mist-500">
          {product.shortSpecs}
        </p>

        <dl className="mt-3 space-y-1 border-t border-mist-100 pt-2.5 text-[10px]">
          <div className="flex justify-between gap-2">
            <dt className="font-semibold uppercase tracking-[0.08em] text-mist-400">MPN</dt>
            <dd className="truncate font-mono text-mist-600">{product.mpn || product.model || "—"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-semibold uppercase tracking-[0.08em] text-mist-400">SKU</dt>
            <dd className="truncate font-mono text-mist-600">{product.sku}</dd>
          </div>
        </dl>

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StockPill availability={product.availability} stock={product.stock} />
            <span className="text-[9.5px] text-mist-400">{product.leadTime}</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <Link href={`/quote?product=${product.slug}`} className="btn btn-primary btn-sm !px-2 text-[11px]">
              Request Quote
            </Link>
            <Link href={`/products/${product.slug}`} className="btn btn-outline btn-sm !px-2 text-[11px]">
              Details
            </Link>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
            <AddToQuoteButton slug={product.slug} name={product.name} sku={product.sku} className="!h-auto !border-0 !p-0 !text-[10px]" />
            <CompareButton slug={product.slug} compact />
          </div>
        </div>
      </div>
    </article>
  );
}
