import Link from "next/link";
import { DESTINATION_COUNTRIES, formatMoney } from "@/lib/config";
import { requireCustomer } from "@/lib/auth";
import { getCart, getPricingContext } from "@/lib/data";
import { quoteCart } from "@/lib/pricing";
import { setCartQty } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const customer = await requireCustomer("/cart");
  const [ctx, cart] = await Promise.all([getPricingContext(customer.id), getCart(customer.id)]);
  const q = quoteCart(ctx, customer.id, cart, customer.country);
  const m = (n: number) => formatMoney(n, q.currency);

  if (q.items.length === 0) {
    return (
      <div className="card text-center">
        <p className="text-stone-600">Your cart is empty.</p>
        <Link href="/stores" className="btn mt-4">Browse stores</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Cart</h1>
        {q.items.map((i) => (
          <div key={i.product.id} className="card flex items-center gap-4">
            <div className="flex-1">
              <p className="font-semibold">{i.product.name}</p>
              <p className="text-xs text-stone-500">{i.store.name} · {m(i.allIn)} each, delivered</p>
              {i.restricted && <p className="text-xs text-red-700">Can&apos;t be shipped to {DESTINATION_COUNTRIES[customer.country].name}. Please remove it.</p>}
            </div>
            <form action={setCartQty} className="flex items-center gap-2">
              <input type="hidden" name="productId" value={i.product.id} />
              <input name="qty" type="number" min={0} max={99} defaultValue={i.qty} className="input w-20" />
              <button className="btn-secondary">Update</button>
            </form>
            <p className="w-24 text-right font-semibold">{m(i.lineTotal)}</p>
          </div>
        ))}
        <p className="text-xs text-stone-500">Set the quantity to 0 to remove an item.</p>
      </div>
      <aside className="card h-fit space-y-2">
        <h2 className="font-semibold">Summary</h2>
        <Row label="Goods (store prices)" value={m(q.goodsTotal)} />
        <Row label="Shipping, handling and duties" value={m(q.shippingTotal)} />
        {q.discountPercent > 0 && <Row label={`Volume discount (${q.discountPercent}%)`} value={`− ${m(q.discountAmount)}`} />}
        <div className="border-t border-stone-200 pt-2"><Row label="Total" value={m(q.total)} bold /></div>
        <Link href="/checkout" className={`btn w-full ${q.hasRestricted ? "pointer-events-none opacity-50" : ""}`}>Checkout</Link>
      </aside>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between text-sm ${bold ? "text-base font-bold" : ""}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  );
}
