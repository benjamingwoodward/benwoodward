// Three stops on the night road. The first sits just past the bend so the
// billboard remains the only light ahead on the highway.
import { glow, sides, tau, workshop } from './studio.js';
import { rig } from '../look/air/currents-rig.js';

const ink = 0x243544,
  green = 0x286769,
  red = 0xbc4935,
  pine = 0xdba568,
  wood = 0x815039,
  brass = 0xe1ad56,
  cream = 0xffe3b1,
  light = glow(0xffcf86, 0.76);

// Each stop is one batch. Local +z faces the road. The same survey
// point sets the model, the bottoms of the footings and the car limits.
function site(ctx, s, u, turn, rise) {
  const b = workshop(),
    p = ctx.road.at(s, u),
    yaw = p.yaw - Math.sign(u) * Math.PI * 0.5 + turn,
    c = Math.cos(yaw),
    a = Math.sin(yaw);
  const at = (x, y, z) => [p.x + c * x + a * z, p.y + rise + y, p.z - a * x + c * z];
  function foot(x, z) {
    const [X, Y, Z] = at(x, 0, z);
    return ctx.height(X, Z) - Y;
  }
  function box(x, y, z, w, h, d, paint, angle = 0) {
    b.box(at(x, y, z), [w, h, d], paint, yaw + angle);
  }
  function solid(x, y, z, w, d, h) {
    ctx.solids?.add({ at: at(x, y, z), ax: [c, 0, -a], w, d, h, m: 'wood' });
  }
  return { b, at, box, foot, solid };
}

function wheel({ b, at }, x, z, r) {
  const point = (i, radius, offset) => {
    const t = (tau * i) / 16;
    return at(x + radius * Math.cos(t), r + radius * Math.sin(t), z + offset);
  };
  const ring = (radius, offset) => Array.from({ length: 16 }, (_, i) => point(i, radius, offset));
  b.skin([ring(r - 0.043, -0.027), ring(r, -0.027), ring(r, 0.027), ring(r - 0.043, 0.027)], ink);
  b.skin([ring(r - 0.043, 0.027), ring(r - 0.059, 0.027)], pine);
  b.rod(at(x, r, z - 0.072), at(x, r, z + 0.072), 0.052, brass, 7, 0.052, true);
  for (let j = 0; j < 16; j += 2) b.rod(at(x, r, z), point(j, r - 0.043, 0.021), 0.009, pine, 3);
}

