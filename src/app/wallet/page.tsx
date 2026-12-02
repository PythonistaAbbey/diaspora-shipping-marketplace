import { redirect } from "next/navigation";
import { DiscountProgress } from "@/components/DiscountProgress";
import { DESTINATION_COUNTRIES, formatMoney } from "@/lib/config";
import { readDb } from "@/lib/db";
import { monthlySpendUsd } from "@/lib/pricing";
import { currentCustomer } from "@/lib/session";
import { topUpWallet } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function WalletPage({ searchParams }: { searchParams: Promise<{ topped?: string; error?: string }> }) {
  const { topped, error } = await searchParams;
  const customer = await currentCustomer();
  if (!customer) redirect("/signin?next=/wallet");
  const db = readDb();
  const cur = DESTINATION_COUNTRIES[customer.country].currency;
  const m = (n: number) => formatMoney(n, cur);
  const txs = db.walletTransactions.filter((t) => t.customerId === customer.id).reverse();
  const low = customer.walletBalance < 50 * (cur === "GBP" ? 0.8 : cur === "CAD" ? 1.4 : 1);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Wallet</h1>
        <div className="card">
          <p className="text-sm text-stone-500">Balance</p>
          <p className="text-3xl font-bold">{m(customer.walletBalance)}</p>
          {low && <p className="mt-2 text-sm text-amber-700">Your balance is running low. Top up to keep shipping from your wallet.</p>}
          {topped && <p className="mt-2 text-sm text-brand-700">Top-up added.</p>}
          {error && <p className="mt-2 text-sm text-red-700">Enter an amount between 1 and 10,000.</p>}
          <form action={topUpWallet} className="mt-4 flex gap-2">
            <input name="amount" type="number" min={1} max={10000} step="0.01" placeholder="Amount" required className="input" />
            <button className="btn whitespace-nowrap">Top up</button>
          </form>
          <p className="mt-2 text-xs text-stone-500">Prototype: no card is charged.</p>
        </div>
        <DiscountProgress spendUsd={monthlySpendUsd(db.orders, customer.id)} tiers={db.settings.discountTiers} currency={cur} />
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
