// Camera positions in the island's own coordinate system, measured against
// the buildings, the lane to the chapel, and the waterline. Each pair of
// points is a travelling shot. Between shots the spring arm follows the car.
import { chapters } from '../../data/chapters.ts';
import { viewOf } from '../views.js';
import { travelerAt } from '../places/pilgrim.js';
import { airmailAt } from '../look/air/currents-airmail.js';
import { pageAt } from '../look/air/currents-glider.js';
import { mix, smooth, clamp, moments, short } from './storyboard.js';
import { distance, location } from '../route.js';
import { ferryAt } from '../countryside/ferry.js';

// Seconds from the start of the full film, then the camera position, its
// subject and the vertical angle of view. The final two points are optional.
const scenes = chapters.map(({ view }) => viewOf(view));
const shots = [
  [5, 17, [-6, 10, -127], [-54, 14, -134], 54, [-24, 11, -130], [-57, 14, -134]],
  [17, 26, [-31, 9, -143.9], [-48, 6, -157], 48, [-32, 9, -149], [-52, 6, -157]],
  [31, 40, [-55.5, 5.2, -134.1], [-50.7, 5.75, -136.1], 44, [-54.4, 5.4, -134.6], [-50.2, 5.9, -136.2]],
  [40, 52, [-116, 26, -128], [-63, 10, -130], 54, [-87, 23, -111], [-49, 10, -130]],
  [62, 74, 'place'],
  [82, 86, [-21.75, 6.54, -105.56], [-21.54, 6.42, -110.12], 33, [-21.1, 6.62, -105.98], [-21.54, 6.35, -110.12]],
  [86, 91, [-20.4, 6.62, -108.78], [-21.547, 6.236, -110.12], 36],
  [91, 98, 'high'],
  [98, 104, [-42.2, 6.34, -103.56], [-41.6, 5.8, -105.8], 46],
  [104, 116, [-34, 10, -97], [-19, 11, -110], 56, [-24, 11, -97], [-17, 11, -110]],
  [116, 133, 'place'],
  [133, 144, [-21, 15.2, -97.6], [-17.8, 11.7, -110], 50, [-18, 14, -99], [-17.8, 11.1, -110]],
  [149, 159, [-42, 9, -99], [-31, 13, -110], 47, [-40, 10, -100], [-31, 13, -110]],
  [166, 170, [32.1, 7.51, -103.79], [37.17, 7.55, -107.28], 37],
  [170, 171.7, [33.7, 7.23, -107.47], [36.92, 7.24, -107.65], 34],
  [171.7, 174.3, [34.51, 7.23, -107.62], [36.52, 7, -107.61], 19],
  [174.3, 180, [32.1, 7.51, -103.79], [37.17, 7.55, -107.28], 37, [30.7, 8.6, -102.83], [37, 7.1, -107.28]],
  [180, 186, [31, 12, -95], [56, 9, -111], 48, [42, 13, -95], [56, 9, -112]],
  [186, 198, 'place'],
  [201, 212, [45, 13, -105], [78, 25, -138], 44, [51, 15, -103], [78, 25, -138]],
  [225, 238, 'high'],
  [244, 255, [7, 17, 68], [11, 6, 24], 51, [6, 8, 48], [11, 5, 21]],
  [255, 266, [-12, 9, 52], [17, 7, 17], 48, [-4, 8.6, 41], [20, 7.6, 17]],
  [266, 272, 'walk'],
  [272, 275, 'boots'],
  [275, 281, 'hill'],
  [281, 288, 'trail'],
  [288, 294, [-35, 18, -18], [-50, 18, -20], 45, [-38, 17.5, -19], [-50, 18, -20.6]],
  [294, 303, [-11, 3.6, 50], [-20.75, 0.7, 42.75], 48, [-12, 3.1, 51], [-20.75, 0.7, 42.75]],
  [312, 326, 'high'],
  [336, 346, [85, 17, 1], [65, 16, 17], 51, [80, 16, 3], [65, 16, 18]],
  [346, 354, [82, 23, 6], [66, 14, 16], 48, [78.4, 20.2, 4.4], [66.4, 13, 16.2]],
  [354, 364, [87, 34, -27], [65, 12.5, 10], 49, [92, 39, -21], [65, 13, 14]],
  [374, 385, [74, 19, 44], [54, 21, 49], 45, [72, 22, 47], [54, 22, 49]],
  [410, 421, [11, 43, 80], [-50, 26, 97], 48, [-27, 28, 93], [-60, 25.6, 100]],
  [421, 434, 'place'],
  [434, 442, [-3.7, 21.6, 78.51], [-4.38, 20.9, 77.17], 43, [-4.02, 21.34, 78.11], [-4.38, 20.88, 77.13]],
  [442, 454, [-4.41, 21.14, 77.94], [-4.38, 20.79, 77.04], 31],
  [459, 471, 'high'],
  [477, 488, [-1, 27, 122], [-17, 38, 151], 50],
  [506, 517, 'street'],
  [524, 538, 'place'],
  [545, 557, [84, 27, 124], [97, 28, 126], 50],
  [562, 576, 'high'],
  [577, 584, 'airmail'],
  [584, 595, [109, 31.8, 63], [99.4, 31.4, 60], 37, [107, 31.8, 62], [99.4, 31.4, 60]],
  [595, 601, [103.7, 31.25, 59.1], [99.4, 30.85, 60], 38],
  [601, 606, [100.8, 31.56, 59.5], [99.77, 30.72, 59.71], 21],
  [606, 614, [103.5, 31.47, 61.68], [99.5, 30.86, 60.08], 31],
  [614, 622, 'sign'],
  [629, 640, 'place'],
  [640, 656, [102.2, 32.56, -71.35], [92.4, 29.8, -43], 42, [99, 32, -69], [92.4, 30, -43]],
  [662, 675, 'high'],
  [684, 698, [22, 44, -80], [-12.5, 37, -62.6], 48, [11, 38, -73], [-12.5, 37, -62.6]],
  [701, 712, 'place'],
  [712, 716, [-32.9, 35, -72.15], [-30.39, 34.88, -72.61], 35],
  [716, 722, [-31.6, 35.1, -71.95], [-30.35, 34.78, -72.66], 27, [-30.9, 35.1, -72.1], [-30.35, 34.78, -72.66]],
  [722, 726, [-28.2, 35.05, -72.8], [-30.42, 34.87, -72.25], 39],
  [726, 733, [-34, 35, -69], [-30.3, 34.7, -72.5], 28],
  [736, 749, 'high'],
  [756, 769, [-53, 44, -72], [-38, 46, -73], 50, [-54, 47, -69], [-38, 46, -73]],
  [782, 795, 'high'],
  [795, 806, [-78.1, 45.2, -47.1], [-77.18, 44.74, -49.36], 41, [-77.6, 45, -47.73], [-77.18, 44.8, -49.36]],
  [806, 814, [-77.28, 44.98, -48.21], [-77.2, 44.86, -49.37], 40],
  [814, 822, 'high'],
  [822, 829, 'letter'],
  [833, 836, [-77.5, 44.9, -40.1], [-79.94, 44.32, -44.2], 37],
  [836, 840, [-79.52, 44.35, -42.22], [-79.94, 44.29, -44.2], 35],
  [840, 848, [-81.6, 44.85, -45.7], [-79.7, 44.52, -44.1], 43, [-78.91, 45.45, -47.3], [-79.94, 44.52, -44.1]],
  [848, 870, 'place'],
];
const brief = [
  [4, 12, shots[0][2], shots[0][3], 54, shots[0][5], shots[0][6]],
  [15, 19, 'place'],
  [32, 39, 'place'],
  [49, 55, 'place'],
  [64, 71, [-12, 9, 52], [17, 7, 17], 48, [-4, 8.6, 41], [20, 7.6, 17]],
  [71, 78, 'walk'],
  [78, 85, 'trail'],
  [87, 92, 'place'],
  [100, 104, [81, 16, 3], [65, 16, 18], 51],
  [104, 109, [78.4, 20.2, 4.4], [66.4, 13, 16.2], 46],
  [125, 134, 'place'],
  [144, 151, 'street'],
  [152, 163, 'place'],
  [175, 184, 'high'],
  [189, 199, 'sign'],
  [199, 204, 'place'],
  [216, 227, 'place'],
  [236, 246, 'high'],
  [259, 270, 'place'],
];

