"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { createSession } from "@/lib/auth";
import { hashPassword } from "@/lib/auth/password";
import { createVendorApplication, MarketplaceError } from "@/lib/data/marketplace";
import { queryOne, run } from "@/lib/db";
import { isValidPostalCode, marketFromCountry, MARKET_COUNTRIES } from "@/lib/market";

export interface ResellerFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.flatten().fieldErrors)) {
    if (messages && messages.length) result[key] = messages[0];
  }
  return result;
}

const schema = z
  .object({
    company: z.string().trim().min(2, "Enter your registered company name.").max(140),
    contactName: z.string().trim().min(2, "Enter the contact person's name.").max(120),
    email: z
      .string()
      .trim()
      .min(1, "Enter a business email.")
      .email("Enter a valid email address.")
      .transform((value) => value.toLowerCase()),
    phone: z.string().trim().min(5, "Enter a contact number.").max(40),
    country: z
      .string()
      .trim()
      .refine((value) => MARKET_COUNTRIES.includes(value), "We only approve resellers in the USA and UK."),
    addressLine1: z.string().trim().min(3, "Enter your business address.").max(200),
    city: z.string().trim().min(1, "Enter your city.").max(80),
    region: z.string().trim().min(1, "Enter your state or county.").max(80),
    postalCode: z.string().trim().min(3, "Enter your ZIP or postcode.").max(20),
    website: z
      .string()
      .trim()
      .max(200)
      .optional()
      .default("")
      .refine(
        (value) => !value || /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(value),
        "Enter a full website address starting with https://",
      ),
    description: z.string().trim().min(20, "Tell buyers what you supply (at least 20 characters).").max(2000),
    verification: z
      .string()
      .trim()
      .min(4, "Add a company registration number, VAT number or reseller certificate reference.")
      .max(200),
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

export async function registerResellerAction(
  _prev: ResellerFormState,
  formData: FormData,
): Promise<ResellerFormState> {
  const parsed = schema.safeParse({
    company: formData.get("company"),
    contactName: formData.get("contactName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    country: formData.get("country"),
    addressLine1: formData.get("addressLine1"),
    city: formData.get("city"),
    region: formData.get("region"),
    postalCode: formData.get("postalCode"),
    website: formData.get("website") ?? "",
    description: formData.get("description") ?? "",
    verification: formData.get("verification") ?? "",
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const market = marketFromCountry(data.country);
  if (!market) return { error: "We only accept resellers registered in the USA or UK." };

  const existing = await queryOne<{ id: number }>("SELECT id FROM users WHERE email = ?", [data.email]);
  if (existing) return { error: "An account with that email already exists. Sign in to apply instead." };

  let userId: number | null = null;
  try {
    const passwordHash = await hashPassword(data.password);
    const inserted = await run(
      `INSERT INTO users
        (email, password_hash, full_name, company, phone, address_line1, city, region, postal_code,
         timezone, country, role, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'reseller', 'pending')`,
      [
        data.email,
        passwordHash,
        data.contactName,
        data.company,
        data.phone,
        data.addressLine1,
        data.city,
        data.region,
        data.postalCode,
        market.timezone,
        market.country,
      ],
    );
    userId = inserted.meta.last_row_id ?? null;
  } catch (error) {
    console.error(
      `[reseller] account creation failed for ${data.email}: ${
        error instanceof Error ? error.message : error
      }`,
    );
    return {
      error:
        "We could not create your account just now. Please try again in a moment — if it keeps failing, email sales@rnrtechnologies.net and we will set it up for you.",
    };
  }

  if (!userId) return { error: "The account could not be created. Please try again." };

  try {
    await createVendorApplication(userId, {
      name: data.company,
      description: data.description,
      website: data.website,
      phone: data.phone,
      email: data.email,
      country: market.country,
      contactName: data.contactName,
      addressLine1: data.addressLine1,
      city: data.city,
      region: data.region,
      postalCode: data.postalCode,
      verification: data.verification,
      shipsTo: "United States, United Kingdom",
      leadTime: "3–5 business days",
      shippingNotes: "",
    });
  } catch (error) {
    await run("DELETE FROM users WHERE id = ?", [userId]);
    if (error instanceof MarketplaceError) return { error: error.message };
    return { error: "The reseller application could not be submitted. Please try again." };
  }

  await createSession(userId);
  redirect("/portal?applied=1");
}
