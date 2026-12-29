// Trees near the road are painted by look/trees. These are what one sees
// through them: shifting planes of needles, broadleaves, crags and tall grass.
import * as T from 'three';
import { choose, seeds, sides, tau, workshop } from './studio.js';
import { FINE_LAYER } from '../place.js';

const { sin, cos, PI } = Math;
const fir = [0x567f6c, 0x386967, 0x50816c, 0x587753, 0x649675, 0x426960];
const birch = [0x86a849, 0x88bb6b, 0xb8c555, 0x8fb650, 0x76a663, 0x679b59, 0xc0ba54];
const maple = [0xb05238, 0xc77738, 0xdf9053, 0xfabc57, 0xe8b341, 0x91aa52, 0xce753e];
const live = [0x728d47, 0x819858, 0xb1b657, 0x8eac54, 0x6c955e, 0x627e51];
const shale = [0xa79691, 0xa5a09c, 0x9da8b6, 0x80909e, 0x857987, 0x929098];
const ochre = [0xbc8666, 0x97625d, 0x9d7061, 0xc08860, 0xc99575, 0x966153];
const winter = (s) => s > 974 && s < 1450;
const dry = (s) => s >= 2076 && s <= 2530;

function spruce(b, detail, snow) {
  if (!detail) {
    b.rod([0, -0.26, 0], [0.018, 0.67, 0], 0.024, 0x916854, 3, 0.009);
    for (let j = 0; j < 4; j++) {
      const h = 0.128 + 0.174 * j,
        w = 0.181 - 0.026 * j;
      const hem = Array.from({ length: 14 }, (_, i) => {
        const a = (tau * i) / 14 + j * 0.67,
          r = w * (i % 2 === 0 ? 0.65 : 1 + 0.15 * sin(i * 1.87));
        return [0.012 * j + cos(a) * r, h + 0.081 * (1 - (i % 2)) + sin(1.67 * i) * 0.025, sin(a) * r];
      });
      const top = [0.014 * j, h + 0.324 + (3 - j) * 0.036, 0];
      for (let i = 0; i < hem.length; i++) {
        const c = snow ? (i % 2 ? 0x364d60 : 0x596a79) : j === 0 ? (i % 2 ? 0xbac5ac : 0xc9c8b4) : i % 2 ? 0xfafced : 0xd7e7df;
        b.face(c, hem[i], hem[(i + 1) % hem.length], top);
      }
    }
    return;
  }
  const r = seeds(95);
  for (let k = 0; k < 56; k++) {
    const q = k / 56,
      a = 2.401 * k,
      span = (0.195 - 0.115 * q) * (0.69 + 0.43 * r());
    const u = cos(a),
      v = sin(a),
      y = 0.235 + q * 0.675;
    const wing = (d, t, h) => [0.031 * q + span * (d * u + t * v), y + h * span, span * (d * v - t * u)];
    const tint = choose(r, snow ? [0x405060, 0x4f6066, 0x495976] : [0xa4a8ab, 0xcad4c2, 0xeff1d2, 0xd1d0b5]);
    b.face(tint, wing(0.13, 0, 0.13), wing(0.69, 0.28, -0.55), wing(1.04, 0.22, -0.94), wing(0.72, -0.135, -0.63));
    b.face(tint, wing(0.23, 0, 0.085), wing(0.81, 0.098, -0.6), wing(1.14, -0.05, -0.89), wing(0.61, -0.27, -0.53));
    if (snow && k % 4 !== 1)
      b.face(
        k % 2 ? 0xfffded : 0xdce4fb,
        wing(0.165, 0, 0.178),
        wing(0.71, 0.28, -0.46),
        wing(1.03, 0.07, -0.73),
        wing(0.71, -0.26, -0.442),
      );
  }
}

