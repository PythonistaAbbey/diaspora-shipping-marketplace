"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, hashPassword, isStaffEmail, requireCustomer, requireStaff, startSession, verifyPassword } from "@/lib/auth";
import { DESTINATION_COUNTRIES, round2 } from "@/lib/config";
import * as data from "@/lib/data";
import { createOrderCheckout, createTopUpCheckout, paymentsEnabled } from "@/lib/stripe";
import type { DestinationCountry, DiscountTier, PaymentMethod } from "@/lib/types";

const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/stores";
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signUp(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const country = String(formData.get("country") ?? "") as DestinationCountry;
  const next = safeNext(formData.get("next"));
  const fail = (code: string) => redirect(`/signin?mode=signup&error=${code}&next=${encodeURIComponent(next)}`);

  if (!name || !EMAIL_RE.test(email) || !(country in DESTINATION_COUNTRIES)) fail("fields");
  if (password.length < 8) fail("password");
  if (await data.findCustomerByEmail(email)) fail("exists");

  const id = await data.createCustomer({
    name,
    email,
    passwordHash: await hashPassword(password),
    country,
    role: isStaffEmail(email) ? "staff" : "customer",
  });
  await startSession(id);
  redirect(next);
}

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  const customer = await data.findCustomerByEmail(email);
  if (!customer || !(await verifyPassword(password, customer.passwordHash))) {
    redirect(`/signin?error=credentials&next=${encodeURIComponent(next)}`);
  }
  await startSession(customer.id);
  redirect(next);
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function addToCart(formData: FormData) {
  const c = await requireCustomer();
  await data.addCartItem(c.id, String(formData.get("productId")));
  revalidatePath("/", "layout");
}

export async function setCartQty(formData: FormData) {
  const c = await requireCustomer("/cart");
  const qty = Math.max(0, Math.min(99, Math.floor(Number(formData.get("qty")) || 0)));
  await data.setCartItemQty(c.id, String(formData.get("productId")), qty);
  revalidatePath("/", "layout");
}

export async function topUpWallet(formData: FormData) {
  const c = await requireCustomer("/wallet");
  const amount = round2(Number(formData.get("amount")));
  if (!(amount > 0 && amount <= 10000)) redirect("/wallet?error=amount");
  if (paymentsEnabled()) {
    // The wallet is credited only when Stripe confirms the payment (webhook or return page).
    let url: string;
    try {
      url = await createTopUpCheckout({ customerId: c.id, email: c.email, amount, currency: DESTINATION_COUNTRIES[c.country].currency });
    } catch (err) {
      console.error("Stripe top-up failed", err);
      redirect("/wallet?error=stripe");
    }
    redirect(url);
  }
  // Simulated mode (no STRIPE_SECRET_KEY): credit straight away.
  await data.topUpWallet(c.id, amount);
  revalidatePath("/wallet");
  redirect("/wallet?topped=1");
}

export async function checkout(formData: FormData) {
  const c = await requireCustomer("/checkout");
  const payment = String(formData.get("payment")) as PaymentMethod;
  const address = String(formData.get("address") ?? "").trim();
  if (!address) redirect("/checkout?error=address");
  if (payment !== "wallet" && payment !== "cash") redirect("/checkout?error=payment");

  const viaStripe = payment === "cash" && paymentsEnabled();
  const result = await data.placeOrder(c, payment, address, { awaitingCardPayment: viaStripe });
  if ("error" in result) redirect(`/checkout?error=${result.error}`);
  if (viaStripe) {
    let url: string;
    try {
      url = await createOrderCheckout({ orderId: result.orderId, customerId: c.id, email: c.email, total: result.total, currency: result.currency });
    } catch (err) {
      console.error("Stripe checkout failed", err);
      await data.deleteUnstartedOrder(result.orderId);
      redirect("/checkout?error=stripe");
    }
    redirect(url);
  }
  revalidatePath("/", "layout");
  redirect(`/orders/${result.orderId}?placed=1`);
}

// ---- Operations: staff only ----

export async function advanceOrder(formData: FormData) {
  await requireStaff();
  await data.advanceOrderStage(String(formData.get("orderId")));
  revalidatePath("/admin");
}

export async function saveDiscountTiers(formData: FormData) {
  await requireStaff();
  const mins = formData.getAll("min").map(Number);
  const pcts = formData.getAll("percent").map(Number);
  const tiers: DiscountTier[] = mins
    .map((m, i) => ({ minMonthlySpendUsd: m, percent: pcts[i] }))
    .filter((t) => t.minMonthlySpendUsd > 0 && t.percent > 0 && t.percent <= 50)
    .sort((a, b) => a.minMonthlySpendUsd - b.minMonthlySpendUsd);
  await data.saveDiscountTiers(tiers);
  revalidatePath("/", "layout");
  redirect("/admin?saved=1");
}
