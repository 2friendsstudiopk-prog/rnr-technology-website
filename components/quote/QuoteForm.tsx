"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";

import { submitQuote, type QuoteState } from "@/lib/actions/quote";
import { cx } from "@/lib/format";
import { MARKET_COUNTRIES, marketFromCountry } from "@/lib/market";

import {
  clearBasket,
  readBasket,
  removeBasketItem,
  updateBasketQuantity,
  type BasketItem,
} from "./basket";

const INITIAL: QuoteState = { status: "idle" };

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-[12px] font-medium text-rose-600" role="alert">
      {message}
    </p>
  );
}

export function QuoteForm({
  defaultItem,
  defaults,
}: {
  defaultItem?: BasketItem;
  defaults?: { fullName?: string; company?: string; email?: string; phone?: string; country?: string };
}) {
  const [state, formAction, pending] = useActionState(submitQuote, INITIAL);
  const [items, setItems] = useState<BasketItem[]>(defaultItem ? [defaultItem] : []);
  const [country, setCountry] = useState(defaults?.country ?? "United States");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!defaultItem) setItems(readBasket());
    setHydrated(true);
  }, [defaultItem]);

  useEffect(() => {
    if (state.status === "success") clearBasket();
  }, [state.status]);

  const market = useMemo(() => marketFromCountry(country), [country]);

  function setQuantity(slug: string, quantity: number) {
    setItems((current) =>
      current.map((item) =>
        item.slug === slug
          ? { ...item, quantity: Math.max(1, Math.min(10_000, Math.round(quantity) || 1)) }
          : item,
      ),
    );
  }

  if (state.status === "success" && state.reference) {
    return (
      <div className="card p-6 lg:p-8" role="status">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
            <path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2 className="mt-4 font-display text-2xl font-bold tracking-tight">Request received</h2>
        <p className="mt-2 text-sm leading-relaxed text-mist-600">
          Your quotation reference is{" "}
          <span className="rounded bg-mist-100 px-1.5 py-0.5 font-mono text-[13px] font-semibold text-navy-900">
            {state.reference}
          </span>
          .{" "}
          The RNR Technology desk is checking stock, configuration and trade pricing. We reply with your
          private quotation and lead time, typically within one business day.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/account" className="btn btn-primary btn-md">
            View quote history
          </Link>
          <Link href="/products" className="btn btn-outline btn-md">
            Continue browsing
          </Link>
          <Link href="/contact" className="btn btn-outline btn-md">
            Contact the desk
          </Link>
        </div>
        <p className="mt-5 border-t border-mist-200 pt-4 text-[12px] text-mist-500">
          Follow desk updates in your buyer account, or use the reference and email together on the
          quote status page.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="card p-6 lg:p-8" noValidate>
      {state.error ? (
        <div
          className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
          role="alert"
        >
          {state.error}
        </div>
      ) : null}

      <fieldset className="border-0 p-0">
        <legend className="font-display text-lg font-bold">Your details</legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="fullName" className="label">
              Full name
            </label>
            <input
              id="fullName"
              name="fullName"
              autoComplete="name"
              defaultValue={defaults?.fullName}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.fullName)}
            />
            <ErrorText message={state.fieldErrors?.fullName} />
          </div>
          <div>
            <label htmlFor="company" className="label">
              Company
            </label>
            <input
              id="company"
              name="company"
              autoComplete="organization"
              defaultValue={defaults?.company}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.company)}
            />
            <ErrorText message={state.fieldErrors?.company} />
          </div>
          <div>
            <label htmlFor="email" className="label">
              Business email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={defaults?.email}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.email)}
            />
            <ErrorText message={state.fieldErrors?.email} />
          </div>
          <div>
            <label htmlFor="phone" className="label">
              Phone
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              defaultValue={defaults?.phone}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.phone)}
            />
            <ErrorText message={state.fieldErrors?.phone} />
          </div>
        </div>
      </fieldset>

      <fieldset className="mt-8 border-0 border-t border-mist-200 p-0 pt-7">
        <legend className="font-display text-lg font-bold">Delivery market</legend>
        <p className="mt-1 text-[12px] text-mist-500">
          We supply businesses in the USA and UK only. Your quotation is issued in{" "}
          <span className="font-semibold text-navy-800">{market?.currency ?? "USD"}</span>.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="country" className="label">
              Country
            </label>
            <select
              id="country"
              name="country"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              className="field"
              required
            >
              {MARKET_COUNTRIES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <ErrorText message={state.fieldErrors?.country} />
          </div>
          <div>
            <label htmlFor="addressLine1" className="label">
              Delivery address
            </label>
            <input
              id="addressLine1"
              name="addressLine1"
              autoComplete="address-line1"
              className="field"
              placeholder="Street address"
              required
              aria-invalid={Boolean(state.fieldErrors?.addressLine1)}
            />
            <ErrorText message={state.fieldErrors?.addressLine1} />
          </div>
          <div>
            <label htmlFor="city" className="label">
              City
            </label>
            <input
              id="city"
              name="city"
              autoComplete="address-level2"
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.city)}
            />
            <ErrorText message={state.fieldErrors?.city} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="region" className="label">
                {market?.regionLabel ?? "State"}
              </label>
              <input
                id="region"
                name="region"
                autoComplete="address-level1"
                className="field"
                required
                aria-invalid={Boolean(state.fieldErrors?.region)}
              />
              <ErrorText message={state.fieldErrors?.region} />
            </div>
            <div>
              <label htmlFor="postalCode" className="label">
                {market?.postalLabel ?? "ZIP code"}
              </label>
              <input
                id="postalCode"
                name="postalCode"
                autoComplete="postal-code"
                className="field"
                placeholder={market?.postalHint}
                required
                aria-invalid={Boolean(state.fieldErrors?.postalCode)}
              />
              <ErrorText message={state.fieldErrors?.postalCode} />
            </div>
          </div>
        </div>
      </fieldset>

      <fieldset className="mt-8 border-0 border-t border-mist-200 p-0 pt-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="font-display text-lg font-bold">Your quotation list</legend>
          <Link href="/products" className="text-[12px] font-semibold text-electric-600 hover:underline">
            + Add another product
          </Link>
        </div>

        {!hydrated ? (
          <p className="mt-4 text-[13px] text-mist-400">Loading your list…</p>
        ) : items.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-mist-300 bg-mist-50 px-4 py-6 text-center">
            <p className="text-sm font-semibold">Your quotation list is empty</p>
            <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-mist-500">
              Add products from the catalogue, or describe a single requirement below and we will
              source it.
            </p>
            <Link href="/products" className="btn btn-dark btn-sm mt-3">
              Browse products
            </Link>
          </div>
        ) : (
          <ul className="mt-4 grid gap-2">
            {items.map((item) => (
              <li
                key={item.slug}
                className="flex flex-wrap items-center gap-3 rounded-lg border border-mist-200 bg-mist-50/60 px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{item.name}</p>
                  <p className="font-mono text-[11px] text-mist-400">{item.sku}</p>
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-mist-500">
                  Qty
                  <input
                    type="number"
                    min={1}
                    max={10_000}
                    value={item.quantity}
                    onChange={(event) => setQuantity(item.slug, Number(event.target.value))}
                    className="h-8 w-16 rounded-md border border-mist-300 bg-white px-2 text-[12px] tabular-nums text-navy-900 focus:border-electric-500 focus:outline-none"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    updateBasketQuantity(item.slug, item.quantity);
                    setItems(removeBasketItem(item.slug));
                  }}
                  className="text-[11px] font-semibold text-mist-500 transition hover:text-rose-600"
                  aria-label={`Remove ${item.name}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        {items.length === 0 ? (
          <div className="mt-4">
            <label htmlFor="productName" className="label">
              Describe the hardware you need
            </label>
            <input
              id="productName"
              name="productName"
              className="field"
              placeholder="e.g. 40 × Dell Latitude 5450, i7, 32 GB"
              required
              aria-invalid={Boolean(state.fieldErrors?.items)}
            />
            <ErrorText message={state.fieldErrors?.items} />
            <input type="hidden" name="productSlug" value="" />
            <input type="hidden" name="sku" value="" />
            <input type="hidden" name="quantity" value={1} />
          </div>
        ) : null}

        <div className="mt-4">
          <label htmlFor="notes" className="label">
            Additional requirements
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            className="field"
            placeholder="Configuration, required-by date, delivery instructions, asset tagging…"
          />
          <ErrorText message={state.fieldErrors?.notes} />
        </div>

        {items.length > 0 ? <input type="hidden" name="items" value={JSON.stringify(items)} /> : null}
      </fieldset>

      <div className="mt-7 flex flex-col gap-3 border-t border-mist-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-sm text-[12px] leading-relaxed text-mist-500">
          One request covers every line. Our desk confirms availability and keeps the response
          private to your account.
        </p>
        <button
          type="submit"
          className={cx("btn btn-primary btn-lg", items.length === 0 && "opacity-90")}
          disabled={pending}
        >
          {pending ? "Sending…" : items.length > 0 ? `Submit ${items.length} item${items.length === 1 ? "" : "s"}` : "Submit request"}
        </button>
      </div>
    </form>
  );
}
