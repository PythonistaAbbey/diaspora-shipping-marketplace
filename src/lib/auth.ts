import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { getStoreByOwnerEmail } from "./data";
import type { Customer, Store } from "./types";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number) => Promise<Buffer>;
const COOKIE = "dsm_session";
const SESSION_DAYS = 30;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return ["scrypt", salt.toString("base64"), key.toString("base64")].join(":");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltB64, keyB64] = stored.split(":");
  if (algo !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length);
  return timingSafeEqual(actual, expected);
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Emails listed in STAFF_EMAILS (comma-separated) get the staff role when they sign up. */
export function isStaffEmail(email: string): boolean {
  return (process.env.STAFF_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

export async function startSession(customerId: string) {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date()));
  await db.insert(schema.sessions).values({ tokenHash: sha256(token), customerId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, sha256(token)));
  }
  jar.delete(COOKIE);
}

export type SessionUser = Customer & { role: "customer" | "staff" };

export async function currentCustomer(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const rows = await db
    .select({ c: schema.customers })
    .from(schema.sessions)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.sessions.customerId))
    .where(and(eq(schema.sessions.tokenHash, sha256(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  const c = rows[0]?.c;
  if (!c) return null;
  return {
    id: c.id,
    name: c.name,
    email: c.email,
    country: c.country,
    walletBalance: c.walletBalance,
    createdAt: c.createdAt.toISOString(),
    role: c.role,
  };
}

export async function requireCustomer(next = "/stores"): Promise<SessionUser> {
  const c = await currentCustomer();
  if (!c) redirect(`/signin?next=${encodeURIComponent(next)}`);
  return c;
}

export async function requireStaff(): Promise<SessionUser> {
  const c = await requireCustomer("/admin");
  if (c.role !== "staff") redirect("/?forbidden=1");
  return c;
}

/** The signed-in user's store, if their email is a store's owner email. */
export async function requireStoreOwner(): Promise<{ user: SessionUser; store: Store }> {
  const user = await requireCustomer("/portal");
  const store = await getStoreByOwnerEmail(user.email);
  if (!store) redirect("/?forbidden=store");
  return { user, store };
}
