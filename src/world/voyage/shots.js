// Camera positions in the island's own coordinate system, measured against
// the buildings, the lane to the chapel, and the waterline. Each pair of
// points is a travelling shot. Between shots the spring arm follows the car.
import { chapters } from '../../data/chapters.ts';
import { viewOf } from '../views.js';
import { travelerAt } from '../places/pilgrim.js';
import { gateAngle } from '../places/gate.js';
import { atDesk } from '../places/search-desk.js';
import { airmailAt } from '../look/air/currents-airmail.js';
import { pageAt } from '../look/air/currents-glider.js';
import { mix, smooth, clamp, moments, short, shortSearch, fullReactor, shortReactor } from './storyboard.js';
import { distance, location } from '../route.js';
import { ferryAt } from '../countryside/ferry.js';
import { benches, reactor, shelter, stops, switchboard } from '../glances.js';

// The hillside below the house is lower than the old town pad. Move
// camera and subject together to preserve the sight line onto the diary.
const diary = ([x, y, z]) => [x, y - 3, z];
// The roadside displays turn to face an approaching driver. Start at the
// open end of the stall, then track across its front in metres of road.
const tracking = {
  car: [-4.3, -1.5],
  parcel: [-5.65, -3.45],
  porch: [-1.3, 1.5],
  pureflow: [.35, -1.8],
  valum: [-4.8, -2.5],
  returns: [-5.1, -2.5],
  merchant: [-1.65, .18],
  checkout: [-3.9, -1.7],
};

