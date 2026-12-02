import type { Database } from "./types";

export function seedDatabase(): Database {
  return {
    stores: [
      { id: "st-lagos-pantry", name: "Lagos Pantry", country: "NG", city: "Lagos", currency: "NGN",
        description: "Nigerian staples, soup ingredients and spices." },
      { id: "st-abuja-spice", name: "Abuja Spice House", country: "NG", city: "Abuja", currency: "NGN",
        description: "Suya spice, pepper blends and dried herbs." },
      { id: "st-accra-market", name: "Accra Market Hub", country: "GH", city: "Accra", currency: "GHS",
        description: "Ghanaian foods, shito and gari." },
      { id: "st-cape-provisions", name: "Cape Provisions", country: "ZA", city: "Cape Town", currency: "ZAR",
        description: "Rooibos, biltong spices and South African pantry goods." },
      { id: "st-nairobi-greens", name: "Nairobi Greens & Grains", country: "KE", city: "Nairobi", currency: "KES",
        description: "Kenyan tea, coffee, flours and spices." },
    ],
    products: [
      { id: "p-egusi", storeId: "st-lagos-pantry", name: "Ground egusi (1 kg)", category: "Soup ingredients", price: 9500, weightKg: 1.05, restrictedIn: [], inStock: true },
      { id: "p-ogbono", storeId: "st-lagos-pantry", name: "Ogbono seeds (500 g)", category: "Soup ingredients", price: 7200, weightKg: 0.55, restrictedIn: [], inStock: true },
      { id: "p-garri", storeId: "st-lagos-pantry", name: "Ijebu garri (2 kg)", category: "Grains & flours", price: 6000, weightKg: 2.1, restrictedIn: [], inStock: true },
      { id: "p-crayfish", storeId: "st-lagos-pantry", name: "Dried crayfish (500 g)", category: "Seafood (dried)", price: 11000, weightKg: 0.55, restrictedIn: ["US"], inStock: true },
      { id: "p-suya", storeId: "st-abuja-spice", name: "Yaji suya spice (250 g)", category: "Spices", price: 4500, weightKg: 0.28, restrictedIn: [], inStock: true },
      { id: "p-pepper", storeId: "st-abuja-spice", name: "Dried scotch bonnet (200 g)", category: "Spices", price: 3800, weightKg: 0.22, restrictedIn: [], inStock: true },
      { id: "p-uziza", storeId: "st-abuja-spice", name: "Uziza seeds (100 g)", category: "Spices", price: 2500, weightKg: 0.12, restrictedIn: [], inStock: false },
      { id: "p-shito", storeId: "st-accra-market", name: "Black shito (500 ml)", category: "Sauces", price: 85, weightKg: 0.7, restrictedIn: [], inStock: true },
      { id: "p-kenkey", storeId: "st-accra-market", name: "Fante kenkey flour (1 kg)", category: "Grains & flours", price: 45, weightKg: 1.05, restrictedIn: [], inStock: true },
      { id: "p-rooibos", storeId: "st-cape-provisions", name: "Organic rooibos tea (80 bags)", category: "Tea & coffee", price: 95, weightKg: 0.25, restrictedIn: [], inStock: true },
      { id: "p-biltong-spice", storeId: "st-cape-provisions", name: "Biltong spice mix (1 kg)", category: "Spices", price: 160, weightKg: 1.05, restrictedIn: [], inStock: true },
      { id: "p-kenya-tea", storeId: "st-nairobi-greens", name: "Kenya black tea (500 g)", category: "Tea & coffee", price: 650, weightKg: 0.55, restrictedIn: [], inStock: true },
      { id: "p-kenya-coffee", storeId: "st-nairobi-greens", name: "AA coffee beans (500 g)", category: "Tea & coffee", price: 1400, weightKg: 0.55, restrictedIn: [], inStock: true },
      { id: "p-ugali", storeId: "st-nairobi-greens", name: "Maize flour for ugali (2 kg)", category: "Grains & flours", price: 420, weightKg: 2.05, restrictedIn: [], inStock: true },
    ],
    customers: [],
    carts: {},
    orders: [],
    walletTransactions: [],
    settings: {
      // Placeholder tiers: the CEO will confirm the real model. Editable at /admin.
      discountTiers: [
        { minMonthlySpendUsd: 500, percent: 5 },
        { minMonthlySpendUsd: 1500, percent: 10 },
        { minMonthlySpendUsd: 3000, percent: 15 },
      ],
      shippingRatePerKgUsd: {
        NG: { CA: 11, GB: 9, US: 10 },
        GH: { CA: 11.5, GB: 9.5, US: 10.5 },
        ZA: { CA: 13, GB: 11, US: 12 },
        KE: { CA: 12.5, GB: 10.5, US: 11.5 },
      },
      minShippingPerItemUsd: 3,
    },
  };
}
