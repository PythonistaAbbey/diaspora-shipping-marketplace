import { describe, expect, it } from "vitest";
import { USD_RATES, convert } from "./config";
import { monthlySpendUsd, nextTier, priceItem, quoteCart, shippingQuoteUsd, tierFor } from "./pricing";
import { seedDatabase } from "./seed";
import type { Database, Order } from "./types";

const db = (): Database => seedDatabase();
const product = (d: Database, id: string) => d.products.find((p) => p.id === id)!;
const storeOf = (d: Database, id: string) => d.stores.find((s) => s.id === product(d, id).storeId)!;

describe("convert", () => {
  it("round-trips through USD", () => {
    expect(convert(convert(100, "NGN", "GBP"), "GBP", "NGN")).toBeCloseTo(100, 6);
  });
});

describe("shippingQuoteUsd", () => {
  it("charges the per-kg rate for the route", () => {
    expect(shippingQuoteUsd(db().settings, "NG", "US", 5)).toBe(50);
  });
  it("never goes below the minimum per item", () => {
    expect(shippingQuoteUsd(db().settings, "NG", "US", 0.1)).toBe(3);
  });
  it("is zero for no weight", () => {
    expect(shippingQuoteUsd(db().settings, "NG", "US", 0)).toBe(0);
  });
});

describe("priceItem", () => {
  it("keeps the store's price and adds all-in shipping", () => {
    const d = db();
    const p = product(d, "p-egusi");
    const item = priceItem(p, storeOf(d, "p-egusi"), "US", d.settings);
    expect(item.goods).toBeCloseTo(p.price / USD_RATES.NGN, 2); // store price, converted only
    expect(item.shipping).toBeCloseTo(10 * 1.05, 2);
    expect(item.allIn).toBeCloseTo(item.goods + item.shipping, 2);
    expect(p.price).toBe(9500); // never modified
  });
  it("flags items restricted in the destination", () => {
    const d = db();
    expect(priceItem(product(d, "p-crayfish"), storeOf(d, "p-crayfish"), "US", d.settings).restricted).toBe(true);
    expect(priceItem(product(d, "p-crayfish"), storeOf(d, "p-crayfish"), "GB", d.settings).restricted).toBe(false);
  });
});

describe("discount tiers", () => {
  const tiers = db().settings.discountTiers; // 500→5, 1500→10, 3000→15
  it("is none below the first tier", () => expect(tierFor(499.99, tiers)).toBeNull());
  it("picks the highest tier reached", () => {
    expect(tierFor(500, tiers)?.percent).toBe(5);
    expect(tierFor(2000, tiers)?.percent).toBe(10);
    expect(tierFor(10000, tiers)?.percent).toBe(15);
  });
  it("finds the next tier", () => {
    expect(nextTier(100, tiers)?.percent).toBe(5);
    expect(nextTier(1600, tiers)?.percent).toBe(15);
    expect(nextTier(3000, tiers)).toBeNull();
  });
});

const order = (customerId: string, createdAt: string, total: number): Order => ({
  id: createdAt, customerId, lines: [], currency: "USD", subtotal: total, discountPercent: 0, discountAmount: 0,
  total, payment: "cash", paymentStatus: "paid", destination: "US", address: "x", stageIndex: 0, history: [], createdAt,
});

describe("monthlySpendUsd", () => {
  it("counts only this customer's orders in the current calendar month", () => {
    const now = new Date("2026-12-15T00:00:00Z");
    const orders = [
      order("a", "2026-12-01T10:00:00Z", 100),
      order("a", "2026-12-14T10:00:00Z", 50.5),
      order("a", "2026-11-30T23:00:00Z", 999),
      order("b", "2026-12-10T10:00:00Z", 999),
    ];
    expect(monthlySpendUsd(orders, "a", now)).toBe(150.5);
  });
});

describe("quoteCart", () => {
  it("totals goods and shipping with no discount for a new customer", () => {
    const d = db();
    const q = quoteCart(d, "c1", [{ productId: "p-garri", qty: 2 }], "US");
    expect(q.discountPercent).toBe(0);
    expect(q.subtotal).toBeCloseTo(q.goodsTotal + q.shippingTotal, 2);
    expect(q.total).toBe(q.subtotal);
  });
  it("switches the volume discount on automatically, counting this order", () => {
    const d = db();
    d.orders.push(order("c1", new Date().toISOString(), 480));
    const q = quoteCart(d, "c1", [{ productId: "p-garri", qty: 2 }], "US");
    expect(q.discountPercent).toBe(5);
    expect(q.discountAmount).toBeCloseTo(q.subtotal * 0.05, 2);
  });
  it("marks a cart with a restricted item", () => {
    expect(quoteCart(db(), "c1", [{ productId: "p-crayfish", qty: 1 }], "US").hasRestricted).toBe(true);
  });
});
