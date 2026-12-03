import Link from "next/link";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/auth";
import { DESTINATION_COUNTRIES } from "@/lib/config";
import type { DestinationCountry } from "@/lib/types";
import { signIn, signUp } from "@/app/actions";

const ERRORS: Record<string, string> = {
  credentials: "That email and password don't match an account.",
  fields: "Please fill in your name, a valid email and your country.",
  password: "Your password needs at least 8 characters.",
  exists: "An account with that email already exists. Log in instead.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; mode?: string }>;
}) {
  const { error, next = "/stores", mode } = await searchParams;
  if (await currentCustomer()) redirect(next.startsWith("/") ? next : "/stores");
  const signup = mode === "signup";
  const nextQs = `next=${encodeURIComponent(next)}`;

  return (
    <div className="card animate-rise mx-auto max-w-md overflow-hidden">
      <div className="flag-stripe -mx-5 -mt-5 mb-5 h-1.5" aria-hidden />
      <div className="mb-5 flex gap-1 rounded-xl bg-stone-900/5 p-1 text-sm font-medium">
        <Link href={`/signin?${nextQs}`} className={`flex-1 rounded-lg py-2 text-center transition ${!signup ? "bg-white shadow-md" : "text-stone-500 hover:text-stone-800"}`}>
          Log in
        </Link>
        <Link href={`/signin?mode=signup&${nextQs}`} className={`flex-1 rounded-lg py-2 text-center transition ${signup ? "bg-white shadow-md" : "text-stone-500 hover:text-stone-800"}`}>
          Create account
        </Link>
      </div>
      {error && <p className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{ERRORS[error] ?? "Something went wrong."}</p>}

      {signup ? (
        <form action={signUp} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="name">Full name</label>
            <input id="name" name="name" required className="input" autoComplete="name" />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required className="input" autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" minLength={8} required className="input" autoComplete="new-password" />
            <p className="mt-1 text-xs text-stone-500">At least 8 characters.</p>
          </div>
          <div>
            <label className="label" htmlFor="country">Country you ship to</label>
            <select id="country" name="country" required className="input">
              {(Object.keys(DESTINATION_COUNTRIES) as DestinationCountry[]).map((c) => (
                <option key={c} value={c}>{DESTINATION_COUNTRIES[c].flag} {DESTINATION_COUNTRIES[c].name}</option>
              ))}
            </select>
          </div>
          <button className="btn w-full">Create account</button>
        </form>
      ) : (
        <form action={signIn} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required className="input" autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required className="input" autoComplete="current-password" />
          </div>
          <button className="btn w-full">Log in</button>
        </form>
      )}
    </div>
  );
}
