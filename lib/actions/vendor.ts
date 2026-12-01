"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import {
  MarketplaceError,
  createVendorApplication,
  createVendorListing,
  deleteVendorListing,
  getVendorByUserId,
  getVendorListing,
  setInquiryReviewStatus,
  submitVendorQuote,
  updateVendorInventory,
  updateVendorListing,
  updateVendorProfile,
} from "@/lib/data/marketplace";
import { getQuoteRequestForInquiry } from "@/lib/data/quotes";
import { notifyBuyerOfQuote } from "@/lib/email";
import { isValidPostalCode, MARKET_COUNTRIES } from "@/lib/market";
import { deleteStoredImages, storeListingImages } from "@/lib/storage";
import { parseListingForm } from "@/lib/validation/listing";

export interface FormState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
}

function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.flatten().fieldErrors)) {
    if (messages && messages.length) result[key] = messages[0];
  }
  return result;
}

function failure(message: string, fieldErrors?: Record<string, string>): FormState {
  return { status: "error", message, fieldErrors };
}

async function requireVendorOrRedirect(nextPath: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  const vendor = await getVendorByUserId(user.id);
  if (!vendor) redirect("/portal");
  return vendor;
}

/* ------------------------------------------------------------- seller profile */

const applicationFields = z.object({
  name: z.string().trim().min(2, "Enter your trading name.").max(120),
  description: z.string().trim().max(2000).optional().default(""),
  website: z.string().trim().max(200).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  email: z
    .string()
    .trim()
    .min(1, "Enter a contact email.")
    .email("Enter a valid email address."),
  country: z
    .string()
    .trim()
    .refine((value) => MARKET_COUNTRIES.includes(value), "Sellers must be registered in the USA or UK."),
  contactName: z.string().trim().min(2, "Enter the contact person.").max(120),
  addressLine1: z.string().trim().min(3, "Enter the business address.").max(200),
  city: z.string().trim().min(1, "Enter the city.").max(80),
  region: z.string().trim().min(1, "Enter the state or county.").max(80),
  postalCode: z.string().trim().min(3, "Enter the ZIP or postcode.").max(20),
  verification: z.string().trim().max(200).optional().default(""),
  shipsTo: z.string().trim().max(120).optional().default("United States, United Kingdom"),
  leadTime: z.string().trim().max(120).optional().default("3–5 business days"),
  shippingNotes: z.string().trim().max(500).optional().default(""),
});

const postalCheck = (data: { country: string; postalCode: string }) =>
  isValidPostalCode(data.country, data.postalCode);

const applicationSchema = applicationFields.refine(postalCheck, {
  message: "Enter a valid ZIP code (US) or postcode (UK).",
  path: ["postalCode"],
});

export async function applyAsVendorAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return failure("Your session has expired. Sign in again to apply.");

  const parsed = applicationSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    website: formData.get("website") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    country: formData.get("country") ?? "",
    contactName: formData.get("contactName") ?? "",
    addressLine1: formData.get("addressLine1") ?? "",
    city: formData.get("city") ?? "",
    region: formData.get("region") ?? "",
    postalCode: formData.get("postalCode") ?? "",
    verification: formData.get("verification") ?? "",
    shipsTo: formData.get("shipsTo") ?? "",
    leadTime: formData.get("leadTime") ?? "",
    shippingNotes: formData.get("shippingNotes") ?? "",
  });

  if (!parsed.success) {
    return failure("Check the highlighted fields.", fieldErrors(parsed.error));
  }

  try {
    await createVendorApplication(user.id, parsed.data);
  } catch (error) {
    if (error instanceof MarketplaceError) return failure(error.message);
    return failure("The seller application could not be submitted. Please try again.");
  }

  revalidatePath("/portal");
  redirect("/portal?applied=1");
}

const profileSchema = applicationFields
  .extend({
    description: z.string().trim().max(2000).optional().default(""),
  })
  .refine(postalCheck, {
    message: "Enter a valid ZIP code (US) or postcode (UK).",
    path: ["postalCode"],
  });

