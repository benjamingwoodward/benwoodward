import { heightReader } from './unpack.js';

const SNOW = 8.25, RIM = 12.65, VERGE = 15;
const grade = (level, original, radius) => level + (original - level) * Math.max(0, (radius - RIM) / (VERGE - RIM));

function samples([cx, , cz], size, n, visit) {
  const step = size / n;
  const u = (size / 2 + cx) / step - .5, v = (size / 2 - cz) / step - .5, reach = VERGE / step;
  for (let j = Math.ceil(v - reach); j <= v + reach; j++) {
    for (let i = Math.ceil(u - reach); i <= u + reach; i++) {
      const r = Math.hypot(i - u, j - v) * step;
      if (r < VERGE) visit(j * n + i, r);
    }
  }
}

// The packed landscape still has a knoll through the snow the pencil writes
// on. Fit the soil to the existing track, whose gravel sits 55 mm above its
// base (art/chapters/places/mountains.py). Blend out before the main road.
export function prepareTrackBed({ heights, covered, position, normal }, info, places) {
  const center = places?.ch_mountains?.nodes?.strokes?.at;
  if (!center) return;
  const [cx, base, cz] = center;
  const { n, size } = info, step = size / n;

  // Tyres ride on the gravel. The snow and track paint already supply
  // their own strokes, so keep grass blades off the field and finish line.
  samples(center, size, n, (k, r) => {
    heights[k] = grade(base + .055, heights[k], r);
    if (r <= RIM + step) covered[k] = 1;
  });

  // The coarser terrain mesh lies underneath the gravel. Recompute only
  // the normals whose height samples can have changed, before patching.
  const height = heightReader(info, heights), margin = VERGE + 3 * step;
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i], z = position[i + 2];
    if (Math.abs(x - cx) > margin || Math.abs(z - cz) > margin) continue;
    const r = Math.hypot(x - cx, z - cz);
    if (r < VERGE) position[i + 1] = grade(base, position[i + 1], r);
    const a = height(x - step, z) - height(x + step, z);
    const b = height(x, z - step) - height(x, z + step);
    const length = Math.hypot(a, 2 * step, b);
    normal[i] = a / length;
    normal[i + 1] = 2 * step / length;
    normal[i + 2] = b / length;
  }
}

// The shader in look/under.js brings road markings forward 30 cm to clear
// the ground strokes. All the snow disc's vertices lie at its rim, so the
// same offset would hide the tallies from above. Leave one texel of room
// for linear filtering and keep the offset on the track and finish line.
export function clearInfieldPaint({ way, n }, info, places) {
  const center = places?.ch_mountains?.nodes?.strokes?.at;
  if (!center) return;
  samples(center, info.size, n, (k, r) => {
    if (r <= SNOW + info.size / n) way[4 * k + 3] = 0;
  });
}
