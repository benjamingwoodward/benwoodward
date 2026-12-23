// Starts the 3D island behind the drawing, and only where it can run.
// The state of the section tells the interface and the style sheet what is going on:
// poster (nothing yet), ask (only after a click), loading, live, off (this visitor keeps the poster).
import { insideApp } from "../world/apps.js";

type World = { start(section: HTMLElement, options: { light: boolean }): Promise<unknown> };
type Connection = { saveData?: boolean; effectiveType?: string };
/** The addresses of main.js and of the scripts that it imports. The build writes them in here, see astro.config.mjs. */
declare const WORLD_SCRIPTS: string[];

const root = document.documentElement;
const section = document.querySelector<HTMLElement>("#world")!;
const [load] = Object.values(import.meta.glob<World>("../world/main.js"));

const prefers = (query: string) => matchMedia(query).matches;
const { saveData = false, effectiveType = "" } = (navigator as Navigator & { connection?: Connection }).connection ?? {};
// Whether this browser is new enough has been found out already, by a small script in Hud.astro that every browser understands.
const able = Boolean(load) && section.dataset.state !== "off";
// The island weighs about six megabytes and it moves. Where that is not welcome, the finished drawing stays until somebody asks for more.
const quiet = saveData || effectiveType.includes("2g") || prefers("(prefers-reduced-data: reduce)") || prefers("(prefers-reduced-motion: reduce)");
// On a slow connection as well. But there the scripts come in the meantime, so that the drive begins sooner after the click.
const slow = effectiveType === "3g";

// An iPhone ends a page that needs more memory than it can spare, and loads it again by itself. When that happens a second time, it shows nothing
// but an error. So after a fall the island waits for a click and makes do with the least, and after two falls in the same tab the drawing stays.
const FALLS = "island-falls";
const falls = (() => { try { return Number(sessionStorage.getItem(FALLS)); } catch { return 0; } })();
/**
 * Counts the next fall in advance. Whoever leaves the page the usual way, or looks at something else, takes that back.
 * Only phones and tablets load a page again by themselves. Elsewhere somebody may copy the tab, and the number with it.
 */
const keepWatch = (leaves = false) => {
  const runs = prefers("(pointer: coarse)") && /loading|live/.test(section.dataset.state ?? "") && !document.hidden && !leaves;
  try { sessionStorage.setItem(FALLS, String(falls + Number(runs))); } catch { /* private windows may forbid it, then nobody watches */ }
};
document.addEventListener("visibilitychange", () => keepWatch());
addEventListener("pagehide", () => keepWatch(true));
addEventListener("pageshow", () => keepWatch());

// Whoever has left this page open since an older version asks for scripts that are gone. A new page knows the right ones.
const RENEWED = "island-renewed";
let renews = false;
/** Loads the page again, but only once: if that does not help, it is something else. Returns false if it may not. */
function renew() {
  if (renews) return true;                             // all the scripts are gone at the same time
  try {
    if (sessionStorage.getItem(RENEWED)) return false;
    sessionStorage.setItem(RENEWED, "yes");
  } catch { return false; }                            // nobody would remember it, and the page could go round in circles
  location.reload();
  return renews = true;
}

/** Resolves after a while, or as soon as the device is online again. */
const rest = (ms: number) => new Promise(done => navigator.onLine ? setTimeout(done, ms) : addEventListener("online", done, { once: true }));
/**
 * Gets the scripts of the island. On a bad connection they have a second and a third chance, like everything else that the island downloads.
 * fetch() asks for them, because Safari never forgets that an import has failed. The import then finds them in the cache of the browser.
 */
async function fetchWorld() {
  for (const wait of [1000, 4000, 0]) {
    try {
      await Promise.all(WORLD_SCRIPTS.map(async address => {
        const answer = await fetch(address);
        if (answer.status === 404 && renew()) await new Promise(() => {});          // the new page takes over
        if (!answer.ok) throw new Error(`${address} answered ${answer.status}`);
        await answer.arrayBuffer();
      }));
      try { sessionStorage.removeItem(RENEWED); } catch { /* then there is nothing to forget either */ }
      break;
    } catch (error) {
      if (!wait) throw error;
      await rest(wait);
    }
  }
  return load();
}
let world: Promise<World> | undefined;
/** The same, but only once, unless it has failed. */
const getWorld = () => world ??= fetchWorld().catch(error => { world = undefined; throw error; });

/** What the island asks for first, see stage.js. It comes beside the scripts, because on a slow line every question that waits for an answer costs time. */
function fetchFirst() {
  for (const file of ["island.json", "places.json", ...["color", "mix-a", "mix-b", "shade", "lamps"].map(name => `ground-${name}.webp`), "shore.webp"]) {
    document.head.append(Object.assign(document.createElement("link"), { rel: "preload", as: "fetch", crossOrigin: "anonymous", fetchPriority: "low", href: `/world/${file}` }));
  }
}

let started = false;
async function start() {
  if (started || !able) return;
  started = true;
  section.dataset.state = "loading";
  keepWatch();
  fetchFirst();
  try {
    const island = await getWorld();
    await island.start(section, { light: falls > 0 });
    section.dataset.state = "live";
  } catch {
    section.dataset.state = "off";
    root.classList.remove("driving");
  }
}

const whenLoaded = (run: () => void) => { if (document.readyState === "complete") run(); else addEventListener("load", run, { once: true }); };

if (!able || falls > 1) section.dataset.state = "off";
else {
  section.addEventListener("start", start);
  if (section.querySelector<HTMLElement>(".hud")!.dataset.wish) start();          // somebody was faster than this script, see Hud.astro
  else {
    if (quiet || slow || falls) section.dataset.state = "ask";
    // Whoever came for the article never downloads the island, unless they scroll up to it.
    const seen = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      seen.disconnect();
      if (slow) getWorld().catch(() => {}); else start();
    }, { threshold: 0.25 });
    const watch = () => { if (!quiet && !falls) seen.observe(section); };
    // With an address like /#finland, and for those who come back to the page, the browser is still on its way to the right place.
    const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (location.hash || visit?.type !== "navigate") whenLoaded(watch); else watch();
  }
}

// A photo that did not arrive is asked for again as soon as the connection is back, or the visitor.
const askAgain = () => {
  for (const image of document.images) if (image.complete && !image.naturalWidth) image.src = image.src;
};
addEventListener("online", askAgain);
document.addEventListener("visibilitychange", askAgain);

// Where a new tab may never open, a link takes this one. The way back leads here again.
if (insideApp) addEventListener("click", ({ target }) => {
  if (target instanceof Element) target.closest('a[target="_blank"]')?.removeAttribute("target");
}, true);

// While somebody drives, the page stands still with the island filling the window.
new MutationObserver(() => {
  if (root.classList.contains("driving") && scrollY) scrollTo({ top: 0, behavior: "instant" });
}).observe(root, { attributeFilter: ["class"] });

// Every link into the article, or a jump with the back button, ends the drive. Not the sentence on the island's map: there each part is a place
// to fly to. A link glides to its chapter. The back button and an address like /#finland jump there at once: a glide would rush through the
// whole page, ask for every photo and start the island in passing.
addEventListener("click", event => {
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link) return;
  if (link.hash !== "#world" && !link.dataset.jump) root.classList.remove("driving");
  root.classList.add("glides");
  setTimeout(() => root.classList.remove("glides"), 500);
}, true);
addEventListener("hashchange", () => { if (location.hash && location.hash !== "#world") root.classList.remove("driving"); });
