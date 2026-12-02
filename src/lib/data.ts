import "server-only";
import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { round2 } from "./config";
import { newId } from "./ids";
import { quoteCart, type PricingContext } from "./pricing";
import {
  ORDER_STAGES,
  type CartLine,
  type DestinationCountry,
  type DiscountTier,
  type Order,
  type PaymentMethod,
  type Product,
  type Settings,
  type Store,
  type WalletTransaction,
} from "./types";

type OrderRow = typeof schema.orders.$inferSelect;
const toOrder = (r: OrderRow): Order => ({ ...r, currency: r.currency as Order["currency"], createdAt: r.createdAt.toISOString() });

// ---------- Catalogue and settings ----------

export async function getSettings(): Promise<Settings> {
  const db = await getDb();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  return row.value;
}

export async function getStores(): Promise<Store[]> {
  const db = await getDb();
  return (await db.select().from(schema.stores).orderBy(asc(schema.stores.name))) as Store[];
}

export async function getProducts(storeId?: string): Promise<Product[]> {
  const db = await getDb();
  const q = db.select().from(schema.products);
  return (await (storeId ? q.where(eq(schema.products.storeId, storeId)) : q).orderBy(asc(schema.products.name))) as Product[];
}

function monthStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function getOrdersThisMonth(customerId: string): Promise<Order[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.orders)
    .where(and(eq(schema.orders.customerId, customerId), gte(schema.orders.createdAt, monthStart())));
  return rows.map(toOrder);
}

/** Everything the pricing rules need for one customer. */
export async function getPricingContext(customerId: string): Promise<PricingContext> {
  const [stores, products, settings, orders] = await Promise.all([
    getStores(),
    getProducts(),
    getSettings(),
    getOrdersThisMonth(customerId),
  ]);
  return { stores, products, settings, orders };
}

// ---------- Customers ----------

export async function findCustomerByEmail(email: string) {
  const db = await getDb();
  const [row] = await db.select().from(schema.customers).where(eq(schema.customers.email, email.toLowerCase()));
  return row ?? null;
}

export async function createCustomer(input: {
  name: string;
  email: string;
  passwordHash: string;
  country: DestinationCountry;
  role: "customer" | "staff";
}): Promise<string> {
  const db = await getDb();
  const id = newId("cus");
  await db.insert(schema.customers).values({ id, ...input, email: input.email.toLowerCase() });
  return id;
}

// ---------- Cart ----------

export async function getCart(customerId: string): Promise<CartLine[]> {
  const db = await getDb();
  return db
    .select({ productId: schema.cartLines.productId, qty: schema.cartLines.qty })
    .from(schema.cartLines)
    .where(eq(schema.cartLines.customerId, customerId));
}

export async function getCartCount(customerId: string): Promise<number> {
  const db = await getDb();
  const [row] = await db
    .select({ n: sql<number>`coalesce(sum(${schema.cartLines.qty}), 0)::int` })
    .from(schema.cartLines)
    .where(eq(schema.cartLines.customerId, customerId));
  return Number(row?.n ?? 0);
}

export async function addCartItem(customerId: string, productId: string) {
  const db = await getDb();
  const [p] = await db.select().from(schema.products).where(eq(schema.products.id, productId));
  if (!p?.inStock) return;
  await db
    .insert(schema.cartLines)
    .values({ customerId, productId, qty: 1 })
    .onConflictDoUpdate({
      target: [schema.cartLines.customerId, schema.cartLines.productId],
      set: { qty: sql`least(${schema.cartLines.qty} + 1, 99)` },
    });
}

export async function setCartItemQty(customerId: string, productId: string, qty: number) {
  const db = await getDb();
  const where = and(eq(schema.cartLines.customerId, customerId), eq(schema.cartLines.productId, productId));
  if (qty <= 0) await db.delete(schema.cartLines).where(where);
  else await db.update(schema.cartLines).set({ qty }).where(where);
}

// ---------- Wallet ----------

