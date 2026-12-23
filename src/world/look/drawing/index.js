// The construction drawing of the island: fine glowing lines on ink blue paper. It is there before the paint comes, and it lies under it.
//
//   edges.js, neighbors.js, lines.js   find the lines of a model, in the background worker     table.js     how lines are stored
//   plan.js     the lines on the ground: road, coast, stream     notes.js     measures and lettering     ribbons.js   draws all of these
//   paper.js    the sheet itself, as a shader     arrival.js   where the paint has arrived, for everybody
import * as T from 'three';
import { makeArrival } from './arrival.js';
import { noteIsland, notePlace } from './notes.js';
import { planOf } from './plan.js';
import { makeRibbons } from './ribbons.js';
import { KIND, LineTable, SHORT } from './table.js';

const DRAW = 1.8, DRAW_PLAN = 7;                       // seconds in which the lines of a place draw themselves, and those on the ground

/** kit: { stage, U }, see ../index.js. Call it before any shader is translated, because it adds uniforms that all of them share. */
export function makeDrawing({ stage, U }) {
  const { info } = stage.ground, arrival = makeArrival(T, stage.ground, [info.road, ...Object.values(info.lanes).map(({ line }) => line)]);
  Object.assign(U, arrival.uniforms, { uView: { value: new T.Vector2(960, 600) }, uGlow: { value: new T.Vector3(.42, .70, 1.15) }, uDrawn: { value: 1 } });

  const group = new T.Group(), ribbons = makeRibbons(U), eye = new T.Vector3();
  let now = 0, dense = 1, finished = false;
  group.name = 'drawing';

  /** Shows a table of lines. From now on they draw themselves. parent: what they move with. */
  const show = (rows, parent, seconds) => {
    if (!rows.length) return;
    const mesh = ribbons.mesh(rows), born = now;
    mesh.onBeforeRender = () => { U.uDrawn.value = finished ? 1 : Math.min((now - born) / seconds, 1); mesh.material.uniformsNeedUpdate = true; };
    parent.add(mesh);
    mesh.updateMatrixWorld(true);
    if (parent === group && seconds === DRAW) stage.sight.watch(mesh, mesh.userData.box);       // not drawn while the hill is in front of it
  };
  const plan = planOf(stage.ground);
  noteIsland(plan, stage.ground);
  show(plan.done(), group, DRAW_PLAN);

  return {
    group, arrival,
    /** Adds the lines of new meshes, see findLines. What stands still becomes one draw call, and what moves keeps its own. */
    dress({ models, name }) {
      const still = new LineTable(4096);
      for (const mesh of models) {
        const { lines, moves } = mesh.userData;
        if (!lines?.length) continue;
        if (moves || name === 'defender') show(lines, mesh, DRAW); else still.append(lines);
        mesh.userData.lines = null;
      }
      if (still.rows) notePlace(still, stage.ground, name);
      show(still.done(), group, DRAW);
    },
    /**
     * Adds the lines of plants that stand in many places: one draw call per list. copies: [{ plant, x, y, z, turn, size }].
     * plant.lines: [[x, y, z, x, y, z, weight], ...], where 1 is an axis, .6 an outline and .3 something fine. From far away only outlines are left.
     */
    plant(copies) {
      const table = new LineTable(4096);
      for (const { plant: { lines }, x, y, z, turn, size } of copies) {
        const c = Math.cos(turn) * size, s = Math.sin(turn) * size, place = (a, b, e) => [x + a * c + e * s, y + b * size, z + e * c - a * s];
        for (const [a, b, e, p, q, r, weight] of lines) {
          const reach = Math.hypot(p - a, q - b, r - e) * size / SHORT;
          table.add([...place(a, b, e), ...place(p, q, r)], weight === 1 ? { kind: KIND.axis, weight: .3, reach: reach * .5 } : { weight, reach: weight < .6 ? reach * .5 : reach * 2 });
        }
      }
      show(table.done(), group, DRAW);
    },
    arrive: arrival.arrive,
    /** All lines are drawn at once, without waiting for the pen. */
    finish() { finished = true; },
    /** Call once per frame before the picture is drawn. Returns how many pieces of line are in it. */
    update(camera, dt) {
      now += dt;
      arrival.update(dt);
      return ribbons.update(eye.setFromMatrixPosition(camera.matrixWorld), U.uPx.value, arrival, dense);
    },
    quality(level) { dense = [.55, .75, 1, 1][level]; },
    resize(w, h) { U.uView.value.set(w, h); },
    dispose() { arrival.dispose(); ribbons.dispose(); },
  };
}
