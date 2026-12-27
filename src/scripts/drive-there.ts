// The ways from the story onto the road: the disc at its end, and "Drive there" below each painting. They are only there where the island can run.
// The page turns over to the island by itself, see world/Hud.astro. Here somebody also gets to the place that they were reading about.
const world = document.querySelector<HTMLElement>("#world")!, hud = world.querySelector<HTMLElement>(".hud")!;
const links = document.querySelectorAll<HTMLAnchorElement>('#story a[href^="#world"]');

const follow = () => { for (const link of links) link.hidden = world.dataset.state === "off"; };
new MutationObserver(follow).observe(world, { attributeFilter: ["data-state"] });
follow();

for (const link of links) link.addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;          // a new tab or window, and there the address itself says where to go, see world/shortcuts.js
  const place = link.hash.split("/")[1], start = world.querySelector<HTMLElement>('[data-tell="drive"]')!;
  if (!place || hud.dataset.state === "loading") start.click();
  if (!place) return;
  if (hud.dataset.state === "loading") hud.dataset.wish = `jump ${place}`;               // as soon as the island is there, world/ui/hud.js grants it
  else hud.querySelector<HTMLElement>(`[data-jump="${place}"]`)!.click();
});
