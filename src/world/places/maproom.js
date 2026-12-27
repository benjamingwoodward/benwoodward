// The map room at the western tip of Shanghai. It stands in the harbor, and what the cities around it do is in cities.js. Whoever comes to the end of the pier sees its shutters fold back, a map unroll,
// and a red thread go from pin to pin, in the order of the years.
import * as cities from './cities.js';
import { findOf, standOf } from '../../data/finds.ts';
import { smooth } from './motion.js';

const OPENS = 1.2;                                     // seconds after the car has come to rest: by then the camera is on its way and sees it
const ROLLS = [2.4, 3.5], PINS = [3.7, 7.0], SAYS = 4.1, LEAVES = 7.4, DONE = 7.8;
const STEPS = [0, 2, 4, 7, 9, 12, 14];                 // one note for every pin, in half tones above a D, as in the music
const REST = .8;                                       // seconds until the same thing answers again
const pitchOf = i => 2 ** (STEPS[i % STEPS.length] / 12);

export function create(world) {
  const { hand, spot, say, play, look, calm, finds, place } = world, town = cities.create(world), find = findOf('maproom');
  const shutters = [1, 2, 3, 4].map(n => hand(`shutter${n}`)), map = hand('worldmap'), pins = hand('pins'), names = hand('names'), at = STEPS.map((_, i) => spot(`pin${i}`)), middle = spot('mapmiddle');
  let t = finds.open('maproom') ? DONE : -1, rested = 0;

  /** What happens when, in seconds after the car has come to rest. */
  const events = [
    [OPENS, () => play('latch', { at: middle })], [OPENS + .2, () => play('creak', { at: middle, pitch: .7 })], [OPENS + 1.3, () => play('thud', { at: middle, volume: .35, pitch: 1.3 })],
    [ROLLS[0], () => play('pages', { at: middle, pitch: .8 })], [SAYS, () => say(find.words, { aside: true })],
    [LEAVES, () => play('ship', { at: middle, volume: .4, pitch: .84 })],                      // and out there somebody sets off again
    ...STEPS.map((_, i) => [PINS[0] + (PINS[1] - PINS[0]) * i / STEPS.length, () => play('note', { at: at[i] ?? middle, pitch: pitchOf(i), volume: .8 })]),
  ];
  function pose() {
    const u = Math.max(t, 0), drawn = Math.min(1, Math.max(0, (u - PINS[0]) / (PINS[1] - PINS[0])));
    for (const leaf of shutters) leaf.time = Math.max(0, u - OPENS);
    map.tall = Math.max(.03, smooth(...ROLLS, u) ** .8);
    pins.ink = names.ink = drawn; pins.size = names.size = +(drawn > 0);
  }
  pose();

  return {
    ...town,
    tick(dt, near) {
      town.tick(dt, near);
      rested -= dt;
      if (t < 0 || t >= DONE) return;
      const before = t; t += dt;
      for (const [when, run] of events) if (when > before && when <= t) run();
      if (t >= DONE) t = DONE;
      pose();
    },
    found(id) {
      if (id !== 'maproom' || t >= 0) return;
      t = 0;
      if (calm) { t = DONE; say(find.words, { aside: true }); pose(); }       // for those who prefer less motion it stands open at once
    },
    things: [
      ...town.things,
      ...at.map((point, i) => point && { at: point, r: .3, touch() { if (t < DONE) return; play('note', { at: point, pitch: pitchOf(i) }); } }).filter(Boolean),
      ...[['cases', .8, 'latch', .8], ['desk', .8, 'pages', 1.1], ['ball', .8, 'creak', 1.6], ['shiplamp', .7, 'ding', .8]].map(([name, r, sound, pitch]) => {
        const point = spot(name);
        return point && { at: point, r, touch() { if (rested > 0) return; rested = REST; play(sound, { at: point, pitch }); if (name === 'shiplamp' && !calm) look.burst?.('spark', 5, point, { wide: .1, out: .6, up: .5 }); } };
      }).filter(Boolean),
    ],
    stands: [standOf('maproom')],
  };
}
