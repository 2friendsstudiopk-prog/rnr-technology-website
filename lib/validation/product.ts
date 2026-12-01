import { z } from "zod";

import type { Spec } from "@/lib/data/types";
import { slugify } from "@/lib/format";

export interface HouseProductInput {
  /** Explicit public slug. Empty means keep the existing slug (edit) or derive one from the name (create). */
  slug?: string;
  name: string;
  sku: string;
  mpn: string;
  brandId: number;
  categoryId: number;
  model: string;
  gtin: string;
  upc: string;
  ean: string;
  shortSpecs: string;
  description: string;
  features: string[];
  specs: Spec[];
  warranty: string;
  condition: string;
  availability: string;
  stock: number;
  price: number | null;
  currency: string;
  shipsFrom: string;
  featured: boolean;
}

export const HOUSE_AVAILABILITY = ["in_stock", "low_stock", "pre_order", "backorder"] as const;

const schema = z.object({
  slug: z.string().trim().max(160).optional().default(""),
  name: z.string().trim().min(3, "Enter the product name.").max(160),
  sku: z
    .string()
    .trim()
    .min(2, "Enter the SKU.")
    .max(60)
    .regex(/^[A-Za-z0-9._/\-]+$/, "Use letters, numbers, dots, slashes or hyphens only."),
  mpn: z.string().trim().max(80).optional().default(""),
  brandId: z.coerce.number().int().positive("Choose a brand."),
  categoryId: z.coerce.number().int().positive("Choose a category."),
  model: z.string().trim().max(80).optional().default(""),
  gtin: z.string().trim().max(20).optional().default(""),
  upc: z.string().trim().max(20).optional().default(""),
  ean: z.string().trim().max(20).optional().default(""),
  shortSpecs: z.string().trim().min(10, "Add a one-line specification.").max(200),
  description: z.string().trim().min(40, "Describe the product in at least 40 characters.").max(6000),
  features: z.string().max(4000).optional().default(""),
  specs: z.string().max(20000).optional().default("[]"),
  warranty: z.string().trim().min(2, "Enter warranty terms.").max(160),
  condition: z.enum(["New", "Refurbished", "Used"]),
  availability: z.enum(HOUSE_AVAILABILITY),
  stock: z.coerce.number().int().min(0).max(1_000_000),
  price: z.string().trim().max(20).optional().default(""),
  currency: z.enum(["USD", "GBP"]).default("USD"),
  shipsFrom: z.enum(["United States", "United Kingdom"]),
  featured: z.coerce.boolean().optional().default(false),
});

function parseSpecs(raw: string): Spec[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw || "[]");
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const rows: Spec[] = [];
  for (const entry of parsed) {
    if (!Array.isArray(entry) || entry.length !== 3) return null;
    const [group, label, value] = entry.map((cell) => (typeof cell === "string" ? cell.trim() : ""));
    if (!label && !value) continue;
    if (!label || !value) return null;
    if (group.length > 40 || label.length > 60 || value.length > 220) return null;
    rows.push([group || "General", label, value]);
  }
  return rows.slice(0, 60);
}

export type ProductParseResult =
  | { ok: true; input: HouseProductInput }
  | { ok: false; message: string; fieldErrors: Record<string, string> };

export function parseProductForm(formData: FormData): ProductParseResult {
  const parsed = schema.safeParse({
    slug: formData.get("slug") ?? "",
    name: formData.get("name"),
    sku: formData.get("sku"),
    mpn: formData.get("mpn") ?? "",
    brandId: formData.get("brandId"),
    categoryId: formData.get("categoryId"),
    model: formData.get("model") ?? "",
    gtin: formData.get("gtin") ?? "",
    upc: formData.get("upc") ?? "",
    ean: formData.get("ean") ?? "",
    shortSpecs: formData.get("shortSpecs"),
    description: formData.get("description"),
    features: formData.get("features") ?? "",
    specs: formData.get("specs") ?? "[]",
    warranty: formData.get("warranty"),
    condition: formData.get("condition"),
    availability: formData.get("availability"),
    stock: formData.get("stock") ?? 0,
    price: formData.get("price") ?? "",
    currency: formData.get("currency") ?? "USD",
    shipsFrom: formData.get("shipsFrom"),
    featured: formData.get("featured") === "on" || formData.get("featured") === "true",
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const [key, messages] of Object.entries(parsed.error.flatten().fieldErrors)) {
      if (messages && messages.length) fieldErrors[key] = messages[0];
    }
    return { ok: false, message: "Check the highlighted fields.", fieldErrors };
  }

  const data = parsed.data;
  const slug = data.slug ? slugify(data.slug) : "";
  if (data.slug && !slug) {
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors: { slug: "Use letters, numbers and hyphens for the URL slug." },
    };
  }

  const specs = parseSpecs(data.specs);
  if (!specs) {
    return {
      ok: false,
      message: "Specifications could not be read. Remove any incomplete row.",
      fieldErrors: { specs: "Each row needs a label and a value." },
    };
  }

  let price: number | null = null;
  if (data.price) {
    const numeric = Number(data.price);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > 10_000_000) {
      return {
        ok: false,
        message: "Check the price.",
        fieldErrors: { price: "Enter a valid price, or leave blank." },
      };
    }
    price = Math.round(numeric * 100) / 100;
  }

  return {
    ok: true,
    input: {
      slug,
      name: data.name,
      sku: data.sku,
      mpn: data.mpn || data.model || "",
      brandId: data.brandId,
      categoryId: data.categoryId,
      model: data.model ?? "",
      gtin: data.gtin ?? "",
      upc: data.upc ?? "",
      ean: data.ean ?? "",
      shortSpecs: data.shortSpecs,
      description: data.description,
      features: (data.features ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 12),
      specs,
      warranty: data.warranty,
      condition: data.condition,
      availability: data.availability,
      stock: data.stock,
      price,
      currency: data.currency,
      shipsFrom: data.shipsFrom,
      featured: Boolean(data.featured),
    },
  };
}
