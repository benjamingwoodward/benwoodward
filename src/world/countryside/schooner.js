// The same ship is seen twice, first between the streetlights on the way
// into the hall, then almost broadside as the road climbs to the viaduct.
import { rig, shine, ivory, navy, red } from '../look/air/currents-rig.js';
import { seeds, sides, mix } from './studio.js';

const { sin, cos, PI } = Math;
const spar = 0xad6c3e, teak = 0xdb975c, rails = 0x553747, rope = 0xa58264;
const moon = shine(0xd0e4ed, .092), linen = shine(0xffefce, .079);
const amber = shine(0xffbc51), lamp = shine(0xffe59d);
const x = 277, z = -211, heading = 1.18;

function hull({ block, skin, rod, wire, oval }) {
  // Keel to bulwark at each station. The sheer rises at both ends and the
  // stern has a small counter above a cutaway for the rudder.
  const stations = [
    [-10, .025, 2.46], [-8.6, .81, 2.22], [-6, 1.92, 1.97], [-3, 2.38, 1.82],
    [1, 2.49, 1.79], [4.5, 2.32, 1.92], [7, 1.95, 2.11], [8.6, 1.48, 2.24],
  ];
  const planks = [0x90392e, 0xad3733, 0x244062, navy, 0x256370, ivory, rails, teak];
  const halves = sides.map(sign => stations.map(([at, w, h]) => [
    [0, -1.71, at * .82], [sign * w * .52, -.94, at * .9], [sign * w * .85, .12, at * .94],
    [sign * w * .95, .62, at * .97], [sign * w, h - .44, at], [sign * w, h - .31, at],
    [sign * w, h - .18, at], [sign * w, h, at], [sign * (w + .068), h + .08, at],
  ]));
  for (const half of halves) {
    skin(half, (_, i) => planks[i], false);
    const rail = half.map(row => row.at(-1));
    wire(rail, .069, teak);
    const posts = rail.map(([a, y, b]) => [a, y + .52, b]);
    wire(posts, .026, rope);
    rail.forEach((p, i) => rod(p, posts[i], .042, spar, 4));
  }
  skin(halves.map(half => half.at(-1)), (_, i) => planks[i], false);
  skin(halves.map(half => half.map(row => row.at(-1))), 0x956241, false);
  block([0, 2.55, 4.86], [3.26, 1.45, 3.54], spar);
  block([0, 3.34, 4.86], [3.66, .18, 3.93], ivory);
  block([0, 3.51, 4.86], [2.7, .22, 2.86], rails);
  for (const sign of sides) {
    for (let i = 0; i < 4; i++) {
      block([1.64 * sign, 2.75, 3.56 + .87 * i], [.06, .58, .63], amber);
      block([1.68 * sign, 2.75, 3.56 + .87 * i], [.045, .61, .053], rails);
    }
    for (let i = -2; i <= 2; i++) {
      const a = [sign * (2.47 - .041 * i * i), 1.07, .5 + i * 1.64];
      oval(a, [.1, .17, .17], i === -1 ? lamp : amber, 7, 3);
    }
    block([sign * .84, 2.78, 6.65], [1.17, .54, .074], amber);
  }
  block([0, 2.06, -1.42], [2.5, .44, 2.58], rails);
  block([0, 2.3, -1.42], [2.57, .09, 2.67], ivory);
  rod([0, 2.1, -7], [0, 3.47, -13.7], .165, spar, 7, .084);
  rod([0, 3.47, -13.7], [0, .57, -9.58], .041, rope, 4);
}