// Seconds from the start of the full film, then the camera position, its
// subject and the vertical angle of view. The final two points are optional.
const scenes = chapters.map(({ view }) => viewOf(view));
const shots = [
  [3, 9, [-12.6, 11.5, -129], [-46, 15.7, -136], 55, [-18, 11, -131], [-47, 15.5, -136]],
  [9, 18, [-24, 10.7, -134], [-41, 8.7, -134], 52, [-31, 10.4, -134], [-44, 8.5, -135]],
  // Ride under the lanterns. Widen to the whole district on “Growing up abroad”.
  [23.5, 31, [-54, 22, -154], [-83, 10, -123], 52, [-71, 27, -162], [-87, 12, -121]],
  [31, 36, [-55.5, 5.2, -134.1], [-50.7, 5.75, -136.1], 44, [-54.4, 5.4, -134.6], [-50.2, 5.9, -136.2]],
  [36, 44, [-72.8, 5.4, -100.85], [-69.05, 8.21, -87.2], 49, [-67.3, 7.3, -100.15], [-67.96, 8.44, -87.55]],
  [44, 52, [-116, 26, -128], [-63, 10, -130], 54, [-87, 23, -111], [-49, 10, -130]],
  [62, 72.3, 'car'],
  [82, 86, [-21.75, 6.54, -105.56], [-21.54, 6.42, -110.12], 33, [-21.1, 6.62, -105.98], [-21.54, 6.35, -110.12]],
  [86, 91, [-20, 6.72, -108.28], [-21.547, 6.51, -110.12], 43],
  [91, 98, 'high'],
  [98, 104, [-21.82, 6.89, -109.66], [-21.8, 6.05, -110.05], 38],
  [104, 116, [-34, 10, -97], [-19, 11, -110], 56, [-24, 11, -97], [-17, 11, -110]],
  [116, 121, [-21, 15.2, -97.6], [-17.8, 10.9, -110], 50, [-18, 14, -99], [-17.8, 10.3, -110]],
  // Stay with the moving claw from the imagined block to the line about code.
  [121, 141, 'arm'],
  [141, 146, [-29.4, 7.52, -106.5], [-26, 6.42, -109.9], 44, [-28.3, 7.2, -107.1], [-26, 6.37, -109.9]],
  [146, 151.8, [5.7, 9, -104.5], [3.9, 8.4, -110.2], 41, [4, 8.8, -106.6], [3.9, 8.4, -110.2]],
  [151.8, fullReactor.from, 'plane'],
  [166, 170, [32.1, 7.51, -103.79], [37.17, 7.55, -107.28], 37],
  [170, 171.7, [33.7, 7.23, -107.47], [36.92, 7.24, -107.65], 34],
  [171.7, 174.3, [34.51, 7.23, -107.62], [36.52, 7.08, -107.61], 32],
  [174.3, 180, [32.1, 7.51, -103.79], [37.17, 7.55, -107.28], 37, [30.7, 8.6, -102.83], [37, 7.1, -107.28]],
  [180, 186, [31, 12, -95], [56, 9, -111], 48, [42, 13, -95], [56, 9, -112]],
  [186, 196.5, 'place'],
  [196.5, 204, 'parcel'],
  [204, 212, [45, 13, -105], [78, 22, -138], 49, [51, 15, -103], [78, 22, -138]],
  [225, 238, 'high'],
  [244, 255, [7, 17, 68], [11, 6, 24], 51, [6, 8, 48], [11, 5, 21]],
  [255, 266.97, [-12, 9, 52], [17, 7, 17], 48, [-4, 8.6, 41], [20, 7.6, 17]],
  [281, 288, 'trail'],
  [288, 294, [-35, 18, -18], [-50, 18, -20], 45, [-38, 17.5, -19], [-50, 18, -20.6]],
  [294, 303, [-11, 3.6, 50], [-20.75, 0.7, 42.75], 48, [-12, 3.1, 51], [-20.75, 0.7, 42.75]],
  [312, 326, 'high'],
  [336, 346, [85, 17, 1], [65, 16, 17], 51, [80, 16, 3], [65, 16, 18]],
  [346, 354, [82, 23, 6], [66, 14, 16], 48, [78.4, 20.2, 4.4], [66.4, 13, 16.2]],
  // Look across the track, clear of the pencil's final sweep in front of 52.
  [354, 359, [74.94, 16.22, 20.31], [70.08, 15.84, 21.49], 48, [74.03, 16.08, 20.43], [70.08, 15.84, 21.49]],
  [359, 366.6, [87, 34, -27], [65, 12.5, 10], 49, [92, 39, -21], [65, 13, 14]],
  [374, 385, [74, 19, 44], [63, 18.5, 54], 38, [68.55, 18.28, 51.87], [64.77, 18.23, 53.85]],
  [389.5, 399, 'triathlon'],
  [410, 421, [11, 43, 80], [-50, 28, 97], 50, [-17, 32, 89], [-58, 29, 100]],
  [421, 433.7, 'place'],
  [433.7, 438.8, 'pureflow'],
  [438.8, 442, [-3.7, 21.6, 78.51], [-4.38, 20.9, 77.17], 43, [-4.02, 21.34, 78.11], [-4.38, 20.88, 77.13]],
  [442, 454, [-4.41, 21.14, 77.94], [-4.38, 20.79, 77.04], 31],
  [459, 471, 'high'],
  [473.4, 484.8, 'porch'],
  [506, 517, 'street'],
  [524, 537.4, [87, 28.2, 120], [68, 23.7, 114], 45, [81, 26.4, 121], [71, 24.4, 114]],
  [537.4, 545, [76.6, 25.4, 119.6], [73.65, 25.15, 112.85], 45],
  [545, 549.45, [83.1, 27, 124], [90, 25.17, 126.2], 50],
  // The salesman has engineered himself out of a job. Hold on the empty
  // chair and the idle receiver before the next call reaches Valum.
  [549.45, 555.7, [78.74, 23.43, 113.86], [76.13, 22.81, 112.4], 43,
    [77.48, 23.57, 113.97], [76.12, 22.78, 112.41]],
  [555.7, 562, 'valum'],
  [562, 570, 'high'],
  [570, 576.6, 'airmail'],
  // Thousands of calls, then just the one in the kitchen.
  [576.6, 580, 'exchange'],
  [580, 584.1, 'patch'],
  [584.1, 588.6, diary([100.44, 31.05, 60.86]), diary([99.85, 30.75, 60.08]), 40,
    diary([100.65, 31.29, 60.42]), diary([99.77, 30.783, 60.01])],
  [588.6, 594, diary([109, 31.8, 63]), diary([99.4, 31.4, 60]), 37, diary([106.9, 31.8, 62]), diary([99.4, 31.4, 60])],
  [594, 597, diary([99.54, 31.44, 57.87]), diary([97.99, 31.81, 58.46]), 38,
    diary([99.18, 31.74, 58.16]), diary([97.99, 31.88, 58.419])],
  [597, 601, diary([103.7, 31.25, 59.1]), diary([99.4, 31.02, 60]), 31],
  [601, 606, diary([100.8, 31.56, 59.5]), diary([99.77, 30.72, 59.71]), 21],
  [606, 608.5, diary([103.5, 31.47, 61.68]), diary([99.5, 30.98, 60.08]), 30, diary([103.53, 31.49, 60.87]), diary([99.5, 31, 60.15])],
  [608.5, 613.1, 'shelter'],
  [613.1, 618.8, 'sign'],
  [618.8, 629, [109.7, 35.86, -76.23], [94.87, 31.86, -54.87], 42, [103, 33, -72], [94.5, 31.4, -55]],
  [629, 637.7, [98.8, 31.27, -64.31], [96.4, 30.81, -61.6], 34, [97.93, 31.11, -63.24], [96.4, 30.81, -61.6]],
  [637.7, 641.3, [101.9, 32.56, -71.38], [94.54, 31.1, -55.1], 34],
  [641.3, 645.2, [89.1, 33.83, -58.75], [85.8, 31.35, -54.6], 42],
  [645.2, 651.6, [64, 37, -85], [43.5, 36.7, -89.9], 42, [61.5, 37.4, -86], [43.5, 36.7, -89.9]],
  [651.6, 659.6, 'returns'],
  [659.6, 665.9, 'offshore'],
  [665.9, 671.6, 'look-up'],
  [684, 697, [22, 44, -80], [-12.5, 37, -62.6], 48, [11, 38, -73], [-12.5, 37, -62.6]],
  [697, 702.5, 'merchant'],
  [702.5, 712, 'place'],
  [712, 716, [-32.9, 35, -72.15], [-30.39, 34.88, -72.61], 35],
  [716, 722, [-31.6, 35.1, -71.95], [-30.35, 34.78, -72.66], 27, [-30.9, 35.1, -72.1], [-30.35, 34.78, -72.66]],
  [722, 726, [-28.2, 35.05, -72.8], [-30.42, 35.05, -72.25], 50],
  // Remain on the pavement as the car passes. Follow the clerk's gaze
  // back to the one book that never made it into the customer's bag.
  [726, 733, [-31.68, 35.2, -71.1], [-30.5, 34.91, -72.62], 40, [-31.19, 35.23, -72.1], [-30.61, 34.61, -72.65]],
  [744.6, 751.5, 'storefront'],
  [751.5, 763, 'checkout'],
  [780.4, 787, 'beacon'],
  [787, 795, 'easel'],
  [795, 803.8, [-78.1, 45.2, -47.1], [-77.18, 44.74, -49.36], 41, [-77.6, 45, -47.73], [-77.18, 44.8, -49.36]],
  [803.8, 807.6, [-77.6, 44.51, -48.68], [-77.13, 44.35, -49.41], 35, [-77.17, 44.67, -48.82], [-77.11, 44.37, -49.41]],
  [807.6, 814, [-77.28, 44.98, -48.21], [-77.2, 44.86, -49.37], 40, [-76.59, 45, -48.3], [-77.2, 44.86, -49.37]],
  [814, 817.5, [-73.05, 45.5, -49.2], [-74.29, 44.45, -51.75], 44, [-73.29, 45.24, -49.7], [-74.18, 44.43, -51.81]],
  [817.5, 822, [-73.61, 44.87, -51.13], [-74.06, 44.32, -52.04], 45, [-73.99, 45.34, -51.54], [-74.04, 44.37, -52.11]],
  [822, 829, 'letter'],
  [833, 836, [-77.5, 44.9, -40.1], [-79.94, 44.32, -44.2], 37],
  [836, 840, [-79.52, 44.35, -42.22], [-79.94, 44.40, -44.2], 43],
  [840, 848, [-81.6, 44.85, -45.7], [-79.7, 44.52, -44.1], 43, [-78.91, 45.45, -47.3], [-79.94, 44.52, -44.1]],
  [848, 870, 'place'],
];
// A number in column three reuses the full shot at that second, including
// its portrait framing. The abridged edit supplies its own camera timing.
const brief = [
  [4, 12, shots[0][2], shots[0][3], 54, shots[0][5], shots[0][6]],
  [15, 19, 'place'],
  [30.8, 36.4, 'arm'],
  [36.4, shortReactor.from, 'plane'],
  [shortSearch.end, 56, 'place'],
  [64, 71, [-12, 9, 52], [17, 7, 17], 48, [-4, 8.6, 41], [20, 7.6, 17]],
  [71, 78, 'walk'],
  [78, 85, 'trail'],
  [87, 92, 'place'],
  [100, 104, [81, 16, 3], [65, 16, 18], 51],
  [104, 109, [78.4, 20.2, 4.4], [66.4, 14.5, 16.2], 46],
  // Leave the street before the camera reaches the shop awning. Follow
  // the story into Pureflow, then hold for the change from 2% to 3%.
  [125, 128.15, 'place'],
  [128.15, 131.45, 'pureflow'],
  [131.45, 133, 438.8],
  [133, 139, 442],
  [146, 153, 'street'],
  [153, 158, 'porch'],
  [160, 163.25, 524],
  // Inside the garage when the calls begin. Hold the board until the
  // amount is actually said.
  [163.25, 165.95, [73.37, 24.01, 109.16], [71.58, 23.47, 105.17], 46, [72.6, 23.83, 108.58], [71.58, 23.47, 105.17]],
  [165.95, 171, 'place'],
  // The performance starts at 184.5 (storyboard.js).
  [174, 179.8, 'sign'],
  [179.8, 183.5, 597],     // the family and the phone
  [183.5, 186.6, 618.8],   // countdown
  [186.6, 191.8, 629],     // failed call, blackout and restart
  [191.8, 194.1, 637.7],   // the appointment is booked
  [194.1, 196.4, 641.3],   // the third trophy
  [196.4, 200.5, 645.2],   // winner
  [200.5, 204.5, 'returns'],
  [216, 225.9, 'place'],
  [225.9, 230.4, 'storefront'],
  [236, 241.75, 'beacon'],
  [241.75, 247, 'easel'],
  [247, 249.45, 833],
  [249.45, 253.5, 836],
  [253.5, 256.3, 814],
  [256.3, 259, 817.5],
  [259, 270, 'place'],
];

