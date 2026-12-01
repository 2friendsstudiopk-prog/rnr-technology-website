import type { Availability } from "./data/types";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

const CURRENCY = "USD";
const LOCALE = "en-US";

export function currencyLocale(currency: string): string {
  return currency === "GBP" ? "en-GB" : "en-US";
}

export function formatPrice(price: number | null | undefined, enabled: boolean): string | null {
  if (!enabled || price === null || price === undefined) return null;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatMoney(
  value: number | null | undefined,
  currency = "USD",
  options: { decimals?: boolean } = {},
): string | null {
  if (value === null || value === undefined) return null;
  return new Intl.NumberFormat(currencyLocale(currency), {
    style: "currency",
    currency,
    maximumFractionDigits: options.decimals === false ? 0 : 2,
    minimumFractionDigits: options.decimals === false ? 0 : 2,
  }).format(value);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value.replace(" ", "T") + "Z") : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function relativeDays(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value.replace(" ", "T") + "Z") : value;
  if (Number.isNaN(date.getTime())) return "—";
  const days = Math.max(0, Math.round((Date.now() - date.getTime()) / 86_400_000));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.round(days / 30);
  return months <= 1 ? "1 month ago" : `${months} months ago`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/["']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export interface StockMeta {
  label: string;
  short: string;
  chip: string;
  dot: string;
}

export const AVAILABILITY: Record<Availability, StockMeta> = {
  in_stock: {
    label: "In stock",
    short: "Ships in 1–2 business days",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  low_stock: {
    label: "Low stock",
    short: "Limited units — confirm allocation",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  pre_order: {
    label: "Pre-order",
    short: "Allocated stock, 4–6 week lead time",
    chip: "border-blue-200 bg-blue-50 text-blue-700",
    dot: "bg-blue-500",
  },
  backorder: {
    label: "Backorder",
    short: "Awaiting manufacturer supply",
    chip: "border-rose-200 bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
};

export function stockMeta(value: string): StockMeta {
  return AVAILABILITY[value as Availability] ?? AVAILABILITY.in_stock;
}

export interface StatusMeta {
  label: string;
  chip: string;
  description: string;
}

export const QUOTE_STATUS: Record<string, StatusMeta> = {
  new: {
    label: "New",
    chip: "border-electric-100 bg-electric-100/60 text-electric-700",
    description: "Received and queued for review by the sales desk.",
  },
  reviewing: {
    label: "Reviewing",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    description: "An account manager is validating stock and pricing.",
  },
  quoted: {
    label: "Quoted",
    chip: "border-violet-200 bg-violet-50 text-violet-700",
    description: "Your private RNR Technology quotation is available to review.",
  },
  won: {
    label: "Won",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
    description: "Order confirmed against this quotation.",
  },
  closed: {
    label: "Closed",
    chip: "border-mist-200 bg-mist-100 text-mist-600",
    description: "No further action required.",
  },
};

export function quoteStatusMeta(status: string): StatusMeta {
  return QUOTE_STATUS[status] ?? QUOTE_STATUS.new;
}

export const LISTING_STATUS: Record<string, StatusMeta> = {
  pending: {
    label: "Pending review",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    description: "Submitted and waiting for marketplace review.",
  },
  approved: {
    label: "Approved",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
    description: "Live in the public catalogue.",
  },
  rejected: {
    label: "Rejected",
    chip: "border-rose-200 bg-rose-50 text-rose-700",
    description: "Not accepted for the catalogue as submitted.",
  },
  changes_requested: {
    label: "Changes requested",
    chip: "border-violet-200 bg-violet-50 text-violet-700",
    description: "A reviewer asked for edits before approval.",
  },
  suspended: {
    label: "Suspended",
    chip: "border-mist-300 bg-mist-100 text-mist-600",
    description: "Hidden from the catalogue pending reinstatement.",
  },
};

export function listingStatusMeta(status: string): StatusMeta {
  return LISTING_STATUS[status] ?? LISTING_STATUS.pending;
}

export const VENDOR_STATUS: Record<string, StatusMeta> = {
  pending: {
    label: "Awaiting approval",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    description: "Your seller profile is being verified by the marketplace desk.",
  },
  approved: {
    label: "Approved seller",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
    description: "Your approved listings appear in the public catalogue.",
  },
  suspended: {
    label: "Suspended",
    chip: "border-rose-200 bg-rose-50 text-rose-700",
    description: "Selling is paused. Contact the marketplace desk for a review.",
  },
};

export function vendorStatusMeta(status: string): StatusMeta {
  return VENDOR_STATUS[status] ?? VENDOR_STATUS.pending;
}

export const INQUIRY_STATUS: Record<string, StatusMeta> = {
  new: {
    label: "New",
    chip: "border-electric-100 bg-electric-100/60 text-electric-700",
    description: "A buyer has requested a quotation on one of your listings.",
  },
  reviewing: {
    label: "Reviewing",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    description: "You are checking stock and lead time for this request.",
  },
  quoted: {
    label: "Quoted",
    chip: "border-violet-200 bg-violet-50 text-violet-700",
    description: "Your supplier quotation has been issued to the buyer.",
  },
  closed: {
    label: "Closed",
    chip: "border-mist-200 bg-mist-100 text-mist-600",
    description: "No further action required.",
  },
};

export function inquiryStatusMeta(status: string): StatusMeta {
  return INQUIRY_STATUS[status] ?? INQUIRY_STATUS.new;
}

export const CONDITIONS = ["New", "Refurbished", "Used"] as const;

export const USER_STATUS: Record<string, StatusMeta> = {
  pending: {
    label: "Pending",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    description: "Awaiting account verification.",
  },
  active: {
    label: "Active",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
    description: "Approved for reseller ordering.",
  },
  suspended: {
    label: "Suspended",
    chip: "border-rose-200 bg-rose-50 text-rose-700",
    description: "Portal access is disabled.",
  },
};

export function userStatusLabel(status: string): string {
  return USER_STATUS[status]?.label ?? status;
}
