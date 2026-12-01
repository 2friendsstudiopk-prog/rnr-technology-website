"use server";

import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { resolveQuoteTarget } from "@/lib/data/marketplace";
import { getDb } from "@/lib/db";
import { notifyQuoteSubmitted, notifyVendorInquiry } from "@/lib/email";
import { isValidPostalCode, marketFromCountry, MARKET_COUNTRIES } from "@/lib/market";

export interface QuoteState {
  status: "idle" | "success" | "error";
  reference?: string;
  suppliers?: number;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const itemSchema = z.object({
  slug: z.string().trim().max(160).optional().default(""),
  name: z.string().trim().min(2, "Add a product name.").max(200),
  sku: z.string().trim().max(80).optional().default(""),
  quantity: z.coerce.number().int().min(1).max(10_000),
  note: z.string().trim().max(500).optional().default(""),
});

const quoteSchema = z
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
    addressLine1: z.string().trim().min(3, "Enter your delivery address.").max(200),
    city: z.string().trim().min(1, "Enter your city.").max(80),
    region: z.string().trim().min(1, "Enter your state or county.").max(80),
    postalCode: z.string().trim().min(3, "Enter your ZIP or postcode.").max(20),
    country: z
      .string()
      .trim()
      .refine((value) => MARKET_COUNTRIES.includes(value), "We deliver within the USA and UK only."),
    notes: z.string().trim().max(2000).optional().default(""),
    items: z.array(itemSchema).min(1, "Add at least one product.").max(20, "Up to 20 lines per request."),
  })
  .refine((data) => isValidPostalCode(data.country, data.postalCode), {
    message: "Enter a valid ZIP code (US) or postcode (UK).",
    path: ["postalCode"],
  });

function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.flatten().fieldErrors)) {
    if (messages && messages.length) result[key] = messages[0];
  }
  return result;
}

function parseItems(formData: FormData): unknown {
  const raw = String(formData.get("items") ?? "").trim();
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return [
    {
      slug: String(formData.get("productSlug") ?? ""),
      name: String(formData.get("productName") ?? ""),
      sku: String(formData.get("sku") ?? ""),
      quantity: String(formData.get("quantity") ?? 1),
      note: "",
    },
  ];
}

