import Link from "next/link";
import { ProductForm } from "@/components/ProductForm";
import { requireStoreOwner } from "@/lib/auth";
import { DESTINATION_COUNTRIES, ORIGIN_COUNTRIES, formatMoney } from "@/lib/config";
import { getProducts, getStoreOrderItems } from "@/lib/data";
import { ORDER_STAGES } from "@/lib/types";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  invalid: "Please check the product details: name, category, a price above zero and a weight between 0.01 and 100 kg.",
  notyours: "That product isn't in your store.",
};

export default async function PortalPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; edit?: string }> }) {
  const { saved, error, edit } = await searchParams;
  const { store } = await requireStoreOwner();
  const [products, items] = await Promise.all([getProducts(store.id), getStoreOrderItems(store)]);
  const toPrepare = items.filter((i) => i.stageIndex === 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-stone-500">Store portal</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{store.name}</h1>
        <p className="text-stone-600">
          {ORIGIN_COUNTRIES[store.country].flag} {store.city}, {ORIGIN_COUNTRIES[store.country].name} ·{" "}
          <Link href={`/stores/${store.id}`} className="underline">View your shop page</Link>
          {store.active === false && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Hidden from customers</span>}
        </p>
      </div>

      {saved && <p className="rounded bg-brand-50 px-3 py-2 text-sm text-brand-900">Saved. Customers see the change straight away.</p>}
      {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{ERRORS[error] ?? "Something went wrong."}</p>}

      <section className="card">
        <h2 className="font-semibold">Items to prepare</h2>
        <p className="text-sm text-stone-500">Paid orders that include your products and haven&apos;t been collected yet.</p>
        {toPrepare.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">Nothing to prepare right now.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-100 text-sm">
            {toPrepare.map((i) => (
              <li key={`${i.orderId}-${i.productId}`} className="flex justify-between py-2">
                <span><strong>{i.qty} ×</strong> {i.name}</span>
                <span className="text-stone-500">Order {i.orderId} · {new Date(i.createdAt).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="font-semibold">Add a product</h2>
          <p className="text-sm text-stone-500">
            You set the price in {store.currency}. Customers in {Object.values(DESTINATION_COUNTRIES).map((d) => d.name).join(", ")} see it converted, with shipping added on top.
          </p>
        </div>
        <ProductForm store={store} submitLabel="Add product" />
      </section>

      <section className="card">
        <h2 className="font-semibold">Your products ({products.length})</h2>
        <ul className="mt-3 divide-y divide-stone-100">
          {products.map((p) =>
            edit === p.id ? (
              <li key={p.id} id={p.id} className="py-4">
                <ProductForm store={store} product={p} submitLabel="Save" />
                <Link href="/portal" className="mt-2 inline-block text-sm text-stone-500 underline">Cancel</Link>
              </li>
            ) : (
              <li key={p.id} id={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                <span className="min-w-48 flex-1">
                  <span className="font-medium">{p.name}</span>
                  <span className="block text-xs text-stone-500">{p.category} · {p.weightKg} kg</span>
                </span>
                <span className="w-32 font-medium">{formatMoney(p.price, store.currency)}</span>
                <span className={`w-24 text-xs ${p.inStock ? "text-brand-700" : "text-stone-500"}`}>{p.inStock ? "In stock" : "Out of stock"}</span>
                {p.restrictedIn.length > 0 && (
                  <span className="text-xs text-red-700">Can&apos;t ship to {p.restrictedIn.map((c) => DESTINATION_COUNTRIES[c].name).join(", ")}</span>
                )}
                <Link href={`/portal?edit=${p.id}#${p.id}`} className="btn-secondary ml-auto">Edit</Link>
              </li>
            ),
          )}
        </ul>
      </section>

      <section className="card">
        <h2 className="font-semibold">Recent orders with your products</h2>
        {items.length === 0 && <p className="mt-2 text-sm text-stone-500">No orders yet.</p>}
        <ul className="mt-2 divide-y divide-stone-100 text-sm">
          {items.slice(0, 50).map((i) => (
            <li key={`${i.orderId}-${i.productId}`} className="flex justify-between py-2">
              <span>{i.qty} × {i.name}</span>
              <span className="text-stone-500">{i.stageIndex === ORDER_STAGES.length - 1 ? "Delivered" : i.stage}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
