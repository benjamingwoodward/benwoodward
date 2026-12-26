// The first flight: from the air down to the sea, past the towers of Shanghai, over the beach of Florida and through a street in London, along the road that the car will take
// in a moment, and home to the driveway. There the camera goes low around the two cars and swings in behind the one that drives.
//
// All of it lies in the light of the first chapter, because the car stands at the beginning of the same chapter. What it shows has to be loaded early, see `tour` in stage.js.
import { makePilot } from './pilot.js';

const REACH = 66;                                      // meters around the middle of the six cities: what stands there is in the picture
const SEAWARD = [-140, 21, -126], RIVER = [-108, 13, -125.6];                 // where the camera comes in from the water, and where it passes the towers of Shanghai
const HOMEWARD = 62;                                   // the road meter from which it follows the road up to the house
const DEGREE = Math.PI / 180;

/** What has to be there for the flight. The first chapter, see ../data/chapters.ts, looks at the middle of its cities. */
export const tourOf = ({ view: { look: [x, , z] } }) => ({ x, z, reach: REACH });

/** The keys of the flight, see pilot.js. from: the view from the air. car: as it stands in the driveway. wide: how much more an upright picture has to see from top to bottom. */
function keysOf({ from, road, car, wide }) {
  const above = (s, up) => { const { x, y, z } = road.at(s); return [x, y + up, z]; }, sin = Math.sin(car.yaw), cos = Math.cos(car.yaw), beside = wide > 1 ? 1.24 : 1;
  /** A point beside the parked car: so many meters ahead of it, to its right and above the ground. */
  const by = (ahead, right, up) => [car.x - sin * ahead + cos * right, car.y + up, car.z - cos * ahead - sin * right];
  const lens = degrees => 2 * Math.atan(Math.tan(degrees * DEGREE / 2) * wide) / DEGREE;
  return [
    { ...from, v: 0, dt: 2.2 },
    // down to the river, with the towers on the left
    { at: SEAWARD, look: [-90, 13, -124], lens: lens(48), dt: 1.4 },
    { at: RIVER, look: [-62, 9, -132], lens: lens(54), dt: 1.5 },
    // back along the road, over the beach and between the houses of London, to where it begins
    { at: above(HOMEWARD, 8.2), look: above(6, 3), lens: lens(50), dt: 1.3 },
    // around the two cars
    { at: by(20, 6, 3.4), look: by(0, 0, 1), lens: lens(46), dt: 1.4 },
    { at: by(6, 8.5 * beside, 1.5), look: by(0, 1.4, .9), lens: lens(42), dt: .8 },
    { at: by(-3.5, 8.2 * beside, 1.6), look: by(0, .8, 1), lens: lens(44), dt: .9 },
  ];
}

/** The parts of the island, see there. Null if the stage has not loaded the first chapter first. */
export function makeFilm({ stage, road, car, chase }) {
  const { tour, camera } = stage;
  if (!tour) return null;
  return {
    /** Can it begin? Everything in it has a shape at least. */
    get ready() { return tour.seen; },
    /** Resolves when everything in it has its paint too. */
    complete: new Promise(done => { const ask = () => { if (tour.painted) done(); }; stage.on('painted', ask); ask(); }),
    /** The flight for chase.js. from: the view from the air. */
    flight: from => makePilot(keysOf({ from, road, car, wide: camera.aspect < 1 ? (1.6 / camera.aspect) ** .42 : 1 }), chase.view),
  };
}
