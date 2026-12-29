// The diary: every visit is a small story, with its drive drawn beside it. Whoever only read has the lines that they have read.
import { COAST, onPaper, ROAD } from "../lib/first-island";
import short from "../data/island-v2.json";
import { pointsOf } from "../lib/way";
import { el, fill, nameOf } from "./dom";
import { coastOn, roadOn, type Paper } from "./ground";
import { clock, clockThere, dayKey, dayName, number, placeOf, storyOf, sumUp, upper } from "./tell";
import { isRecorded, type Visit } from "./visit";

const VIEW = "tall", EDGE = 4; // meters
const JUMP = 12; // meters, as in drive.ts
const path = (at: Paper, cut?: Uint8Array) => { let d = ""; for (let i = 0; i < at.length / 2; i++) d += `${i && !cut?.[i] ? "L" : "M"}${at[i * 2].toFixed(1)} ${at[i * 2 + 1].toFixed(1)}`; return d; };
let coast = "", road = "", island = "";
/** What is around this line, with a small edge. */
const around = (at: Paper) => {
  const xs = at.filter((_, i) => !(i % 2)), ys = at.filter((_, i) => i % 2), left = Math.min(...xs) - EDGE, top = Math.min(...ys) - EDGE;
  return [left, top, Math.max(...xs) + EDGE - left, Math.max(...ys) + EDGE - top].map(Math.round).join(" ");
};

// A saved drive stays with the shoreline, road and coordinate grid it used.
const oldRoad = short.road.filter((_, i) => i % 3 !== 2).map(v => v / 10);
const oldCoast = short.coast.map(v => v / 10);
function earlierStamp({ kind, trip, first }: Visit) {
  const paper = (list: number[]) => first ? Float32Array.from({ length: list.length }, (_, i) => onPaper(list[i & ~1], list[i | 1])[i & 1]) : Float32Array.from(list);
  const points = kind === "drove" ? pointsOf(trip!.way, trip!.v) : [], land = paper(first ? COAST : oldCoast);
  const cut = Uint8Array.from(points, ({ x, z }, i) => +(i > 0 && Math.hypot(x - points[i - 1].x, z - points[i - 1].z) > JUMP));
  return el("svg.stamp", { viewBox: around(land), "aria-hidden": "true" }, el("path.land", { d: `${path(land)}Z` }), el("path.land", { d: path(paper(first ? ROAD : oldRoad)) }), points.length > 1 && el("path.way", { d: path(paper(points.flatMap(({ x, z }) => [x, z])), cut) }));
}
/** The island as small as a stamp, with one drive on it. Or a page as small, with the lines that somebody has read. It stays empty where nothing was recorded. */
function stamp(visit: Visit, head?: number) {
  const { kind, drive, trip } = visit;
  const page = { viewBox: "-73 -51 146 104", "aria-hidden": "true" };
  if (kind === "unknown") return el("svg.stamp", page);
  if (kind !== "read") {
    if (trip && trip.v < 3) return earlierStamp(visit);
    coast ||= `${path(coastOn(VIEW))}Z`;
    road ||= path(roadOn(VIEW));
    island ||= around(coastOn(VIEW));
    return el("svg.stamp", { ...page, viewBox: island }, el("path.land", { d: coast }), el("path.land", { d: road }), drive && el("path.way", { d: path(drive.on(VIEW).subarray(0, head == null ? undefined : Math.ceil(head + 1) * 2), drive.cut) }));
  }
  const lines = 10, read = Math.max(Math.round((trip?.read ?? 0) * lines), 1), line = (i: number) => `M-24 ${-42 + i * 9.4}h${i === lines - 1 ? 26 : 48 - (i * 7) % 5}`, some = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => line(from + i)).join("");
  return el("svg.stamp", page, el("path.land", { d: some(read, lines) }), el("path.way", { d: some(0, read) }));
}

type Act = { open: (visit: Visit) => void; more: () => void; /** Where somebody who is here is right now, in words and in their drive. */ where: (visit: Visit) => string; headOf: (visit: Visit) => number | undefined };

export const MORE = 50; // visits that come when one asks for more

/** count: how many of the visits, until then. */
export function drawDiary(part: HTMLElement, visits: Visit[], count: number, now: number, { open, more, where, headOf }: Act) {
  part.hidden = !visits.length;
  const shown = [...visits.filter(({ here }) => here), ...visits.filter(({ here }) => !here)].slice(0, count), days = new Map<string, Visit[]>();
  for (const visit of shown) { const name = visit.here ? "Right now" : dayName(visit.ts, now); days.set(name, [...days.get(name) ?? [], visit]); }
  const tell = (visit: Visit) => visit.here ? `${upper(where(visit))}. ${storyOf(visit)}` : storyOf(visit);
  const small = (visit: Visit) => [visit.mine && "your own address", clockThere(visit) && `${clockThere(visit)} there`, visit.of > 1 && (visit.nth > 1 ? `visit\u00a0${number(visit.nth)}` : `first of ${number(visit.of)}\u00a0visits`)].filter(Boolean).join(" · ");
  fill(part, [visits.length, count, dayKey(now), shown.map(visit => [visit.key, visit.here, tell(visit), visit.of, visit.drive?.count, visit.here && headOf(visit)])], () => [
    el("h2", null, "The diary"),
    ...[...days].map(([name, day]) => el("section.day", { "data-plain": !day.some(isRecorded) },
      el("h3", null, name), el("p", null, day[0].here ? "" : sumUp(visits.filter(({ ts }) => dayKey(ts) === dayKey(day[0].ts)))),
      el("ol", null, ...day.map(visit => el("li", null, el("button.visit", { type: "button", "data-key": visit.key, "data-here": visit.here, onclick: () => open(visit) },
        el("span.told", null, el("b", null, nameOf(placeOf(visit), visit.here), " ", el("sup", null, clock(visit.ts))), el("span", null, tell(visit)), el("small", null, el("span.when", null, clock(visit.ts), small(visit) && " · "), small(visit))),
        stamp(visit, visit.here ? headOf(visit) : undefined))))))),
    visits.length > count && el("button.word", { type: "button", "data-key": "more", onclick: more }, el("span", null, `${number(Math.min(visits.length - count, MORE))} more`)),
  ]);
}
