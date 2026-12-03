import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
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

/** Stores customers can shop. Pass includeInactive for staff views. */
export async function getStores(opts: { includeInactive?: boolean } = {}): Promise<Store[]> {
  const db = await getDb();
  const q = db.select().from(schema.stores);
  const rows = await (opts.includeInactive ? q : q.where(eq(schema.stores.active, true))).orderBy(asc(schema.stores.name));
  return rows as Store[];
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
    .where(
      and(
        eq(schema.orders.customerId, customerId),
        eq(schema.orders.paymentStatus, "paid"),
        gte(schema.orders.createdAt, monthStart()),
      ),
    );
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
  return rows.map((r) => ({ id: r.id, customerId: r.customerId, type: r.type, amount: r.amount, orderId: r.orderId ?? undefined, at: r.at.toISOString() }));
}

// ---------- Orders ----------

export type PlaceOrderResult =
  | { orderId: string; total: number; currency: Order["currency"] }
  | { error: "empty" | "restricted" | "funds" };

/**
 * Price the cart on the server and place the order in one transaction.
 * The wallet is debited with a guarded UPDATE, so two checkouts at once can't overspend it.
 *
 * With awaitingCardPayment, the order is created as "pending" and the cart is kept until
 * Stripe confirms the payment (see markOrderPaid).
 */
export async function placeOrder(
  customer: { id: string; country: DestinationCountry },
  payment: PaymentMethod,
  address: string,
  opts: { awaitingCardPayment?: boolean } = {},
): Promise<PlaceOrderResult> {
  const pending = payment === "cash" && !!opts.awaitingCardPayment;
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
        storeId: i.store.id,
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
      paymentStatus: pending ? "pending" : "paid",
      stageIndex: 0,
      history: pending ? [] : [{ stage: ORDER_STAGES[0], at: now.toISOString() }],
      createdAt: now,
    });
    if (!pending) await tx.delete(schema.cartLines).where(eq(schema.cartLines.customerId, customer.id));
    return { orderId, total: round2(q.total), currency: q.currency };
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
    .where(and(eq(schema.orders.paymentStatus, "paid"), lt(schema.orders.stageIndex, ORDER_STAGES.length - 1)))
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

// ---------- Stripe payments ----------

export async function attachStripeSession(orderId: string, sessionId: string) {
  const db = await getDb();
  await db.update(schema.orders).set({ stripeSessionId: sessionId }).where(eq(schema.orders.id, orderId));
}

/**
 * Mark a pending order as paid. Safe to call more than once (webhook and return page
 * may both arrive): only the first call changes anything. Returns true if it did.
 */
export async function markOrderPaid(orderId: string, sessionId: string): Promise<boolean> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const now = new Date().toISOString();
    const [o] = await tx
      .update(schema.orders)
      .set({ paymentStatus: "paid", stripeSessionId: sessionId, history: [{ stage: ORDER_STAGES[0], at: now }] })
      .where(and(eq(schema.orders.id, orderId), eq(schema.orders.paymentStatus, "pending")))
      .returning();
    if (!o) return false;
    const productIds = o.lines.map((l) => l.productId);
    if (productIds.length > 0) {
      await tx
        .delete(schema.cartLines)
        .where(and(eq(schema.cartLines.customerId, o.customerId), inArray(schema.cartLines.productId, productIds)));
    }
    return true;
  });
}

export async function cancelPendingOrder(orderId: string) {
  const db = await getDb();
  await db
    .update(schema.orders)
    .set({ paymentStatus: "cancelled" })
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.paymentStatus, "pending")));
}

