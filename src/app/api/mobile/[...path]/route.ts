import { hashPassword, isStaffEmail, verifyPassword } from "@/lib/auth";
import { DESTINATION_COUNTRIES, round2 } from "@/lib/config";
import * as data from "@/lib/data";
import {
  COUNTRIES,
  CORS_HEADERS,
  discountStatus,
  fail,
  issueToken,
  json,
  publicUser,
  revokeToken,
  safeAppReturn,
  serialiseOrder,
  serialiseQuote,
  userFromRequest,
  type ApiUser,
} from "@/lib/mobile-api";
import { monthlySpendUsd, priceItem, quoteCart } from "@/lib/pricing";
import { baseUrl, createOrderCheckout, createTopUpCheckout, fulfilCheckoutSession, getStripe, paymentsEnabled } from "@/lib/stripe";
import { ORDER_STAGES, type DestinationCountry, type OriginCountry, type PaymentMethod } from "@/lib/types";

/**
 * JSON API for the ShipHome mobile app (see /mobile). One small router keeps every
 * endpoint, and its CORS preflight, in a single place:
 *
 *   GET   config                      countries, order stages, whether card payments are live
 *   POST  auth/signup  auth/signin    -> { token, user }
 *   POST  auth/signout
 *   GET   me                          user, cart count, discount status
 *   GET   stores?country=&q=          stores customers can shop
 *   GET   stores/:id?dest=            store with products priced to the destination
 *   GET   cart                        priced cart (quote)
 *   POST  cart/items {productId}      add one
 *   PATCH cart/items {productId,qty}  set quantity (0 removes)
 *   POST  checkout {payment,address,returnTo?}  -> { orderId } or { orderId, checkoutUrl }
 *   GET   wallet                      balance, transactions, discount status
 *   POST  wallet/topup {amount,returnTo?}       -> { balance } or { checkoutUrl }
 *   GET   orders   orders/:id
 *   GET   payments/return             Stripe sends the customer here, then back to the app
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const unauthorised = () => fail(401, "auth", "Please sign in.");

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request, { params }: Ctx) {
  const path = (await params).path;
  const url = new URL(req.url);
  const [a, b] = path;

  if (a === "config") {
    return json({ ...COUNTRIES, stages: ORDER_STAGES, cardPayments: paymentsEnabled() });
  }

  if (a === "payments" && b === "return") return paymentReturn(url);

  if (a === "stores" && !b) {
    const country = url.searchParams.get("country") as OriginCountry | null;
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const [stores, products] = await Promise.all([data.getStores(), data.getProducts()]);
    const list = stores
      .filter((s) => !country || s.country === country)
      .filter((s) => {
        if (!q) return true;
        const hit = products.some((p) => p.storeId === s.id && p.name.toLowerCase().includes(q));
        return hit || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      })
      .map((s) => {
        const own = products.filter((p) => p.storeId === s.id);
        return {
          id: s.id,
          name: s.name,
          country: s.country,
          city: s.city,
          description: s.description,
          productCount: own.length,
          categories: [...new Set(own.map((p) => p.category))],
        };
      });
    return json({ stores: list });
  }

  if (a === "stores" && b) {
    const [stores, settings, user] = await Promise.all([data.getStores(), data.getSettings(), userFromRequest(req)]);
    const store = stores.find((s) => s.id === b);
    if (!store) return fail(404, "not_found", "That store isn't available.");
    const asked = url.searchParams.get("dest") as DestinationCountry | null;
    const dest: DestinationCountry = user?.country ?? (asked && asked in DESTINATION_COUNTRIES ? asked : "US");
    const products = (await data.getProducts(store.id)).map((p) => {
      const priced = priceItem(p, store, dest, settings);
      return {
        id: p.id,
        name: p.name,
        category: p.category,
        weightKg: p.weightKg,
        inStock: p.inStock,
        restricted: priced.restricted,
        price: priced.allIn,
        goods: priced.goods,
        shipping: priced.shipping,
      };
    });
    const { id, name, country, city, description } = store;
    return json({ store: { id, name, country, city, description }, destination: dest, currency: DESTINATION_COUNTRIES[dest].currency, products });
  }

  const user = await userFromRequest(req);
  if (!user) return unauthorised();

  if (a === "me") {
    const [count, ctx] = await Promise.all([data.getCartCount(user.id), data.getPricingContext(user.id)]);
    return json({
      user: publicUser(user),
      cartCount: count,
      discount: discountStatus(monthlySpendUsd(ctx.orders, user.id), ctx.settings.discountTiers, user.country),
    });
  }

  if (a === "cart") return json(await cartPayload(user));

  if (a === "wallet") {
    const [transactions, ctx] = await Promise.all([data.getWalletTransactions(user.id), data.getPricingContext(user.id)]);
    return json({
      balance: user.walletBalance,
      currency: DESTINATION_COUNTRIES[user.country].currency,
      transactions,
      discount: discountStatus(monthlySpendUsd(ctx.orders, user.id), ctx.settings.discountTiers, user.country),
      cardPayments: paymentsEnabled(),
    });
  }

  if (a === "orders") {
    const stores = await data.getStores({ includeInactive: true });
    const originOf = (storeId?: string, storeName?: string) =>
      stores.find((s) => (storeId ? s.id === storeId : s.name === storeName))?.country ?? null;
    if (!b) {
      const orders = await data.getCustomerOrders(user.id);
      return json({ orders: orders.map((o) => serialiseOrder(o, originOf)), stages: ORDER_STAGES });
    }
    const order = await data.getCustomerOrder(user.id, b);
    if (!order) return fail(404, "not_found", "We couldn't find that order.");
    return json({ order: serialiseOrder(order, originOf), stages: ORDER_STAGES });
  }

  return fail(404, "not_found", "Unknown endpoint.");
}

export async function POST(req: Request, { params }: Ctx) {
  const [a, b] = (await params).path;
  const input = await body(req);

  if (a === "auth" && b === "signup") {
    const name = str(input.name).trim();
    const email = str(input.email).trim().toLowerCase();
    const password = str(input.password);
    const country = str(input.country) as DestinationCountry;
    if (!name || !EMAIL_RE.test(email) || !(country in DESTINATION_COUNTRIES)) {
      return fail(400, "fields", "Please fill in your name, a valid email and your country.");
    }
    if (password.length < 8) return fail(400, "password", "Use at least 8 characters for your password.");
    if (await data.findCustomerByEmail(email)) return fail(409, "exists", "An account with that email already exists. Sign in instead.");
    const id = await data.createCustomer({
      name,
      email,
      passwordHash: await hashPassword(password),
      country,
      role: isStaffEmail(email) ? "staff" : "customer",
    });
    const user: ApiUser = { id, name, email, country, walletBalance: 0, role: isStaffEmail(email) ? "staff" : "customer" };
    return json({ token: await issueToken(id), user: publicUser(user) }, 201);
  }

  if (a === "auth" && b === "signin") {
    const email = str(input.email).trim().toLowerCase();
    const c = await data.findCustomerByEmail(email);
    if (!c || !(await verifyPassword(str(input.password), c.passwordHash))) {
      return fail(401, "credentials", "That email and password don't match.");
    }
    const user: ApiUser = { id: c.id, name: c.name, email: c.email, country: c.country, walletBalance: c.walletBalance, role: c.role };
    return json({ token: await issueToken(c.id), user: publicUser(user) });
  }

  if (a === "auth" && b === "signout") {
    await revokeToken(req);
    return json({ ok: true });
  }

  const user = await userFromRequest(req);
  if (!user) return unauthorised();

  if (a === "cart" && b === "items") {
    await data.addCartItem(user.id, str(input.productId));
    return json(await cartPayload(user));
  }

  if (a === "checkout") {
    const payment = str(input.payment) as PaymentMethod;
    const address = str(input.address).trim();
    if (!address) return fail(400, "address", "Add a delivery address.");
    if (payment !== "wallet" && payment !== "cash") return fail(400, "payment", "Choose how to pay.");
    const viaStripe = payment === "cash" && paymentsEnabled();
    const result = await data.placeOrder(user, payment, address, { awaitingCardPayment: viaStripe });
    if ("error" in result) {
      const messages = {
        empty: "Your cart is empty.",
        restricted: "Some items can't be shipped to your country. Remove them to continue.",
        funds: "Your wallet doesn't have enough for this order. Top up or pay by card.",
      };
      return fail(400, result.error, messages[result.error]);
    }
    if (!viaStripe) return json({ orderId: result.orderId, total: result.total, currency: result.currency });
    try {
      const urls = await appReturnUrls(input.returnTo, "checkout");
      const checkoutUrl = await createOrderCheckout({ orderId: result.orderId, customerId: user.id, email: user.email, total: result.total, currency: result.currency, ...urls });
      return json({ orderId: result.orderId, checkoutUrl });
    } catch (err) {
      console.error("Stripe checkout failed (mobile)", err);
      await data.deleteUnstartedOrder(result.orderId);
      return fail(502, "stripe", "We couldn't reach the card processor. Please try again.");
    }
  }

  if (a === "wallet" && b === "topup") {
    const amount = round2(Number(input.amount));
    if (!(amount > 0 && amount <= 10000)) return fail(400, "amount", "Choose an amount between 1 and 10,000.");
    const currency = DESTINATION_COUNTRIES[user.country].currency;
    if (paymentsEnabled()) {
      try {
        const urls = await appReturnUrls(input.returnTo, "wallet");
        return json({ checkoutUrl: await createTopUpCheckout({ customerId: user.id, email: user.email, amount, currency, ...urls }) });
      } catch (err) {
        console.error("Stripe top-up failed (mobile)", err);
        return fail(502, "stripe", "We couldn't reach the card processor. Please try again.");
      }
    }
    // Simulated mode (no STRIPE_SECRET_KEY): credit straight away, like the website does.
    await data.topUpWallet(user.id, amount);
    return json({ balance: round2(user.walletBalance + amount), currency });
  }

  return fail(404, "not_found", "Unknown endpoint.");
}

export async function PATCH(req: Request, { params }: Ctx) {
  const [a, b] = (await params).path;
  const user = await userFromRequest(req);
  if (!user) return unauthorised();
  if (a === "cart" && b === "items") {
    const input = await body(req);
    const qty = Math.max(0, Math.min(99, Math.floor(Number(input.qty)) || 0));
    await data.setCartItemQty(user.id, str(input.productId), qty);
    return json(await cartPayload(user));
  }
  return fail(404, "not_found", "Unknown endpoint.");
}

// ---------- helpers ----------

async function cartPayload(user: ApiUser) {
  const [lines, ctx] = await Promise.all([data.getCart(user.id), data.getPricingContext(user.id)]);
  const quote = quoteCart(ctx, user.id, lines, user.country);
  return {
    quote: serialiseQuote(quote),
    walletBalance: user.walletBalance,
    cardPayments: paymentsEnabled(),
    discount: discountStatus(quote.monthSpendUsdBefore, ctx.settings.discountTiers, user.country),
  };
}

/** Stripe success/cancel URLs that pass through our return endpoint and then back into the app. */
async function appReturnUrls(returnTo: unknown, from: "checkout" | "wallet") {
  const to = safeAppReturn(str(returnTo));
  const base = await baseUrl();
  const tail = to ? `&to=${encodeURIComponent(to)}` : "";
  return {
    successUrl: `${base}/api/mobile/payments/return?session_id={CHECKOUT_SESSION_ID}${tail}`,
    cancelUrl: `${base}/api/mobile/payments/return?cancelled=${from}${tail}`,
  };
}

async function paymentReturn(url: URL) {
  const to = safeAppReturn(url.searchParams.get("to"));
  const sessionId = url.searchParams.get("session_id");
  let status = "cancelled";
  let orderId = "";
  const stripe = getStripe();
  if (stripe && sessionId) {
    // Same idempotent fulfilment as the webhook and the website's return page.
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const result = await fulfilCheckoutSession(session);
    status = result.kind !== "unknown" && result.paid ? "paid" : "processing";
    if (result.kind === "order") orderId = result.orderId;
  }
  if (to) {
    const target = new URL(to);
    target.searchParams.set("status", status);
    if (orderId) target.searchParams.set("orderId", orderId);
    return Response.redirect(target.toString(), 302);
  }
  const text = status === "paid" ? "Payment received." : status === "processing" ? "Payment is processing." : "Payment cancelled.";
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width"><title>ShipHome</title><body style="font-family:system-ui;background:#0b0f14;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0"><div style="text-align:center"><h1>${text}</h1><p>You can close this page and return to the ShipHome app.</p></div>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
