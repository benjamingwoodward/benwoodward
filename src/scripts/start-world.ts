// Starts the 3D island behind the drawing, and only where it can run.
// The state of the section tells the interface and the style sheet what is going on:
// poster (nothing yet), ask (only after a click), loading, live, off (this visitor keeps the poster, and data-why says the reason. data-lost: it was only the connection).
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
// The island weighs several megabytes and it moves. Where that is not welcome, the finished drawing stays until somebody asks for more.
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
 * Is this page older than the site? On Vercel the addresses of its scripts name its version, and so the server still has them. But the files of the
 * island would be the new ones. So this asks for main.js without the version, and only whether it is there. An outdated page makes room for the new one.
 */
async function outdated() {
  const [address, version] = (WORLD_SCRIPTS[0] ?? "").split("?");
  if (!version) return;                                // then the scripts themselves are gone
  const answer = await fetch(address, { method: "HEAD", cache: "no-store" }).catch(() => null);
  if (answer?.status === 404 && renew()) await new Promise(() => {});
}
/**
 * Gets the scripts of the island. On a bad connection they have a second and a third chance, like everything else that the island downloads.
 * fetch() asks for them, because Safari never forgets that an import has failed. The import then finds them in the cache of the browser.
 */
async function fetchWorld() {
  for (const wait of [1000, 4000, 0]) {
    try {
      await Promise.all([outdated(), ...WORLD_SCRIPTS.map(async address => {
        const answer = await fetch(address);
        if (answer.status === 404 && renew()) await new Promise(() => {});          // the new page takes over
        if (!answer.ok) throw new Error(`${address} answered ${answer.status}`);
        await answer.arrayBuffer();
      })]);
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
  } catch (error) {
    await new Promise(done => setTimeout(done, 300));          // Safari stops the downloads of a page that somebody leaves. That is no failure, see below
    section.dataset.why = String(error);
    if (!navigator.onLine || /is stuck|answered|fetch|load failed|network/i.test(String(error))) section.dataset.lost = "";          // it was the connection, not the device
    section.dataset.state = "off";
  }
}
// Safari keeps such a page as it was, but an import that has failed once never works again. So whoever comes back before the island was there gets a new page.
addEventListener("pageshow", ({ persisted }) => { if (persisted && section.dataset.state === "loading") location.reload(); });

if (!able || falls > 1) {
  if (able) section.dataset.why = "fell twice";
  section.dataset.state = "off";
} else {
  section.addEventListener("start", start);
  if (section.querySelector<HTMLElement>(".hud")!.dataset.wish) start();          // somebody was faster than this script, see Hud.astro
  else {
    if (quiet || slow || falls) {
      section.dataset.state = "ask";
      section.querySelector<HTMLElement & { lead: { wait(): void } }>(".drawing")!.lead.wait();          // the first sheet stays until then, see Lead.astro
    }
    // Whoever came for the story never downloads the island, unless they turn the page over.
    const seen = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      seen.disconnect();
      if (slow) getWorld().catch(() => {}); else start();
    }, { threshold: 0.25 });
    if (!quiet && !falls) seen.observe(section);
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

// Within the story a link glides to its chapter. The back button and an address like /#arctic jump there at once: a glide would rush through the whole
// page and ask for every photo.
addEventListener("click", event => {
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]'), side = root.dataset.view;
  if (!link || side === "island" || side && link.hash === "#world") return;          // the page is about to be turned over, see Hud.astro
  root.classList.add("glides");
  setTimeout(() => root.classList.remove("glides"), 500);
}, true);
