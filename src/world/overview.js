// The island from the air: the opening of the visit, and its end.
// Where the eye stands in the beginning is in ui/air.js, because the line drawing on the first screen is seen from exactly there.
import { AWAY, eyeOf, START, VIEWS } from './ui/air.js';

const SWAY = .1, SWING = 50;                           // at the beginning it sways by so many radians to both sides, there and back in so many seconds
const SOFTLY = 8;                                      // seconds in which that begins, so softly that nobody sees it begin
const RISE = 8;                                        // seconds from the last ring up into the air
// Fitted to the new shore and the pen strokes beyond it. On an upright
// phone the camera climbs higher to see both inlets over the near ridge.
const LAST = { eye: [332, 349, 664], look: [24, -72, 31] };
const TALL = { eye: [333, 648, 431], look: [100, -128, 118] };
const NEXT = [-303, 8, -239];                          // its right end, see ../../art/next.py. The last words stand beside it
const DRIFT = .06, SLOW = 90;                          // there the camera still goes around the island, by so many radians to one side and back, in so many seconds

const RAD = Math.PI / 180, half = degrees => Math.tan(degrees * RAD / 2);
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

// Orbit the place we just left, then ease the centre out to the whole
// island. A straight line between these eyes cuts across the wooded bank.
function climb(from, to, u) {
  const t = smooth(u), pivot = mix(from.at, from.look, 1 / 3);
  const offset = (eye, target) => {
    const [x, y, z] = eye.map((v, i) => v - target[i]);
    return { yaw: Math.atan2(x, z), tilt: Math.atan2(y, Math.hypot(x, z)), distance: Math.hypot(x, y, z) };
  };
  const a = offset(from.at, pivot), b = offset(to.at, to.look);
  const arc = b.yaw - a.yaw, yaw = a.yaw + Math.atan2(Math.sin(arc), Math.cos(arc)) * t;
  const tilt = a.tilt + (b.tilt - a.tilt) * t + .28 * Math.sin(Math.PI * t);
  const travel = t * (.27 + .73 * t), distance = a.distance + (b.distance - a.distance) * travel;
  const flat = distance * Math.cos(tilt), look = mix(pivot, to.look, travel);
  return {
    at: [look[0] + flat * Math.sin(yaw), look[1] + distance * Math.sin(tilt), look[2] + flat * Math.cos(yaw)],
    look,
    lens: from.lens + (to.lens - from.lens) * t,
  };
}

/** calm: it stands still, for visitors who prefer less motion. */
export function makeOverview(camera, { calm = false } = {}) {
  let over = false, moved = 0, below = null, rising = 1;                                  // moved: for how many seconds. below: the view that it rises from
  const view = { at: [0, 0, 0], look: [0, 0, 0], lens: 28 }, point = camera.position.clone();

  /** The view from the air at the beginning. free: the part of the picture that nothing covers. The island fits into that. */
  function first({ width, height }, { w, h }) {
    const angle = START + SWAY * Math.sin(2 * Math.PI * moved / SWING) * smooth(Math.min(moved / SOFTLY, 1)), air = height >= width ? VIEWS.tall : VIEWS.wide, { look, ahead } = eyeOf(air, angle);
    const lens = 2 * Math.atan(Math.max(air.wide * height / w, air.high * height / h) / 2 / AWAY) * 180 / Math.PI;       // the eye stays where it is, only the lens changes with the window
    return { at: look.map((v, k) => v - ahead[k] * AWAY), look: [...look], lens };
  }

  /** The last picture. */
  function end({ width, height }) {
    const shape = width / height, tall = smooth(Math.min(1, Math.max(0, (1.55 - shape) / .95)));
    const at = mix(LAST.eye, TALL.eye, tall), look = mix(LAST.look, TALL.look, tall);
    // Leave the tops of the masts and their caption in view, including
    // the squarer tablet windows where height runs out before width.
    const lens = 2 * Math.atan(Math.max(half(35.5 + 29 * tall), half(46 - 2 * tall) / shape)) / RAD;
    const turn = DRIFT * Math.sin(2 * Math.PI * moved / SLOW) * smooth(Math.min(moved / SOFTLY, 1));
    const x = at[0] - look[0], z = at[2] - look[2], s = Math.sin(turn), c = Math.cos(turn);
    return { at: [look[0] + x * c - z * s, at[1], look[2] + x * s + z * c], look, lens };
  }

  return {
    /** What the camera sees now: { at, look, lens }. A flight can start from here. */
    view,
    /** Where the next island ends in the picture: shares of its width and height, from the upper left corner. */
    get next() {
      camera.updateMatrixWorld();
      const { x, y } = point.fromArray(NEXT).project(camera);
      // The canvas reaches behind the browser bars. The type is set
      // relative to the visible part of it.
      const { above = 0, below = 0 } = camera.userData.beyond ?? {};
      return [(1 + x) / 2, (1 - y) / 2 * (1 + above + below) - above];
    },
    /** It is still on its way up. */
    get rises() { return rising < 1; },
    /** Leaves the ground at the end: from a view ({ at, look, lens }) up into the air. */
    rise(from) {
      below = calm ? null : { at: [...from.at], look: [...from.look], lens: from.lens };
      rising = calm ? 1 : 0;
      over = true; moved = 0;
    },
    /** Another visit begins, seen from the first side again. */
    begin() { over = false; moved = 0; rising = 1; },
    /**
     * screen: the whole picture, { width, height }. free: the part of it that nothing covers, { w, h }.
     * moves: false as long as the drawing on the first screen covers the picture, which has to lie exactly on the island.
     */
    update(dt, screen, free, moves = true) {
      if (moves && !calm && rising >= 1) moved += dt;
      const now = over ? end(screen) : first(screen, free);
      Object.assign(view, now);
      rising = Math.min(rising + dt / RISE, 1);
      if (below && rising < 1) Object.assign(view, climb(below, now, rising));
      camera.fov = view.lens;
      camera.position.fromArray(view.at);
      camera.lookAt(...view.look);
      camera.updateProjectionMatrix();
    },
  };
}