function coffee(ctx) {
  const stop = site(ctx, 2798.35, -6.52, -0.291, 0.71),
    { b, at, box, solid } = stop;
  box(0, -0.355, 0, 5.51, 0.65, 2.331, 0x69636a);
  for (let i = -5; i <= 5; i++) box(i * 0.501, -0.045, 0, 0.491, 0.09, 2.416, i % 3 ? 0xa69582 : 0xb09e8a);
  box(0, -0.388, 1.359, 2.632, 0.46, 0.327, 0x978573);
  solid(-0.71, -0.47, 0, 2.68, 1.346, 3.04);
  solid(1.764, -0.39, 0.38, 1.78, 0.525, 1.54);

  // A pushcart with a canvas awning, scalloped valance and an enamel cup
  // on the front. The lamps tuck up under the forward edge of the awning.
  const x = -0.731;
  box(x, 0.639, 0, 2.32, 0.804, 1.07, green);
  for (const e of sides) {
    wheel(stop, x + e * 0.871, 0.608, 0.31);
    for (const f of sides) {
      box(x + e * 1.08, 1.448, f * 0.46, 0.067, 2.283, 0.067, wood);
      b.rod(at(x + e * 1.08, 2.356, f * 0.927), at(x + e * 1.08, 2.797, 0), 0.047, wood, 4);
    }
    box(x + e * 1.192, 0.208, -0.441, 0.083, 0.415, 0.083, ink);
    box(x, 0.684 + e * 0.249, 0.545, 2.299, 0.042, 0.038, glow(brass, 0.037));
  }
  box(x, 1.065, 0, 2.569, 0.124, 1.29, glow(pine, 0.065));
  box(x, 2.784, 0, 2.822, 0.072, 0.086, wood);
  for (let j = 0; j < 9; j++) {
    const u = x + (j - 4) * 0.314,
      color = glow(j % 2 ? cream : red, 0.032);
    const seam = (d) => [
      at(u + d, 2.355, -0.967),
      at(u + d, 2.821, 0),
      at(u + d, 2.529, 0.528),
      at(u + d, 2.355, 0.967),
      at(u + d, 2.184, 0.967),
    ];
    b.skin([seam(-0.157), seam(0.157)], color, false, false);
    b.face(
      color,
      at(u - 0.157, 2.184, 0.967),
      at(u - 0.088, 2.126, 0.967),
      at(u + 0.088, 2.126, 0.967),
      at(u + 0.157, 2.184, 0.967),
    );
    if (j % 2 === 0) {
      box(u, 2.236, 0.705, 0.039, 0.432, 0.039, ink);
      b.profile(
        at(u, 2.026, 0.705),
        [
          [-0.095, 0],
          [0, 0.082],
          [0.091, 0.032],
        ],
        light,
        7,
      );
    }
  }
  const enamel = glow(cream, 0.073);
  b.face(
    enamel,
    at(x - 0.217, 0.819, 0.549),
    at(x + 0.217, 0.819, 0.549),
    at(x + 0.14, 0.597, 0.549),
    at(x - 0.14, 0.597, 0.549),
  );
  box(x, 0.547, 0.556, 0.529, 0.043, 0.028, enamel);
  box(x + 0.232, 0.714, 0.546, 0.147, 0.127, 0.012, enamel);
  box(x + 0.24, 0.714, 0.557, 0.082, 0.073, 0.011, green);
  for (const u of [x - 0.851, x - 0.446]) {
    b.profile(
      at(u, 1.127, -0.116),
      [
        [0, 0.161],
        [0.115, 0.144],
        [0.188, 0.176],
        [0.536, 0.176],
        [0.606, 0.094],
      ],
      (j) => glow(j === 2 ? 0xa9724f : brass, 0.081),
      10,
    );
    box(u, 1.333, 0.11, 0.054, 0.051, 0.184, ink);
    box(u, 1.417, 0.179, 0.055, 0.148, 0.046, red);
  }
  for (let j = 0; j < 4; j++) {
    const cup = at(x + 0.114 + 0.213 * j, 1.127, 0.298 - 0.07 * (j % 2));
    b.profile(
      cup,
      [
        [0, 0.059],
        [0.046, 0.067],
        [0.114, 0.076],
        [0.178, 0.082],
      ],
      (i) => (i === 1 ? red : enamel),
      8,
    );
  }
  // A bike against the rail, its front wheel just short of the first
  // concrete pier. The laptop bag has gone inside with its owner.
  for (const e of sides) {
    const u = 1.713 + e * 0.559;
    box(u, 0.402, -0.112, 0.063, 0.814, 0.063, ink);
    wheel(stop, u, 0.381, 0.361);
  }
  box(1.713, 0.808, -0.112, 1.177, 0.057, 0.058, ink);
  const frame = [
    [1.154, 0.361],
    [1.595, 0.802],
    [1.692, 0.285],
    [2.117, 0.815],
    [2.272, 0.361],
  ];
  for (const [i, j] of [
    [0, 1],
    [0, 2],
    [1, 2],
    [1, 3],
    [2, 3],
    [3, 4],
  ]) {
    b.rod(at(...frame[i], 0.381), at(...frame[j], 0.381), 0.031, red, 5);
  }
  b.rod(at(1.595, 0.789, 0.381), at(1.56, 0.962, 0.381), 0.032, ink);
  box(1.55, 0.978, 0.381, 0.273, 0.077, 0.146, wood);
  b.rod(at(2.119, 0.801, 0.381), at(2.056, 1.071, 0.381), 0.032, ink);
  box(2.056, 1.069, 0.381, 0.052, 0.055, 0.552, ink);
  b.rod(at(1.692, 0.285, 0.38), at(1.692, 0.285, 0.453), 0.103, ink, 10, 0.103, true);
  b.rod(at(1.692, 0.285, 0.456), at(1.809, 0.376, 0.456), 0.021, brass);
  box(1.811, 0.374, 0.528, 0.079, 0.039, 0.157, ink);
  for (const e of sides) b.rod(at(1.154, 0.361 + e * 0.043, 0.442), at(1.692, 0.285 + e * 0.097, 0.442), 0.011, wood, 3);
  ctx.display('Coffee outside the hall', b, 105);
}