const point = ({ x, y, z }, h = 0) => [x, y + h, z];
const towards = (a, b, f) => a.map((v, i) => mix(v, b[i], f));

// Track in the coordinates of the workbench so the camera can pass the
// posts of the awning and still see the controls at the other end.
function atBench(road, [meter, side, angle], elevation) {
  const { x, y, z, yaw } = road.at(meter, side);
  const turn = yaw - Math.sign(side) * Math.PI / 2 + angle;
  const c = Math.cos(turn), s = Math.sin(turn);
  return (a, b, d) => [x + a * c + d * s, (elevation ?? y + .1) + b, z - a * s + d * c];
}

// Track just ahead of the walker, then cross to the chapel side of the
// path. Both compositions leave the lower third clear for the captions.
function chapelWalk(road, mode, time, narrow, close, u) {
  const { x, y, z, yaw, rise } = travelerAt(road, mode, time);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (side, h, ahead) => [x + side * c - ahead * s, y + h, z - side * s - ahead * c];
  if (close) {
    const turn = mix(.605, .496, u);
    const radius = mix(1.55, 1.34, u) + .16 * narrow;
    return {
      at: at(-radius * Math.sin(turn), 1.315 + .038 * u + rise, radius * Math.cos(turn)),
      look: at(0, 1.533 + .015 * u - .047 * narrow + rise, .185 - .104 * narrow),
      lens: 20.5 + 17.5 * narrow, roll: 0,
    };
  }
  return {
    at: [x + 5.1 + 1.2 * u, y + 1.31 + .56 * u, z + 1.05 - .77 * narrow],
    look: towards([-49, 16.58, -20.6], [x, y + .91, z], .61 + .23 * narrow),
    lens: 43 + 13 * narrow, roll: 0,
  };
}

