import { RateCalculator } from "@/components/RateCalculator";
import { DESTINATION_COUNTRIES, ORIGIN_COUNTRIES, formatMoney } from "@/lib/config";
import { currentCustomer } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import type { DestinationCountry, OriginCountry } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RatesPage() {
  const settings = await getSettings();
  const customer = await currentCustomer();
  const dests = Object.keys(DESTINATION_COUNTRIES) as DestinationCountry[];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Shipping rates</h1>
        <p className="mt-1 max-w-2xl text-stone-600">
          One all-inclusive rate. Handling, customs duties, insurance and delivery are built in, so there are no extra
          fees at checkout or on delivery.
        </p>
      </div>
      <RateCalculator settings={settings} defaultDest={customer?.country ?? "US"} />
      <section className="card overflow-x-auto">
        <h2 className="font-semibold">Rate card</h2>
        <p className="text-xs text-stone-500">
          Per kg, minimum {formatMoney(settings.minShippingPerItemUsd, "USD")} per item. Placeholder figures until the real rate card is agreed.
        </p>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-stone-500">
              <th className="py-2 pr-4 font-medium">From</th>
              {dests.map((d) => <th key={d} className="py-2 pr-4 font-medium">To {DESTINATION_COUNTRIES[d].name}</th>)}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(ORIGIN_COUNTRIES) as OriginCountry[]).map((o) => (
              <tr key={o} className="border-t border-stone-100">
                <td className="py-2 pr-4 whitespace-nowrap">{ORIGIN_COUNTRIES[o].flag} {ORIGIN_COUNTRIES[o].name}</td>
                {dests.map((d) => (
                  <td key={d} className="py-2 pr-4 whitespace-nowrap">{formatMoney(settings.shippingRatePerKgUsd[o][d], "USD")}/kg</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card">
        <h2 className="font-semibold">Monthly volume discounts</h2>
        <p className="text-xs text-stone-500">Applied automatically at checkout. Placeholder tiers until the discount model is set.</p>
        <ul className="mt-3 space-y-1 text-sm">
          {settings.discountTiers.map((t) => (
            <li key={t.minMonthlySpendUsd}>Spend {formatMoney(t.minMonthlySpendUsd, "USD")}+ in a calendar month → <strong>{t.percent}% off</strong></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
