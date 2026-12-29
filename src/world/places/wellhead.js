// The pump in desert.py sits on the crest, but the well bore is on the
// lower terrace. A swivel joins the moving rod to the stationary wellhead.
import * as T from 'three';
import { clay, joint, steel } from './clay.js';

const iron = steel('#393e48'), enamel = steel('#316563'), rust = steel('#a94530'),
  silver = steel('#d5c6af'), brass = steel('#e2a956');
// Metres in the baked beam's frame, including the scale of the Texas set.
const ROD = -3.9675, END = -4.254;

function assembly(root, part, base) {
  const b = part(), cap = base + 1.058;
  // The ends of the baked slab overhang the rock. Carry them down into the slope.
  b.box([0, -5.91, 0.23], [2.344, 1.20, 6.497], '#796c60');
  // A stepped concrete footing, cast ribs, a pair of bolted flanges and the
  // return pipe turning back into the bank beneath the walking beam.
  b.box([0, base - 0.15, ROD], [1.48, 1.03, 1.078], '#928474');
  b.box([0, base + 0.38, ROD], [1.541, 0.11, 1.14], '#bca488');
  b.box([0, base + 0.461, ROD], [0.857, 0.088, 0.752], iron);
  b.shaft([0, base + 0.49, ROD], [0, cap, ROD], 0.214, enamel, 0.16, 10);
  for (const h of [base + 0.566, cap - 0.147]) {
    b.shaft([0, h - 0.059, ROD], [0, h + 0.059, ROD], 0.278, iron, 0.278, 10);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      b.box([0.231 * Math.cos(a), h + 0.073, ROD + 0.231 * Math.sin(a)], [0.044, 0.041, 0.044], brass);
    }
  }
  b.wire([[0, cap - 0.322, ROD], [0.429, cap - 0.322, ROD], [0.557, cap - 0.3, ROD + 0.164], [0.557, cap, -2.702]], 0.074, rust);
  b.shaft([-0.238, cap, ROD], [0.238, cap, ROD], 0.107, brass);

  // Lacing between the original A-frame members and the axle at the apex.
  const leg = (side, end, t) => [side * (0.138 + t * 0.7245), -0.0575 - t * 4.4275, end * t * 1.035];
  for (const s of [-1, 1]) {
    b.shaft(leg(s, -1, 0.62), leg(s, 1, 0.62), 0.063, iron);
    b.shaft(leg(s, -1, 0.62), leg(s, 1, 0.98), 0.043, iron);
    b.shaft(leg(s, 1, 0.62), leg(s, -1, 0.98), 0.043, iron);
  }
  b.shaft([-0.404, 0, 0], [0.404, 0, 0], 0.177, brass);

  const hanger = joint(root), mount = part(hanger);
  for (const s of [-1, 1]) {
    mount.shaft([s * 0.253, -0.624, -3.727], [s * 0.067, -1.155, ROD], 0.046, iron);
  }
  mount.shaft([-0.323, -0.624, -3.727], [0.323, -0.624, -3.727], 0.087, brass);
  mount.shaft([0, -0.985, ROD], [0, -1.217, ROD], 0.097, iron);
  mount.shaft([0, END + 0.203, ROD], [0, END, ROD], 0.091, rust);
  mount.shaft([-0.157, END, ROD], [0.157, END, ROD], 0.092, brass);
  const link = joint(root, 0, cap, ROD), piston = part(link);
  piston.shaft([0, 0, 0], [0, 0.48, 0], 0.092, enamel);
  piston.shaft([0, 0.458, 0], [0, 0.516, 0], 0.109, iron);
  piston.shaft([0, 0.502, 0], [0, 1, 0], 0.053, silver);
  return { hanger, link };
}

export function makeWellhead({ place, copies, solids }, ground) {
  const beam = place.nodes.pump, rest = beam.userData.rest, inverse = rest.clone().invert();
  const foot = new T.Vector3(0, 0, ROD).applyMatrix4(rest);
  const base = ground.height(foot.x, foot.z) - foot.y;
  const { hanger, link } = clay({ place, copies }, 'Texas wellhead', (root, part) => {
    root.applyMatrix4(rest);
    return assembly(root, part, base);
  }, { range: 88 });
  solids.add({ place: place.name, at: [foot.x, foot.y + base, foot.z], ax: rest.elements.slice(0, 3), w: 1.54, d: 1.14, h: 1.16, m: 'metal' });

  // acts.js has already applied the nod and any tap. At distance the
  // chapter is a single stationary mesh, so meet the beam at rest there.
  const up = new T.Vector3(0, 1, 0), end = new T.Vector3();
  hanger.matrixAutoUpdate = false;
  const pose = () => {
    if (place.view && !place.view.near) hanger.matrix.identity();
    else hanger.matrix.multiplyMatrices(inverse, beam.matrix);
    end.set(0, END, ROD).applyMatrix4(hanger.matrix).sub(link.position);
    link.scale.y = end.length();
    link.quaternion.setFromUnitVectors(up, end.normalize());
  };
  pose();
  return pose;
}
