"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/lib/actions/vendor";
import { requireAdmin } from "@/lib/auth";
import {
  createBrand,
  createCategory,
  createHouseProduct,
  deleteBrand,
  deleteCategory,
  deleteHouseProduct,
  getHouseProduct,
  setBuyerStatus,
  toggleHouseFeatured,
  updateBrand,
  updateCategory,
  updateHouseProduct,
} from "@/lib/data/admin";
import { setVendorFeatured } from "@/lib/data/marketplace";
import { updateQuoteStatus } from "@/lib/data/quotes";
import { setSetting } from "@/lib/db/schema";
import { parseProductForm } from "@/lib/validation/product";

function failure(message: string, fieldErrors?: Record<string, string>): FormState {
  return { status: "error", message, fieldErrors };
}

export async function saveHouseProductAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = parseProductForm(formData);
  if (!parsed.ok) return failure(parsed.message, parsed.fieldErrors);

  const rawId = Number(formData.get("id") ?? 0);
  const isEdit = Number.isInteger(rawId) && rawId > 0;
  let previousPath: string | null = null;
  let nextPath: string | null = null;

  try {
    if (isEdit) {
      const existing = await getHouseProduct(rawId);
      if (!existing) return failure("That product no longer exists.");
      await updateHouseProduct(rawId, parsed.input);
      const nextSlug = parsed.input.slug || existing.slug;
      if (nextSlug !== existing.slug) {
        previousPath = `/products/${existing.slug}`;
        nextPath = `/products/${nextSlug}`;
      }
    } else {
      await createHouseProduct(parsed.input);
    }
  } catch (error) {
    return failure(error instanceof Error ? error.message : "The product could not be saved.");
  }

  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
  if (previousPath) revalidatePath(previousPath);
  if (nextPath) revalidatePath(nextPath);
  redirect("/admin/products?saved=1");
}

export async function deleteHouseProductAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? 0);
  if (Number.isInteger(id) && id > 0) await deleteHouseProduct(id);
  revalidatePath("/admin/products");
  revalidatePath("/products");
  redirect("/admin/products?deleted=1");
}

export async function toggleHouseFeaturedAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? 0);
  if (Number.isInteger(id) && id > 0) await toggleHouseFeatured(id);
  revalidatePath("/admin/products");
  revalidatePath("/");
  redirect(`/admin/products?featured=${id}`);
}

export async function toggleVendorFeaturedAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? 0);
  const next = String(formData.get("next") ?? "1") === "1";
  if (Number.isInteger(id) && id > 0) await setVendorFeatured(id, next);
  revalidatePath("/admin/vendors");
  revalidatePath("/");
  redirect(`/admin/vendors?updated=${id}`);
}

export async function setBuyerStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? 0);
  const status = String(formData.get("status") ?? "");
  if (!Number.isInteger(id) || id <= 0) redirect("/admin/buyers?error=missing");
  const updated = await setBuyerStatus(id, status);
  revalidatePath("/admin/buyers");
  redirect(updated ? `/admin/buyers?updated=${id}` : "/admin/buyers?error=missing");
}

export async function saveCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? 0);
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim().slice(0, 600);
  const art = String(formData.get("art") ?? "component");

  if (name.length < 2) redirect("/admin/catalog?error=category");

  try {
    if (id > 0) await updateCategory(id, { name, description, art });
    else await createCategory({ name, description, art });
  } catch (error) {
    redirect(`/admin/catalog?error=${encodeURIComponent(error instanceof Error ? error.message : "category")}`);
  }

  revalidatePath("/admin/catalog");
  revalidatePath("/categories");
  redirect("/admin/catalog?saved=category");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? 0);
  const problem = await deleteCategory(id);
  revalidatePath("/admin/catalog");
  revalidatePath("/categories");
  redirect(problem ? `/admin/catalog?error=${encodeURIComponent(problem)}` : "/admin/catalog?deleted=category");
}

export async function saveBrandAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? 0);
  const name = String(formData.get("name") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim().slice(0, 200);
  const accent = String(formData.get("accent") ?? "#2F6BFF").trim();
  const country = String(formData.get("country") ?? "").trim().slice(0, 80);

  if (name.length < 2) redirect("/admin/catalog?error=brand");
  if (!/^#[0-9a-fA-F]{6}$/.test(accent)) redirect("/admin/catalog?error=accent");

  try {
    if (id > 0) await updateBrand(id, { name, tagline, accent, country });
    else await createBrand({ name, tagline, accent, country });
  } catch (error) {
    redirect(`/admin/catalog?error=${encodeURIComponent(error instanceof Error ? error.message : "brand")}`);
  }

  revalidatePath("/admin/catalog");
  revalidatePath("/brands");
  redirect("/admin/catalog?saved=brand");
}

export async function deleteBrandAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? 0);
  const problem = await deleteBrand(id);
  revalidatePath("/admin/catalog");
  revalidatePath("/brands");
  redirect(problem ? `/admin/catalog?error=${encodeURIComponent(problem)}` : "/admin/catalog?deleted=brand");
}

export async function saveContentAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const keys = [
    "announcement",
    "hero_eyebrow",
    "hero_title",
    "hero_subtitle",
    "sales_email",
    "buyer_email",
    "sales_phone_us",
    "hq_address",
    "support_hours",
    "email_from",
  ];
  for (const key of keys) {
    const value = formData.get(key);
    if (typeof value === "string") await setSetting(key, value.trim().slice(0, 800));
  }
  revalidatePath("/");
  revalidatePath("/contact");
  revalidatePath("/admin/content");
  redirect("/admin/content?saved=1");
}

export async function updateQuoteStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const reference = String(formData.get("reference") ?? "");
  const status = String(formData.get("status") ?? "");
  await updateQuoteStatus(reference, status);
  revalidatePath("/admin/quotes");
  redirect(`/admin/quotes?updated=${encodeURIComponent(reference)}`);
}
