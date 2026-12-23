// The construction drawing of the island: fine glowing lines on ink blue paper. It is there before the paint comes, and it lies under it.
//
//   lines.js     finds the lines of a model, in the background worker, with faces.js, edges.js and neighbors.js
//   outlines.js  the same for the view from the air, with bodies.js, doubles.js, feet.js (where things meet the ground), hill.js and crowns.js (trees)
//   snow.js      which lines of snow are left out
//   table.js     how lines are stored                      ribbons.js   draws them
//   plan.js      the lines on the ground: road, coast      contour.js   finds lines of equal height
//   notes.js     names and measures                        letters.js   the alphabet
//   grove.js     the plants beside the road                clouds.js    the outlines of their crowns
//   paper.js     what things are drawn on, as a shader     sheet.js     the same from the air: the sheet of the page
//   arrival.js   where the paint has arrived, for everybody
import * as T from 'three';
import { plantsOf, sunkIn } from '../trees/planting.js';
import { makeArrival } from './arrival.js';
import { drawCrowns } from './crowns.js';
import { drawFoot } from './feet.js';
import { drawPlant } from './grove.js';
import { drawHill } from './hill.js';
import { noteIsland } from './notes.js';
import { planOf } from './plan.js';
import { makeRibbons, SEEN } from './ribbons.js';
import { sheetUniforms, updateSheet } from './sheet.js';
import { liesFlat, withoutLow } from './snow.js';
import { LineTable } from './table.js';

const DRAW = 1.8, DRAW_PLAN = 4, WRITE = 4;            // seconds in which the lines of a place draw themselves, those on the ground, and in which the notes are written
const LATE = .3;                                       // seconds in which a place gets its lines on the sheet, when it comes after the visit has begun. Its windows are lit at once
const HIGH = 90;                                       // meters: only a camera above this sees the notes
const ISLETS = 'isles';                                // the place with the islets around the island. They are not on the sheet
const LIGHTS = 3;                                      // seconds until the drawing glows, after it has taken the place of the one on the page

/** kit: { stage, U }, see ../index.js. Call it before any shader is translated, because it adds uniforms that all of them share. */
export function makeDrawing({ stage, U }) {
  const { ground } = stage, { info } = ground, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arrival = makeArrival(T, ground, [info.road, ...Object.values(info.lanes).map(({ line }) => line)], calm);
  Object.assign(U, arrival.uniforms, sheetUniforms(T), { uGlow: { value: new T.Vector3(.42, .70, 1.15) }, uDrawn: { value: 1 }, uSeen: { value: 0 } });

  const group = new T.Group(), ribbons = makeRibbons(U), eye = new T.Vector3(), pens = [];
  let dense = 1, complete = false, begun = false, flat = 1;
  group.name = 'drawing';

  /** Shows a finished table of lines. A pen draws them from now on, within so many seconds. parent: what they move with. seen, filled: see ribbons.js. */
  const show = (rows, parent, seconds, seen = SEEN.everywhere, filled = false) => {
    const mesh = ribbons.mesh(rows, seen, filled), pen = { drawn: calm ? 1 : 0, seconds, mesh };
    mesh.traverse(each => { each.onBeforeRender = () => { U.uDrawn.value = pen.drawn; U.uSeen.value = seen; each.material.uniformsNeedUpdate = true; }; });
    parent.add(mesh);
    mesh.updateMatrixWorld(true);
    pens.push(pen);
    return pen;
  };
  /** Lines that stand still, as they are seen from the road. They are not drawn while the hill is in front of them. */
  const showNear = table => { if (table.rows) { const { mesh } = show(table.done(), group, DRAW, SEEN.near); stage.sight.watch(mesh, mesh.userData.box); } };
  /** The same from the air. filled: trees. */
  const showFar = (table, filled) => { if (table.rows) show(table.done(), group, begun ? LATE : DRAW, SEEN.fromAir, filled); };

  const lettering = new LineTable();
  noteIsland(lettering, ground);
  show(planOf(new LineTable(), ground).done(), group, DRAW_PLAN);
  const notes = show(lettering.done(), group, WRITE);

  return {
    group, arrival,
    /**
     * Adds the lines of new meshes, see findLines. What stands still becomes one draw call. What moves keeps its own, and from the air it is too small to be seen.
     * From there each tree is a single outline. Those come now, because nobody should wait for the paint of the trees until the sheet is complete.
     */
    dress({ models, name, spots }) {
      const near = new LineTable(4096), far = new LineTable(4096), crowns = new LineTable(), tops = [], onSheet = name !== ISLETS;
      for (const mesh of models) {
        const { lines, moves } = mesh.userData;
        if (!lines) continue;
        mesh.userData.lines = null;
        if (moves || name === 'defender') { const own = new LineTable().append(lines.near).append(lines.drift); if (own.rows) show(own.done(), mesh, DRAW, SEEN.near); continue; }
        near.append(lines.near).append(withoutLow(lines.drift, ground));
        if (!onSheet) continue;
        const corners = mesh.geometry.attributes.position.array, snow = lines.snow.filter(({ index }) => !liesFlat(corners, index, ground));
        for (const rows of [lines.far, ...snow.map(({ rows }) => rows)]) far.append(rows);
        for (const body of [...lines.bodies, ...snow.map(({ foot }) => foot)]) drawFoot(far, corners, body, ground);
        if (lines.tops) tops.push(lines.tops);
      }
      drawHill(far, tops, ground);
      if (onSheet) drawCrowns(crowns, plantsOf({ name, spots }, ground, sunkIn(stage.known)));
      showNear(near);
      showFar(far);
      showFar(crowns, true);
    },
    /** Adds the lines of plants, as they are seen from the road: one draw call per list. copies: see drawPlant. */
    plant(copies) {
      const table = new LineTable(4096);
      for (const copy of copies) drawPlant(table, copy, info.road);
      showNear(table);
    },
    arrive: arrival.arrive,
    /** The visit begins: all lines are there at once, as in the drawing that the page has shown until now. Only the light takes its time. */
    finish() { complete = begun = true; },
    /** Call once per frame before the picture is drawn. Returns how many pieces of line are in it. */
    update(camera, dt) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      for (const pen of pens) pen.drawn = Math.min(Math.max(pen.drawn + (pen === notes && eye.y < HIGH ? -2 * dt : complete ? pen.seconds : dt) / pen.seconds, 0), 1);
      complete = false;
      notes.mesh.visible = notes.drawn > 0 && U.uView.value.x > U.uView.value.y;           // an upright sheet has no room for them
      if (begun) flat = calm ? 0 : Math.max(flat - dt / LIGHTS, 0);
      updateSheet(U, eye.y, U.uPx.value, flat);
      arrival.update(dt);
      return ribbons.update(eye, U.uPx.value, arrival, dense);
    },
    quality(level) { dense = [.55, .75, 1, 1][level]; },
    /** w, h: the size of the picture in real pixels. dpr: how many of them make one pixel of the page. */
    resize(w, h, dpr = 1) { U.uView.value.set(w, h); U.uDot.value = dpr; },
    dispose() { arrival.dispose(); ribbons.dispose(); },
  };
}
