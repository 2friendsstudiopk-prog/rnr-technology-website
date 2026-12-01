export type Availability = "in_stock" | "low_stock" | "pre_order" | "backorder";

/** [group, label, value] — rendered as grouped specification tables. */
export type Spec = [string, string, string];

export interface SeedBrand {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  country: string;
  founded: string;
  featured: number;
}

export interface SeedCategory {
  id: number;
  slug: string;
  name: string;
  description: string;
  art: string;
  icon: string;
  sortOrder: number;
}

export interface SeedProduct {
  slug: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  model: string;
  /** Manufacturer part number shown on the listing and used for image matching. */
  mpn?: string;
  /** Set for LTO Ultrium media so the catalogue can filter by generation. */
  ltoGeneration?: string;
  shortSpecs: string;
  description: string;
  features: string[];
  specs: Spec[];
  warranty: string;
  availability: Availability;
  stock: number;
  /** Internal reference only; the storefront is quotation-only and never renders it. */
  price?: number | null;
  featured?: boolean;
  ageDays: number;
}
