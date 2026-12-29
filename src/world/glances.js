// The places stand beside the road, and who only looks down the road misses them. So the view behind the car turns a little toward what there is to see: where a chapter
// has a glance (see ../data/chapters.ts), and before every ring that has none.
const EVERY = 4;                                       // meters between two cards
const TURNS = .55, MOST = 32, TOO_FAR = 130;           // before a ring the view turns this part of the angle to the place, and at most so many degrees. If the place lies farther to the side, or behind the car, it does not
const FROM = 14;                                       // meters before the ring where that angle is measured
const BOOM = 8.8, OVER = 3.6, DOWN = 8, LENS = 44;     // where the camera hangs behind the car, in meters, how many degrees it looks down, and its lens, see chase.js
const RAD = Math.PI / 180;

const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI, clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Road metre, offset and angle of each workbench. Both the model
// and its close-ups use the same local frame.
export const benches = { arm: [588, -6.65, -.596], plane: [671, -6.4, -.582], exchange: [2482, -7.84, -.653] };
// The power station stands on its own quay below the workshop road.
export const reactor = { s: 699, side: -34, yaw: -.1, deck: 4.2 };
export const switchboard = { s: 2631.85, setback: 1.508 };
export const shelter = [2725, -5.921, 1.293 - Math.PI / 2];
export const shelterPad = { width: 5.573, depth: 2.687 };

// On the stretches between the old towns the exhibits stand at measured
// offsets from the new road. These marks also block the film's closer views.
export const stops = {
  car: [373, -5.6, 1.1],
  arm: [benches.arm[0], -5.5, 1.35],
  plane: [benches.plane[0], -6.2, 1.25],
  parcel: [872, -6, 1.25],
  triathlon: [1669, -5.8, 1.58],
  pureflow: [1881.54, 6.94, 1.7],
  porch: [2071, -5.7, 1.3],
  valum: [benches.exchange[0], -5.7, 2.32],
  returns: [2906.1, 6.95, 2.16],
  merchant: [3218, -3.8, 1.73],
  storefront: [3354, -5, 2.86],
  checkout: [3400, -5.7, 1.35],
};

// Smaller views on the approach to the old towns. Give the shop windows
// a little room in the frame before the road bends away again.
const windows = [
  [1829, -6.5, 2.3], [1861, 7.8, 4.5],
  [2269, -6.4, 2.4], [2306, 6.4, 2.5],
  [2354, -5.7, 3.4], [2395, 6.8, 3.4],
  [2778, 9, 5.8], [3778.4, 4.63, 1.4],
];

/**
 * A list of cards for chase.js, one for every few meters of the road:
 *   s, turn     meters along the road, and how many degrees the view turns to the left there. To the right if negative
 *   tilt        how many degrees it looks higher: towers need sky
 *   back, up    how many meters the camera hangs farther behind the car and higher
 *   lens        how many degrees more it sees. Less if negative: then far things come closer
 *   tall, far   how many degrees more it turns in an upright picture, as on a phone, and how many meters farther behind it hangs there
 */
export function glancesAlong(road, chapters) {
  const cards = [], glances = chapters.flatMap(({ glances = [] }) => glances), alone = chapters.filter(({ s }) => !glances.some(({ from, to }) => from < s && to > s - 30));
  if (road.length >= 3900) {
    const { x, z } = road.at(reactor.s, reactor.side);
    glances.push({ from: 678, to: 709, at: [x, reactor.deck + 12, z], much: .38, lens: 54, frame: true });
  }
  if (road.length >= 3900) for (const [s, side, h] of [...Object.values(stops), ...windows]) {
    const { x, y, z } = road.at(s, side);
    glances.push({ from: s - 24, to: s + 10, at: [x, y + h, z], much: .7, lens: 53, frame: true });
  }
  /** How many degrees to the left and higher than usual this point is, for the camera behind a car at s. */
  const toward = (s, [x, y, z]) => { const eye = road.at(s - BOOM), dx = eye.x - x, dz = eye.z - z; return { left: wrap(Math.atan2(dx, dz) - road.at(s).yaw) / RAD, high: Math.atan2(y - eye.y - OVER, Math.hypot(dx, dz)) / RAD + DOWN }; };
  for (let s = 0; s <= road.length; s += EVERY) {
    let turn = 0, tilt = 1, free = 1, lens = 0, attention = 0, subject = null;
    for (const { from, to, at, much, lens: wants, frame } of glances) {
      const n = Math.min(9, (to - from) / 2), part = smooth(from, from + n, s) * (1 - smooth(to - n, to, s));
      if (!part) continue;
      const { left, high } = toward(s, at);
      turn += clamp(left, -90, 90) * much * part; tilt += clamp(high * much, -3, 10) * part; free *= 1 - part;
      if (frame && attention < part) { attention = part; subject = at; }
      if (wants) lens += (wants - LENS) * part;
    }
    for (const { s: ring, view } of alone) {
      const part = smooth(ring - 40, ring - 12, s) * (1 - smooth(ring + 2, ring + 22, s)) * free;
      if (!part) continue;
      const { left } = toward(ring - FROM, view.look);
      if (Math.abs(left) < TOO_FAR) turn += clamp(left * TURNS, -MOST, MOST) * part;
    }
    // Pass under both strings of lanterns. Stay close through the turn
    // so the long harbour arrows slide past the edge of the frame.
    const harbour = smooth(52, 74, s) * smooth(113, 101, s);
    const ridge = smooth(93, 109, s) * smooth(130, 116, s);
    // Rise just above the bluff to see the boat below the power lines.
    // The view comes back down as the car crosses the first arch.
    const coast = smooth(2924, 2946, s) * smooth(2982, 2960, s);
    cards.push({ s, turn, tilt, back: 1 - 2.35 * harbour + 1.5 * attention + 2.7 * ridge + 1.5 * coast, up: .2 - .65 * harbour + .7 * attention + 5.15 * coast,
      lens: Math.min(lens, 14) + 11 * harbour, tall: 0, far: 3 * attention, attention, subject });
  }
  return cards;
}

/** The card for the road meter s, between two of the list. Fills and returns `out`. */
export function cardAt(s, list, out) {
  const next = list.findIndex(card => card.s > s), b = list.at(next), a = next > 0 ? list[next - 1] : b;
  const u = a === b ? 0 : (s - a.s) / (b.s - a.s), t = u * u * (3 - 2 * u);
  for (const k of ['turn', 'tilt', 'back', 'up', 'lens', 'tall', 'far', 'attention']) out[k] = a[k] * (1 - t) + b[k] * t;
  out.subject = a.subject ?? b.subject;
  return out;
}
