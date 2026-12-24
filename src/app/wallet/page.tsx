import { DiscountProgress } from "@/components/DiscountProgress";
import { DESTINATION_COUNTRIES, formatMoney } from "@/lib/config";
import { requireCustomer } from "@/lib/auth";
import { getOrdersThisMonth, getSettings, getWalletTransactions } from "@/lib/data";
import { monthlySpendUsd } from "@/lib/pricing";
import { paymentsEnabled } from "@/lib/stripe";
import { topUpWallet } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function WalletPage({ searchParams }: { searchParams: Promise<{ topped?: string; error?: string; cancelled?: string }> }) {
  const { topped, error, cancelled } = await searchParams;
  const customer = await requireCustomer("/wallet");
  const [settings, monthOrders, txs] = await Promise.all([getSettings(), getOrdersThisMonth(customer.id), getWalletTransactions(customer.id)]);
  const cur = DESTINATION_COUNTRIES[customer.country].currency;
  const m = (n: number) => formatMoney(n, cur);
    const low = customer.walletBalance < 50 * (cur === "GBP" ? 0.8 : cur === "CAD" ? 1.4 : 1);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold tracking-tight">Wallet</h1>
        <div className="card">
          <p className="text-sm text-stone-500">Balance</p>
          <p className="bg-gradient-to-r from-brand-700 via-brand-600 to-gold-dark bg-clip-text text-4xl font-extrabold tracking-tight text-transparent">{m(customer.walletBalance)}</p>
          {low && <p className="mt-2 text-sm text-amber-700">Your balance is running low. Top up to keep shipping from your wallet.</p>}
          {topped && <p className="mt-2 text-sm text-brand-700">Top-up added.</p>}
          {cancelled && <p className="mt-2 text-sm text-amber-700">Top-up cancelled. No money was taken.</p>}
          {error && <p className="mt-2 text-sm text-red-700">{error === "stripe" ? "We couldn\u2019t reach the card payment service. Please try again." : "Enter an amount between 1 and 10,000."}</p>}
          <form action={topUpWallet} className="mt-4 flex gap-2">
            <input name="amount" type="number" min={1} max={10000} step="0.01" placeholder="Amount" required className="input" />
            <button className="btn whitespace-nowrap">Top up</button>
          </form>
          <p className="mt-2 text-xs text-stone-500">
            {paymentsEnabled() ? "You\u2019ll pay by card on Stripe\u2019s secure page." : "Demo: the balance is pretend money and no card is charged."}
          </p>
        </div>
        <DiscountProgress spendUsd={monthlySpendUsd(monthOrders, customer.id)} tiers={settings.discountTiers} currency={cur} />
      </div>
      <div className="card h-fit">
        <h2 className="font-semibold">History</h2>
        {txs.length === 0 && <p className="mt-2 text-sm text-stone-500">No transactions yet.</p>}
        <ul className="mt-2 divide-y divide-stone-100 text-sm">
          {txs.map((t) => (
            <li key={t.id} className="flex justify-between py-2">
              <span>{t.type === "top-up" ? "Top-up" : `Order ${t.orderId}`}<span className="block text-xs text-stone-500">{new Date(t.at).toLocaleString()}</span></span>
              <span className={t.amount > 0 ? "text-brand-700" : ""}>{m(t.amount)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
