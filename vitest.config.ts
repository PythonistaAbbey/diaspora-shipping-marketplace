import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      // "server-only" throws outside Next's server bundle; tests run server code directly.
      "server-only": path.resolve(__dirname, "test/empty.ts"),
    },
  },
  test: {
    env: { PGLITE_DIR: ":memory:", STRIPE_SECRET_KEY: "sk_test_dummy", STRIPE_WEBHOOK_SECRET: "whsec_test_dummy" },
    testTimeout: 30_000,
    exclude: ["**/node_modules/**", "mobile/**"],
  },
});
