// Starts the 3D island behind the poster, politely: after the page itself is done, and only where it can run.
// The state of the section tells the interface and the style sheet what is going on:
// poster (nothing yet), ask (only after a click), loading, live, off (this visitor keeps the poster).
type World = { start(section: HTMLElement): Promise<unknown> };

const root = document.documentElement;
const section = document.querySelector<HTMLElement>("#world")!;
const [load] = Object.values(import.meta.glob<World>("../world/main.js"));

const prefers = (query: string) => matchMedia(query).matches;
const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
const able = Boolean(load) && "WebGL2RenderingContext" in window && "DecompressionStream" in window;
const quiet = connection?.saveData || prefers("(prefers-reduced-data: reduce)") || prefers("(prefers-reduced-motion: reduce)");

let started = false;
async function start() {
  if (started || !able) return;
  started = true;
  section.dataset.state = "loading";
  try {
    const world = await load();
    await world.start(section);
    section.dataset.state = "live";
  } catch {
    section.dataset.state = "off";
    root.classList.remove("driving");
  }
}

const whenLoaded = (run: () => void) => { if (document.readyState === "complete") run(); else addEventListener("load", run, { once: true }); };

if (!able) section.dataset.state = "off";
else {
  section.addEventListener("start", start);
  if (quiet) section.dataset.state = "ask";
  else {
    // Whoever came for the article never downloads the island, unless they scroll up to it.
    const seen = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      seen.disconnect();
      if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 2000 });
      else setTimeout(start, 200);
    }, { threshold: 0.25 });
    whenLoaded(() => seen.observe(section));
  }
}

// Links glide to their chapter. An address like /#finland jumps there at once, because the island above it would start in passing.
whenLoaded(() => setTimeout(() => root.classList.add("glides"), 300));

// While somebody drives, the page stands still with the island filling the window.
new MutationObserver(() => {
  if (root.classList.contains("driving") && scrollY) scrollTo({ top: 0, behavior: "instant" });
}).observe(root, { attributeFilter: ["class"] });

// Every link into the article, or a jump with the back button, ends the drive.
addEventListener("click", event => {
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (link && link.hash !== "#world") root.classList.remove("driving");
}, true);
addEventListener("hashchange", () => { if (location.hash && location.hash !== "#world") root.classList.remove("driving"); });
