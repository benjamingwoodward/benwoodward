// The places off the road call. Nobody is told that there is anything to find: a bell far out over the water, a chair that goes over the wheels of a mast, canvas in the wind. Whoever wonders what that was
// looks to where it came from, sees something that moves or is lit, and at the edge of the road a trail begins. What one sees of a call is in the module of its place, what one hears is here.
import { distance } from './route.js';
import { findOf } from '../data/finds.ts';
import { smooth } from './places/motion.js';

const EAR = 13;                                        // meters: a call is heard from the right direction, but never from farther away than this, or nobody would hear it over the motor
const SLOW = 1;                                        // m/s: who stands looks at something else already
/**
 * On the road between two meters, the second of them where one turns off: a sound, how high and how loud it is, and the seconds from one to the next. times: not more often than this in one visit.
 * Never more than two at once, and none while the story itself has something to say. The workshop's welder is in places/workshop.js, because there the light and the sound are one thing.
 */
const CALLS = [
  { id: 'maproom', from: 44, to: 81, name: 'ding', pitch: .5, volume: .9, every: [5, 7.5] },              // the bell of a buoy, where the pier ends
  { id: 'chapel', from: 338, to: 369, name: 'bell', pitch: .84, volume: .9, every: [6, 6], times: 2 },
  { id: 'skilift', from: 512, to: 547, name: 'clack', pitch: .72, volume: .7, every: [3.2, 4.4] },        // a chair goes over the wheels of a mast
  { id: 'expedition', from: 526, to: 558, name: 'cloth', pitch: .8, volume: 1, every: [4.5, 7.5] },
  { id: 'notebook', from: 676, to: 712, name: 'pages', pitch: 1.05, volume: .8, every: [3.4, 6] },
  { id: 'warehouse', from: 862, to: 900, name: 'sheet', pitch: .9, volume: .8, every: [3.8, 7] },
];

/** finds: see finds.js. play: see sound.js. */
export function makeCalls({ car, finds, play }) {
  const calls = CALLS.map(call => { const [x, y, z] = findOf(call.id).at; return { ...call, from: distance(call.from), to: distance(call.to), x, y: y + 1.5, z, wait: 1, rung: 0 }; }), point = { x: 0, y: 0, z: 0 };
  return {
    /** Call once per frame. at: where the car is on the road, { s, on }. */
    update(dt, at) {
      if (!at.on || Math.abs(car.speed) < SLOW) return;
      for (const call of calls) {
        const { id, from, to, x, y, z, every, times = Infinity } = call;
        if (at.s < from || at.s > to || finds.open(id) || call.rung >= times || (call.wait -= dt) > 0) continue;
        call.wait = every[0] + (every[1] - every[0]) * Math.random();
        call.rung++;
        const dx = x - car.x, dy = y - car.y, dz = z - car.z, far = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, EAR / far), much = finds.calls(id);
        point.x = car.x + dx * k; point.y = car.y + dy * k; point.z = car.z + dz * k;
        play(call.name, { at: point, pitch: call.pitch, volume: call.volume * much * (.45 + .55 * smooth(from, from + (to - from) * .7, at.s)) });
      }
    },
  };
}
