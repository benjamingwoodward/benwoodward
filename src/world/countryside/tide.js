// Rock exposed on the lee of the headlands. Three different sizes of
// fracture, from the two ends of a sea arch down to the stones at its foot.
// All stems are in sea coordinates, below the moving surface at the bottom.
import { choose, move, seeds, sides, tau, workshop } from './studio.js';
import { flock } from '../look/air/currents-flight.js';
const { sin, cos } = Math;
const basalt = [0x625675, 0x68657b, 0x7f7379, 0x76686e, 0x675b70, 0x504c67];
const stone = [0x957f7b, 0xa69986, 0x95877d, 0xbab0a0],
  salt = [0xc7bda0, 0xb5a589, 0x968f82];

// A low, glacially worn ridge just before the first birches. Each slab
// has a wet foot, a split along the bedding and one sun-bleached shoulder.
function skerries(ctx) {
  const b = workshop(), r = seeds(834);
  function slab(x, z, radius, high, turn) {
    const rim = Array.from({ length: 9 }, (_, i) => {
      const a = turn + (i + .19 * r()) * tau / 9, wide = radius * (.87 + .13 * r());
      const u = wide * cos(a), v = wide * sin(a);
      return [u, v, (.17 * u - .28 * v) / radius + .1 * (r() - .5)];
    });
    const ring = (level, size, lean) => rim.map(([u, v, slope]) => [
      x + u * size + .32 * lean, level * (1 + slope), z + v * size + radius * lean,
    ]);
    const layers = [
      ring(-2.4, 1, 0), ring(.26, 1, 0), ring(.5 * high, .84, .02),
      ring(.57 * high, .79, .03), ring(.63 * high, .84, .05),
      ring(.87 * high, .63, .18), ring(high, .35, .34),
    ];
    b.skin(layers, (i) => i === 0 ? 0x434660 : i === 2 ? 0x534d66 :
      choose(r, i === 1 ? basalt : i < 5 ? stone : salt));
    const top = layers.at(-1);
    for (let i = 1; i < top.length - 1; i++) b.face(choose(r, salt), top[0], top[i], top[i + 1]);
    // The broken lip of the swell follows the waterline, with shorter
    // flecks of reflected sky farther out.
    for (let j = 0; j < 22; j++) {
      const a = tau * (j + r() * .4) / 22, q = .15 + .21 * r(), h = .09 + .055 * r();
      const rad = radius + .03 + r() ** 2 * 1.47;
      const lip = (s, w) => [x + (rad + w) * cos(a + s), h, z + (rad + w) * sin(a + s)];
      b.face(choose(r, [0x6eabb8, 0xa3d6d6, 0xe6f4f0]), lip(0, 0), lip(.45 * q, .24), lip(q, .1), lip(.65 * q, -.1));
    }
    ctx.solids?.add({ m: 'rock', at: [x, -1, z], w: 2 * radius, d: 0, h: 1 + 1.36 * high });
  }
  slab(222.8, -211.75, 2.9, 1.12, .81);
  slab(224.1, -205.55, 4.15, 3.59, .23);
  slab(226.7, -199.23, 3.47, 2.03, .52);
  ctx.display('Skerries below the birches', b, 116, false, true);
}

