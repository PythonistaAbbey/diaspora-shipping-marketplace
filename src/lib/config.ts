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

/** Flag colours as a left-to-right gradient, for country stripes and chips. */
export const FLAG_GRADIENTS: Record<OriginCountry | DestinationCountry, string> = {
  NG: "linear-gradient(90deg, #008751 0 33%, #ffffff 33% 66%, #008751 66% 100%)",
  GH: "linear-gradient(90deg, #ce1126 0 33%, #fcd116 33% 66%, #006b3f 66% 100%)",
  ZA: "linear-gradient(90deg, #e03c31 0 20%, #ffffff 20% 28%, #007749 28% 52%, #ffb81c 52% 60%, #000000 60% 72%, #001489 72% 100%)",
  KE: "linear-gradient(90deg, #000000 0 30%, #ffffff 30% 35%, #bb0000 35% 65%, #ffffff 65% 70%, #006600 70% 100%)",
  CA: "linear-gradient(90deg, #d52b1e 0 25%, #ffffff 25% 75%, #d52b1e 75% 100%)",
  GB: "linear-gradient(90deg, #012169 0 35%, #ffffff 35% 42%, #c8102e 42% 58%, #ffffff 58% 65%, #012169 65% 100%)",
  US: "linear-gradient(90deg, #0a3161 0 40%, #b31942 40% 50%, #ffffff 50% 60%, #b31942 60% 70%, #ffffff 70% 80%, #b31942 80% 100%)",
};

/** Main accent colour per country, for tinted chips. */
export const FLAG_ACCENT: Record<OriginCountry | DestinationCountry, string> = {
  NG: "#008751",
  GH: "#b8860b",
  ZA: "#007749",
  KE: "#bb0000",
  CA: "#d52b1e",
  GB: "#012169",
  US: "#0a3161",
};
