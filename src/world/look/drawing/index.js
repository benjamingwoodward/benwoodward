// The construction drawing of the island: fine glowing lines on ink blue paper. It is there before the paint comes, and it lies under it.
//
//   lines.js     finds the lines of a model, in the background worker, with faces.js, edges.js and neighbors.js
//   outlines.js  the same for the view from the air, with bodies.js, doubles.js, feet.js (where things meet the ground), hill.js and crowns.js (trees)
//   snow.js      which lines of snow are left out
//   table.js     how lines are stored                      ribbons.js   draws them, with the shaders in pens.js
//   plan.js      the lines on the ground: road, coast      contour.js   finds lines of equal height
//   notes.js     names, and north                           letters.js   the alphabet
//   grove.js     the plants beside the road                clouds.js    the outlines of their crowns
//   paper.js     what things are drawn on, as a shader     sheet.js     the same from the air: the sheet of the page
//   next.js      the next island, which is only a drawing
//   rise.js      how the island stands up from its plan
//   arrival.js   where the paint has arrived, for everybody. spread.js finds the way that it takes
import * as T from 'three';
import { plantsOf, sunkIn } from '../trees/planting.js';
import { makeArrival } from './arrival.js';
import { drawCrowns } from './crowns.js';
import { drawFoot } from './feet.js';
import { drawPlant } from './grove.js';
import { drawHill } from './hill.js';
import { makeNext } from './next.js';
import { noteIsland } from './notes.js';
import { makeRibbons, SEEN } from './ribbons.js';
import { makeRise } from './rise.js';
import { HIGH, LOW, sheetUniforms, updateSheet } from './sheet.js';
import { liesFlat, withoutLow } from './snow.js';
import { LineTable } from './table.js';

const DRAW = 1.8, DRAW_PLAN = 4, WRITE = 4;            // seconds in which the lines of a place draw themselves, those on the ground, and in which the notes are written
const LATE = .3;                                       // seconds in which a place gets its lines on the sheet, when it comes after the visit has begun. Its windows are lit at once
const PLAN = [800, 90];                                 // the plan is shown in several parts: one with more pieces of line than that is divided again, as long as it is so many meters wide
const PAUSE = 4;                                       // milliseconds that a picture may wait for lines which nobody can see yet
const LIGHTS = 3;                                      // seconds until the drawing glows, after it has taken the place of the one on the page
const ROOM = [12000, 18000, 60000, Infinity];          // about so many pieces of line at most, by quality level
const FEW = [40, 40, 0, 0];                            // a list with fewer of them than that to show is not worth a draw call of its own, see ribbons.js
const HALO = [.4, .4, 1, 1];                           // how far the glow of a line reaches, by quality level. Most of the pixels of a line are glow

/** Where `other` is, for somebody who moves with `mesh`: a matrix. */
function seenFrom(mesh, other) {
  for (const each of [mesh, other]) each.updateWorldMatrix(true, false);
  return mesh.matrixWorld.clone().invert().multiply(other.matrixWorld);
}

