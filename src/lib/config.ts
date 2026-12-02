import type { Currency, DestinationCountry, OriginCountry } from "./types";

export const ORIGIN_COUNTRIES: Record<OriginCountry, { name: string; currency: Currency; flag: string }> = {
  NG: { name: "Nigeria", currency: "NGN", flag: "🇳🇬" },
  GH: { name: "Ghana", currency: "GHS", flag: "🇬🇭" },
  ZA: { name: "South Africa", currency: "ZAR", flag: "🇿🇦" },
  KE: { name: "Kenya", currency: "KES", flag: "🇰🇪" },
};

export const DESTINATION_COUNTRIES: Record<DestinationCountry, { name: string; currency: Currency; flag: string }> = {
  CA: { name: "Canada", currency: "CAD", flag: "🇨🇦" },
  GB: { name: "United Kingdom", currency: "GBP", flag: "🇬🇧" },
  US: { name: "United States", currency: "USD", flag: "🇺🇸" },
};

/**
 * Demo exchange rates: units of each currency per 1 USD.
 * Replace with a live FX feed before launch.
 */
export const USD_RATES: Record<Currency, number> = {
  USD: 1,
  CAD: 1.38,
  GBP: 0.79,
  NGN: 1550,
  GHS: 15.5,
  ZAR: 18.2,
  KES: 129,
};

export function convert(amount: number, from: Currency, to: Currency): number {
  return (amount / USD_RATES[from]) * USD_RATES[to];
}

export function formatMoney(amount: number, currency: Currency): string {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(amount);
}

export const round2 = (n: number) => Math.round(n * 100) / 100;
export const BRAND = "ShipHome"; // working name, change in one place
