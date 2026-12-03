import Link from "next/link";
import { redirect } from "next/navigation";
import { DESTINATION_COUNTRIES, formatMoney } from "@/lib/config";
import { requireCustomer } from "@/lib/auth";
import { getCart, getPricingContext } from "@/lib/data";
import { quoteCart } from "@/lib/pricing";
import { paymentsEnabled } from "@/lib/stripe";
import { checkout } from "@/app/actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  address: "Please enter a delivery address.",
  payment: "Please choose how to pay.",
  empty: "Your cart is empty.",
  restricted: "Your cart has an item that can't be shipped to your country.",
  funds: "Your wallet balance is too low for this order. Top up, or pay per order.",
  stripe: "We couldn't reach the card payment service. Please try again in a moment.",
};

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ error?: string; cancelled?: string }> }) {
  const { error, cancelled } = await searchParams;
  const customer = await requireCustomer("/checkout");
  const [ctx, cart] = await Promise.all([getPricingContext(customer.id), getCart(customer.id)]);
  const q = quoteCart(ctx, customer.id, cart, customer.country);
  if (q.items.length === 0 && !error) redirect("/cart");
  const m = (n: number) => formatMoney(n, q.currency);
  const walletOk = customer.walletBalance >= q.total;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-3xl font-extrabold tracking-tight">Checkout</h1>
      {cancelled && <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">Payment cancelled. Your cart is still here.</p>}
      {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{ERRORS[error] ?? "Something went wrong."}</p>}
      <div className="card space-y-1 text-sm">
        <p>{q.items.reduce((s, i) => s + i.qty, 0)} items from {new Set(q.items.map((i) => i.store.id)).size} store(s)</p>
        {q.discountPercent > 0 && <p className="text-brand-700">Volume discount applied: {q.discountPercent}% (− {m(q.discountAmount)})</p>}
        <p className="text-lg font-bold">Total delivered: {m(q.total)}</p>
        <p className="text-xs text-stone-500">Includes shipping, handling and duties to {DESTINATION_COUNTRIES[customer.country].name}. No extra charges on delivery.</p>
      </div>
      <form action={checkout} className="card space-y-4">
        <div>
          <label className="label" htmlFor="address">Delivery address in {DESTINATION_COUNTRIES[customer.country].name}</label>
          <textarea id="address" name="address" rows={3} required className="input" />
        </div>
        <fieldset className="space-y-2">
          <legend className="label">Payment</legend>
          <label className="flex items-start gap-2 rounded-lg border border-stone-200 p-3">
            <input type="radio" name="payment" value="wallet" defaultChecked={walletOk} disabled={!walletOk} />
            <span>
              <span className="font-medium">Wallet</span>
              <span className="block text-xs text-stone-500">
                Balance {m(customer.walletBalance)}.{" "}
                {!walletOk && <Link href="/wallet" className="underline">Top up your wallet</Link>}
              </span>
            </span>
          </label>
          <label className="flex items-start gap-2 rounded-lg border border-stone-200 p-3">
            <input type="radio" name="payment" value="cash" defaultChecked={!walletOk} />
            <span>
              <span className="font-medium">Pay per order</span>
              <span className="block text-xs text-stone-500">
                {paymentsEnabled() ? "Pay by card securely with Stripe." : "Card payment for this order only (simulated: Stripe is not configured)."}
              </span>
            </span>
          </label>
        </fieldset>
        <button className="btn w-full" disabled={q.hasRestricted}>Place order · {m(q.total)}</button>
      </form>
    </div>
  );
}
