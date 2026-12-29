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

export function prepareScenery(shapes, facts) {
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
