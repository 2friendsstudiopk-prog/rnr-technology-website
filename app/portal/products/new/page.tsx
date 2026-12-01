import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ListingForm } from "@/components/marketplace/ListingForm";
import { saveListingAction } from "@/lib/actions/vendor";
import { requireUser } from "@/lib/auth";
import { listBrands, listCategories } from "@/lib/data/catalog";
import { getVendorByUserId } from "@/lib/data/marketplace";

export const metadata: Metadata = { title: "Add product" };
export const dynamic = "force-dynamic";

export default async function NewListingPage() {
  const user = await requireUser("/portal/products/new");
  if (user.role === "admin") redirect("/admin");

  const vendor = await getVendorByUserId(user.id);
  if (!vendor) redirect("/portal");

  if (vendor.status !== "approved") {
    return (
      <div className="card p-6">
        <h2 className="font-display text-xl font-bold tracking-tight">Listing submission is locked</h2>
        <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-mist-600">
          {vendor.status === "pending"
            ? "Your seller profile is still being verified. Once an administrator approves it, you can submit products for review."
            : `Your seller profile is suspended${vendor.statusReason ? `: ${vendor.statusReason}` : "."} Contact the marketplace desk before adding listings.`}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/portal" className="btn btn-outline btn-sm">
            Back to overview
          </Link>
          <Link href="/contact" className="btn btn-primary btn-sm">
            Contact the desk
          </Link>
        </div>
      </div>
    );
  }

  const [brands, categories] = await Promise.all([listBrands(), listCategories()]);

  return (
    <div className="grid gap-5">
      <div>
        <Link href="/portal/products" className="text-[12px] font-semibold text-mist-500 hover:text-navy-900">
          ← My products
        </Link>
        <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Add new product</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
          Submit one SKU per listing. Approved records stay in the private sourcing queue; supplier
          identity and pricing are never shown on the public storefront.
        </p>
      </div>

      <ListingForm
        action={saveListingAction}
        mode="vendor"
        brands={brands.map((brand) => ({ id: brand.id, name: brand.name }))}
        categories={categories.map((category) => ({ id: category.id, name: category.name }))}
        submitLabel="Submit for review"
      />
    </div>
  );
}