export async function updateVendorProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const vendor = await requireVendorOrRedirect("/portal/profile");

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    website: formData.get("website") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    country: formData.get("country") ?? "",
    contactName: formData.get("contactName") ?? "",
    addressLine1: formData.get("addressLine1") ?? "",
    city: formData.get("city") ?? "",
    region: formData.get("region") ?? "",
    postalCode: formData.get("postalCode") ?? "",
    verification: formData.get("verification") ?? "",
    shipsTo: formData.get("shipsTo") ?? "",
    leadTime: formData.get("leadTime") ?? "",
    shippingNotes: formData.get("shippingNotes") ?? "",
  });

  if (!parsed.success) {
    return failure("Check the highlighted fields.", fieldErrors(parsed.error));
  }

  await updateVendorProfile(vendor.id, parsed.data);
  revalidatePath("/portal/profile");
  revalidatePath("/portal");
  return { status: "success", message: "Seller profile saved." };
}

/* ---------------------------------------------------------------- listings */

export async function saveListingAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const vendor = await requireVendorOrRedirect("/portal/products");
  if (vendor.status !== "approved") {
    return failure(
      vendor.status === "pending"
        ? "Your seller account is awaiting approval before listings can be submitted."
        : "Your seller account is suspended. Contact the marketplace desk.",
    );
  }

  const parsed = parseListingForm(formData);
  if (!parsed.ok) return failure(parsed.message, parsed.fieldErrors);

  const idRaw = String(formData.get("id") ?? "");
  const listingId = Number(idRaw);
  const isEdit = Number.isInteger(listingId) && listingId > 0;

  // Ownership is proven before any upload happens.
  if (isEdit) {
    const existing = await getVendorListing(vendor.id, listingId);
    if (!existing) return failure("That listing could not be found on your account.");
    if (existing.status === "suspended") {
      return failure("This listing is suspended and can no longer be edited.");
    }
  }

  let uploaded: { url: string; alt: string }[] = [];
  let targetId = listingId;

  try {
    uploaded = await storeListingImages(parsed.draft.files, vendor.id);
    const removalIds = parsed.draft.removedImageIds;
    const input = { ...parsed.draft.fields, newImages: uploaded, removedImageIds: removalIds };

    if (isEdit) {
      const existing = await getVendorListing(vendor.id, listingId);
      if (!existing) return failure("That listing could not be found on your account.");
      const owned = new Set(existing.images.map((image) => image.id));
      const safeRemovals = removalIds.filter((id) => owned.has(id));
      const removedUrls = existing.images.filter((image) => safeRemovals.includes(image.id)).map((image) => image.url);

      await updateVendorListing(vendor.id, listingId, { ...input, removedImageIds: safeRemovals });
      if (removedUrls.length) await deleteStoredImages(removedUrls);
    } else {
      const created = await createVendorListing(vendor.id, input);
      targetId = created.id;
    }
  } catch (error) {
    if (uploaded.length) await deleteStoredImages(uploaded.map((image) => image.url));
    if (error instanceof MarketplaceError) {
      return failure(error.message, error.field ? { [error.field]: error.message } : undefined);
    }
    return failure("The listing could not be saved. Please try again.");
  }

  revalidatePath("/portal");
  revalidatePath("/portal/products");
  revalidatePath("/portal/inventory");
  revalidatePath("/products");

  redirect(
    isEdit
      ? `/portal/products/${targetId}/edit?saved=1`
      : `/portal/products/${targetId}/edit?created=1`,
  );
}

export async function deleteListingAction(formData: FormData): Promise<void> {
  const vendor = await requireVendorOrRedirect("/portal/products");
  const listingId = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(listingId) || listingId <= 0) redirect("/portal/products?error=missing");

  const existing = await getVendorListing(vendor.id, listingId);
  if (!existing) redirect("/portal/products?error=missing");

  const removed = await deleteVendorListing(vendor.id, listingId);
  if (removed && existing.images.length) {
    await deleteStoredImages(existing.images.map((image) => image.url));
  }

  revalidatePath("/portal/products");
  revalidatePath("/portal/inventory");
  revalidatePath("/portal");
  revalidatePath("/products");
  redirect("/portal/products?deleted=1");
}

