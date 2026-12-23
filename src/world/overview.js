// The island from the air, slowly turning: the opening of the visit, and its end.

const LENS = 28, TILT = 27 * Math.PI / 180;            // degrees across the height of the picture, and how far the camera looks down
const WIDE = 76, FLAT = 41, MIDDLE = 5;                // half the width of the island, half its height as seen from there, and the height of its middle, in meters
const TURN = 2 * Math.PI / 240;                        // once around in four minutes
const RISE = 6;                                        // seconds from the driver's view up into the air

const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

/** angle: where the camera starts, counted from south toward east. calm: it stands still, for visitors who prefer less motion. */
export function makeOverview(camera, { angle = -.55, calm = false } = {}) {
  let below = null, rising = 1;                        // the view that it rises from
  const view = { at: [0, 0, 0], look: [0, MIDDLE, 0], lens: LENS };
  return {
    /** What the camera sees now: { at, look, lens }. A flight can start from here. */
    view,
    /** Leaves the ground: from `view` ({ at, look, lens }) up into the air. */
    rise(from) { below = calm ? null : { at: [...from.at], look: [...from.look], lens: from.lens }; rising = calm ? 1 : 0; },
    /** width, height: the whole picture. free: the part of it that nothing covers, { w, h }. The island fits into that. */
    update(dt, { width, height }, { w, h }) {
      if (!calm) angle += TURN * dt;
      const tan = Math.tan(LENS / 2 * Math.PI / 180), away = Math.max(WIDE * height / (w * tan), FLAT * height / (h * tan)), flat = Math.cos(TILT) * away;
      Object.assign(view, { at: [Math.sin(angle) * flat, MIDDLE + Math.sin(TILT) * away, Math.cos(angle) * flat], look: [0, MIDDLE, 0], lens: LENS });
      rising = Math.min(rising + dt / RISE, 1);
      if (below && rising < 1) {
        const t = smooth(rising);
        Object.assign(view, { at: mix(below.at, view.at, t), look: mix(below.look, view.look, t), lens: below.lens + (LENS - below.lens) * t });
      }
      camera.fov = view.lens;
      camera.position.fromArray(view.at);
      camera.lookAt(...view.look);
      camera.updateProjectionMatrix();
    },
  };
}
