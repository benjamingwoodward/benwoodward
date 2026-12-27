// The hand of the opening: an eye over the sheet, and chalk lines that are wide in front and thin far away. See index.js.
// The sheet lies flat: x goes to the right and y down, as on the page, and z stands up from it. One step is one pixel of the page.

const { cos, floor, hypot, max, min, sin, sqrt } = Math;
export const CHALK = '#cfe3ff', WARM = '#ffc766', HOT = '#fff1d0', EMBER = '#ff8a3a', LAND = '#2a62c8', PAPER = '#122a62';          // chalk and land as in ui/drawing.css, and the paper where something covers it
export const clamp = (v, a = 0, b = 1) => min(max(v, a), b);
export const mix = (a, b, t) => a + (b - a) * t;
/** How much of the time from a to b has passed, from 0 to 1. */
export const part = (t, a, b) => clamp((t - a) / (b - a));
/** Begins and ends softly. */
export const soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
/** Begins at once and ends softly, as a hand does that knows the line. */
export const quick = t => 1 - (1 - clamp(t)) ** 2.2;
/** Goes a little too far, and comes back. */
export const over = t => { t = clamp(t) - 1; return 1 + t * t * (2.7 * t + 1.7); };
/** Any number from 0 to 1, but always the same one for the same n. */
export const chance = n => { n = sin(n * 127.1 + 311.7) * 43758.5453; return n - floor(n); };
/** From -1 to 1: goes up and down without a rule. corners: with corners, like a bolt. */
export const rough = (w, seed, corners) => { const i = floor(w), u = w - i; return mix(chance(i + seed), chance(i + 1 + seed), corners ? u : soft(u)) * 2 - 1; };

// ---------------------------------------------------------------- the eye

const NEAR = 6;                                        // nothing can be seen that is closer to it
export let ctx, lens = 900;                            // lens: how far away it is from the page when it sees it in its real size
let cx = 0, cy = 0, ex, ey, ez, fx, fy, fz, rx, ry, ux, uy, uz;
/** The last point that was put on the page, and how large things are there. */
export let X = 0, Y = 0, K = 1;

export function paper(context, middle, far) { ctx = context; [cx, cy] = middle; lens = far; }
/** Looks at a point of the sheet, which then is in the middle. large: how large things are there. turn: from the upper edge of the sheet to the right. down: how far it looks down, a quarter of a circle is straight from above. */
export function look(x, y, z, large, turn, down) {
  const s = sin(turn), c = cos(turn), flat = cos(down), steep = sin(down), away = lens / large;
  fx = s * flat; fy = -c * flat; fz = -steep; rx = c; ry = s; ux = s * steep; uy = -c * steep; uz = flat;
  ex = x - fx * away; ey = y - fy * away; ez = z - fz * away;
}
/** Finds out where a point is on the page: X, Y and K. Returns whether it is in front of the eye. */
export function put(x, y, z) {
  x -= ex; y -= ey; z -= ez;
  const far = x * fx + y * fy + z * fz, k = lens / max(far, NEAR);
  X = cx + (x * rx + y * ry) * k; Y = cy - (x * ux + y * uy + z * uz) * k; K = k;
  return far > NEAR;
}
/** Where the eye is and what its directions are, for the squares. */
export const eye = () => ({ x: ex, y: ey, z: ez, ahead: [fx, fy, fz], right: [rx, ry, 0], up: [ux, uy, uz], cx, cy, near: NEAR });

// ---------------------------------------------------------------- lines

/** A line that knows how long it is. points: x, y and z in turn. way: how far each point is from the beginning. */
export function line(points) {
  const p = Float32Array.from(points), way = new Float32Array(p.length / 3);
  for (let i = 1; i < way.length; i++) way[i] = way[i - 1] + hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2], p[i * 3 + 2] - p[i * 3 - 1]);
  return { p, way, long: way[way.length - 1] };
}
/** More points, so that no corners are left. Works for points with any number of values. */
export function curve(points, count = 6) {
  const last = points.length - 1, one = i => points[clamp(i, 0, last)];
  return points.flatMap((p, i) => i === last ? [p] : Array.from({ length: count }, (_, k) => {
    const t = k / count, [a, b, c] = [one(i - 1), one(i + 1), one(i + 2)];
    return p.map((v, n) => v + .5 * t * (b[n] - a[n] + t * (2 * a[n] - 5 * v + 4 * b[n] - c[n] + t * (3 * (v - b[n]) + c[n] - a[n]))));
  }));
}

