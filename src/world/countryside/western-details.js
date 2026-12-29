// Two small gables facing the road, a boat under repair and a house
// tucked into the first snow. Both use the same joinery and warm glass.
import { glow, seeds, sides, tau, workshop } from './studio.js';
import { rig, red, amber, navy, ivory } from '../look/air/currents-rig.js';
import { waterfront } from './shanghai.js';

const { sin, cos } = Math;
const oak = 0x84533e, pine = 0xcb925b, slate = 0x334455, trim = 0xf0e1c2;
const snow = 0xe8f4ff, glass = glow(0xffb245, .55), light = glow(0xffda8e, .76);

// Coordinates are relative to the road deck. Local +Z looks out of the
// windows towards the driver. Foundations extend into the actual hillside.
function site(ctx, b, station, side, turn) {
  const { x, y, z, yaw } = ctx.road.at(station, side);
  const angle = yaw + turn, c = cos(angle), s = sin(angle);
  const p = (u, v, w) => [x + c * u + s * w, y + v, z - s * u + c * w];
  const box = (u, v, w, l, h, d, color) => b.box(p(u, v, w), [l, h, d], color, angle);
  const beam = (a, end, r, color, n = 4) => b.rod(p(...a), p(...end), r, color, n, r, true);
  function solid(at, w, d, h) {
    ctx.solids?.add({ m: 'wood', at: p(...at), ax: [c, 0, -s], w, d, h });
  }
  return { p, box, beam, solid, b };
}

function windowPane({ box }, x, y, z, w, h) {
  box(x, y, z, w + .2, h + .2, .12, trim);
  box(x, y, z + .075, w, h, .055, slate);
  for (const u of sides) for (const v of sides) {
    box(x + u * w / 4, y + v * h / 4, z + .112, w / 2 - .063, h / 2 - .063, .024, v > 0 ? glass : light);
  }
  box(x, y - h / 2 - .09, z + .05, w + .36, .105, .29, ivory);
}

function gable({ b, box, beam, p, solid }, half, depth, floor, eave, rise, color, winter) {
  const ridge = eave + rise, slope = rise / half, edge = half + .34, height = eave - .34 * slope;
  box(0, floor - 1, 0, 2 * half, 2, 2 * depth, 0x6f6570);
  box(0, (eave + floor) / 2, 0, half * 2, eave - floor, depth * 2, color);
  solid([0, floor - 2, 0], 2 * half, 2 * depth, ridge - floor + 2);
  const batten = winter ? 0x8c3731 : 0x325459;
  for (const k of sides) {
    b.face(color, p(-half, eave, depth * k), p(half, eave, depth * k), p(0, ridge, depth * k));
    for (const e of sides) box(k * half, (eave + floor) / 2, e * depth, .18, eave - floor, .18, trim);
    box(0, floor, k * depth, half * 2, .16, .17, oak);
    for (let i = -8; i <= 8; i++) {
      const x = i * half / 9, h = ridge - slope * Math.abs(x) - floor;
      box(x, floor + h / 2, k * depth, .043, h, .057, batten);
      box(k * half, (eave + floor) / 2, i * depth / 9, .058, eave - floor, .041, batten);
    }
    // The approaching camera sees the side before it sees the gable.
    const wall = { box: (x, y, z, w, h, d, paint) => box(k * z, y, x, d, h, w, paint) };
    if (winter) {
      windowPane(wall, .74, 3.98, half + .074, 1.01, 1.17);
      wall.box(.74, 3.36, half + .128, 1.34, .085, .29, snow);
    } else {
      for (const e of sides) windowPane(wall, e * .93, 2.54, half + .074, 1.18, 1.16);
    }
    // Boarded gables, projecting bargeboards, and a second skin of snow.
    const section = (z, y, thickness) => [
      p(0, ridge + y, z), p(k * edge, height + y, z),
      p(k * edge, height + y + thickness, z), p(0, ridge + y + thickness, z),
    ];
    const out = depth + .33;
    b.skin(sides.map((e) => section(out * e, -.055, .18)), slate, true);
    if (winter) b.skin(sides.map((e) => section((out + .02) * e, .118, .24)), snow, true);
    else for (let j = -4; j <= 4; j++) {
      const z = out * j / 4.3;
      beam([0, ridge + .13, z], [k * edge, height + .13, z], .032, 0x677079);
    }
    for (const e of sides) beam([0, ridge, out * e], [k * edge, height, out * e], .135, trim);
  }
}

