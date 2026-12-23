// Starts the 3D island behind the drawing, politely: after the page itself is done, and only where it can run.
// The state of the section tells the interface and the style sheet what is going on:
// poster (nothing yet), ask (only after a click), loading, live, off (this visitor keeps the poster).
type World = { start(section: HTMLElement): Promise<unknown> };
type Connection = { saveData?: boolean; effectiveType?: string };

const root = document.documentElement;
const section = document.querySelector<HTMLElement>("#world")!;
const [load] = Object.values(import.meta.glob<World>("../world/main.js"));

const prefers = (query: string) => matchMedia(query).matches;
const { saveData = false, effectiveType = "" } = (navigator as Navigator & { connection?: Connection }).connection ?? {};
const able = Boolean(load) && "WebGL2RenderingContext" in window && "DecompressionStream" in window;
// The island weighs about six megabytes and it moves. Where that is not welcome, the drawing stays until somebody asks for more.
const quiet = saveData || effectiveType.includes("2g") || prefers("(prefers-reduced-data: reduce)") || prefers("(prefers-reduced-motion: reduce)");

/** Resolves after a while, or as soon as the device is online again. */
const rest = (ms: number) => new Promise(done => navigator.onLine ? setTimeout(done, ms) : addEventListener("online", done, { once: true }));
/** On a bad connection the scripts get a second and a third chance, like everything else that the island downloads. */
async function fetchWorld() {
  for (const wait of [1000, 4000]) {
    try {
      return await load();
    } catch {
      await rest(wait);
    }
  }
  return load();
}

let started = false;
async function start() {
  if (started || !able) return;
  started = true;
  section.dataset.state = "loading";
  try {
    const world = await fetchWorld();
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

// A photo that did not arrive is asked for again as soon as the connection is back, or the visitor.
const askAgain = () => {
  for (const image of document.images) if (image.complete && !image.naturalWidth) image.src = image.src;
};
addEventListener("online", askAgain);
document.addEventListener("visibilitychange", askAgain);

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
