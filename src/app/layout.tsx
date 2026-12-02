import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { BRAND, DESTINATION_COUNTRIES } from "@/lib/config";
import { currentCustomer } from "@/lib/session";
import { getCartCount, signOut } from "./actions";

export const metadata: Metadata = {
  title: `${BRAND} | Shop African stores, delivered to your door`,
  description: "Buy from stores in Nigeria, Ghana, South Africa and Kenya and ship to Canada, the UK and the US in one app.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const customer = await currentCustomer();
  const cartCount = await getCartCount();
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="border-b border-stone-200 bg-white">
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="text-lg font-bold text-brand-700">📦 {BRAND}</Link>
            <Link href="/stores" className="text-sm hover:text-brand-700">Stores</Link>
            {customer && (
              <>
                <Link href="/orders" className="text-sm hover:text-brand-700">Orders</Link>
                <Link href="/wallet" className="text-sm hover:text-brand-700">Wallet</Link>
              </>
            )}
            <div className="ml-auto flex items-center gap-4 text-sm">
              <Link href="/cart" className="hover:text-brand-700">
                Cart{cartCount > 0 && <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">{cartCount}</span>}
              </Link>
              {customer ? (
                <>
                  <span className="text-stone-500">
                    {DESTINATION_COUNTRIES[customer.country].flag} {customer.name}
                  </span>
                  <form action={signOut}><button className="text-stone-500 hover:text-stone-800">Sign out</button></form>
                </>
              ) : (
                <Link href="/signin" className="btn">Sign in</Link>
              )}
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-xs text-stone-500">
          Prices include shipping, handling and duties to your country. Store prices are set by each store.
          {" · "}<Link href="/admin" className="underline">Operations</Link>
        </footer>
      </body>
    </html>
  );
}
