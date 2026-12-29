import { distance as roadMeter } from '../route.js';
// The campfire in the cove. Nothing opens here and nothing is explained. There is the hour of the evening when the sun stands low over the sea, a fire, and five seats that do not match.
import { breeze, smooth } from './motion.js';
import { standOf } from '../../data/finds.ts';

const EVENING = roadMeter(570);                                   // the road meter whose light shines here: a low sun over the sea in the west
const COVE = 30, WARM = 46, QUIET = [22, 30];          // meters from the fire. So near it is evening, from so near one sees its light on the sand, and between these two the music goes and comes back
const WIND = 20, POPS = [4, 9];                        // seconds until the wind finds the blanket, and between two cracks of the wood that throw a few sparks
/** What answers a touch: the angle around the fire in degrees from east toward north, meters from its middle, height above the sand there, how large it is, and what one hears: a sound, its pitch, its volume. */
const THINGS = [
  [63, 2.55, .5, .55, 'creak', 1.1, .5], [254, 2.5, .5, .6, 'cloth', .9, .6], [203, 2.5, .3, .5, 'knock', .8, .5], [318, 2.4, .4, .4, 'cloth', 1.2, .5], [150, 2.75, .3, .8, 'thud', .8, .35],
  [198, 2.5, .6, .16, 'ding', 1.5, .3], [139, 2.75, .65, .16, 'ding', 1.7, .3], [100, 2.35, .36, .16, 'ding', 1.4, .3], [306, 1.42, .1, .16, 'ding', 1.6, .3], [94, 2.3, .3, .3, 'rustle', 1.2, .5],
  [232, 1.3, .35, .3, 'ding', .7, .35], [200, 18.7, -1.3, 2.2, 'knock', .6, .6],
];

export function create({ car, road, hour, spot, hand, look, sound, play, calm }) {
  const fire = spot('fire'), heart = { x: fire.x, y: fire.y + .75, z: fire.z }, blanket = hand('blanket'), burst = calm ? () => {} : (...how) => look.burst?.(...how);
  let silent = false, warm = false, clock = 0, sat = 0, pops = 5;
  const crack = (sparks, volume) => { play('crackle', { at: heart, volume, pitch: .9 + .2 * Math.random() }); burst('spark', sparks, heart, { wide: .3, out: .5, up: 2.4, colors: ['#ffe3a0', '#ffb44a', '#ff8a3a'] }); };
  const quiet = yes => { if (yes === silent) return; silent = yes; sound?.hush(yes, 3); sound?.rest?.(yes); sound?.lower(yes); };

  return {
    tick(dt) {
      const far = Math.hypot(car.x - fire.x, car.z - fire.z), here = car.line === road.lanes.campfire || far < COVE;
      clock += dt;
      hour(here ? EVENING : null);                     // in every frame, because the light may have been taken back in the meantime: the map can put a car anywhere
      quiet(far < QUIET[silent ? 1 : 0]);
      if (far < WARM) { warm = true; look.flame?.(heart, (1 - smooth(WARM - 8, WARM, far)) * (calm ? 1 : 1 + .16 * Math.sin(clock * 9.3) * Math.sin(clock * 5.7) + .05 * Math.sin(clock * 23))); }
      else if (warm) { warm = false; look.flame?.(null); }
      if (far < 16 && (pops -= dt) < 0) { pops = POPS[0] + Math.random() * (POPS[1] - POPS[0]); crack(4, .25); }
      // Who stays for a while sees that the wind has found the corner of the blanket
      sat = far < 9 && Math.abs(car.speed) < .3 ? sat + dt : 0;
      if (sat > WIND && sat - dt <= WIND) play('gust', { at: heart, volume: .3 });
      if (blanket) blanket.turn.x = calm ? 0 : smooth(WIND, WIND + 4, sat) * (.22 + .5 * Math.max(0, breeze(clock * 1.7)) + .06 * Math.sin(clock * 8.1));
    },
    leave() { hour(null); quiet(false); if (warm) look.flame?.(null); warm = false; },
    things: [
      { at: heart, r: .8, touch() { crack(16, .6); } },
      ...THINGS.map(([angle, away, up, r, name, pitch, volume]) => {
        const a = angle * Math.PI / 180, at = { x: fire.x + Math.cos(a) * away, y: fire.y + up, z: fire.z - Math.sin(a) * away };
        return { at, r, touch() { play(name, { at, pitch, volume }); } };
      }),
    ],
    stands: [standOf('campfire')],
  };
}
