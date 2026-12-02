import { DESTINATION_COUNTRIES } from "@/lib/config";
import type { DestinationCountry } from "@/lib/types";
import { signIn } from "@/app/actions";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  return (
    <div className="mx-auto max-w-md card">
      <h1 className="text-xl font-bold">Sign in or create an account</h1>
      <p className="mt-1 text-sm text-stone-600">Tell us where you live so we can show prices delivered to you.</p>
      {error && <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">Please enter your email and country.</p>}
      <form action={signIn} className="mt-5 space-y-4">
        <input type="hidden" name="next" value={next ?? "/stores"} />
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" name="name" className="input" autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="country">Country you ship to</label>
          <select id="country" name="country" required className="input">
            {(Object.keys(DESTINATION_COUNTRIES) as DestinationCountry[]).map((c) => (
              <option key={c} value={c}>{DESTINATION_COUNTRIES[c].flag} {DESTINATION_COUNTRIES[c].name}</option>
            ))}
          </select>
        </div>
        <button className="btn w-full">Continue</button>
        <p className="text-xs text-stone-500">Prototype sign-in: no password yet. Real authentication comes before launch.</p>
      </form>
    </div>
  );
}
