import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { StockPill } from "@/components/catalog/ProductCard";
import { ListingForm } from "@/components/marketplace/ListingForm";
import { StatusBadge } from "@/components/marketplace/StatusBadge";
import { deleteListingAction, saveListingAction } from "@/lib/actions/vendor";
import { requireUser } from "@/lib/auth";
import { listBrands, listCategories } from "@/lib/data/catalog";
import { getVendorByUserId, getVendorListing } from "@/lib/data/marketplace";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Edit listing" };
export const dynamic = "force-dynamic";

export default async function EditListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser("/portal/products");
  if (user.role === "admin") redirect("/admin");

  const vendor = await getVendorByUserId(user.id);
  if (!vendor) redirect("/portal");

  const { id } = await params;
  const listingId = Number(id);
  if (!Number.isInteger(listingId) || listingId <= 0) notFound();

  const listing = await getVendorListing(vendor.id, listingId);
  if (!listing) notFound();

  const query = await searchParams;
  const saved = query.saved === "1";
  const created = query.created === "1";

  const [brands, categories] = await Promise.all([listBrands(), listCategories()]);
  const suspended = listing.status === "suspended";

  const availability =
    listing.quantity <= 0
      ? "backorder"
      : listing.quantity < listing.lowStockThreshold
        ? "low_stock"
        : "in_stock";

  return (
    <div className="grid gap-5">
      <div>
        <Link href="/portal/products" className="text-[12px] font-semibold text-mist-500 hover:text-navy-900">
          ← My products
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">{listing.name}</h2>
            <p className="mt-1 font-mono text-[11.5px] text-mist-400">
              {listing.sku} · {listing.categoryName} · {listing.brandName}
            </p>
          </div>
          <StatusBadge status={listing.status} />
        </div>
      </div>

      {created ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          Listing submitted for review. You can keep editing until a reviewer picks it up.
        </div>
      ) : null}

      {saved ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          Changes saved. The listing is back in the review queue.
        </div>
      ) : null}

      {listing.status === "changes_requested" || listing.status === "rejected" ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-[12.5px] font-semibold text-amber-900">Reviewer feedback</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-amber-800">
            {listing.statusReason || "An administrator asked for changes before this listing can be approved."}
          </p>
        </div>
      ) : null}

      {suspended ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <p className="text-[12.5px] font-semibold text-rose-900">Listing suspended</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-rose-800">
            {listing.statusReason ||
              "This listing is hidden from the catalogue and cannot be edited. Contact the marketplace desk."}
          </p>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Stock</p>
          <div className="mt-2">
            <StockPill availability={availability} stock={listing.quantity} />
          </div>
          <Link
            href="/portal/inventory"
            className="mt-2 inline-block text-[11.5px] font-semibold text-electric-600 hover:underline"
          >
            Manage inventory
          </Link>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Submitted</p>
          <p className="mt-2 text-[13px] font-semibold">{formatDate(listing.submittedAt)}</p>
          <p className="mt-1 text-[11px] text-mist-400">
            {listing.reviewedAt ? `Reviewed ${formatDate(listing.reviewedAt)}` : "Not reviewed yet"}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Private price</p>
          <p className="mt-2 text-[13px] font-semibold">
            {listing.askingPrice === null
              ? "Quotation on request"
              : `${listing.currency} ${listing.askingPrice.toLocaleString("en-US", { maximumFractionDigits: 2 })}`}
          </p>
          <p className="mt-1 text-[11px] text-mist-400">Never shown publicly</p>
        </div>
      </div>

      {suspended ? null : (
        <ListingForm
          action={saveListingAction}
          mode="vendor"
          values={{
            id: listing.id,
            name: listing.name,
            brandId: listing.brandId,
            categoryId: listing.categoryId,
            model: listing.model,
            mpn: listing.mpn,
            shipsFrom: listing.shipsFrom,
            leadTime: listing.leadTime,
            shippingNotes: listing.shippingNotes,
            sku: listing.sku,
            shortSpecs: listing.shortSpecs,
            description: listing.description,
            features: listing.features,
            specs: listing.specs,
            warranty: listing.warranty,
            condition: listing.condition,
            countryOfStock: listing.countryOfStock,
            askingPrice: listing.askingPrice,
            currency: listing.currency,
            quantity: listing.quantity,
            lowStockThreshold: listing.lowStockThreshold,
            images: listing.images.map((image) => ({ id: image.id, url: image.url, alt: image.alt })),
          }}
          brands={brands.map((brand) => ({ id: brand.id, name: brand.name }))}
          categories={categories.map((category) => ({ id: category.id, name: category.name }))}
          submitLabel="Save and resubmit"
        />
      )}

      <section className="card p-5">
        <h3 className="text-sm font-semibold text-rose-700">Delete this listing</h3>
        <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-mist-500">
          The listing and its images are removed permanently. Quote history keeps the product name
          and quantity, so past inquiries remain readable.
        </p>
        <details className="mt-3">
          <summary className="inline-flex cursor-pointer rounded-full border border-rose-200 px-3 py-1.5 text-[11.5px] font-semibold text-rose-600">
            Delete listing
          </summary>
          <form action={deleteListingAction} className="mt-3">
            <input type="hidden" name="id" value={listing.id} />
            <button type="submit" className="btn btn-sm bg-rose-600 text-white hover:bg-rose-700">
              Permanently delete
            </button>
          </form>
        </details>
      </section>
    </div>
  );
}
