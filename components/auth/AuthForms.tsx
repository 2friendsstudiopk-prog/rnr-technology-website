"use client";

import Link from "next/link";
import { useActionState } from "react";

import { loginAction, registerAction, type AuthState } from "@/lib/actions/auth";

const INITIAL: AuthState = {};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-[12px] font-medium text-rose-600" role="alert">
      {message}
    </p>
  );
}

function FormAlert({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div
      className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
      role="alert"
    >
      {message}
    </div>
  );
}

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, formAction, pending] = useActionState(loginAction, INITIAL);

  return (
    <form action={formAction} noValidate>
      <FormAlert message={state.error} />
      {notice ? (
        <div
          className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800"
          role="status"
        >
          {notice}
        </div>
      ) : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <div className="grid gap-4">
        <div>
          <label htmlFor="login-email" className="label">
            Business email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.email)}
          />
          <FieldError message={state.fieldErrors?.email} />
        </div>
        <div>
          <label htmlFor="login-password" className="label">
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
          <FieldError message={state.fieldErrors?.password} />
        </div>
      </div>

      <button type="submit" className="btn btn-primary btn-lg mt-6 w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>

      <p className="mt-4 text-center text-[13px] text-mist-500">
        New to RNR Technology?{" "}
        <Link href="/register" className="font-semibold text-electric-600 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, INITIAL);

  return (
    <form action={formAction} noValidate>
      <FormAlert message={state.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="register-name" className="label">
            Full name
          </label>
          <input
            id="register-name"
            name="fullName"
            autoComplete="name"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.fullName)}
          />
          <FieldError message={state.fieldErrors?.fullName} />
        </div>
        <div>
          <label htmlFor="register-company" className="label">
            Company
          </label>
          <input
            id="register-company"
            name="company"
            autoComplete="organization"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.company)}
          />
          <FieldError message={state.fieldErrors?.company} />
        </div>
        <div>
          <label htmlFor="register-email" className="label">
            Business email
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.email)}
          />
          <FieldError message={state.fieldErrors?.email} />
        </div>
        <div>
          <label htmlFor="register-phone" className="label">
            Phone
          </label>
          <input
            id="register-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.phone)}
          />
          <FieldError message={state.fieldErrors?.phone} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="register-address" className="label">
            Business address
          </label>
          <input
            id="register-address"
            name="addressLine1"
            autoComplete="address-line1"
            className="field"
            placeholder="Street address"
            required
            aria-invalid={Boolean(state.fieldErrors?.addressLine1)}
          />
          <FieldError message={state.fieldErrors?.addressLine1} />
        </div>
        <div>
          <label htmlFor="register-city" className="label">
            City
          </label>
          <input
            id="register-city"
            name="city"
            autoComplete="address-level2"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.city)}
          />
          <FieldError message={state.fieldErrors?.city} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="register-region" className="label">
              State / county
            </label>
            <input
              id="register-region"
              name="region"
              autoComplete="address-level1"
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.region)}
            />
            <FieldError message={state.fieldErrors?.region} />
          </div>
          <div>
            <label htmlFor="register-postal" className="label">
              ZIP / postcode
            </label>
            <input
              id="register-postal"
              name="postalCode"
              autoComplete="postal-code"
              className="field"
              required
              aria-invalid={Boolean(state.fieldErrors?.postalCode)}
            />
            <FieldError message={state.fieldErrors?.postalCode} />
          </div>
        </div>
        <div>
          <label htmlFor="register-country" className="label">
            Country
          </label>
          <select
            id="register-country"
            name="country"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.country)}
          >
            <option value="United States">United States</option>
            <option value="United Kingdom">United Kingdom</option>
          </select>
          <FieldError message={state.fieldErrors?.country} />
          <p className="mt-1 text-[11px] text-mist-400">USA and UK businesses only.</p>
        </div>
        <div>
          <label htmlFor="register-password" className="label">
            Password
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
          <FieldError message={state.fieldErrors?.password} />
          <p className="mt-1 text-[11px] text-mist-400">At least 8 characters.</p>
        </div>
        <div>
          <label htmlFor="register-confirm" className="label">
            Confirm password
          </label>
          <input
            id="register-confirm"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            className="field"
            required
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
          />
          <FieldError message={state.fieldErrors?.confirmPassword} />
        </div>
      </div>

      <button type="submit" className="btn btn-primary btn-lg mt-6 w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create trade account"}
      </button>

      <p className="mt-4 text-center text-[13px] text-mist-500">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-electric-600 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
