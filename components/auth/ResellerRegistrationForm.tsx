"use client";

import { useActionState } from "react";

import { registerResellerAction, type ResellerFormState } from "@/lib/actions/reseller";

const INITIAL: ResellerFormState = {};

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-[12px] font-medium text-rose-600" role="alert">
      {message}
    </p>
  );
}

export function ResellerRegistrationForm() {
  const [state, formAction, pending] = useActionState(registerResellerAction, INITIAL);

  return (
    <form action={formAction} noValidate className="grid gap-4">
      {state.error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700" role="alert">
          {state.error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reseller-company" className="label">
            Registered company name
          </label>
          <input
            id="reseller-company"
            name="company"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.company)}
          />
          <ErrorText message={state.fieldErrors?.company} />
        </div>
        <div>
          <label htmlFor="reseller-contact" className="label">
            Contact person
          </label>
          <input
            id="reseller-contact"
            name="contactName"
            autoComplete="name"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.contactName)}
          />
          <ErrorText message={state.fieldErrors?.contactName} />
        </div>
        <div>
          <label htmlFor="reseller-email" className="label">
            Business email
          </label>
          <input
            id="reseller-email"
            name="email"
            type="email"
            autoComplete="email"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.email)}
          />
          <ErrorText message={state.fieldErrors?.email} />
        </div>
        <div>
          <label htmlFor="reseller-phone" className="label">
            Phone
          </label>
          <input
            id="reseller-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.phone)}
          />
          <ErrorText message={state.fieldErrors?.phone} />
        </div>
        <div>
          <label htmlFor="reseller-country" className="label">
            Country
          </label>
          <select
            id="reseller-country"
            name="country"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.country)}
          >
            <option value="United States">United States</option>
            <option value="United Kingdom">United Kingdom</option>
          </select>
          <ErrorText message={state.fieldErrors?.country} />
        </div>
        <div>
          <label htmlFor="reseller-address" className="label">
            Business address
          </label>
          <input
            id="reseller-address"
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
          <label htmlFor="reseller-city" className="label">
            City
          </label>
          <input
            id="reseller-city"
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
            <label htmlFor="reseller-region" className="label">
              State / county
            </label>
            <input
              id="reseller-region"
              name="region"
              autoComplete="address-level1"
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.region)}
            />
            <ErrorText message={state.fieldErrors?.region} />
          </div>
          <div>
            <label htmlFor="reseller-postal" className="label">
              ZIP / postcode
            </label>
            <input
              id="reseller-postal"
              name="postalCode"
              autoComplete="postal-code"
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.postalCode)}
            />
            <ErrorText message={state.fieldErrors?.postalCode} />
          </div>
        </div>
        <div>
          <label htmlFor="reseller-website" className="label">
            Website <span className="font-normal normal-case text-mist-400">(optional)</span>
          </label>
          <input
            id="reseller-website"
            name="website"
            className="field"
            placeholder="https://example.com"
            aria-invalid={Boolean(state.fieldErrors?.website)}
          />
          <ErrorText message={state.fieldErrors?.website} />
        </div>
        <div>
          <label htmlFor="reseller-verification" className="label">
            Business verification
          </label>
          <input
            id="reseller-verification"
            name="verification"
            className="field"
            placeholder="Company number, VAT number or certificate reference"
            required
            aria-invalid={Boolean(state.fieldErrors?.verification)}
          />
          <ErrorText message={state.fieldErrors?.verification} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="reseller-description" className="label">
            Business description
          </label>
          <textarea
            id="reseller-description"
            name="description"
            rows={4}
            className="field"
            placeholder="What hardware you stock, which brands you are authorised for, and where you ship."
            required
            aria-invalid={Boolean(state.fieldErrors?.description)}
          />
          <ErrorText message={state.fieldErrors?.description} />
        </div>
        <div>
          <label htmlFor="reseller-password" className="label">
            Password
          </label>
          <input
            id="reseller-password"
            name="password"
            type="password"
            autoComplete="new-password"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
          <ErrorText message={state.fieldErrors?.password} />
        </div>
        <div>
          <label htmlFor="reseller-confirm" className="label">
            Confirm password
          </label>
          <input
            id="reseller-confirm"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
          />
          <ErrorText message={state.fieldErrors?.confirmPassword} />
        </div>
      </div>

      <div className="mt-2 flex flex-col gap-3 border-t border-mist-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-sm text-[12px] leading-relaxed text-mist-500">
          Applications are reviewed by the marketplace desk. You can sign in immediately, but listings
          stay locked until the seller profile is approved.
        </p>
        <button type="submit" className="btn btn-primary btn-lg" disabled={pending}>
          {pending ? "Submitting application…" : "Submit reseller application"}
        </button>
      </div>
    </form>
  );
}
