"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { createSession, destroySession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { queryOne, run } from "@/lib/db";
import { isValidPostalCode, marketFromCountry, MARKET_COUNTRIES } from "@/lib/market";

export interface AuthState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

function fieldErrors(error: z.ZodError): Record<string, string> {
  const flattened = error.flatten().fieldErrors;
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(flattened)) {
    if (messages && messages.length) result[key] = messages[0];
  }
  return result;
}

function safeRedirect(value: FormDataEntryValue | null): string {
  const target = typeof value === "string" ? value : "";
  if (!target.startsWith("/") || target.startsWith("//")) return "/";
  return target;
}

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .email("Enter a valid email address.")
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Enter your password."),
});

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const row = await queryOne<{ id: number; password_hash: string; status: string }>(
    "SELECT id, password_hash, status FROM users WHERE email = ?",
    [parsed.data.email],
  );

  if (!row || !(await verifyPassword(parsed.data.password, row.password_hash))) {
    return { error: "Email or password is incorrect." };
  }

  if (row.status === "suspended") {
    return { error: "This account is suspended. Contact your account manager." };
  }

  await createSession(row.id);
  redirect(safeRedirect(formData.get("next")));
}

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name."),
    company: z.string().trim().min(2, "Enter your company name."),
    email: z
      .string()
      .trim()
      .min(1, "Enter your business email.")
      .email("Enter a valid email address.")
      .transform((value) => value.toLowerCase()),
    phone: z.string().trim().min(5, "Enter a contact number.").max(40),
    addressLine1: z.string().trim().min(3, "Enter your business address.").max(200),
    city: z.string().trim().min(1, "Enter your city.").max(80),
    region: z.string().trim().min(1, "Enter your state or county.").max(80),
    postalCode: z.string().trim().min(3, "Enter your ZIP or postcode.").max(20),
    country: z
      .string()
      .trim()
      .refine((value) => MARKET_COUNTRIES.includes(value), "We only open accounts in the USA and UK."),
    password: z.string().min(8, "Use at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => isValidPostalCode(data.country, data.postalCode), {
    message: "Enter a valid ZIP code (US) or postcode (UK).",
    path: ["postalCode"],
  });

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    company: formData.get("company"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    addressLine1: formData.get("addressLine1") ?? "",
    city: formData.get("city"),
    region: formData.get("region") ?? "",
    postalCode: formData.get("postalCode") ?? "",
    country: formData.get("country"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const existing = await queryOne<{ id: number }>("SELECT id FROM users WHERE email = ?", [
    data.email,
  ]);
  if (existing) {
    return { error: "An account with that email already exists. Try signing in instead." };
  }

  const market = marketFromCountry(data.country);
  let created: { id: number } | null = null;

  try {
    const passwordHash = await hashPassword(data.password);
    await run(
      `INSERT INTO users
        (email, password_hash, full_name, company, phone, address_line1, city, region, postal_code,
         timezone, country, role, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'reseller', 'pending')`,
      [
        data.email,
        passwordHash,
        data.fullName,
        data.company,
        data.phone,
        data.addressLine1,
        data.city,
        data.region,
        data.postalCode,
        market?.timezone ?? "",
        market?.country ?? data.country,
      ],
    );

    created = await queryOne<{ id: number }>("SELECT id FROM users WHERE email = ?", [data.email]);
  } catch (error) {
    // Surface a usable message instead of the generic server error page. The
    // detail stays in the Worker log so support can diagnose without leaking it.
    console.error(
      `[register] account creation failed for ${data.email}: ${
        error instanceof Error ? error.message : error
      }`,
    );
    return {
      error:
        "We could not create your account just now. Please try again in a moment — if it keeps failing, email sales@rnrtechnologies.net and we will set it up for you.",
    };
  }

  if (!created) {
    return { error: "We could not create the account. Please try again." };
  }

  // The account exists at this point, so a session failure must not discard it;
  // send the customer to sign in instead.
  try {
    await createSession(created.id);
  } catch (error) {
    console.error(
      `[register] session creation failed for ${data.email}: ${
        error instanceof Error ? error.message : error
      }`,
    );
    redirect("/login?registered=1");
  }

  redirect("/account");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
