// What happens beyond the edge of the land. The sea gives back whoever drives into it, in its own way: a boat of graph paper where it is warm, see boat.js, a block of ice where it is cold, see
// ice.js. And at one place somebody has left the road on purpose before, over the cliff: see jump.js. All of this is loaded when a car leaves the road for the first time.
import { outline } from '../solids.js';
import { makeBoat } from './boat.js';
import { makeIce } from './ice.js';
import { makeJump } from './jump.js';
import { makeShore } from './shore.js';

const WINTER = [305, 528];                             // road meters: whoever leaves the road in the snow finds the sea as cold as ice
const DEEP = .7, SINKS = .4, TIRED = 6;                // meters of water around a car that floats, for how many seconds it does before something comes, and until it can happen again. drive.js would bring it back after 1.4

/**
 * car, drive, road, ground, solids, look, stage, chase, play, lamplight, calm: see ../island.js. put(object): brings something of one's own into the picture. rings: the road meters where the
 * car has to stop. last(): the road meter where the car has left the road. sound: see ../sound.js. found(id): 'boat' or 'ice' has brought somebody back, or somebody has gone over the cliff on purpose: 'jump'.
 */
export function makeSea(given) {
  const { car, solids, ground } = given, world = { ...given, outline, shore: makeShore({ ground, solids }), hands: { steer: 0, gas: 0, brake: 0 } };
  const boat = makeBoat(world), ice = makeIce(world), jump = makeJump(world);
  let soaked = 0, tired = 0;                           // seconds: in deep water, and until something can come again

  return {
    /** The car belongs to the sea right now. */
    get busy() { return boat.busy || ice.busy || jump.busy; },
    /** The sea carries it. */
    get afloat() { return boat.swims || ice.busy; },
    /** Out here no road tells what is painted. */
    get paints() { return boat.swims || ice.busy || jump.near || jump.flew; },
    boat, ice, jump, shore: world.shore,
    /** Call once per frame, after the car has moved. hands: what the visitor wants, see ../input.js. rests: the film or a view has the word. */
    tick(dt, hands, rests) {
      world.hands = hands;
      if (dt <= 0) return;
      const busy = boat.busy || ice.busy;
      tired = busy ? TIRED : Math.max(tired - dt, 0);
      soaked = busy || car.carried || rests ? 0 : Math.max(soaked + (car.wet > DEEP ? dt : -dt), 0);
      if (soaked > SINKS && (!tired || jump.flew)) {
        soaked = 0;
        const s = given.last();
        if (s > WINTER[0] && s < WINTER[1]) { boat.end(); ice.begins(); } else { ice.end(); boat.begins(jump.flew); }
      }
      jump.tick(dt, busy);
      boat.tick(dt);
      ice.tick(dt);
    },
    honk() { boat.honk(); },
    /** The visitor goes somewhere else: everything is as it was. */
    rest() { boat.end(); ice.end(); jump.end(); tired = 0; },
  };
}
