// The thin line at the lower edge, as on the drive. There it carries Ben's age. Here it carries every visit, and the higher its stroke, the farther they drove.
// When one visit is open, it carries that drive alone: how far along the road they were, second by second.
import { el, letters } from "./dom";
import { between, headAt } from "./drive";
import { hourName, long } from "./tell";
import { DAY, placeOfReader, progressOf, roadOf, SPANS, stops, TOP, type Pick, type Visit } from "./visit";

const LOW = 7, HIGH = 46, FLOOR = 54; // pixels: a visit without a drive, one to the top, and where the line lies
const LONG = 10 * 60e3; // milliseconds. As long as nobody has driven, the strokes tell how long they stayed, and this is as high as they get
const LETTER = 7.4; // pixels: so wide is a letter of the words below the line, see letters()
const climb = (s: number, most = stops[TOP].s) => FLOOR - 3 - (HIGH - 3) * Math.min(s / most, 1);

/** Words below the line at their places, without those that would touch the one before. */
function words(all: [x: number, text: string][], width: number, end: string) {
  const letter = LETTER * letters(), y = FLOOR + 5 + 20 * letters();
  let free = 0;
  return [...all.flatMap(([x, text]) => {
    const half = text.length * letter / 2, at = Math.max(x, half);
    if (at - half < free || at + half > width - end.length * letter - 14) return [];
    free = at + half + 14;
    return el("text", { x: at.toFixed(1), y, "text-anchor": "middle" }, text);
  }), el("text", { x: width, y, "text-anchor": "end" }, end)];
}
/** The lines twice: faint, and strong up to where the cursor stands. */
function twice(width: number, paths: Element[], faint = true) {
  const until = el("rect", { x: -2, y: -4, width: width + 4, height: 80 });
  return { parts: [el("clipPath", { id: "until" }, until), faint && el("g.faint", null, ...paths.map(path => path.cloneNode())), el("g", { "clip-path": "url(#until)" }, ...paths)], cursor: (x: number | null) => until.setAttribute("width", String(x == null ? width + 4 : Math.max(x + 2, 0))) };
}

/** The hours or days written below the line. */
function labels(from: number, to: number, width: number): [number, string][] {
  const found: [number, string][] = [], day = new Date(from), room = width / letters(), narrow = room < 500;
  if (to - from <= 1.6 * DAY) {
    day.setMinutes(0, 0, 0);
    const every = to - from < DAY / 6 ? 1 : narrow ? 6 : 3;
    for (let at = +day; at < to; at += 36e5) { const hour = new Date(at).getHours(); if (at > from && !(hour % every)) found.push([at, hourName(hour)]); }
    return found;
  }
  day.setHours(0, 0, 0, 0);
  const week = to - from <= 8 * DAY, days = Math.ceil((to - from) / DAY), every = Math.ceil(days / Math.max(Math.floor(room / (week && narrow ? 44 : 90)), 1));
  for (let i = 1; i <= days; i += every) { const at = new Date(day); at.setDate(at.getDate() + i); if (+at < to) found.push([+at, new Intl.DateTimeFormat("en-US", week ? { weekday: narrow ? "short" : "long" } : { month: "short", day: "numeric" }).format(at)]); }
  return found;
}
/** From when to when the line goes. */
export const reachOf = ({ span, from, to }: Pick, oldest: number, now: number): [number, number] => [from ?? (span === "all" ? Math.min(oldest, now - DAY / 24) - 6e5 : now - SPANS[span].long), Math.min(to ?? now, now)];

