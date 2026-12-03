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
    <div className="card">
      <p className="text-sm text-stone-600">This month you&apos;ve spent <strong>{toLocal(spendUsd)}</strong>.</p>
      <p className="mt-1 font-semibold text-brand-900">
        {current ? `You're getting ${current.percent}% off every order this month.` : "No volume discount yet this month."}
      </p>
      {next && (
        <>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/80 shadow-inner" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next discount">
            <div className="h-3 rounded-full bg-gradient-to-r from-brand-600 via-gold to-flag-red transition-all duration-700" style={{ width: `${Math.max(pct, 3)}%` }} />
          </div>
          <p className="mt-2 text-xs text-stone-600">
            Spend {toLocal(next.minMonthlySpendUsd - spendUsd)} more this month to unlock {next.percent}% off automatically.
          </p>
        </>
      )}
    </div>
  );
}