const cuts = { walk: 6.75, bookshop: 2.4 };
export const momentKey = (m, t) => m.id + (t - m.from >= cuts[m.id] ? '-wide' : '');

// Keep the car's follow camera alive while these details are on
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
  if (id === 'reactor') {
    const plant = atBench(road, [reactor.s, reactor.side, reactor.yaw], reactor.deck);
    // Clear the cliff on the approach, then descend above the water.
    const turn = mix(-.54, .23 - .33 * portrait, u);
    const radius = mix(62, 38, u) + mix(5, 13, u) * portrait;
    // Hold the turbine hall in frame as the dome grows on a narrow phone.
    const framing = 2 * Math.atan(mix(.805, .42, portrait) / aspect) * 180 / Math.PI;
    const lens = Math.max(48 + 31 * portrait, framing) + 6 * (1 - u);
    return {
      at: plant(Math.sin(turn) * radius, mix(25, 13 + 5 * portrait, u), Math.cos(turn) * radius),
      look: plant(mix(-1 + portrait, 3 + 3.6 * portrait, u), mix(16.5, 11.7, u) + 2 * portrait, 1),
      lens, roll: 0,
    };
  }
  if (id === 'search') {
    // Keep both ends of the query in the frame even on a narrow phone.
    // Pull back in portrait so the near plane stays above the desktop.
    const depth = mix(.9, .72, u) + portrait * .25;
    const height = mix(.41, .31, u) + portrait * .13;
    const halfHeight = Math.max(mix(.36, .31, u), mix(.39, .35, u) / aspect);
    const lens = 2 * Math.atan(halfHeight / depth) * 180 / Math.PI;
    return { at: atDesk(mix(.13, -.012, u), height, depth), look: atDesk(0, .19, 0), lens, roll: 0 };
  }
  if (id === 'walk') {
    const cut = from + cuts.walk, close = time < cut;
    return chapelWalk(road, 'full', time, portrait, close, close ? smooth(from, cut, time) : smooth(cut, end, time));
  }
  if (id === 'gate') {
    // Move along the inside lane ahead of the runner. Stay clear of the
    // tally board and the pencil, with the open door behind his shoulder.
    const a = gateAngle(time);
    const lane = (angle, r, height) => [66 + r * Math.cos(angle), height, 16 + r * Math.sin(angle)];
    const radius = mix(12.46, 7.68, smooth(0, 1.96, time - from));
    return pose(571, lane(a + .704, radius, 15.62 - .96 * u),
      lane(a + .045, 10.4, 15.14), 47, 13);
  }
  if (id === 'diary') return pose(1084,
    diary(towards([100.63, 31.94, 61.57], [100.8, 31.59, 59.5], smooth(.04,.64,u))),
    diary(towards([99.4, 30.91, 60.1], [99.76, 30.72, 59.61], smooth(.04,.64,u))), 40 - 15 * smooth(.04,.64,u), 18);
  if (id === 'bookshop') {
    if (time - from < cuts.bookshop) return pose(1206,
      towards([-31.6, 35.1, -71.95], [-31.08, 35.1, -72.1], u),
      [-30.35, 34.91, -72.66], 43, 19);
    return pose(1206, towards([-28.2, 35.05, -72.8], [-28.5, 35.08, -72.75], u),
      [-30.42, 34.87, -72.25], 40, 27);
  }
  // Look back from the water. The last boat crosses the path of light
  // beneath the same headland the journey began on.
  const ferry = ferryAt(time);
  const at = towards([-282, 7.2, -241], [-326, 14.5, -252], u);
  // Leave space for the last sentence before the water swells behind it.
  // Use the shot's own progress so both edits and a scrub land together.
  const wake = (.42 + .58 * smooth(.13, .58, u)) * (1 - smooth(.78, 1, u));
  return { at, look: [ferry[0], 6.1 + 6.9 * u, ferry[2]], lens: 38 + 16 * portrait, roll: 0, wake };
}