function boatyard(ctx) {
  const b = workshop();
  const loft = site(ctx, b, 226, 10.35, -.83);
  const { p, box, beam } = loft;
  gable(loft, 2.76, 2.16, .69, 3.96, 1.71, 0x477376, false);
  windowPane(loft, -1.47, 2.45, 2.23, 1.54, 1.31);
  windowPane(loft, 0, 4.48, 2.23, .71, .67);
  box(.99, 2.02, 2.22, 2.5, 2.7, .14, trim);
  for (const i of sides) {
    const x = .99 + .58 * i;
    box(x, 1.96, 2.32, 1.13, 2.55, .12, 0xb5553b);
    beam([x - .49 * i, .86, 2.42], [x + .49 * i, 3.07, 2.42], .081, trim);
    for (const y of [.87, 3.06]) box(x, y, 2.42, 1.12, .118, .064, trim);
    box(x - .42 * i, 1.9, 2.44, .08, .28, .08, slate);
  }
  box(.99, .52, 2.51, 2.81, .33, .68, pine);
  box(.99, .16, 2.85, 2.85, .46, .92, oak);
  // A little block and tackle beneath the projecting beam.
  box(.99, 3.73, 2.99, .15, .19, 1.93, oak);
  beam([.99, 3.47, 2.22], [.99, 3.73, 3.37], .068, pine);
  for (const i of sides) beam([.99 + .071 * i, 3.72, 3.81], [.99 + .071 * i, 2.46, 3.81], .019, trim);
  b.rod(p(.99, 2.46, 3.74), p(.99, 2.46, 3.88), .129, slate, 8, .129, true);
  beam([.99, 2.41, 3.81], [.99, 2.24, 3.81], .026, oak);
  beam([.99, 2.24, 3.81], [1.1, 2.32, 3.81], .026, oak);

  // The boat is ashore on two cradles. Each frame narrows and rises
  // towards the bow. Carry the paint stripe all the way around the stern.
  const boat = site(ctx, b, 215.6, 7.27, -1.32);
  const at = boat.p;
  const frames = [[-2.39, .60], [-1.94, .80], [-1.18, .97], [0, 1], [1.05, .81], [1.92, .47], [2.54, .029]];
  const plank = (x, w) => {
    const y = 1.38 + .045 * x * x;
    return [[0, -.64], [.51, -.51], [.91, -.23], [1, .085], [1, .17], [1.03, .25], [.92, .25], [.84, -.15], [0, -.38]]
      .map(([z, h]) => at(x, y + h, z * w));
  };
  for (const k of sides) {
    b.skin(frames.map(([x, w]) => plank(x, k * w)),
      (_, j) => [0x8a362f, 0xcc553d, ivory, navy, oak, pine, oak, pine][j], false, false);
    for (const x of [-1.24, 1.24]) boat.beam([x, -.09, .91 * k], [x, 1.29, .18 * k], .105, oak);
  }
  for (const x of [-1.24, 1.24]) boat.beam([x, .64, -.81], [x, .64, .81], .098, pine);
  for (const [x, w] of [frames[0], frames.at(-1)]) {
    const a = plank(x, w), d = plank(x, -w);
    b.face(oak, a[0], a[1], d[1]);
    for (let i = 2; i < 6; i++) b.face(oak, a[i - 1], a[i], d[i], d[i - 1]);
  }
  for (const x of [-1.27, .05, 1.23]) boat.box(x, 1.43, 0, .41, .09, x > 0 ? 1.41 : 1.72, pine);
  boat.solid([0, 0, 0], 4.72, 1.61, 1.68);
  // A cream canvas drying on the spar, held at three corners.
  boat.beam([.77, 1.04, 0], [.77, 5.78, 0], .058, pine, 7);
  boat.beam([.77, 2.03, 0], [-2.37, 2.29, 0], .049, pine, 6);
  for (const x of [-2.25, 2.39]) boat.beam([x, 1.81, 0], [.77, 5.69, 0], .016, trim);
  const canvas = (v) => Array.from({ length: 7 }, (_, j) => {
    const t = j / 6;
    return at(.70 - t * (2.9 - 2.54 * v), 2.11 + .25 * t + v * (3.32 - .38 * t), .28 * sin(Math.PI * t) * (1 - v));
  });
  b.skin([0, .09, .46, .72, .84, 1].map(canvas),
    (i, j) => i === 3 ? red : i === 0 ? navy : j % 2 ? 0xffeac1 : ivory, false, false);
  ctx.display('The sail loft and the boat on the ways', b, 139);
}

