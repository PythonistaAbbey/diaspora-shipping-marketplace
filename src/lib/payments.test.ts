import Stripe from "stripe";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST as webhook } from "@/app/api/stripe/webhook/route";
import { getDb, schema } from "@/db";
import * as data from "./data";
import { createOrderCheckout, fulfilCheckoutSession, getStripe, toMinorUnits } from "./stripe";
import { eq } from "drizzle-orm";

vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "shop.test", "x-forwarded-proto": "https" }) }));

let customerId: string;
const customer = () => ({ id: customerId, country: "GB" as const });

const session = (over: Partial<Stripe.Checkout.Session>): Stripe.Checkout.Session =>
  ({ id: `cs_test_${Math.random().toString(36).slice(2)}`, object: "checkout.session", payment_status: "paid", metadata: {}, amount_total: null, ...over }) as Stripe.Checkout.Session;

async function customerRow() {
  const db = await getDb();
  const [c] = await db.select().from(schema.customers).where(eq(schema.customers.id, customerId));
  return c;
}

beforeAll(async () => {
  customerId = await data.createCustomer({ name: "Test", email: "pay@test.dev", passwordHash: "x", country: "GB", role: "customer" });
});

describe("card orders via Stripe", () => {
  it("keeps the order pending and the cart intact until payment is confirmed", async () => {
    await data.addCartItem(customerId, "p-shito");
    const r = await data.placeOrder(customer(), "cash", "1 High St", { awaitingCardPayment: true });
    if ("error" in r) throw new Error(r.error);
    const [o] = await data.getCustomerOrders(customerId);
    expect(o.paymentStatus).toBe("pending");
    expect(o.history).toHaveLength(0);
    expect(await data.getCartCount(customerId)).toBe(1);
    expect(await data.getOpenOrders()).toHaveLength(0); // staff don't see unpaid orders

    const s = session({ metadata: { kind: "order", orderId: r.orderId, customerId } });
    expect(await fulfilCheckoutSession(s)).toEqual({ kind: "order", orderId: r.orderId, paid: true });
    const paid = await data.getCustomerOrder(customerId, r.orderId);
    expect(paid?.paymentStatus).toBe("paid");
    expect(paid?.history).toHaveLength(1);
    expect(await data.getCartCount(customerId)).toBe(0);

    // A second delivery (webhook + return page) changes nothing.
    expect(await data.markOrderPaid(r.orderId, s.id)).toBe(false);
  });

  it("does not mark an order paid when Stripe says it is unpaid", async () => {
    await data.addCartItem(customerId, "p-shito");
    const r = await data.placeOrder(customer(), "cash", "1 High St", { awaitingCardPayment: true });
    if ("error" in r) throw new Error(r.error);
    await fulfilCheckoutSession(session({ payment_status: "unpaid", metadata: { kind: "order", orderId: r.orderId, customerId } }));
    expect((await data.getCustomerOrder(customerId, r.orderId))?.paymentStatus).toBe("pending");
    await data.cancelPendingOrder(r.orderId);
    expect((await data.getCustomerOrder(customerId, r.orderId))?.paymentStatus).toBe("cancelled");
  });

  it("only counts paid orders toward the monthly discount", async () => {
    const orders = await data.getOrdersThisMonth(customerId);
    expect(orders.every((o) => o.paymentStatus === "paid")).toBe(true);
    expect(orders).toHaveLength(1);
  });

  it("creates a Checkout Session for the exact order total in the customer's currency", async () => {
    const create = vi.spyOn(getStripe()!.checkout.sessions, "create").mockResolvedValue({
      id: "cs_test_created",
      url: "https://checkout.stripe.com/c/pay/cs_test_created",
    } as Stripe.Response<Stripe.Checkout.Session>);
    await data.addCartItem(customerId, "p-rooibos");
    const r = await data.placeOrder(customer(), "cash", "1 High St", { awaitingCardPayment: true });
    if ("error" in r) throw new Error(r.error);
    const url = await createOrderCheckout({ orderId: r.orderId, customerId, email: "pay@test.dev", total: r.total, currency: r.currency });
    expect(url).toContain("checkout.stripe.com");
    const params = create.mock.calls[0][0]!;
    expect(params.line_items?.[0].price_data?.currency).toBe("gbp");
    expect(params.line_items?.[0].price_data?.unit_amount).toBe(toMinorUnits(r.total));
    expect(params.metadata).toMatchObject({ kind: "order", orderId: r.orderId });
    expect(params.success_url).toBe("https://shop.test/payments/return?session_id={CHECKOUT_SESSION_ID}");
    expect((await data.getCustomerOrder(customerId, r.orderId))?.stripeSessionId).toBe("cs_test_created");
  });
});

describe("wallet top-ups via Stripe", () => {
  it("credits what Stripe charged, exactly once", async () => {
    const before = (await customerRow()).walletBalance;
    const s = session({ amount_total: 2550, metadata: { kind: "topup", customerId } });
    await fulfilCheckoutSession(s);
    await fulfilCheckoutSession(s);
    expect((await customerRow()).walletBalance).toBeCloseTo(before + 25.5, 2);
  });
});

describe("webhook", () => {
  const send = (payload: object, signature?: string) => {
    const body = JSON.stringify(payload);
    const sig = signature ?? getStripe()!.webhooks.generateTestHeaderString({ payload: body, secret: process.env.STRIPE_WEBHOOK_SECRET! });
    return webhook(new Request("https://shop.test/api/stripe/webhook", { method: "POST", body, headers: { "stripe-signature": sig } }));
  };

  it("rejects a bad signature", async () => {
    const res = await send({ type: "checkout.session.completed" }, "t=1,v1=bad");
    expect(res.status).toBe(400);
  });

  it("credits a top-up from a signed checkout.session.completed event", async () => {
    const before = (await customerRow()).walletBalance;
    const s = session({ amount_total: 1000, metadata: { kind: "topup", customerId } });
    const event = { id: "evt_1", object: "event", type: "checkout.session.completed", data: { object: s } };
    expect((await send(event)).status).toBe(200);
    expect((await send(event)).status).toBe(200); // Stripe retries are harmless
    expect((await customerRow()).walletBalance).toBeCloseTo(before + 10, 2);
  });
});