export async function topUpWallet(customerId: string, amount: number) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx
      .update(schema.customers)
      .set({ walletBalance: sql`${schema.customers.walletBalance} + ${amount}` })
      .where(eq(schema.customers.id, customerId));
    await tx.insert(schema.walletTransactions).values({ id: newId("wt"), customerId, type: "top-up", amount });
  });
}

export async function getWalletTransactions(customerId: string): Promise<WalletTransaction[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.walletTransactions)
    .where(eq(schema.walletTransactions.customerId, customerId))
    .orderBy(desc(schema.walletTransactions.at))
    .limit(100);
  return rows.map((r) => ({ ...r, orderId: r.orderId ?? undefined, at: r.at.toISOString() }));
}

// ---------- Orders ----------

export type PlaceOrderResult = { orderId: string } | { error: "empty" | "restricted" | "funds" };

/**
 * Price the cart on the server and place the order in one transaction.
 * The wallet is debited with a guarded UPDATE, so two checkouts at once can't overspend it.
 */
export async function placeOrder(
  customer: { id: string; country: DestinationCountry },
  payment: PaymentMethod,
  address: string,
): Promise<PlaceOrderResult> {
  const db = await getDb();
  const ctx = await getPricingContext(customer.id);
  return db.transaction(async (tx) => {
    const lines = await tx
      .select({ productId: schema.cartLines.productId, qty: schema.cartLines.qty })
      .from(schema.cartLines)
      .where(eq(schema.cartLines.customerId, customer.id));
    if (lines.length === 0) return { error: "empty" as const };
    const q = quoteCart(ctx, customer.id, lines, customer.country);
    if (q.hasRestricted) return { error: "restricted" as const };

    const orderId = newId("ord");
    if (payment === "wallet") {
      const debited = await tx
        .update(schema.customers)
        .set({ walletBalance: sql`${schema.customers.walletBalance} - ${q.total}` })
        .where(and(eq(schema.customers.id, customer.id), gte(schema.customers.walletBalance, q.total)))
        .returning({ id: schema.customers.id });
      if (debited.length === 0) return { error: "funds" as const };
      await tx.insert(schema.walletTransactions).values({
        id: newId("wt"),
        customerId: customer.id,
        type: "payment",
        amount: -q.total,
        orderId,
      });
    }

    const now = new Date();
    await tx.insert(schema.orders).values({
      id: orderId,
      customerId: customer.id,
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
      total: round2(q.total),
      payment,
      destination: customer.country,
      address,
      stageIndex: 0,
      history: [{ stage: ORDER_STAGES[0], at: now.toISOString() }],
      createdAt: now,
    });
    await tx.delete(schema.cartLines).where(eq(schema.cartLines.customerId, customer.id));
    return { orderId };
  });
}

export async function getCustomerOrders(customerId: string): Promise<Order[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.customerId, customerId))
    .orderBy(desc(schema.orders.createdAt));
  return rows.map(toOrder);
}

export async function getCustomerOrder(customerId: string, orderId: string): Promise<Order | null> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.orders)
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.customerId, customerId)));
  return row ? toOrder(row) : null;
}

// ---------- Operations ----------

export async function getOpenOrders(): Promise<Order[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.orders)
    .where(lt(schema.orders.stageIndex, ORDER_STAGES.length - 1))
    .orderBy(desc(schema.orders.createdAt));
  return rows.map(toOrder);
}

export async function advanceOrderStage(orderId: string) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [o] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId));
    if (!o || o.stageIndex >= ORDER_STAGES.length - 1) return;
    const stageIndex = o.stageIndex + 1;
    await tx
      .update(schema.orders)
      .set({ stageIndex, history: [...o.history, { stage: ORDER_STAGES[stageIndex], at: new Date().toISOString() }] })
      .where(and(eq(schema.orders.id, orderId), eq(schema.orders.stageIndex, o.stageIndex)));
  });
}

export async function saveDiscountTiers(tiers: DiscountTier[]) {
  const db = await getDb();
  const current = await getSettings();
  await db.update(schema.settings).set({ value: { ...current, discountTiers: tiers } }).where(eq(schema.settings.id, 1));
}