// A flying counterpart to the model on the bench. Its high wings have a
// shallow camber and turn up at the tips. The red panels read from below
// against a bright sky and from above against the sea.
function poweredGlider(ctx, kit) {
  const plane = rig(kit, 'Test flight over the headland', true);
  const { skin, oval, rod, hinge, face } = plane;
  const body = [[-1.28, .09], [-1.1, .17], [-.63, .22], [-.11, .19], [.7, .088], [1.8, .046]];
  skin(body.map(([z, r]) => Array.from({ length: 10 }, (_, j) => {
    const a = tau * j / 10;
    return [r * sin(a), r * cos(a) + .057 * z, z];
  })), (i, j) => i < 1 ? red : (j === 2 || j === 7) ? navy : ivory);
  oval([0, .145, -.58], [.153, .166, .47], 0x436380);
  const foil = (x, y, z, w) => [
    [x, y, z], [x, y + .096 * w, z + .25 * w], [x, y, z + w], [x, y - .061 * w, z + .29 * w],
  ];
  for (const k of sides) {
    const wing = [0, 1.17, 2.06, 2.28, 2.49, 2.95, 3.1].map((u) =>
      foil(k * u, .156 + .112 * Math.max(0, u - 1.17), -.53 + .042 * u * u, .79 - .052 * u * u));
    skin(wing, (i, j) => i === 2 || i > 3 ? red : j === 0 ? amber : ivory);
    face(red, ...wing.at(-1));
    skin([foil(0, .1, 1.28, .58), foil(.79 * k, .12, 1.51, .32)], red);
    rod([0, -.11, -.21], [1.48 * k, .17, -.22], .017, navy, 4);
  }
  face(red, [0, .08, 1.19], [0, .74, 1.61], [0, .74, 1.84], [0, .08, 1.84]);
  face(ivory, [0, .74, 1.61], [0, .84, 1.68], [0, .84, 1.84], [0, .74, 1.84]);
  const propeller = hinge([0, -.072, -1.31], () => {
    for (const k of sides) {
      face(navy, [-.041, -.072, -1.30], [.029, -.072, -1.34], [.068, -.072 + .61 * k, -1.32], [-.061, -.072 + .57 * k, -1.32]);
    }
  });
  oval([0, -.072, -1.31], [.105, .105, .151], amber);
  // Keep the entire wingspan over the inlet between the quay and the cliff.
  // Tangents set heading and pitch, centripetal acceleration sets bank.
  ctx.motion(plane.finish(3.3, 131, (t) => {
    const a = (t - 159) * .405 + .65;
    const dx = -20 * sin(a), dz = 7 * cos(a), speed = Math.hypot(dx, dz);
    const phase = 2 * a + .5;
    plane.place(63 + 20 * cos(a), 16.35 + 1.43 * sin(phase), -285 + 7 * sin(a),
      Math.atan2(-dx, -dz), Math.atan2(2.86 * cos(phase), speed), -Math.atan(140 * .405 ** 2 / (speed * 9.81)));
    propeller(0, 0, t * 43);
  }));
}

