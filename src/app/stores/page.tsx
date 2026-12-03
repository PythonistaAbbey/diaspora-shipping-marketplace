import Link from "next/link";
import { FlagStripe } from "@/components/Flag";
import { ORIGIN_COUNTRIES } from "@/lib/config";
import { getProducts, getStores } from "@/lib/data";
import type { OriginCountry } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function StoresPage({ searchParams }: { searchParams: Promise<{ country?: string; q?: string }> }) {
  const { country, q } = await searchParams;
  const [allStores, products] = await Promise.all([getStores(), getProducts()]);
  const query = q?.trim().toLowerCase() ?? "";
  const stores = allStores.filter((s) => {
    if (country && s.country !== country) return false;
    if (!query) return true;
    const productHit = products.some((p) => p.storeId === s.id && p.name.toLowerCase().includes(query));
    return s.name.toLowerCase().includes(query) || s.description.toLowerCase().includes(query) || productHit;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Stores</h1>
        <p className="mt-1 text-stone-600">Shops across Africa, delivered to your door with shipping included.</p>
      </div>
      <form className="glass flex flex-wrap gap-3 rounded-2xl p-3">
        <input name="q" defaultValue={q} placeholder="Search stores or products, e.g. egusi" className="input max-w-sm" />
        <select name="country" defaultValue={country ?? ""} className="input max-w-[200px]">
          <option value="">All countries</option>
          {(Object.keys(ORIGIN_COUNTRIES) as OriginCountry[]).map((c) => (
            <option key={c} value={c}>{ORIGIN_COUNTRIES[c].flag} {ORIGIN_COUNTRIES[c].name}</option>
          ))}
        </select>
        <button className="btn">Search</button>
      </form>
      {stores.length === 0 && <p className="text-stone-500">No stores match your search.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stores.map((s) => {
          const count = products.filter((p) => p.storeId === s.id).length;
          return (
            <Link key={s.id} href={`/stores/${s.id}`} className="card card-hover animate-rise group overflow-hidden p-0" style={{ animationDelay: `${Math.min(stores.indexOf(s), 8) * 60}ms` }}>
              <FlagStripe country={s.country} className="h-2 rounded-none transition-all duration-300 group-hover:h-3" />
              <div className="p-5">
              <p className="text-sm text-stone-500">{ORIGIN_COUNTRIES[s.country].flag} {s.city}, {ORIGIN_COUNTRIES[s.country].name}</p>
              <h2 className="mt-1 text-lg font-semibold">{s.name}</h2>
              <p className="mt-2 text-sm text-stone-600">{s.description}</p>
              <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700">{count} products <span className="transition group-hover:translate-x-1">→</span></p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