export async function updateInventoryAction(formData: FormData): Promise<void> {
  const vendor = await requireVendorOrRedirect("/portal/inventory");
  const listingId = Number(formData.get("listingId") ?? 0);
  const quantity = Number(formData.get("quantity") ?? NaN);
  const threshold = Number(formData.get("lowStockThreshold") ?? NaN);

  if (
    !Number.isInteger(listingId) ||
    listingId <= 0 ||
    !Number.isInteger(quantity) ||
    quantity < 0 ||
    quantity > 1_000_000 ||
    !Number.isInteger(threshold) ||
    threshold < 0 ||
    threshold > 100_000
  ) {
    redirect("/portal/inventory?error=invalid");
  }

  try {
    const updated = await updateVendorInventory(vendor.id, listingId, quantity, threshold);
    if (!updated) redirect("/portal/inventory?error=missing");
  } catch (error) {
    if (error instanceof MarketplaceError) {
      redirect(`/portal/inventory?error=${encodeURIComponent(error.message)}`);
    }
    throw error;
  }

  revalidatePath("/portal/inventory");
  revalidatePath("/portal/products");
  revalidatePath("/portal");
  revalidatePath("/products");
  redirect(`/portal/inventory?saved=${listingId}`);
}

/* --------------------------------------------------------------- inquiries */

const quoteResponseSchema = z.object({
  price: z.coerce.number().positive("Enter a unit price above zero.").max(10_000_000),
  currency: z.enum(["USD", "GBP"]),
  quantity: z.coerce.number().int("Quantity must be whole.").min(1).max(1_000_000),
  leadTime: z.string().trim().min(2, "Enter a lead time.").max(120),
  shipping: z.coerce.number().min(0).max(1_000_000),
  warranty: z.string().trim().max(200).optional().default(""),
  validUntil: z.string().trim().max(40).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  message: z.string().trim().max(2000).optional().default(""),
});

export async function submitVendorQuoteAction(formData: FormData): Promise<void> {
  const vendor = await requireVendorOrRedirect("/portal/inquiries");
  const inquiryId = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(inquiryId) || inquiryId <= 0) redirect("/portal/inquiries?error=missing");

  const parsed = quoteResponseSchema.safeParse({
    price: formData.get("price"),
    currency: formData.get("currency"),
    quantity: formData.get("quantity"),
    leadTime: formData.get("leadTime"),
    shipping: formData.get("shipping") ?? 0,
    warranty: formData.get("warranty") ?? "",
    validUntil: formData.get("validUntil") ?? "",
    notes: formData.get("notes") ?? "",
    message: formData.get("message") ?? "",
  });

  if (!parsed.success) {
    redirect(`/portal/inquiries?error=quote&inquiry=${inquiryId}`);
  }

  const updated = await submitVendorQuote(vendor.id, inquiryId, parsed.data);
  if (!updated) redirect("/portal/inquiries?error=missing");

  // The buyer is notified through the desk: buyer contact details stay private.
  try {
    const request = await getQuoteRequestForInquiry(vendor.id, inquiryId);
    if (request) {
      await notifyBuyerOfQuote({
        to: request.email,
        buyerName: request.full_name,
        reference: request.reference,
        vendorName: vendor.name,
        price: parsed.data.price,
        currency: parsed.data.currency,
        quantity: parsed.data.quantity,
        leadTime: parsed.data.leadTime,
        shipping: parsed.data.shipping,
        warranty: parsed.data.warranty,
        validUntil: parsed.data.validUntil,
      });
    }
  } catch {
    // Delivery is best effort; the quotation is already stored.
  }

  revalidatePath("/portal/inquiries");
  revalidatePath("/portal");
  redirect(`/portal/inquiries?saved=${inquiryId}`);
}

export async function markInquiryStatusAction(formData: FormData): Promise<void> {
  const vendor = await requireVendorOrRedirect("/portal/inquiries");
  const inquiryId = Number(formData.get("id") ?? 0);
  const status = String(formData.get("status") ?? "");
  if (!["reviewing", "closed"].includes(status)) redirect("/portal/inquiries?error=status");

  const updated = await setInquiryReviewStatus(vendor.id, inquiryId, status as "reviewing" | "closed");
  if (!updated) redirect("/portal/inquiries?error=missing");

  revalidatePath("/portal/inquiries");
  redirect(`/portal/inquiries?saved=${inquiryId}`);
}