// Leave the exchange in front of the backpack clear. A half-finished
// game on the other side of the yard gives the scene a sense of scale.
function schoolyard(ctx) {
  const b = workshop(), random = seeds(17);
  const chalk = [0xf9deb3, 0x99dedb, 0xffb692, 0xffd372];
  // Lay the chalk on the slope, one short stroke at a time.
  function at(u, v, h = .021) {
    const x = 127.42 + u * .9 + v * .436, z = -237.76 + u * .436 - v * .9;
    return [x, ctx.height(x, z) + h, z];
  }
  function line(x, y, u, v, color, width = .02) {
    const dx = u - x, dy = v - y, len = Math.hypot(dx, dy), steps = Math.ceil(len / .14);
    const row = Array.from({ length: steps + 1 }, (_, i) => {
      const offset = .014 * (random() - .5), w = width * (.79 + .41 * random());
      return sides.map((k) => at(x + dx * (i / steps) + dy * (offset + k * w) / len,
        y + dy * (i / steps) - dx * (offset + k * w) / len));
    });
    b.skin(row, color, false, false);
  }
  // Trace the digits on a three by three grid, with 0 at bottom left.
  const digits = ['678521036', '371', '6784012', '67845210', '6345 82', '876345210', '8763012543', '6781', '678521036 345', '54367852'];
  function number(n, x, y, color) {
    const dot = (i) => [x + (i % 3 - 1) * .092, y + (Math.floor(i / 3) - 1) * .137];
    for (const path of digits[n].split(' ')) for (let j = 1; j < path.length; j++)
      line(...dot(path[j - 1]), ...dot(path[j]), color);
  }
  const rows = [[1], [2, 3], [4], [5, 6], [7], [8, 9], [10]];
  rows.forEach((row, i) => {
    const y = i * .54, w = row.length * .3;
    if (!i || row.length === 2) line(-w, y, w, y, chalk[0]);
    for (const k of sides) line(k * w, y, k * w, y + .54, chalk[0]);
    if (row.length === 2) {
      line(0, y, 0, y + .54, chalk[0]);
      line(-w, y + .54, w, y + .54, chalk[0]);
      number(row[0], -.3, y + .27, chalk[1]);
      number(row[1], .3, y + .27, chalk[3]);
    } else if (row[0] !== 10) number(row[0], 0, y + .27, chalk[2]);
    else {
      number(1, -.121, y + .27, chalk[1]);
      number(0, .104, y + .27, chalk[1]);
      line(-w, y + .54, w, y + .54, chalk[0]);
    }
  });
  for (let i = 0; i < 3; i++) b.rod(at(.51, i * .088, .035), at(.648, .12 + .032 * i, .035),
    .021, chalk[i], 6, .021, true);
  const ball = at(-.87, 1.32, .141);
  b.profile([ball[0], ball[1] - .127, ball[2]], [[0, .148], [.009, .121]], 0x71504a, 12);
  const hoop = (a) => Array.from({ length: 16 }, (_, j) => {
    const r = .158 * cos(a), u = tau * j / 16 + .35 * sin(a);
    return [ball[0] + r * cos(u), ball[1] + .158 * sin(a), ball[2] + r * sin(u)];
  });
  b.skin([-.5, -.41, -.27, -.07, .01, .17, .27, .41, .5].map((t) =>
    Math.abs(t) === .5 ? [[ball[0], ball[1] + .316 * t, ball[2]]] : hoop(Math.PI * t)),
    (i, j) => i === 3 ? trim : j % 4 === 0 ? 0xa74234 : 0xed633a);
  ctx.display('A game interrupted by the bell', b, 75, false);
}

