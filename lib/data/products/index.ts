import type { SeedProduct } from "../types";
import { ACCESSORY_PRODUCTS } from "./accessories";
import { COMPONENT_PRODUCTS } from "./components";
import { DESKTOP_PRODUCTS } from "./desktops";
import { ENTERPRISE_PRODUCTS } from "./enterprise";
import { EXTENDED_PRODUCTS } from "./extended";
import { LAPTOP_PRODUCTS } from "./laptops";
import { LTO_PRODUCTS } from "./lto";
import { MONITOR_PRODUCTS } from "./monitors";
import { NETWORKING_PRODUCTS } from "./networking";
import { SERVER_PRODUCTS } from "./servers";
import { SOFTWARE_PRODUCTS } from "./software";
import { STORAGE_PRODUCTS } from "./storage";

/**
 * Concatenation order is deliberate: ids are assigned sequentially in this
 * order, so "Newest" sorting and seed stability stay predictable.
 * The 82 original catalogue products keep their ids; the LTO pilot is appended so
 * it can also be imported additively into an already-seeded database.
 */
export const SEED_PRODUCTS: SeedProduct[] = [
  ...LAPTOP_PRODUCTS,
  ...DESKTOP_PRODUCTS,
  ...SERVER_PRODUCTS,
  ...NETWORKING_PRODUCTS,
  ...STORAGE_PRODUCTS,
  ...MONITOR_PRODUCTS,
  ...ACCESSORY_PRODUCTS,
  ...COMPONENT_PRODUCTS,
  ...ENTERPRISE_PRODUCTS,
  ...EXTENDED_PRODUCTS,
  ...SOFTWARE_PRODUCTS,
  ...LTO_PRODUCTS,
];

export {
  ACCESSORY_PRODUCTS,
  COMPONENT_PRODUCTS,
  DESKTOP_PRODUCTS,
  ENTERPRISE_PRODUCTS,
  EXTENDED_PRODUCTS,
  LAPTOP_PRODUCTS,
  LTO_PRODUCTS,
  MONITOR_PRODUCTS,
  NETWORKING_PRODUCTS,
  SERVER_PRODUCTS,
  SOFTWARE_PRODUCTS,
  STORAGE_PRODUCTS,
};
