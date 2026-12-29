import { distance, location } from './route.js';
// The first flight, one day long: it comes down over the sea to the first cities at dawn, runs beside somebody who counts laps while the sun rises, meets a boy in a yellow raincoat who
// has found a puddle in the morning, races through New York at noon and down a street in Texas at sunset, follows the river into a snowy town under the northern lights, and is back at
// dawn on the road to the driveway. There it goes low around the two cars and swings in behind the one that drives.
//
// Between two scenes a broad brush paints the next picture over the last one, see the wipe in look/finish.js, on the beat of the music. Behind that brush everything may change at once:
// the light, the paint on the island and the place. So the scenes do not need each other. Whatever has not been loaded yet when its turn comes is left out, and the first and the last ones
// only show the cities around the car, which have to be there anyway.
import { makePilot } from './pilot.js';

const DEGREE = Math.PI / 180;
const BEAT = .75;                                      // seconds, see song.js. A scene ends on the beat that is closest to its end
const RAISES = 17, STEEPEST = 66;                      // degrees that it looks up in an upright picture, and never higher than this
const LEAD = .5;                                       // seconds of its way that lie before the first picture of a scene, and at least as many after the last one, so that it neither starts nor stops

/** The packs that each scene needs, in the order in which they load, see `tour` in stage.js. What stands around the car comes first. */
const HOME = ['ch_harbor', 'ch_shanghai', 'ch_vancouver', 'ch_london'], AROUND_HOME = [-119.75, -248, 74];
export const TOUR = [HOME, ['ch_mountains'], ['ch_newyork', 'ch_crossroads'], ['ch_desert'], ['ch_snowtown', 'ch_arctic', 'spans']];

/**
 * The scenes. s: the road meter whose light they have. paints: the circle that has its paint, [x, z, radius]. plays: the moment of a ring that is shown, from which of its seconds on and how fast.
 * looks: the point around which the place is awake, see guest in places/index.js. lasts: seconds. keys: see pilot.js. The first and the last key are only there for the speed.
 */
