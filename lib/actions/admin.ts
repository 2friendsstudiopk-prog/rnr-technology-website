"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/lib/actions/vendor";
import { requireAdmin } from "@/lib/auth";
import {
  LISTING_STATUSES,
  MarketplaceError,
  deleteVendorListing,
  getListingForAdmin,
  setInquiryStatus,
  setListingStatus,
  setVendorStatus,
  updateListingAsAdmin,
  VENDOR_STATUSES,
  type InquiryStatus,
  type ListingStatus,
  type VendorStatus,
} from "@/lib/data/marketplace";
import { deleteStoredImages, storeListingImages } from "@/lib/storage";
import { parseListingForm } from "@/lib/validation/listing";

const INQUIRY_STATUSES: InquiryStatus[] = ["new", "reviewing", "quoted", "closed"];

function failure(message: string, fieldErrors?: Record<string, string>): FormState {
  return { status: "error", message, fieldErrors };
}

export async function saveAdminListingAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();

  const listingId = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(listingId) || listingId <= 0) return failure("Missing listing reference.");

  const existing = await getListingForAdmin(listingId);
  if (!existing) return failure("That listing no longer exists.");

  const parsed = parseListingForm(formData);
  if (!parsed.ok) return failure(parsed.message, parsed.fieldErrors);

  let uploaded: { url: string; alt: string }[] = [];

  try {
    uploaded = await storeListingImages(parsed.draft.files, existing.vendorId);
    const owned = new Set(existing.images.map((image) => image.id));
    const safeRemovals = parsed.draft.removedImageIds.filter((id) => owned.has(id));
    const removedUrls = existing.images
      .filter((image) => safeRemovals.includes(image.id))
      .map((image) => image.url);

    const saved = await updateListingAsAdmin(
      admin.id,
      listingId,
      parsed.draft.fields,
      uploaded,
      safeRemovals,
    );
    if (!saved) return failure("That listing no longer exists.");
    if (removedUrls.length) await deleteStoredImages(removedUrls);
  } catch (error) {
    if (uploaded.length) await deleteStoredImages(uploaded.map((image) => image.url));
    if (error instanceof MarketplaceError) {
      return failure(error.message, error.field ? { [error.field]: error.message } : undefined);
    }
    return failure("The listing could not be saved. Please try again.");
  }

  revalidatePath("/admin/marketplace");
  revalidatePath(`/admin/marketplace/${listingId}`);
  revalidatePath("/products");
  redirect(`/admin/marketplace/${listingId}?saved=1`);
}

export async function setListingStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const listingId = Number(formData.get("id") ?? 0);
  const status = String(formData.get("status") ?? "") as ListingStatus;
  const reason = String(formData.get("reason") ?? "")
    .trim()
    .slice(0, 500);

  if (!Number.isInteger(listingId) || listingId <= 0) {
    redirect("/admin/marketplace?error=missing");
  }
  if (!LISTING_STATUSES.includes(status)) {
    redirect(`/admin/marketplace/${listingId}?error=status`);
  }
  if ((status === "rejected" || status === "changes_requested") && reason.length < 5) {
    redirect(`/admin/marketplace/${listingId}?error=reason`);
  }

  const updated = await setListingStatus(admin.id, listingId, status, reason);
  if (!updated) redirect("/admin/marketplace?error=missing");

  revalidatePath("/admin/marketplace");
  revalidatePath(`/admin/marketplace/${listingId}`);
  revalidatePath("/products");
  redirect(`/admin/marketplace/${listingId}?updated=1`);
}

export async function deleteListingAsAdminAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const listingId = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(listingId) || listingId <= 0) {
    redirect("/admin/marketplace?error=missing");
  }

  const existing = await getListingForAdmin(listingId);
  if (!existing) redirect("/admin/marketplace?error=missing");

  await deleteVendorListing(existing.vendorId, listingId);
  if (existing.images.length) await deleteStoredImages(existing.images.map((image) => image.url));

  revalidatePath("/admin/marketplace");
  revalidatePath("/products");
  redirect("/admin/marketplace?deleted=1");
}

export async function setVendorStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const vendorId = Number(formData.get("id") ?? 0);
  const status = String(formData.get("status") ?? "") as VendorStatus;
  const reason = String(formData.get("reason") ?? "")
    .trim()
    .slice(0, 500);

  if (!Number.isInteger(vendorId) || vendorId <= 0) {
    redirect("/admin/vendors?error=missing");
  }
  if (!VENDOR_STATUSES.includes(status)) {
    redirect("/admin/vendors?error=status");
  }
  if (status === "suspended" && reason.length < 5) {
    redirect("/admin/vendors?error=reason");
  }

  await setVendorStatus(admin.id, vendorId, status, reason);
  revalidatePath("/admin/vendors");
  revalidatePath("/admin/marketplace");
  revalidatePath("/products");
  redirect(`/admin/vendors?updated=${vendorId}`);
}

export async function setInquiryStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const inquiryId = Number(formData.get("id") ?? 0);
  const status = String(formData.get("status") ?? "") as InquiryStatus;

  if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
    redirect("/admin/inquiries?error=missing");
  }
  if (!INQUIRY_STATUSES.includes(status)) {
    redirect("/admin/inquiries?error=status");
  }

  await setInquiryStatus(admin.id, inquiryId, status);
  revalidatePath("/admin/inquiries");
  redirect(`/admin/inquiries?updated=${inquiryId}`);
}
