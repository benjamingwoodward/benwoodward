// The paper with its squares. Where the bolt strikes, a wave runs through it.
import { ctx, eye, lens, put, X, Y } from './pen.js';
import { LANDS } from './times.js';

const SQUARE = 22, CHALK = '207,227,255';              // as --grid and --chalk in styles/base.css
const { ceil, cos, exp, floor, max, min, sqrt } = Math;

/** The wave: how high the paper stands at a point. Set up once per picture with ripple(). */
let ring = 0, high = 0, broad = 60, from = [0, 0];
export function ripple(t, strike, size) {
  const since = t - LANDS;
  from = strike; broad = 46 * size; ring = since * 1500 * size;
  high = since <= 0 ? 0 : 26 * size * min(since / .06, 1) * max(1 - since / 1.05, 0) ** 1.4;
}
export function lift(x, y) {
  if (high < .05) return 0;
  const d = (ring - Math.hypot(x - from[0], y - from[1])) / broad;
  return d < -2.4 || d > 5 ? 0 : high * cos(d * 1.25) * exp(-(d > 0 ? d * .75 : d * d));
}

/** The color of lines that get lost in the distance. */
export function haze() {
  const { x, y, z, ahead: [a, b] } = eye(), flat = Math.hypot(a, b) || 1, to = far => { put(x + (flat > 1e-3 ? a / flat : 0) * far, y + (flat > 1e-3 ? b / flat : -1) * far, 0); return Y; };
  const last = sqrt(lens * z * SQUARE / 2.4), y0 = to(last), y1 = to(last * .3);
  if (!(y1 - y0 > 1) || y1 < 0) return `rgb(${CHALK})`;
  const color = ctx.createLinearGradient(0, y0, 0, y1);
  for (const s of [0, .25, .5, .75, 1]) color.addColorStop(s, `rgba(${CHALK},${(s * s * (3 - 2 * s)).toFixed(3)})`);
  return color;
}

/** Draws the squares. strong: how well they can be seen. fast: how many squares go by in one picture: then those across the way cannot be told apart. */
export function squares(size, strong, fast) {
  const { x, y, z, ahead, right, up, cx, cy } = eye(), last = sqrt(lens * z * SQUARE / 2.4), [w, h] = size;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [px, py] of [[0, 0], [w, 0], [0, h], [w, h]]) {
    const u = (px - cx) / lens, v = (cy - py) / lens, way = [0, 1, 2].map(i => ahead[i] + right[i] * u + up[i] * v), most = last / (Math.hypot(way[0], way[1]) || 1), far = way[2] < 0 ? min(z / -way[2], most) : most;
    const a = x + way[0] * far, b = y + way[1] * far;
    x0 = min(x0, a); x1 = max(x1, a); y0 = min(y0, b); y1 = max(y1, b);
  }
  ctx.strokeStyle = haze(); ctx.lineWidth = 1;
  const waves = high > .05, near = 6;
  for (const across of [0, 1]) {
    const [a0, a1, b0, b1] = across ? [x0, x1, y0, y1] : [y0, y1, x0, x1];
    ctx.globalAlpha = strong * (across ? 1 / (1 + 5 * fast * fast) : 1);
    ctx.beginPath();
    for (let i = floor(a0 / SQUARE); i <= ceil(a1 / SQUARE); i++) {
      const at = i * SQUARE + .5, point = across ? b => put(at, b, waves ? lift(at, b) : 0) : b => put(b, at, waves ? lift(b, at) : 0);
      if (waves) {
        let on = false;
        for (let b = floor(b0 / SQUARE) * SQUARE; b <= b1 + SQUARE; b += SQUARE) { if (point(b)) { if (on) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); on = true; } else on = false; }
        continue;
      }
      // only the part in front of the eye
      const slope = across ? ahead[1] : ahead[0], base = (across ? (at - x) * ahead[0] : (at - y) * ahead[1]) - z * ahead[2] - (across ? y : x) * slope - near;
      let from = b0, to = b1;
      if (slope > 1e-6) from = max(from, -base / slope + 1e-3); else if (slope < -1e-6) to = min(to, -base / slope - 1e-3); else if (base < 0) continue;
      if (to <= from) continue;
      point(from); ctx.moveTo(X, Y); point(to); ctx.lineTo(X, Y);
    }
    ctx.stroke();
  }
}
