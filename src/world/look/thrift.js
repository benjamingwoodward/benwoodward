// Keeps every picture affordable. Each kind of stroke tells how many it wants to draw. When that comes close to what the device can take, the
// smallest stroke gets a little larger, so there are fewer of them everywhere. That happens slowly, so nobody sees it, and at once before it is too much.
import { Vector3 } from 'three';

/** strokes: per picture. thin: how much larger the smallest stroke is than on a strong computer. By level, see ../quality.js. */
// Reserve room for the unmetered sky and airborne strokes on the phone.
const LEVELS = [{ strokes: 45000, thin: 3 }, { strokes: 100000, thin: 2.06 }, { strokes: 260000, thin: 1.24 }, { strokes: 400000, thin: 1 }];
const CLOSE = .85;                                     // from this share of the limit on it begins to save
/* The strokes of the sky, the far sea and the air are not counted here, because they are there on every level and nobody can save any. The trees are counted in full,
   although almost half of their strokes turn their back and are never painted. Along the road that comes out about even. */
const WIDEST = 48;                                     // no stroke is wider on the screen, in thousandths of the picture's height
const NARROW = .75;                                    // an upright picture is measured by its height but seen by its width, so its strokes are finer. 0: not at all, 1: as fine as the picture is narrow
const LOW = 15, HIGH = 60;                             // meters above the ground. From high up the whole island is in the picture, and that takes so few strokes that every level can have fine ones
const SETTLE = 1.2;                                    // seconds until a new height counts, because the ground under the camera can fall away suddenly
const GROW = .5;                                       // seconds that a stroke takes to appear or to go, see `slowly` in strokes.js
const SAVE = .3, SPEND = .8;                           // seconds until most of a change has happened, when the smallest stroke becomes larger, and when it becomes smaller again

const known = new WeakMap();

/** There is one for everything that shares the uniforms U, no matter who asks first. It adds uThin, uWidest, uAbove and uBefore to them. */
export function thriftOf(U) {
  if (!known.has(U.uPx)) known.set(U.uPx, makeThrift());
  const thrift = known.get(U.uPx);
  Object.assign(U, { uThin: thrift.thin, uWidest: thrift.widest, uAbove: thrift.above, uBefore: thrift.before });
  return thrift;
}

function makeThrift() {
  const thin = { value: 1 }, widest = { value: WIDEST }, above = { value: 0 }, before = { value: new Vector3() }, wants = {}, then = {};
  let level = null, hurry = true, clock = 0, passed = 0, fine = 1;
  const high = () => Math.min(Math.max((above.value - LOW) / (HIGH - LOW), 0), 1);
  /** Where `thin` stands as long as there is no need to save. */
  const enough = () => fine * (level.thin + (1 - level.thin) * high());
  return {
    /**
     * Uniforms: the smallest stroke is LEAST * thin wide, see pack.js, the widest is `widest`. The camera is `above` meters over the ground, and half a second ago it was
     * at the place `before`. wants: how many strokes each kind has drawn.
     */
    thin, widest, above, before, wants,
    /** A new level comes slowly, over a second or so. atOnce: for pictures that stand alone. */
    quality(number, atOnce = !level) {
      level = LEVELS[number];
      if (atOnce) { thin.value = enough(); hurry = true; }
    },
    /** Tells where the camera is. meters: how high above the ground. aspect: width of the picture through its height. now: in seconds. jumped: it is somewhere else than before. */
    move(eye, meters, aspect, now, jumped) {
      const dt = Math.min(now - clock, .1), follow = seconds => (jumped ? 1 : 1 - Math.exp(-dt / seconds));
      fine = Math.min(aspect, 1) ** NARROW;
      widest.value = WIDEST * fine;
      above.value += (meters - above.value) * follow(SETTLE);
      before.value.lerp(eye, follow(GROW));
      clock = now;
      passed += dt;
    },
    /** How much the camera sees the island from above: 0 for a driver, 1 high up in the air. */
    get high() { return high(); },
    /**
     * kind: 'models', 'ground' and so on. count: how many strokes it draws now. jumped: see `move`.
     * Returns true if `thin` has changed at once, so that it pays to count again.
     */
    weigh(kind, count, jumped) {
      level ??= LEVELS[3];
      wants[kind] = count; then[kind] = thin.value;
      let all = 0;
      for (const name in wants) all += wants[name] * (then[name] / thin.value) ** 2;           // what was counted before with finer strokes will be less now
      const goal = Math.max(enough(), thin.value * Math.sqrt(all / (level.strokes * CLOSE)));
      if (goal > thin.value * 1.03 && (jumped || hurry) || all > level.strokes) { thin.value = Math.max(goal, thin.value * 1.01); return true; }
      hurry = false;
      thin.value += (goal - thin.value) * (jumped ? 1 : 1 - Math.exp(-passed / (goal > thin.value ? SAVE : SPEND)));
      passed = 0;                                      // the first kind in every frame does it for all
      return false;
    },
  };
}
