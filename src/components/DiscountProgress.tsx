import { USD_RATES, formatMoney } from "@/lib/config";
import { nextTier, tierFor } from "@/lib/pricing";
import type { Currency, DiscountTier } from "@/lib/types";

/** Shows the customer's current monthly discount tier and how far they are from the next one. */
export function DiscountProgress({ spendUsd, tiers, currency }: { spendUsd: number; tiers: DiscountTier[]; currency: Currency }) {
  const current = tierFor(spendUsd, tiers);
  const next = nextTier(spendUsd, tiers);
  const toLocal = (usd: number) => formatMoney(usd * USD_RATES[currency], currency);
  const pct = next ? Math.min(100, (spendUsd / next.minMonthlySpendUsd) * 100) : 100;
  return (
    <div className="card border-brand-100 bg-brand-50">
      <p className="text-sm text-stone-600">This month you&apos;ve spent <strong>{toLocal(spendUsd)}</strong>.</p>
      <p className="mt-1 font-semibold text-brand-900">
        {current ? `You're getting ${current.percent}% off every order this month.` : "No volume discount yet this month."}
      </p>
      {next && (
        <>
          <div className="mt-3 h-2 rounded-full bg-white">
            <div className="h-2 rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-stone-600">
            Spend {toLocal(next.minMonthlySpendUsd - spendUsd)} more this month to unlock {next.percent}% off automatically.
          </p>
        </>
      )}
    </div>
  );
}
