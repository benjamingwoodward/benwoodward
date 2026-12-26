// The scenic view of a place. When the car comes to a ring, the camera leaves its spot behind it, rises over whatever stands in between and swings
// over to a view that is composed like a painting, see `view` in ../data/chapters.ts. There it does not stand still, but moves very slowly on for as long as somebody looks.
//
// How far it has come is one soft number: 0 is behind the car, 1 is there. Both ends of the way are alive meanwhile, so it can turn back at any moment
// without a jump, and wherever it is, somebody can drive on at once.
import { makeSoft, makeTurn, through } from './soft.js';

const COMES = [.6, .6], GOES = [.1, .4];               // seconds, see makeSoft: two of them one after the other begin as softly as they end. It is there after about 2.4, and back after 1.2
const THERE = .97;                                     // from here on it counts as there, because the rest of the way nobody sees
const AT_AN_END = .498;                                // farther than this from the middle of the way it makes no difference any more how it got there
const TURNS_AWAY = .2;                                 // seconds in which it stops looking at the place when it leaves
const MOVES = .4, LANDING = .8;                        // from this part of the way, or of a flight to it, the view itself moves
const DRIFT = 14;                                      // seconds that this slow move takes. After that the view only sways
const SWAY = .4, PERIOD = 13;                          // so many degrees to both sides, there and back in so many seconds
const TURNS = 20, LIFTS = 9;                           // degrees: so far somebody can turn the view around what it shows, and look at it from higher up
const STAYS = 1.2, RETURNS = 1.6;                      // seconds: so long it stays like that, and in this time it comes back
const UPRIGHT = .85;                                   // a free part of the picture that is narrower than this, as on a phone, has a view of its own
const RISES = [0, 2, 4, 6.5, 9.5, 13], BOWS = [0, .18, -.18, .36, -.36];                 // what it tries to get over or around things: meters higher, and a part of the way to the side
const LONGER = .4;                                     // what that costs per meter. What it costs to come near to something, see obstacles.js
const WAYS = RISES.flatMap(up => BOWS.map(aside => ({ up, aside, costs: (up + Math.abs(aside) * 14) * LONGER }))).sort((a, b) => a.costs - b.costs);
const LOOKS = 26;                                      // so many points of a way it checks

