import Link from "next/link";
import { CountryChip, FlagStripe } from "@/components/Flag";
import { RouteMap } from "@/components/RouteMap";
import { BRAND, ORIGIN_COUNTRIES } from "@/lib/config";
import { currentCustomer } from "@/lib/auth";
import { getProducts, getSettings, getStores } from "@/lib/data";
import type { DestinationCountry, OriginCountry } from "@/lib/types";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: "🏪", title: "Find a store", text: "Browse stores across Africa. Each store lists its own goods and sets its own prices.", color: "#008751" },
  { icon: "🧾", title: "One delivered price", text: "What you see already includes shipping, handling and duties. No surprises at the door.", color: "#b8860b" },
  { icon: "👛", title: "Pay your way", text: "Pay per order by card, or keep money in your wallet and draw it down.", color: "#ce1126" },
  { icon: "🛰️", title: "Track to your door", text: `${BRAND} collects, ships and delivers. Follow every step.`, color: "#002395" },
];

export default async function Home() {
  const [settings, customer, stores, products] = await Promise.all([getSettings(), currentCustomer(), getStores(), getProducts()]);
  const topTier = settings.discountTiers.at(-1);

  return (
    <div className="space-y-14">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-ink shadow-2xl shadow-brand-900/30 ring-1 ring-white/10 px-6 py-10 text-white sm:px-10 sm:py-14">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 animate-drift rounded-full bg-brand-600/60 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-16 top-10 h-64 w-64 rounded-full bg-gold/35 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-sa-blue/50 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 right-0 h-56 w-56 rounded-full bg-flag-red/40 blur-3xl" />

        <div className="relative grid items-center gap-10 lg:grid-cols-2">
          <div className="animate-rise">
            <p className="chip border border-white/20 bg-white/10 text-brand-100">🌍 Africa → Canada · UK · USA</p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Shop home, <span className="text-flag-gradient">wherever you live.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/80">
              Spices, food and everyday goods from stores in Nigeria, Ghana, South Africa and Kenya, delivered to your door. One app, one price.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/stores" className="btn btn-gold px-6 py-3 text-base">Browse stores →</Link>
              {!customer && (
                <Link href="/signin?mode=signup" className="inline-flex items-center rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20">
                  Create account
                </Link>
              )}
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-3 text-center">
              {[
                [stores.length, "stores"],
                [products.length, "products"],
                ["4 → 3", "countries"],
              ].map(([n, l]) => (
                <div key={String(l)} className="rounded-2xl border border-white/15 bg-white/5 px-2 py-3 transition hover:bg-white/10">
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-2xl font-bold">{n}</dd>
                  <dd className="text-xs text-white/70">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="animate-rise rounded-3xl border border-white/10 bg-white/5 p-4 [animation-delay:150ms]">
            <RouteMap />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section>
        <h2 className="text-2xl font-bold tracking-tight">How it works</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card card-hover animate-rise group" style={{ animationDelay: `${i * 80}ms` }}>
              <span
                className="grid h-12 w-12 place-items-center rounded-2xl text-2xl shadow-inner transition duration-300 group-hover:-rotate-6 group-hover:scale-110"
                style={{ background: `${s.color}1f`, boxShadow: `inset 0 0 0 1px ${s.color}40` }}
              >
                {s.icon}
              </span>
              <h3 className="mt-4 font-semibold">{i + 1}. {s.title}</h3>
              <p className="mt-2 text-sm text-stone-600">{s.text}</p>
              <div className="mt-4 h-1 w-10 rounded-full transition-all duration-300 group-hover:w-full" style={{ background: s.color }} />
            </div>
          ))}
        </div>
      </section>

      {/* Countries */}
      <section className="card">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold">Stores from</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(Object.keys(ORIGIN_COUNTRIES) as OriginCountry[]).map((c) => (
                <Link key={c} href={`/stores?country=${c}`}><CountryChip country={c} /></Link>
              ))}
            </div>
          </div>
          <div className="hidden text-3xl text-stone-300 md:block" aria-hidden>→</div>
          <div>
            <h2 className="text-xl font-bold">Delivered to</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["CA", "GB", "US"] as DestinationCountry[]).map((c) => <CountryChip key={c} country={c} />)}
            </div>
          </div>
        </div>
      </section>

      {/* Featured stores */}
      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Popular stores</h2>
          <Link href="/stores" className="text-sm font-semibold text-brand-700 hover:underline">See all →</Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stores.slice(0, 3).map((s, i) => (
            <Link key={s.id} href={`/stores/${s.id}`} className="card card-hover animate-rise overflow-hidden p-0" style={{ animationDelay: `${i * 80}ms` }}>
              <FlagStripe country={s.country} className="h-2 rounded-none" />
              <div className="p-5">
                <p className="text-sm text-stone-500">{ORIGIN_COUNTRIES[s.country].flag} {s.city}, {ORIGIN_COUNTRIES[s.country].name}</p>
                <h3 className="mt-1 text-lg font-semibold">{s.name}</h3>
                <p className="mt-2 text-sm text-stone-600">{s.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Discounts */}
      <section className="relative overflow-hidden rounded-3xl p-[1.5px]">
        <div aria-hidden className="flag-stripe absolute inset-0 opacity-80" />
        <div className="relative flex flex-col gap-4 rounded-[calc(1.5rem-1.5px)] bg-white/90 p-6 backdrop-blur-xl md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold text-brand-900">Ship more, pay less, automatically</h2>
            <p className="mt-1 text-sm text-stone-700">
              Your discount switches on by itself once your monthly volume passes a threshold{topTier ? `, up to ${topTier.percent}% off` : ""}. No need to ask anyone.
            </p>
          </div>
          <Link href="/wallet" className="btn shrink-0">See your discount</Link>
        </div>
      </section>
    </div>
  );
}
