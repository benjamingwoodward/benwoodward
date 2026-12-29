// The road once more, straight: every line is somebody who drove, and ends where they turned back. At each place stands who got there, how long they stayed, and the photos
// that they opened. On a phone the road runs down the page.
import { el, fill, letters } from "./dom";
import { at, asFar, long, number, upper } from "./tell";
import { FIRST } from "../lib/first-island";
import { median, progressOf, roadOf, TOP, type Pick, type Visit } from "./visit";

const FEW = 8, CLEAR = 1.5; // drives, and how many times as many as at any other place. With less than that, "many turn back here" would not mean anything
const WIDE = 1000; // pixels: in a window wider than this the ten places have room beside one another
export type Photo = { src: string; width: number; height: number; caption: string; tone: string; place: number };
type Act = { choose: (pick: Partial<Pick>) => void; open: (visit: Visit) => void; places: string[]; photos: Record<string, Photo> };
type Stops = ReturnType<typeof roadOf>;

/** How many got to each place, how long they stayed there, and the place after which more went no farther than after any other, if there is one. */
function survey(drove: Visit[], stops: Stops) {
  const reached = stops.map((_, i) => drove.filter(({ got }) => got >= i).length), left = reached.map((count, i) => i < TOP ? count - reached[i + 1] : 0), [most, second] = [...left].sort((a, b) => b - a);
  const stays = stops.map(({ id }) => median(drove.flatMap(({ trip }) => (trip!.reached ?? []).filter(([place]) => place === id).map(([, seconds]) => seconds))));
  return { reached, stays, left, end: drove.length >= FEW && most >= 3 && most >= second * CLEAR ? left.indexOf(most) : -1 };
}
function titleOf(drove: Visit[], first: boolean) {
  const { reached, left, end } = survey(drove, roadOf(first)), n = drove.length, top = reached[TOP], best = Math.max(...drove.map(({ got }) => got));
  if (n === 1) return `One drive, ${asFar(best, first)}`;
  if (end >= 0) return `${left[end] > (n - top) / 2 ? "Most" : "Many"} ${first ? "turned" : "turn"} back ${at(end, first)}`;
  if (top === n) return `${n === 2 ? "Both" : `All ${number(n)}`} drives made it to the top`;
  return top ? `${number(top)} of ${number(n)} drives made it to the top` : `${number(n)} drives, the farthest ${asFar(best, first)}`;
}

/** The lines lie beside the places as they stand on the page. The meters between two places are shared out evenly. */
function drawLines(road: HTMLElement, drove: Visit[], stops: Stops, wide: boolean, open: (visit: Visit) => void) {
  const sorted = [...drove].sort((a, b) => progressOf(a.trip) - progressOf(b.trip)), n = sorted.length, gap = Math.min(Math.max(n * 5, 24), wide ? 210 : 72) / n, thick = Math.min(Math.max(gap * .42, .3), 1.5), across = n * gap;
  const list = road.querySelector("ol")!, all = list.getBoundingClientRect(), spots = [...list.children].map((stop, i) => { const { left, top } = stop.getBoundingClientRect(); return wide ? i === TOP ? all.width : left - all.left : top - all.top; });
  const along = (far: number) => { const next = stops.findIndex(({ s }) => s > far); return next < 0 ? spots[TOP] : next ? spots[next - 1] + (spots[next] - spots[next - 1]) * (far - stops[next - 1].s) / (stops[next].s - stops[next - 1].s) : 0; };
  const path = sorted.map(({ trip }, i) => { const side = ((wide ? i : n - 1 - i) + .5) * gap, to = Math.max(along(progressOf(trip)), 2).toFixed(1); return wide ? `M0 ${side.toFixed(2)}H${to}` : `M${side.toFixed(2)} 0V${to}`; }).join("");
  const drives = el("svg.drives", { width: wide ? "100%" : across, height: wide ? across : spots[TOP], "aria-hidden": "true" }, el("path", { d: path, "stroke-width": thick }));
  drives.addEventListener("click", event => {
    const box = drives.getBoundingClientRect(), { clientX, clientY } = event as MouseEvent, i = Math.floor((wide ? clientY - box.top : box.right - clientX) / gap);
    if (sorted[i]) open(sorted[i]);
  });
  road.prepend(drives);
}

/** visits: all on the same island. first: on the first one, whose road was another. */
export function drawRoad(part: HTMLElement, visits: Visit[], pick: Pick, { choose, open, places, photos }: Act, first = false) {
  const drove = visits.filter(({ kind }) => kind === "drove"), stops = roadOf(first), chosen = !!pick.first === first ? pick.reached : undefined;
  part.hidden = !drove.length;
  if (!drove.length) return;
  const wide = part.clientWidth > WIDE * letters(), opened = Object.entries(photos).map(([id, photo]) => ({ id, ...photo, count: visits.filter(({ trip }) => trip?.photos?.includes(id as never)).length })).filter(({ count }) => count).sort((a, b) => b.count - a.count);
  const drawn = fill(part, [part.clientWidth, chosen, pick.photo, drove.map(({ key, trip, got }) => [key, trip!.far, got]), opened.map(({ id, count }) => [id, count])], () => {
    const { reached, stays, left, end } = survey(drove, stops), most = opened[0]?.count ?? 1, there = end >= 0 ? ` ${upper(at(end, first))} it was ${number(left[end])} of ${number(drove.length)}.` : "";
    return [
      el("h2", null, first ? "The first island" : titleOf(drove, first)),
      el("p.under", null, first ? `${titleOf(drove, first)}.${there} That island was smaller, and its road had other places.` : `Every line is a drive, and ends where they went no farther.${there} At each place: how many got there, how long they usually stayed, and which photos they opened.`),
      el(`div.road.${wide ? "across" : "down"}`, null, el("ol", null, ...stops.map((_, i) => el("li", null,
        el("button", { type: "button", "data-key": `stop${i}`, "data-none": !reached[i], "aria-pressed": chosen === i, onclick: () => choose({ first: first && chosen !== i || undefined, reached: chosen === i ? undefined : i, turned: undefined }) },
          el("b", null, number(reached[i])), el("span", null, first ? FIRST[i].place : places[i]), i > 0 && stays[i] != null && reached[i] > 0 && el("small", null, long(stays[i]! * 1e3))),
        el("div.opened", null, ...opened.filter(({ place }) => place === i && !first).map(({ id, src, width, height, caption, tone, count }) =>
          el("button", { type: "button", "data-key": id, "aria-pressed": pick.photo === id, title: caption, style: `--share:${(.42 + .58 * Math.sqrt(count / most)).toFixed(3)}`, onclick: () => choose({ photo: pick.photo === id ? undefined : id }) },
            el("img", { src, alt: caption, width, height, style: `background:${tone}`, loading: "lazy" }), el("small", null, number(count))))),
      )))),
    ];
  });
  if (drawn) drawLines(part.querySelector<HTMLElement>(".road")!, drove, stops, wide, open);
}