const MOST = 4096, sx = new Float32Array(MOST), sy = new Float32Array(MOST), sw = new Float32Array(MOST), bx = new Float32Array(MOST), by = new Float32Array(MOST);
let count = 0, widest = Infinity;
/** The points so far become a band, which belongs to the path. */
function close() {
  if (count > 1) {
    for (let i = 0; i < count; i++) {
      const a = i ? i - 1 : 0, b = i < count - 1 ? i + 1 : i, dx = sx[b] - sx[a], dy = sy[b] - sy[a], d = sqrt(dx * dx + dy * dy) || 1, x = -dy / d * sw[i], y = dx / d * sw[i];
      if (i) ctx.lineTo(sx[i] + x, sy[i] + y); else ctx.moveTo(sx[i] + x, sy[i] + y);
      bx[i] = sx[i] - x; by[i] = sy[i] - y;
    }
    for (let i = count - 1; i >= 0; i--) ctx.lineTo(bx[i], by[i]);
    ctx.closePath();
  }
  count = 0;
}
function add(x, y, z, half) {
  if (!put(x, y, z)) return close();
  if (count === MOST) close();
  if (count > 1) {                                     // at a sharp corner another band begins
    const l = count - 1, ax = sx[l] - sx[l - 1], ay = sy[l] - sy[l - 1], cx = X - sx[l], cy = Y - sy[l];
    if (ax * cx + ay * cy < .3 * sqrt((ax * ax + ay * ay) * (cx * cx + cy * cy))) { const x0 = sx[l], y0 = sy[l], w0 = sw[l]; close(); sx[0] = x0; sy[0] = y0; sw[0] = w0; count = 1; }
  }
  sx[count] = X; sy[count] = Y; sw[count++] = clamp(half * K, .2, widest);
}
/** How hard the hand presses there. It is the same in every picture, so each line remembers it, see band. */
const pressure = (w, seed) => 1 + .2 * rough(w / 21, seed);
/** Adds a line to the path. wide: on the sheet. from, to: only this part of it. hand: over how much of it the chalk is set down and lifted. Then its pressure is not even either. most: see free(). */
export function band(one, wide, from = 0, to = one.long, hand = 0, most = Infinity) {
  const { p, way, long } = one, press = hand && (one.press ||= way.map(w => pressure(w, long)));
  to = min(to, long);
  if (to <= from) return;
  widest = most / 2;
  const half = (w, pressed) => wide / 2 * (hand ? mix(.3, 1, sqrt(clamp(min(w - from, to - w) / min(hand, (to - from) / 2 + .01)))) * pressed : 1);
  const between = (i, w) => { const t = (w - way[i - 1]) / (way[i] - way[i - 1] || 1), k = i * 3; add(mix(p[k - 3], p[k], t), mix(p[k - 2], p[k + 1], t), mix(p[k - 1], p[k + 2], t), half(w, pressure(w, long))); };
  for (let i = 0; i < way.length; i++) {
    const w = way[i];
    if (i && way[i - 1] < from && w > from) between(i, from);
    if (w >= from && w <= to) add(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], half(w, press[i]));
    if (w > to) { between(i, to); break; }
  }
  close(); widest = Infinity;
}
/** Adds a line whose points are only made now: each() calls the function that it gets with x, y, z and half of the width. most: so many pixels it is wide at most, even right in front of the eye. */
export function free(each, most = Infinity) { widest = most / 2; each(add); close(); widest = Infinity; }

/** The point of a line that is so far from its beginning. */
export function spot({ p, way, long }, w) {
  w = clamp(w, 0, long);
  let i = 1; while (i < way.length - 1 && way[i] < w) i++;
  const t = (w - way[i - 1]) / (way[i] - way[i - 1] || 1);
  return [0, 1, 2].map(k => mix(p[i * 3 - 3 + k], p[i * 3 + k], t));
}

