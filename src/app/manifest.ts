import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/config";

/** Lets customers install the site on their phone's home screen and open it like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND}: shop African stores, delivered`,
    short_name: BRAND,
    description: "Buy from stores in Nigeria, Ghana, South Africa and Kenya and ship to Canada, the UK and the US.",
    start_url: "/stores",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f4ee",
    theme_color: "#006b3f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Stores", url: "/stores" },
      { name: "My orders", url: "/orders" },
      { name: "Wallet", url: "/wallet" },
    ],
  };
}
