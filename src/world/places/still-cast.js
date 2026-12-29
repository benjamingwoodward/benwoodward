// The seated boy in the workshop and the shopkeeper's body were painted
// directly into the scenery. Their close-ups need articulated figures.
// Lift the figures and open the workshop drive before calculating the
// lines, strokes and levels of detail. The coordinates are shared by both
// the lightweight worker and the character animators.
import { location } from '../route.js';
import { FIGURE, SIGN } from '../look/materials.js';

export const seat = location(174, [-22.4, 5.48, -110.1]);
export const sellerAt = location(246, [36.65, 6, -108.15]);

const roles = {
  ch_workshop: { at: seat, left: -0.25, right: 0.61, span: 0.37, top: 1.02 },
  ch_market: { at: sellerAt, left: -0.24, right: 0.36, span: 0.38, top: 1.88 },
};
const FIGURE_PART = 1, POND_FENCE = 2;

// Four prickly pears in the static Texas mesh still follow the old grade.
// Each isolated clump fits within a metre of its centre. Translate it as
// one piece so the fruit stays on the pads in both the mesh and the paint.
// [x, z, packed base, base just inside the new hillside]
const pears = [
  [116.6, 209.8, 26.108, 21.88],
  [114.6, 225.6, 24.45, 21.44],
  [185.6, 204, 22.846, 22.69],
  [189, 221.5, 19.9, 20.85],
];

function plantPears({ position: p }) {
  for (let i = 0; i < p.length; i += 3) {
    if (p[i] < 113 || p[i] > 190) continue;
    for (const [x, z, base, target] of pears) {
      if ((p[i] - x) ** 2 + (p[i + 2] - z) ** 2 >= 1) continue;
      p[i + 1] += target - base;
      break;
    }
  }
}

// The pencil on the observatory's drawing board is finer than the 16 mm
// grid used to pack the landscape. Opposite corners of a line sometimes
// round to the same point. Keep the centre of each end but give the nib
// its width back, in the original order that the hand traces the marks.
function pencilLines({ position: p }) {
  for (let i = 0; i + 11 < p.length; i += 12) {
    const x = (p[i] + p[i + 3]) / 2, z = (p[i + 2] + p[i + 5]) / 2;
    const u = (p[i + 6] + p[i + 9]) / 2, v = (p[i + 8] + p[i + 11]) / 2;
    const length = Math.hypot(u - x, v - z);
    if (!length) continue;
    const dx = (u - x) / length, dz = (v - z) / length;
    const w = length > .10 ? .008 : .006;
    const corner = (j, a, b, side, over) => {
      p[i + j] = a + side * w * dz + over * dx;
      p[i + j + 2] = b - side * w * dx + over * dz;
    };
    corner(0, x, z, 1, -.003);
    corner(3, x, z, -1, -.003);
    corner(6, u, v, -1, .003);
    corner(9, u, v, 1, .003);
  }
}

export function prepareScenery(shapes, facts) {
  if (facts[0]?.place === 'ch_desert' && !facts[0].fine) {
    for (const { node, number } of facts) if (node === 'static') plantPears(shapes[number]);
    return;
  }
  if (facts[0]?.place === 'ch_observatory') {
    const i = facts.findIndex(piece => piece.node === 'sketch');
    if (i >= 0) pencilLines(shapes[i]);
    return;
  }
  const role = roles[facts[0]?.place];
  if (!role || facts[0].fine) return;
  const workshop = facts[0].place === 'ch_workshop';
  const {
    at: [cx, floor, cz],
    left,
    right,
    span,
    top,
  } = role;
  for (let k = 0; k < shapes.length; k++) {
    if (facts[k].node !== 'static') continue;
    const { position, tint, index } = shapes[k];
    const marked = new Uint8Array(position.length / 3);
    let face = false,
      coat = false,
      fence = false;
    for (let i = 0; i < marked.length; i++) {
      const paint = tint[4 * i + 3];
      // The new garage lane crosses the white pond fence. Remove the two
      // posts in the drive and every rail touching them. The end posts stay.
      if (workshop && paint === 0 && tint[4 * i] === 244 && tint[4 * i + 1] === 239 && tint[4 * i + 2] === 230) {
        const x = position[3 * i], y = position[3 * i + 1], z = position[3 * i + 2];
        if (x > -31 && x < -26.8 && y > 4 && y < 6 && z > -200 && z < -196) {
          marked[i] = POND_FENCE;
          fence = true;
        }
      }
      if (paint !== FIGURE && paint !== SIGN) continue;
      const x = position[3 * i] - cx,
        y = position[3 * i + 1] - floor,
        z = position[3 * i + 2] - cz;
      if (x < left || x > right || Math.abs(z) > span || y < 0 || y > top) continue;
      marked[i] = FIGURE_PART;
      face ||= paint === SIGN && y > 0.67 * top;
      coat ||= paint === FIGURE && tint[4 * i] > 225 && tint[4 * i + 2] < 60;
    }
    const actor = face && coat;
    if (!actor && !fence) continue;
    let next = 0;
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2];
      if (actor && marked[a] === FIGURE_PART && marked[b] === FIGURE_PART && marked[c] === FIGURE_PART) continue;
      if (fence && (marked[a] === POND_FENCE || marked[b] === POND_FENCE || marked[c] === POND_FENCE)) continue;
      index[next++] = a;
      index[next++] = b;
      index[next++] = c;
    }
    shapes[k].index = index.subarray(0, next);
  }
}