/** Everything that draw() adds to the path gets one color. light: what falls onto it, as a second color. */
export function fill(color, strong, draw, light) {
  if (strong < .004) return;
  ctx.globalAlpha = min(strong, 1); ctx.fillStyle = color; ctx.beginPath(); draw(); ctx.fill();
  if (light) { ctx.fillStyle = light; ctx.fill(); }
}
/** A closed shape: points, or a line. */
export function shape(points) {
  const p = points.p || points.flat();
  for (let i = 0; i < p.length; i += 3) if (put(p[i], p[i + 1], p[i + 2])) i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
  ctx.closePath();
}
/** What draw() does adds light to what is there. */
export function shining(draw) { ctx.globalCompositeOperation = 'lighter'; draw(); ctx.globalCompositeOperation = 'source-over'; }
/** The light around a line, as [width, strength] of six bands on top of each other: so it becomes less softly. With one or two of them it looks like a tube. */
export const halo = (wide, strong) => [6, 5, 4, 3, 2, 1].map(i => [wide * i / 6, strong * (13 - 2 * i) / 36]);

// ---------------------------------------------------------------- light and grain

let spots, dust, tile, large = 0;
/** A soft light. large: how far it reaches. flat: how high it is for its width. color: 0 warm, 1 almost white, and 2 is a shadow. */
export function glow([x, y, z], large, strong, flat = 1, color = 0) {
  if (strong < .004 || !put(x, y, z)) return;
  spots ||= [[[255, 196, 104], [255, 112, 40]], [[255, 246, 226], [255, 190, 90]], [[5, 13, 42], [5, 13, 42]]].map(([inside, outside]) => {          // on blue paper a warm light has to become more red toward its edge, or it looks gray
    const one = new OffscreenCanvas(128, 128), g = one.getContext('2d'), light = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 12; i++) light.addColorStop(i / 12, `rgba(${inside.map((v, k) => mix(v, outside[k], min(i / 7, 1)) | 0)},${((1 - i / 12) ** 2.4).toFixed(3)})`);
    g.fillStyle = light; g.fillRect(0, 0, 128, 128);
    return one;
  });
  const r = large * K;
  (color < 2 ? shining : draw => draw())(() => { ctx.globalAlpha = min(strong, 1); ctx.drawImage(spots[color], X - r, Y - r * flat, 2 * r, 2 * r * flat); });
}
/** Sparks that fly off from a point and fall. since: seconds, fast: pixels per second. */
export function sparks([x, y, z], since, count, fast, seed) {
  if (since < 0 || since > .55) return;
  shining(() => fill(HOT, 1 - since / .55, () => {
    for (let i = 0; i < count; i++) {
      const a = chance(seed + i) * 2 * Math.PI, v = fast * (.25 + .75 * chance(seed + i + .3)), up = fast * (.35 + .65 * chance(seed + i + .6)), at = s => [x + cos(a) * v * s, y + sin(a) * v * s, z + up * s - fast * 2.6 * s * s], b = at(since);
      if (b[2] > 0) band(line([...at(max(since - .05, 0)), ...b]), 1.2 * (1 - since), 0, Infinity, 0, 2.5);
    }
  }));
}
/** Chalk never covers all of the paper: takes small holes out of what has been drawn. It is a little different twelve times a second, as if somebody drew every picture anew. */
export function grain(t, strong) {
  if (strong < .02) return;
  const { width, height } = ctx.canvas, size = Math.round(160 * ctx.getTransform().a);
  if (size !== large) {                                // made once in just the size that it has on the screen. So it can be laid down point upon point, which is much quicker
    const canvas = size => { const one = new OffscreenCanvas(size, size); return [one, one.getContext('2d')]; }, [one, g] = canvas(large = size);
    if (!dust) {
      const [raw, r] = canvas(160), dots = r.createImageData(160, 160);
      for (let i = 0; i < 160 * 160; i++) { const c = Math.random(); dots.data[i * 4 + 3] = c < .5 ? 0 : c < .86 ? 110 * (c - .5) / .36 : 235; }
      r.putImageData(dots, 0, 0); dust = raw;
    }
    g.fillStyle = g.createPattern(dust, 'repeat'); g.setTransform(size / 160, 0, 0, size / 160, .3, .3); g.fillRect(-1, -1, 162, 162);          // a little aside, which takes its sharpness
    tile = ctx.createPattern(one, 'repeat');
  }
  const n = floor(t * 12), x = -floor(size * chance(n)), y = -floor(size * chance(n + .5));
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = strong; ctx.fillStyle = tile;
  ctx.setTransform(1, 0, 0, 1, x, y); ctx.fillRect(0, 0, width - x, height - y);
  ctx.restore();
}
