// The hand of the opening: a camera over the sheet, and lines that are wide in front and thin far away. See index.js.
// The sheet lies flat: x goes to the right and y down, as on the page, and z stands up from it. One step is one pixel of the page.

const { abs, cos, hypot, max, min, sin, sqrt } = Math;
export const clamp = (v, a = 0, b = 1) => min(max(v, a), b);
export const mix = (a, b, t) => a + (b - a) * t;
/** How much of the time from a to b has passed, from 0 to 1. */
export const part = (t, a, b) => clamp((t - a) / (b - a));
/** Begins and ends softly. */
export const soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
/** Goes a little too far, and comes back. */
export const over = t => { t = clamp(t) - 1; return 1 + t * t * (2.9 * t + 1.9); };
/** Always the same chance for the same number, from 0 to 1. */
export const chance = n => { n = sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };

const NEAR = 6;                                        // nothing can be seen that is closer to the eye
export let ctx, lens = 900;                            // lens: how far the eye is from the page when it sees it in its real size
let cx = 0, cy = 0, ex, ey, ez, fx, fy, fz, rx, ry, ux, uy, uz;
/** The last point that was put on the page, and how large things are there. */
export let X = 0, Y = 0, K = 1;

export function paper(context, middle, far) { ctx = context; [cx, cy] = middle; lens = far; }

/** Looks at a point of the sheet, which then is in the middle. large: how large things are there. turn: from the upper edge of the sheet to the right. down: how far the eye looks down, a quarter of a circle is straight from above. */
export function look(x, y, z, large, turn, down) {
  const s = sin(turn), c = cos(turn), flat = cos(down), steep = sin(down), away = lens / large;
  fx = s * flat; fy = -c * flat; fz = -steep; rx = c; ry = s; ux = s * steep; uy = -c * steep; uz = flat;
  ex = x - fx * away; ey = y - fy * away; ez = z - fz * away;
}
/** Where a point is on the page: X, Y, and K. Returns whether it is in front of the eye. */
export function put(x, y, z) {
  x -= ex; y -= ey; z -= ez;
  const far = x * fx + y * fy + z * fz, k = lens / max(far, NEAR);
  X = cx + (x * rx + y * ry) * k; Y = cy - (x * ux + y * uy + z * uz) * k; K = k;
  return far > NEAR;
}
/** The eye itself, and where it looks on the ground. */
export const eye = () => ({ x: ex, y: ey, z: ez, ahead: [fx, fy, fz], right: [rx, ry, 0], up: [ux, uy, uz], cx, cy });

// ---------------------------------------------------------------- lines

/** A line that knows how long it is: points as x, y and z in turn, and for each of them how far it is from the beginning. */
export function line(points) {
  const p = Float32Array.from(points), way = new Float32Array(p.length / 3);
  for (let i = 1; i < way.length; i++) way[i] = way[i - 1] + hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2], p[i * 3 + 2] - p[i * 3 - 1]);
  return { p, way, long: way[way.length - 1] };
}

const MOST = 4096, sx = new Float32Array(MOST), sy = new Float32Array(MOST), sw = new Float32Array(MOST);
let count = 0;
/** What has been collected becomes a band and belongs to the path. */
function close() {
  if (count > 1) {
    let lx = 0, ly = 0;
    const left = [];
    for (let i = 0; i < count; i++) {
      const a = max(i - 1, 0), b = min(i + 1, count - 1);
      let dx = sx[b] - sx[a], dy = sy[b] - sy[a];
      const d = hypot(dx, dy) || 1;
      lx = -dy / d * sw[i]; ly = dx / d * sw[i];
      if (i) ctx.lineTo(sx[i] + lx, sy[i] + ly); else ctx.moveTo(sx[i] + lx, sy[i] + ly);
      left.push(sx[i] - lx, sy[i] - ly);
    }
    for (let i = left.length - 2; i >= 0; i -= 2) ctx.lineTo(left[i], left[i + 1]);
    ctx.closePath();
  }
  count = 0;
}
/** One more point of the band. */
function add(x, y, z, half) {
  if (z !== z || !put(x, y, z)) return close();
  if (count === MOST) close();
  if (count > 1) {                                     // at a sharp corner another band begins
    const ax = sx[count - 1] - sx[count - 2], ay = sy[count - 1] - sy[count - 2], bx = X - sx[count - 1], by = Y - sy[count - 1];
    if (ax * bx + ay * by < .35 * hypot(ax, ay) * hypot(bx, by)) { const [x0, y0, w0] = [sx[count - 1], sy[count - 1], sw[count - 1]]; close(); sx[0] = x0; sy[0] = y0; sw[0] = w0; count = 1; }
  }
  sx[count] = X; sy[count] = Y; sw[count++] = max(half * K, .2);
}
/** Adds a line to the path. wide: on the sheet. from, to: only this part of it. soft: over how much of it the chalk is set down and lifted. at: moves each point ([x, y, z], index). */
export function band({ p, way, long }, wide, from = 0, to = long, gentle = 0) {
  to = min(to, long);
  if (to <= from) return;
  const half = w => wide / 2 * (gentle ? mix(.35, 1, sqrt(clamp(min(w - from, to - w) / min(gentle, (to - from) / 2 + .01)))) : 1);
  const between = (i, w) => { const t = (w - way[i - 1]) / (way[i] - way[i - 1] || 1), k = i * 3; add(mix(p[k - 3], p[k], t), mix(p[k - 2], p[k + 1], t), mix(p[k - 1], p[k + 2], t), half(w)); };
  for (let i = 0, n = way.length; i < n; i++) {
    const w = way[i];
    if (i && way[i - 1] < from && w > from) between(i, from);
    if (w >= from && w <= to) add(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], half(w));
    if (w > to) { between(i, to); break; }
  }
  close();
}
/** Adds a line from points that are only made now: each(add) calls add(x, y, z, half of the width). */
export function free(each) { each(add); close(); }

/** Everything that draw() adds to the path gets one color. */
export function fill(color, strong, draw) {
  if (strong < .004) return;
  ctx.globalAlpha = min(strong, 1); ctx.fillStyle = color; ctx.beginPath(); draw(); ctx.fill();
}

let spot;
/** A soft light. */
export function glow(x, y, z, large, strong, flat = 1, color = 0) {
  if (strong < .004 || !put(x, y, z)) return;
  spot ||= ['255,199,102', '255,236,200', '150,190,255'].map(c => {
    const small = new OffscreenCanvas(128, 128), g = small.getContext('2d'), light = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 8; i++) light.addColorStop(i / 8, `rgba(${c},${((1 - i / 8) ** 2.4).toFixed(3)})`);
    g.fillStyle = light; g.fillRect(0, 0, 128, 128);
    return small;
  });
  const r = large * K;
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = min(strong, 1);
  ctx.drawImage(spot[color], X - r, Y - r * flat, 2 * r, 2 * r * flat);
  ctx.globalCompositeOperation = 'source-over';
}
