"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DESTINATION_COUNTRIES, round2 } from "@/lib/config";
import { newId, readDb, updateDb } from "@/lib/db";
import { quoteCart } from "@/lib/pricing";
import { clearCustomerCookie, currentCustomer, setCustomerCookie } from "@/lib/session";
import { ORDER_STAGES, type DestinationCountry, type DiscountTier, type PaymentMethod } from "@/lib/types";

async function requireCustomer() {
  const c = await currentCustomer();
  if (!c) redirect("/signin");
  return c;
}

export async function signIn(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const country = String(formData.get("country") ?? "") as DestinationCountry;
  if (!email || !(country in DESTINATION_COUNTRIES)) redirect("/signin?error=1");
  const id = updateDb((db) => {
    const existing = db.customers.find((c) => c.email === email);
    if (existing) return existing.id;
    const id = newId("cus");
    db.customers.push({ id, name: name || email, email, country, walletBalance: 0, createdAt: new Date().toISOString() });
    return id;
  });
  await setCustomerCookie(id);
  redirect(String(formData.get("next") || "/stores"));
}

export async function signOut() {
  await clearCustomerCookie();
  redirect("/");
}

export async function addToCart(formData: FormData) {
  const c = await requireCustomer();
  const productId = String(formData.get("productId"));
  updateDb((db) => {
    const product = db.products.find((p) => p.id === productId);
    if (!product?.inStock) return;
    const cart = (db.carts[c.id] ??= []);
    const line = cart.find((l) => l.productId === productId);
    if (line) line.qty += 1;
    else cart.push({ productId, qty: 1 });
  });
  revalidatePath("/", "layout");
}

export async function setCartQty(formData: FormData) {
  const c = await requireCustomer();
  const productId = String(formData.get("productId"));
  const qty = Math.max(0, Math.min(99, Number(formData.get("qty")) || 0));
  updateDb((db) => {
    const cart = db.carts[c.id] ?? [];
    db.carts[c.id] = qty === 0
      ? cart.filter((l) => l.productId !== productId)
      : cart.map((l) => (l.productId === productId ? { ...l, qty } : l));
  });
  revalidatePath("/cart");
}

export async function topUpWallet(formData: FormData) {
  const c = await requireCustomer();
  const amount = round2(Number(formData.get("amount")));
  if (!(amount > 0 && amount <= 10000)) redirect("/wallet?error=amount");
  // Prototype: no real card charge. Plug in Stripe or Paystack/Flutterwave here.
  updateDb((db) => {
    const cust = db.customers.find((x) => x.id === c.id)!;
    cust.walletBalance = round2(cust.walletBalance + amount);
    db.walletTransactions.push({ id: newId("wt"), customerId: c.id, type: "top-up", amount, at: new Date().toISOString() });
  });
  revalidatePath("/wallet");
  redirect("/wallet?topped=1");
}

export async function checkout(formData: FormData) {
  const c = await requireCustomer();
  const payment = String(formData.get("payment")) as PaymentMethod;
  const address = String(formData.get("address") ?? "").trim();
  if (!address) redirect("/checkout?error=address");
  if (payment !== "wallet" && payment !== "cash") redirect("/checkout?error=payment");

  const result = updateDb((db) => {
    const lines = db.carts[c.id] ?? [];
    if (lines.length === 0) return { error: "empty" as const };
    const q = quoteCart(db, c.id, lines, c.country);
    if (q.hasRestricted) return { error: "restricted" as const };
    const cust = db.customers.find((x) => x.id === c.id)!;
    if (payment === "wallet" && cust.walletBalance < q.total) return { error: "funds" as const };

    const now = new Date().toISOString();
    const orderId = newId("ord");
    db.orders.push({
      id: orderId,
      customerId: c.id,
      lines: q.items.map((i) => ({
        productId: i.product.id,
        name: i.product.name,
        storeName: i.store.name,
        qty: i.qty,
        unitPrice: i.allIn,
        goodsUnitPrice: i.goods,
        shippingUnitPrice: i.shipping,
      })),
      currency: q.currency,
      subtotal: q.subtotal,
      discountPercent: q.discountPercent,
      discountAmount: q.discountAmount,
      total: q.total,
      payment,
      destination: c.country,
      address,
      stageIndex: 0,
      history: [{ stage: ORDER_STAGES[0], at: now }],
      createdAt: now,
    });
    if (payment === "wallet") {
      cust.walletBalance = round2(cust.walletBalance - q.total);
      db.walletTransactions.push({ id: newId("wt"), customerId: c.id, type: "payment", amount: -q.total, orderId, at: now });
    }
    db.carts[c.id] = [];
    return { orderId };
  });

  if ("error" in result) redirect(`/checkout?error=${result.error}`);
  revalidatePath("/", "layout");
  redirect(`/orders/${result.orderId}?placed=1`);
}

// ---- Operations (admin). Prototype only: protect with real staff auth before launch. ----

export async function advanceOrder(formData: FormData) {
  const orderId = String(formData.get("orderId"));
  updateDb((db) => {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o || o.stageIndex >= ORDER_STAGES.length - 1) return;
    o.stageIndex += 1;
    o.history.push({ stage: ORDER_STAGES[o.stageIndex], at: new Date().toISOString() });
  });
  revalidatePath("/admin");
}

export async function saveDiscountTiers(formData: FormData) {
  const mins = formData.getAll("min").map(Number);
  const pcts = formData.getAll("percent").map(Number);
  const tiers: DiscountTier[] = mins
    .map((m, i) => ({ minMonthlySpendUsd: m, percent: pcts[i] }))
    .filter((t) => t.minMonthlySpendUsd > 0 && t.percent > 0 && t.percent <= 50)
    .sort((a, b) => a.minMonthlySpendUsd - b.minMonthlySpendUsd);
  updateDb((db) => {
    db.settings.discountTiers = tiers;
  });
  revalidatePath("/", "layout");
  redirect("/admin?saved=1");
}

export async function getCartCount(): Promise<number> {
  const c = await currentCustomer();
  if (!c) return 0;
  return (readDb().carts[c.id] ?? []).reduce((s, l) => s + l.qty, 0);
}
