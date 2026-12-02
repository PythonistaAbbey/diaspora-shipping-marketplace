import { DESTINATION_COUNTRIES, USD_RATES, convert, round2 } from "./config";
import type { CartLine, Database, DestinationCountry, DiscountTier, Order, OriginCountry, Product, Settings, Store } from "./types";

export interface PricedItem {
  product: Product;
  store: Store;
  goods: number;
  shipping: number;
  /** All-in price the customer sees: goods + shipping, handling and duties. */
  allIn: number;
  restricted: boolean;
}

/** All-in shipping (handling, duties, insurance included) for a weight on a route, in USD. */
export function shippingQuoteUsd(settings: Settings, origin: OriginCountry, dest: DestinationCountry, weightKg: number): number {
  if (!(weightKg > 0)) return 0;
  return round2(Math.max(settings.minShippingPerItemUsd, settings.shippingRatePerKgUsd[origin][dest] * weightKg));
}

/** Price one unit of a product, delivered to the destination, in the destination currency. */
export function priceItem(product: Product, store: Store, dest: DestinationCountry, settings: Settings): PricedItem {
  const cur = DESTINATION_COUNTRIES[dest].currency;
  const goods = convert(product.price, store.currency, cur);
  const shippingUsd = shippingQuoteUsd(settings, store.country, dest, product.weightKg);
  const shipping = shippingUsd * USD_RATES[cur];
  return {
    product,
    store,
    goods: round2(goods),
    shipping: round2(shipping),
    allIn: round2(goods + shipping),
    restricted: product.restrictedIn.includes(dest),
  };
}

export function sameMonth(a: Date, b: Date) {
  return a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();
}

/** The customer's spend this calendar month, in USD. */
export function monthlySpendUsd(orders: Order[], customerId: string, now = new Date()): number {
  return orders
    .filter((o) => o.customerId === customerId && sameMonth(new Date(o.createdAt), now))
    .reduce((sum, o) => sum + o.total / USD_RATES[o.currency], 0);
}

export function tierFor(spendUsd: number, tiers: DiscountTier[]): DiscountTier | null {
  const sorted = [...tiers].sort((a, b) => b.minMonthlySpendUsd - a.minMonthlySpendUsd);
  return sorted.find((t) => spendUsd >= t.minMonthlySpendUsd) ?? null;
}

export function nextTier(spendUsd: number, tiers: DiscountTier[]): DiscountTier | null {
  const sorted = [...tiers].sort((a, b) => a.minMonthlySpendUsd - b.minMonthlySpendUsd);
  return sorted.find((t) => spendUsd < t.minMonthlySpendUsd) ?? null;
}

/** What pricing needs: the catalogue, settings and the customer's orders (at least this month's). */
export type PricingContext = Pick<Database, "stores" | "products" | "orders" | "settings">;

export interface CartQuote {
  items: (PricedItem & { qty: number; lineTotal: number })[];
  currency: (typeof DESTINATION_COUNTRIES)[DestinationCountry]["currency"];
  subtotal: number;
  goodsTotal: number;
  shippingTotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  monthSpendUsdBefore: number;
  hasRestricted: boolean;
}

/**
 * Quote a cart. The discount tier is chosen automatically from the customer's
 * spend this month including this order, so nobody has to ask for a discount.
 */
export function quoteCart(db: PricingContext, customerId: string, lines: CartLine[], dest: DestinationCountry): CartQuote {
  const currency = DESTINATION_COUNTRIES[dest].currency;
  const items = lines.flatMap((line) => {
    const product = db.products.find((p) => p.id === line.productId);
    const store = product && db.stores.find((s) => s.id === product.storeId);
    if (!product || !store) return [];
    const priced = priceItem(product, store, dest, db.settings);
    return [{ ...priced, qty: line.qty, lineTotal: round2(priced.allIn * line.qty) }];
  });
  const subtotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
  const goodsTotal = round2(items.reduce((s, i) => s + i.goods * i.qty, 0));
  const shippingTotal = round2(subtotal - goodsTotal);
  const before = monthlySpendUsd(db.orders, customerId);
  const tier = tierFor(before + subtotal / USD_RATES[currency], db.settings.discountTiers);
  const discountPercent = tier?.percent ?? 0;
  const discountAmount = round2((subtotal * discountPercent) / 100);
  return {
    items,
    currency,
    subtotal,
    goodsTotal,
    shippingTotal,
    discountPercent,
    discountAmount,
    total: round2(subtotal - discountAmount),
    monthSpendUsdBefore: round2(before),
    hasRestricted: items.some((i) => i.restricted),
  };
}
