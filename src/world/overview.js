// The island from the air: the opening of the visit, and its end.
// Where the eye stands in the beginning is in ui/air.js, because the line drawing on the first screen is seen from exactly there.
import { AWAY, eyeOf, START, VIEWS } from './ui/air.js';
import { viewOf } from './views.js';

const SWAY = .1, SWING = 50;                           // at the beginning it sways by so many radians to both sides, there and back in so many seconds
const SOFTLY = 8;                                      // seconds in which that begins, so softly that nobody sees it begin
const RISE = 7;                                        // seconds from the last ring up into the air
const LAST = { eye: [240, 240, 180], look: [-120, -36, -80], lens: 50 };                   // the last picture: the whole road, still lit, in the light of the morning. Behind the summit lies the open sea with the next island, which is only drawn yet
const UPRIGHT = .8, TALL = { eye: [280, 360, 250], look: [-160, -100, -110], high: 62, wide: 31 };                // the same for windows narrower than this. high, wide: so many degrees of it are in the picture at least
const NEXT = [-303, 8, -239];                          // its right end, see ../../art/next.py. The last words stand beside it
const DRIFT = .06, SLOW = 90;                          // there the camera still goes around the island, by so many radians to one side and back, in so many seconds

const RAD = Math.PI / 180, half = degrees => Math.tan(degrees * RAD / 2);
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

/** calm: it stands still, for visitors who prefer less motion. */
export function makeOverview(camera, { calm = false } = {}) {
  const last = viewOf(LAST, { still: true });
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
    const shape = width / height, { at, look, fov } = shape < UPRIGHT ? { at: TALL.eye, look: TALL.look, fov: 2 * Math.atan(Math.max(half(TALL.high), half(TALL.wide) / shape)) / RAD } : last.fit(shape), turn = DRIFT * Math.sin(2 * Math.PI * moved / SLOW) * smooth(Math.min(moved / SOFTLY, 1)), x = at[0] - look[0], z = at[2] - look[2], s = Math.sin(turn), c = Math.cos(turn);
    return { at: [look[0] + x * c - z * s, at[1], look[2] + x * s + z * c], look: [...look], lens: fov };
  }

  return {
    /** What the camera sees now: { at, look, lens }. A flight can start from here. */
    view,
    /** Where the next island ends in the picture: shares of its width and height, from the upper left corner. */
    get next() {
      camera.updateMatrixWorld();
      const { x, y } = point.fromArray(NEXT).project(camera);
      return [(1 + x) / 2, (1 - y) / 2];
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
      if (below && rising < 1) { const t = smooth(rising); Object.assign(view, { at: mix(below.at, now.at, t), look: mix(below.look, now.look, t), lens: below.lens + (now.lens - below.lens) * t }); }
      camera.fov = view.lens;
      camera.position.fromArray(view.at);
      camera.lookAt(...view.look);
      camera.updateProjectionMatrix();
    },
  };
}
