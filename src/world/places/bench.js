// A working scale model under the blue pipe arm in the laboratory. Two
// attempts sit opposite each other on the same brass indexing table.
import { location } from '../route.js';
import { clay, joint, steel, wood } from './clay.js';
import { smooth } from './motion.js';

const iron = steel('#30384a'), brass = steel('#cb8944'), edge = steel('#e6bb72');
const blue = '#254556', cream = '#f0e1bc', kraft = '#b26b37', tape = '#f1c579';

function parcels(b) {
  // The two trays alternate beneath the existing claw in city.py.
  const x = .436, z = .191;
  for (const s of [-1, 1]) {
    b.box([s * x, .258, s * z], [.405, .051, .363], iron);
    b.box([s * x, .291, s * z], [.386, .022, .344], cream);
  }
  // The first carton has sprung open. Four uneven flaps, a dark well
  // inside and the end of the tape hanging over the lip.
  b.box([-x, .321, -z], [.347, .037, .298], '#5a3020');
  for (const s of [-1, 1]) {
    b.box([-x, .44, -z + .143 * s], [.338, .276, .019], kraft);
    b.box([-x + .164 * s, .44, -z], [.018, .276, .282], '#ce8647');
    b.box([-x, .617, -z + .192 * s], [.333, .125, .012], '#e4a25d', 0, [s * .9, 0, 0]);
    b.box([-x + .2 * s, .62, -z], [.123, .012, .269], '#eeb365', 0, [0, 0, s * 1.02]);
  }
  b.box([-x + .2, .54, -z], [.014, .145, .062], tape, 0, [0, 0, .48]);

  // A folded seam, wrapping tape and a little parcel label.
  b.box([x, .48, z], [.35, .356, .308], '#ce8142');
  b.box([x, .66, z], [.081, .008, .309], tape);
  b.box([x, .662, z], [.352, .009, .062], tape);
  b.box([x + .176, .49, z], [.008, .35, .062], tape);
  b.box([x, .49, z - .155], [.081, .35, .008], tape);
  b.box([x + .177, .53, z - .09], [.008, .086, .087], cream);
  b.box([x + .182, .546, z - .09], [.005, .026, .054], blue);
}

function machine(root, part) {
  // The claw reaches over the lip of the old oak bench.
  const b = part(), wheel = joint(root, -.94, 0, .53);
  b.box([-.8, -.063, .948], [1.57, .12, .769], wood('#985935'));
  for (const x of [-1.44, -.2]) b.box([x, -.157, .756], [.116, .074, 1.01], iron);
  b.loft([[0, .52], [.04, .574], [.15, .574], [.16, .43]], blue, 18, [-.94, 0, .53]);
  b.box([-.98, .073, -.02], [.38, .149, .18], iron);
  for (const x of [-1.08, -.89]) b.box([x, .079, -.12], [.053, .072, .028], brass);

  const turning = part(wheel);
  turning.loft([[.16, .58], [.215, .58], [.23, .55]], brass, 20);
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10;
    turning.box([.607 * Math.sin(a), .187, .607 * Math.cos(a)], [.098, .05, .069], edge, 0, [0, a, 0]);
  }
  turning.shaft([0, .23, 0], [0, .258, 0], .131, iron);
  turning.shaft([0, .258, 0], [0, .309, 0], .073, edge, .073, 6);
  parcels(turning);

  // Cap the two actual servo pivots. Leave the pipe and white fingers clear.
  for (const [x, y, z] of [[0, .86, 0], [-.287, 1.36, .41]]) {
    const at = r => [x + .819 * r, y, z - .574 * r];
    b.shaft(at(.093), at(.126), .099, iron, .099, 10);
    b.shaft(at(.126), at(.154), .062, brass);
    b.shaft(at(.154), at(.162), .029, edge, .029, 6);
  }
  b.wire([[-.17, .135, 0], [-.19, .54, .04], [-.11, .89, .06], [-.305, 1.124, .15], [-.37, 1.375, .445]], .018, iron, 5);
  b.wire([[.18, .083, -.17], [.326, .036, -.352], [.652, .048, -.42], [.654, .08, -.32]], .019, '#bc5236', 5);
  // A cutting mat and the pencil layout for the same two trays.
  b.box([.824, .011, 0], [1.064, .022, 1.028], '#215052');
  for (let i = -3; i <= 3; i++) {
    b.box([.824 + i * .126, .023, 0], [.008, .003, .984], '#6a8d80');
    b.box([.824, .024, i * .126], [1.02, .003, .008], '#6a8d80');
  }
  b.box([.725, .102, -.273], [.42, .16, .21], blue);
  b.box([.725, .19, -.273], [.417, .023, .21], edge);
  for (let j = 0; j < 3; j++) b.shaft([.6 + j * .125, .202, -.28], [.6 + j * .125, .248, -.28], .038, j ? iron : '#bc5236', .038, 6);
  b.box([.954, .038, .18], [.624, .019, .458], cream, 0, [0, .16, 0]);
  for (const x of [.844, 1.074]) {
    b.box([x, .049, .17], [.183, .006, .166], '#6b6354');
    b.box([x, .053, .17], [.149, .005, .132], cream);
  }
  b.shaft([.486, .063, .34], [.871, .067, .115], .023, '#a44029', .023, 6);
  return { wheel };
}

export function makeBench(world) {
  const { wheel } = clay(world, 'Two attempts at the packing bench', (root, part) => {
    root.position.fromArray(location(1206, [-39.9, 34.37, -45.6]));
    return machine(root, part);
  }, { range: 14, warmth: .73, sky: .71 });
  let t = 0;
  return dt => {
    if (world.calm) return;
    const paused = world.finds.here?.id === 'laboratory' && Math.abs(world.car.speed) < 1.2;
    t = Math.min(7, Math.max(0, t + (paused ? dt : -dt * 2)));
    // One short hesitation as the motor engages, then it seats the parcel.
    wheel.rotation.y = Math.PI * (1 - .68 * smooth(3.8, 5.46, t) - .32 * smooth(5.96, 6.92, t));
  };
}
