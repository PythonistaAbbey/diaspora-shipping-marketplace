import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { DESTINATION_COUNTRIES, ORIGIN_COUNTRIES, formatMoney } from "@/lib/config";
import { getProducts, getStores } from "@/lib/data";
import type { DestinationCountry, OriginCountry } from "@/lib/types";
import { createStoreAction, setRestrictionsAction, updateStoreAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  invalid: "Please fill in the store name, city and country, and use a valid owner email.",
  owner: "That owner email already manages another store.",
};

export default async function AdminStoresPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  await requireStaff();
  const [stores, products] = await Promise.all([getStores({ includeInactive: true }), getProducts()]);
  const dests = Object.keys(DESTINATION_COUNTRIES) as DestinationCountry[];

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin" className="text-sm text-stone-500 hover:underline">← Operations</Link>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Stores</h1>
        <p className="text-sm text-stone-600">
          Add a store and enter its owner&apos;s email. When the owner creates an account (or logs in) with that email, they can manage the store&apos;s products at <code>/portal</code>.
        </p>
      </div>
      {saved && <p className="rounded bg-brand-50 px-3 py-2 text-sm text-brand-900">Saved.</p>}
      {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{ERRORS[error] ?? "Something went wrong."}</p>}

      <section className="card">
        <h2 className="font-semibold">Add a store</h2>
        <form action={createStoreAction} className="mt-3 grid gap-3 sm:grid-cols-2">
          <label><span className="label">Store name</span><input name="name" required className="input" /></label>
          <label><span className="label">Owner email</span><input name="ownerEmail" type="email" className="input" placeholder="owner@store.com" /></label>
          <label>
            <span className="label">Country</span>
            <select name="country" className="input">
              {(Object.keys(ORIGIN_COUNTRIES) as OriginCountry[]).map((c) => (
                <option key={c} value={c}>{ORIGIN_COUNTRIES[c].flag} {ORIGIN_COUNTRIES[c].name} ({ORIGIN_COUNTRIES[c].currency})</option>
              ))}
            </select>
          </label>
          <label><span className="label">City</span><input name="city" required className="input" /></label>
          <label className="sm:col-span-2"><span className="label">Description</span><input name="description" className="input" /></label>
          <div><button className="btn">Add store</button></div>
        </form>
      </section>

      {stores.map((s) => (
        <section key={s.id} className="card space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">{s.name}</h2>
              <p className="text-sm text-stone-500">{ORIGIN_COUNTRIES[s.country].flag} {s.city}, {ORIGIN_COUNTRIES[s.country].name} · prices in {s.currency}</p>
            </div>
            <form action={updateStoreAction} className="flex flex-wrap items-center gap-2 text-sm">
              <input type="hidden" name="storeId" value={s.id} />
              <input name="ownerEmail" type="email" defaultValue={s.ownerEmail ?? ""} placeholder="Owner email" className="input w-56" />
              <label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={s.active !== false} /> Visible</label>
              <button className="btn-secondary">Save</button>
            </form>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-stone-500">
                  <th className="py-1 pr-3 font-medium">Product</th>
                  <th className="py-1 pr-3 font-medium">Store price</th>
                  <th className="py-1 pr-3 font-medium">Can&apos;t ship to</th>
                </tr>
              </thead>
              <tbody>
                {products.filter((p) => p.storeId === s.id).map((p) => (
                  <tr key={p.id} id={p.id} className="border-t border-stone-100">
                    <td className="py-2 pr-3">{p.name}{!p.inStock && <span className="ml-1 text-xs text-stone-400">(out of stock)</span>}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{formatMoney(p.price, s.currency)}</td>
                    <td className="py-2 pr-3">
                      <form action={setRestrictionsAction} className="flex flex-wrap items-center gap-3">
                        <input type="hidden" name="productId" value={p.id} />
                        {dests.map((d) => (
                          <label key={d} className="flex items-center gap-1 whitespace-nowrap">
                            <input type="checkbox" name="restrictedIn" value={d} defaultChecked={p.restrictedIn.includes(d)} /> {DESTINATION_COUNTRIES[d].flag}
                          </label>
                        ))}
                        <button className="text-xs text-brand-700 underline">Update</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
