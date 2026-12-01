import type { MetadataRoute } from "next";

// Lets people add Home Hero to their phone's home screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HomeHero — Home Services",
    short_name: "HomeHero",
    description: "Find, book and pay trusted home service professionals.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#0d9488",
    categories: ["lifestyle", "business"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Find a pro", url: "/search", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "My bookings", url: "/dashboard/customer", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