function rigging(b) {
  // Cut the cloth into panels. Each seam follows the belly of the sail,
  // while the corners remain at the ends of the spars.
  function canvas(foot, clew, head, peak, depth, reef) {
    const rows = Array.from({ length: 10 }, (_, j) => {
      const v = j / 9;
      return Array.from({ length: 7 }, (_, i) => {
        const u = i / 6;
        const p = mix(mix(foot, clew, u), mix(head, peak, u), v);
        p[0] += depth * sin(PI * u) * (1 - .65 * v) * (.35 + sin(PI * v));
        p[1] -= .16 * sin(PI * u);
        return p;
      });
    });
    b.skin(rows, (j, i) => j === reef ? 0xb94738 : i % 3 === 1 ? moon : linen, false);
    for (const edge of [0, 6]) b.wire(rows.map(row => row[edge]), .027, ivory, 3);
  }
  const flags = [];
  for (const [at, h, span] of [[-4.5, 16.3, 5.5], [1.48, 20.8, 6.8]]) {
    const mast = [0, h, at];
    b.rod([0, 1.86, at], mast, .21, spar, 8, .081);
    b.oval(mast, [.142, .213, .142], lamp, 6, 3);
    for (const sign of sides) {
      b.rod([sign * 2, 2.11, at + 1.6], [0, h - 2, at], .021, rope, 3);
      b.rod([sign * 2, 2.1, at - .27], [0, h - 2, at], .021, rope, 3);
    }
    const foot = [0, 4, at + .09], clew = [1.42, 4.46, at + span];
    const throat = [0, h - 4.91, at + .04], peak = [1.02, h - 2.55, at + .65 * span];
    b.rod(foot, clew, .116, teak, 6, .068);
    b.rod(throat, peak, .087, teak, 6, .062);
    b.rod(peak, mast, .027, rope, 3);
    canvas(foot, clew, throat, peak, 1.1, 1);
    b.face(moon, throat, peak, [0, h - .86, at]);
    flags.push(b.hinge(mast, () => {
      for (let i = 0; i < 5; i++) {
        const p = (j, v) => [.15 * sin(j * 1.53), h - .15 - (1 - .17 * j) * v, at + .65 * j];
        b.face(i === 1 ? linen : red, p(i, 0), p(i, .78), p(i + 1, .78), p(i + 1, 0));
      }
    }));
  }
  b.rod([0, 3.47, -13.7], [0, 16.3, -4.5], .029, rope, 3);
  canvas([0, 3.69, -13.48], [.91, 4.5, -4.94], [0, 15.8, -4.63], [.04, 15.68, -4.56], .86, -1);
  b.rod([0, 16.3, -4.5], [0, 20.8, 1.48], .031, rope, 3);
  b.rod([0, 20.8, 1.48], [0, 2.38, 8.47], .033, rope, 3);
  return flags;
}

export function schooner(ctx, kit) {
  const b = rig(kit, 'Two masts off the eastern bluff');
  hull(b);
  const flags = rigging(b);
  // Small, broken patches around the waterline. Counter-roll these with
  // the swell so they stay on the surface as the deck moves above them.
  const r = seeds(7226);
  const water = sides.map(sign => b.hinge([0, 0, 0], () => {
    for (let i = 0; i < 118; i++) {
      const v = r() * 17 - 9, d = r() ** 2, half = .25 + .78 * r();
      const a = sign * (2.29 - .021 * v * v + d * 5.8);
      const paint = v > 3 && v < 6.5 && i % 3 === 1 ? shine(0xf49439, .21 * (1 - d)) : 0x6797a3;
      b.face(paint, [a - .18, .086, v], [a, .09, v + half], [a + .21, .083, v + .06], [a, .09, v - half]);
    }
  }));
  ctx.solids?.add({ m: 'wall', at: [x, -1, z], w: 4.9, h: 4.6, d: 18.3, ax: [cos(heading), 0, -sin(heading)] });
  return b.finish(23, 272, t => {
    const pitch = .014 * cos(t * .76), roll = .034 * sin(t * .83), swell = .085 * sin(t * 1.38);
    b.place(x, swell, z, heading + .018 * sin(t * .27), pitch, roll);
    flags.forEach((flag, i) => flag(.13 * sin(t * 3 + i), .059 * sin(t * 4 + i)));
    water.forEach((layer, i) => layer(0, -pitch, -roll, .29 * sin(t + i), -swell, .23 * cos(1.7 * t + i)));
  });
}
