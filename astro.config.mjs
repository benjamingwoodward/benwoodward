import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import { olderBrowsers } from "./scripts/older-browsers.mjs";

// The oldest browsers that get the island. The build writes scripts and styles so that they understand them.
const OLDEST = ["safari15.4", "chrome99", "firefox115"];

/**
 * Writes the addresses of the island's scripts into src/scripts/start-world.ts: main.js and everything that it imports.
 * Only the build knows them, because it gives every file a name that changes with its content.
 */
const worldScripts = {
  name: "world-scripts",
  config: (_, { command }) => command === "serve" ? { define: { WORLD_SCRIPTS: "[]" } } : undefined,
  generateBundle(_, bundle) {
    const chunks = Object.values(bundle).filter(({ type }) => type === "chunk"), main = chunks.find(({ moduleIds }) => moduleIds.some(id => id.endsWith("/src/world/main.js")));
    if (!main) return;                                 // the build for the server
    const start = chunks.find(({ code }) => code.includes("WORLD_SCRIPTS")), files = [main.fileName, ...main.imports].filter(file => file !== start.fileName);
    start.code = start.code.replace("WORLD_SCRIPTS", JSON.stringify(files.map(file => `/${file}`)));
  },
};

export default defineConfig({
  site: "https://www.benwoodward.bio",
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: {
    // A second build can run beside the first one with its own cache.
    cacheDir: process.env.VITE_CACHE_DIR || "node_modules/.vite",
    // The styles go back to Safari 14. Browsers older than OLDEST read the story below a still picture, and many of them do not know "inset":
    // with Safari 14 in the list it is written as top, right, bottom and left.
    build: { target: OLDEST, cssTarget: ["safari14", ...OLDEST.slice(1)] },
    css: { postcss: { plugins: [olderBrowsers()] } },
    // A background script may load another one: see unzip in src/world/worker.js.
    worker: { format: "es" },
    plugins: [worldScripts],
  },
  // The site stays static; only routes with `prerender = false`
  // (/api/hit and /visitors) become serverless functions.
  adapter: vercel(),
});