/** Credit a Stripe top-up once. The unique session id makes repeat calls a no-op. Returns true if credited. */
export async function creditStripeTopUp(customerId: string, amount: number, sessionId: string): Promise<boolean> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(schema.walletTransactions)
      .values({ id: newId("wt"), customerId, type: "top-up", amount, stripeSessionId: sessionId })
      .onConflictDoNothing({ target: schema.walletTransactions.stripeSessionId })
      .returning({ id: schema.walletTransactions.id });
    if (inserted.length === 0) return false;
    await tx
      .update(schema.customers)
      .set({ walletBalance: sql`${schema.customers.walletBalance} + ${amount}` })
      .where(eq(schema.customers.id, customerId));
    return true;
  });
}

/** Remove a pending order that never reached Stripe (session creation failed). */
export async function deleteUnstartedOrder(orderId: string) {
  const db = await getDb();
  await db
    .delete(schema.orders)
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.paymentStatus, "pending"), isNull(schema.orders.stripeSessionId)));
}

// ---------- Store portal ----------

export async function getStoreByOwnerEmail(email: string): Promise<Store | null> {
  const db = await getDb();
  const [row] = await db.select().from(schema.stores).where(eq(schema.stores.ownerEmail, email.toLowerCase()));
  return (row as Store) ?? null;
}

export interface ProductInput {
  name: string;
  category: string;
  price: number;
  weightKg: number;
  inStock: boolean;
}

export async function createProduct(storeId: string, input: ProductInput): Promise<string> {
  const db = await getDb();
  const id = newId("p");
  await db.insert(schema.products).values({ id, storeId, ...input, restrictedIn: [] });
  return id;
}

/** Update a product, but only if it belongs to the given store. Returns false otherwise. */
export async function updateStoreProduct(storeId: string, productId: string, input: ProductInput): Promise<boolean> {
  const db = await getDb();
  const updated = await db
    .update(schema.products)
    .set(input)
    .where(and(eq(schema.products.id, productId), eq(schema.products.storeId, storeId)))
    .returning({ id: schema.products.id });
  return updated.length > 0;
}

export interface StoreOrderItem {
  orderId: string;
  createdAt: string;
  stage: string;
  stageIndex: number;
  productId: string;
  name: string;
  qty: number;
}

/** Paid order lines for one store's products, newest first: what the store needs to prepare. */
export async function getStoreOrderItems(store: Store): Promise<StoreOrderItem[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.paymentStatus, "paid"))
    .orderBy(desc(schema.orders.createdAt))
    .limit(500);
  return rows.flatMap((o) =>
    o.lines
      // Older orders only stored the store name, so fall back to it.
      .filter((l) => (l.storeId ? l.storeId === store.id : l.storeName === store.name))
      .map((l) => ({
        orderId: o.id,
        createdAt: o.createdAt.toISOString(),
        stage: ORDER_STAGES[o.stageIndex],
        stageIndex: o.stageIndex,
        productId: l.productId,
        name: l.name,
        qty: l.qty,
      })),
  );
}

// ---------- Staff: stores ----------

export interface StoreInput {
  name: string;
  country: Store["country"];
  city: string;
  description: string;
  ownerEmail: string | null;
}

export async function createStore(input: StoreInput & { currency: Store["currency"] }): Promise<string> {
  const db = await getDb();
  const id = newId("st");
  await db.insert(schema.stores).values({ id, ...input, ownerEmail: input.ownerEmail?.toLowerCase() || null });
  return id;
}

export async function updateStoreAdmin(storeId: string, patch: { ownerEmail?: string | null; active?: boolean }) {
  const db = await getDb();
  const set: Partial<typeof schema.stores.$inferInsert> = {};
  if (patch.ownerEmail !== undefined) set.ownerEmail = patch.ownerEmail?.toLowerCase() || null;
  if (patch.active !== undefined) set.active = patch.active;
  await db.update(schema.stores).set(set).where(eq(schema.stores.id, storeId));
}

export async function setProductRestrictions(productId: string, restrictedIn: DestinationCountry[]) {
  const db = await getDb();
  await db.update(schema.products).set({ restrictedIn }).where(eq(schema.products.id, productId));
}
