// Trees near the road are painted by look/trees. These are what one sees
// through them: shifting planes of needles, broadleaves, crags and tall grass.
import * as T from 'three';
import { choose, seeds, sides, tau, workshop } from './studio.js';
import { FINE_LAYER } from '../place.js';

import { groves as rows } from './groves.js';
import { foliage, sprays } from './brushwood.js';
import { oak, spruce, shorePine, plumeGrass, scrub, sedge, blossom, ivy, rush } from './specimens.js';
const { sin, cos } = Math;
const fir = [0x567f6c, 0x386967, 0x50816c, 0x587753, 0x649675, 0x426960];
const birch = [0x86a849, 0x88bb6b, 0xb8c555, 0x8fb650, 0x76a663, 0x679b59, 0xc0ba54];
const maple = [0xb05238, 0xc77738, 0xdf9053, 0xfabc57, 0xe8b341, 0x91aa52, 0xce753e];
const live = [0x728d47, 0x819858, 0xb1b657, 0x8eac54, 0x6c955e, 0x627e51];
const shale = [0xa79691, 0xa5a09c, 0x9da8b6, 0x80909e, 0x857987, 0x929098];
const ochre = [0xbc8666, 0x97625d, 0x9d7061, 0xc08860, 0xc99575, 0x966153];
const winter = (s) => s > 974 && s < 1424;
const dry = (s) => s >= 2076 && s <= 2530;

// Layered basalt and long sandstone ledges follow the same brush planes as
// the masonry, with split faces picked out in a lighter vein.
function tor(b) {
  const r = seeds(27);
  const rim = Array.from({ length: 7 }, (_, i) => {
    const a = (tau * (i + 0.24 * r())) / 7,
      l = 0.64 + 0.39 * r();
    return [cos(a) * l, sin(a) * l, 0.18 * r() - 0.17 * cos(a)];
  });
  const ring = (f, h, off) => rim.map(([x, z, l]) => [x * f + off, h + l, z * f]);
  b.skin(
    [ring(1.23, -1.86, 0), ring(1.04, 0.128, 0.052), ring(0.71, 0.48, -0.017), ring(0.45, 0.64, -0.18)],
    (i) => [0x999aaf, 0xd2cecb, 0xffebd0, 0xf0eedf][i],
    true,
  );
}

// The GPU stores only trees that could be seen from one spot. Snap a
// possible camera to the nearest square centre and enlarge its reach by
// half the diagonal. This bounds every viewing direction, even overhead,
// without dropping plants or reallocating buffers while driving.
function room(positions, reach) {
  const counters = new Map(),
    spacing = reach * 0.51,
    radius = reach + 0.708 * spacing;
  let needed = 0;
  for (const [x, , z] of positions) {
    const right = Math.floor((x + radius) / spacing),
      end = Math.floor((z + radius) / spacing);
    for (let i = Math.ceil((x - radius) / spacing); i <= right; i++) {
      const dx = x - i * spacing;
      for (let j = Math.ceil((z - radius) / spacing); j <= end; j++) {
        if (dx * dx + (z - j * spacing) ** 2 > radius * radius) continue;
        const key = i * 1000 + j,
          n = (counters.get(key) ?? 0) + 1;
        counters.set(key, n);
        needed = Math.max(needed, n);
      }
    }
  }
  return Math.max(1, needed);
}

// Keep outline marks on the skyline. A crown made of its own large dabs
// has the same colours and branches through the whole approach. The rest
// of those strokes fill in as the view gets close enough to resolve them.
function outline(kind, a, b, width, index) {
  if (kind === 'loaded') return true;
  if (kind === 'dab') return b[1] > a[1] || index % 3 === 0;
  if (kind === 'flick') return width > .06 && index % 3 === 0;
  return (kind === 'tuft' || kind === 'leaves') && index % 3 === 0;
}