function dispatch(ctx) {
  // The shop faces obliquely into the turn. Match the existing threshold
  // and stop the apron short of its downhill corner beside the road.
  const { b, at, box, solid } = site(ctx, 2908, 8.36, 0.568, 0.073);
  for (let j = 0; j < 16; j++) {
    const x = -2.818 + 0.507 * j;
    box(x, -0.186, 3.368, 0.499, 0.372, 1.335, j % 3 === 0 ? 0x94857c : 0xad9985);
    box(x, 0.009, 3.927, 0.49, 0.018, 0.119, j % 2 ? ink : brass);
  }
  box(0.849, -0.181, 4.081, 7.901, 0.312, 0.08, 0x574e4a);
  for (const x of [-2.013, 2.693]) box(x, 0.012, 3.274, 0.052, 0.02, 1.045, cream);

  function parcel(x, y, w, h, d, color) {
    const z = 3.303;
    box(x, y + h / 2, z, w, h, d, glow(color, 0.043));
    box(x - w * 0.173, y + h / 2, z, 0.062, h + 0.019, d + 0.026, glow(pine, 0.061));
    box(x + w * 0.197, y + h * 0.57, z + d / 2, 0.219, 0.128, 0.018, glow(cream, 0.042));
    for (let j = 0; j < 4; j++)
      box(x + w * 0.197 + j * 0.031 - 0.049, y + h * 0.57, z + d / 2 + 0.012, j % 2 ? 0.013 : 0.022, 0.079, 0.009, ink);
  }
  // The two-wheel dolly holds the outgoing batch. Leave the live belt
  // and the person operating it visible through the open bay.
  for (const e of sides) {
    const x = 4.025 + e * 0.328;
    box(x, 0.862, 2.893, 0.074, 1.486, 0.083, red);
    b.rod(at(x, 1.58, 2.892), at(x, 1.712, 2.629), 0.045, red, 6);
    b.rod(at(x - 0.091, 0.144, 2.862), at(x + 0.091, 0.144, 2.862), 0.142, ink, 9, 0.142, true);
    box(-1.433 + e * 0.401, 0.068, 3.317, 0.107, 0.138, 0.852, wood);
  }
  box(4.025, 0.139, 3.278, 0.894, 0.082, 0.842, red);
  box(4.025, 1.706, 2.643, 0.708, 0.087, 0.082, ink);
  for (let j = 0; j < 5; j++) box(-1.433, 0.173, 3.02 + j * 0.153, 1.054, 0.075, 0.132, pine);
  parcel(4.025, 0.181, 0.852, 0.483, 0.713, 0xd79352);
  parcel(3.989, 0.665, 0.728, 0.492, 0.657, 0xae663c);
  parcel(4.056, 1.157, 0.572, 0.261, 0.553, 0xd9a35d);
  parcel(-1.44, 0.211, 0.952, 0.407, 0.66, 0xb16a3a);
  parcel(-1.54, 0.618, 0.67, 0.288, 0.537, 0xd89a52);
  solid(4.025, 0, 3.262, 0.918, 0.875, 1.493);
  solid(-1.433, 0, 3.296, 1.054, 0.846, 0.898);
  ctx.display('The dispatch apron', b, 87);
}

function lookout(ctx) {
  // The trees below this notch grow up through a six-metre drop. Build
  // the seaward edge out on piles rather than levelling the hillside.
  const { b, at, box, foot, solid } = site(ctx, 3461.35, 5.14, 0, 0.071);
  for (const x of [-2.117, 0, 2.117]) {
    const y = foot(x, -1.652) - 0.29;
    box(x, y * 0.5, -1.652, 0.25, -y, 0.247, wood);
    box(x, -0.221, 0, 0.251, 0.3, 3.726, 0x603e32);
    b.rod(at(x, -2.62, -1.652), at(x, -0.211, 0.917), 0.15, wood, 4);
    box(x, y + 0.535, -1.652, 0.486, 1.121, 0.475, 0x696469);
  }
  for (let j = -8; j <= 8; j++) box(j * 0.267, -0.059, 0, 0.258, 0.118, 3.751, [0xa97349, 0x986749, 0xad7c53][(j + 9) % 3]);
  box(0, 0.391, -1.702, 0.124, 1.069, 0.131, wood);
  for (const y of [0.281, 0.593, 0.898]) {
    const cap = y > 0.8;
    box(0, y, -1.702, 4.287, cap ? 0.089 : 0.032, cap ? 0.123 : 0.032, cap ? pine : ink);
    // Leave a walk-in gap on the landward side.
    for (const e of sides) box(e * 1.465, y, 1.702, 1.363, cap ? 0.089 : 0.032, cap ? 0.123 : 0.032, cap ? pine : ink);
  }
  for (const e of sides) {
    const x = e * 2.117;
    b.rod(at(x, -3.814, -1.659), at(0, -0.298, -1.659), 0.117, wood, 4);
    box(x, 0.898, 0, 0.127, 0.099, 3.56, pine);
    for (const z of [-1.702, 0, 1.702]) box(x, 0.422, z, 0.129, 1.082, 0.131, 0x664238);
    for (const y of [0.281, 0.593]) box(x, y, 0, 0.032, 0.032, 3.411, ink);
    box(e * 0.841, 0.391, 1.702, 0.124, 1.069, 0.131, wood);
    // Hooded warm lights sit below the sightline of the telescope.
    b.profile(
      at(x, 0.941, 1.702),
      [
        [0, 0.123],
        [0.077, 0.133],
        [0.295, 0.16],
        [0.323, 0.205],
        [0.463, 0.037],
      ],
      (i) => (i === 1 ? light : ink),
      6,
    );
  }
  solid(0, -0.89, 0, 4.405, 3.533, 1.859);

  // Brass refractor on a cast-iron pier. The small finder runs parallel
  // to the optical tube. Raised collars catch the first colour of dawn.
  b.profile(
    at(0, 0, 0),
    [
      [0, 0.43],
      [0.107, 0.43],
      [0.188, 0.27],
      [0.269, 0.229],
      [1.041, 0.163],
      [1.129, 0.249],
      [1.232, 0.249],
    ],
    (i) => (i === 2 || i === 5 ? brass : green),
    12,
  );
  for (const e of sides) {
    b.rod(at(e * 0.173, 1.198, 0), at(e * 0.26, 1.467, -e * 0.158), 0.077, green);
    b.rod(at(0, 1.467, 0), at(e * 0.316, 1.467, -e * 0.192), 0.124, brass, 10, 0.124, true);
  }
  const axis = (u, v = 0) => at(-0.511 * u, 1.467 + u * 0.324 + v, -0.84 * u);
  const tube = (a, z, r, color, level = 0) => b.rod(axis(a, level), axis(z, level), r, color, 12, r, true);
  tube(-0.941, -0.584, 0.088, brass);
  tube(-1.042, -0.912, 0.104, ink);
  tube(-0.617, 0.972, 0.182, glow(0xe2bd80, 0.062));
  for (const u of [-0.622, -0.457, 0.331, 0.871]) tube(u, u + 0.081, 0.201, green);
  tube(0.97, 1.352, 0.231, glow(brass, 0.076));
  tube(1.325, 1.41, 0.253, ink);
  tube(1.404, 1.419, 0.203, 0x6198ae);
  for (const u of [-0.416, -0.019]) b.rod(axis(u), axis(u, 0.302), 0.036, green);
  tube(-0.562, 0.066, 0.072, brass, 0.306);
  tube(-0.613, -0.536, 0.061, ink, 0.306);
  ctx.display('The headland telescope', b, 123);
}

