import type { CountryCode } from '@/theme';

export type Destination = 'CA' | 'GB' | 'US';
export type Origin = 'NG' | 'GH' | 'ZA' | 'KE';

export interface User {
  id: string;
  name: string;
  email: string;
  country: Destination;
  currency: string;
  walletBalance: number;
  role: 'customer' | 'staff';
}

export interface StoreSummary {
  id: string;
  name: string;
  country: Origin;
  city: string;
  description: string;
  productCount: number;
  categories: string[];
}

export interface Product {
  id: string;
  name: string;
  category: string;
  weightKg: number;
  inStock: boolean;
  restricted: boolean;
  price: number;
  goods: number;
  shipping: number;
}

export interface StoreDetail {
  store: Omit<StoreSummary, 'productCount' | 'categories'>;
  destination: Destination;
  currency: string;
  products: Product[];
}

export interface Discount {
  currency: string;
  monthSpend: number;
  currentPercent: number;
  next: { percent: number; threshold: number; remaining: number } | null;
  progress: number;
  tiers: { percent: number; threshold: number }[];
}

export interface CartItem {
  productId: string;
  name: string;
  category: string;
  storeId: string;
  storeName: string;
  origin: Origin;
  qty: number;
  unitPrice: number;
  goods: number;
  shipping: number;
  lineTotal: number;
  restricted: boolean;
  inStock: boolean;
}

export interface Cart {
  quote: {
    currency: string;
    subtotal: number;
    goodsTotal: number;
    shippingTotal: number;
    discountPercent: number;
    discountAmount: number;
    total: number;
    hasRestricted: boolean;
    items: CartItem[];
  };
  walletBalance: number;
  cardPayments: boolean;
  discount: Discount;
}

export interface WalletTx {
  id: string;
  type: 'top-up' | 'payment';
  amount: number;
  orderId?: string;
  at: string;
}

export interface Wallet {
  balance: number;
  currency: string;
  transactions: WalletTx[];
  discount: Discount;
  cardPayments: boolean;
}

export interface OrderLine {
  productId: string;
  name: string;
  storeName: string;
  qty: number;
  unitPrice: number;
  origin: CountryCode | null;
}

export interface Order {
  id: string;
  createdAt: string;
  currency: string;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  payment: 'wallet' | 'cash';
  paymentStatus: 'paid' | 'pending' | 'cancelled';
  destination: Destination;
  address: string;
  stageIndex: number;
  history: { stage: string; at: string }[];
  lines: OrderLine[];
}