function scenesOf({ road, car, nodes, wide }) {
  const lens = degrees => 2 * Math.atan(Math.tan(degrees * DEGREE / 2) * wide) / DEGREE;
  /** An upright picture shows more above and below. So there the camera looks up a little, and what is new in it is sky instead of road. */
  const lift = RAISES * (wide - 1) * DEGREE, raised = ({ at, look }) => {
    const [x, y, z] = look.map((v, i) => v - at[i]), flat = Math.hypot(x, z), far = Math.hypot(flat, y), up = Math.max(Math.atan2(y, flat), Math.min(Math.atan2(y, flat) + lift, STEEPEST * DEGREE));
    return [at[0] + x / flat * Math.cos(up) * far, at[1] + Math.sin(up) * far, at[2] + z / flat * Math.cos(up) * far];
  };
  /** A point above the road: at meter s, so many meters above it and to its right. */
  const on = (s, up, side = 0) => { const { x, y, z } = road.at(distance(s), side); return [x, y + up, z]; };
  const sin = Math.sin(car.yaw), cos = Math.cos(car.yaw), beside = wide > 1 ? 1.24 : 1;
  /** A point beside the parked car: so many meters ahead of it, to its right and above the ground. */
  const by = (ahead, right, up) => [car.x - sin * ahead + cos * right, car.y + up, car.z - cos * ahead - sin * right];
  const scenes = [
    {
      id: 'dawn', needs: HOME, s: 30, paints: [-74, -126, 62], lasts: 4.5,
      keys: from => [
        { ...from, v: 0, dt: 2.3 },
        // down to the river, with the towers of Shanghai on the left, and in under the lanterns
        { at: [-141, 17, -124], look: [-92, 10, -123], lens: lens(48), dt: 1.0 },
        { at: [-109, 8.5, -124], look: [-66, 8, -128], lens: lens(54), dt: 1.2 },
        { at: on(74, 6.4), look: on(52, 6.2), lens: lens(54), dt: 1 },
        { at: on(56, 7), look: on(34, 6), lens: lens(52) },
      ],
    },
    {
      id: 'sunrise', needs: ['ch_mountains'], s: 590, paints: [66, 14, 62], lasts: 2.25, plays: { id: 'mountains', time: 1.6, pace: .16, s: 571 }, looks: [66, 16],
      /** Beside the runner, on the outside of the track, with the sun behind them. The camera slowly lets them go. */
      pose(t) {
        const { runs } = nodes('ch_mountains'), { elements: m } = runs.matrixWorld, at = r => [m[0] * r + m[12], m[13], m[2] * r + m[14]], turn = (.34 - .2 * t) , c = Math.cos(turn), q = Math.sin(turn);
        const [x, y, z] = at(10.4), far = 15.6 + .5 * t, ax = m[0] * c - m[2] * q, az = m[0] * q + m[2] * c, k = Math.hypot(ax, az);
        const eye = [m[12] + ax / k * far, y + 1.5 + .55 * t, m[14] + az / k * far];
        return { at: eye, look: raised({ at: eye, look: [x, y + 2.1 + .12 * t, z] }), lens: lens(46), roll: 0 };
      },
    },
    {
      id: 'puddle', needs: HOME, s: 165, paints: AROUND_HOME, lasts: 2.25,
      // a boy in a yellow raincoat has found the only puddle on the island
      keys: () => [
        { at: [-55.5, 5.0, -132.4], look: [-50.7, 5.75, -136.1], lens: lens(43), dt: 1.6 },
        { at: [-54.8, 5.1, -132.9], look: [-50.5, 5.8, -136.2], lens: lens(41), dt: 1.6 },
        { at: [-54.1, 5.25, -133.3], look: [-50.2, 5.9, -136.2], lens: lens(40) },
      ],
    },
    {
      id: 'noon', needs: ['ch_newyork', 'ch_crossroads'], s: 750, paints: [-56, 96, 66], lasts: 3.75, plays: { id: 'crossroads', time: 3, s: 718 }, looks: [-55, 95],
      // from above the crossing down between the Exchange and the bull, close over the street, and up along the towers
      keys: () => [
        { at: [4, 42, 82], look: [-50, 26, 97], lens: lens(48), dt: .7 },
        { at: [-13, 34.5, 87.4], look: [-54, 26, 98], lens: lens(50), dt: .75 },
        { at: [-31, 25, 94.4], look: [-60, 25.6, 100], lens: lens(54), dt: .8 },
        { at: [-45, 22.5, 97.6], look: [-68, 26.5, 102.4], lens: lens(58), dt: .9 },
        { at: [-57, 23.4, 101], look: [-74, 35, 98.4], lens: lens(60), dt: .8 },
        { at: [-65, 26, 102], look: [-75.4, 45, 95], lens: lens(62), dt: .8 },
        { at: [-70, 31, 102], look: [-78, 58, 92], lens: lens(62) },
      ],
    },
    {
      id: 'sunset', needs: ['ch_desert'], s: 876, paints: [14, 110, 118], lasts: 2.25, plays: { id: 'desert', time: 4.4, s: 872 }, looks: [58, 118],
      // down the street, while one phone after the other rings
      keys: () => [
        { at: on(910, 10), look: on(872, 2.6), lens: lens(46), dt: .7 },
        { at: on(893, 5.2, .6), look: on(860, 2.8), lens: lens(49), dt: .8 },
        { at: on(875, 2.3, -.4), look: on(842, 3.6), lens: lens(53), dt: .9 },
        { at: on(859, 2.5, -.4), look: on(822, 6.4), lens: lens(51), dt: .8 },
        // the towers of the plan lie in the last sun at the end of the street
        { at: on(846, 4.4), look: on(818, 12), lens: lens(44) },
      ],
    },
    {
      id: 'night', needs: ['ch_snowtown', 'ch_arctic', 'spans'], s: 440, paints: [14, 14, 68], lasts: 4.5, plays: { id: 'arctic', time: 7, s: 440 }, looks: [10, 25],
      // over the edge down to the river, under the bridge, along the boats, and up to the northern lights
      keys: () => [
        { at: [6, 21, 74], look: [10, 4, 34], lens: lens(50), dt: .8 },
        { at: [8, 9, 57], look: [10.5, 2.6, 26], lens: lens(52), dt: .9 },
        { at: [10, 1.9, 39], look: [11, 2.8, 8], lens: lens(56), dt: .8 },
        { at: [10.4, 1.8, 22], look: [13, 5, -8], lens: lens(56), dt: 1 },
        { at: [6, 7, 12], look: [22, 11, -12], lens: lens(56), dt: 1.3 },
        { at: [0, 13, 9], look: [22, 22, -14], lens: lens(58), dt: 1.1 },
        { at: [-4, 17, 9], look: [20, 32, -14], lens: lens(58) },
      ],
    },
    {
      id: 'home', needs: HOME, s: null, paints: AROUND_HOME, looks: null, plays: null,
      // along the road that the car will take in a moment
      keys: () => [
        { at: on(60, 5.2, -.4), look: on(36, 4), lens: lens(50), dt: .7 },
        { at: on(44, 3.6, -.3), look: on(22, 3.2), lens: lens(52), dt: .9 },
        { at: on(26, 3.2, .4), look: on(6, 2.2), lens: lens(50), dt: .9 },
        // around the two cars
        { at: by(12, 6.4, 2.0), look: by(0, 0, 1), lens: lens(44), dt: 1.1 },
        { at: by(3.5, 8.6 * beside, 1.4), look: by(0, 1.2, .9), lens: lens(42), dt: .9 },
        { at: by(-4.5, 7.8 * beside, 1.7), look: by(0, .7, 1), lens: lens(44), dt: .9 },
      ],
    },
  ];
  for (const scene of scenes) {
    const local = scene.id === 'puddle' ? 0 : scene.s ?? 0;
    const moved = ([x, z, ...tail]) => {
      const [a, , b] = location(local, [x, 0, z]);
      return [a, b, ...tail];
    };
    if (scene.paints !== AROUND_HOME) scene.paints = moved(scene.paints);
    if (scene.looks) scene.looks = moved(scene.looks);
    if (scene.s !== null) scene.s = distance(scene.s);
    if (scene.plays) scene.plays.s = distance(scene.plays.s);
    if (['dawn', 'puddle', 'noon'].includes(scene.id)) {
      const { keys } = scene;
      scene.keys = from => keys(from).map((key, i) =>
        scene.id === 'dawn' && (i === 0 || i >= 3) ? key :
          { ...key, at: location(local, key.at), look: location(local, key.look) });
    }
  }
  if (lift) for (const one of scenes) if (one.keys) { const { keys } = one; one.keys = from => keys(from).map(key => (key.v === 0 ? key : { ...key, look: raised(key) })); }
  return scenes;
}

