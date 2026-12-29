// Both transitions use the same stretch of pavement. Angle the bikes so
// their frames and numbers read both from the road and along the dolly.
import { pair } from '../streets/kit.js';
import { black, blue, gold, iron, paper, red, steel, bikeWheel } from '../streets/goods.js';
import { nameplate } from '../streets/houses.js';
import { ink, sea } from './craft.js';

function racingBike(k, enamel, helmet) {
  const { box, beam, ball, grade } = k;
  const stem = [.38, .82, 0], saddle = [-.204, 1.052, 0], hub = [-.061, .34, 0];
  const back = [-.525, .367, 0], front = [.525, .367, 0], seat = [-.17, .816, 0];
  // Bladed spokes have enough surface to resolve on a phone at this distance.
  for (const [x, y] of [back, front]) bikeWheel(k, x, y, 0, .32, black, .014);
  beam(back, seat, .03, enamel);
  beam(seat, hub, .068, enamel, .041);
  beam(seat, saddle, .043, iron);
  beam(seat, stem, .046, enamel);
  beam(hub, stem, .074, enamel, .042);
  beam(back, hub, .036, enamel);
  beam(front, stem, .042, enamel);
  beam(stem, [.346, 1.006, 0], .046, ink);
  box(-.195, 1.052, 0, .256, .066, .163, black);
  // Forearm pads and two long aero extensions, with the helmet left on top.
  box(.383, 1.006, 0, .063, .043, .461, iron);
  for (const side of pair) {
    box(.38, 1.036, side * .145, .157, .032, .092, black);
    beam([.336, 1.015, side * .097], [.644, 1.055, side * .079], .029, iron);
    beam([.644, 1.055, side * .079], [.682, 1.143, side * .079], .032, black);
  }
  ball(.489, 1.118, 0, .186, .127, .148, helmet);
  box(.493, 1.076, 0, .29, .045, .258, ink);
  box(.376, 1.082, 0, .122, .033, .206, steel, 0, 0, .14);
  grade(0, () => {
    for (const side of pair) {
      box(.502, 1.222, side * .052, .144, .013, .025, ink, 0, side * .107);
      beam([.419, 1.168, side * .101], [.542, 1.171, side * .115], .021, ink);
      const foot = [-.061 + .111 * side, .34 - .123 * side, side * .098];
      beam([hub[0], hub[1], side * .061], foot, .026, iron);
      box(...foot, .057, .035, .148, black);
    }
    k.pole(...hub, .102, .1, black, Math.PI / 2);
    for (const y of [-.082, .082])
      beam([-.525, .367 + y * .43, -.061], [-.061, .34 + y, -.061], .013, steel);
    beam([.151, .578, 0], [.227, .651, 0], .078, paper, .047);
    // Bottle inside the frame, against the seat tube.
    beam([-.009, .493, 0], [-.046, .684, 0], .08, paper);
    box(-.065, .521, 0, .101, .039, .098, ink, 0, 0, .18);
    box(-.057, .619, 0, .084, .022, .088, enamel, 0, 0, .18);
    box(-.048, .696, 0, .06, .038, .061, red);
  });
}

function trainers(k, color) {
  for (const side of pair) {
    k.at(side * .107, .027, 0, side * .129, () => {
      k.box(0, .021, -.027, .137, .036, .247, paper);
      k.box(0, .03, .116, .13, .033, .089, paper, -.19);
      k.ball(0, .06, .048, .092, .055, .135, color);
      k.ball(0, .091, -.067, .085, .073, .106, color);
      k.ball(0, .147, -.074, .05, .019, .052, ink);
      k.box(0, .09, -.152, .078, .072, .023, ink, .154);
      for (const z of [.003, .047]) k.box(0, .125 - z * .374, z, .085, .012, .018, paper, .318);
    });
  }
}

export function transitions(k) {
  for (let i = 0; i < 3; i++) {
    const x = 1.065 * (i - 1), color = [sea, 0xf5ad25, 0xe85838][i];
    k.at(x, 0, .209, -1.99, () => racingBike(k, color, i === 1 ? color : paper));
    k.grade(0, () => {
      const mat = i === 1 ? ink : blue;
      k.box(x, .012, .459, .977, .022, 1.861, mat);
      k.box(x, .028, 1.316, .927, .01, .047, color);
      // An open pair of shoes on a striped towel immediately to the
      // right of each front wheel, ready for the run.
      k.box(x + .182, .028, .951, .484, .01, .514, 0xe2c7a8);
      k.box(x + .182, .035, 1.137, .478, .009, .035, mat);
      k.at(x + .179, .005, .929, .12, () => trainers(k, color));
      const tag = x + .062;
      k.box(tag, .985, .167, .277, .201, .032, paper);
      k.box(tag, 1.062, .19, .27, .03, .015, red);
      nameplate(k, String(51 + i), tag, .965, .187, .109, ink, false);
    });
  }
  // A timber curb across the front of the sloping terrace.
  k.box(0, -.073, 1.565, 8.148, .171, .066, 0x855339);
  k.box(0, -.026, 1.605, 8.17, .037, .037, 0xbb875c);
  for (let j = -3; j <= 3; j++) k.box(j * 1.154, -.116, 1.611, .081, .274, .088, iron);
}