const point = ({ x, y, z }, h = 0) => [x, y + h, z];
const towards = (a, b, f) => a.map((v, i) => mix(v, b[i], f));

const cuts = { walk: 2.9, bookshop: 2.4 };
export const momentKey = (m, t) => m.id + (t - m.from >= cuts[m.id] ? '-wide' : '');

// Keep the car's follow camera alive while these six details are on
// screen. A cut returns to today's suspension and steering, never the
// coordinates where the camera departed. The walker is on the real lane.
export function momentPose(moment, time, road, aspect) {
  const { id, from, end } = moment;
  const u = smooth(from, end, time), portrait = 1 - smooth(.45, 1.3, aspect);
  const pose = (street, eye, subject, angle, widen = 22) => ({
    at: location(street, eye), look: location(street, subject),
    lens: angle + widen * portrait, roll: 0,
  });
  if (id === 'drawing') return pose(174,
    towards([-21.97, 6.65, -109.42], [-21.46, 6.59, -109.37], u),
    towards([-21.84, 6.04, -110.02], [-21.43, 6.12, -110.09], u), 42, 24);
  if (id === 'walk') {
    const { x, y, z } = travelerAt(road, 'full', time);
    if (time - from < cuts.walk) return pose(448, [x - .6, y + .4, z + 1.75], [x - .1, y + .42, z], 38, 16);
    return pose(448, [x + 4.6 + 1.1 * u, y + 2.4, z + 1.4],
      towards([-49, 17.8, -20.6], [x, y + 1.35, z], .72 * portrait), 49, 16);
  }
  if (id === 'gate') return pose(571,
    towards([65.8, 16.6, 18.4], [63.8, 15.1, 19.7], u),
    [57.62, 14.1, 27.58], 39, 24);
  if (id === 'diary') return pose(1084,
    towards([100.63, 31.94, 61.57], [100.8, 31.59, 59.5], smooth(.04,.64,u)),
    towards([99.4, 30.91, 60.1], [99.76, 30.72, 59.61], smooth(.04,.64,u)), 40 - 15 * smooth(.04,.64,u), 18);
  if (id === 'bookshop') {
    if (time - from < cuts.bookshop) return pose(1206,
      towards([-31.6, 35.1, -71.95], [-31.08, 35.1, -72.1], u),
      [-30.35, 34.81, -72.66], 37, 25);
    return pose(1206, towards([-28.2, 35.05, -72.8], [-28.5, 35.08, -72.75], u),
      [-30.42, 34.87, -72.25], 40, 27);
  }
  // The summit looks over another, wooded ridge. Pull back above its
  // lip as the ferry recedes beyond the headland, out to open water.
  const ferry = ferryAt(time);
  const at = towards([-237, 20, -179], [-223, 38, -159], u);
  return { at, look: [ferry[0], ferry[1] + 4 + 3 * u, ferry[2]], lens: 34 + 19 * portrait, roll: 0 };
}

