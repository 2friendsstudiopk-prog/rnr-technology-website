/**
 * RNR Technology trades only in the United States and the United Kingdom. Everything
 * market-specific — country lists, currency, address formats, time zones and
 * shipping copy — is derived from this module so a third market cannot slip in
 * through a stray free-text field.
 */

export type MarketCode = "US" | "GB";
export type CurrencyCode = "USD" | "GBP";

export interface Market {
  code: MarketCode;
  country: string;
  short: string;
  currency: CurrencyCode;
  locale: string;
  timezone: string;
  timezoneLabel: string;
  postalLabel: string;
  postalHint: string;
  regionLabel: string;
  phoneHint: string;
  hub: string;
  dispatch: string;
  transit: string;
}

export const MARKETS: Record<MarketCode, Market> = {
  US: {
    code: "US",
    country: "United States",
    short: "USA",
    currency: "USD",
    locale: "en-US",
    timezone: "America/New_York",
    timezoneLabel: "ET (New York)",
    postalLabel: "ZIP code",
    postalHint: "12345 or 12345-6789",
    regionLabel: "State",
    phoneHint: "+1 201-431-6433",
    hub: "San Jose, California",
    dispatch: "Ships from our San Jose and Dallas hubs",
    transit: "1–3 business days nationwide, 3–5 to remote ZIPs",
  },
  GB: {
    code: "GB",
    country: "United Kingdom",
    short: "UK",
    currency: "GBP",
    locale: "en-GB",
    timezone: "Europe/London",
    timezoneLabel: "GMT/BST (London)",
    postalLabel: "Postcode",
    postalHint: "SW1A 1AA",
    regionLabel: "County",
    phoneHint: "+44 20 7946 0110",
    hub: "London, England",
    dispatch: "Ships from our London and Manchester hubs",
    transit: "Next business day mainland, 2–3 days Highlands & Islands",
  },
};

export const MARKET_CODES: MarketCode[] = ["US", "GB"];
export const MARKET_COUNTRIES = MARKET_CODES.map((code) => MARKETS[code].country);
export const CURRENCIES: CurrencyCode[] = ["USD", "GBP"];

export function marketFromCountry(country: string | null | undefined): Market | null {
  const value = (country ?? "").trim().toLowerCase();
  if (!value) return null;
  for (const code of MARKET_CODES) {
    const market = MARKETS[code];
    if (
      value === market.country.toLowerCase() ||
      value === market.short.toLowerCase() ||
      value === code.toLowerCase()
    ) {
      return market;
    }
  }
  return null;
}

export function marketFromCode(code: string | null | undefined): Market | null {
  if (!code) return null;
  return MARKETS[code.toUpperCase() as MarketCode] ?? null;
}

export function isSupportedCountry(country: string | null | undefined): boolean {
  return marketFromCountry(country) !== null;
}

export function currencyForCountry(country: string | null | undefined): CurrencyCode {
  return marketFromCountry(country)?.currency ?? "USD";
}

/** US ZIP (5 or ZIP+4) and UK postcode formats, per market. */
export function isValidPostalCode(country: string | null | undefined, value: string): boolean {
  const market = marketFromCountry(country);
  const postal = value.trim().toUpperCase();
  if (!market || !postal) return false;
  if (market.code === "US") return /^\d{5}(-\d{4})?$/.test(postal);
  return /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/.test(postal);
}

export function isValidMarketPostal(market: MarketCode, value: string): boolean {
  return isValidPostalCode(MARKETS[market].country, value);
}

export function formatMarketAddress(parts: {
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
}): string {
  const market = marketFromCountry(parts.country);
  const cityLine = [parts.city, parts.region, parts.postalCode].filter(Boolean).join(", ");
  return [parts.addressLine1, parts.addressLine2, cityLine, market?.country ?? parts.country]
    .filter(Boolean)
    .join("\n");
}

export function marketCurrencyLabel(country: string | null | undefined): string {
  const market = marketFromCountry(country);
  return market ? `${market.currency} (${market.short})` : "USD (USA)";
}
