"use client";

import { useActionState } from "react";

import { SpecEditor } from "@/components/marketplace/SpecEditor";
import { saveHouseProductAction } from "@/lib/actions/admin-catalog";
import type { FormState } from "@/lib/actions/vendor";
import type { HouseProduct } from "@/lib/data/admin";
import type { Spec } from "@/lib/data/types";
import { AVAILABILITY, CONDITIONS } from "@/lib/format";

const INITIAL: FormState = { status: "idle" };

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-[12px] font-medium text-rose-600" role="alert">
      {message}
    </p>
  );
}

export function ProductForm({
  product,
  brands,
  categories,
}: {
  product?: HouseProduct;
  brands: { id: number; name: string }[];
  categories: { id: number; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(saveHouseProductAction, INITIAL);
  const specs: Spec[] = product?.specs ?? [];

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      {product ? <input type="hidden" name="id" value={product.id} /> : null}

      {state.status === "error" && state.message ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700" role="alert">
          {state.message}
        </div>
      ) : null}

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold tracking-tight">Product identity</h2>
        <p className="mt-1 text-[12.5px] text-mist-500">
          Company-owned stock. Seller listings are managed separately under Listing review.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="product-name" className="label">
              Product name
            </label>
            <input
              id="product-name"
              name="name"
              defaultValue={product?.name}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.name)}
            />
            <ErrorText message={state.fieldErrors?.name} />
          </div>
          {product ? (
            <div className="sm:col-span-2">
              <label htmlFor="product-slug" className="label">
                URL slug
              </label>
              <div className="flex items-center gap-2">
                <span className="shrink-0 font-mono text-[12px] text-mist-500">/products/</span>
                <input
                  id="product-slug"
                  name="slug"
                  defaultValue={product.slug}
                  className="field font-mono"
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(state.fieldErrors?.slug)}
                />
              </div>
              <p className="mt-1 text-[11.5px] text-mist-500">
                Must be unique. Changing it moves the public page to a new URL and the old link stops
                working.
              </p>
              <ErrorText message={state.fieldErrors?.slug} />
            </div>
          ) : null}
          <div>
            <label htmlFor="product-brand" className="label">
              Brand
            </label>
            <select id="product-brand" name="brandId" defaultValue={product?.brandId ?? ""} className="field" required>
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
            <label htmlFor="product-category" className="label">
              Category
            </label>
            <select
              id="product-category"
              name="categoryId"
              defaultValue={product?.categoryId ?? ""}
              className="field"
              required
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
            <label htmlFor="product-model" className="label">
              Model number
            </label>
            <input id="product-model" name="model" defaultValue={product?.model} className="field" />
            <ErrorText message={state.fieldErrors?.model} />
          </div>
          <div>
            <label htmlFor="product-mpn" className="label">
              Manufacturer part number (MPN)
            </label>
            <input id="product-mpn" name="mpn" defaultValue={product?.mpn} className="field font-mono" />
            <ErrorText message={state.fieldErrors?.mpn} />
          </div>
          <div>
            <label htmlFor="product-gtin" className="label">
              GTIN (optional)
            </label>
            <input id="product-gtin" name="gtin" defaultValue={product?.gtin} className="field font-mono" inputMode="numeric" />
          </div>
          <div>
            <label htmlFor="product-upc" className="label">
              UPC (optional)
            </label>
            <input id="product-upc" name="upc" defaultValue={product?.upc} className="field font-mono" inputMode="numeric" />
          </div>
          <div>
            <label htmlFor="product-ean" className="label">
              EAN (optional)
            </label>
            <input id="product-ean" name="ean" defaultValue={product?.ean} className="field font-mono" inputMode="numeric" />
          </div>
          <div>
            <label htmlFor="product-sku" className="label">
              SKU
            </label>
            <input
              id="product-sku"
              name="sku"
              defaultValue={product?.sku}
              className="field font-mono"
              required
              aria-invalid={Boolean(state.fieldErrors?.sku)}
            />
            <ErrorText message={state.fieldErrors?.sku} />
          </div>
          <div>
            <label htmlFor="product-condition" className="label">
              Condition
            </label>
            <select
              id="product-condition"
              name="condition"
              defaultValue={product?.condition ?? "New"}
              className="field"
            >
              {CONDITIONS.map((condition) => (
                <option key={condition} value={condition}>
                  {condition}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="product-short" className="label">
              One-line specification
            </label>
            <input
              id="product-short"
              name="shortSpecs"
              defaultValue={product?.shortSpecs}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.shortSpecs)}
            />
            <ErrorText message={state.fieldErrors?.shortSpecs} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="product-description" className="label">
              Description
            </label>
            <textarea
              id="product-description"
              name="description"
              defaultValue={product?.description}
              rows={5}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.description)}
            />
            <ErrorText message={state.fieldErrors?.description} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="product-features" className="label">
              Key features (one per line)
            </label>
            <textarea
              id="product-features"
              name="features"
              defaultValue={product?.features.join("\n")}
              rows={4}
              className="field"
            />
            <ErrorText message={state.fieldErrors?.features} />
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold tracking-tight">Specifications</h2>
        <p className="mt-1 text-[12.5px] text-mist-500">
          Grouped rows become the specification table on the product page.
        </p>
        <div className="mt-5">
          <SpecEditor initial={specs} />
          <ErrorText message={state.fieldErrors?.specs} />
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold tracking-tight">Stock, pricing and shipping</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="product-availability" className="label">
              Availability
            </label>
            <select
              id="product-availability"
              name="availability"
              defaultValue={product?.availability ?? "in_stock"}
              className="field"
            >
              {Object.entries(AVAILABILITY).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="product-stock" className="label">
              Stock on hand
            </label>
            <input
              id="product-stock"
              name="stock"
              type="number"
              min={0}
              defaultValue={product?.stock ?? 0}
              className="field"
            />
            <ErrorText message={state.fieldErrors?.stock} />
          </div>
          <div>
            <label htmlFor="product-warranty" className="label">
              Warranty
            </label>
            <input
              id="product-warranty"
              name="warranty"
              defaultValue={product?.warranty ?? "3-year manufacturer warranty"}
              className="field"
              required
            />
            <ErrorText message={state.fieldErrors?.warranty} />
          </div>
          <div>
            <label htmlFor="product-ships" className="label">
              Ships from
            </label>
            <select
              id="product-ships"
              name="shipsFrom"
              defaultValue={product?.shipsFrom ?? "United States"}
              className="field"
            >
              <option value="United States">United States</option>
              <option value="United Kingdom">United Kingdom</option>
            </select>
          </div>
          <div>
            <label htmlFor="product-price" className="label">
              Internal trade price
            </label>
            <input
              id="product-price"
              name="price"
              type="number"
              min={0}
              step="0.01"
              defaultValue={product?.price ?? ""}
              className="field"
              placeholder="Not published while pricing is disabled"
            />
            <ErrorText message={state.fieldErrors?.price} />
          </div>
          <div>
            <label htmlFor="product-currency" className="label">
              Currency
            </label>
            <select id="product-currency" name="currency" defaultValue={product?.currency ?? "USD"} className="field">
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
            </select>
          </div>
          <label className="flex items-center gap-2.5 rounded-lg border border-mist-200 bg-mist-50 px-3 py-2.5 text-[13px] sm:col-span-2">
            <input
              type="checkbox"
              name="featured"
              defaultChecked={product?.featured}
              className="h-4 w-4 accent-electric-500"
            />
            Feature this product on the homepage
          </label>
        </div>
      </section>

      <div className="flex flex-col gap-3 rounded-xl border border-mist-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-[12px] leading-relaxed text-mist-500">
          House products appear in the catalogue immediately. Public pricing stays hidden unless the
          pricing setting is enabled by an administrator.
        </p>
        <button type="submit" className="btn btn-primary btn-lg shrink-0" disabled={pending}>
          {pending ? "Saving…" : product ? "Save product" : "Create product"}
        </button>
      </div>
    </form>
  );
}
