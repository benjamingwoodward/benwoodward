// How well the island runs for real people, by browser. Every thin line is a visit: once at the seconds until it could be driven, and once at its pictures per second.
import { el, fill } from "./dom";
import { long, number, placeOf, reason, upper } from "./tell";
import { isRecorded, median, people, type Pick, type Visit } from "./visit";

const SLOW = 30, FAST = 60; // the right ends: seconds, and pictures per second
const MOST = 10; // browsers, and visits where it could not run

const readyOf = (some: Visit[]) => some.flatMap(({ trip }) => trip?.ready ?? []), framesOf = (some: Visit[]) => some.flatMap(({ trip }) => trip?.fps || []), failedOf = (some: Visit[]) => some.filter(({ trip }) => trip?.state === "off");

function strip(values: number[], end: number) {
  const x = (value: number) => (Math.min(value / end, 1) * 298 + 1).toFixed(1), middle = median(values);
  return el("svg.strip", { viewBox: "0 0 300 30", preserveAspectRatio: "none", "aria-hidden": "true" },
    el("path.base", { d: "M0 15H300" }), el("path.each", { d: values.map(value => `M${x(value)} 8v14`).join("") }), middle != null && el("path.middle", { d: `M${x(middle)} 2v26` }));
}

/** "Half of them could drive after 7 s, and half of them saw 57 pictures per second or more." */
function sumUp(visits: Visit[]) {
  const ready = readyOf(visits), frames = framesOf(visits), wait = median(ready), pace = median(frames);
  const parts = [wait != null && (ready.length > 1 ? `half of them could drive after ${long(wait)}` : `it could be driven after ${long(wait)}`), pace != null && (frames.length > 1 ? `half of them saw ${number(pace)} pictures per second or more` : `it had ${number(pace)} pictures per second`)].filter(Boolean).join(", and ");
  return parts && `${upper(parts)}.${visits.length < 3 ? "" : " Every thin line is a visit, and the long one stands in the middle."}`;
}

export function drawRuns(part: HTMLElement, all: Visit[], pick: Pick, choose: (pick: Partial<Pick>) => void, open: (visit: Visit) => void) {
  const visits = all.filter(isRecorded);
  part.hidden = !visits.length;
  if (visits.length) fill(part, [visits.map(({ key, trip, on }) => [key, trip!.ready, trip!.fps, trip!.state === "off", on]), pick.on], () => {
    const names = new Map<string, Visit[]>(), failed = failedOf(visits), lost = people(failed), n = people(visits), said = sumUp(visits);
    for (const visit of visits) names.set(visit.on, [...names.get(visit.on) ?? [], visit]);
    const rows = [...names].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    const scale = (end: number, last: string) => el("span.scale", { "aria-hidden": "true" }, el("span", null, "0"), ...[1, 2].map(third => el("span", { style: `left:${(third / 3 * 100).toFixed(2)}%` }, String(end / 3 * third))), el("span", null, last));
    return [
      el("h2", null, !lost ? `The island ran for ${n === 1 ? "them" : n === 2 ? "both" : `all ${number(n)}`}` : lost === n ? `The island could not run for ${n === 1 ? "them" : "anybody"}` : `The island could not run for ${number(lost)} of ${number(n)}`),
      said && el("p.under", null, said),
      el("div.browsers", null,
        el("p.heads", { "aria-hidden": "true" }, el("span"), el("span", null, "Visits"), el("span", null, "Seconds until they could drive"), el("span", null, "Pictures per second"), el("span", null, "Failed")),
        el("ol", null, ...rows.slice(0, MOST).map(([name, some]) => {
          const no = failedOf(some).length, wait = median(readyOf(some)), pace = median(framesOf(some));
          return el("li", null, el("button", { type: "button", "data-key": name, "aria-pressed": pick.on === name, onclick: () => choose({ on: pick.on === name ? undefined : name }) },
            el("span.name", null, name), el("b", null, number(some.length)), strip(readyOf(some).map(ms => ms / 1e3), SLOW), strip(framesOf(some), FAST), el("b.no", { "aria-hidden": "true" }, no ? number(no) : "", no > 0 && el("span", null, " failed")),
            el("span.sr-only", null, `${some.length === 1 ? "visit" : "visits"}${wait != null ? `, half of them ready after ${long(wait)}` : ""}${pace != null ? `, ${number(pace)} pictures per second` : ""}${no ? `, ${no} failed` : ""}`)));
        })),
        el("p.heads.low", { "aria-hidden": "true" }, el("span"), el("span"), scale(SLOW, "30 or more"), scale(FAST, "60"), el("span"))),
      rows.length > MOST && el("p.caption", null, `And ${number(rows.length - MOST)} more.`),
      failed.length > 0 && el("div.failed", null, el("h3", null, "Where it could not run"), el("ol", null, ...failed.slice(0, MOST).map(visit => el("li", null, el("button", { type: "button", "data-key": `failed ${visit.key}`, onclick: () => open(visit) },
        el("b", null, visit.on), el("span", null, `${[visit.trip?.screen?.join(" × "), placeOf(visit)].filter(Boolean).join(", ")}: ${reason(visit)}`)))))),
    ];
  });
}
