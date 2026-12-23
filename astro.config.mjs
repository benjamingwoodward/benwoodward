import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";

export default defineConfig({
  site: "https://benwoodward.bio",
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: {
    // A second build or preview can run beside the first one with its own cache.
    cacheDir: process.env.VITE_CACHE_DIR || "node_modules/.vite",
    // The styles are written with nested rules. These browsers do not know them yet, so the build writes them out.
    build: { cssTarget: ["safari16.4", "firefox115", "chrome111"] },
  },
  // The site stays static; only routes with `prerender = false`
  // (currently just /api/hit) become serverless functions.
  adapter: vercel(),
});
