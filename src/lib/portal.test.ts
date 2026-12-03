import { beforeAll, describe, expect, it } from "vitest";
import * as data from "./data";

let storeId: string;
let otherStoreId: string;

beforeAll(async () => {
  storeId = await data.createStore({ name: "Kumasi Kitchen", country: "GH", city: "Kumasi", description: "", ownerEmail: "Owner@Kumasi.test", currency: "GHS" });
  otherStoreId = await data.createStore({ name: "Other", country: "KE", city: "Mombasa", description: "", ownerEmail: null, currency: "KES" });
});

describe("store ownership", () => {
  it("finds the store by its owner's email, ignoring case", async () => {
    expect((await data.getStoreByOwnerEmail("owner@kumasi.test"))?.id).toBe(storeId);
    expect(await data.getStoreByOwnerEmail("someone@else.test")).toBeNull();
  });

  it("lets a store add and edit its own products", async () => {
    const id = await data.createProduct(storeId, { name: "Palm nut soup base", category: "Soup", price: 60, weightKg: 0.9, inStock: true });
    expect(await data.updateStoreProduct(storeId, id, { name: "Palm nut soup base", category: "Soup", price: 65, weightKg: 0.9, inStock: false })).toBe(true);
    const p = (await data.getProducts(storeId)).find((x) => x.id === id)!;
    expect(p.price).toBe(65);
    expect(p.inStock).toBe(false);
    expect(p.restrictedIn).toEqual([]);
  });

  it("refuses to edit another store's product", async () => {
    const id = await data.createProduct(otherStoreId, { name: "Tea", category: "Tea", price: 500, weightKg: 0.5, inStock: true });
    expect(await data.updateStoreProduct(storeId, id, { name: "Hacked", category: "Tea", price: 1, weightKg: 0.5, inStock: true })).toBe(false);
    expect((await data.getProducts(otherStoreId)).find((x) => x.id === id)?.price).toBe(500);
  });

  it("hides inactive stores from customers but not from staff", async () => {
    await data.updateStoreAdmin(otherStoreId, { active: false });
    expect((await data.getStores()).some((s) => s.id === otherStoreId)).toBe(false);
    expect((await data.getStores({ includeInactive: true })).some((s) => s.id === otherStoreId)).toBe(true);
  });
});

describe("store order items", () => {
  it("shows a store only paid lines for its own products", async () => {
    const [mine] = await data.getProducts(storeId);
    await data.updateStoreProduct(storeId, mine.id, { ...mine, inStock: true });
    const cust = await data.createCustomer({ name: "C", email: "c@portal.test", passwordHash: "x", country: "US", role: "customer" });
    await data.addCartItem(cust, mine.id);
    await data.addCartItem(cust, "p-rooibos"); // another store's product
    const r = await data.placeOrder({ id: cust, country: "US" }, "cash", "addr");
    if ("error" in r) throw new Error(r.error);

    await data.addCartItem(cust, mine.id);
    await data.placeOrder({ id: cust, country: "US" }, "cash", "addr", { awaitingCardPayment: true }); // unpaid

    const store = (await data.getStoreByOwnerEmail("owner@kumasi.test"))!;
    const items = await data.getStoreOrderItems(store);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ orderId: r.orderId, productId: mine.id, qty: 1, stageIndex: 0 });
  });
});