// Pairs of cream moths turn through the light of three lanterns. All six
// fit in a single articulated draw. The rig receives the film clock, so
// reversing a shot reverses the wings as well as the flight path.
function moths(ctx, kit) {
  const b = rig(kit, 'Moths on the viaduct'),
    center = ctx.road.at(3019),
    flights = [];
  for (const [s, side] of [
    [3003, 1],
    [3019, -1],
    [3043, 1],
  ]) {
    const p = ctx.road.at(s, side * (ctx.road.width(s) * 0.5 + 0.365));
    for (const sign of sides) {
      const wings = [],
        seed = flights.length;
      const body = b.hinge([0, 0, 0], () => {
        b.oval([0, 0, 0], [0.009, 0.011, 0.044], wood, 5, 3);
        for (const e of sides) {
          wings.push(
            b.hinge([0, 0, 0], () => {
              const tip = [e * 0.084, 0.008, -0.033];
              b.face(glow(cream, 0.42), [0, 0, -0.03], tip, [e * 0.071, 0, 0.018], [0, 0, 0.016]);
              b.face(glow(pine, 0.39), [0, 0, 0.011], [e * 0.066, 0, 0.018], [e * 0.036, 0.006, 0.052], [0, 0, 0.029]);
            }),
          );
        }
      });
      flights.push((t) => {
        const phase = 2.41 * seed + t * (1.41 + 0.093 * seed),
          distance = 0.714 + 0.222 * Math.cos(phase * 1.713),
          sweep = 0.359 + 0.88 * Math.sin(phase * 19.4);
        body(
          phase,
          0.365 * Math.cos(1.14 * phase),
          sign * 0.4,
          p.x - center.x + distance * Math.cos(phase),
          p.y - center.y + 1.962 + 0.438 * Math.sin(phase * 1.14),
          p.z - center.z - distance * Math.sin(phase),
        );
        wings[0](0, 0, -sweep);
        wings[1](0, 0, sweep);
      });
    }
  }
  const group = b.finish(
    28,
    48,
    (t) => {
      b.place(center.x, center.y, center.z);
      for (const fly of flights) fly(t);
    },
    0.3,
  );
  ctx.motion({
    mesh: group.mesh,
    update(t, camera, reach, wind) {
      if (camera.position.distanceToSquared(center) > 48 * 48) group.mesh.visible = false;
      else group.update(t, camera, reach, wind);
    },
  });
}

export function easternDetails(ctx, kit) {
  coffee(ctx);
  dispatch(ctx);
  moths(ctx, kit);
  lookout(ctx);
}
