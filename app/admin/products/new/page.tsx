import type { Metadata } from "next";
import Link from "next/link";

import { ProductForm } from "@/components/admin/ProductForm";
import { listTaxonomy } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Add company product" };
export const dynamic = "force-dynamic";

export default async function NewHouseProductPage() {
  const taxonomy = await listTaxonomy();

  return (
    <div className="grid gap-5">
      <div>
        <Link href="/admin/products" className="text-[12px] font-semibold text-mist-500 hover:text-navy-900">
          ← Company products
        </Link>
        <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Add company product</h2>
        <p className="mt-1 text-[12.5px] text-mist-500">
          Creates a RNR Technology-owned SKU. Public pricing remains hidden; buyers request a quotation.
        </p>
      </div>
      <ProductForm
        brands={taxonomy.brands.map((brand) => ({ id: brand.id, name: brand.name }))}
        categories={taxonomy.categories.map((category) => ({ id: category.id, name: category.name }))}
      />
    </div>
  );
}