export function drawVisits(box: HTMLElement, visits: Visit[], [from, to]: [number, number], now: number, { open, mean }: { open: (visit: Visit) => void; mean: (visit: Visit | null, x: number, y: number) => void }) {
  const width = box.clientWidth, x = (ts: number) => (ts - from) / (to - from) * width, crisp = (value: number) => Math.min(Math.max(Math.round(value - .5) + .5, .5), width - .5);
  const drives = visits.some(({ kind }) => kind === "drove"), high = ({ kind, trip, duration, first }: Visit) => kind === "drove" ? Math.max(FLOOR - climb(progressOf(trip), roadOf(first)[TOP].s), LOW + 3) : drives ? LOW : LOW + (HIGH - LOW) * Math.sqrt(Math.min((duration ?? 0) / LONG, 1)), path = (some: Visit[]) => some.map(visit => `M${crisp(x(visit.ts))} ${FLOOR}v${-high(visit).toFixed(1)}`).join("");
  const texts = labels(from, to, width), { parts, cursor } = twice(width, [el("path.was", { d: path(visits.filter(({ kind, here }) => kind !== "drove" && !here)) }), el("path", { d: path(visits.filter(({ kind, here }) => kind === "drove" && !here)) }), el("path.is", { d: path(visits.filter(({ here }) => here)) })]);
  box.replaceChildren(el("svg", { "aria-hidden": "true" }, ...parts, el("path.base", { d: `M0 ${FLOOR + .5}H${width}${texts.map(([ts]) => `M${crisp(x(ts))} ${FLOOR}v5`).join("")}` }), ...words(texts.map(([ts, text]) => [x(ts), text]), width, to === now ? "now" : "")));
  const near = (event: MouseEvent) => {
    const at = event.clientX - box.getBoundingClientRect().left;
    return visits.reduce<Visit | null>((best, visit) => { const away = Math.abs(x(visit.ts) - at); return away < 14 && (!best || away < Math.abs(x(best.ts) - at)) ? visit : best; }, null);
  };
  box.onpointermove = event => { if (event.pointerType !== "mouse") return; const visit = near(event); mean(visit, visit ? box.offsetLeft + x(visit.ts) : 0, box.offsetTop - 14); box.toggleAttribute("data-meant", !!visit); };
  box.onpointerleave = () => mean(null, 0, 0);
  box.onclick = event => { const visit = near(event); if (visit) { mean(null, 0, 0); open(visit); } };
  return (share: number | null) => cursor(share == null ? null : share * width);
}

/** One visit: the drive as it climbs toward the top, or else how far somebody has read. head: how far the car is in it. seek: goes to where a finger lies. Returns what moves the cursor. */
export function drawOne(box: HTMLElement, visit: Visit, places: string[], head: number, seek: (head: number) => void) {
  const width = box.clientWidth, { drive, trip } = visit;
  box.onpointermove = box.onpointerleave = box.onclick = null;
  box.toggleAttribute("data-meant", !!drive && !visit.here);
  if (drive) {
    const { time, s, count } = drive, all = Math.max(visit.here ? between(time, head) : time[count - 1], 1), far = Math.max(...s, stops[0].s), x = (head: number) => { const i = Math.min(Math.floor(head), count - 1); return (time[i] + ((time[i + 1] ?? time[i]) - time[i]) * (head - i)) / all * width; };
    const { parts, cursor } = twice(width, [el("path.climb", { d: Array.from(s, (meters, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${climb(meters, far).toFixed(1)}`).join("") })], !visit.here);
    const reached = stops.flatMap((stop, k) => { const i = s.findIndex(meters => meters >= stop.s - 5); return i > 0 && (!visit.here || i <= head + 1) ? [[x(i), places[k]] as [number, string]] : []; });
    box.replaceChildren(el("svg", { "aria-hidden": "true" }, ...parts, el("path.base", { d: `M0 ${FLOOR + .5}H${width}${reached.map(([at]) => `M${at.toFixed(1)} ${FLOOR}v5`).join("")}` }), ...words(reached, width, visit.here ? "now" : long(all * 1e3))));
    const to = (event: MouseEvent) => seek(headAt(time, Math.min(Math.max((event.clientX - box.getBoundingClientRect().left) / width, 0), 1) * all));
    box.onclick = to;
    box.onpointermove = event => { if (event.buttons) to(event); };
    return (head: number | null) => cursor(head == null ? null : x(head));
  }
  const x = (k: number) => stops[k].s / stops[TOP].s * width;
  box.replaceChildren(el("svg", { "aria-hidden": "true" },
    el("path.climb", { d: `M0 ${FLOOR - 3}H${(placeOfReader(trip?.read ?? 0) / stops[TOP].s * width).toFixed(1)}` }),
    el("path.base", { d: `M0 ${FLOOR + .5}H${width}${stops.map((_, k) => `M${Math.min(x(k), width - .5).toFixed(1)} ${FLOOR}v5`).join("")}` }),
    ...words(places.slice(0, TOP).map((place, k) => [x(k), place]), width, places[TOP])));
  return () => {};
}
