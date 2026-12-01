import { z } from "zod";

import type { VendorListingInput } from "@/lib/data/marketplace";
import type { Spec } from "@/lib/data/types";
import { imageFilesFrom } from "@/lib/storage";

export interface ListingDraftForm {
  fields: Omit<VendorListingInput, "newImages" | "removedImageIds">;
  files: File[];
  removedImageIds: number[];
}

export type ListingParseResult =
  | { ok: true; draft: ListingDraftForm }
  | { ok: false; message: string; fieldErrors: Record<string, string> };

const schema = z.object({
  name: z.string().trim().min(3, "Enter the product name.").max(160),
  brandId: z.coerce.number().int().positive("Choose a brand."),
  categoryId: z.coerce.number().int().positive("Choose a category."),
  model: z.string().trim().max(80).optional().default(""),
  mpn: z.string().trim().max(80).optional().default(""),
  sku: z
    .string()
    .trim()
    .min(2, "Enter the SKU or part number.")
    .max(60)
    .regex(/^[A-Za-z0-9._/\-]+$/, "Use letters, numbers, dots, slashes or hyphens only."),
  shortSpecs: z
    .string()
    .trim()
    .min(10, "Add a one-line summary of the key specification.")
    .max(200),
  description: z
    .string()
    .trim()
    .min(40, "Describe the product in at least 40 characters.")
    .max(6000),
  features: z.string().max(4000).optional().default(""),
  specs: z.string().max(20000).optional().default("[]"),
  warranty: z.string().trim().min(2, "Enter the warranty terms.").max(160),
  condition: z.enum(["New", "Refurbished", "Used"]),
  countryOfStock: z.enum(["United States", "United Kingdom"], {
    errorMap: () => ({ message: "Choose United States or United Kingdom." }),
  }),
  leadTime: z.string().trim().min(2, "Enter an estimated lead time.").max(120),
  shippingNotes: z.string().trim().max(500).optional().default(""),
  askingPrice: z.string().trim().max(20).optional().default(""),
  currency: z.enum(["USD", "GBP"]).default("USD"),
  quantity: z.coerce
    .number()
    .int("Quantity must be a whole number.")
    .min(0)
    .max(1_000_000, "Quantity is above the marketplace limit."),
  lowStockThreshold: z.coerce.number().int().min(0).max(100_000).default(10),
});

function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.flatten().fieldErrors)) {
    if (messages && messages.length) result[key] = messages[0];
  }
  return result;
}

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

function parseFeatures(raw: string): string[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12);
}

export function parseListingForm(formData: FormData): ListingParseResult {
  const parsed = schema.safeParse({
    name: formData.get("name"),
    brandId: formData.get("brandId"),
    categoryId: formData.get("categoryId"),
    model: formData.get("model") ?? "",
    mpn: formData.get("mpn") ?? "",
    sku: formData.get("sku"),
    shortSpecs: formData.get("shortSpecs"),
    description: formData.get("description"),
    features: formData.get("features") ?? "",
    specs: formData.get("specs") ?? "[]",
    warranty: formData.get("warranty"),
    condition: formData.get("condition"),
    countryOfStock: formData.get("countryOfStock"),
    leadTime: formData.get("leadTime") ?? "",
    shippingNotes: formData.get("shippingNotes") ?? "",
    askingPrice: formData.get("askingPrice") ?? "",
    currency: formData.get("currency") ?? "USD",
    quantity: formData.get("quantity"),
    lowStockThreshold: formData.get("lowStockThreshold") ?? 10,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const data = parsed.data;
  const specs = parseSpecs(data.specs);
  if (!specs) {
    return {
      ok: false,
      message: "Technical specifications could not be read. Remove the incomplete row.",
      fieldErrors: { specs: "Each specification row needs a label and a value." },
    };
  }

  let askingPrice: number | null = null;
  if (data.askingPrice) {
    const numeric = Number(data.askingPrice);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > 10_000_000) {
      return {
        ok: false,
        message: "Check the highlighted fields.",
        fieldErrors: { askingPrice: "Enter a valid asking price, or leave it blank." },
      };
    }
    askingPrice = Math.round(numeric * 100) / 100;
  }

  const removedImageIds = formData
    .getAll("removeImage")
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);

  return {
    ok: true,
    draft: {
      fields: {
        name: data.name,
        brandId: data.brandId,
        categoryId: data.categoryId,
        model: data.model ?? "",
        mpn: data.mpn ?? data.model ?? "",
        shipsFrom: data.countryOfStock,
        leadTime: data.leadTime,
        shippingNotes: data.shippingNotes,
        featured: false,
        sku: data.sku,
        shortSpecs: data.shortSpecs,
        description: data.description,
        features: parseFeatures(data.features ?? ""),
        specs,
        warranty: data.warranty,
        condition: data.condition,
        countryOfStock: data.countryOfStock,
        askingPrice,
        currency: data.currency,
        quantity: data.quantity,
        lowStockThreshold: data.lowStockThreshold,
      },
      files: imageFilesFrom(formData),
      removedImageIds,
    },
  };
}