const briefEnding = { id: 'ferry', from: short.cues.at(-1).from, end: short.duration };

export function direct({ sample, elapsed, mode, road, aspect, calm, camera }) {
  const { s, index, part } = sample;
  if (!camera && !calm) {
    const m = mode === 'full' ? moments.find(m => elapsed >= m.from && elapsed < m.end)
      : elapsed >= briefEnding.from ? briefEnding : null;
    if (m) return { id: momentKey(m, elapsed), pose: momentPose(m, elapsed, road, aspect) };
  }
  const list = mode === 'full' ? shots : brief;
  const shot = list.find(([a, b]) => elapsed >= a && elapsed < b);
  const narrow = 1 - smooth(0.5, 1.32, aspect);
  const shotKind = camera === 2 ? 'high' : camera === 1 ? null : shot?.[2];
  const kind = calm && !camera ? (sample.rests ? 'place' : null) : shotKind;
  const on = (where, above, side = 0) => point(road.at(where, side), above);
  const u = calm ? 0.5 : shot ? smooth(shot[0], shot[1], elapsed) : 0.5;
  let at, look, lens;
  if (!kind) return { id: 'follow' };
  if (kind === 'place') {
    const v = scenes[index].fit(aspect, calm ? 0 : elapsed - part.ring);
    at = v.at;
    look = v.look;
    lens = v.fov - 16 * narrow;
    if (!calm) at = towards(at, look, 0.063 * u);
  } else if (kind === 'high') {
    at = on(s - 15, 25 + 6 * Math.sin(s * 0.034), -4.3);
    look = on(s + 5, 0.5, 1.1);
    lens = 50;
  } else if (kind === 'street') {
    at = on(distance(mix(910, 875, u)), mix(10, 2.9, u), 0.6);
    look = on(distance(mix(872, 842, u)), 3.2);
    lens = 50;
  } else if (kind === 'airmail') {
    at = location(1084, [101, 47, 27]);
    look = towards(location(1084, [134, 39, 10]), point(airmailAt(elapsed)), 0.72 + 0.28 * narrow);
    lens = 49;
  } else if (kind === 'letter') {
    const { x, y, z } = pageAt(elapsed),
      pull = 1 + 0.62 * narrow;
    at = [x - 4.4 * pull, y + 5.9 * pull, z + 1.8 * pull];
    look = [x, y - 0.42 * pull, z];
    lens = 46;
  } else if (['walk', 'trail', 'boots', 'hill'].includes(kind)) {
    const { x, y, z } = travelerAt(road, mode, elapsed);
    at = kind === 'walk' ? [x - 1.8, y + 1.22, z + 4] : [x + 5.1, y + 2.15, z + 1.4];
    look = kind === 'walk' ? [x - 0.3, y + 1.1, z] : [-49, 17.8, -20.6];
    lens = kind === 'walk' ? 39 : 49;
    if (kind === 'boots') {
      at = [x - 0.6, y + 0.4, z + 1.75];
      look = [x - 0.1, y + 0.42, z];
      lens = 38;
    }
    if (kind === 'hill') {
      at = [-42 - 2 * u, 17, -24];
      look = [x, y + 1.1, z];
      lens = 25;
    }
    if (kind === 'trail') look = towards(look, [x, y + 1.35, z], 0.75 * narrow);
  } else if (kind === 'sign') {
    at = on(distance(mix(1024, 1042, u)), mix(6.7, 4.1, u), -1.35);
    look = on(distance(1056), 3.8, 1 + 3.5 * narrow);
    lens = 52;
  } else {
    const [, , eye, target, fov, finish, end] = shot;
    at = finish ? towards(eye, finish, u) : towards(eye, target, 0.056 * u);
    look = end ? towards(target, end, u) : target;
    lens = fov;
    // Keep both people in a conversation, even when the available
    // horizontal angle of view is less than half the vertical one.
    if (narrow) {
      const widen = { 82: 7, 442: 11, 595: 18, 606: 18, 712: 29 };
      lens += (widen[shot[0]] ?? 0) * narrow;
      if (shot[0] === 86) look = towards(look, [-21.795, 6.28, -110.08], narrow);
      if (shot[0] === 722) look = towards(look, [-30.4, 34.87, -71.8], narrow);
    }
  }
  if (index === 4 && Array.isArray(kind) && elapsed < (mode === 'short' ? 109 : 354)) {
    look = towards(look, [68, look[1], 19], 0.85 * narrow);
    lens += 8 * narrow;
  }
  if (Array.isArray(kind)) {
    const anchor = [98,174,246,448,571,718,872,1084,1206,1342][index];
    const street = shot[0] === 82 || shot[0] === 86 ? 174 : anchor;
    at = location(street, at);
    look = location(street, look);
  }
  const id = camera ? kind : calm ? kind + index : shot[0];
  return { id, pose: { at, look, lens: clamp(lens + 16 * narrow, 21, 100), roll: 0 } };
}
