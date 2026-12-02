import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { expireCheckoutSession, fulfilCheckoutSession, getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

/**
 * Stripe webhook. Point a Stripe webhook endpoint at /api/stripe/webhook with these events:
 * checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.expired.
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: "Stripe is not configured" }, { status: 503 });

  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await fulfilCheckoutSession(event.data.object);
      break;
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed":
      await expireCheckoutSession(event.data.object);
      break;
  }
  return NextResponse.json({ received: true });
}