export async function submitQuote(_prev: QuoteState, formData: FormData): Promise<QuoteState> {
  const parsed = quoteSchema.safeParse({
    fullName: formData.get("fullName"),
    company: formData.get("company"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    addressLine1: formData.get("addressLine1"),
    city: formData.get("city"),
    region: formData.get("region"),
    postalCode: formData.get("postalCode"),
    country: formData.get("country"),
    notes: formData.get("notes") ?? "",
    items: parseItems(formData),
  });

  if (!parsed.success) {
    return { status: "error", error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const market = marketFromCountry(data.country);
  if (!market) {
    return { status: "error", error: "We only accept requirements delivered within the USA and UK." };
  }

  let createdRequestId: number | null = null;
  let committed = false;

  try {
    const db = await getDb();
    // Session is used only to attach the request to a buyer account.
    const user = await getCurrentUser();

    // Resolve every line to either house stock or an approved seller listing.
    const resolved = [] as {
      name: string;
      sku: string;
      quantity: number;
      note: string;
      houseProductId: number | null;
      vendorId: number | null;
      vendorProductId: number | null;
      vendorName: string | null;
    }[];

    for (const item of data.items) {
      const target = item.slug ? await resolveQuoteTarget(item.slug) : null;
      resolved.push({
        name: target?.productName ?? item.name,
        sku: target?.sku ?? item.sku,
        quantity: item.quantity,
        note: item.note || data.notes,
        houseProductId: target?.houseProductId ?? null,
        vendorId: target?.vendorId ?? null,
        vendorProductId: target?.vendorProductId ?? null,
        vendorName: target?.vendorName ?? null,
      });
    }

    if (resolved.length === 0) {
      return { status: "error", error: "Add at least one product to the request." };
    }

    const temporaryReference = `PENDING-${crypto.randomUUID()}`;
    const inserted = await db
      .prepare(
        `INSERT INTO quote_requests
          (reference, user_id, full_name, company, email, phone, city, region, postal_code,
           address_line1, market, currency, country, notes, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`,
      )
      .bind(
        temporaryReference,
        user?.id ?? null,
        data.fullName,
        data.company,
        data.email,
        data.phone,
        data.city,
        data.region,
        data.postalCode,
        data.addressLine1,
        market.code,
        market.currency,
        market.country,
        data.notes,
      )
      .run();

    const requestId = inserted.meta.last_row_id;
    if (!requestId) throw new Error("Quote request could not be created.");
    createdRequestId = requestId;

    const reference = `RFQ-${new Date().getFullYear()}-${String(requestId).padStart(6, "0")}`;
    const statements = [
      db.prepare("UPDATE quote_requests SET reference = ? WHERE id = ?").bind(reference, requestId),
    ];


    for (const line of resolved) {
      statements.push(
        db
          .prepare(
            `INSERT INTO quote_items
              (request_id, product_id, product_name, sku, quantity, note, vendor_id, vendor_product_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            requestId,
            line.houseProductId,
            line.name,
            line.sku,
            line.quantity,
            line.note,
            line.vendorId,
            line.vendorProductId,
          ),
      );

      if (line.vendorId && line.vendorProductId) {
        statements.push(
          db
            .prepare(
              `INSERT INTO vendor_inquiries
                (vendor_id, vendor_product_id, quote_request_id, product_name, quantity, requirements, status)
               VALUES (?, ?, ?, ?, ?, ?, 'new')`,
            )
            .bind(line.vendorId, line.vendorProductId, requestId, line.name, line.quantity, line.note),
        );
      }
    }

    await db.batch(statements);
    committed = true;

    // Notification failures never lose the request itself.
    const vendorIds = Array.from(new Set(resolved.map((line) => line.vendorId).filter(Boolean))) as number[];
    const vendorNames = Array.from(
      new Set(resolved.map((line) => line.vendorName).filter((name): name is string => Boolean(name))),
    );

    try {
      await notifyQuoteSubmitted({
        reference,
        to: data.email,
        buyerName: data.fullName,
        company: data.company,
        market: market.code,
        currency: market.currency,
        items: resolved.map((line) => ({ name: line.name, quantity: line.quantity })),
        vendorNames,
      });

      if (vendorIds.length) {
        const placeholders = vendorIds.map(() => "?").join(", ");
        const sellers = await db
          .prepare(`SELECT id, name, email FROM vendors WHERE id IN (${placeholders})`)
          .bind(...vendorIds)
          .all<{ id: number; name: string; email: string }>();

        for (const seller of sellers.results ?? []) {
          const sellerLines = resolved.filter((line) => line.vendorId === seller.id);
          await notifyVendorInquiry({
            vendorEmail: seller.email,
            vendorName: seller.name,
            reference,
            items: sellerLines.map((line) => ({ name: line.name, quantity: line.quantity })),
            requirements: data.notes,
          });
        }
      }
    } catch {
      // Queued delivery is best-effort; the request and inquiries already exist.
    }

    return {
      status: "success",
      reference,
      suppliers: vendorIds.length,
    };
  } catch {
    // If a failure happened before the atomic item batch committed, remove the
    // placeholder request so no empty RFQ is left in the buyer's history.
    if (createdRequestId && !committed) {
      try {
        const db = await getDb();
        await db.prepare("DELETE FROM quote_requests WHERE id = ?").bind(createdRequestId).run();
      } catch {
        // Best effort cleanup; the buyer still receives the error below.
      }
    }
    return {
      status: "error",
      error:
        "We could not record the request. Please try again or email sales@rnrtechnologies.net with your requirement.",
    };
  }
}