/** kit: { stage, U }, see ../index.js. Call it before any shader is translated, because it adds uniforms that all of them share. */
export function makeDrawing({ stage, U }) {
  const { ground } = stage, { info } = ground, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arrival = makeArrival(T, ground.survey.cells, info.road, calm, info.size);
  Object.assign(U, arrival.uniforms, sheetUniforms(T), { uGlow: { value: new T.Vector3(.42, .70, 1.15) }, uDrawn: { value: 1 }, uSeen: { value: 0 }, uHalo: { value: 1 }, uStands: { value: 0 } });
  const rise = makeRise(U, calm);

  const group = new T.Group(), ribbons = makeRibbons(U), next = makeNext(stage, U, calm), pens = [];
  let dense = 1, room = Infinity, few = 0, complete = false, begun = false, flat = 1;
  let early = new LineTable(4096);                     // all lines of the landscape, until the visit begins
  const work = [];                                     // the small steps in which lists are made of them
  group.name = 'drawing';
  group.add(next.mesh);

  /** Shows a finished table of lines. A pen draws them from now on, within so many seconds. parent: what they move with. seen, filled: see ribbons.js. stands: 0 for lines on the ground, 1 for those of things, 2 for trees, see rise.js. */
  const show = (rows, parent, seconds, seen = SEEN.everywhere, filled = false, stands = filled ? 2 : 1) => {
    const mesh = ribbons.mesh(rows, seen, filled), pen = { drawn: calm ? 1 : 0, seconds, mesh };
    mesh.traverse(each => { each.onBeforeRender = () => { U.uDrawn.value = pen.drawn; U.uSeen.value = seen; U.uStands.value = stands; each.material.uniformsNeedUpdate = true; }; });
    parent.add(mesh);
    mesh.updateMatrixWorld(true);
    pens.push(pen);
    return pen;
  };
  /**
   * Lines that stand still, as they are seen from the road. They become several lists, each for a part of the island. So a part can be left out while it is
   * behind the driver, behind the hill or painted already. Every step divides some of the rows again, or shows them with one draw call. some: their numbers.
   * drawn: 1 if the lines are there at once, 0 if the pen draws them.
   */
  const divide = (table, drawn, some = table.numbers()) => {
    const halves = table.halves(some);
    if (halves) { for (const half of halves) work.push(() => divide(table, drawn, half)); return; }
    const pen = show(table.done(some), group, DRAW, SEEN.near);
    pen.drawn ||= drawn;
    stage.sight.watch(pen.mesh, pen.mesh.userData.box);
  };
  /** Nobody sees them from the air. So they are only collected until the visit begins, because all places together need fewer draw calls than each of them alone. */
  const showNear = table => { if (early) early.append(table.filled); else if (table.rows) work.push(() => divide(table, 0)); };
  /** The same from the air. filled: trees. */
  const showFar = (table, filled) => { if (table.rows) show(table.done(), group, begun ? LATE : DRAW, SEEN.fromAir, filled); };

  const lettering = new LineTable();
  noteIsland(lettering);
  // The plan is one drawing, but in several parts. On the road most of it lies behind the driver, or is painted already.
  const plan = new LineTable().append(ground.survey.plan);
  for (const some of plan.parts(...PLAN)) show(plan.done(some), group, DRAW_PLAN, SEEN.everywhere, false, 0);
  const notes = show(lettering.done(), group, WRITE, SEEN.everywhere, false, 0);

  return {
    group, arrival, rise, inside: ribbons.inside, next: next.begin,
    /**
     * Adds the lines of new meshes, see findLines. What moves keeps its own ones while it is near. From afar a place is one shape with everything at rest
     * (see ../../afar.js), and one list has the lines of all that could move. From the air it is too small to be seen.
     * From there each tree is a single outline. Those come now, because nobody should wait for the paint of the trees until the sheet is complete.
     */
    dress({ models, name, spots }) {
      const near = new LineTable(4096), rest = new LineTable(), far = new LineTable(4096), crowns = new LineTable(), tops = [];
      const joined = models.find(({ userData }) => userData.afar);
      for (const mesh of models) {
        const { lines, moves } = mesh.userData;
        if (!lines) continue;
        mesh.userData.lines = null;
        if (moves || name === 'defender') {
          const own = new LineTable().append(lines.near).append(lines.drift).done();
          if (own.length) show(own, mesh, DRAW, SEEN.near);
          if (joined && !mesh.userData.acts) rest.appendAt(own, seenFrom(joined, mesh).elements);
          continue;
        }
        near.append(lines.near).append(withoutLow(lines.drift, ground));
        const corners = mesh.geometry.attributes.position.array, snow = lines.snow.filter(({ index }) => !liesFlat(corners, index, ground));
        for (const rows of [lines.far, ...snow.map(({ rows }) => rows)]) far.append(rows);
        for (const body of [...lines.bodies, ...snow.map(({ foot }) => foot)]) drawFoot(far, corners, body, ground);
        if (lines.tops) tops.push(lines.tops);
      }
      if (joined && rest.rows) show(rest.done(), joined, DRAW, SEEN.near);
      drawHill(far, tops, ground);
      drawCrowns(crowns, plantsOf({ name, spots }, ground, sunkIn(stage.known)));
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
      const high = stage.aloft();                                                           // not above the sea: the end of the road is higher up than the sheet begins
      if (early && (begun || high < HIGH)) { const all = early; early = null; work.push(() => divide(all, 1)); }
      const most = high < LOW ? Infinity : begun ? 3 * PAUSE : PAUSE;                     // a flight that begins right now cannot stand still for all of it
      for (const start = performance.now(); work.length && performance.now() - start < most;) work.shift()();
      for (const pen of pens) pen.drawn = Math.min(Math.max(pen.drawn + (pen === notes && high < HIGH ? -2 * dt : complete ? pen.seconds : dt) / pen.seconds, 0), 1);
      complete = false;
      notes.mesh.visible = notes.drawn > 0 && U.uView.value.x > U.uView.value.y;           // an upright sheet has no room for them
      if (begun) flat = calm ? 0 : Math.max(flat - dt / LIGHTS, 0);
      updateSheet(U, high, U.uPx.value, flat);
      arrival.update(dt); next.update(dt); rise.update(dt);
      return ribbons.update(camera, U.uPx.value, arrival, dense, room, few);
    },
    quality(level) { dense = [.36, .5, .9, 1][level]; room = ROOM[level]; few = FEW[level]; U.uHalo.value = HALO[level]; },
    /** w, h: the size of the picture in real pixels. dpr: how many of them make one pixel of the page. */
    resize(w, h, dpr = 1) { U.uView.value.set(w, h); U.uDot.value = dpr; },
    dispose() { for (const thing of [arrival, ribbons, next]) thing.dispose(); },
  };
}
