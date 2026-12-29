// The six cities of the first chapter, see art/chapters/cities. What moves in them is in the models themselves, see ../acts.js. Here is what else they do: a child takes a picture of
// itself in every city when the car comes by, things that move are heard, and each city answers the horn in its own way.
//
// The models mark the points: flash1 to flash6 (the cameras), answer1 to answer6 (what answers the horn), bell, launch, boat, steam1, sky1 to sky3 (fireworks).
import { makeChild } from './splash.js';

const NEAR = 9.5, FAR = 24;                            // meters between the car and a camera: now it takes its picture, and so far away the car has to be until it takes the next one
const HEARS = 34;                                      // meters to what answers the horn
const QUIET = 2.6;                                     // seconds until the same thing answers again
const LIGHT = ['#fffdf4', '#fff1cc', '#ffe3a0'], FIRE = { 1: ['#ff5a4e', '#ffcf7a', '#fff0d0'], 2: ['#ffd070', '#fff6dc', '#ff9a4c'], 3: ['#7cc8ff', '#fff3d6', '#ff86a6'] };
const CLIMBS = [[2.3, 0], [3.1, 5], [4.1, 16.5], [5.3, 40]];                                   // seconds and meters: how high the rocket is, see the keys of fla_rocket. It leaves smoke behind until then
const RINGS = 'harbor';                                // the chapter whose ring wakes the cities up

const towns = new WeakMap();                           // what answers in all packs of cities on one island. They share its car
const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** What each city does when it hears the horn, or when a finger touches it. at: its point. */
const ANSWERS = {
  1: ({ play, later }, at) => { play('omnibus', { at }); later(1.1, () => play('phone', { at })); },                                           // the red bus, and the telephone box next to it
  2: ({ play, look, launch }, at) => {                                                        // the flamingo, and the rocket coughs
    play('splash', { at, volume: .6 });
    look.burst?.('water', 26, at, { wide: .9, out: 1.4, up: 2.6 });
    play('fump', { at: launch, pitch: .55 });
    look.burst?.('billow', 30, launch, { wide: 1.4, out: 5, up: 1.4 });
  },
  3: ({ play, look, later }, at) => {                                                         // firecrackers at the gate
    play('crackers', { at });
    for (let i = 0; i < 9; i++) later(1.45 * (i / 8) ** .8, () => look.burst?.('spark', i < 8 ? 9 : 26, { x: at.x, y: at.y + i * .28, z: at.z }, { wide: .15, out: 1.8, up: 1.2, colors: FIRE[1] }));
  },
  4: ({ play, look }, at) => { play('steamclock', { at }); look.burst?.('breath', 30, at, { wide: .3, out: .5, up: 1.6 }); },
  5: ({ play }, at) => play('cablecar', { at }),
  6: ({ play }, at) => play('trampoline', { at }),
};

/** For every pack of cities the same: it finds by itself which points its model has. */
export function create(context) {
  const { car, play, look, calm, cue, spot } = context, child = makeChild(context);
  const cameras = [], answers = [], soon = [], all = towns.get(car) ?? towns.set(car, []).get(car);
  const world = { play, look: calm ? {} : look, launch: spot('launch'), later: (seconds, run) => soon.push({ seconds, run }) };
  for (let n = 1; n <= 6; n++) {
    const camera = spot(`flash${n}`), answer = spot(`answer${n}`);
    if (camera) cameras.push({ at: camera, ready: true });
    if (answer) answers.push({ n, at: answer, rest: 0 });
  }
  all.push(...answers);
  const reply = one => { if (one.rest > 0) return; one.rest = QUIET; ANSWERS[one.n](world, one.at); };
  const snap = ({ at }) => { play('shutter', { at }); if (!calm) look.burst?.('spark', 7, at, { wide: .05, out: .9, up: .7, colors: LIGHT }); };

  const bell = spot('bell'), { launch } = world, clock = spot('answer4'), rope = spot('answer5'), boat = spot('boat');
  if (bell) cue(RINGS, .5, () => play('bigben', { at: bell }));
  if (launch && !calm) {
    cue(RINGS, .8, () => play('rocket', { at: launch }));
    for (const [late, much] of [[.85, 14], [1.1, 22], [1.4, 24], [1.8, 22], [2.2, 14]]) cue(RINGS, late, () => look.burst?.('billow', much, launch, { wide: 1.6, out: 7, up: .8 }));
    for (let late = CLIMBS[0][0], k = 0; late < CLIMBS.at(-1)[0]; late += .13) {
      if (late > CLIMBS[k + 1][0]) k++;
      const [[from, low], [to, high]] = [CLIMBS[k], CLIMBS[k + 1]], y = launch.y + low + (high - low) * (late - from) / (to - from);
      cue(RINGS, late, () => look.burst?.('billow', 4, { ...launch, y }, { wide: .5, out: .8, up: -1.2 }));
    }
  }
  for (const [i, late] of [[1, 2.1], [2, 2.7], [3, 3.5], [1, 5.6], [2, 6.4]]) {
    const at = spot(`sky${i}`);
    if (at && !calm) cue(RINGS, late, () => { play('fump', { at, volume: .5, pitch: 1.2 }); look.burst?.('firework', 64, at, { round: true, out: 17, up: 2, colors: FIRE[i] }); });
  }
  if (boat) cue(RINGS, 2.4, () => play('riverboat', { at: boat, volume: .7 }));
  if (clock) { cue(RINGS, 3.1, () => ANSWERS[4](world, clock)); if (!calm) cue(RINGS, 3.9, () => play('seaplane', { at: clock, volume: .8 })); }
  if (rope) cue(RINGS, 4.8, () => play('cablecar', { at: rope, volume: .8 }));

  return {
    tick(dt) {
      child?.(dt);
      for (const camera of cameras) {
        const far = away(car, camera.at);
        if (camera.ready && far < NEAR) { camera.ready = false; snap(camera); } else if (far > FAR) camera.ready = true;
      }
      for (const one of answers) one.rest -= dt;
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
    },
    /** One city answers the horn: the closest of all. */
    honk(distance, answered) {
      if (answered || !answers.length) return false;
      const near = all.reduce((best, one) => away(car, one.at) < away(car, best.at) ? one : best);
      return answers.includes(near) && away(car, near.at) < HEARS && reply(near) !== false;
    },
    things: [...answers.map(one => ({ at: one.at, r: 1.8, touch: () => reply(one) })), ...cameras.map(camera => ({ at: camera.at, r: 1.1, touch: () => snap(camera) }))],
  };
}