const briefMoments = [shortReactor, shortSearch, { id: 'ferry', from: short.cues.at(-1).from, end: short.duration }];

export function direct({ sample, elapsed, mode, road, aspect, calm, camera }) {
  // The long cut follows the voice. Keep the camera in the same frame
  // as the actors and their original animation keys.
  elapsed = sample.sceneTime ?? elapsed;
  const { s, index } = sample;
  const part = sample.scenePart ?? sample.part;
  if (!camera && !calm) {
    const m = (mode === 'full' ? moments : briefMoments).find(m => elapsed >= m.from && elapsed < m.end);
    if (m) return { id: momentKey(m, elapsed), pose: momentPose(m, elapsed, road, aspect) };
  }
  const list = mode === 'full' ? shots : brief;
  const edit = list.find(([a, b]) => elapsed >= a && elapsed < b);
  const shot = typeof edit?.[2] === 'number' ? shots.find(([a]) => a === edit[2]) : edit;
  const narrow = 1 - smooth(0.5, 1.32, aspect);
  const shotKind = camera === 2 ? 'high' : camera === 1 ? null : shot?.[2];
  const kind = calm && !camera ? (sample.rests ? 'place' : null) : shotKind;
  const on = (where, above, side = 0) => point(road.at(where, side), above);
  const u = calm ? 0.5 : edit ? smooth(edit[0], edit[1], elapsed) : 0.5;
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
  } else if (kind === 'beacon') {
    // Look past the turning beam towards the moon. Keep the lantern
    // just left of centre, where it appears on the painter's canvas.
    at = [-211, mix(48, 44.8, u), mix(-99, -89, u)];
    look = [-238, mix(42, 43, u) - .25 * narrow, mix(-97.45, -92.65, narrow)];
    lens = 49 + 5 * narrow;
  } else if (kind === 'easel') {
    // The same sunset, in miniature. Pull away to reveal the brushes
    // and the open stool as the car passes the ledge in watch.js.
    at = towards([-225.51, 33.21, -48.49], [-226.25, 33.32, -50.67], u);
    look = [-225.69 + .11 * narrow, mix(33.07, 32.79, u), -46.98];
    lens = 42 + (33 - 14 * u) * narrow;
  } else if (kind === 'arm') {
    const bench = atBench(road, benches.arm);
    at = bench(mix(-1.68, .38, u), mix(2.06, 1.74, u), mix(5.35, 3.83, u) + .4 * narrow);
    look = bench(-.23 - .08 * narrow, 1.43, .27);
    lens = 35 + (22 + 14 * u) * narrow;
  } else if (kind === 'plane') {
    const bench = atBench(road, benches.plane);
    at = bench(mix(-.55, 1.6, u), mix(2.22, 1.74, u), mix(5.4, 2.8, u));
    look = bench(mix(-.08, .86, u), mix(1.18, 1.31, u), mix(.35, .54, u));
    lens = 38 - 8 * u + (23 - 4 * u) * narrow;
  } else if (typeof kind === 'string' && Object.hasOwn(stops, kind)) {
    // Look in from the opposite verge so the exhibit is legible as we
    // pass. Keep the car and its headlights out of the foreground.
    const [post, side, h] = stops[kind];
    const facade = ['valum', 'storefront', 'returns', 'merchant'].includes(kind);
    const setback = facade ? -1.8 : .8, [from, end] = tracking[kind] ?? [4.1, .75];
    at = on(post + mix(from, end, u), h + mix(1.58, .88, u), Math.sign(side) * (setback - 1.45 * narrow));
    look = on(post, h + (kind === 'pureflow' || kind === 'merchant' ? .39 : 0), side);
    lens = (facade ? 50 : 42) + 14 * narrow;
    if (kind === 'triathlon') {
      // Begin on all three disciplines, then follow the colour of the
      // runner's shirt down the rack to his number on the middle bike.
      const rack = road.at(post, -6.52), close = smooth(.14, .98, u);
      const focus = (x, y, z) => [rack.x - x, rack.y + y, rack.z - z];
      at = towards(at, focus(1.45, 1.51, 2.99), close);
      look = towards(look, focus(.03, .80, .49), close);
      look[0] -= narrow * .36 * (1 - close);
      lens += 7 * narrow - (6 + 12 * narrow) * close;
    }
    if (kind === 'merchant') {
      // Let the sign and shutter establish the shop. Move in over the
      // passing car to see the first product changing hands at the counter.
      const close = smooth(.07, .82, u);
      look = on(post + .09 * close, h + .39 - .35 * close, side);
      at = towards(at, look, (.39 + .04 * narrow) * close);
      lens += (25 * narrow - 11) * close;
    }
    if (kind === 'valum') {
      const counter = atBench(road, benches.exchange), close = smooth(.1, .94, u);
      at = towards(at, counter(1.74, 1.68, 3.3), close);
      look = towards(look, counter(1.19 + .08 * narrow, 1.39, .58), close);
      lens -= 10 * close;
    }
  } else if (kind === 'street') {
    at = on(distance(mix(910, 875, u)), mix(10, 2.9, u), 0.6);
    look = on(distance(mix(872, 842, u)), 3.2);
    lens = 50;
  } else if (kind === 'airmail') {
    at = [mix(254, 264, u), mix(50, 45, u), mix(2, 17, u)];
    look = point(airmailAt(elapsed));
    lens = 44;
  } else if (kind === 'exchange' || kind === 'patch') {
    const { s: meter, setback } = switchboard;
    const bank = atBench(road, [meter, road.width(meter) * .5 + setback, 0]);
    if (kind === 'exchange') {
      at = bank(mix(3.2, .68, u), mix(3.02, 2.39, u), mix(6.19, 4.52, u));
      look = bank(-.15, 2.19, -.35);
      lens = 41 + 26 * narrow;
    } else {
      at = bank(mix(1.49, .31, u), 1.69, mix(-.49, -.29, u));
      look = bank(-.52, 1.53, -.87);
      lens = 37 + 21 * narrow;
    }
  } else if (kind === 'shelter') {
    // From a date on the calendar to the wait for a ride home.
    const stop = atBench(road, shelter);
    at = stop(mix(1.64, .42, u), mix(1.82, 1.51, u), mix(5.5, 2.84, u) + narrow * mix(1.35, .45, u));
    look = stop(mix(.07, .84, u), mix(1.54, 1.43, u), .04);
    lens = 39 + 24 * narrow;
  } else if (kind === 'letter') {
    const { x, y, z } = pageAt(elapsed),
      pull = 1 + 0.62 * narrow;
    at = [x - 4.4 * pull, y + 5.9 * pull, z + 1.8 * pull];
    look = [x, y - 0.42 * pull, z];
    lens = 46;
  } else if (kind === 'walk' || kind === 'trail') {
    return { id: kind, pose: chapelWalk(road, mode, elapsed, narrow, kind === 'walk', mode === 'full' ? 1 : u) };
  } else if (kind === 'offshore') {
    at = towards([267, 12.4, -312], [244, 35.4, -292], u);
    look = towards([238, 10.7, -278], [204, 27.8, -168], u);
    lens = 41 + 13 * narrow;
  } else if (kind === 'look-up') {
    // Return to the first sign at the height of a driver's eyes.
    at = [249 + 1.1 * u, 29.74, -28.61 - 3.2 * u + 4 * narrow];
    look = [255.4 + 1.4 * u, 32.88 + 1.97 * u, -42.4];
    lens = 44 + 26 * narrow;
  } else if (kind === 'sign') {
    at = on(distance(mix(1024, 1042, u)), mix(6.7, 4.1, u), -1.35);
    look = location(1084, [121.75, 33, -42.4]);
    lens = 41 + 20 * narrow;
  } else {
    const [, , eye, target, fov, finish, end] = shot;
    at = finish ? towards(eye, finish, u) : towards(eye, target, 0.056 * u);
    look = end ? towards(target, end, u) : target;
    lens = fov;
    // Keep both people in a conversation, even when the available
    // horizontal angle of view is less than half the vertical one.
    if (narrow) {
      const widen = { 82: 7, 146: 36, 163.25: 18, 354: 18, 442: 11, 584.1: 12, 594: 22, 597: 21, 606: 21, 641.3: 38, 645.2: 34, 712: 29, 722: 14, 726: 7, 836: 35 };
      if (shot[0] === 9) look = towards(look, [-40, 9, -132], narrow);
      lens += (widen[shot[0]] ?? 0) * narrow;
      if (shot[0] === 86) look = towards(look, [-21.715, 6.45, -110.08], narrow);
      if (shot[0] === 524) look = towards(look, [73.2, 23.7, 111.4], narrow);
      if (shot[0] === 545) lens += 8 * narrow;
      if (shot[0] === 549.45) lens += (18 + 20 * u) * narrow;
      if (shot[0] === 606) look = towards(look, diary([99.5, 30.98, 60.53]), narrow);
      if (shot[0] === 722) look = towards(look, [-30.4, 34.94, mix(-71.21, -71.84, u)], narrow);
      if (shot[0] === 814) lens += 10 * narrow;
      if (shot[0] === 817.5) {
        at = towards(at, towards([-73.6, 44.99, -50.93], [-74.14, 45.58, -51.46], u), narrow);
        lens += 31 * narrow;
      }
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
  // Meter the cabin for the pale sheet of paper under the desk lamp.
  const light = Array.isArray(kind) ? ({ 795: .66, 803.8: .95, 807.6: .66, 814: .38, 817.5: .24 })[shot[0]] : undefined;
  return { id, pose: { at, look, lens: clamp(lens + 16 * narrow, 21, 100), roll: 0, light } };
}
