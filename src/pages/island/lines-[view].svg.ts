// The whole drawing of the island, with everything that stands on it: the map takes it from here when somebody opens it, see world/ui/map.js. On the first screen there is only the plan.
import type { APIRoute } from "astro";
import island from "../../data/island-lines.json";
import { boxOf, strokes, type Line, type View } from "../../lib/lines";

export const getStaticPaths = () => Object.keys(island).map(view => ({ params: { view } }));
export const GET: APIRoute = ({ params }) => {
  const view = params.view as View, { ground, lines } = island[view];
  const paths = strokes(lines as Line[]).map(({ part, d, weight, strong }) => `<path class="${part}" d="${d}" style="--weight:${weight};--strong:${strong}"/>`).join("");
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${boxOf(view)}"><path class="island-land" d="${ground}"/><g class="island-lines">${paths}</g></svg>`, { headers: { "Content-Type": "image/svg+xml" } });
};
