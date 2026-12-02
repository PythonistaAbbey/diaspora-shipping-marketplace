import Link from "next/link";
import { BRAND, DESTINATION_COUNTRIES, ORIGIN_COUNTRIES } from "@/lib/config";
import { currentCustomer } from "@/lib/auth";
import { getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const settings = await getSettings();
  const customer = await currentCustomer();
  const topTier = settings.discountTiers.at(-1);
  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-brand-900 px-8 py-14 text-white">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-100">Shop home, wherever you live</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-bold leading-tight">
          Buy from stores in Africa. We ship it to your door.
        </h1>
        <p className="mt-4 max-w-xl text-brand-100">
          Spices, food and everyday goods from {Object.values(ORIGIN_COUNTRIES).map((c) => c.name).join(", ")}, delivered to{" "}
          {Object.values(DESTINATION_COUNTRIES).map((c) => c.name).join(", ")}. One app, one price, no surprises.
        </p>
        <div className="mt-8 flex gap-3">
          <Link href="/stores" className="btn bg-accent text-stone-900 hover:bg-amber-400">Browse stores</Link>
          {!customer && <Link href="/signin?mode=signup" className="btn-secondary">Create account</Link>}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {[
          ["1. Find a store", "Browse verified stores. Each store lists its own goods and prices."],
          ["2. Buy in one checkout", "The price you see already includes shipping, handling and duties."],
          ["3. Pay your way", "Pay per order, or keep money in your wallet and draw it down."],
          ["4. Track to your door", `${BRAND} collects, ships and delivers. Follow every step.`],
        ].map(([t, d]) => (
          <div key={t} className="card">
            <h3 className="font-semibold">{t}</h3>
            <p className="mt-2 text-sm text-stone-600">{d}</p>
          </div>
        ))}
      </section>

      <section className="card flex flex-col gap-2 border-brand-100 bg-brand-50 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-brand-900">Ship more, pay less, automatically</h2>
          <p className="text-sm text-stone-700">
            Your discount switches on by itself once your monthly volume passes a threshold
            {topTier ? `, up to ${topTier.percent}% off` : ""}. No need to ask anyone.
          </p>
        </div>
        <Link href="/wallet" className="btn">See your discount</Link>
      </section>
    </div>
  );
}
