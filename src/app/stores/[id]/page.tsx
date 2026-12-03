import Link from "next/link";
import { notFound } from "next/navigation";
import { DESTINATION_COUNTRIES, ORIGIN_COUNTRIES, formatMoney } from "@/lib/config";
import { currentCustomer } from "@/lib/auth";
import { getProducts, getSettings, getStores } from "@/lib/data";
import { priceItem } from "@/lib/pricing";
import { addToCart } from "@/app/actions";
import { AddToCartButton } from "@/components/AddToCartButton";
import { FlagStripe } from "@/components/Flag";

export const dynamic = "force-dynamic";

export default async function StorePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [stores, settings] = await Promise.all([getStores(), getSettings()]);
  const store = stores.find((s) => s.id === id);
  if (!store) notFound();
  const customer = await currentCustomer();
  const dest = customer?.country ?? "US";
  const destCur = DESTINATION_COUNTRIES[dest].currency;
  const products = await getProducts(store.id);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/stores" className="text-sm text-stone-500 hover:underline">← All stores</Link>
        <FlagStripe country={store.country} className="mt-3 h-2 w-24" />
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{store.name}</h1>
        <p className="text-stone-600">{ORIGIN_COUNTRIES[store.country].flag} {store.city}, {ORIGIN_COUNTRIES[store.country].name} · {store.description}</p>
        <p className="mt-2 text-sm text-stone-500">
          Prices are delivered to {DESTINATION_COUNTRIES[dest].flag} {DESTINATION_COUNTRIES[dest].name}, shipping included.
          {!customer && <> <Link href="/signin" className="underline">Sign in</Link> to see prices for your country.</>}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => {
          const priced = priceItem(p, store, dest, settings);
          const blocked = priced.restricted || !p.inStock;
          return (
            <div key={p.id} className="card card-hover animate-rise group flex flex-col" style={{ animationDelay: `${Math.min(products.indexOf(p), 8) * 50}ms` }}>
              <p className="text-xs uppercase tracking-wide text-stone-500">{p.category}</p>
              <h2 className="mt-1 font-semibold">{p.name}</h2>
              <p className="mt-3 text-2xl font-extrabold tracking-tight text-brand-900">{formatMoney(priced.allIn, destCur)}</p>
              <p className="text-xs text-stone-500">
                Store price {formatMoney(p.price, store.currency)} + delivery {formatMoney(priced.shipping, destCur)}
              </p>
              {priced.restricted && (
                <p className="mt-2 rounded bg-red-50 px-2 py-1 text-xs text-red-700">Can&apos;t be shipped to {DESTINATION_COUNTRIES[dest].name}</p>
              )}
              {!p.inStock && <p className="mt-2 text-xs text-stone-500">Out of stock</p>}
              <form action={addToCart} className="mt-auto pt-4">
                <input type="hidden" name="productId" value={p.id} />
                <AddToCartButton disabled={blocked} label={!p.inStock ? "Out of stock" : priced.restricted ? "Not available" : "Add to cart"} />
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
