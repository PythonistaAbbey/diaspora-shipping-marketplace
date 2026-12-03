import { boolean, index, integer, jsonb, numeric, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import type { DestinationCountry, OrderLine, OrderStage, OriginCountry, Settings } from "@/lib/types";

const money = (name: string) => numeric(name, { precision: 14, scale: 2, mode: "number" });

export const stores = pgTable("stores", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  country: text("country").$type<OriginCountry>().notNull(),
  city: text("city").notNull(),
  description: text("description").notNull(),
  currency: text("currency").notNull(),
  /** The store owner's login email. Whoever has an account with this email manages the store in /portal. */
  ownerEmail: text("owner_email").unique(),
  /** Hidden from customers when false. */
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const products = pgTable(
  "products",
  {
    id: text("id").primaryKey(),
    storeId: text("store_id").notNull().references(() => stores.id),
    name: text("name").notNull(),
    category: text("category").notNull(),
    price: money("price").notNull(), // set by the store, in the store's currency
    weightKg: numeric("weight_kg", { precision: 8, scale: 3, mode: "number" }).notNull(),
    restrictedIn: jsonb("restricted_in").$type<DestinationCountry[]>().notNull().default([]),
    inStock: boolean("in_stock").notNull().default(true),
  },
  (t) => [index("products_store_idx").on(t.storeId)],
);

export const customers = pgTable("customers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<"customer" | "staff">().notNull().default("customer"),
  country: text("country").$type<DestinationCountry>().notNull(),
  walletBalance: money("wallet_balance").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  /** SHA-256 of the session token; the raw token only lives in the user's cookie. */
  tokenHash: text("token_hash").primaryKey(),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const cartLines = pgTable(
  "cart_lines",
  {
    customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull().references(() => products.id),
    qty: integer("qty").notNull(),
  },
  (t) => [primaryKey({ columns: [t.customerId, t.productId] })],
);

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    customerId: text("customer_id").notNull().references(() => customers.id),
    lines: jsonb("lines").$type<OrderLine[]>().notNull(),
    currency: text("currency").notNull(),
    subtotal: money("subtotal").notNull(),
    discountPercent: numeric("discount_percent", { precision: 5, scale: 2, mode: "number" }).notNull(),
    discountAmount: money("discount_amount").notNull(),
    total: money("total").notNull(),
    payment: text("payment").$type<"wallet" | "cash">().notNull(),
    destination: text("destination").$type<DestinationCountry>().notNull(),
    address: text("address").notNull(),
    /** "paid" once money is confirmed; "pending" while the customer is on Stripe; "cancelled" if the session expired. */
    paymentStatus: text("payment_status").$type<"paid" | "pending" | "cancelled">().notNull().default("paid"),
    stripeSessionId: text("stripe_session_id").unique(),
    stageIndex: integer("stage_index").notNull().default(0),
    history: jsonb("history").$type<{ stage: OrderStage; at: string }[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("orders_customer_idx").on(t.customerId, t.createdAt)],
);

export const walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: text("id").primaryKey(),
    customerId: text("customer_id").notNull().references(() => customers.id),
    type: text("type").$type<"top-up" | "payment">().notNull(),
    amount: money("amount").notNull(),
    orderId: text("order_id"),
    /** Set for Stripe top-ups; unique so a payment can never be credited twice. */
    stripeSessionId: text("stripe_session_id").unique(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("wallet_tx_customer_idx").on(t.customerId)],
);

/** Single-row table holding editable business settings (discount tiers, shipping rates). */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  value: jsonb("value").$type<Settings>().notNull(),
});