/**
 * The parts of the island, see there. Null if the stage has not loaded the film first.
 * change(scene, first, home): the island gets the light, the paint and the moment of this scene. first: no brush hides that, so it has to come softly. Null: the film is over. home: in its last scene.
 */
export function makeFilm({ stage, road, car, chase, change }) {
  const { tour, camera } = stage;
  if (!tour) return null;
  let scene = null;                                    // what is in the picture right now
  const nodes = name => stage.places.find(place => place.name === name).nodes, ready = ({ needs }) => tour.painted(needs);

  function flight(from, beat) {
    const all = scenesOf({ road, car, nodes, wide: camera.aspect < 1 ? (1.6 / camera.aspect) ** .42 : 1 }), end = all.length - 1;
    let n = -1, last = 0, local = 0, before = null, shot = null;
    /** What the camera sees in a scene, second by second. Only the last one ends in the driving view, and only the first one begins at rest. */
    function shotOf({ keys, pose, lasts }, k) {
      if (!keys) return { lasts, pose };
      const list = keys(from), pilot = k === end ? makePilot(list, chase.view) : makePilot(list.slice(0, -1), list.at(-1)), late = k ? LEAD : 0;
      return { lasts: lasts ?? pilot.seconds - late, pose: (t, view) => pilot.pose(t + late, k === end ? view : list.at(-1)) };
    }
    const lengths = all.map((one, k) => shotOf(one, k).lasts);
    const start = k => { n = k; local = 0; scene = all[k]; shot = shotOf(scene, k); change(scene, !k); };
    /** Has a beat just gone by? Without music there is none to wait for. */
    const struck = () => { const wait = beat(), was = before; before = wait; return wait === null || was !== null && wait > was; };
    return {
      get seconds() { return last - local + lengths.reduce((sum, seconds, k) => sum + (k === Math.max(n, 0) || k > n && (k === end || ready(all[k])) ? seconds : 0), 0); },
      pose(t, view) {
        if (n < 0) start(0);
        local += t - last; last = t;
        const now = struck(), early = before === null ? 0 : BEAT / 2;
        if (n < end && (now && local >= shot.lasts - early || local >= shot.lasts + early)) start(all.findIndex((one, k) => k > n && (k === end || ready(one))));
        return { ...shot.pose(local, view), key: scene, scene: n };
      },
    };
  }

  return {
    /** Can it begin? Everything in the first scene has a shape at least. */
    get ready() { return tour.seen(HOME); },
    /** Resolves when everything in it has its paint too. */
    complete: new Promise(done => { const ask = () => { if (tour.painted(HOME)) done(); }; stage.on('painted', ask); ask(); }),
    /** What is in the picture right now, or null. */
    get scene() { return scene; },
    /** The flight for chase.js. from: the view from the air. beat(): seconds until the next beat of the music, or null. */
    flight: (from, beat = () => null) => flight(from, beat),
    /** The camera is behind the car, or on another way there. The island is again as the car finds it. */
    end() { if (!scene) return; const home = scene.id === 'home'; scene = null; change(null, false, home); },
    last: { paints: AROUND_HOME },
  };
}
