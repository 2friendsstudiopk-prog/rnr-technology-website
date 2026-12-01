import { getEnvString, queryAll, run } from "@/lib/db";
import { getSetting } from "@/lib/db/schema";
import { formatMoney } from "@/lib/format";
import { MARKETS, type MarketCode } from "@/lib/market";

/**
 * Transactional notifications are written to `email_outbox` first and delivered
 * through Resend when `RESEND_API_KEY` is configured. Without a key every message
 * stays queued (visible in the admin outbox), which keeps quotation flows working
 * in development and in deployments that have not connected a provider yet.
 */

export interface EmailInput {
  to: string;
  subject: string;
  body: string;
  kind: string;
  reference?: string;
}

export async function queueEmail(input: EmailInput): Promise<void> {
  const inserted = await run(
    `INSERT INTO email_outbox (to_email, subject, body, kind, reference, status)
     VALUES (?, ?, ?, ?, ?, 'queued')`,
    [input.to, input.subject, input.body, input.kind, input.reference ?? ""],
  );
  const id = inserted.meta.last_row_id;

  const apiKey = await getEnvString("RESEND_API_KEY");
  if (!apiKey) return;

  const from = (await getSetting("email_from", "RNR Technology <notifications@rnrtechnologies.net>")).trim();
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.body,
      }),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      await run("UPDATE email_outbox SET status = 'failed', error = ? WHERE id = ?", [detail, id]);
      return;
    }
    await run("UPDATE email_outbox SET status = 'sent', sent_at = datetime('now') WHERE id = ?", [id]);
  } catch (error) {
    await run("UPDATE email_outbox SET status = 'failed', error = ? WHERE id = ?", [
      error instanceof Error ? error.message.slice(0, 300) : "Unknown delivery error",
      id,
    ]);
  }
}

export async function salesEmail(): Promise<string> {
  return (await getSetting("sales_email", "sales@rnrtechnologies.net")).trim() || "sales@rnrtechnologies.net";
}

export async function emailProviderStatus(): Promise<{ configured: boolean; queued: number; failed: number }> {
  const key = await getEnvString("RESEND_API_KEY");
  const rows = await queryAll<{ status: string; total: number }>(
    "SELECT status, COUNT(*) AS total FROM email_outbox GROUP BY status",
  );
  const counts = new Map(rows.map((row) => [row.status, row.total]));
  return {
    configured: Boolean(key),
    queued: counts.get("queued") ?? 0,
    failed: counts.get("failed") ?? 0,
  };
}

interface QuoteItemSummary {
  name: string;
  quantity: number;
}

const MARKET_LABEL: Record<string, string> = {
  US: "United States",
  GB: "United Kingdom",
};

export async function notifyQuoteSubmitted(input: {
  reference: string;
  to: string;
  buyerName: string;
  company: string;
  market: string;
  currency: string;
  items: QuoteItemSummary[];
  vendorNames: string[];
}): Promise<void> {
  const market = MARKET_LABEL[input.market] ?? "United States";
  const lines = input.items
    .map((item) => `• ${item.name} — ${item.quantity} unit${item.quantity === 1 ? "" : "s"}`)
    .join("\n");
  const supplierLine = input.vendorNames.length
    ? `\nSupplier inquiries have been routed to: ${input.vendorNames.join(", ")}.`
    : "\nThis request is fulfilled from RNR Technology stock.";

  await queueEmail({
    to: input.to,
    subject: `Quotation request ${input.reference} received`,
    kind: "quote_received",
    reference: input.reference,
    body: `Hello ${input.buyerName},

Thank you for your quotation request ${input.reference} for ${input.company} (${market}).

Your requirement:
${lines}${supplierLine}

Quotations are issued in ${input.currency}. You can follow progress and review supplier responses in your RNR Technology account under Quote history. Keep the reference for any follow-up.

RNR Technology
USA & UK trade desk`,
  });

  const admin = await salesEmail();
  await queueEmail({
    to: admin,
    subject: `New RFQ ${input.reference} — ${input.company}`,
    kind: "admin_quote_alert",
    reference: input.reference,
    body: `A new quotation request was submitted.

Reference: ${input.reference}
Buyer: ${input.buyerName} (${input.company})
Market: ${market}
Currency: ${input.currency}
Items: ${input.items.length}
${input.vendorNames.length ? `Routed sellers: ${input.vendorNames.join(", ")}` : "House stock only"}

Open /admin/quotes to review.`,
  });
}

export async function notifyVendorInquiry(input: {
  vendorEmail: string;
  vendorName: string;
  reference: string;
  items: { name: string; quantity: number }[];
  requirements: string;
}): Promise<void> {
  if (!input.vendorEmail) return;
  const lines = input.items.map((item) => `• ${item.name} — ${item.quantity} units`).join("\n");
  await queueEmail({
    to: input.vendorEmail,
    subject: `New inquiry ${input.reference} on your listings`,
    kind: "vendor_inquiry",
    reference: input.reference,
    body: `Hello ${input.vendorName},

A buyer has requested a quotation on your listings through RNR Technology.

Reference: ${input.reference}
${lines}

Requirements:
${input.requirements || "None provided."}

Submit your private quotation from the seller dashboard (My customer inquiries). Buyer contact details remain with the RNR Technology desk.

RNR Technology`,
  });
}

export async function notifyBuyerOfQuote(input: {
  to: string;
  buyerName: string;
  reference: string;
  vendorName: string;
  price: number;
  currency: string;
  quantity: number;
  leadTime: string;
  shipping: number;
  warranty: string;
  validUntil: string;
}): Promise<void> {
  const price = formatMoney(input.price, input.currency) ?? `${input.currency} ${input.price}`;
  const shipping =
    input.shipping > 0 ? formatMoney(input.shipping, input.currency) ?? `${input.currency} ${input.shipping}` : "Included";
  await queueEmail({
    to: input.to,
    subject: `Supplier quotation for ${input.reference} — ${input.vendorName}`,
    kind: "buyer_quote",
    reference: input.reference,
    body: `Hello ${input.buyerName},

${input.vendorName} has responded to your quotation request ${input.reference}.

Unit price: ${price}
Quantity available: ${input.quantity}
Lead time: ${input.leadTime || "Confirmed on order"}
Shipping: ${shipping}
Warranty: ${input.warranty || "As listed"}
Quote valid until: ${input.validUntil || "30 days"}

Review the full response and reply in your RNR Technology account (Quote history). All pricing remains private to your account.

RNR Technology`,
  });
}

export function marketLabel(code: string): string {
  return MARKETS[code as MarketCode]?.country ?? "United States";
}