// The room under the counter, seen end-on before the loading doors open.
// Three steel casements share a packing shelf under the high amber panes.
function packingRoom(b) {
  const p = (u, v, out) => [154.5 - out, 6 + v, -250.15 + u];
  const box = (u, v, out, w, h, d, color) => b.box(p(u, v, out), [d, h, w], color);
  const pane = (u, v, out, w, h, color) =>
    b.face(color, p(u, v, out), p(u + w, v, out), p(u + w, v + h, out), p(u, v + h, out));
  const steel = 0x30595a;
  box(0, 2.58, .054, 5.57, 2.78, .141, slate);
  for (const k of [-1, 0, 1]) {
    const u = 1.8 * k;
    pane(u - .85, 1.39, .141, 1.7, 1.81, glow(k ? 0x995737 : 0xc57640, .2));
    pane(u - .85, 3.24, .145, 1.7, .58, glow(0xfdb65b, .36));
    box(u, 3.54, .173, .054, .59, .09, steel);
  }
  // The same kraft parcels and paper tape as the stacks outside.
  function parcel(u, bottom, w, h, paint) {
    box(u, bottom + h / 2, .251, w, h, .197, paint);
    pane(u - .057, bottom, .359, .114, h, 0xe8d6b0);
    pane(u + .117, bottom + h - .193, .362, .154, .114, ivory);
  }
  parcel(-2.15, 1.42, .777, .622, pine);
  parcel(-1.4, 1.42, .692, .49, 0xbb7844);
  parcel(-2.091, 2.042, .687, .529, 0xd69e64);
  parcel(-.332, 1.42, .91, .57, 0x996033);
  parcel(1.56, 1.42, .936, .739, pine);
  parcel(1.636, 2.159, .663, .425, 0xb96c43);
  for (const k of sides) {
    box(k * 2.7, 2.58, .216, .162, 2.76, .442, steel);
    box(k * .9, 2.58, .391, .122, 2.61, .141, steel);
    b.rod(p(k * 2.7, 3.53, .417), p(k * 2.7, 4, .851), .056, steel, 4);
  }
  box(0, 1.334, .265, 5.95, .172, .571, 0x668079);
  box(0, 3.218, .385, 5.47, .116, .14, steel);
  box(0, 3.89, .219, 5.59, .185, .46, steel);
  box(0, 4.034, .438, 6.033, .119, .939, 0x437972);
  box(0, 3.984, .903, 6.072, .134, .075, steel);
}

// The vans follow an authored path out of the loading bays. The headland
// underneath falls away by two metres at the turn. Build the apron at the
// height of the tyres and give off-road drivers the same surface.
function loadingBays(ctx) {
  const b = workshop();
  packingRoom(b);
  const concrete = 0x968e89, curb = 0xc6bdb0, edge = 174.91;
  const slab = (left, right, near, far, start, end) => {
    const section = (z, y) => [[left, y, -z], [right, y, -z], [right, y - .28, -z], [left, y - .28, -z]];
    b.skin([section(near, start), section(far, end)], (_, i) => i ? 0x645c61 : concrete, true);
    ctx.floor?.add({
      at: [(left + right) / 2, (start + end) / 2, -(near + far) / 2],
      w: right - left, d: far - near, slope: (end - start) / (far - near), kind: 'asphalt',
    });
  };
  slab(160.1, 169.49, 240.62, 246.36, 6.018, 6.018);
  for (const x of [160.46, 164.57, 169.13]) {
    b.box([x, 6.028, -244.02], [.113, .015, 4.5], trim);
    for (const k of sides) b.box([x + .244 * k, 6.029, -241.82], [.41, .015, .103], trim);
  }
  // A grated trench along the thresholds.
  b.box([164.78, 6.033, -245.94], [9.21, .032, .34], slate);
  for (let i = 0; i < 45; i++) b.box([160.32 + .203 * i, 6.054, -245.94], [.067, .024, .32], curb);
  const profile = [[239.68, 6.018], [241.86, 5.99], [243.2, 5.84], [246, 5.61],
    [247.64, 5.40], [249, 5.32], [250.5, 5.49], [252.2, 5.81], [255.04, 6.12]];
  for (let i = 0; i < profile.length; i++) {
    const [z, y] = profile[i], x = edge - .18;
    b.box([x, y + .32, -z], [.145, .94, .135], slate);
    b.box([x, y + .83, -z], [.168, .16, .15], amber);
    if (!i) continue;
    const [last, high] = profile[i - 1];
    slab(169.49, edge, last, z, high, y);
    for (const h of [.18, .78]) b.rod([x, high + h, -last], [x, y + h, -z], .09, curb, 4);
    // Return the outside edge all the way down to the shore.
    const wall = (d, h) => [[edge, h - .22, -d], [edge, -1, -d], [edge - .46, -1, -d], [edge - .46, h - .22, -d]];
    b.skin([wall(last, high), wall(z, y)], 0x827579, true);
  }
  for (const [z, y] of [profile[0], profile.at(-1)]) {
    b.box([(edge + 169.49) / 2, y - 3.73, -z + Math.sign(247 - z) * -.12],
      [edge - 169.49, 6.94, .24], 0x827579);
  }
  ctx.solids?.add({ m: 'wall', at: [edge - .18, 5.31, -247.36], w: .19, d: 15.36, h: 1.62 });
  ctx.display('The loading bays above the water', b, 126);
}

