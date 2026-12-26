// Windows that stay dark until somebody touches them. All panes of the island are one shape whose strokes are painted once (see ../look/windows.js), so a lit one is a small copy that hangs right in front.
import * as T from 'three';
import { isDark } from '../place.js';

const GLOWS = 20, PANES = 5;                           // seconds that the light stays on, and how many windows of a place can be lit at the same time

/** For the module of a place: { things, tick(dt) }, see index.js. */
export function makePanes({ place: { name, entry }, copies, play }) {
  const panes = [], dark = entry.windows.filter(one => one.node === 'static' && one.room !== 'church' && isDark(one)).map(({ at, r, u, w, h }) => {
    const right = new T.Vector3(...r), up = new T.Vector3(...u), out = new T.Vector3().crossVectors(right, up);
    return { at: new T.Vector3(...at).addScaledVector(out, .03), turn: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, out)), w: w * .94, h: h * .94, since: Infinity, pane: null };
  });
  if (dark.length) copies.bring('trunk', { pane: Math.min(PANES, dark.length) }, false).then(({ pane }) => panes.push(...pane)).catch(error => console.warn(`The dark windows of "${name}" stay dark:`, error));
  function lightUp(one) {
    const pane = one.pane ?? panes.find(free => !dark.some(other => other.pane === free));
    if (!pane) return;
    if (!one.pane) play('latch', { at: one.at, volume: .5, pitch: 1.7 });
    one.pane = pane; one.since = 0;
    pane.position.copy(one.at); pane.quaternion.copy(one.turn); pane.scale.set(one.w, one.h, 1); pane.visible = true;
  }
  return {
    things: dark.map(one => ({ at: one.at, r: Math.max(one.w, one.h) / 2, touch: () => lightUp(one) })),
    tick(dt) { for (const one of dark) if (one.pane && (one.since += dt) > GLOWS) { one.pane.visible = false; one.pane = null; } },
  };
}
