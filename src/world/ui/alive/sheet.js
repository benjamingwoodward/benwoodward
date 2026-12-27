// The paper: its squares, the wave that runs through it when the bolt strikes, and what lies on it and goes by.
import { CHALK, K, X, Y, band, chance, ctx, eye, fill, lens, line, put } from './pen.js';
import { LANDS } from './times.js';

const SQUARE = 22;                                     // as --grid in styles/base.css
const { ceil, cos, exp, floor, hypot, max, min, sqrt } = Math;

let ring = 0, high = 0, broad = 60, from = [0, 0], page = [0, 0];
/** Once for every picture: where the wave is now. size: 1 in a large window. */
export function ripple(t, strike, size) {
  const since = t - LANDS;
  from = strike; broad = 50 * size; ring = since * 1500 * size;
  high = since <= 0 ? 0 : 34 * size * min(since / .06, 1) * max(1 - since / 1.1, 0) ** 1.4;
}
/** How high the paper stands at a point. */
export function lift(x, y) {
  if (high < .05) return 0;
  const d = (ring - hypot(x - from[0], y - from[1])) / broad;
  return d < -2.4 || d > 5 ? 0 : high * cos(d * 1.25) * exp(-(d > 0 ? d * .75 : d * d));
}

/** How far away the squares are too small to be seen. */
const last = () => sqrt(lens * eye().z * SQUARE / 2.4);
/** Where on the page the distance is in which things get lost: from where on nothing can be seen any more, and from where on all of it. Nothing if the eye does not look that far. */
function distance() {
  const { x, y, ahead: [a, b] } = eye(), d = hypot(a, b), [u, v] = d > 1e-3 ? [a / d, b / d] : [0, -1], to = far => { put(x + u * far, y + v * far, 0); return Y; }, far = last(), y0 = to(far), y1 = to(far * .3);
  return y1 - y0 > 1 && y1 >= 0 && [y0, y1];
}
function between([y0, y1], rgb, seen) {
  const color = ctx.createLinearGradient(0, y0, 0, y1);
  for (const s of [0, .25, .5, .75, 1]) color.addColorStop(s, `rgba(${rgb},${seen(s * s * (3 - 2 * s)).toFixed(3)})`);
  return color;
}
/** A color, that of the chalk if no other is given, which gets lost in the distance. */
export function haze(rgb = '207,227,255') { const far = distance(); return far ? between(far, rgb, s => s) : `rgb(${rgb})`; }

/** Adds the lines of the squares between a and b that go down the sheet (or across it) to the path, as far as they are in front of the eye. */
function grid(down, a, b, start, end, each = 1) {
  const { x, y, z, ahead, near } = eye(), waves = high > .05, slope = ahead[+down], point = (at, w) => down ? put(at, w, waves ? lift(at, w) : 0) : put(w, at, waves ? lift(w, at) : 0);
  for (let i = ceil(a / SQUARE / each) * each; i * SQUARE < b; i += each) {
    const at = i * SQUARE + .5, base = (down ? (at - x) * ahead[0] : (at - y) * ahead[1]) - z * ahead[2] - (down ? y : x) * slope - near;
    let from = start, to = end;
    if (slope > 1e-6) from = max(from, .1 - base / slope); else if (slope < -1e-6) to = min(to, -.1 - base / slope); else if (base < 0) continue;
    if (to <= from) continue;
    point(at, from); const x0 = X, y0 = Y; point(at, to);
    const room = waves ? 150 : 2;                      // most lines are beside the page: they are left out
    if (max(x0, X) < -room || min(x0, X) > page[0] + room || max(y0, Y) < -room || min(y0, Y) > page[1] + room) continue;
    ctx.moveTo(x0, y0);
    if (waves) for (let w = ceil(from / SQUARE + .01) * SQUARE; w < to; w += SQUARE) { point(at, w); ctx.lineTo(X, Y); }
    point(at, to); ctx.lineTo(X, Y);
  }
}
/** Draws the squares on the empty page. strong: how well they can be seen. fast: how many of them go by in one picture. Then nobody can tell those across the way apart. */
export function squares([w, h], strong, fast) {
  page = [w, h];
  const { x, y, z, ahead, right, up, cx, cy } = eye(), far = last(), xs = [], ys = [];
  for (const [px, py] of [[0, 0], [w, 0], [0, h], [w, h]]) {
    const u = (px - cx) / lens, v = (cy - py) / lens, way = [0, 1, 2].map(i => ahead[i] + right[i] * u + up[i] * v), most = .85 * far / (hypot(way[0], way[1]) || 1), d = way[2] < 0 ? min(z / -way[2], most) : most;
    xs.push(x + way[0] * d); ys.push(y + way[1] * d);
  }
  const [x0, x1, y0, y1] = [min(...xs) - SQUARE, max(...xs) + SQUARE, min(...ys) - SQUARE, max(...ys) + SQUARE];
  ctx.strokeStyle = CHALK; ctx.lineWidth = 1;
  for (const down of [false, true]) {
    ctx.globalAlpha = strong * (down ? 1 / (1 + 5 * fast * fast) : 1 + .4 * min(fast, 1));
    ctx.beginPath(); if (down) grid(true, x0, x1, y0, y1); else grid(false, y0, y1, x0, x1); ctx.stroke();
  }
  // they get lost in the distance, too. So many lines with haze() as their color would take nine times as long as this
  const lost = distance();
  if (lost) { ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 1; ctx.fillStyle = between(lost, '0,0,0', s => 1 - s); ctx.fillRect(0, 0, w, lost[1]); ctx.globalCompositeOperation = 'source-over'; }
}
/** The squares around a light are lit by it. */
export function lit([x, y], reach, strong) {
  if (strong < .01 || !put(x, y, 0)) return;
  const x0 = X, y0 = Y, r = reach * K;
  const color = ctx.createRadialGradient(x0, y0, 0, x0, y0, r);
  for (const s of [0, .25, .5, .75, 1]) color.addColorStop(s, `rgba(255,199,102,${((1 - s) ** 2).toFixed(3)})`);
  ctx.strokeStyle = color; ctx.lineWidth = 1.25; ctx.globalAlpha = min(strong, 1);
  ctx.beginPath(); grid(true, x - reach, x + reach, y - reach, y + reach); grid(false, y - reach, y + reach, x - reach, x + reach); ctx.stroke();
}

/** Dust and fibers on the paper along the way of the bolt. What goes by quickly becomes a streak. x: where the eye looks. speed: pixels per picture. */
export function streaks(x, y, speed, strong) {
  if (strong < .01) return;
  fill(CHALK, strong, () => {
    for (let i = floor((x - 700) / 26); i < (x + 900) / 26; i++) {
      const at = (i + chance(i)) * 26, side = (chance(i + .3) - .5) * 900, long = (3 + speed) * (.5 + chance(i + .7));
      band(line([at, y + side, .5, at + long, y + side, .5]), .5 + .7 * chance(i + .1), 0, long, long / 2);
    }
  });
}