function stacks(ctx, kit, x, z, seaGate = false) {
  const r = seeds(Math.floor(x + 398)),
    b = workshop(),
    detail = workshop();
  function spire(x, z, height, w, d, lean = 0) {
    const sides = 7,
      turn = r() * tau,
      slope = (r() - 0.36) * 0.53;
    const rim = Array.from({ length: sides }, (_, i) => {
      const angle = turn + (tau * (i + 0.24 * r())) / sides;
      return [w * cos(angle) * (0.8 + 0.27 * r()), d * sin(angle) * (0.78 + 0.36 * r()), r() - 0.5];
    });
    function ring(h, width) {
      const t = Math.max(0, h / height);
      return rim.map(([u, v, n]) => [x + u * width + lean * t, h + t * (slope * u + n * Math.min(w, 3)), z + v * width + 0.06 * h]);
    }
    const layers = [
      ring(-4, 1.48),
      ring(0.69, 1.28),
      ring(height * 0.27, 1.09),
      ring(height * 0.61, 0.9),
      ring(height * 0.62, 0.929),
      ring(height * 0.839, 0.78),
      ring(height * 0.947, 0.61),
      ring(height, 0.43),
    ];
    const tint = choose(r, basalt);
    b.skin(layers, (i) => (i === 0 ? 0x39384d : i === 1 || i === 4 ? tint : i === 3 || i === 6 ? choose(r, stone) : choose(r, basalt)));
    for (let i = 1; i < sides - 1; i++) b.face(choose(r, salt), layers[7][0], layers[7][i], layers[7][i + 1]);
    // Foam collects along the broken line of the water, widening at the
    // end of each slab. Here the wet band should stay deep violet.
    for (let j = 0; j < 32; j++) {
      const a = (tau * j) / 32,
        rad = 1.21 + 0.37 * r(),
        dx = w * rad * cos(a),
        dz = d * rad * sin(a);
      const lip = (u, v) => [x + dx * u - dz * v, 0.18 + 0.23 * r(), z + dz * u + dx * v];
      detail.face(choose(r, [0x77aab5, 0x89bebf, 0xe9f3e8]), lip(0.94, 0), lip(1.1, 0.071), lip(0.99, 0.319), lip(0.93, 0.142));
    }
    ctx.solids?.add({ m: 'rock', at: [x, -1, z], w: 2.14 * Math.max(w, d), d: 0, h: height + 1.2 });
  }
  if (seaGate) {
    spire(x + 3, z - 7.7, 18.3, 4.85, 4.21, -0.72);
    spire(x - 3.3, z + 8.5, 23.66, 5.2, 5.15, 0.62);
    spire(x - 6, z + 13.1, 14.7, 4.3, 3.45, -0.54);
    spire(x - 1.53, z - 10.06, 10.24, 2.13, 3.41, 0.86);
    spire(x - 2.61, z - 7.03, 6.38, 2.79, 2.16, -1.46);
    spire(x - 6.2, z + 6.4, 11.61, 2.07, 2.92, 1.45);
    spire(x - 9.51, z + 8.03, 5.88, 2.6, 2.13, 0.93);
    // Upper bridge eroded into an uneven catenary. The middle is clear
    // for a boat. A seam of ochre runs up over the brick-violet stone.
    const rows = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        v = (t - 0.5) * 16.2,
        u = -0.395 * v + 0.84 * r() + sin(t * 7.63) * 0.75;
      const lo = 10.88 - 7.1 * (1 - 2 * t) ** 2 + 0.99 * r(),
        hi = 15.48 + t * 3.87 + 1.42 * r() + 1.12 * sin(t * 10.7);
      rows.push([
        [x + u - 2.91, lo, z + v],
        [x + u + 2.17, lo - 0.29, z + v],
        [x + u + 2.77, hi - 0.72, z + v],
        [x + u + 1.43, hi + 0.42, z + v],
        [x + u - 1.57, hi, z + v],
        [x + u - 2.61, hi - 0.84, z + v],
        [x + u - 2.31, lo + 1.29, z + v],
        [x + u - 2.47, lo + 1.15, z + v],
      ]);
    }
    b.skin(rows, (_, j) =>
      j === 0 ? 0x34334e : j === 3 ? choose(r, [0x879652, 0x737955, 0xb6a673]) : j === 6 ? choose(r, stone) : choose(r, basalt),
    );
    for (let j = 1; j < rows.length; j++) {
      const lip = rows[j][4],
        foot = rows[j][5];
      const n = r() > 0.41 ? 4 : 1;
      for (let i = 0; i < n; i++) {
        const u = r(),
          v = rows[j - 1][4],
          q = move(lip, (v[0] - lip[0]) * u - 0.16, (v[1] - lip[1]) * u, (v[2] - lip[2]) * u);
        detail.face(
          choose(r, [0x4d643c, 0x82904e, 0x809c4c]),
          move(q, 0.25, 0.14, 0.53),
          move(q, -0.327, 0.07, -0.39),
          move(foot, -0.38, -1.64 * r(), -0.13),
        );
      }
    }
    ctx.motion(flock(kit, 'gull', [x - 6.92, 27.6, z - 5.67], 9.3, 7.7, 0.438));
  } else {
    spire(x, z, 9.72, 3.21, 3.44, -0.439);
    spire(x + 2.8, z - 4.76, 6.23, 2.62, 3.74, -0.53);
  }
  for (let i = 0; i < (seaGate ? 24 : 13); i++) {
    const e = i % 2 === 0 ? 1 : -1,
      v = seaGate ? e * (7.4 + r() * 13.4) : e * r() * 9.34;
    const u = seaGate ? -0.41 * v + (r() - 0.5) * 13.6 : (r() - 0.5) * 11;
    spire(x + u, z + v, 0.68 + 4.65 * r() * r(), 0.74 + 1.54 * r(), 0.73 + 2.12 * r(), 0.14);
  }
  ctx.display('Salt on the basalt', b, seaGate ? 152 : 93);
  ctx.display('Surf over the reef', detail, 81, false);
}

