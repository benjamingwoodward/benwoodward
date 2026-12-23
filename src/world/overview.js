// The island from the air: the opening of the visit, and its end.
// Where the eye stands is in ui/air.js, because the line drawing on the first screen is seen from exactly there.
import { AWAY, eyeOf, START, VIEWS } from './ui/air.js';

const SWAY = .1, SWING = 50;                           // it sways by so many radians to both sides, there and back in so many seconds. The names beside the island stay with their places
const TURN = 2 * Math.PI / 240;                        // at the end it turns: once around in four minutes
const SOFTLY = 8;                                      // seconds in which that begins, so softly that nobody sees it begin
const RISE = 6;                                        // seconds from the driver's view up into the air

const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

/** calm: it stands still, for visitors who prefer less motion. */
export function makeOverview(camera, { calm = false } = {}) {
  let round = false, moved = 0, angle = START, below = null, rising = 1;                 // moved: for how many seconds. below: the view that it rises from
  const view = { at: [0, 0, 0], look: [0, 0, 0], lens: 28 };
  return {
    /** What the camera sees now: { at, look, lens }. A flight can start from here. */
    view,
    /** From which side it looks, as in eyeOf. Undefined as long as it is still rising. */
    get angle() { return rising < 1 ? undefined : angle; },
    /** Leaves the ground: from `view` ({ at, look, lens }) up into the air. turns: it goes around the island there, instead of swaying. */
    rise(from, turns = false) {
      below = calm ? null : { at: [...from.at], look: [...from.look], lens: from.lens };
      rising = calm ? 1 : 0;
      round = turns; moved = 0;
    },
    /**
     * width, height: the whole picture. free: the part of it that nothing covers, { w, h }. The island fits into that.
     * moves: false as long as the drawing on the first screen covers the picture, which has to lie exactly on the island.
     */
    update(dt, { width, height }, { w, h }, moves = true) {
      if (moves && !calm) moved += dt;
      angle = START + (round ? TURN * moved * moved / (moved + SOFTLY) : SWAY * Math.sin(2 * Math.PI * moved / SWING) * smooth(Math.min(moved / SOFTLY, 1)));
      const air = height >= width ? VIEWS.tall : VIEWS.wide, { look, ahead } = eyeOf(air, angle);
      const lens = 2 * Math.atan(Math.max(air.wide * height / w, air.high * height / h) / 2 / AWAY) * 180 / Math.PI;       // the eye stays where it is, only the lens changes with the window
      Object.assign(view, { at: look.map((v, k) => v - ahead[k] * AWAY), look, lens });
      rising = Math.min(rising + dt / RISE, 1);
      if (below && rising < 1) {
        const t = smooth(rising);
        Object.assign(view, { at: mix(below.at, view.at, t), look: mix(below.look, view.look, t), lens: below.lens + (lens - below.lens) * t });
      }
      camera.fov = view.lens;
      camera.position.fromArray(view.at);
      camera.lookAt(...view.look);
      camera.updateProjectionMatrix();
    },
  };
}
