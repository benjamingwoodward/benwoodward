// Little traces of use where the car can leave the road. Each batch follows
// a real lane, but takes its height from the turf beneath the wheels.
import { choose, seeds, sides, tau, workshop } from './studio.js';

function ground({ road, height }, name) {
  const line = road.lanes[name];
  return (s, offset, lift) => {
    const { x, z } = line.at(s, offset);
    return [x, height(x, z) + lift, z];
  };
}

const clay = [0xe2bf92, 0xdbb087, 0xc29773, 0xe6c99f];
const earth = [0x927056, 0x92634b, 0xa9815f, 0xa67959];
const shale = [0xc3a882, 0x796559, 0xa68d76, 0x8a7561];
const turf = [0x706747, 0x756249, 0x857550, 0x806347];

// The two wheels meet the verge at different points on an oblique turn.
// Let the same small steering corrections run through both tracks, with
// separate patches of broken ground and ridges of loose grit on each.
function wear(ctx, b, name, spans, colors, width, seed) {
  const at = ground(ctx, name), r = seeds(seed), grit = seeds(seed + 97);
  const jump = name === 'jump';
  const lift = jump ? .022 : name === 'soapbox' ? .055 : .045;
  for (const [i, sign] of sides.entries()) {
    const [start, end] = spans[i];
    const rows = [];
    for (let s = start; ; s = end - s < 1.16 ? end : s + .55 + .35 * r()) {
      const fade = Math.min(1, .1 + Math.min(s - start, end - s) * .72);
      const center = sign * .775 + .066 * Math.sin(.47 * s) + .039 * Math.sin(.83 * s);
      // The approach to the ramp is already bare earth. Keep only a few
      // skids here and let the pale paint on the dirt show between them.
      const patch = jump ? Math.max(.04, .58 + .64 * Math.sin(.93 * s + sign * .52)) : 1;
      const w = fade * width * (.67 + .56 * r()) * Math.sqrt(patch);
      const h = fade * lift * (.76 + .48 * r()) * patch;
      rows.push([
        at(s, center - w * (1.4 + .5 * r()), -.004),
        at(s + .15 * r(), center - w, h),
        at(s - .13 * r(), center + w, h * .96),
        at(s, center + w * (1.4 + .5 * r()), -.004),
      ]);
      if (s === end) break;
      if (fade < 1 || patch < .65 || grit() < (ctx.phone ? .68 : .39)) continue;
      // A flake of stone caught in the furrow, sometimes with a chipped face.
      const u = center + (grit() < .5 ? -1 : 1) * w * (1.08 + .65 * grit());
      const d = .037 + .07 * grit(), chip = at(s, u, .061);
      const left = at(s - d, u - d * .38, .008), right = at(s + d, u + d * .5, .012);
      b.face(choose(grit, shale), left, chip, right);
      b.face(0x6b5746, chip, left, at(s + .04, u + d, .01), right);
    }
    b.skin(rows, (_, edge) => choose(r, jump || edge === 1 ? colors : turf), false, false);
  }
}

// A few runs of the old stone setts still showing through the grass.
function mews(ctx, b) {
  const at = ground(ctx, 'soapbox'), r = seeds(113);
  for (const [s, side, count] of [[9.4, 1, 4], [16.5, -1, 3], [29, 1, 2], [36, -1, 5], [46.8, 1, 2]]) {
    for (let i = 0; i < count; i++) {
      const a = s + .39 * i, u = side * (1.36 + .07 * r());
      const slab = (w, d, y) => [at(a - w, u - d, y), at(a + w, u - d, y),
        at(a + w, u + d, y), at(a - w, u + d, y)];
      const top = slab(.14 + .04 * r(), .09 + .03 * r(), .045 + .04 * r());
      b.skin([slab(.19, .132, -.05), top], 0x776457);
      b.face(choose(r, shale), ...top);
    }
  }
}