function firstSnow(ctx) {
  const house = workshop();
  const cottage = site(ctx, house, 986.45, -6.55, 1.48);
  const { box, beam, p, solid } = cottage;
  gable(cottage, 1.97, 1.73, 2.31, 5.24, 1.89, 0xb44032, true);
  windowPane(cottage, .69, 3.73, 1.79, 1.29, 1.39);
  windowPane(cottage, 0, 5.68, 1.79, .69, .69);
  box(.91, 6.62, -.84, .65, 2.34, .63, 0x733e43);
  box(.91, 7.79, -.84, .78, .18, .75, slate);
  box(.91, 7.94, -.84, .82, .15, .79, snow);
  box(.91, 8.01, -.84, .48, .12, .39, slate);
  box(-1.08, 3.46, 1.77, 1.17, 2.43, .16, trim);
  box(-1.08, 3.41, 1.87, .95, 2.23, .11, 0x274859);
  windowPane(cottage, -1.08, 3.98, 1.935, .54, .53);
  box(-.77, 3.28, 1.98, .16, .059, .12, amber);
  // A short stairway across the grade, with the skis leaning against
  // the handrail and the last letter still in the box by the lower step.
  box(-1.11, 2.19, 2.09, 1.42, .24, .95, oak);
  box(-1.11, 2.34, 2.09, 1.43, .07, .96, snow);
  for (let i = 0; i < 7; i++) {
    const x = -.25 + .31 * i, y = 2.18 - .19 * i;
    box(x, y - .121, 2.10, .315, .25, .84, oak);
    box(x, y + .038, 2.11, .315, .07, .86, snow);
    if (i % 2 === 0) box(x, y + .38, 2.48, .085, .87, .085, trim);
  }
  solid([0, .61, 2.12], 3.58, .77, 1.64);
  beam([-.35, 3.08, 2.48], [1.78, 1.77, 2.48], .068, trim);
  for (const k of sides) {
    box(-1.11 + k * .63, 2.78, 2.49, .105, .94, .105, trim);
    const x = -1.54 + k * .12;
    beam([x, .48, 2.71], [x + .15, 3.59, 2.42], .081, 0xd08a36);
    beam([x + .15, 3.59, 2.42], [x + .16, 3.81, 2.56], .068, red);
  }
  box(-1.1, 3.22, 2.49, 1.47, .09, .13, trim);
  box(2.09, .89, 2.23, .129, 1.69, .129, oak);
  box(2.09, 1.88, 2.23, .57, .52, .33, 0x315266);
  box(2.09, 1.98, 2.405, .43, .083, .033, slate);
  box(2.09, 1.906, 2.443, .326, .167, .031, ivory);
  box(2.09, 2.17, 2.23, .66, .095, .42, snow);

  // A blue cross on white cloth, on a bracket clear of the spruce boughs.
  beam([1.48, 4.01, 1.79], [1.48, 5.87, 3.04], .036, pine, 6);
  house.profile(p(1.48, 5.87, 3.04), [[-.08, .03], [0, .079], [.091, 0]], glow(amber, .33));
  const flag = (u, v) => p(1.48 - u * .094, 5.79 - .082 * v - .14 * sin(u * .14),
    2.99 - .055 * v - .019 * u + .089 * sin(.56 * u));
  for (const [a, d] of [[0, 4], [4, 5], [5, 8], [8, 12], [12, 15], [15, 18]]) {
    for (const [top, bottom] of [[0, 4], [4, 7], [7, 11]]) {
      house.face(a === 5 || top === 4 ? glow(0x2058a0, .18) : glow(snow, .25),
        flag(a, top), flag(d, top), flag(d, bottom), flag(a, bottom));
    }
  }
  ctx.display('A letter in the first snow', house, 126);
}

export function westernDetails(ctx, kit) {
  waterfront(ctx, kit.stage?.known);
  boatyard(ctx);
  poweredGlider(ctx, kit);
  schoolyard(ctx);
  loadingBays(ctx);
  firstSnow(ctx);
}
