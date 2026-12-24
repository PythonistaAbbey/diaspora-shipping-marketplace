import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { NavLink } from "@/components/NavLink";
import { BRAND, DESTINATION_COUNTRIES } from "@/lib/config";
import { currentCustomer } from "@/lib/auth";
import { getCartCount, getStoreByOwnerEmail } from "@/lib/data";
import { paymentsEnabled } from "@/lib/stripe";
import { signOut } from "./actions";

const title = `${BRAND} | Shop African stores, delivered to your door`;
const description = "Buy from stores in Nigeria, Ghana, South Africa and Kenya and ship to Canada, the UK and the US in one app.";

export const metadata: Metadata = {
  // Link previews need absolute image URLs. Without APP_URL, Next.js uses the Vercel production domain.
  metadataBase: process.env.APP_URL ? new URL(process.env.APP_URL) : undefined,
  title,
  description,
  // The preview image itself is src/app/opengraph-image.png.
  openGraph: { type: "website", siteName: BRAND, title, description },
  twitter: { card: "summary_large_image", title, description },
  appleWebApp: { capable: true, title: BRAND, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#006b3f",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const customer = await currentCustomer();
  const cartCount = customer ? await getCartCount(customer.id) : 0;
  const ownStore = customer ? await getStoreByOwnerEmail(customer.email) : null;
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <div className="aurora" aria-hidden />
        <header className="glass sticky top-0 z-30 rounded-none border-x-0 border-t-0">
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <Link href="/" className="group flex items-center gap-2 text-lg font-extrabold tracking-tight text-brand-900">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-600 via-gold to-flag-red text-lg shadow-md transition duration-300 group-hover:rotate-6 group-hover:scale-110">
                📦
              </span>
              {BRAND}
            </Link>
            {/* On phones the links drop to their own scrollable row under the logo and cart. */}
            <div className="order-last -mx-1 flex w-full gap-1 overflow-x-auto pb-1 text-sm font-medium md:order-none md:mx-0 md:w-auto md:pb-0">
              <NavLink href="/stores">Stores</NavLink>
              <NavLink href="/rates">Rates</NavLink>
              {customer && (
                <>
                  <NavLink href="/orders">Orders</NavLink>
                  <NavLink href="/wallet">Wallet</NavLink>
                  {customer.role === "staff" && <NavLink href="/admin">Operations</NavLink>}
                  {ownStore && <NavLink href="/portal">My store</NavLink>}
                </>
              )}
            </div>
            <div className="ml-auto flex items-center gap-3 text-sm">
              <Link
                href="/cart"
                className="relative flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-stone-800 transition hover:bg-white/70"
                aria-label={`Cart, ${cartCount} items`}
              >
                <span aria-hidden>🛒</span> Cart
                {cartCount > 0 && (
                  <span key={cartCount} className="animate-pop rounded-full bg-flag-red px-2 py-0.5 text-xs font-bold text-white shadow">
                    {cartCount}
                  </span>
                )}
              </Link>
              {customer ? (
                <>
                  <span className="hidden text-stone-600 sm:inline">
                    {DESTINATION_COUNTRIES[customer.country].flag} {customer.name}
                  </span>
                  <form action={signOut}>
                    <button className="rounded-full px-3 py-1.5 text-stone-600 transition hover:bg-white/70 hover:text-stone-900">Sign out</button>
                  </form>
                </>
              ) : (
                <Link href="/signin" className="btn">Sign in</Link>
              )}
            </div>
          </nav>
          <div className="flag-stripe h-1 w-full opacity-90" aria-hidden />
        </header>
        {!paymentsEnabled() && (
          <p role="note" className="bg-gold px-4 py-2 text-center text-sm text-ink">
            <strong>This is a demo.</strong> The stores are samples, no payment is taken and nothing will be shipped. Please don&apos;t enter your real address.
          </p>
        )}
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10">
          <div className="glass flex flex-col gap-2 rounded-2xl px-5 py-4 text-xs text-stone-600 sm:flex-row sm:items-center sm:justify-between">
            <span>Prices include shipping, handling and duties to your country. Store prices are set by each store.</span>
            <span aria-label="Countries we connect">🇳🇬 🇬🇭 🇿🇦 🇰🇪 → 🇨🇦 🇬🇧 🇺🇸</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