// Static transforms are kept in compact bin lists. A driver never uploads an
// entire forest on each frame. Each layer can have a second set of sparse
// marks extending much farther into the distance for a few extra triangles.
function stand(ctx, label, material, draw, positions, reach, detail = false, horizon = 0) {
  if (!positions.length) return null;
  const inner = layer(ctx, label, material, draw, positions, reach, detail, horizon ? (...args) => !outline(...args) : undefined);
  if (!horizon) return inner;
  const edge = layer(ctx, label + ' · outline', material, draw, positions, horizon, detail, outline);
  return (eye, clip) => {
    edge(eye, clip);
    inner(eye, clip);
  };
}

function layer(ctx, label, material, draw, positions, reach, detail, keep) {
  const b = material === ctx.stone ? workshop() : sprays(keep);
  draw(b);
  const g = b.finish();
  const edge = keep === outline;
  const far = Math.round(reach * (ctx.phone ? (edge ? .79 : detail ? .68 : .72) : 1));
  const full = Math.round(far * (edge ? .69 : .76));
  const range = new T.Uint8BufferAttribute(g.attributes.position.count * 2, 2);
  for (let i = 0; i < range.count; ++i) range.setXY(i, full, far);
  g.setAttribute('aReach', range);
  // The actual fade ends a metre before the CPU stops submitting a plant.
  const max = far + 1;
  const mesh = new T.InstancedMesh(g, material, room(positions, max));
  mesh.name = label;
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.userData.shadow = false;
  if (detail) mesh.layers.set(FINE_LAYER);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const color = new T.Color();
  mesh.setColorAt(0, color);
  mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  ctx.root.add(mesh);
  const m = new T.Matrix4(),
    sphere = new T.Sphere(),
    bins = new Map();
  const span = 19;

  for (const item of positions) {
    if (material === ctx.stone) {
      const [x, , z, yaw, w, , d] = item;
      const u = cos(yaw),
        v = sin(yaw),
        yx = (ctx.height(x + w * u, z - w * v) - ctx.height(x - w * u, z + w * v)) * 0.44,
        yz = (ctx.height(x + d * v, z + d * u) - ctx.height(x - d * v, z - d * u)) * 0.44;
      item.push(yx, yz);
    }
    const ix = Math.floor(item[0] / span),
      iz = Math.floor(item[2] / span);
    const id = ix * 1000 + iz;
    if (!bins.has(id)) bins.set(id, { x: span * (ix + 0.5), z: span * (iz + 0.5), items: [] });
    bins.get(id).items.push(item);
  }
  function chooseAt(eye, frustum) {
    let n = 0;
    for (const bin of bins.values()) {
      if ((bin.x - eye.x) ** 2 + (bin.z - eye.z) ** 2 > (max + 14) ** 2) continue;
      for (const [x, y, z, yaw, w, h, d, c, yx = 0, yz = 0] of bin.items) {
        const u = x - eye.x,
          v = z - eye.z,
          dy = y - eye.y;
        if (u * u + v * v + dy * dy > max * max) continue;
        sphere.center.set(x, y + h * 0.47, z);
        // Allow for a metre of travel and a small camera turn between
        // gathers. In particular a distant tree can cross many metres of
        // the image with a nudge of the steering wheel.
        sphere.radius = (material === ctx.stone ? 1.6 * Math.max(w, d, h) : .87 * Math.max(w, d, h)) + 1.25 + max * .026;
        if (!frustum.intersectsSphere(sphere)) continue;
        const co = cos(yaw),
          si = sin(yaw);
        m.set(w * co, 0, d * si, x, yx, h, yz, y, -w * si, 0, d * co, z, 0, 0, 0, 1);
        mesh.setMatrixAt(n, m);
        color.setRGB(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
        mesh.setColorAt(n, color);
        n++;
      }
    }
    mesh.visible = n > 0;
    mesh.count = n;
    if (n) {
      for (const a of [mesh.instanceMatrix, mesh.instanceColor]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }
  return chooseAt;
}

// The edges of successive landscapes overlap. Repetition within one meadow
// makes a convincing sweep of colour when looking down the bend or across
// the valley. Leave the sea side of the final descent much more open.
const heath = [0x887399, 0xa67788, 0xd8a9b9, 0x9689c8, 0x805997];
const poppies = [0xff6c3b, 0xe93d2a, 0xf68f27, 0xfcd7ab];
const corn = [0xf4ecbb, 0xe0c159, 0xf4c951, 0xe4965b];
const flax = [0x86a1f7, 0x5763d9, 0xc1d1ff, 0x495ad5, 0x8465cc];
const iris = [0x9182d2, 0xbfcaff, 0xa1cef0, 0xffe6f1];
const spring = [0xf6cedc, 0xfffcf4, 0xffeee6, 0xf8a3af];
const reed = [0xa7954f, 0xbaac68, 0xc7b767, 0x909242];
const green = [0x8db842, 0x96bb58, 0x67a65e, 0x80a257, 0xb8c265];
const moss = [0x4c7663, 0x619252, 0x869e53, 0x608959, 0x788254, 0x72904a];
const snow = [0xbdd2ed, 0xd5e0ea, 0xf5f9fe, 0xcbe2ed, 0xa8c0d1];

function palette(s) {
  if (winter(s)) return snow;
  if (s < 514) return spring;
  if (s < 835) return poppies;
  if (s < 975) return corn;
  if (s < 1590) return iris;
  if (s < 1990) return spring;
  if (s < 2120) return corn;
  if (s < 2425) return flax;
  if (s < 2653) return poppies;
  if (s < 3348) return iris;
  if (s < 3470) return corn;
  return heath;
}

export function woods(ctx, kit) {
  const { height, clear, land, climate, stone, road } = ctx;
  const pines = [],
    frost = [],
    groves = [],
    rocks = [],
    tufts = [],
    thistles = [],
    brush = [],
    shingle = [],
    tendrils = [],
    rushes = [];
  const r = seeds(20714),
    leaves = foliage(kit);
  const slope = (x, z) => Math.hypot(height(x + 0.5, z) - height(x - 0.5, z), height(x, z + 0.5) - height(x, z - 0.5));
  const jitter = (scale) => scale * (r() - 0.5);
  const put = (items, x, y, z, w, h, c, d = w * (0.78 + r() * 0.38), yaw = tau * r()) => items.push([x, y, z, yaw, w, h, d, c]);

  function tree(x, y, z, s, h, kind) {
    // Leave a window in the grove from the lookout to the water tower.
    if (x > -54 && x < 10 && z > 251 && z < 278 && s >= 1960 && s <= 2212) return;
    const cold = winter(s),
      northern = s > 895 && s < 1660;
    const spruce =
      cold || kind === 'spruce' || (!kind && (northern ? r() < 0.82 : (s > 2850 && s < 3110) || s > 3430 ? r() < 0.72 : r() < 0.16));
    const stand = cold ? frost : spruce ? pines : groves;
    const tint = choose(r, spruce ? fir : kind === 'bloom' ? spring : dry(s) ? live : (s > 841 && s < 970) || s > 2540 ? maple : birch);
    const w = h * (spruce ? 0.76 + r() * 0.43 : kind === 'bloom' ? 0.99 : 0.61 + r() * 0.4);
    put(stand, x, y, z, w, h, tint);
  }
  function bramble(x, y, z, s, w, c) {
    put(brush, x, y - 0.025, z, w, w * (0.47 + r() * 0.44), c ?? choose(r, winter(s) ? snow : dry(s) ? reed : moss));
  }
  function rock(x, y, z, s, w, h, a) {
    // A scatter of scree below a weathered cap, not detached pillars
    // glittering above a precipitous hillside.
    const warm = s > 2020 && s < 2572,
      color = choose(r, winter(s) ? snow : warm ? ochre : shale);
    put(w > 1.1 ? rocks : shingle, x, y - 0.05 * h, z, w, h, color, w * (0.6 + 0.32 * r()), a);
  }
  function drift(x, y, z, s, w, flower) {
    const h = 0.29 + r() * 0.5;
    put(tufts, x, y - 0.026, z, w, h, choose(r, dry(s) ? reed : s > 3430 ? moss : green));
    if (flower) put(thistles, x, y, z, w * 0.94, h + 0.17, flower);
  }

  // Background groves: the canopy breaks in glades, with small saplings
  // and bracken at the edge. Fewer, larger trees in the distant skyline.
  for (let l = -313; l < 306; l += 4.98)
    for (let m = -281; m < 312; m += 4.98) {
      const x = m + jitter(4.86),
        z = l + jitter(4.85),
        y = height(x, z);
      if (y < 0.14 || !clear(x, z, 5.48)) continue;
      const s = climate(x, z),
        steep = slope(x, z);
      const k =
        0.54 + 0.28 * sin(x * 0.123 - z * 0.103) + 0.179 * sin(z * 0.181 + 0.41 * sin(x * 0.236)) + 0.19 * sin(z * 0.396 + x * 0.28);
      const shelter = winter(s) || (s > 875 && s < 1740);
      const windy = (s > 3460 && s < 3690) || y > 39;
      if (steep < 1.09 && r() < k * (shelter ? 1.32 : windy ? 0.42 : dry(s) ? 0.35 : 1.14)) {
        tree(x, y, z, s, 3.39 + (shelter ? 11.21 : windy ? 4.72 : 9.4) * r());
        if (r() < 0.54) bramble(x, y, z, s, 1.25 + 1.42 * r());
      } else if (steep < 1.28 && r() < 0.49) bramble(x, y, z, s, 1.26 + r() * 1.87);
      else if (steep > 0.52 && steep < 1.34 && r() < 0.53) rock(x, y, z, s, 1.59 + r() * 1.86, 1.35 + r() * 1.52, tau * r());
    }
  // Winding galleries and a small, irregular apple orchard at the foot of
  // the hill. Trees come in families, leaving windows between the crowns.
  for (const [a, b, e, step, side, span, size, kind] of rows) {
    for (const sign of e ? [e] : sides)
      for (let s = a; s < b; s += step * (0.72 + r() * 0.56)) {
        const d = side + r() * span,
          { x, y, z } = land(s, d * sign);
        if (y < 0.23 || !clear(x, z, 2.45) || slope(x, z) > 1.62) continue;
        const h = size * (0.71 + 0.52 * r());
        tree(x, y, z, s, h, kind);
        bramble(x, y, z, s, 1.57 + 1.17 * r());
        if (r() < 0.71) {
          const q = land(s + 1.5, d * sign - 0.66);
          if (clear(q.x, q.z, 1.2) && q.y > 0.2) bramble(q.x, q.y, q.z, s, 1.26 + r());
        }
      }
  }
  // Irregular sweeps of low paint at the road edge and on the side lanes.
  function verge(line, a, b, cold = false) {
    const main = line === road;
    for (const e of sides) {
      for (let o = a; o < b; o += 0.64 + r() * 0.45) {
        if (main && ((o >= 223 && o <= 323) || (o > 2980 && o < 3081))) continue;
        const half = line.width(o) / 2,
          d = half + 0.55 + r() * 1.26;
        const { x, z } = line.at(o, d * e),
          y = height(x, z);
        if (y < 0.075 || !clear(x, z, 0.22, true)) continue;
        const s = main ? o : cold ? 1400 : climate(x, z),
          snowy = winter(s),
          colour = palette(s);
        const n = sin(o * 0.263 + e * 0.81) + 0.49 * sin(o * 0.76) + 0.31 * sin(o * 0.063),
          wave = sin(o * 0.342 + e * 1.46);
        if (!snowy && n > -0.74) {
          const blossom = wave > 0.12 || (s > 2132 && s < 2250);
          drift(x, y, z, s, 0.64 + r() * 0.74, blossom ? colour[(Math.floor(o * 0.064) + 3) % colour.length] : undefined);
        }
        if (r() < 0.19 || (snowy && wave > 0)) rock(x, y, z, s, 0.23 + r() * 0.56, 0.2 + r() * 0.4, tau * r());
        if (n > -0.15 && r() < 0.72 && !(e < 0 && s >= 949 && s < 981)) {
          const p = line.at(o, (d + 1.13 + r() * 1.72) * e),
            h = height(p.x, p.z);
          if (h > 0.15 && clear(p.x, p.z, 0.94, true) && slope(p.x, p.z) < 1.31)
            bramble(p.x, h, p.z, s, 0.64 + r() * 1.4, s > 3450 && wave > 0 ? choose(r, heath) : undefined);
        }
        if (snowy || !main) continue;
        if (wave > -0.36) {
          const d = half + 2.35 + r() * (s >= 2085 && s < 2260 ? 9.4 : 4.75);
          const p = land(o, e * d);
          if (p.y > 0.095 && clear(p.x, p.z, 0.72, true))
            drift(p.x, p.y, p.z, s, 1.06 + r() * 0.91, n < -0.82 ? undefined : colour[Math.floor(o * 0.068) % colour.length]);
        }
      }
    }
  }
  verge(road, 0, road.length);
  for (const [name, a, b, cold] of [
    ['campfire', 19, 56],
    ['expedition', 5, 35, true],
    ['snowboard', 16, 45, true],
    ['wallstreet', 56, 65],
    ['wallstreet', 95, 138],
    ['jump', 4, 44],
    ['loop', 14, 139],
    ['pencil', 3, 9],
  ]) {
    const line = road.lanes[name];
    if (line) verge(line, a, b, cold);
  }
  const loop = road.lanes.loop;
  // Exposed coast on one side of the detour, heather climbing into a
  // windbreak on the other. No trunks on the narrow ocean shelf.
  if (loop)
    for (let t = 32; t < 132; t += 0.93) {
      const q = loop.at(t, 5.38 + r() * 4.89),
        h = height(q.x, q.z);
      const wild = t > 49 && t < 115;
      if (!wild && !clear(q.x, q.z, 1.27, true)) continue;
      if (wild) {
        const p = loop.at(t, loop.width(t) * 0.5 + 1.2 + 1.18 * r()),
          y = height(p.x, p.z);
        if (sin(t * 0.38) > 0.21) drift(p.x, y, p.z, 3457, 1.02 + r(), choose(r, iris));
        if (sin(t * 0.21) < 0.44) bramble(p.x, y, p.z, 3509, 1.09 + 0.77 * r(), choose(r, heath));
      }
      if (sin(0.178 * t) < 0.12 && r() < 0.52 && road.nearest(q.x, q.z).distance > 13) tree(q.x, h, q.z, 2948, 4.31 + 4.44 * r(), 'spruce');
      bramble(q.x, h, q.z, 3560, 1.42 + r() * 1.32, choose(r, heath));
      if (sin(0.32 * t) < -0.18) rock(q.x, h, q.z, 3560, 0.93 + r() * 0.84, 1.13 + r(), q.yaw);
    }
  // Hand-placed accents on cliff joints, and dark fringes of reeds at
  // the edge of the harbour. Reeds stay inside the line of the shallows.
  for (const [x, y, z, width, h, angle, shade] of ctx.ledges) {
    if (shade === null) continue;
    put(tendrils, x, y, z, width, h, shade, width, angle);
    if (h > 1.2) put(brush, x, y, z, width * 0.68, h * 0.27, shade);
  }
  for (let s = 233; s <= 301; s += 0.37 + r() * 0.34) {
    for (const e of sides) {
      if (e > 0 && s > 256) continue;
      const q = land(s, e * (5.07 + 3.72 * r()));
      if (q.y > -0.47 && q.y < 1.06) {
        put(rushes, q.x, q.y, q.z, 0.61 + r() * 0.76, 0.87 + r() * 0.83, choose(r, reed));
        if (q.y > 0.25) rock(q.x, q.y, q.z, s, 0.27 + 0.7 * r(), 0.34 + 0.31 * r(), q.yaw);
      }
      if (e < 0 && q.y > 1.05 && r() < 0.63) bramble(q.x, q.y, q.z, s, 0.87 + 1.24 * r());
    }
  }
  for (const [a, b, e, lo, hi] of [
    [236, 269, -1, 6.87, 9.85],
    [395, 446, 1, 5.5, 13.6],
    [3579, 3674, -1, 5.6, 8.4],
  ]) {
    for (let s = a; s < b; s += 0.52 + r() * 0.7) {
      if (sin(s * 0.246) < -0.66) continue;
      const d = lo + r() * (hi - lo),
        q = land(s, e * d);
      if (q.y < 1 || q.y > road.at(s).y + 9.33) continue;
      const flower = a > 3500 ? heath : s > 393 ? spring : moss;
      const w = 0.68 + 1.31 * r(),
        shade = choose(r, moss);
      put(tendrils, q.x, q.y + 0.21, q.z, w, w * 0.79, shade, w, q.yaw - e * 1.571);
      bramble(q.x, q.y, q.z, s, w * 0.86, shade);
      if (r() < 0.41) put(thistles, q.x, q.y, q.z, w, w * 0.56, choose(r, flower));
    }
  }
  for (const p of ctx.coppice) tree(...p, 'oak');
  // The last evening before the clinic. Two rows of fruit trees follow
  // the inner curve. The open side of the house faces the loop road, so
  // keep a sightline through to the kitchen table from the east.
  for (const [x, z, h, tint] of [
    [213, 35, 6.1, 0x8c9946], [220, 38, 5.4, 0xcb713b], [227, 40, 7.9, 0xce8942],
    [233.8, 48.7, 6.2, 0x768a45], [235.2, 53.7, 4.4, 0xc87c40],
    [235.3, 66.2, 5.7, 0xa94932], [233, 71.4, 7.8, 0xf5a54a],
    [230, 76.6, 6.2, 0x869848], [224, 82, 4.8, 0xd26936],
    [226.6, 86.1, 7.3, 0xe48b36], [205, 68.4, 7.6, 0xd67b32],
  ]) {
    put(groves, x, height(x, z), z, h * 0.84, h, tint);
  }
  for (let row = 0; row < 3; ++row) {
    for (let i = 0; i < 4; ++i) {
      const x = 205.5 + i * 4.55 - row * 0.74, z = 52 + 4.89 * row + i * 0.92;
      tree(x, height(x, z), z, 2590, 3.42 + r() * 1.69, 'oak');
    }
  }
  for (const side of sides) {
    for (let s = 2560; s < 2620; s += 0.39 + r() * 0.48) {
      // The doorstep opens onto this narrow part of the bend.
      if (side < 0 && s > 2586 && s < 2597) continue;
      const d = 3.65 + r() * 2.28;
      const { x, y, z } = land(s, d * side);
      if (Math.abs(y - road.at(s).y) > 1.38) continue;
      if (sin(s * 0.52) + r() > 0.47) bramble(x, y, z, s, 0.76 + r() * 0.85);
      drift(x, y, z, s, 0.92 + r() * 0.58, r() > 0.4 ? choose(r, poppies) : undefined);
    }
  }
  // Individual splashes of colour along the last bends into town. Leave
  // a gap between clumps, and keep the orchard doorway clear on the left.
  for (const [start, end, side, flowers] of [
    [1730, 1748, 1, spring], [2224, 2243, -1, flax],
    [2591, 2608, 1, poppies], [3735, 3752, 1, heath],
  ]) {
    for (let s = start; s < end; s += 2.7 + r() * 2.1) {
      const color = choose(r, flowers);
      for (let i = 0; i < 3; ++i) {
        const o = s + i * .48;
        const { x, y, z } = land(o, side * (road.width(o) / 2 + .72 + r() * 1.75));
        if (clear(x, z, .27, true) && Math.abs(y - road.at(o).y) < 1.18) drift(x, y, z, o, .78 + r() * .52, color);
      }
    }
  }
  // The wind off the sea bends the pines inland. Keep the road and
  // the single billboard in view, with a gap at the late bus shelter.
  const coast = [], plumes = [];
  for (const [s, side, h, w, yaw, tint] of [
    [2709.2, -6.71, 7.58, 8.45, 0.26, 0x638478],
    [2715.7, -10.05, 6.47, 6.31, -0.92, 0x72957e],
    [2735.4, -7.09, 9.54, 9.03, -0.16, 0x597769],
    [2751.8, -7.38, 7.09, 6.71, 0.58, 0x73927a],
  ]) {
    const { x, y, z } = land(s, side);
    put(coast, x, y, z, w, h, tint, h, yaw);
  }
  // Clumps of pale seed heads in the light of the three street lamps.
  for (const [s, side] of [[2708, -5.57], [2714, -5.14], [2736, -5.25], [2751, -5.18]]) {
    for (let i = -1; i <= 1; i++) {
      const { x, y, z } = land(s + i * 1.11, side + jitter(0.96));
      put(plumes, x, y, z, 1.63 + jitter(0.38), 1.04 + jitter(0.52), 0x91a782);
    }
  }
  const layers = [
    // About 70 m on both screens after scaling, just shy of the running track.
    stand(ctx, 'Pines above the late bus', leaves, shorePine, coast, ctx.phone ? 96 : 70),
    stand(ctx, 'Pale plumes in the lamplight', leaves, plumeGrass, plumes, 73, true),
    stand(ctx, 'Ivy spilling over the rocks', leaves, ivy, tendrils, 73, true),
    stand(ctx, 'Reeds at low tide', leaves, rush, rushes, 68, true),
    stand(ctx, 'The pine woods', leaves, (b) => spruce(b), pines, 115, false, 224),
    stand(ctx, 'Pine boughs', leaves, (b) => spruce(b, true), pines, 49, true),
    stand(ctx, 'Winter woods', leaves, (b) => spruce(b, false, true), frost, 114, false, 224),
    stand(ctx, 'Snow caught on branches', leaves, (b) => spruce(b, true, true), frost, 46, true),
    stand(ctx, 'The deciduous canopy', leaves, (b) => oak(b), groves, 116, false, 224),
    stand(ctx, 'Leaves at the edge of the clearing', leaves, (b) => oak(b, true), groves, 49, true),
    stand(ctx, 'Gorse, willow and heather', leaves, scrub, brush, 63, true, 108),
    stand(ctx, 'Basalt and sandstone ledges', stone, tor, rocks, 132),
    stand(ctx, 'Scree and shingle', stone, tor, shingle, 53, true),
    stand(ctx, 'Grasses at the verge', leaves, sedge, tufts, 49, true, 85),
    stand(ctx, 'Bluebonnets and wildflowers', leaves, blossom, thistles, 49, true, 85),
  ].filter(Boolean);
  const eye = new T.Vector3(Infinity, 0, 0),
    axis = new T.Vector3(),
    next = new T.Vector3(),
    clip = new T.Frustum(),
    view = new T.Matrix4();
  let fov = -1;
  function update(camera) {
    camera.getWorldDirection(next);
    if (camera.position.distanceToSquared(eye) < .81 && next.dot(axis) > .9997 && fov === camera.projectionMatrix.elements[0]) return;
    fov = camera.projectionMatrix.elements[0];
    eye.copy(camera.position);
    axis.copy(next);
    clip.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const layer of layers) layer(eye, clip);
  }
  update.dispose = () => leaves.dispose();
  return update;
}
