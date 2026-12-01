import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StockPill } from "@/components/catalog/ProductCard";
import { ListingForm } from "@/components/marketplace/ListingForm";
import { StatusBadge } from "@/components/marketplace/StatusBadge";
import {
  deleteListingAsAdminAction,
  saveAdminListingAction,
  setListingStatusAction,
} from "@/lib/actions/admin";
import { listBrands, listCategories } from "@/lib/data/catalog";
import { getListingForAdmin } from "@/lib/data/marketplace";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Review listing" };
export const dynamic = "force-dynamic";

export default async function AdminListingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const listingId = Number(id);
  if (!Number.isInteger(listingId) || listingId <= 0) notFound();

  const listing = await getListingForAdmin(listingId);
  if (!listing) notFound();

  const query = await searchParams;
  const saved = query.saved === "1";
  const updated = query.updated === "1";
  const error = typeof query.error === "string" ? query.error : "";

  const [brands, categories] = await Promise.all([listBrands(), listCategories()]);

  const availability =
    listing.quantity <= 0
      ? "backorder"
      : listing.quantity < listing.lowStockThreshold
        ? "low_stock"
        : "in_stock";

  return (
    <div className="grid gap-5">
      <div>
        <Link href="/admin/marketplace" className="text-[12px] font-semibold text-mist-500 hover:text-navy-900">
          ← Listing review
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">{listing.name}</h2>
            <p className="mt-1 font-mono text-[11.5px] text-mist-400">
              {listing.sku} · {listing.brandName} · {listing.categoryName}
            </p>
          </div>
          <StatusBadge status={listing.status} />
        </div>
      </div>

      {saved ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          Listing content saved. The status was not changed.
        </div>
      ) : null}

      {updated ? (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          Listing status updated and the public catalogue refreshed.
        </div>
      ) : null}

      {error ? (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
          role="alert"
        >
          {error === "reason"
            ? "Add a short reason so the seller knows what to fix."
            : "That status change could not be applied."}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className="card p-5">
          <h3 className="text-sm font-semibold">Seller</h3>
          <div className="mt-3 grid gap-2 text-[12.5px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Trading name</span>
              <span className="font-semibold">{listing.vendorName}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Seller reference</span>
              <span className="font-mono text-[12px]">
                VND-{String(listing.vendorId).padStart(4, "0")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Seller status</span>
              <StatusBadge status={listing.vendorStatus} kind="vendor" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Submitted</span>
              <span>{formatDate(listing.submittedAt)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Last review</span>
              <span>{listing.reviewedAt ? formatDate(listing.reviewedAt) : "—"}</span>
            </div>
          </div>
          <Link
            href="/admin/vendors"
            className="mt-4 inline-block text-[11.5px] font-semibold text-electric-600 hover:underline"
          >
            Manage seller profiles
          </Link>
        </section>

        <section className="card p-5">
          <h3 className="text-sm font-semibold">Commercials</h3>
          <div className="mt-3 grid gap-2 text-[12.5px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Private asking price</span>
              <span className="font-semibold">
                {formatMoney(listing.askingPrice, listing.currency) ?? "Not provided"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Currency</span>
              <span>{listing.currency}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Condition</span>
              <span>{listing.condition}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Stock</span>
              <StockPill availability={availability} stock={listing.quantity} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-mist-500">Ships from</span>
              <span>{listing.countryOfStock || "—"}</span>
            </div>
          </div>
          <p className="mt-4 rounded-lg bg-mist-50 px-3 py-2 text-[11px] leading-relaxed text-mist-500">
            Asking price is internal. It is never rendered on the public product page or exposed by the
            catalogue view.
          </p>
        </section>
      </div>

      <section className="card p-5">
        <h3 className="text-sm font-semibold">Review decision</h3>
        <p className="mt-1 text-[12px] leading-relaxed text-mist-500">
          Approval publishes the listing under the seller&apos;s name. Rejecting or requesting changes
          notifies the seller through the dashboard with your reason.
        </p>

        {listing.statusReason ? (
          <p className="mt-3 rounded-lg border border-mist-200 bg-mist-50 px-3 py-2 text-[12px] leading-relaxed text-mist-600">
            <span className="font-semibold">Current note: </span>
            {listing.statusReason}
          </p>
        ) : null}

        <form action={setListingStatusAction} className="mt-4 grid gap-3 sm:grid-cols-[12rem_1fr] sm:items-end">
          <input type="hidden" name="id" value={listing.id} />
          <div>
            <label htmlFor="decision-status" className="label mb-1 text-[10px]">
              New status
            </label>
            <select
              id="decision-status"
              name="status"
              defaultValue={listing.status}
              className="field h-10 text-[12.5px]"
            >
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="changes_requested">Changes requested</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div>
            <label htmlFor="decision-reason" className="label mb-1 text-[10px]">
              Reason for the seller
            </label>
            <textarea
              id="decision-reason"
              name="reason"
              rows={2}
              defaultValue={listing.statusReason}
              className="field text-[12.5px]"
              placeholder="Required for rejection or changes requested."
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-md">
              Update status
            </button>
          </div>
        </form>
      </section>

      <section className="card p-5">
        <h3 className="text-sm font-semibold text-rose-700">Remove listing</h3>
        <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-mist-500">
          Permanently deletes the seller listing and its images. Quote history keeps the product name,
          and the seller sees the listing disappear from their dashboard.
        </p>
        <details className="mt-3">
          <summary className="inline-flex cursor-pointer rounded-full border border-rose-200 px-3 py-1.5 text-[11.5px] font-semibold text-rose-600">
            Delete listing
          </summary>
          <form action={deleteListingAsAdminAction} className="mt-3">
            <input type="hidden" name="id" value={listing.id} />
            <button type="submit" className="btn btn-sm bg-rose-600 text-white hover:bg-rose-700">
              Permanently delete listing
            </button>
          </form>
        </details>
      </section>

      <div>
        <h3 className="mb-3 text-sm font-semibold">Edit listing content</h3>
        <ListingForm
          action={saveAdminListingAction}
          mode="admin"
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
          submitLabel="Save listing content"
        />
      </div>
    </div>
  );
}
