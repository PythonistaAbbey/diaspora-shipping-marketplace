import Link from "next/link";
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
      <h1 className="text-2xl font-bold">Stores</h1>
      <form className="flex flex-wrap gap-3">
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
            <Link key={s.id} href={`/stores/${s.id}`} className="card transition hover:border-brand-600">
              <p className="text-sm text-stone-500">{ORIGIN_COUNTRIES[s.country].flag} {s.city}, {ORIGIN_COUNTRIES[s.country].name}</p>
              <h2 className="mt-1 text-lg font-semibold">{s.name}</h2>
              <p className="mt-2 text-sm text-stone-600">{s.description}</p>
              <p className="mt-3 text-xs font-medium text-brand-700">{count} products</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
