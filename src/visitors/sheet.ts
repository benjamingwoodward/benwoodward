// The island on its blue sheet, with everybody's drives on it as thin white lines. Where many have gone the lines add up to light.
// There are two canvases over the drawing. The lower one keeps what stays, the lines. The upper one is wiped for every picture: what moves, and the line that is meant.
import { VIEWS } from "../world/ui/air.js";
import { el, find, letters, nameOf, still } from "./dom";
import { between, headAt, type Drive } from "./drive";
import { roadOn, spotOn, STEP, type Paper, type ViewName } from "./ground";
import { placeOfReader, stops, type Visit } from "./visit";

const CELL = 14; // pixels: lines are looked for in squares of this size
const NEAR = 14; // pixels from a line at which it is still meant
const ROAD = 5; // meters: so wide is the road
const GROW = 1700, STROKE = 1200; // milliseconds: until all lines are there, and for one of them while the time is played again
const FILM = 12e3; // milliseconds for the whole time
const LAG = 35; // seconds. A page reports every 20 seconds and this one asks every 15, so who is here is shown as they were this long ago. Then the mark never has to wait
const ROOM = 290; // pixels that a name needs beside the mark, and below it where somebody is
const POOL = 4; // seconds from which on a stop is a spot of light

type Line = { visit: Visit; drive: Drive; at: Paper };
/** Somebody who is here. head: how far the mark has come, see headAt. seconds: the same on their clock. */
type Live = { visit: Visit; line: Line | null; head: number; seconds: number; mark: HTMLElement; words: HTMLElement };
/** One drive that is played again. */
type Single = { line: Line; head: number; seconds: number; pace: number; runs: boolean; told: (head: number, runs: boolean) => void };
const fit = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
const slow = (t: number) => 1 - (1 - t) ** 2.2;
const isDriving = ({ kind, trip }: Visit) => kind === "drove" && trip?.side !== "story";

type Told = {
  open: (visit: Visit) => void;
  /** Where somebody who is here is now, in words. */
  where: (visit: Visit, head?: number) => string;
  name: (visit: Visit) => string;
  /** The mark of somebody has come to another place. */
  moved: () => void;
  tip: (visit: Visit) => (Node | string)[];
};

