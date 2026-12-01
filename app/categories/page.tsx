import type { Metadata } from "next";
import Link from "next/link";

import { asDeviceKind, DeviceArt } from "@/components/catalog/DeviceArt";
import { listCategories, listSubcategories } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Product categories",
  description:
    "Browse the RNR Technology catalog by department: laptops, desktops, servers, networking, storage, displays, components, accessories and software licensing.",
  alternates: { canonical: "/categories" },
};

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const [categories, subcategories] = await Promise.all([listCategories(), listSubcategories()]);
  const total = categories.reduce((sum, category) => sum + category.productCount, 0);
  const byCategory = new Map<string, { name: string; productCount: number }[]>();
  for (const subcategory of subcategories) {
    const current = byCategory.get(subcategory.categorySlug) ?? [];
    current.push({ name: subcategory.name, productCount: subcategory.productCount });
    byCategory.set(subcategory.categorySlug, current);
  }

  return (
    <div className="bg-white">
      <div className="border-b border-mist-200 bg-[#eef3f9]">
        <div className="container-x py-8 lg:py-10">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-500">
            <Link href="/" className="hover:text-navy-900">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-mist-700">Categories</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-electric-700">Catalog departments</p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Browse the catalog
              </h1>
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-mist-600">
                {total} products across {categories.length} departments. Every listing shows the
                manufacturer part number and is quoted privately for your account.
              </p>
            </div>
            <div className="flex gap-2">
              <Link href="/products" className="btn btn-dark btn-sm">All products</Link>
              <Link href="/brands" className="btn btn-outline btn-sm">Shop by brand</Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container-x py-8 lg:py-12">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
            const types = byCategory.get(category.slug) ?? [];
            return (
              <div
                key={category.slug}
                className="group flex flex-col rounded-md border border-mist-200 bg-white p-4 transition hover:border-electric-300 hover:shadow-[0_10px_28px_-22px_rgba(8,17,32,0.4)]"
              >
                <div className="flex items-start gap-4">
                  <span className="h-16 w-20 shrink-0 overflow-hidden rounded border border-mist-100 bg-mist-50">
                    <DeviceArt kind={asDeviceKind(category.art)} label={category.name} />
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/categories/${category.slug}`}
                      className="font-display text-[15px] font-bold leading-snug transition hover:text-electric-700"
                    >
                      {category.name}
                    </Link>
                    <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-mist-400">
                      {category.productCount} products
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-mist-500">
                      {category.description}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-1 flex-wrap content-start gap-x-3 gap-y-1.5 border-t border-mist-100 pt-3">
                  {types.slice(0, 5).map((type) => (
                    <Link
                      key={type.name}
                      href={`/categories/${category.slug}?type=${encodeURIComponent(type.name)}`}
                      className="text-[10.5px] text-mist-500 transition hover:text-electric-700"
                    >
                      {type.name}
                      <span className="ml-1 text-mist-300">{type.productCount}</span>
                    </Link>
                  ))}
                </div>
                <Link
                  href={`/categories/${category.slug}`}
                  className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-electric-700"
                >
                  Shop {category.name.toLowerCase()} <span aria-hidden="true">→</span>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
