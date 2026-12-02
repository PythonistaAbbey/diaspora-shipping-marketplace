import "server-only";
import { cookies } from "next/headers";
import { readDb } from "./db";
import type { Customer } from "./types";

const COOKIE = "dsm_customer";

/**
 * Prototype sign-in: the customer id lives in a cookie.
 * Replace with real authentication (e.g. Auth.js or Clerk) before launch.
 */
export async function currentCustomer(): Promise<Customer | null> {
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id) return null;
  return readDb().customers.find((c) => c.id === id) ?? null;
}

export async function setCustomerCookie(id: string) {
  (await cookies()).set(COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function clearCustomerCookie() {
  (await cookies()).delete(COOKIE);
}
