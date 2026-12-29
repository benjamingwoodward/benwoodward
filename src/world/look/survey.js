// What the look has to know about the land before it can draw anything: maps of the ground, the lines of the site plan, and what the paint finds on its way.
// None of it ever changes, and a weak phone needs a second for it. So a helper works it out as soon as it has the ground, see ../worker.js.
// No three.js in here.
import { heightReader } from '../unpack.js';
import { clearInfieldPaint } from '../track-bed.js';
import { cellsOf } from './drawing/arrival.js';
import { planOf } from './drawing/plan.js';
import { LineTable } from './drawing/table.js';
import { TILE } from './materials.js';

/** On a road the coat of paint under the strokes runs along it, so many times longer than elsewhere, and after so many meters of road (LAP) it repeats. */
export const ALONG = 3, LAP = TILE * ALONG;
const SHOULDER = 3.2;                                  // meters beside a road in which strokes still follow it
const TALL = 1.4;                                      // meters: what is lower does not count as a house

const float = new Float32Array(1), bits = new Uint32Array(float.buffer);
/** A number with half as many bits, for the graphics card. What does not fit is cut off. */
function half(value) {
  float[0] = value;
  const [n] = bits, sign = n >> 16 & 0x8000, power = (n >> 23 & 255) - 112, rest = n & 0x7fffff;
  return power > 0 ? sign | power << 10 | rest >> 13 : power > -11 ? sign | (rest | 0x800000) >> 14 - power : sign;
}
const ONE = half(1);

/**
 * Maps of the island, north up, as numbers for three textures. land: height, the slope (x and z of the normal), and 1 where something stands on it. way: direction of
 * the nearest road, how far to its side, and how close. run: how far along that road, as cosine and sine of an angle that goes around once per LAP, because that can be blended from point to point.
 */
function mapsOf({ info, heights, covered }, phone) {
  // The GPU only needs the surface at the resolution of the painted ground.
  // Keep every collision sample on the CPU and average 2x2 blocks on phones.
  if (phone && info.n > 1024) {
    const n = info.n / 2, h = new Float32Array(n*n), mask = new Uint8Array(n*n);
    for (let j=0, k=0; j<n; j++) for (let i=0; i<n; i++,k++) {
      const a = (j * info.n + i) * 2, b = a + info.n;
      h[k] = (heights[a] + heights[a+1] + heights[b] + heights[b+1]) * .25;
      mask[k] = covered[a] | covered[a+1] | covered[b] | covered[b+1];
    }
    return mapsOf({ info: { ...info, n }, heights: h, covered: mask }, false);
  }
  const { n, size } = info, step = size / n, land = new Uint16Array(n * n * 4), way = new Uint8Array(n * n * 4).fill(128), run = new Uint16Array(n * n * 2), near = new Float32Array(n * n).fill(99);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const a = heights[j * n + Math.max(i - 1, 0)] - heights[j * n + Math.min(i + 1, n - 1)],
      b = heights[Math.max(j - 1, 0) * n + i] - heights[Math.min(j + 1, n - 1) * n + i], l = Math.hypot(a, 2 * step, b);
    land[k * 4] = half(heights[k]); land[k * 4 + 1] = half(a / l); land[k * 4 + 2] = half(-b / l); land[k * 4 + 3] = covered[k] && ONE;
    way[k * 4 + 3] = 0;
  }
  const lay = line => { let far = 0; line.forEach((p, i) => {
    if (i) far += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]);
    const a = line[Math.max(i - 2, 0)], b = line[Math.min(i + 2, line.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    const width = p[3], reach = width + SHOULDER, ci = (p[0] + size / 2) / step, cj = (size / 2 - p[1]) / step, r = Math.ceil(reach / step);
    for (let j = Math.max(0, cj - r | 0); j <= Math.min(n - 1, cj + r); j++) for (let q = Math.max(0, ci - r | 0); q <= Math.min(n - 1, ci + r); q++) {
      const x = (q + .5) * step - size / 2 - p[0], z = size / 2 - (j + .5) * step - p[1], d = Math.hypot(x, z), k = j * n + q;
      if (d >= reach || d - width >= near[k]) continue;
      near[k] = d - width;
      way.set([127.5 + dx * 127, 127.5 + dz * 127, 127.5 + (z * dx - x * dz) * 24, 255 * Math.min(1, Math.max(0, 1 - (d - width) / SHOULDER))], k * 4);
      const angle = (far + x * dx + z * dz) / LAP * 2 * Math.PI;
      run[k * 2] = half(Math.cos(angle)); run[k * 2 + 1] = half(Math.sin(angle));
    }
  }); };
  for (const { line } of Object.values(info.lanes)) lay(line);
  lay(info.road);
  return { land, way, run, n };
}

/** info: island.json. land: the ground, see unpackLand. places: from places.json. Returns { maps, plan, cells }: see mapsOf, planOf in drawing/plan.js and cellsOf in drawing/arrival.js. */
export function survey(info, { heights, covered }, places = {}, phone = false) {
  const ground = { info, heights, covered, height: heightReader(info, heights) }, roads = [info.road, ...Object.values(info.lanes).map(({ line }) => line)];
  const houses = Object.values(places).flatMap(({ solids }) => solids.filter(({ node, h }) => node === 'static' && h > TALL));
  const maps = mapsOf(ground, phone);
  clearInfieldPaint(maps, info, places);
  return { maps, plan: planOf(new LineTable(), ground).done(), cells: cellsOf(ground.height, roads, houses, info.size) };
}
