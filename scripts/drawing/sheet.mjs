// One sheet of the drawing: all lines of the island as they are seen from one side, for draw-island.mjs.
// How wide and how strong a line is, and how far it may lie behind something, follows the same rules as in src/world/look/drawing/ribbons.js.
import { beside } from '../../src/world/look/drawing/plan.js';
import { AFLOAT } from '../../src/world/look/drawing/sheet.js';
import { KIND } from '../../src/world/look/drawing/table.js';
import { story } from '../../src/world/story.js';
import { AWAY, eyeOf, onPaper } from '../../src/world/ui/air.js';
import { deci, inOrder, join, lengthOf, outline, range, simplify, write } from './paper.mjs';

/**
 * The part of each view that is drawn: enough for all windows of that shape. fine: pixels per meter, for finding out what is hidden.
 * slack, short: how far a line may be off, and how long it has to be, in meters. notes: is there room for them, and for the dots of an axis?
 * px: how large a meter is on a usual screen from a distance of one meter, in thousandths of its height, or of its width where that is less. What is too small there is left out.
 */
const SHEETS = {
  wide: { left: -150, top: -78, width: 300, height: 160, fine: 12, slack: .08, short: .5, px: 2459, notes: true },
  tall: { left: -92, top: -128, width: 184, height: 262, fine: 9, slack: .18, short: .8, px: 1664, notes: false },
};
/** How many times farther than usual a line may be off, because it is faint, or long and soft, or because there are many of its kind. */
const LOOSE = { grid: 2, heights: 2, sea: 2, crowns: 1.4 };
const GROUND = { grid: [.5, .28], heights: [.7, .45] };             // width and strength of the lines that the land itself has, see sheet.js
const STEP = 3;                                        // meters of road between two points of its middle line
const SAMPLE = .2, GAP = .5, JOIN = .16;               // meters: how often a line is asked whether it is hidden, how much of it may be hidden without a break, and how close two ends are one
const FEW = 3;                                         // so many of the 8 pixels around a point have to be free, if the one under it is not
const STEPS = .15;                                     // how finely the strength of lines is told apart
const DASH = 3.4, DASHES = [[-.2, .5], [.62, .67]];    // meters from one dash of an axis to the next, and the parts of that which are drawn
const GLASS = [8, 64], [HARDLY, FULLY] = [.15, .85];   // at how many times how many points a window is asked whether it is hidden: at first, and where only a part is. Shares that count as none and as all

const mix = (a, b, t) => a + (b - a) * t, smooth = (from, to, v) => { const t = Math.min(Math.max((v - from) / (to - from), 0), 1); return t * t * (3 - 2 * t); };
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The dashes of an axis, each of them a line of its own. dots: also those between them. */
function dashesOf(points, dots) {
  const ways = points.map(() => 0);
  for (let i = 1; i < points.length; i++) ways[i] = ways[i - 1] + Math.hypot(...minus(points[i], points[i - 1]));
  const at = way => { const i = Math.max(ways.findIndex(w => w >= way), 1); return points[i].map((v, k) => mix(points[i - 1][k], v, (way - ways[i - 1]) / (ways[i] - ways[i - 1] || 1))); }, end = ways.at(-1);
  return range(0, end + DASH, DASH).flatMap(start => DASHES.slice(0, dots ? 2 : 1).map(share => share.map(s => Math.min(Math.max(start + s * DASH, 0), end)))).filter(([a, b]) => b > a)
    .map(([a, b]) => [at(a), ...points.filter((_, i) => ways[i] > a && ways[i] < b), at(b)]);
}