const DEGREE = Math.PI / 180;
const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
const mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => a.map((v, k) => mix(v, b[k], t));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** toll(x, y, z, t): what it costs to pass there, see obstacles.js. height(x, z): of the ground. */
export function makeScenic({ toll, height }) {
  const goal = makeSoft(), share = makeSoft(), leaves = makeSoft(), upright = makeSoft(), eye = makeTurn(), nudge = { yaw: makeSoft(), up: makeSoft(), rest: 9 };
  let vista = null, wanted = null;                     // the view that it shows or comes from, and the one that it should show: null behind the car
  let age = 0, there = 0, calm = false, fresh = false; // for how many seconds the view has moved, and for how many the camera has been there. fresh: the way to it has not been chosen yet
  let rise = 0, bow = 0, tall = false;                 // how the way goes around things, and whether the picture is upright
  let free = [1, 0];                                   // the part of the picture that nothing covers, see pose

  // ---------------------------------------------------------------- the view

  /** One of the two views of a place, at this moment of its slow move. */
  function framed({ at, look, lens, arc = 0, push = 0 }, moves) {
    const left = calm ? 0 : (1 - clamp(age / DRIFT)) ** 3, sway = calm ? 0 : SWAY * Math.sin(2 * Math.PI * age / PERIOD) * smooth(DRIFT / 2, DRIFT, age);
    const [x, y, z] = at.map((v, k) => v - look[k]), flat = Math.hypot(x, z), far = Math.hypot(flat, y);
    const turn = Math.atan2(x, z) + (arc * left + (moves ? sway + nudge.yaw.value : 0)) * DEGREE, up = Math.atan2(y, flat) + (moves ? nudge.up.value * DEGREE : 0), away = far + push * left;
    return { at: [look[0] + Math.sin(turn) * Math.cos(up) * away, look[1] + Math.sin(up) * away, look[2] + Math.cos(turn) * Math.cos(up) * away], look, lens };
  }

  /** What the camera sees when it is there. shape: width by height of the part of the picture that nothing covers, bottom: how much of the picture is covered below. */
  function pose(shape, bottom, moves = true) {
    const wide = framed(vista, moves), part = vista.tall ? upright.value : 0, seen = part ? framed({ ...vista, ...vista.tall }, moves) : wide;
    const lens = mix(wide.lens, seen.lens, part), half = Math.tan(lens * DEGREE / 2);                     // the lens counts for the largest square in the free part
    return { at: blend(wide.at, seen.at, part), look: blend(wide.look, seen.look, part), lens: 2 * Math.atan(half / Math.min(shape, 1) / (1 - bottom)) / DEGREE };
  }

  // ---------------------------------------------------------------- the way

  /** A point of the way from a to b, over `via` if the view has one, t from 0 to 1. */
  function straight(a, b, t) {
    const via = tall && vista.tall?.via || vista.via;
    return via ? through([a, via, b], t) : blend(a, b, t);
  }

  /** The same with a rise and a bow to the side. */
  function wayTo(a, b, t, up = rise, aside = bow) {
    const [x, y, z] = straight(a, b, t), arch = 4 * t * (1 - t);
    return [x + (a[2] - b[2]) * aside * arch, y + up * arch, z + (b[0] - a[0]) * aside * arch];
  }

  /**
   * Looks for a short way on which nothing is touched. from: the view behind the car. The car goes on meanwhile, so the way also has to be free from where that
   * will be soon: x and z meters from here. What is in one way is probably in the next one too, so there it looks first.
   */
  function findWay(from, [x, z], to) {
    const points = [];
    for (const part of [0, .5, 1]) {
      const start = [from[0] + x * part, from[1], from[2] + z * part];
      for (let k = 1; k < LOOKS; k++) { const t = k / LOOKS, arch = 4 * t * (1 - t); points.push({ at: straight(start, to, t), arch, east: (start[2] - to[2]) * arch, south: (to[0] - start[0]) * arch, t }); }
    }
    let least = Infinity;
    for (const { up, aside, costs } of WAYS) {
      let cost = costs;
      if (cost >= least) return;                       // all others are even longer
      for (let k = 0; k < points.length && cost < least; k++) {
        const { at, arch, east, south, t } = points[k], price = toll(at[0] + east * aside, at[1] + up * arch, at[2] + south * aside, t);
        if (price) { cost += price; points.unshift(...points.splice(k, 1)); }
      }
      if (cost < least) { least = cost; rise = up; bow = aside; }
    }
  }

  // ---------------------------------------------------------------- one picture after the other

  /** How far the view may still be turned in this direction. */
  const slack = (value, by, most) => (value * by > 0 ? 1 - Math.min(Math.abs(value) / most, 1) ** 2 : 1);

  function rest(dt) {
    nudge.rest += dt;
    if (nudge.rest < STAYS) return;
    nudge.yaw.follow(0, RETURNS, dt);
    nudge.up.follow(0, RETURNS, dt);
  }

  return {
    /** Goes to the view of a place, see views.js, or back behind the car: null. atOnce: without a move. */
    show(next, atOnce = false) {
      if (next === wanted && !atOnce) return;
      wanted = next;
      if (Math.abs(share.value - .5) > AT_AN_END) fresh = true;                                           // whoever turns back in the middle goes back the way that they have come
      if (!atOnce) return;
      if (next) vista = next;
      for (const soft of [goal, share]) soft.set(next ? 1 : 0);
      age = there = 0;
      fresh = false;
    },
    /** Somebody turns the view, in radians, but not into things. It comes back by itself. */
    turn(yaw, up) {
      const was = [nudge.yaw.value, nudge.up.value];
      nudge.yaw.set(clamp(was[0] + yaw / DEGREE * .6 * slack(was[0], yaw, TURNS), -TURNS, TURNS));
      nudge.up.set(clamp(was[1] + up / DEGREE * .4 * slack(was[1], up, LIFTS), -LIFTS, LIFTS));
      if (vista && toll(...pose(...free).at, 1)) { nudge.yaw.set(was[0]); nudge.up.set(was[1]); }
      nudge.rest = 0;
    },
    /** Is a view wanted now? */
    get on() { return !!wanted; },
    /** Some views look better without the mirror picture on the water, because then the lamps lie on it as golden strokes. */
    get mirrors() { return wanted?.mirror !== false; },
    /** 0 behind the car, 1 there. */
    get share() { return share.value; },
    /** The camera is on its way there or back, or somebody turns the view. When it is there, it moves so slowly that this does not count. */
    get swings() { return Math.abs(share.value - (wanted ? 1 : 0)) > .01 || nudge.rest < STAYS + 2 * RETURNS; },
    /** For how many seconds it has been there. */
    get there() { return there; },
    /**
     * Moves on by dt seconds and returns what the camera sees: { at, look, lens, roll }. from: the view behind the car, soon: how far the car will have taken it
     * in a second, [x, z]. shape, bottom: see pose. still: no motion at all, for those who prefer that. landing: how much of a flight that ends here is over, 1 if
     * there is none. fits: the window has just got another shape.
     */
    update(dt, from, soon, { shape, bottom, still, landing, fits }) {
      calm = still;
      free = [shape, bottom];
      if (wanted && vista !== wanted && share.value < .5 - AT_AN_END) { vista = wanted; fresh = true; }   // it has to be back before it can go to another one
      const goes = wanted && vista === wanted, [first, second] = goes ? COMES : GOES;
      if (calm) for (const soft of [goal, share]) soft.set(goes ? 1 : 0);
      share.follow(goal.follow(goes ? 1 : 0, first, dt), second, dt);
      if (!vista || share.value < 1e-4) { there = 0; return from; }
      // Once it is there it keeps its view, even if the words come only now, as after a flight. And it does on the way back, when they go
      const chooses = fits || share.value < .02, may = chooses || goes && !there;
      if (may && tall !== shape < UPRIGHT) { tall = !tall; if (chooses || calm) upright.set(+tall); }
      upright.follow(+tall, .8, dt);
      if (fresh) { fresh = false; if (share.value < .1) { age = 0; leaves.set(0); } eye.begin(); findWay(from.at, soon, pose(shape, bottom, false).at); }
      if (share.value > MOVES && landing > LANDING) age += dt;
      there = goes && share.value > THERE && landing === 1 ? there + dt : 0;
      rest(dt);
      const to = pose(shape, bottom), t = share.value, at = wayTo(from.at, to.at, t);
      at[1] = Math.max(at[1], height(at[0], at[2]) + .9);
      leaves.follow(goes ? 0 : 1, TURNS_AWAY, dt);     // on the way there it looks at the place. On the way back it does not any more, or it would spin where it passes close by
      const sees = blend(to.look, at.map((v, k) => v + to.look[k] - to.at[k]), leaves.value);
      return { at, look: eye.look(from, at, sees, t), lens: mix(from.lens, to.lens, t), roll: from.roll * (1 - t) };
    },
  };
}
