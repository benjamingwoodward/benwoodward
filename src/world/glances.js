// The places stand beside the road, and who only looks down the road misses them. So the view behind the car turns a little toward what there is to see: where a chapter
// has a glance (see ../data/chapters.ts), and before every ring that has none.
const EVERY = 4;                                       // meters between two cards
const TURNS = .55, MOST = 32, TOO_FAR = 130;           // before a ring the view turns this part of the angle to the place, and at most so many degrees. If the place lies farther to the side, or behind the car, it does not
const FROM = 14;                                       // meters before the ring where that angle is measured
const BOOM = 8.8, OVER = 3.6, DOWN = 8, LENS = 44;     // where the camera hangs behind the car, in meters, how many degrees it looks down, and its lens, see chase.js
const RAD = Math.PI / 180;

const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI, clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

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
  /** How many degrees to the left and higher than usual this point is, for the camera behind a car at s. */
  const toward = (s, [x, y, z]) => { const eye = road.at(s - BOOM), dx = eye.x - x, dz = eye.z - z; return { left: wrap(Math.atan2(dx, dz) - road.at(s).yaw) / RAD, high: Math.atan2(y - eye.y - OVER, Math.hypot(dx, dz)) / RAD + DOWN }; };
  for (let s = 0; s <= road.length; s += EVERY) {
    let turn = 0, tilt = 1, free = 1, lens = 0;
    for (const { from, to, at, much, lens: wants } of glances) {
      const n = Math.min(9, (to - from) / 2), part = smooth(from, from + n, s) * (1 - smooth(to - n, to, s));
      if (!part) continue;
      const { left, high } = toward(s, at);
      turn += left * much * part; tilt += clamp(high * much, -3, 10) * part; free *= 1 - part;
      if (wants) lens += (wants - LENS) * part;
    }
    for (const { s: ring, view } of alone) {
      const part = smooth(ring - 40, ring - 12, s) * (1 - smooth(ring + 2, ring + 22, s)) * free;
      if (!part) continue;
      const { left } = toward(ring - FROM, view.look);
      if (Math.abs(left) < TOO_FAR) turn += clamp(left * TURNS, -MOST, MOST) * part;
    }
    cards.push({ s, turn, tilt, back: 1, up: .2, lens, tall: 0, far: 0 });
  }
  return cards;
}

/** The card for the road meter s, between two of the list. Fills and returns `out`. */
export function cardAt(s, list, out) {
  const next = list.findIndex(card => card.s > s), b = list.at(next), a = next > 0 ? list[next - 1] : b;
  const u = a === b ? 0 : (s - a.s) / (b.s - a.s), t = u * u * (3 - 2 * u);
  for (const k of ['turn', 'tilt', 'back', 'up', 'lens', 'tall', 'far']) out[k] = a[k] * (1 - t) + b[k] * t;
  return out;
}
