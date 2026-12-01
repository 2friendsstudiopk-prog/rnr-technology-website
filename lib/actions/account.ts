"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { addQuoteMessage, getQuoteRequestForBuyer } from "@/lib/data/quotes";

export async function addBuyerMessageAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Faccount");

  const reference = String(formData.get("reference") ?? "").trim().toUpperCase();
  const body = String(formData.get("body") ?? "").trim().slice(0, 2000);
  if (!reference || body.length < 2) redirect("/account?error=message");

  const quote = await getQuoteRequestForBuyer(reference, {
    userId: user.id,
    email: user.email,
  });
  if (!quote) redirect("/account?error=notfound");

  await addQuoteMessage({
    requestId: quote.id,
    role: "buyer",
    authorName: user.fullName || user.company || "Buyer",
    body,
  });

  revalidatePath("/account");
  redirect("/account?message=sent");
}
