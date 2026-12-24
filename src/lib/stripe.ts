import "server-only";
import Stripe from "stripe";
import { headers } from "next/headers";
import { BRAND, round2 } from "./config";
import * as data from "./data";
import type { Currency, Order } from "./types";

/**
 * Stripe is switched on by setting STRIPE_SECRET_KEY. Without it the app runs in
 * simulated-payment mode (orders and top-ups succeed with no charge), which is handy
 * for local development and demos.
 */
let client: Stripe | null | undefined;
export function getStripe(): Stripe | null {
  if (client === undefined) {
    const key = process.env.STRIPE_SECRET_KEY;
    client = key ? new Stripe(key) : null;
  }
  return client;
}

export const paymentsEnabled = () => !!process.env.STRIPE_SECRET_KEY;

/** Demo orders were placed without a real payment, so nothing will be bought or shipped for them. */
export const isDemoOrder = (o: Pick<Order, "payment" | "paymentStatus" | "stripeSessionId">) =>
  !paymentsEnabled() || (o.payment === "cash" && o.paymentStatus === "paid" && !o.stripeSessionId);

/** Stripe wants amounts in the smallest currency unit. CAD, GBP and USD all have 2 decimals. */
export const toMinorUnits = (amount: number) => Math.round(round2(amount) * 100);

export async function baseUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function createOrderCheckout(opts: {
  orderId: string;
  customerId: string;
  email: string;
  total: number;
  currency: Currency;
  /** Optional overrides, used by the mobile app to come back to the app after paying. */
  successUrl?: string;
  cancelUrl?: string;
}): Promise<string> {
  const stripe = getStripe()!;
  const base = await baseUrl();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: opts.email,
    client_reference_id: opts.customerId,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: opts.currency.toLowerCase(),
          unit_amount: toMinorUnits(opts.total),
          product_data: { name: `${BRAND} order ${opts.orderId}`, description: "Goods, shipping, handling and duties included" },
        },
      },
    ],
    metadata: { kind: "order", orderId: opts.orderId, customerId: opts.customerId },
    payment_intent_data: { metadata: { kind: "order", orderId: opts.orderId } },
    success_url: opts.successUrl ?? `${base}/payments/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: opts.cancelUrl ?? `${base}/checkout?cancelled=1`,
  });
  await data.attachStripeSession(opts.orderId, session.id);
  return session.url!;
}

export async function createTopUpCheckout(opts: {
  customerId: string;
  email: string;
  amount: number;
  currency: Currency;
  successUrl?: string;
  cancelUrl?: string;
}): Promise<string> {
  const stripe = getStripe()!;
  const base = await baseUrl();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: opts.email,
    client_reference_id: opts.customerId,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: opts.currency.toLowerCase(),
          unit_amount: toMinorUnits(opts.amount),
          product_data: { name: `${BRAND} wallet top-up` },
        },
      },
    ],
    metadata: { kind: "topup", customerId: opts.customerId },
    success_url: opts.successUrl ?? `${base}/payments/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: opts.cancelUrl ?? `${base}/wallet?cancelled=1`,
  });
  return session.url!;
}

export type FulfilResult =
  | { kind: "order"; orderId: string; paid: boolean }
  | { kind: "topup"; paid: boolean }
  | { kind: "unknown" };

/**
 * Apply a completed Checkout Session. Called from the webhook and from the return page,
 * so it must be idempotent: the data functions only change things the first time.
 * The amount credited is what Stripe actually charged, not what the browser asked for.
 */
export async function fulfilCheckoutSession(session: Stripe.Checkout.Session): Promise<FulfilResult> {
  const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
  const meta = session.metadata ?? {};
  if (meta.kind === "order" && meta.orderId) {
    if (paid) await data.markOrderPaid(meta.orderId, session.id);
    return { kind: "order", orderId: meta.orderId, paid };
  }
  if (meta.kind === "topup" && meta.customerId) {
    if (paid && session.amount_total != null) {
      await data.creditStripeTopUp(meta.customerId, session.amount_total / 100, session.id);
    }
    return { kind: "topup", paid };
  }
  return { kind: "unknown" };
}

export async function expireCheckoutSession(session: Stripe.Checkout.Session) {
  const meta = session.metadata ?? {};
  if (meta.kind === "order" && meta.orderId) await data.cancelPendingOrder(meta.orderId);
}
