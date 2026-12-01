"use client";

import { useActionState } from "react";

import { updateVendorProfileAction, type FormState } from "@/lib/actions/vendor";

const INITIAL: FormState = { status: "idle" };

interface ProfileValues {
  name: string;
  description: string;
  website: string;
  phone: string;
  email: string;
  country: string;
  contactName: string;
  addressLine1: string;
  city: string;
  region: string;
  postalCode: string;
  verification: string;
  shipsTo: string;
  leadTime: string;
  shippingNotes: string;
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-[12px] font-medium text-rose-600" role="alert">
      {message}
    </p>
  );
}

export function VendorProfileForm({ vendor }: { vendor: ProfileValues }) {
  const [state, formAction, pending] = useActionState(updateVendorProfileAction, INITIAL);

  return (
    <form action={formAction} noValidate className="grid gap-6">
      {state.status === "error" && state.message ? (
        <div
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
          role="alert"
        >
          {state.message}
        </div>
      ) : null}

      {state.status === "success" && state.message ? (
        <div
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          {state.message}
        </div>
      ) : null}

      <fieldset className="border-0 p-0">
        <legend className="text-[11px] font-bold uppercase tracking-[0.12em] text-mist-400">
          Business identity
        </legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className="label">
              Trading name
            </label>
            <input
              id="profile-name"
              name="name"
              defaultValue={vendor.name}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.name)}
            />
            <ErrorText message={state.fieldErrors?.name} />
          </div>

          <div>
            <label htmlFor="profile-contact" className="label">
              Contact person
            </label>
            <input
              id="profile-contact"
              name="contactName"
              defaultValue={vendor.contactName}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.contactName)}
            />
            <ErrorText message={state.fieldErrors?.contactName} />
          </div>

          <div>
            <label htmlFor="profile-email" className="label">
              Marketplace contact email
            </label>
            <input
              id="profile-email"
              name="email"
              type="email"
              defaultValue={vendor.email}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.email)}
            />
            <ErrorText message={state.fieldErrors?.email} />
          </div>

          <div>
            <label htmlFor="profile-phone" className="label">
              Phone
            </label>
            <input
              id="profile-phone"
              name="phone"
              type="tel"
              defaultValue={vendor.phone}
              className="field"
            />
          </div>

          <div>
            <label htmlFor="profile-website" className="label">
              Website
            </label>
            <input
              id="profile-website"
              name="website"
              defaultValue={vendor.website}
              className="field"
              placeholder="https://example.com"
              aria-invalid={Boolean(state.fieldErrors?.website)}
            />
            <ErrorText message={state.fieldErrors?.website} />
          </div>

          <div>
            <label htmlFor="profile-country" className="label">
              Registered market
            </label>
            <select id="profile-country" name="country" defaultValue={vendor.country} className="field" required>
              <option value="United States">United States</option>
              <option value="United Kingdom">United Kingdom</option>
            </select>
            <ErrorText message={state.fieldErrors?.country} />
          </div>
        </div>
      </fieldset>

      <fieldset className="border-0 border-t border-mist-100 p-0 pt-5">
        <legend className="text-[11px] font-bold uppercase tracking-[0.12em] text-mist-400">
          Registered address
        </legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="profile-address" className="label">
              Street address
            </label>
            <input
              id="profile-address"
              name="addressLine1"
              defaultValue={vendor.addressLine1}
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.addressLine1)}
            />
            <ErrorText message={state.fieldErrors?.addressLine1} />
          </div>
          <div>
            <label htmlFor="profile-city" className="label">
              City
            </label>
            <input id="profile-city" name="city" defaultValue={vendor.city} className="field" required />
            <ErrorText message={state.fieldErrors?.city} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-region" className="label">
                State / county
              </label>
              <input id="profile-region" name="region" defaultValue={vendor.region} className="field" required />
              <ErrorText message={state.fieldErrors?.region} />
            </div>
            <div>
              <label htmlFor="profile-postal" className="label">
                ZIP / postcode
              </label>
              <input
                id="profile-postal"
                name="postalCode"
                defaultValue={vendor.postalCode}
                className="field"
                required
                aria-invalid={Boolean(state.fieldErrors?.postalCode)}
              />
              <ErrorText message={state.fieldErrors?.postalCode} />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="profile-verification" className="label">
              Business verification reference
            </label>
            <input
              id="profile-verification"
              name="verification"
              defaultValue={vendor.verification}
              className="field"
              placeholder="Company number, VAT number or certificate reference"
            />
            <ErrorText message={state.fieldErrors?.verification} />
          </div>
        </div>
      </fieldset>

      <fieldset className="border-0 border-t border-mist-100 p-0 pt-5">
        <legend className="text-[11px] font-bold uppercase tracking-[0.12em] text-mist-400">
          Shipping and fulfilment
        </legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-ships-to" className="label">
              Markets you ship to
            </label>
            <input
              id="profile-ships-to"
              name="shipsTo"
              defaultValue={vendor.shipsTo}
              className="field"
              placeholder="United States, United Kingdom"
            />
            <p className="mt-1 text-[11px] text-mist-400">Only USA and UK delivery is supported.</p>
          </div>
          <div>
            <label htmlFor="profile-lead-time" className="label">
              Standard lead time
            </label>
            <input
              id="profile-lead-time"
              name="leadTime"
              defaultValue={vendor.leadTime}
              className="field"
              placeholder="3–5 business days"
            />
            <ErrorText message={state.fieldErrors?.leadTime} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="profile-shipping-notes" className="label">
              Shipping terms
            </label>
            <textarea
              id="profile-shipping-notes"
              name="shippingNotes"
              defaultValue={vendor.shippingNotes}
              rows={3}
              className="field"
              placeholder="Carriers, pallet freight, collection, delivery windows…"
            />
            <ErrorText message={state.fieldErrors?.shippingNotes} />
          </div>
        </div>
      </fieldset>

      <fieldset className="border-0 border-t border-mist-100 p-0 pt-5">
        <legend className="text-[11px] font-bold uppercase tracking-[0.12em] text-mist-400">
          Seller description
        </legend>
        <div className="mt-3">
          <label htmlFor="profile-description" className="label">
            What you supply
          </label>
          <textarea
            id="profile-description"
            name="description"
            defaultValue={vendor.description}
            rows={4}
            className="field"
            placeholder="Categories, brands, stock locations and specialisms."
          />
          <ErrorText message={state.fieldErrors?.description} />
        </div>
      </fieldset>

      <div className="flex justify-end border-t border-mist-100 pt-5">
        <button type="submit" className="btn btn-primary btn-md" disabled={pending}>
          {pending ? "Saving…" : "Save seller profile"}
        </button>
      </div>
    </form>
  );
}
