export type OriginCountry = "NG" | "GH" | "ZA" | "KE";
export type DestinationCountry = "CA" | "GB" | "US";
export type Currency = "NGN" | "GHS" | "ZAR" | "KES" | "CAD" | "GBP" | "USD";

export interface Store {
  id: string;
  name: string;
  country: OriginCountry;
  city: string;
  description: string;
  currency: Currency;
  ownerEmail?: string | null;
  active?: boolean;
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  category: string;
  /** Price set by the store, in the store's own currency. */
  price: number;
  /** Shipping weight in kg, used for the all-in shipping rate. */
  weightKg: number;
  /** Items barred from import in these destinations. */
  restrictedIn: DestinationCountry[];
  inStock: boolean;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  country: DestinationCountry;
  walletBalance: number; // in the customer's currency
  createdAt: string;
}

export interface CartLine {
  productId: string;
  qty: number;
}

export type PaymentMethod = "wallet" | "cash";

export const ORDER_STAGES = [
  "Purchased from store",
  "Received at origin hub",
  "In transit",
  "Arrived in destination country",
  "Delivered",
] as const;
export type OrderStage = (typeof ORDER_STAGES)[number];

export interface OrderLine {
  productId: string;
  name: string;
  /** Present on orders placed after the store portal launched. */
  storeId?: string;
  storeName: string;
  qty: number;
  /** All-in unit price (goods + shipping) in the customer's currency. */
  unitPrice: number;
  goodsUnitPrice: number;
  shippingUnitPrice: number;
}

export interface Order {
  id: string;
  customerId: string;
  lines: OrderLine[];
  currency: Currency;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  payment: PaymentMethod;
  paymentStatus: "paid" | "pending" | "cancelled";
  stripeSessionId?: string | null;
  destination: DestinationCountry;
  address: string;
  stageIndex: number;
  history: { stage: OrderStage; at: string }[];
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  customerId: string;
  type: "top-up" | "payment";
  amount: number;
  orderId?: string;
  at: string;
}

export interface DiscountTier {
  /** Monthly spend (customer currency, after conversion to USD) at which this tier applies. */
  minMonthlySpendUsd: number;
  percent: number;
}

export interface Settings {
  discountTiers: DiscountTier[];
  /** All-in shipping rate per kg in USD, by origin and destination. Includes handling, duties and insurance. */
  shippingRatePerKgUsd: Record<OriginCountry, Record<DestinationCountry, number>>;
  /** Minimum shipping charge per item, USD. */
  minShippingPerItemUsd: number;
}

/** Seed data shape. The live data is in Postgres (see src/db/schema.ts). */
export interface Database {
  stores: Store[];
  products: Product[];
  orders: Order[];
  settings: Settings;
}