/** things, lines: see draw-island.mjs. windows: from places.json. Returns { ground, lines, map } as it is stored for the page. */
export function drawSheet(name, view, { ground, things, lines, windows }) {
  const { left, top, width, height, fine, slack, short, px, notes } = SHEETS[name], W = width * fine, H = height * fine;
  const { look, up, ahead } = eyeOf(view), eye = look.map((v, k) => v - ahead[k] * AWAY), down = -ahead[1], put = p => onPaper(p, view), onSheet = ([x, y]) => [x / fine + left, y / fine + top];

  // ---- the picture: how far away everything is, and which thing is seen. Where there is nothing, there is water
  const water = Float32Array.from({ length: H }, (_, row) => { const fall = ahead[1] - up[1] * (row / fine + top) / AWAY; return fall < 0 ? -eye[1] / fall : Infinity; });
  const depth = Float32Array.from({ length: W * H }, (_, i) => water[Math.floor(i / W)]), seen = new Uint16Array(W * H);
  /** a, b, c: points on paper, see onPaper. */
  function fill([a, b, c], id) {
    const [ax, ay, bx, by, cx, cy] = [a, b, c].flatMap(([x, y]) => [(x - left) * fine, (y - top) * fine]), area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (!area) return;
    const x0 = Math.max(Math.floor(Math.min(ax, bx, cx)), 0), x1 = Math.min(Math.ceil(Math.max(ax, bx, cx)), W - 1), y0 = Math.max(Math.floor(Math.min(ay, by, cy)), 0), y1 = Math.min(Math.ceil(Math.max(ay, by, cy)), H - 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area, v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
      if (u < -.01 || v < -.01 || u + v > 1.01) continue;
      const far = u * a[2] + v * b[2] + (1 - u - v) * c[2], i = y * W + x;
      if (far < depth[i]) { depth[i] = far; seen[i] = id; }
    }
  }
  /** Trees and letters stand upright on the sheet. A trunk rises toward the eye, and a crown is round. closer: how much closer to the eye they are still. */
  const upright = (at, middle, closer = 0) => { const [x, y, far] = put(at); return ([a, b]) => [x + a * AWAY / far, y - b * AWAY / far, far - (middle ? b * 1.12 * down + middle * .6 + .5 : 0) - closer]; };
  things.forEach(({ land, position, index, crown, at, high }, id) => {
    if (crown) { const put = upright(at, high * .45), points = crown.map(put), middle = put([0, high * .45]); points.forEach((p, i) => fill([middle, points.at(i - 1), p], id)); return; }
    const corners = range(0, position.length - 3, 3).map(i => put(position.subarray(i, i + 3)));
    for (let i = 0; i < index.length; i += 3) {
      const ends = [index[i], index[i + 1], index[i + 2]], afloat = !land && ends.every(k => position[k * 3 + 1] < AFLOAT);
      fill(ends.map(k => corners[k]), afloat ? things.length : id);
    }
  });
  /** Is something in front of this point on paper? closer: how many meters it is moved toward the eye, so that a line lies on top of its own surface. */
  function hidden([x, y, far], closer) {
    const column = Math.round((x - left) * fine), row = Math.round((y - top) * fine), free = i => far - closer <= depth[row * W + column + i];
    if (!(column > 0 && row > 0 && column < W - 1 && row < H - 1)) return true;
    return !free(0) && [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1].filter(free).length < FEW;
  }
  /** The parts of a line on paper that can be seen. */
  function visible(points, closer) {
    const parts = [];
    let part = null, lost = [];
    points.forEach((a, i) => {
      const b = points[i + 1], count = b ? Math.max(Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / SAMPLE), 1) : 1;
      for (let k = 0; k < count; k++) {
        const p = b ? a.map((v, q) => mix(v, b[q], k / count)) : a;
        if (hidden(p, closer)) { lost.push(p); if (lost.length * SAMPLE > GAP) part = null; continue; }
        if (part) part.push(...lost, p); else parts.push(part = [p]);
        lost = [];
      }
    });
    return parts.filter(({ length }) => length > 1);
  }

  // ---- the lines, in groups of the same width and strength
  const groups = new Map();
  function keep(part, width, strong, parts) {
    const style = [part, +width.toFixed(1), Math.min(+(Math.round(strong / STEPS) * STEPS).toFixed(2), 1)], key = style.join();
    if (!groups.has(key)) groups.set(key, [...style, []]);
    groups.get(key)[3].push(...parts);
  }
  for (const { part, kind, weight, reach, left: l, right: r, points, at, pen, middle } of lines) {
    if (part in GROUND) { keep(part, ...GROUND[part], visible(points.map(put), .6)); continue; }
    const toEye = minus(eye, at ?? points[0]), large = reach * px / Math.hypot(...toEye);
    if (large * 1.6 <= 1 || !notes && ['note', 'letters'].includes(part)) continue;
    if (at) { keep(part, 1, (.35 + .6 * weight) * smooth(1, 1.7, large), visible(pen.map(upright(at, middle, .1)), middle ? 0 : 6)); continue; }
    const solid = [KIND.edge, KIND.soft].includes(kind), firm = smooth(.30, .46, weight);
    let width = mix(.8, 1.6, firm), strong = mix(2 * weight, 1, firm), outer = false;
    if (solid) {                                       // it lies between two faces, and is an outline where only one of them looks at the eye
      const sides = [dot(l, toEye), dot(r, toEye)];
      outer = Math.min(...sides) <= 0;
      if (Math.max(...sides) <= 0 || kind === KIND.soft && !outer) continue;
      [width, strong] = kind === KIND.soft ? [mix(.8, 1.2, weight), mix(.6, 1, weight)] : outer ? [1.2, 1] : [.8, .78];
    }
    strong *= smooth(1, 1.7, large * (outer ? 1.6 : 1));
    if (strong > .1) for (const line of kind === KIND.axis ? dashesOf(points, notes) : [points]) keep(part === 'outlines' && !outer ? 'folds' : part, width, strong, visible(line.map(put), solid ? .7 : 1.25));
  }
  const leastOf = part => ({ letters: 0, middle: 0, grid: 3 * short })[part] ?? short;
  const drawn = [...groups.values()].map(([part, width, strong, parts]) => [part, width, strong, write(inOrder(join(parts, JOIN).filter(line => lengthOf(line) > leastOf(part)).map(line => simplify(line, slack * (LOOSE[part] ?? 1)))))]);

  // ---- windows with light behind them. A tree or an arch may stand in front of a part of them
  const lights = [];
  for (const { at, r, u, w, h, room, lit, seed } of windows) {
    if (dot(cross(r, u), ahead) > -.12 || room === 'dark' || seed > lit) continue;
    const spot = (x, y) => put(at.map((v, k) => v + r[k] * w * (x - .5) + u[k] * h * (y - .5))), corners = [spot(0, 0), spot(1, 0), spot(1, 1), spot(0, 1)];
    const free = count => range(.5 / count, 1, 1 / count).flatMap(x => range(.5 / count, 1, 1 / count).map(y => spot(x, y))).filter(p => !hidden(p, .4)), share = free(GLASS[0]).length / GLASS[0] ** 2;
    if (share > FULLY) lights.push(corners);
    if (share < HARDLY || share > FULLY) continue;
    const pixel = ([x, y]) => [Math.round((x - left) * fine), Math.round((y - top) * fine)], [xs, ys] = [0, 1].map(k => corners.map(p => pixel(p)[k])), x0 = Math.min(...xs), y0 = Math.min(...ys), wide = Math.max(...xs) - x0 + 1;
    const bright = new Set(free(GLASS[1]).map(pixel).map(([x, y]) => (y - y0) * wide + x - x0));
    lights.push(...outline(i => bright.has(i), wide, Math.max(...ys) - y0 + 1, slack * fine, 1).map(ring => ring.map(([x, y]) => onSheet([x + x0, y + y0]))));
  }
  lights.sort(([a], [b]) => a[0] - b[0]);

  // ---- the land, and the buildings of each chapter, as closed shapes
  const shapeOf = (belongs, slack) => write(outline(i => depth[i] < water[Math.floor(i / W)] - 1e-3 && !!things[seen[i]] && belongs(things[seen[i]]), W, H, slack * fine).map(ring => ring.map(onSheet)));
  const buildings = Object.fromEntries(story.map(({ id }) => [id, shapeOf(({ chapter }) => chapter === id, slack * 2.5)]).filter(([, shape]) => shape));

  // ---- for the map: the middle of the road, a point every few meters, and the surface of the road as far as it can be seen
  const { road, length } = ground.info, last = road.length - 1, onRoad = (i, side = 0) => put(beside(road, i, side * road[i][3], ground)), surface = [];
  const way = range(0, length + STEP - .01, STEP).map(s => deci(onRoad(Math.min(Math.round(s / length * last), last))).join(' ')).join(' ');
  let run = null;
  road.forEach((_, i) => { if (hidden(onRoad(i), .8)) run = null; else { if (!run) surface.push(run = [[], []]); run[0].push(onRoad(i, -1)); run[1].push(onRoad(i, 1)); } });
  return {
    ground: shapeOf(({ crown }) => !crown, slack * 2.2), lines: [...drawn, ['windows', 0, 1, write(lights)]].filter(([, , , path]) => path),
    map: { way, surface: write(surface.filter(([a]) => a.length > 1).map(sides => { const [a, b] = sides.map(side => simplify(side, slack * 1.5)); return [...a, ...b.reverse()]; })), buildings },
  };
}