// The two gulls awaiting the launch sit on separate mooring heads. One
// has its head tilted toward the water. The other looks back over the quay.
function gull(b, pt, yaw, look) {
  const gray = 0x9099ae,
    white = 0xfffceb,
    dark = 0x2c3144,
    yellow = 0xeeb24c;
  const [x, y, z] = pt;
  const p = (a, h, v) => [x + a * cos(yaw) - v * sin(yaw), y + h, z - a * sin(yaw) - v * cos(yaw)];
  const neck = p(0, look ? 0.31 : 0.39, 0.21);
  for (const e of sides) {
    b.rod(p(0.064 * e, 0, 0), p(0.054 * e, 0.171, 0), 0.013, yellow, 4);
    b.rod(p(0.066 * e, 0, -0.027), p(0.076 * e, 0.009, 0.077), 0.017, yellow, 4, 0.006);
  }
  const section = (v, w, top, bottom) =>
    Array.from({ length: 9 }, (_, i) => p(w * cos((tau * i) / 9), bottom + (top - bottom) * (0.5 + 0.5 * sin((tau * i) / 9)), v));
  b.skin(
    [
      section(-0.39, 0.1, 0.278, 0.232),
      section(-0.21, 0.117, 0.32, 0.183),
      section(-0.02, 0.149, 0.346, 0.105),
      section(0.134, 0.132, 0.326, 0.11),
      section(0.212, 0.078, 0.307, 0.167),
    ],
    (i, j) => (i === 0 ? dark : j < 4 && i < 3 ? gray : white),
    true,
  );
  b.profile(
    neck,
    [
      [-0.136, 0.054],
      [-0.074, 0.112],
      [0.017, 0.125],
      [0.087, 0.083],
      [0.109, 0.012],
    ],
    white,
    8,
  );
  b.rod(p(0, neck[1] - y, 0.29), p(0, neck[1] - y - (look ? 0.071 : 0.034), 0.446), 0.043, yellow, 6, 0.012, true);
  for (const e of sides)
    b.rod(
      move(neck, e * 0.094 * cos(yaw), 0.039, -e * 0.094 * sin(yaw)),
      move(neck, e * 0.118 * cos(yaw), 0.038, -e * 0.118 * sin(yaw)),
      0.019,
      dark,
      6,
      0.012,
      true,
    );
}

function quay(ctx) {
  const { road } = ctx,
    r = seeds(236),
    b = workshop();
  // The heads match the pitch of the supporting piles in crossings.js.
  for (const [i, e] of [
    [3, -1],
    [7, 1],
    [14, -1],
    [19, -1],
  ]) {
    const s = 232 + i * 4.25;
    const { x, y, z, yaw } = road.at(s, e * (road.width(s) * 0.5 + 0.412));
    gull(b, [x, y + 0.892, z], yaw + e * (0.578 + r() * 1.18), i === 7 || i === 14);
  }
  // Knots, net floats and boathooks are all on the seaward face. No
  // projecting hardware reaches the deck or the travelling ferry.
  for (const i of [1, 4, 7, 10, 13, 17]) {
    const s = 232 + i * 4.25 + 0.84;
    const e = i % 3 === 1 ? -1 : 1;
    const at = (v, h, off) => {
      const q = road.at(s + v, e * (road.width(s + v) * 0.5 + off));
      return [q.x, q.y + h, q.z];
    };
    for (const v of [0.15, 0.79]) {
      b.rod(at(v, -2.92, 0.75), at(v, 0.56, 0.75), 0.044, 0x725551, 5);
      b.rod(at(v, 0.56, 0.75), at(v, 0.59, 0.5), 0.044, 0xf6e6c4, 5);
    }
    for (let j = 0; j < 11; j++) b.rod(at(0.14, 0.37 - 0.294 * j, 0.73), at(0.82, 0.37 - 0.294 * j, 0.73), 0.038, 0xb6966c, 5);
    const hemp = 0xb49356;
    let last = at(1.06, 0.57, 0.46);
    for (let j = 1; j <= 15; j++) {
      const v = j / 15,
        u = 1.07 + v * 1.81,
        h = 0.5 - 2.27 * v * (1 - v);
      const next = at(u, h, 0.516);
      b.rod(last, next, 0.023, hemp, 4);
      if (j % 3 === 2)
        b.profile(
          next,
          [
            [-0.143, 0.066],
            [-0.075, 0.12],
            [0.087, 0.119],
            [0.152, 0.06],
          ],
          (k) => (k === 1 ? 0xffecd0 : i % 2 ? 0xbb4842 : 0xf4b03d),
          7,
        );
      last = next;
    }
  }
  ctx.display('On the mooring heads', b, 35, false);
}

export function tide(ctx, kit) {
  quay(ctx);
  skerries(ctx);
  stacks(ctx, kit, 296.8, 3.2, true);
  stacks(ctx, kit, 295.7, -38.2);
  stacks(ctx, kit, -260, -62.5);
}
