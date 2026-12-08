import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { DESTINATION_COUNTRIES, ORIGIN_COUNTRIES, USD_RATES, round2 } from "./config";
import { nextTier, tierFor, type CartQuote } from "./pricing";
import type { DestinationCountry, DiscountTier, Order } from "./types";

/**
 * Helpers for the mobile app's JSON API (src/app/api/mobile).
 * The app can't rely on cookies, so it sends the same kind of session token the website
 * keeps in its cookie, as "Authorization: Bearer <token>". Tokens live in the same
 * sessions table (hashed), so signing out on one device never affects another.
 */

const SESSION_DAYS = 30;
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function issueToken(customerId: string): Promise<string> {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date()));
  await db.insert(schema.sessions).values({
    tokenHash: sha256(token),
    customerId,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
  });
  return token;
}

const bearer = (req: Request) => {
  const h = req.headers.get("authorization") ?? "";
  return h.toLowerCase().startsWith("bearer ") ? h.slice(7).trim() : "";
};

export async function revokeToken(req: Request) {
  const token = bearer(req);
  if (!token) return;
  const db = await getDb();
  await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, sha256(token)));
}

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  country: DestinationCountry;
  walletBalance: number;
  role: "customer" | "staff";
}

export async function userFromRequest(req: Request): Promise<ApiUser | null> {
  const token = bearer(req);
  if (!token) return null;
  const db = await getDb();
  const [row] = await db
    .select({ c: schema.customers })
    .from(schema.sessions)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.sessions.customerId))
    .where(and(eq(schema.sessions.tokenHash, sha256(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  if (!row) return null;
  const c = row.c;
  return { id: c.id, name: c.name, email: c.email, country: c.country, walletBalance: c.walletBalance, role: c.role };
}

export const publicUser = (u: ApiUser) => ({
  ...u,
  currency: DESTINATION_COUNTRIES[u.country].currency,
});

// ---------- Responses ----------

// Bearer tokens (not cookies) authenticate the API, so any origin may call it.
// This lets the app's web preview and Expo's dev server reach a local backend.
export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { ...CORS_HEADERS, "Cache-Control": "no-store" } });
}

export const fail = (status: number, error: string, message: string) => json({ error, message }, status);

// ---------- Shapes the app consumes ----------

export function serialiseQuote(q: CartQuote) {
  return {
    currency: q.currency,
    subtotal: q.subtotal,
    goodsTotal: q.goodsTotal,
    shippingTotal: q.shippingTotal,
    discountPercent: q.discountPercent,
    discountAmount: q.discountAmount,
    total: q.total,
    hasRestricted: q.hasRestricted,
    items: q.items.map((i) => ({
      productId: i.product.id,
      name: i.product.name,
      category: i.product.category,
      storeId: i.store.id,
      storeName: i.store.name,
      origin: i.store.country,
      qty: i.qty,
      unitPrice: i.allIn,
      goods: i.goods,
      shipping: i.shipping,
      lineTotal: i.lineTotal,
      restricted: i.restricted,
      inStock: i.product.inStock,
    })),
  };
}

/** Where the customer stands on this month's volume discount, in their own currency. */
export function discountStatus(spendUsd: number, tiers: DiscountTier[], country: DestinationCountry) {
  const currency = DESTINATION_COUNTRIES[country].currency;
  const local = (usd: number) => round2(usd * USD_RATES[currency]);
  const current = tierFor(spendUsd, tiers);
  const next = nextTier(spendUsd, tiers);
  return {
    currency,
    monthSpend: local(spendUsd),
    currentPercent: current?.percent ?? 0,
    next: next ? { percent: next.percent, threshold: local(next.minMonthlySpendUsd), remaining: local(next.minMonthlySpendUsd - spendUsd) } : null,
    progress: next ? Math.min(1, spendUsd / next.minMonthlySpendUsd) : 1,
    tiers: tiers.map((t) => ({ percent: t.percent, threshold: local(t.minMonthlySpendUsd) })),
  };
}

export const serialiseOrder = (o: Order, originOf: (storeId?: string, storeName?: string) => string | null = () => null) => ({
  id: o.id,
  createdAt: o.createdAt,
  currency: o.currency,
  subtotal: o.subtotal,
  discountPercent: o.discountPercent,
  discountAmount: o.discountAmount,
  total: o.total,
  payment: o.payment,
  paymentStatus: o.paymentStatus,
  destination: o.destination,
  address: o.address,
  stageIndex: o.stageIndex,
  history: o.history,
  lines: o.lines.map((l) => ({ ...l, origin: originOf(l.storeId, l.storeName) })),
});

export const COUNTRIES = { origins: ORIGIN_COUNTRIES, destinations: DESTINATION_COUNTRIES };

/** Only hand Stripe's return redirect back to the app itself, never to an arbitrary site. */
export function safeAppReturn(to: string | null): string | null {
  if (!to) return null;
  return /^(shiphome|exp|exps):\/\//i.test(to) ? to : null;
}
