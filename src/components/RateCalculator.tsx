"use client";

import { useState } from "react";
import { DESTINATION_COUNTRIES, ORIGIN_COUNTRIES, USD_RATES, formatMoney } from "@/lib/config";
import { shippingQuoteUsd } from "@/lib/pricing";
import type { DestinationCountry, OriginCountry, Settings } from "@/lib/types";

export function RateCalculator({ settings, defaultDest }: { settings: Settings; defaultDest: DestinationCountry }) {
  const [origin, setOrigin] = useState<OriginCountry>("NG");
  const [dest, setDest] = useState<DestinationCountry>(defaultDest);
  const [kg, setKg] = useState("5");
  const weight = Number(kg);
  const cur = DESTINATION_COUNTRIES[dest].currency;
  const quote = shippingQuoteUsd(settings, origin, dest, weight) * USD_RATES[cur];
  return (
    <section className="card">
      <h2 className="font-semibold">Get a quote</h2>
      <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
        <label>
          <span className="label">From</span>
          <select value={origin} onChange={(e) => setOrigin(e.target.value as OriginCountry)} className="input">
            {(Object.keys(ORIGIN_COUNTRIES) as OriginCountry[]).map((c) => (
              <option key={c} value={c}>{ORIGIN_COUNTRIES[c].flag} {ORIGIN_COUNTRIES[c].name}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">To</span>
          <select value={dest} onChange={(e) => setDest(e.target.value as DestinationCountry)} className="input">
            {(Object.keys(DESTINATION_COUNTRIES) as DestinationCountry[]).map((c) => (
              <option key={c} value={c}>{DESTINATION_COUNTRIES[c].flag} {DESTINATION_COUNTRIES[c].name}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Weight (kg)</span>
          <input type="number" min={0.1} step={0.1} value={kg} onChange={(e) => setKg(e.target.value)} className="input" />
        </label>
      </div>
      <p className="mt-4 text-lg">
        {weight > 0 ? <>All-inclusive shipping: <strong>{formatMoney(quote, cur)}</strong></> : <span className="text-stone-500">Enter a weight above zero.</span>}
      </p>
    </section>
  );
}
