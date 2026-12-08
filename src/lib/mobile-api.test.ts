import { beforeAll, describe, expect, it, vi } from "vitest";
import { GET, PATCH, POST } from "@/app/api/mobile/[...path]/route";
import { safeAppReturn } from "./mobile-api";

vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "shop.test", "x-forwarded-proto": "https" }), cookies: async () => new Map() }));

const BASE = "https://shop.test/api/mobile/";
const ctx = (path: string) => ({ params: Promise.resolve({ path: path.split("?")[0].split("/") }) });

let token = "";
async function call(method: "GET" | "POST" | "PATCH", path: string, body?: unknown, auth = true) {
  const req = new Request(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const handler = { GET, POST, PATCH }[method];
  const res = await handler(req, ctx(path));
  return { status: res.status, body: await res.json() };
}

beforeAll(async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", ""); // simulated payments for these tests
  const r = await call("POST", "auth/signup", { name: "Ada", email: "ada@mobile.test", password: "longenough", country: "CA" }, false);
  expect(r.status).toBe(201);
  token = r.body.token;
});

describe("mobile API", () => {
  it("lists stores and prices products for the signed-in customer's country", async () => {
    const stores = await call("GET", "stores?country=GH", undefined, false);
    expect(stores.body.stores.map((s: { id: string }) => s.id)).toEqual(["st-accra-market"]);

    const store = await call("GET", "stores/st-lagos-pantry");
    expect(store.body.currency).toBe("CAD");
    const egusi = store.body.products.find((p: { id: string }) => p.id === "p-egusi");
    expect(egusi.price).toBeCloseTo(egusi.goods + egusi.shipping, 2);
  });

  it("rejects bad credentials and requests without a token", async () => {
    expect((await call("POST", "auth/signin", { email: "ada@mobile.test", password: "wrong" }, false)).status).toBe(401);
    expect((await call("GET", "cart", undefined, false)).status).toBe(401);
    const ok = await call("POST", "auth/signin", { email: "ada@mobile.test", password: "longenough" }, false);
    expect(ok.body.user.currency).toBe("CAD");
  });

  it("runs cart, wallet top-up, checkout and tracking end to end", async () => {
    await call("POST", "cart/items", { productId: "p-rooibos" });
    const cart = await call("PATCH", "cart/items", { productId: "p-rooibos", qty: 3 });
    expect(cart.body.quote.items[0].qty).toBe(3);
    const total = cart.body.quote.total;

    const poor = await call("POST", "checkout", { payment: "wallet", address: "1 Queen St, Toronto" });
    expect(poor.body.error).toBe("funds");

    const top = await call("POST", "wallet/topup", { amount: 500 });
    expect(top.body.balance).toBe(500);

    const placed = await call("POST", "checkout", { payment: "wallet", address: "1 Queen St, Toronto" });
    expect(placed.status).toBe(200);
    expect(placed.body.total).toBe(total);

    const wallet = await call("GET", "wallet");
    expect(wallet.body.balance).toBeCloseTo(500 - total, 2);
    expect((await call("GET", "cart")).body.quote.items).toHaveLength(0);

    const order = await call("GET", `orders/${placed.body.orderId}`);
    expect(order.body.order.history[0].stage).toBe("Purchased from store");
    expect(order.body.order.lines[0].origin).toBe("ZA");
  });

  it("only redirects Stripe returns back into the app", () => {
    expect(safeAppReturn("shiphome://payments")).toBe("shiphome://payments");
    expect(safeAppReturn("exp://192.168.1.4:8081/--/payments")).not.toBeNull();
    expect(safeAppReturn("https://evil.example")).toBeNull();
  });
});
