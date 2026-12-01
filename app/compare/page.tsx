import type { Metadata } from "next";
import Link from "next/link";

import { asDeviceKind, DeviceArt } from "@/components/catalog/DeviceArt";
import { getProductsBySlugs, type ProductDetail } from "@/lib/data/catalog";
import { cx, stockMeta } from "@/lib/format";

export const metadata: Metadata = {
  title: "Compare products",
  description:
    "Compare up to four business hardware products by condition, warranty, stock and delivery terms.",
  alternates: { canonical: "/compare" },
};

export const dynamic = "force-dynamic";

function firstSpec(product: ProductDetail): { label: string; value: string }[] {
  return product.specs.slice(0, 5).map(([, label, value]) => ({ label, value }));
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = typeof params.items === "string" ? params.items : "";
  const slugs = Array.from(new Set(raw.split(",").map((value) => value.trim()).filter(Boolean))).slice(0, 4);
  const products = await getProductsBySlugs(slugs);

  function removeHref(slug: string): string {
    const remaining = slugs.filter((value) => value !== slug);
    return remaining.length ? `/compare?items=${remaining.join(",")}` : "/compare";
  }

  return (
    <div className="bg-mist-50">
      <div className="border-b border-mist-200 bg-white">
        <div className="container-x py-10 lg:py-12">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-400">
            <Link href="/" className="hover:text-navy-800">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-mist-600">Compare</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">Compare hardware</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist-600">
                Shortlist up to four catalogue products. Compare condition, warranty, stock and
                delivery terms side by side, then request one quotation.
              </p>
            </div>
            <Link href="/products" className="btn btn-outline btn-sm">
              Add more products
            </Link>
          </div>
        </div>
      </div>

      <div className="container-x py-9 lg:py-12">
        {products.length === 0 ? (
          <div className="card px-6 py-16 text-center">
            <p className="text-sm font-semibold">Nothing selected yet</p>
            <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-mist-500">
              Use the Compare button on any product card or product page. Your selection is kept in
              this browser and appears here.
            </p>
            <Link href="/products" className="btn btn-primary btn-sm mt-4">
              Browse the catalogue
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] text-mist-500">
                {products.length} of 4 selected · pricing is private, so compare the commercial terms
                below instead.
              </p>
              <Link href="/quote" className="btn btn-primary btn-sm">
                Request a quote for these
              </Link>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-mist-200 bg-white">
              <table className="w-full min-w-[46rem] border-collapse text-left text-[12.5px]">
                <thead>
                  <tr>
                    <th className="w-36 border-b border-mist-200 bg-mist-50 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">
                      Product
                    </th>
                    {products.map((product) => (
                      <th key={product.slug} className="min-w-[13rem] border-b border-l border-mist-200 px-4 py-4 align-top">
                        <div className="overflow-hidden rounded-lg bg-mist-50">
                          <div className="aspect-[4/3]">
                            {product.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <DeviceArt kind={asDeviceKind(product.categoryArt)} accent={product.brandAccent} label={product.name} />
                            )}
                          </div>
                        </div>
                        <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.1em] text-electric-600">
                          {product.brandName}
                        </p>
                        <Link href={`/products/${product.slug}`} className="mt-0.5 block text-[13px] font-semibold leading-snug hover:text-electric-600">
                          {product.name}
                        </Link>
                        <Link href={removeHref(product.slug)} className="mt-1 inline-block text-[10.5px] font-semibold text-mist-400 hover:text-rose-600">
                          Remove
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: "SKU", render: (p: ProductDetail) => <span className="font-mono">{p.sku}</span> },
                    { label: "MPN", render: (p: ProductDetail) => <span className="font-mono">{p.mpn || "—"}</span> },
                    { label: "Category", render: (p: ProductDetail) => p.categoryName },
                    { label: "Condition", render: (p: ProductDetail) => p.condition },
                    { label: "Warranty", render: (p: ProductDetail) => p.warranty },
                    {
                      label: "Availability",
                      render: (p: ProductDetail) => {
                        const meta = stockMeta(p.availability);
                        return (
                          <span className={cx("inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-semibold", meta.chip)}>
                            {meta.label}
                          </span>
                        );
                      },
                    },
                    { label: "Stock", render: (p: ProductDetail) => (p.stock > 0 ? `${p.stock} units` : "On allocation") },
                    { label: "Fulfilment", render: () => "RNR Technology" },
                    { label: "Ships from", render: (p: ProductDetail) => p.shipsFrom },
                    { label: "Lead time", render: (p: ProductDetail) => p.leadTime },
                  ].map((row) => (
                    <tr key={row.label} className="border-b border-mist-100">
                      <th scope="row" className="bg-mist-50/60 px-4 py-2.5 text-left text-[10.5px] font-semibold uppercase tracking-[0.06em] text-mist-500">
                        {row.label}
                      </th>
                      {products.map((product) => (
                        <td key={product.slug} className="border-l border-mist-100 px-4 py-2.5 align-top text-mist-700">
                          {row.render(product)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-b border-mist-100">
                    <th scope="row" className="bg-mist-50/60 px-4 py-2.5 text-left text-[10.5px] font-semibold uppercase tracking-[0.06em] text-mist-500">
                      Key specs
                    </th>
                    {products.map((product) => (
                      <td key={product.slug} className="border-l border-mist-100 px-4 py-2.5 align-top">
                        <ul className="grid gap-1">
                          {firstSpec(product).map((spec) => (
                            <li key={`${product.slug}-${spec.label}`}>
                              <span className="text-mist-400">{spec.label}:</span> {spec.value}
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="bg-mist-50/60 px-4 py-3" />
                    {products.map((product) => (
                      <td key={product.slug} className="border-l border-mist-100 px-4 py-3">
                        <Link href={`/quote?product=${product.slug}`} className="btn btn-dark btn-sm w-full justify-center">
                          Request quote
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-[11.5px] leading-relaxed text-mist-500">
              Stock is held and dispatched by RNR Technology; our desk issues and manages the quotation.
              Delivery is available within the USA and UK only.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