function hardwood(b, detail) {
  if (!detail) {
    b.rod([0, -0.24, 0], [0.039, 0.624, 0.042], 0.032, 0x855a56, 4, 0.014);
    // Three asymmetrical heads on the distant tree, so the near sprays do
    // not reveal a ball at the centre of the crown as the car draws close.
    for (const [x, y, z, w] of [
      [-0.105, 0.48, 0.121, 0.241],
      [0.17, 0.417, -0.032, 0.244],
      [-0.017, 0.544, -0.094, 0.238],
    ]) {
      const head = (k, h, r) =>
        Array.from({ length: 5 }, (_, i) => {
          const a = (tau * i) / 5 + k + 0.68 * y;
          return [x + w * r * cos(a), y + h + 0.034 * sin(2.1 * i + k), z + w * r * sin(a)];
        });
      b.skin(
        [[[x * 0.41, y - 0.064, z * 0.41]], head(0, 0.037, 0.917), head(0.47, 0.24, 0.85), [[x + 0.034, y + 0.35, z]]],
        (i) => [0x9fa992, 0xdde2c7, 0xfffce9][i],
      );
    }
    return;
  }
  const r = seeds(349);
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4,
      d = 0.18 + r() * 0.127,
      q = 0.46 + r() * 0.365;
    const x = d * cos(a),
      z = d * sin(a),
      y = Math.min(0.808, q);
    const of = (u, v, w) => [0.031 + x * u - z * w, v, 0.024 + z * u + x * w];
    const shoulder = of(0.42, y - 0.18, 0.32);
    if (k % 2 === 1) {
      b.rod([0, 0.166, 0], shoulder, 0.025, 0x976866, 4, 0.012);
      b.rod(shoulder, of(1, y, 0.03), 0.013, 0x855756, 4, 0.008);
    }
    const w = 0.132 + r() * 0.079;
    b.profile(
      of(0.943, y, 0),
      [
        [-0.117, 0],
        [-0.036, w * 0.79],
        [0.047, w],
        [0.13, w * 0.53],
        [0.15, 0],
      ],
      (i) => [0xa6b4a4, 0xc9d1c1, 0xe4eac2, 0xfffcd7][i],
      5,
    );
    for (let j = 0; j < 11; j++) {
      const t = j * 2.4,
        f = 0.763 + r() * 0.433,
        u = Math.cos(t) * f,
        v = Math.sin(t) * f;
      const p = (dx, dz, h) => [x + 0.03 + (u + dx) * w, y + 0.099 * (1.11 - f) + h, z + (v + dz) * w];
      b.face(
        choose(r, [0xf6f3cc, 0xffeb99, 0xd7e3d3, 0xc3ddda]),
        p(-0.37, 0, -0.038),
        p(0.09, -0.07, 0.079),
        p(0.3, 0.21, 0.005),
        p(-0.01, 0.22, -0.023),
      );
    }
  }
}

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
    [ring(1.18, -1.26, 0), ring(1, 0.189, 0.064), ring(0.91, 0.236, 0), ring(0.687, 0.558, -0.146), ring(0.436, 0.765, -0.301)],
    (i) => [0xa79eae, 0xffeec8, 0xd9d1cf, 0xeff1e7, 0xf6f0de][i],
    true,
  );
}

function grass(b) {
  const r = seeds(38);
  for (let i = 0; i < 14; i++) {
    const x = r() - 0.5,
      z = r() - 0.5,
      t = r() * PI,
      h = 0.27 + r() * 0.7;
    const p = (v, u) => [x + v * cos(t) + 0.23 * u, -0.21 + h * u, z - v * sin(t) + 0.084 * u];
    b.face(i % 4 ? 0xd6d0bf : 0xf1eecc, p(-0.053, 0), p(0.047, 0), p(0.019, 1.14));
    if (i % 4 === 0) b.face(0xffe4b9, p(-0.039, 1), p(0.064, 1.18), p(0.008, 1.41));
  }
}

function flowers(b) {
  const r = seeds(473);
  for (let k = 0; k < 10; k++) {
    const x = r() - 0.5,
      z = r() - 0.5,
      h = 0.46 + r() * 0.44;
    const p = (u, v, w) => [x + u + 0.06 * v, v * h, z + w];
    b.face(0x497251, p(-0.023, -0.32, -0.028), p(0.025, -0.3, 0.025), p(0.07, 1, 0));
    b.face(0x749442, p(0.035, 0.34, 0), p(0.15, 0.39, -0.115), p(0.26, 0.66, -0.22));
    for (let j = 0; j < 3; j++) {
      const a = j * 2.39,
        dx = 0.09 * cos(a),
        dz = 0.09 * sin(a);
      b.face(0xfff9de, p(0.04, 1, 0), p(dx, 1.08, dz), p(-dz, 1.139, dx), p(-dx, 1.06, -dz));
    }
  }
}

