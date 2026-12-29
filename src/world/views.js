// The views of the places: what one sees while the car stands at a ring, see `view` in ../data/chapters.ts.
//
// They are composed for a window that is clearly wider than high. In a narrower one the lens opens first, and then the camera goes back a little. Where that would take it through
// a sign or a roof, or where an upright picture wants something else, the view has a `tall` one of its own. And because the car stands there for a while, no view stands
// still: some glide on to a second one, and all others come a little closer.
const WIDE = 1.62, OPEN = 60, BACK = 1.5;              // the shape of the pictures in which they were composed, width by height. For narrower ones: how far the lens opens, in degrees, and then how many times as far away the camera goes at most
const HIGH = .8;                                       // a window narrower than this is held upright, and shows the `tall` view
const DRIFT = .02;                                     // of its distance the camera comes closer while somebody looks
const RAD = Math.PI / 180, tan = degrees => Math.tan(degrees * RAD / 2), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t;
const ease = t => { const u = clamp(t); return u * u * u * (u * (u * 6 - 15) + 10); };

/** A camera for a window of this shape. half: of its lens, as a tangent. upright: it was composed for such a window, and its lens is so many degrees wide, not high. */
function fitted({ eye, look, lens, upright }, back, shape) {
  if (upright) return { at: eye, look, half: tan(lens) / shape };
  const fit = Math.max(1, WIDE / shape), open = Math.min(fit, Math.max(1, tan(OPEN) / tan(lens))), away = Math.min(fit / open, back);
  return { at: eye.map((v, k) => look[k] + (v - look[k]) * away), look, half: tan(lens) * open };
}

/**
 * One of these views for chase.js: { at, look, lens, push }. fov: the lens for a whole window, from top to bottom. Call fit(shape, seconds) in every frame. shape: width by height of the window. seconds: how long the car has been standing there.
 * calm: the visitor prefers less motion. still: nothing comes closer.
 */
export function viewOf(view, { calm = false, still = false } = {}) {
  const { then, tall, via, back = BACK } = view, shown = { at: [], look: [], via, lens: view.lens, fov: view.lens, push: 0, far: 0 };
  const own = (wide, high) => ({ ...wide, ...high, upright: !!high?.eye }), upright = { first: own(view, tall), second: tall?.eye && !tall.then ? null : (then || tall?.then) && own(then, tall?.then) }, lying = { first: view, second: then };
  return Object.assign(shown, {
    fit(shape, seconds = 0) {
      const { first, second } = shape < HIGH ? upright : lying, a = fitted(first, back, shape);
      const t = !second ? 0 : calm ? +(seconds > (second.from + second.to) / 2) : ease((seconds - second.from) / (second.to - second.from)), b = t ? fitted(second, back, shape) : a;
      for (let k = 0; k < 3; k++) { shown.at[k] = mix(a.at[k], b.at[k], t); shown.look[k] = mix(a.look[k], b.look[k], t); }
      shown.far = Math.hypot(...shown.at.map((v, k) => v - shown.look[k]));
      const half = mix(a.half, b.half, t);
      shown.fov = 2 * Math.atan(half) / RAD;
      shown.lens = 2 * Math.atan(half * Math.min(shape, 1)) / RAD;                     // chase.js counts the lens for the largest square in the picture
      shown.push = still || second ? 0 : shown.far * DRIFT;
      return shown;
    },
  });
}

/** From where, to where, and how wide a view looks in a window of this shape, for each of its pictures: [{ from: [x, z], to: [x, z], wide }]. wide: half of its width at a distance of 1. */
export function looksOf(view, shape) {
  const shown = viewOf(view, { calm: true, still: true });
  return [0, 1e6].map(seconds => shown.fit(shape, seconds)).map(({ at, look, fov }) => ({ from: [at[0], at[2]], to: [look[0], look[2]], wide: tan(fov) * shape }));
}
