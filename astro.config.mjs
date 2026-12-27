import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel";
import { build } from "esbuild";
import { olderBrowsers } from "./scripts/older-browsers.mjs";

// The oldest browsers that get the island. The build writes scripts and styles so that they understand them.
const OLDEST = ["safari15.4", "chrome99", "firefox115"];

/**
 * Writes the addresses of the island's scripts into src/scripts/start-world.ts: main.js and everything that it imports.
 * Only the build knows them, because it gives every file a name that changes with its content. On Vercel, Astro also adds the version of the site to
 * every import, as in main.js?dpl=... A script that was fetched without that would be downloaded once more by the import. So this comes after that step
 * of Astro, and takes the end of the address from the import itself.
 */
const worldScripts = {
  name: "world-scripts",
  config: (_, { command }) => command === "serve" ? { define: { WORLD_SCRIPTS: "[]" } } : undefined,
  generateBundle: {
    order: "post",
    handler(_, bundle) {
      const chunks = Object.values(bundle).filter(({ type }) => type === "chunk"), main = chunks.find(({ moduleIds }) => moduleIds.some(id => id.endsWith("/src/world/main.js")));
      if (!main) return;                               // the build for the server
      const start = chunks.find(({ code }) => code.includes("WORLD_SCRIPTS")), files = [main.fileName, ...main.imports].filter(file => file !== start.fileName);
      const version = start.code.split(`/${main.fileName.split("/").pop()}`)[1].match(/^[^"'`]*/)[0];
      start.code = start.code.replaceAll("WORLD_SCRIPTS", JSON.stringify(files.map(file => `/${file}${version}`)));
    },
  },
};

/**
 * import code from "./some.js?packed": a script and everything that it imports as one short text, for a worker that has to begin before any other file is there.
 * See components/world/Lead.astro.
 */
const packedScripts = {
  name: "packed-scripts",
  enforce: "pre",
  async load(id) {
    if (!id.endsWith("?packed")) return;
    const { outputFiles, metafile } = await build({ entryPoints: [id.slice(0, -"?packed".length)], bundle: true, minify: true, format: "iife", target: "es2022", charset: "utf8", write: false, metafile: true });
    for (const file of Object.keys(metafile.inputs)) this.addWatchFile(file);
    return `export default ${JSON.stringify(outputFiles[0].text.trim())}`;
  },
};

export default defineConfig({
  site: "https://www.benwoodward.bio",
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
    plugins: [worldScripts, packedScripts],
  },
  // The site stays static; only routes with `prerender = false`
  // (/visitors, /api/visitors and /api/hit) become serverless functions.
  adapter: vercel(),
});