// A granite lip above a course of old brick. The back and the base of the
// kerb extend into the bank so the masonry meets the sloping verge.
function kerb(b, at, side, start, end, r) {
  const granite = [0xcabdad, 0xa99f94, 0xb0a69a, 0xb9aa9c];
  const brick = [0x8b5f51, 0xa37965, 0x986d5c, 0x92665e, 0x795853];
  const section = s => [
    at(s, side * 2.21, -.22),
    at(s, side * 2.21, .088),
    at(s, side * 2.24, .11),
    at(s, side * 2.42, .11),
    at(s, side * 2.42, -.24),
  ];
  const gutter = (s) => [at(s, side * 1.94, .028), at(s, side * 2.21, .039)];
  for (let a = start, n = 0; a < end; n++) {
    const z = end - a < 1.8 ? end : a + 1.04 + r() * .35;
    const stone = choose(r, granite);
    b.skin([section(a), section(z)], (_, i) => [0x73625c, 0xd7cbbb, stone, 0x88766c][i], a === start || z === end, false);
    b.face(0x574b49, at(a, side * 1.9, -.06), at(z, side * 1.9, -.06), gutter(z)[0], gutter(a)[0]);
    const drain = n % 11 === 5 && z - a > .9;
    const count = drain ? 10 : 3;
    for (let j = 0; j < count; j++) {
      const step = (z - a) / count, s = a + j * step;
      const color = drain ? (j % 2 ? 0x36363c : 0x686063) : choose(r, brick);
      b.skin([gutter(s), gutter(s + step)], color, false, false);
    }
    a = z;
  }
}

function manhole(b, at, s, offset) {
  const ring = (radius, h) => Array.from({ length: 12 }, (_, i) => {
    const angle = i * tau / 12;
    return at(s + radius * Math.cos(angle), offset + radius * Math.sin(angle), h);
  });
  b.skin([ring(.39, .003), ring(.355, .031), ring(.303, .032), [at(s, offset, .032)]],
    (j) => [0x413e42, 0x796d64, 0x494347][j]);
  for (let i = -2; i <= 2; i++) {
    const u = offset + .094 * i, d = .235 - .023 * i * i;
    b.face(0x302e36, at(s - d, u, .038), at(s + d, u, .038),
      at(s + d, u + .033, .038), at(s - d, u + .033, .038));
  }
}

export function sideLanes(ctx) {
  const london = workshop();
  wear(ctx, london, 'soapbox', [[3.85, 54.1], [6.35, 53.25]], clay, .275, 39);
  mews(ctx, london);
  ctx.display('The worn mews behind the bus', london, 68, false);

  const field = workshop();
  wear(ctx, field, 'tracklink', [[6.75, 12.15], [4.4, 10.65]], earth, .18, 52);
  wear(ctx, field, 'trackout', [[3.1, 10.75], [4.3, 11.85]], earth, .18, 53);
  ctx.display('Across the verge by the track', field, 48, false);

  const city = workshop(), street = ground(ctx, 'wallstreet'), r = seeds(1929);
  // Leave the grass on the outside of the bull's bend and the break in
  // the pavement where the dirt track leads off towards the wooden jump.
  for (const sign of sides) kerb(city, street, sign, 10.5, 49, r);
  kerb(city, street, -1, 145, 171, r);
  manhole(city, street, 17.2, -.45);
  manhole(city, street, 39.6, .92);
  manhole(city, street, 90.4, .27);
  manhole(city, street, 156.5, -.88);
  wear(ctx, city, 'jump', [[12.9, 43], [10.4, 43]], earth, .16, 76);
  ctx.display('Wall Street gutters and the dirt run-up', city, 68, false);

  const bridge = workshop();
  wear(ctx, bridge, 'pencil', [[3, 10.45], [3, 10.45]], clay, .22, 811);
  ctx.display('Before the first planks', bridge, 52, false);
}
