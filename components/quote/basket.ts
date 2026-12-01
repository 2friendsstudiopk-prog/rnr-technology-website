export interface BasketItem {
  slug: string;
  name: string;
  sku: string;
  quantity: number;
}

const BASKET_KEY = "nx-quote-basket-v1";
const COMPARE_KEY = "nx-compare-v1";
export const BASKET_EVENT = "nx-basket-change";
export const COMPARE_EVENT = "nx-compare-change";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private modes; the list is a convenience only.
  }
}

export function readBasket(): BasketItem[] {
  const items = readJson<BasketItem[]>(BASKET_KEY, []);
  return Array.isArray(items)
    ? items
        .filter((item) => item && typeof item.slug === "string" && item.slug)
        .map((item) => ({
          slug: item.slug,
          name: String(item.name ?? ""),
          sku: String(item.sku ?? ""),
          quantity: Number.isFinite(item.quantity) ? Math.max(1, Math.min(10_000, item.quantity)) : 1,
        }))
        .slice(0, 20)
    : [];
}

export function writeBasket(items: BasketItem[]): void {
  writeJson(BASKET_KEY, items.slice(0, 20));
  if (typeof window !== "undefined") window.dispatchEvent(new Event(BASKET_EVENT));
}

export function addBasketItem(item: Omit<BasketItem, "quantity"> & { quantity?: number }): BasketItem[] {
  const current = readBasket();
  const quantity = Math.max(1, Math.min(10_000, item.quantity ?? 1));
  const existing = current.find((entry) => entry.slug === item.slug);
  const next = existing
    ? current.map((entry) =>
        entry.slug === item.slug
          ? { ...entry, quantity: Math.min(10_000, entry.quantity + quantity) }
          : entry,
      )
    : [...current, { ...item, quantity }];
  writeBasket(next);
  return next;
}

export function removeBasketItem(slug: string): BasketItem[] {
  const next = readBasket().filter((item) => item.slug !== slug);
  writeBasket(next);
  return next;
}

export function updateBasketQuantity(slug: string, quantity: number): BasketItem[] {
  const next = readBasket().map((item) =>
    item.slug === slug
      ? { ...item, quantity: Math.max(1, Math.min(10_000, Math.round(quantity) || 1)) }
      : item,
  );
  writeBasket(next);
  return next;
}

export function clearBasket(): void {
  writeJson(BASKET_KEY, []);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(BASKET_EVENT));
}

export function readCompare(): string[] {
  const values = readJson<string[]>(COMPARE_KEY, []);
  return Array.isArray(values) ? values.filter((value) => typeof value === "string").slice(0, 4) : [];
}

export function toggleCompare(slug: string): string[] {
  const current = readCompare();
  const next = current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug].slice(-4);
  writeJson(COMPARE_KEY, next);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(COMPARE_EVENT));
  return next;
}

export function clearCompare(): void {
  writeJson(COMPARE_KEY, []);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(COMPARE_EVENT));
}
