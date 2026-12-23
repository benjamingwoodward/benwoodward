// The views a photographer would choose along the road. The camera goes from one to the next while you drive, see chase.js.
//
//   s         meters along the road
//   turn      how many degrees the view turns to the left, toward the middle of the island. To the right if negative
//   tilt      how many degrees it looks higher: towers need sky
//   back, up  how many meters the camera hangs farther behind the car and higher
//   lens      how many degrees more it sees. Less if negative: then far things come closer
//   tall      how many degrees more it turns in an upright picture, as on a phone, which sees less to the sides
//   far       how many meters farther behind it hangs there. Only where a wide picture would cut something that an upright one shows whole
export const POSTCARDS = [
  { s: 6, turn: 14, tilt: 1, back: 1, up: -.2, lens: 2, tall: 21 },
  { s: 30, turn: 28, tilt: 1, back: 2, up: .2, lens: -2, tall: 12 },
  { s: 43, turn: 38, tilt: 1, back: 2, up: .4, lens: 0, tall: 12 },
  { s: 60, turn: 34, tilt: 1, back: 2, up: .3, lens: -1, tall: 8 },
  { s: 74, turn: 36, tilt: 2, back: 2, up: .4, lens: 2, tall: 8 },
  { s: 84, turn: 46, tilt: 2, back: .5, up: .3, lens: 3, tall: 1, far: 1.5 },
  { s: 104, turn: 30, tilt: 2, back: 2, up: .3, lens: -1, tall: 8 },
  { s: 118, turn: 44, tilt: 3, back: 3, up: .4, lens: 2, tall: 12 },
  { s: 146, turn: 28, tilt: 3, back: 2, up: .2, lens: 2, tall: 8 },
  { s: 162, turn: 42, tilt: 4, back: 2.5, up: .2, lens: 4, tall: 6 },
  { s: 200, turn: 42, tilt: 6, back: 3, up: 0, lens: 8, tall: 0 },
  { s: 212, turn: 30, tilt: 3, back: 2, up: .4, lens: 5, tall: 0 },
  { s: 232, turn: 34, tilt: 0, back: 2, up: 1.2, lens: 4, tall: 0 },
  { s: 250, turn: 42, tilt: 0, back: 4, up: 2, lens: 7, tall: 0 },
  { s: 262, turn: 60, tilt: 0, back: 4, up: 2, lens: 7, tall: 0 },
  { s: 275, turn: 35, tilt: 0, back: 2, up: 1.2, lens: 4, tall: 0 },
  { s: 292, turn: 26, tilt: 2, back: 2, up: .6, lens: 2, tall: 0 },
  { s: 306, turn: 20, tilt: 5, back: 1, up: -1.2, lens: 6, tall: 0 },
  { s: 318, turn: 17, tilt: 5, back: .5, up: -1.3, lens: 3, tall: 0 },
  { s: 324, turn: 16, tilt: 2, back: 1, up: -1, lens: -6, tall: 0 },
  { s: 338, turn: 18, tilt: 3, back: 0, up: -.8, lens: 2, tall: 0 },
  { s: 346, turn: 20, tilt: 3, back: .5, up: .2, lens: 3, tall: 0 },
  { s: 354, turn: -6, tilt: 0, back: 1, up: .4, lens: 2, tall: 0 },
  { s: 366, turn: 22, tilt: 1, back: 2, up: .5, lens: -6, tall: 0 },
  { s: 385, turn: -14, tilt: 1, back: 2, up: .8, lens: -1, tall: 0 },
  { s: 400, turn: 10, tilt: 2, back: 2, up: .6, lens: 0, tall: 0 },
  { s: 407, turn: 22, tilt: 2, back: 2, up: .6, lens: 1, tall: 0 },
  { s: 425, turn: 10, tilt: 2, back: 3, up: 1.6, lens: 4, tall: 0 },
  { s: 442, turn: 14, tilt: 3, back: 3, up: 2.4, lens: 7, tall: 0 },
  { s: 451, turn: -26, tilt: 5, back: 4.5, up: 3, lens: 11, tall: 8 },
];

/** The postcard for the road meter s, between two of the list. Fills and returns `out`. */
export function postcardAt(s, list, out) {
  const next = list.findIndex(card => card.s > s), b = list.at(next), a = next > 0 ? list[next - 1] : b;
  const u = a === b ? 0 : (s - a.s) / (b.s - a.s), t = u * u * (3 - 2 * u);
  for (const k of ['turn', 'tilt', 'back', 'up', 'lens', 'tall', 'far']) out[k] = (a[k] ?? 0) * (1 - t) + (b[k] ?? 0) * t;
  return out;
}
