// The film of the first flight: from the air over the bay into the snowy town, up its main street at night, and under the finish line into the
// northern lights. There the sun rises, and out of the morning sky the camera falls toward the car, passes low beside it and swings in behind it.
//
// The car stands on the other side of the island. So there is one cut, and nobody sees it: while nothing but the sky is in the picture, the camera
// goes on from above the start. The sky is the same there, and at this moment the morning is painted over the night.
//
// The light, the paint and the sound follow the film and not the car. What it shows has to be loaded early, see `tour` in stage.js. Afterward the
// town is a drawing again, until the car gets there.
import { makePilot } from './pilot.js';
import { TOWN } from './story.js';

export const TOUR = { x: TOWN.x, z: TOWN.z, reach: 20 };        // what stands up to so many meters from the middle of the town is in the picture
const LEAVES = 6;                                      // seconds: from then on the paint comes to the car
const SIGNS = { s: 330, reach: 30 };                   // the signs around this road meter can be read
const SUNSET = 262, NIGHT = 340, MORNING = 4;          // the road meters whose light it has
const QUICK = 12;                                      // times as fast as usual the light changes in the sky, while the camera sees nothing else
const DEGREE = Math.PI / 180;

/**
 * The keys of the film, see pilot.js. With each comes the light: s, a road meter, soon, the one whose shadows should be drawn meanwhile, and haste.
 * from: the view from the air. view: the one behind the car. wide: how much more an upright picture has to see from top to bottom.
 */
function keysOf({ from, road, car, view, wide }) {
  const above = (s, up) => { const { x, y, z } = road.at(s); return [x, y + up, z]; };
  const lens = degrees => 2 * Math.atan(Math.tan(degrees * DEGREE / 2) * wide) / DEGREE;
  // The end of the film goes around the car. turn: how far, in degrees. In an upright picture the car is seen a little from the side anyway
  const { at: [x, y, z] } = view, ground = road.at(MORNING).y, upright = wide > 1, turn = upright ? 42 : 62;
  const far = Math.hypot(car.x - x, car.z - z), high = y - ground, home = Math.atan2(car.x - x, z - car.z) / DEGREE;
  /** Where the camera sees the car in this direction, so far from it and so far above the road. */
  const around = (way, far, up) => [car.x - Math.sin(way * DEGREE) * far, ground + up, car.z + Math.cos(way * DEGREE) * far];
  const carAt = up => [car.x, ground + up, car.z];
  const sunset = { s: SUNSET, soon: NIGHT }, dusk = { s: NIGHT, soon: NIGHT }, night = { s: NIGHT, soon: MORNING }, morning = { s: MORNING, soon: MORNING };
  return [
    { ...from, v: 0, ...sunset },
    // down over the bay, while the paint runs over the town
    { at: [-82, 48, 106], look: [-27, 7, -4], lens: lens(33), v: 135, ...sunset },
    { at: [-59, 14.5, 50], look: [-27, 10, -12], lens: lens(42), v: 48, ...sunset },
    // over the river, the bridge and the lights of the market. It gets dark
    { at: [-47, 10.2, 31.5], look: [-26, 11.5, -14], lens: lens(48), v: 22, ...sunset },
    { at: [-38, 9.8, 22], look: [-24.8, 10, -6], lens: lens(54), v: 14, ...dusk },
    // around the corner and up the street, under the stars and toward the church
    { at: [-30.4, 9.1, 16.9], look: [-24, 8.4, 2], lens: lens(58), v: 11, ...night },
    { at: above(315, 4.3), look: above(327, 3.6), lens: lens(60), v: 9.5, ...night },
    { at: above(322, 3.4), look: above(335, 3.6), lens: lens(60), v: 11, ...night },
    { at: above(331, 3.3), look: above(343, 3.8), lens: lens(60), v: 14, ...night },
    // faster and faster under the finish line, and up into the northern lights
    { at: above(338.5, 3), look: above(349, 4.4), lens: lens(60), v: 17, ...night },
    { at: above(345.5, 3.2), way: [50, 9], lens: lens(56), v: 18, ...night },
    { at: [-13.2, 14.4, -18.8], way: [54, 25.5], lens: 42, v: 13, ...morning, haste: QUICK },
    // the cut, and out of the morning sky. The camera falls toward the car, passes low beside it and swings in behind it
    { at: [-8.4, 18.6, -21.6], then: around(home - turn * 1.12, 26, 22), way: [(56 + home - turn) / 2, 26], lens: 39, v: 11, dt: .95, ...morning, haste: QUICK },
    { at: around(home - turn, 16.5, 11.5), look: carAt(1.2), lens: upright ? 52 : 45, dt: 1, ...morning },
    { at: around(home - turn * .62, far * (upright ? 1 : .87), high * .88), look: carAt(1.4), lens: upright ? 68 : 47, dt: 1.35, ...morning },
  ];
}

/** The parts of the island, see there. Null if the stage has not loaded the places of the film first. */
export function makeFilm({ stage, look, road, car, chase, panels }) {
  const { tour, camera } = stage;
  if (!tour) return null;
  look.foresee?.([SUNSET, NIGHT]);
  panels.expect(road.at(SIGNS.s), SIGNS.reach);
  return {
    /** Can it begin? Everything in it has a shape at least. */
    get ready() { return tour.seen; },
    /** Resolves when everything in it has its paint too. */
    complete: new Promise(done => { const ask = () => { if (tour.painted) done(); }; stage.on('painted', ask); ask(); }),
    /** What the light has to know before the film begins, instead of a key. */
    before: { soon: SUNSET },
    /** The flight for chase.js. from: the view from the air. darken: see there. */
    flight(from, darken) {
      const { view } = chase, wide = camera.aspect < 1 ? (1.6 / camera.aspect) ** .42 : 1;
      return { ...makePilot(keysOf({ from, road, car, view, wide }), view), darken };
    },
    /** Is it still about the town after t seconds, so that the car does not need any paint yet? */
    inTown: t => t < LEAVES,
  };
}
