// When they come: every visit of the last weeks as a dash above its day, and the hours of the week. Both always show everything, and the chosen time is strong.
import { el, fill, letters } from "./dom";
import { date, dayKey, hourName, many, number, weekday } from "./tell";
import { DAY, type Pick, type Visit } from "./visit";

const DAYS = 56, HIGH = 140, DASH = 7; // how many days, and pixels: the highest day, and from one dash to the next where there are few
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], WEEKDAYS = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];
const ENOUGH = 20, MANY = 60; // visits until one can tell the usual hour, and the usual day
const CLEAR = 1.25; // times as many as at the second one, or it is only chance
const morning = (ts: number) => { const day = new Date(ts); day.setHours(0, 0, 0, 0); return day; };
const sum = (list: number[]) => list.reduce((sum, count) => sum + count, 0);

/** A dot for every hour of the week. */
function drawWeek(box: HTMLElement, week: number[][]) {
  const large = letters(), names = 42 * large, column = (box.clientWidth - names) / 24, row = Math.min(Math.max(column, 18 * large), 26 * large), most = Math.max(...week.flat()), x = (hour: number) => names + (hour + .5) * column, y = (day: number) => 34 * large + day * row;
  const named = column < 8 * large ? [12] : column < 16 * large ? [6, 12, 18] : [0, 6, 12, 18]; // as many as have room
  box.replaceChildren(el("svg", { height: y(6) + row / 2, "aria-hidden": "true" },
    ...named.map(hour => el("text", { x: x(hour), y: 13 * large, "text-anchor": hour ? "middle" : "start", dx: hour ? 0 : -column / 2 }, hourName(hour))),
    ...WEEK.map((day, i) => el("text", { x: 0, y: y(i) + 5 * large }, day)),
    ...week.flatMap((day, i) => day.map((count, hour) => el(`circle.${count ? "some" : "none"}`, { cx: x(hour), cy: y(i), r: count ? Math.max(Math.sqrt(count / most) * Math.min(column, row) * .47, 1.6) : .8 }, count > 0 && el("title", null, `${WEEK[i]} ${hourName(hour)}: ${many(count, "visit")}`))))));
}

/** visits: all that were picked, whenever they came. [from, to]: the time that is looked at. days: how many came on each day, for the days that are older than the list. */
export function drawTimes(part: HTMLElement, visits: Visit[], [from, to]: [number, number], pick: Pick, now: number, days: Record<string, number>, choose: (pick: Partial<Pick>) => void) {
  part.hidden = visits.length < 2;
  if (part.hidden) return;
  const week = WEEK.map(() => new Array<number>(24).fill(0)), byDay = new Map<string, Visit[]>();
  for (const visit of visits) { const at = new Date(visit.ts), key = dayKey(visit.ts); week[(at.getDay() + 6) % 7][at.getHours()]++; byDay.set(key, [...byDay.get(key) ?? [], visit]); }
  const drawn = fill(part, [part.clientWidth, visits.length, visits[0].key, pick.span, pick.from, dayKey(now)], () => {
    const today = morning(now), oldest = visits.at(-1)!.ts, first = morning(Math.max(oldest, now - (DAYS - 1) * DAY)), long = Math.max(Math.round((+today - +first) / DAY) + 1, 14);
    const hours = week[0].map((_, hour) => week.reduce((sum, day) => sum + day[hour] * 2 + day[(hour + 23) % 24] + day[(hour + 1) % 24], 0)), most = Math.max(...hours), hour = visits.length >= ENOUGH && most > sum(hours) / 24 * CLEAR ? hours.indexOf(most) : -1;
    const perDay = week.map(sum), [best, second] = [...perDay].sort((a, b) => b - a), day = visits.length >= MANY && best > second * CLEAR ? perDay.indexOf(best) : -1, drives = visits.some(({ kind }) => kind === "drove");
    const columns = Array.from({ length: long }, (_, i) => { const at = new Date(today); at.setDate(at.getDate() - long + 1 + i); const start = +at, key = dayKey(start), list = byDay.get(key) ?? []; return { start, list, drove: list.filter(({ kind }) => kind === "drove").length, count: Math.max(list.length, start < oldest - DAY ? days[key] ?? 0 : 0) }; });
    const pitch = Math.min(DASH, HIGH / Math.max(...columns.map(({ count }) => count))), high = (count: number) => Math.max(count * pitch, 1).toFixed(2);
    const label = ({ start, count, drove }: typeof columns[number]) => `${weekday(start)}, ${date(start)}: ${count ? many(count, "visit") : "nobody"}${drove ? `, ${number(drove)} drove` : ""}`;
    const dashes = (kind: string, count: number, from: number, to: number) => el(`path.${kind}`, { d: Array.from({ length: to - from }, (_, i) => `M1.5 ${((count - from - i - .5) * pitch).toFixed(2)}h7`).join(""), "stroke-width": Math.min(1.5, pitch * .7) });
    return [
      el("h2", null, hour >= 0 ? `Busiest around ${hourName(hour)}${day >= 0 ? `, on ${WEEKDAYS[day]}` : ""}` : "When they come"),
      el("div.halves", null,
        el("figure", null,
          el("ol.days", { style: `height:${high(Math.max(...columns.map(({ count }) => count), 5))}px` }, ...columns.map(column => el("li", null, el("button", {
            type: "button", "data-key": `day${column.start}`, "data-chosen": column.start + DAY > from && column.start < to, "aria-pressed": pick.from === column.start, "aria-label": label(column), title: label(column),
            onclick: () => choose(pick.from === column.start ? { from: undefined, to: undefined } : { from: column.start, to: +morning(column.start + DAY * 1.5) }),
          }, el("svg", { height: high(column.count), viewBox: `0 0 10 ${high(column.count)}`, preserveAspectRatio: "none", "aria-hidden": "true" }, dashes("drove", column.count, 0, column.drove), dashes(drives ? "other" : "drove", column.count, column.drove, column.count)))))),
          el("p.axis", { "aria-hidden": "true" }, ...columns.filter((_, i) => (long - 1 - i) % 14 === 0 && i < long - 1).map(({ start }) => el("span", { style: `left:${((start - columns[0].start) / DAY / long * 100).toFixed(2)}%` }, date(start).replace(/(?<=^.{3})\w+/, ""))), el("span.end", null, "today")),
          el("figcaption.caption", null, `Every dash is a visit${drives ? ", and the dark ones drove" : ""}. Press a day to see only that one.`)),
        el("figure", null, el("div.week"), el("figcaption.caption", null, "The hours of the week, by your clock."))),
    ];
  });
  if (!drawn) return;
  drawWeek(part.querySelector<HTMLElement>(".week")!, week);
  const [today, ...others] = [...part.querySelectorAll<HTMLElement>(".axis span")].reverse(); // without those that would touch the next one
  others.reduce((next, name) => { name.hidden = name.offsetLeft + name.offsetWidth > next - 10; return name.hidden ? next : name.offsetLeft; }, today.offsetLeft);
}
