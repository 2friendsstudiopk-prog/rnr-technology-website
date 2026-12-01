"use client";

import { useActionState } from "react";

import { SpecEditor } from "@/components/marketplace/SpecEditor";
import type { FormState } from "@/lib/actions/vendor";
import type { Spec } from "@/lib/data/types";
import { CONDITIONS } from "@/lib/format";

export interface ListingFormValues {
  id: number;
  name: string;
  brandId: number;
  categoryId: number;
  model: string;
  mpn: string;
  shipsFrom: string;
  leadTime: string;
  shippingNotes: string;
  sku: string;
  shortSpecs: string;
  description: string;
  features: string[];
  specs: Spec[];
  warranty: string;
  condition: string;
  countryOfStock: string;
  askingPrice: number | null;
  currency: string;
  quantity: number;
  lowStockThreshold: number;
  images: { id: number; url: string; alt: string }[];
}

interface ListingFormProps {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  mode: "vendor" | "admin";
  brands: { id: number; name: string }[];
  categories: { id: number; name: string }[];
  values?: ListingFormValues;
  submitLabel: string;
}

const INITIAL: FormState = { status: "idle" };

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-[12px] font-medium text-rose-600" role="alert">
      {message}
    </p>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
      {description ? <p className="mt-1 text-[12.5px] leading-relaxed text-mist-500">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function ListingForm({
  action,
  mode,
  brands,
  categories,
  values,
  submitLabel,
}: ListingFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL);

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      {values?.id ? <input type="hidden" name="id" value={values.id} /> : null}

      {state.status === "error" && state.message ? (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
          role="alert"
        >
          {state.message}
        </div>
      ) : null}

      <Section
        title="Product identity"
        description="Buyers search by model and part number, so match the manufacturer documentation exactly."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="listing-name" className="label">
              Product name
            </label>
            <input
              id="listing-name"
              name="name"
              defaultValue={values?.name}
              className="field"
              placeholder="Cisco Catalyst 9200L 48-port switch"
              required
              aria-invalid={Boolean(state.fieldErrors?.name)}
            />
            <ErrorText message={state.fieldErrors?.name} />
          </div>

          <div>
            <label htmlFor="listing-brand" className="label">
              Brand
            </label>
            <select
              id="listing-brand"
              name="brandId"
              defaultValue={values?.brandId ?? ""}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.brandId)}
            >
              <option value="" disabled>
                Select a brand
              </option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
            <ErrorText message={state.fieldErrors?.brandId} />
          </div>

          <div>
            <label htmlFor="listing-category" className="label">
              Category
            </label>
            <select
              id="listing-category"
              name="categoryId"
              defaultValue={values?.categoryId ?? ""}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.categoryId)}
            >
              <option value="" disabled>
                Select a category
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <ErrorText message={state.fieldErrors?.categoryId} />
          </div>

          <div>
            <label htmlFor="listing-model" className="label">
              Model number
            </label>
            <input
              id="listing-model"
              name="model"
              defaultValue={values?.model}
              className="field"
              placeholder="C9200L-48P-4G-E"
              aria-invalid={Boolean(state.fieldErrors?.model)}
            />
            <ErrorText message={state.fieldErrors?.model} />
          </div>

          <div>
            <label htmlFor="listing-mpn" className="label">
              Manufacturer part number (MPN)
            </label>
            <input
              id="listing-mpn"
              name="mpn"
              defaultValue={values?.mpn}
              className="field font-mono"
              placeholder="C9200L-48P-4G-E"
              aria-invalid={Boolean(state.fieldErrors?.mpn)}
            />
            <ErrorText message={state.fieldErrors?.mpn} />
          </div>

          <div>
            <label htmlFor="listing-sku" className="label">
              Internal SKU
            </label>
            <input
              id="listing-sku"
              name="sku"
              defaultValue={values?.sku}
              className="field font-mono"
              placeholder="C9200L-48P-4G-E"
              required
              aria-invalid={Boolean(state.fieldErrors?.sku)}
            />
            <ErrorText message={state.fieldErrors?.sku} />
            <p className="mt-1 text-[11px] text-mist-400">Unique within your own listings.</p>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="listing-short-specs" className="label">
              One-line specification
            </label>
            <input
              id="listing-short-specs"
              name="shortSpecs"
              defaultValue={values?.shortSpecs}
              className="field"
              placeholder="48-port PoE+ managed switch, 4×1G SFP uplinks"
              required
              aria-invalid={Boolean(state.fieldErrors?.shortSpecs)}
            />
            <ErrorText message={state.fieldErrors?.shortSpecs} />
          </div>
        </div>
      </Section>

      <Section
        title="Description and features"
        description="Written for a technical buyer. Lead with what the hardware is and what it is for."
      >
        <div className="grid gap-4">
          <div>
            <label htmlFor="listing-description" className="label">
              Description
            </label>
            <textarea
              id="listing-description"
              name="description"
              defaultValue={values?.description}
              rows={6}
              className="field"
              placeholder="What the product is, which deployments it suits, and what is included in the box."
              required
              aria-invalid={Boolean(state.fieldErrors?.description)}
            />
            <ErrorText message={state.fieldErrors?.description} />
          </div>

          <div>
            <label htmlFor="listing-features" className="label">
              Key features
            </label>
            <textarea
              id="listing-features"
              name="features"
              defaultValue={values?.features.join("\n")}
              rows={5}
              className="field"
              placeholder={"One feature per line\nLayer 3 switching with 48 PoE+ ports\nStackable with 8 members"}
              aria-invalid={Boolean(state.fieldErrors?.features)}
            />
            <ErrorText message={state.fieldErrors?.features} />
            <p className="mt-1 text-[11px] text-mist-400">One feature per line, up to 12 lines.</p>
          </div>
        </div>
      </Section>

      <Section
        title="Technical specifications"
        description="Grouped rows become the specification table on the product page. Leave a row fully blank to skip it."
      >
        <SpecEditor initial={values?.specs ?? []} />
        <ErrorText message={state.fieldErrors?.specs} />
      </Section>

      <Section
        title="Stock and commercial terms"
        description={
          mode === "vendor"
            ? "Your asking price is never published. The marketplace desk uses it to prepare buyer quotations."
            : "Private asking price is visible to administrators only and never reaches the public catalogue."
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="listing-condition" className="label">
              Condition
            </label>
            <select
              id="listing-condition"
              name="condition"
              defaultValue={values?.condition ?? "New"}
              className="field"
              required
            >
              {CONDITIONS.map((condition) => (
                <option key={condition} value={condition}>
                  {condition}
                </option>
              ))}
            </select>
            <ErrorText message={state.fieldErrors?.condition} />
          </div>

          <div>
            <label htmlFor="listing-country" className="label">
              Ships from
            </label>
            <select
              id="listing-country"
              name="countryOfStock"
              defaultValue={values?.shipsFrom ?? values?.countryOfStock ?? "United States"}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.countryOfStock)}
            >
              <option value="United States">United States</option>
              <option value="United Kingdom">United Kingdom</option>
            </select>
            <ErrorText message={state.fieldErrors?.countryOfStock} />
          </div>

          <div>
            <label htmlFor="listing-lead-time" className="label">
              Estimated lead time
            </label>
            <input
              id="listing-lead-time"
              name="leadTime"
              defaultValue={values?.leadTime}
              className="field"
              placeholder="3–5 business days"
              required
              aria-invalid={Boolean(state.fieldErrors?.leadTime)}
            />
            <ErrorText message={state.fieldErrors?.leadTime} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="listing-shipping-notes" className="label">
              Shipping and delivery notes
            </label>
            <input
              id="listing-shipping-notes"
              name="shippingNotes"
              defaultValue={values?.shippingNotes}
              className="field"
              placeholder="Palletised freight, 2-day courier, collection available…"
              aria-invalid={Boolean(state.fieldErrors?.shippingNotes)}
            />
            <ErrorText message={state.fieldErrors?.shippingNotes} />
          </div>

          <div>
            <label htmlFor="listing-quantity" className="label">
              Available quantity
            </label>
            <input
              id="listing-quantity"
              name="quantity"
              type="number"
              min={0}
              step={1}
              defaultValue={values?.quantity ?? 0}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.quantity)}
            />
            <ErrorText message={state.fieldErrors?.quantity} />
            <p className="mt-1 text-[11px] text-mist-400">
              Zero units publishes the listing as backorder.
            </p>
          </div>

          <div>
            <label htmlFor="listing-threshold" className="label">
              Low-stock threshold
            </label>
            <input
              id="listing-threshold"
              name="lowStockThreshold"
              type="number"
              min={0}
              step={1}
              defaultValue={values?.lowStockThreshold ?? 10}
              className="field"
              aria-invalid={Boolean(state.fieldErrors?.lowStockThreshold)}
            />
            <ErrorText message={state.fieldErrors?.lowStockThreshold} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="listing-warranty" className="label">
              Warranty details
            </label>
            <input
              id="listing-warranty"
              name="warranty"
              defaultValue={values?.warranty}
              className="field"
              placeholder="3-year manufacturer warranty, advance replacement"
              required
              aria-invalid={Boolean(state.fieldErrors?.warranty)}
            />
            <ErrorText message={state.fieldErrors?.warranty} />
          </div>

          <div>
            <label htmlFor="listing-price" className="label">
              Private asking price
            </label>
            <input
              id="listing-price"
              name="askingPrice"
              type="number"
              min={0}
              step="0.01"
              defaultValue={values?.askingPrice ?? ""}
              className="field"
              placeholder="Leave blank for quotation on request"
              aria-invalid={Boolean(state.fieldErrors?.askingPrice)}
            />
            <ErrorText message={state.fieldErrors?.askingPrice} />
          </div>

          <div>
            <label htmlFor="listing-currency" className="label">
              Currency
            </label>
            <select
              id="listing-currency"
              name="currency"
              defaultValue={values?.currency ?? "USD"}
              className="field"
            >
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
            </select>
          </div>
        </div>
      </Section>

      <Section
        title="Product images"
        description="Up to five images, 4 MB each. JPEG, PNG, WebP or AVIF. Without images the catalogue uses a generated device illustration."
      >
        {values?.images.length ? (
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {values.images.map((image) => (
              <label
                key={image.id}
                className="group relative block cursor-pointer overflow-hidden rounded-lg border border-mist-200 bg-mist-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={image.alt || "Product image"}
                  className="aspect-square h-full w-full object-cover"
                />
                <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-navy-900/80 px-2 py-1.5 text-[11px] font-medium text-white">
                  <input type="checkbox" name="removeImage" value={image.id} className="accent-rose-500" />
                  Remove
                </span>
              </label>
            ))}
          </div>
        ) : null}

        <label htmlFor="listing-images" className="label">
          Add images
        </label>
        <input
          id="listing-images"
          name="images"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="block w-full cursor-pointer rounded-lg border border-dashed border-mist-300 bg-mist-50 px-4 py-6 text-[13px] text-mist-500 file:mr-3 file:rounded-full file:border-0 file:bg-navy-900 file:px-4 file:py-2 file:text-[12px] file:font-semibold file:text-white"
          aria-invalid={Boolean(state.fieldErrors?.images)}
        />
        <ErrorText message={state.fieldErrors?.images} />
      </Section>

      <div className="flex flex-col gap-3 rounded-xl border border-mist-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-[12px] leading-relaxed text-mist-500">
          {mode === "vendor"
            ? "Submitting sends the listing for review. It appears in the public catalogue only after approval; edits return it to the review queue."
            : "Administrator edits do not change the listing status. Use the review panel to publish or reject."}
        </p>
        <button type="submit" className="btn btn-primary btn-lg shrink-0" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
