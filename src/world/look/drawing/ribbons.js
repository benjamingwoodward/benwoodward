// Draws lines as thin glowing ribbons that keep their width on the screen.
//
// Lines never add up: where two of them cross, the brighter one wins. So a far town with thousands of lines stays a drawing and does not
// turn into a white spot. Far away there are fewer of them (see `reach` in table.js), and they are finer and paler, as if there were air
// in between. From above they are the lines of the page: just as wide, just as bright, and at first without any glow (see sheet.js). Trees are
// filled there, so nothing shows through.
import * as T from 'three';
import { standStill } from '../../place.js';
import { PAINT_LAYER } from '../crowd.js';
import { FILL, FRAGMENT, SMALLER, VERTEX } from './pens.js';
import { KIND, ROW } from './table.js';

/** Where a table of lines is drawn. */
export const SEEN = { everywhere: 0, near: 1, fromAir: 2 };
const LEAST = .12;                                     // the lists never get shorter than this share of what they would be
const BARE = [48, 40, 32, 24, 16, 8];                  // meters around the eye: is any of this without lines, because all of it is painted?
const AWAY = 60, HANDFUL = .1;                         // meters, and the share of a list: so far away, a part of the island of which hardly anything is to be seen is not worth a draw call, see `few` below

/** uniforms: those of the look, with uLine and uPaper (colors), uPx (see table.js), uGlow, uDrawn (how far the pen is), uSeen (see SEEN), and those of sheet.js. */
export function makeRibbons(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
  }), inside = new T.ShaderMaterial({ uniforms, ...FILL, side: T.DoubleSide, transparent: true });
  const corners = new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 2, 0, 0]), 3), triangle = new T.BufferAttribute(new Uint16Array([0, 1, 2]), 1);
  const strip = new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3), index = new T.BufferAttribute(new Uint16Array([0, 1, 2, 2, 1, 3]), 1);
  const all = [], here = new T.Box3(), size = new T.Vector3(), eye = new T.Vector3();
  let tight = 1;                                       // how much shorter the lists have to be than `dense` alone would have them, so that they fit into the room there is
  const shapeOf = (position, index, buffer, boundingSphere) => {
    const geometry = Object.assign(new T.InstancedBufferGeometry(), { index, boundingSphere });
    geometry.setAttribute('position', position);
    ['from', 'to', 'line'].forEach((name, i) => geometry.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 4, i * 4)));
    return geometry;
  };

  return {
    inside,
    /** The lines of a finished table as one mesh, and that is one draw call. seen: see SEEN. filled: it holds trees, and their insides are one more call. */
    mesh(rows, seen = SEEN.everywhere, filled = false) {
      const buffer = new T.InstancedInterleavedBuffer(rows, ROW), reach = new Float32Array(buffer.count), box = new T.Box3(), point = new T.Vector3();
      buffer.onUpload(() => { buffer.array = null; });                                                    // `reach` is all that update() has to know of a line once the graphics card has it
      for (let i = 0; i < rows.length; i += ROW) {
        reach[i / ROW] = rows[i + 9];
        box.expandByPoint(point.fromArray(rows, i));
        if (rows[i + 10] % 8 !== KIND.note) box.expandByPoint(point.fromArray(rows, i + 4));
        else for (const [right, up] of [[rows[i + 3], rows[i + 4]], [rows[i + 5], rows[i + 6]]]) for (const way of [-1, 1]) box.expandByPoint(point.set(rows[i] + way * right, rows[i + 1] + up, rows[i + 2] + way * right));
      }
      const around = box.getBoundingSphere(new T.Sphere()), mesh = new T.Mesh(shapeOf(strip, index, buffer, around), material), parts = [mesh];
      if (filled) { const fill = new T.Mesh(shapeOf(corners, triangle, buffer, around), inside); fill.renderOrder = 2; mesh.add(fill); parts.push(fill); }
      Object.assign(mesh, { name: 'lines', renderOrder: 3, userData: { box } });
      mesh.traverse(each => { each.userData.shadow = false; each.layers.set(PAINT_LAYER); standStill(each); });         // not in the mirror of the water
      all.push({ mesh, parts, reach, box, seen });
      return mesh;
    },
    /**
     * Shortens every list to what this camera can see. px: uPx. arrival: skips what is painted already. dense: less than 1 for weak devices, but the sheet is always complete.
     * room: about so many rows at most, but not on the sheet. few: a list with fewer rows than that to show is left out from afar.
     * Things that the camera leaves out (see ../../sight.js) have no lines either. Returns the number of rows drawn.
     */
    update(camera, px, arrival, dense = 1, room = Infinity, few = 0) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      const bare = BARE.find(r => arrival.finished(here.setFromCenterAndSize(eye, size.setScalar(r * 2)))) ?? 0;
      const air = uniforms.uSheet.value, never = air >= 1 ? SEEN.near : air <= 0 ? SEEN.fromAir : -1, { x: w, y: h } = uniforms.uView.value, more = SMALLER * Math.max(h / w, 1);
      dense *= tight;
      let sum = 0;
      for (const { mesh: { parent, matrixWorld }, parts, reach, box, seen } of all) {
        const far = here.copy(box).applyMatrix4(matrixWorld).distanceToPoint(eye), least = Math.max(far, bare, .3) / px / (dense + (more - dense) * (seen === SEEN.near ? 0 : seen === SEEN.fromAir ? 1 : air));
        let low = 0, high = seen !== never && camera.layers.test(parent.layers) && !arrival.finished(here) ? reach.length : 0;
        while (low < high) { const middle = (low + high) >> 1; if (reach[middle] > least) low = middle + 1; else high = middle; }
        if (low < few && low < reach.length * HANDFUL && far > AWAY && air <= 0) low = 0;
        for (const { geometry, layers } of parts) {
          geometry.instanceCount = low;
          if (low) layers.set(PAINT_LAYER); else layers.disableAll();                                       // three.js would set up everything for an empty list as well, and most of them are empty
        }
        sum += low;
      }
      if (sum) tight += (Math.min(Math.max(tight * Math.sqrt(room / sum), LEAST), 1) - tight) * .15;                  // softly, so that no line comes and goes
      return sum;
    },
    dispose() { for (const one of [material, inside]) one.dispose(); for (const { parts } of all) for (const { geometry } of parts) geometry.dispose(); },
  };
}
