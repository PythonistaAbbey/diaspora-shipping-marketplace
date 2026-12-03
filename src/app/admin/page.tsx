import Link from "next/link";
import { formatMoney } from "@/lib/config";
import { requireStaff } from "@/lib/auth";
import { getOpenOrders, getSettings } from "@/lib/data";
import { ORDER_STAGES } from "@/lib/types";
import { advanceOrder, saveDiscountTiers } from "@/app/actions";

export const dynamic = "force-dynamic";

/** Operations page, staff only. Staff are the accounts whose email is in STAFF_EMAILS. */
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  await requireStaff();
  const [settings, open] = await Promise.all([getSettings(), getOpenOrders()]);
  const tiers = [...settings.discountTiers, { minMonthlySpendUsd: 0, percent: 0 }];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold tracking-tight">Operations</h1>
        <Link href="/admin/stores" className="btn-secondary">Manage stores</Link>
      </div>
      <section className="card">
        <h2 className="font-semibold">Monthly volume discounts</h2>
        <p className="mt-1 text-sm text-stone-600">
          A customer gets the highest tier their spend this calendar month reaches, applied automatically at checkout.
          These are placeholder tiers until the final model is agreed. Leave a row at 0 to remove it.
        </p>
        {saved && <p className="mt-2 text-sm text-brand-700">Saved.</p>}
        <form action={saveDiscountTiers} className="mt-4 space-y-2">
          {tiers.map((t, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span>From US$</span>
              <input name="min" type="number" min={0} defaultValue={t.minMonthlySpendUsd} className="input w-28" />
              <span>per month →</span>
              <input name="percent" type="number" min={0} max={50} defaultValue={t.percent} className="input w-20" />
              <span>% off</span>
            </div>
          ))}
          <button className="btn mt-2">Save tiers</button>
        </form>
      </section>
      <section className="card">
        <h2 className="font-semibold">Orders in progress</h2>
        {open.length === 0 && <p className="mt-2 text-sm text-stone-500">No open orders.</p>}
        <ul className="mt-2 divide-y divide-stone-100 text-sm">
          {open.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-4 py-2">
              <span>
                <span className="font-medium">{o.id}</span> · {formatMoney(o.total, o.currency)}
                <span className="block text-xs text-stone-500">{ORDER_STAGES[o.stageIndex]}</span>
              </span>
              <form action={advanceOrder}>
                <input type="hidden" name="orderId" value={o.id} />
                <button className="btn-secondary">Mark: {ORDER_STAGES[o.stageIndex + 1]}</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