export function makeSheet(root: HTMLElement, { open, where, name, moved, tip: tipOf }: Told) {
  const drawings = { wide: find<SVGSVGElement>(".draft.wide", root), tall: find<SVGSVGElement>(".draft.tall", root) }, lines = find<HTMLCanvasElement>(".lines", root), over = find<HTMLCanvasElement>(".over", root), marks = find(".marks", root), tip = find(".tip", root);
  const below = lines.getContext("2d")!, above = over.getContext("2d")!;
  let view: ViewName = "wide", scale = 1, middle = [0, 0], size = [0, 0], sharp = 1, seen = true;
  let shows: string | null = null; // the visit that is open
  let read = 0; // meters of the road, up to the place that the reader of the open visit came to
  let all: Line[] = [], cells: Map<number, number[]> | null = null, meant: Line | null = null, single: Single | null = null, lives: Live[] = [], tips: [number, number][] = [];

  // ---------------------------------------------------------------- one line

  const x = (at: Paper, i: number) => middle[0] + at[i * 2] * scale, y = (at: Paper, i: number) => middle[1] + at[i * 2 + 1] * scale;
  const lineOf = (visit: Visit): Line => ({ visit, drive: visit.drive!, at: visit.drive!.on(view) });
  /** The bend around point k: from halfway to the one before it (a) to halfway to the next one (b). So a line is smooth, and can be drawn in pieces. */
  function bend({ drive: { cut, count }, at }: Line, k: number) {
    const px = x(at, k), py = y(at, k), starts = !k || !!cut[k], ends = k === count - 1 || !!cut[k + 1];
    return { px, py, starts, ends, ax: starts ? px : (x(at, k - 1) + px) / 2, ay: starts ? py : (y(at, k - 1) + py) / 2, bx: ends ? px : (px + x(at, k + 1)) / 2, by: ends ? py : (py + y(at, k + 1)) / 2 };
  }
  function trace(pen: CanvasRenderingContext2D, line: Line, from: number, to: number) {
    for (let k = from; k <= to; k++) {
      const { px, py, ax, ay, bx, by, starts } = bend(line, k);
      if (k === from || starts) pen.moveTo(ax, ay);
      pen.quadraticCurveTo(px, py, bx, by);
    }
  }
  /** The place on the line for a head, and with a pen the last piece of the line up to there. */
  function reach(line: Line, head: number, pen?: CanvasRenderingContext2D): [number, number] {
    const k = Math.min(Math.round(head), line.drive.count - 1), { px, py, ax, ay, bx, by, starts, ends } = bend(line, k), part = head - k + .5, u = fit(starts ? (part - .5) * 2 : ends ? part * 2 : part, 0, 1), cx = ax + (px - ax) * u, cy = ay + (py - ay) * u;
    const to: [number, number] = [cx + (px + (bx - px) * u - cx) * u, cy + (py + (by - py) * u - cy) * u];
    if (pen) { if (starts || !k) pen.moveTo(ax, ay); pen.quadraticCurveTo(cx, cy, ...to); }
    return to;
  }
  /** Where they stood is a spot, and the longer the larger. */
  function pools(pen: CanvasRenderingContext2D, { drive: { stood }, at }: Line, from: number, to: number) {
    for (let i = from; i <= to; i++) {
      if (stood[i] < POOL) continue;
      pen.beginPath();
      pen.arc(x(at, i), y(at, i), (.9 + Math.sqrt(stood[i]) * .42) * fit(scale / 6, .6, 1.6), 0, 7);
      pen.fill();
    }
  }

  // ---------------------------------------------------------------- what stays: all lines

  function wipe(canvas: CanvasRenderingContext2D) { canvas.setTransform(sharp, 0, 0, sharp, 0, 0); canvas.clearRect(0, 0, size[0], size[1]); }
  /** The more lines share the road, the fainter is each of them. So a single drive can be seen, and hundreds do not become a white band. */
  function dip() {
    const many = all.length, wide = (many < 6 ? 2 : many < 40 ? 1.4 : 1.1) * (view === "tall" ? .8 : 1), strong = fit(.5 * ROAD * scale / (many * wide), .1, .92);
    below.globalCompositeOperation = "lighter";
    below.lineJoin = "round";
    below.lineWidth = wide;
    below.strokeStyle = `rgb(255 255 255 / ${strong.toFixed(3)})`;
    below.fillStyle = `rgb(255 255 255 / ${Math.min(strong * 1.2, .9).toFixed(3)})`;
  }
  function put(line: Line, from: number, to: number) { below.beginPath(); trace(below, line, from, to); below.stroke(); pools(below, line, from, to); }
  function whole() { wipe(below); dip(); for (const line of all) put(line, 0, line.drive.count - 1); }

  // ---------------------------------------------------------------- what moves

  const movers = new Set<(time: number, passed: number) => boolean>();
  let looping = 0, last = 0;
  function move(mover: (time: number, passed: number) => boolean) { movers.add(mover); if (!looping) { last = performance.now(); looping = requestAnimationFrame(frame); } }
  function frame(time: number) {
    const passed = Math.min(Math.max(time - last, 0), 250);
    last = time;
    for (const mover of movers) if (!mover(time, passed)) movers.delete(mover);
    paint();
    looping = movers.size ? requestAnimationFrame(frame) : 0;
  }
  const STRONG = [[7, "rgb(9 25 66 / .5)"], [2.5, "#ffffff"]] as const;
  function strong(line: Line, head = line.drive.count - 1) {
    above.lineJoin = above.lineCap = "round";
    for (const [width, color] of STRONG) {
      above.lineWidth = width * (view === "tall" ? .8 : 1);
      above.strokeStyle = color;
      above.beginPath();
      trace(above, line, 0, Math.min(Math.round(head), line.drive.count - 1) - 1);
      reach(line, head, above);
      above.stroke();
    }
    above.fillStyle = "#ffffff";
    pools(above, line, 0, Math.floor(head));
  }
  /** Whoever only read has a dashed line, along the road to the last place of the story that they saw. */
  function dashes(meters: number) {
    const road = roadOn(view), [endX, endY] = spotOn(road, meters);
    above.setLineDash([1, 6]);
    above.lineWidth = 2;
    above.lineCap = "round";
    above.strokeStyle = "#ffffff";
    above.beginPath();
    for (let i = 0; i * STEP < meters; i++) above.lineTo(x(road, i), y(road, i));
    above.lineTo(middle[0] + endX * scale, middle[1] + endY * scale);
    above.stroke();
    above.setLineDash([]);
  }
  function paint() {
    if (!seen) return;
    wipe(above);
    for (const { line, head } of lives) if (line && single?.line.visit.key !== line.visit.key) strong(line, head);
    if (meant) strong(meant);
    above.fillStyle = "#ffffff";
    for (const [px, py] of tips) { above.beginPath(); above.arc(px, py, 2.4, 0, 7); above.fill(); }
    if (read) dashes(read);
    if (!single) return;
    strong(single.line, single.head);
    if (single.line.visit.here) return;
    const [px, py] = reach(single.line, single.head);
    above.beginPath(); above.arc(px, py, 4.5, 0, 7); above.fill();
    above.lineWidth = 1; above.strokeStyle = "#ffffff";
    above.beginPath(); above.arc(px, py, 11, 0, 7); above.stroke();
  }

  /** The lines are drawn while one looks, each from its start on. starts: when each of them begins, in milliseconds. */
  let drawing: ((time: number) => boolean) | null = null, afresh = () => {}; // afresh: what is there already is drawn once more, because the paper has another size now
  function draw(starts: number[], stroke: number, each?: (passed: number) => void, after?: () => void) {
    if (drawing) movers.delete(drawing);
    const list = [...all], done = list.map(() => -1), end = Math.max(...starts, 0) + stroke;
    let start = 0;
    afresh = () => { wipe(below); dip(); done.fill(-1); for (const line of list) line.at = line.drive.on(view); };
    afresh();
    drawing = time => {
      start ||= time;
      const passed = time - start;
      tips = [];
      list.forEach((line, i) => {
        const share = (passed - starts[i]) / stroke, to = line.drive.count - 1;
        if (share < 0 || done[i] === to) return;
        const head = slow(Math.min(share, 1)) * to, now = Math.floor(head);
        if (now > done[i]) { put(line, done[i] + 1, now); done[i] = now; }
        if (share < 1 && each) tips.push(reach(line, head));
      });
      each?.(passed);
      if (passed < end) return true;
      tips = [];
      drawing = null;
      whole();
      after?.();
      return false;
    };
    move(drawing);
  }
  function stopDrawing() { if (!drawing) return; movers.delete(drawing); drawing = null; tips = []; whole(); paint(); }

  // ---------------------------------------------------------------- pointing at a line

  function index() {
    cells = new Map();
    all.forEach(({ drive, at }, k) => {
      for (let i = 0; i < drive.count; i++) {
        const cell = Math.floor(x(at, i) / CELL) * 4096 + Math.floor(y(at, i) / CELL), found = cells!.get(cell);
        if (found) { if (found.at(-1) !== k) found.push(k); } else cells!.set(cell, [k]);
      }
    });
  }
  /** The line under this spot. Where many lie on one another it is the newest. */
  function lineAt(px: number, py: number): Line | null {
    if (!cells) index();
    const found = new Set<number>(), far = Math.ceil(Math.max(NEAR, scale * 1.6) / CELL);
    for (let i = -far; i <= far; i++) for (let k = -far; k <= far; k++) for (const line of cells!.get((Math.floor(px / CELL) + i) * 4096 + Math.floor(py / CELL) + k) ?? []) found.add(line);
    let best: Line | null = null, away = NEAR ** 2;
    for (const k of [...found].sort((a, b) => a - b)) {
      const { at, drive } = all[k];
      for (let i = 1; i < drive.count; i++) {
        if (drive.cut[i]) continue;
        const ax = x(at, i - 1), ay = y(at, i - 1), dx = x(at, i) - ax, dy = y(at, i) - ay, t = fit(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = (ax + dx * t - px) ** 2 + (ay + dy * t - py) ** 2;
        if (d < away - 2) [best, away] = [all[k], d];
      }
    }
    return best;
  }
  /** Shows a line strong and says whose it is, at a spot of the sheet. */
  function mean(visit: Visit | null, px = 0, py = 0) {
    const line = visit?.drive ? meant?.visit.key === visit.key ? meant : lineOf(visit) : null;
    if (line !== meant) { meant = line; paint(); }
    root.toggleAttribute("data-meant", !!visit);
    tip.hidden = !visit;
    if (!visit) return;
    tip.replaceChildren(...tipOf(visit));
    const right = px > size[0] / 2;
    tip.style.transform = `translate(${Math.round(px + (right ? -18 : 18))}px, ${Math.round(py)}px) translate(${right ? "-100%" : "0"}, -50%)`;
  }
  const spot = ({ clientX, clientY }: MouseEvent) => { const box = root.getBoundingClientRect(); return [clientX - box.left, clientY - box.top] as const; };
  over.addEventListener("pointermove", event => { if (event.pointerType === "mouse" && !single && !drawing) { const at = spot(event); mean(lineAt(...at)?.visit ?? null, ...at); } });
  over.addEventListener("pointerleave", () => mean(null));
  over.addEventListener("click", event => {
    if (single) { toggle(); return; }
    const line = !drawing && lineAt(...spot(event));
    if (line) { mean(null); open(line.visit); }
  });

  // ---------------------------------------------------------------- who is here right now

  function place(live: Live) {
    const { visit, line, head, mark, words } = live, [px, py] = line ? reach(line, head) : spotOn(roadOn(view), visit.trip?.side === "story" ? placeOfReader(visit.trip.read ?? 0) : stops[0].s).map((meters, i) => middle[i] + meters * scale);
    mark.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    const right = size[0] - px, left = right < ROOM * letters() && px > right;
    mark.toggleAttribute("data-left", left);
    mark.style.setProperty("--room", `${Math.round((left ? px : right) - 26)}px`);
    const said = where(visit, line ? head : undefined);
    if (words.textContent !== said) { words.textContent = said; moved(); }
  }
  /** Those who are here drive on as they did, a little later. */
  let driving: ((time: number, passed: number) => boolean) | null = null;
  function drivers(_: number, passed: number) {
    for (const live of lives) {
      if (!live.line) continue;
      const { time, count } = live.line.drive, end = time[count - 1], behind = end - live.seconds;
      if (behind <= 0) continue;
      live.seconds = Math.min(live.seconds + passed / 1e3 * (behind > LAG * 1.6 ? 4 : 1), end);
      live.head = headAt(time, live.seconds, live.head);
      place(live);
      if (single?.line.visit.key === live.visit.key) { single.head = live.head; single.told(live.head, true); }
    }
    return lives.some(({ line, seconds }) => line && seconds < line.drive.time[line.drive.count - 1]) || (driving = null, false);
  }
  function setLives(visits: Visit[]) {
    lives = visits.map(visit => {
      const before = lives.find(live => live.visit.key === visit.key), line = visit.drive && isDriving(visit) ? lineOf(visit) : null, end = line ? line.drive.time[line.drive.count - 1] : 0;
      if (before) {
        const seconds = before.line ? before.seconds : 0; // whoever has only just begun to drive starts at the beginning
        Object.assign(before, { visit, line, seconds, head: line ? headAt(line.drive.time, seconds) : 0 });
        place(before);
        return before;
      }
      const words = el("span.where"), mark = el("button.mark-here", { type: "button", "data-still": !line, onclick: () => open(live.visit) }, el("i"), el("span", null, el("b", null, nameOf(name(visit))), words)), seconds = Math.max(end - LAG, 0), live: Live = { visit, line, seconds, head: line ? headAt(line.drive.time, seconds) : 0, mark, words };
      place(live);
      return live;
    });
    for (const { mark, line, visit } of lives) { mark.toggleAttribute("data-still", !line); mark.toggleAttribute("data-open", visit.key === shows); }
    marks.replaceChildren(...lives.map(({ mark }) => mark));
    root.toggleAttribute("data-live", lives.length > 0);
    if (!driving && lives.some(({ line }) => line)) move(driving = drivers);
  }

  // ---------------------------------------------------------------- one drive again

  function again(one: Single) {
    move((_, passed) => {
      if (single !== one || !one.runs) return false;
      const { played, count } = one.line.drive;
      one.seconds += passed / 1e3 * one.pace;
      one.head = headAt(played, one.seconds, one.head);
      one.runs = one.head < count - 1;
      one.told(one.head, one.runs);
      return one.runs;
    });
  }
  function toggle() {
    if (!single || single.line.visit.here) return;
    if (single.head >= single.line.drive.count - 1) Object.assign(single, { head: 0, seconds: 0 });
    single.runs = !single.runs;
    single.told(single.head, single.runs);
    if (single.runs) again(single);
  }

  // ---------------------------------------------------------------- the size

  function measure() {
    const box = root.getBoundingClientRect(), up = root.scrollTop;
    view = drawings.tall.getBoundingClientRect().width ? "tall" : "wide";
    const free = drawings[view].getBoundingClientRect(), { wide, high } = VIEWS[view];
    scale = Math.min(free.width / wide, free.height / high);
    middle = [free.left - box.left + free.width / 2, free.top - box.top + up + free.height / 2];
    size = [box.width, box.height];
    sharp = Math.min(devicePixelRatio || 1, 2.5);
    for (const canvas of [lines, over]) { canvas.width = Math.round(size[0] * sharp); canvas.height = Math.round(size[1] * sharp); }
    all = all.map(({ visit }) => lineOf(visit));
    cells = null;
    if (single) single.line = lineOf(single.line.visit);
    for (const live of lives) { if (live.line) live.line = lineOf(live.visit); place(live); }
  }
  const watch = new ResizeObserver(() => { if (!size[0] || !root.clientWidth) return; measure(); if (drawing) { afresh(); drawing(last); } else whole(); paint(); });
  watch.observe(root);
  watch.observe(find(".free", root));
  new IntersectionObserver(([{ isIntersecting }]) => { seen = isIntersecting; if (seen) paint(); }).observe(root);

  /** Goes to a place in the drive and stays there. */
  function seek(head: number) {
    if (!single || single.line.visit.here) return;
    Object.assign(single, { head, seconds: between(single.line.drive.played, head), runs: false });
    single.told(head, false);
    paint();
  }

  return {
    /** visits: those that are looked at, newest first. live: who is here. */
    show(visits: Visit[], live: Visit[]) {
      if (!size[0]) measure();
      const before = new Set(all.map(({ visit }) => visit.key)), here = new Set(live.filter(isDriving).map(({ key }) => key)), now = visits.filter(({ drive, key }) => drive && !here.has(key));
      const stays = now.filter(({ key }) => before.has(key)).length;
      all = now.map(lineOf);
      cells = null;
      setLives(live);
      if (stays === before.size && before.size && now.length - stays < 4) { if (now.length !== stays && !drawing) whole(); }
      else if (still()) { stopDrawing(); whole(); }
      else draw(all.map(() => 0), before.size ? GROW * .6 : GROW);
      paint();
    },
    /** The whole time once more, in a few seconds. told: how much of it has passed, 0 to 1. */
    film(from: number, to: number, told: (share: number) => void, after: () => void) {
      const starts = all.map(({ visit }) => Math.max((visit.ts - from) / (to - from), 0) * FILM);
      draw(starts, still() ? 1 : STROKE, passed => told(Math.min(passed / FILM, 1)), after);
    },
    stopFilm: stopDrawing,
    /** Shows one drive alone, and drives it again. told: where it is, for every picture. */
    one(visit: Visit | null, told: (head: number, runs: boolean) => void = () => {}) {
      stopDrawing();
      mean(null);
      single = null;
      shows = visit?.key ?? null;
      read = visit?.kind === "read" && !visit.here ? placeOfReader(visit.trip!.read!) : 0;
      for (const { mark, visit: who } of lives) mark.toggleAttribute("data-open", who.key === shows);
      if (visit?.drive) {
        const live = lives.find(live => live.visit.key === visit.key && live.line), { played, count } = visit.drive, long = played[count - 1], end = count - 1;
        single = { line: lineOf(visit), head: live ? live.head : still() ? end : 0, seconds: 0, pace: long / fit(long / 20, 2.6, 9), runs: !live && !still(), told };
        told(single.head, single.runs);
        if (single.runs) again(single);
      }
      paint();
    },
    toggle,
    seek,
    mean,
    /** How far the mark of somebody has come. */
    headOf: (visit: Visit) => lives.find(live => live.visit.key === visit.key && live.line)?.head,
    spotOf(visit: Visit, head: number): [number, number] { return reach(lineOf(visit), head); },
    width: () => size[0],
  };
}