// Static transforms are kept in compact bin lists. A driver never uploads an
// entire forest on each frame. Distances are reconsidered after two metres
// of travel or a turn. The summit and the flight get the longer silhouettes.
function stand(ctx, label, material, draw, positions, reach, detail = false) {
  if (!positions.length) return null;
  const b = workshop();
  draw(b);
  const g = b.finish();
  const mesh = new T.InstancedMesh(g, material, positions.length);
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
  const m = new T.Matrix4();
  function chooseAt(eye, dx, dz, aerial, tangent) {
    const max = aerial && !detail ? 365 : reach * (ctx.phone ? (detail ? 0.54 : 0.636) : 1);
    let n = 0;
    for (const [x, y, z, yaw, w, h, d, c] of positions) {
      const u = x - eye.x,
        v = z - eye.z,
        dy = y - eye.y;
      if (u * u + v * v + dy * dy > max * max) continue;
      const forward = u * dx + v * dz;
      if (!aerial && (forward < -15 || Math.abs(u * dz - v * dx) > Math.max(0, forward) * tangent + 16)) continue;
      // Do not park a trunk between a swung-around camera and the car.
      if (u * u + v * v < 14 && dy + h > -0.65) continue;
      const co = cos(yaw),
        si = sin(yaw);
      m.set(w * co, 0, d * si, x, 0, h, 0, y, -w * si, 0, d * co, z, 0, 0, 0, 1);
      mesh.setMatrixAt(n, m);
      color.setRGB(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
      mesh.setColorAt(n, color);
      n++;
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

export function woods(ctx) {
  const { height, clear, land, climate, stone, leaves } = ctx;
  const pines = [],
    frost = [],
    groves = [],
    rocks = [],
    tufts = [],
    thistles = [];
  const r = seeds(1089);
  function rock(x, y, z, s, sx, h, sz, t) {
    const c = choose(r, dry(s) ? ochre : shale);
    rocks.push([x, y - 0.24 * h, z, t, sx, h, sz, c]);
  }
  function tree(x, y, z, s, h) {
    const cold = winter(s);
    const spire =
      cold || (s > 2930 && s < 3184) || (s > 3350 && r() < 0.68) || (s > 855 && s < 980) || (s > 1360 && s < 1750 && r() < 0.77);
    const stand = cold ? frost : spire ? pines : groves;
    const c = choose(
      r,
      cold ? [0xb1cddd, 0xabc7d4, 0xbcd2dd, 0x8face0] : spire ? fir : dry(s) ? live : (s > 850 && s < 969) || s > 2550 ? maple : birch,
    );
    const size = (spire ? 1 : 0.84) * h * (0.77 + 0.46 * r());
    stand.push([x, y, z, tau * r(), size, h, size * (0.78 + 0.33 * r()), c]);
  }
  // Several scales of patchiness break up the forest edge without rows.
  for (let z0 = -300; z0 < 310; z0 += 5.52)
    for (let x0 = -285; x0 < 310; x0 += 5.52) {
      const x = x0 + r() * 5.42,
        z = z0 + r() * 5.42,
        y = height(x, z);
      if (y < 0.26 || !clear(x, z, 5.9)) continue;
      const cliff = Math.max(Math.abs(height(x + 1, z) - height(x - 1, z)), Math.abs(height(x, z + 1) - height(x, z - 1))) > 2.8;
      const s = climate(x, z);
      const wet = winter(s),
        pasture = dry(s),
        high = y > 36;
      const k = 0.52 + 0.184 * sin(x * 0.102 - z * 0.064) + 0.23 * sin(z * 0.207 + 0.41 * sin(x * 0.19)) + 0.11 * sin(z * 0.46 + x * 0.38);
      if (!cliff && r() < (wet ? 0.91 : pasture ? 0.27 : high ? 0.34 : 0.7) * k) tree(x, y, z, s, 4.76 + r() * (wet ? 7.4 : 5.82));
      else if (r() < (cliff ? 0.72 : 0.49) && Math.abs(y - height(x + 2, z)) + 0.77 * Math.abs(y - height(x, z + 2)) > 1.35)
        rock(x, y, z, s, 1.5 + r() * 2.34, 1.5 + r() * 3.17, 1.61 + r() * 1.9, tau * r());
    }
  // Natural irregular cuts and low flowers by the open road. Nothing is
  // placed on decks or where a fork, porch or original room occupies the bank.
  for (let s = 0; s < ctx.road.length; s += 1.33) {
    if ((s >= 223 && s <= 323) || (s >= 2981 && s < 3083)) continue;
    const cliff =
      (s > 925 && s < 1042) || (s > 1312 && s < 1452) || (s > 1545 && s < 1750) || (s >= 1974 && s < 2092) || (s > 3068 && s < 3490);
    for (const e of sides) {
      const d = e * (8.32 + r() * 6.8),
        p = land(s, d);
      if (p.y > 0.24 && clear(p.x, p.z, 4.64)) {
        const rise = p.y - ctx.road.at(s).y;
        if (cliff && r() < 0.52 && (rise > 1.29 || r() < 0.36))
          rock(p.x, p.y, p.z, s, 1.51 + r() * 1.6, 2.21 + r() * 4.6, 1.67 + r() * 1.94, p.yaw + 0.24 * r());
        else if (Math.abs(rise) < 7.3 && r() < (winter(s) ? 0.72 : dry(s) ? 0.072 : s > 3462 ? 0.103 : 0.25))
          tree(p.x, p.y, p.z, s, 3.18 + r() * (cliff ? 7.2 : 5.9));
      }
      if (winter(s)) continue;
      const q = land(s, e * (3.58 + r() * 1.64));
      if (q.y < 0.06 || !clear(q.x, q.z, 0.42)) continue;
      const size = 0.57 + r() * 0.86;
      const c = choose(r, dry(s) ? [0xba983f, 0xd5b55d, 0xd6b16a, 0xc8af65] : [0x9ba952, 0x91bc69, 0xb4c559, 0x86b356, 0x749a54]);
      tufts.push([q.x, q.y, q.z, tau * r(), size, 0.41 + r() * 0.63, size, c]);
      if (r() < (dry(s) ? 0.46 : 0.207)) {
        const petals = choose(r, dry(s) ? [0x738bf8, 0x687eda, 0xf78662] : [0xffba2c, 0xfff9e7, 0xe46697, 0xfcdeaa]);
        thistles.push([q.x, q.y, q.z, tau * r(), size, 0.56 + r() * 0.46, size, petals]);
      }
    }
  }
  const layers = [
    stand(ctx, 'The pine woods', leaves, (b) => spruce(b, false), pines, 184),
    stand(ctx, 'Pine boughs', leaves, (b) => spruce(b, true), pines, 58, true),
    stand(ctx, 'Winter woods', leaves, (b) => spruce(b, false, true), frost, 188),
    stand(ctx, 'Snow caught on branches', leaves, (b) => spruce(b, true, true), frost, 63, true),
    stand(ctx, 'The deciduous canopy', leaves, (b) => hardwood(b, false), groves, 185),
    stand(ctx, 'Leaves at the edge of the clearing', leaves, (b) => hardwood(b, true), groves, 51, true),
    stand(ctx, 'Knife strokes over the outcrops', stone, tor, rocks, 156),
    stand(ctx, 'Grasses at the verge', leaves, grass, tufts, 37, true),
    stand(ctx, 'Bluebonnets and wildflowers', leaves, flowers, thistles, 31, true),
  ].filter(Boolean);
  const eye = new T.Vector3(Infinity, 0, 0),
    axis = new T.Vector3(),
    next = new T.Vector3();
  return (camera) => {
    camera.getWorldDirection(next);
    if (camera.position.distanceToSquared(eye) < 1.84 && next.dot(axis) > 0.996) return;
    eye.copy(camera.position);
    axis.copy(next);
    const aerial = Math.abs(axis.y) > 0.74 || eye.y > 85;
    const tangent = Math.max(1.28, camera.aspect * 1.18);
    for (const layer of layers) layer(eye, axis.x, axis.z, aerial, tangent);
  };
}
