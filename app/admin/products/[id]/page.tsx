import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductForm } from "@/components/admin/ProductForm";
import { getHouseProduct, listTaxonomy } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Edit company product" };
export const dynamic = "force-dynamic";

export default async function EditHouseProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) notFound();

  const [product, taxonomy] = await Promise.all([getHouseProduct(productId), listTaxonomy()]);
  if (!product) notFound();

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin/products" className="text-[12px] font-semibold text-mist-500 hover:text-navy-900">
            ← Company products
          </Link>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight">{product.name}</h2>
          <p className="mt-1 font-mono text-[11.5px] text-mist-500">
            {product.sku} · /products/{product.slug}
          </p>
        </div>
        <Link href={`/products/${product.slug}`} className="btn btn-outline btn-sm">
          View public page
        </Link>
      </div>
      <ProductForm
        product={product}
        brands={taxonomy.brands.map((brand) => ({ id: brand.id, name: brand.name }))}
        categories={taxonomy.categories.map((category) => ({ id: category.id, name: category.name }))}
      />
    </div>
  );
}
