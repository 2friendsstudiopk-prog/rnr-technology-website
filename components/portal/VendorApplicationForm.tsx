"use client";

import { useActionState } from "react";

import { applyAsVendorAction, type FormState } from "@/lib/actions/vendor";

const INITIAL: FormState = { status: "idle" };

export function VendorApplicationForm({
  defaults,
}: {
  defaults: {
    name: string;
    email: string;
    phone: string;
    country: string;
    contactName: string;
    addressLine1: string;
    city: string;
    region: string;
    postalCode: string;
  };
}) {
  const [state, formAction, pending] = useActionState(applyAsVendorAction, INITIAL);

  return (
    <form action={formAction} noValidate>
      {state.status === "error" && state.message ? (
        <div
          className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
          role="alert"
        >
          {state.message}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="seller-name" className="label">
            Trading name
          </label>
          <input
            id="seller-name"
            name="name"
            defaultValue={defaults.name}
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.name)}
          />
          {state.fieldErrors?.name ? (
            <p className="mt-1 text-[12px] font-medium text-rose-600" role="alert">
              {state.fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="seller-email" className="label">
            Marketplace contact email
          </label>
          <input
            id="seller-email"
            name="email"
            type="email"
            defaultValue={defaults.email}
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.email)}
          />
          {state.fieldErrors?.email ? (
            <p className="mt-1 text-[12px] font-medium text-rose-600" role="alert">
              {state.fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="seller-phone" className="label">
            Phone <span className="font-normal normal-case text-mist-400">(optional)</span>
          </label>
          <input
            id="seller-phone"
            name="phone"
            type="tel"
            defaultValue={defaults.phone}
            className="field"
          />
        </div>

        <div>
          <label htmlFor="seller-country" className="label">
            Country
          </label>
          <select
            id="seller-country"
            name="country"
            defaultValue={defaults.country || "United States"}
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.country)}
          >
            <option value="United States">United States</option>
            <option value="United Kingdom">United Kingdom</option>
          </select>
          {state.fieldErrors?.country ? (
            <p className="mt-1 text-[12px] font-medium text-rose-600" role="alert">
              {state.fieldErrors.country}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="seller-contact" className="label">
            Contact person
          </label>
          <input
            id="seller-contact"
            name="contactName"
            defaultValue={defaults.contactName}
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.contactName)}
          />
          {state.fieldErrors?.contactName ? (
            <p className="mt-1 text-[12px] font-medium text-rose-600">{state.fieldErrors.contactName}</p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="seller-address" className="label">
            Business address
          </label>
          <input
            id="seller-address"
            name="addressLine1"
            defaultValue={defaults.addressLine1}
            className="field"
            placeholder="Street address"
            required
            aria-invalid={Boolean(state.fieldErrors?.addressLine1)}
          />
          {state.fieldErrors?.addressLine1 ? (
            <p className="mt-1 text-[12px] font-medium text-rose-600">{state.fieldErrors.addressLine1}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="seller-city" className="label">
            City
          </label>
          <input
            id="seller-city"
            name="city"
            defaultValue={defaults.city}
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.city)}
          />
          {state.fieldErrors?.city ? (
            <p className="mt-1 text-[12px] font-medium text-rose-600">{state.fieldErrors.city}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="seller-region" className="label">
              State / county
            </label>
            <input
              id="seller-region"
              name="region"
              defaultValue={defaults.region}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.region)}
            />
            {state.fieldErrors?.region ? (
              <p className="mt-1 text-[12px] font-medium text-rose-600">{state.fieldErrors.region}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="seller-postal" className="label">
              ZIP / postcode
            </label>
            <input
              id="seller-postal"
              name="postalCode"
              defaultValue={defaults.postalCode}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.postalCode)}
            />
            {state.fieldErrors?.postalCode ? (
              <p className="mt-1 text-[12px] font-medium text-rose-600">{state.fieldErrors.postalCode}</p>
            ) : null}
          </div>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="seller-verification" className="label">
            Business verification
          </label>
          <input
            id="seller-verification"
            name="verification"
            className="field"
            placeholder="Company registration number, VAT number or reseller certificate reference"
            required
            aria-invalid={Boolean(state.fieldErrors?.verification)}
          />
          {state.fieldErrors?.verification ? (
            <p className="mt-1 text-[12px] font-medium text-rose-600">{state.fieldErrors.verification}</p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="seller-website" className="label">
            Website <span className="font-normal normal-case text-mist-400">(optional)</span>
          </label>
          <input
            id="seller-website"
            name="website"
            className="field"
            placeholder="https://example.com"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="seller-description" className="label">
            What do you supply?
          </label>
          <textarea
            id="seller-description"
            name="description"
            rows={4}
            className="field"
            placeholder="Categories, brands, stock locations, and anything that helps us review your application."
          />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-mist-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-sm text-[12px] leading-relaxed text-mist-500">
          Applications are reviewed by the marketplace desk. Until approval you can prepare stock but
          cannot publish listings.
        </p>
        <button type="submit" className="btn btn-primary btn-lg" disabled={pending}>
          {pending ? "Submitting…" : "Submit seller application"}
        </button>
      </div>
    </form>
  );
}
