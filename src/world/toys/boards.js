// Small boards with words or numbers that change: the points of three judges, the label on a parcel. They belong to a thing (see copies.js) and move with it.
import * as T from 'three';
import { boardShader } from '../panels.js';
import { FONTS } from '../signs.js';

const DENSE = 200;                                     // pixels per meter
const isShown = thing => { for (let one = thing; one; one = one.parent) if (!one.visible) return false; return true; };

/** stage, look, lamplight, add: see ../island.js. */
export function makeBoards({ stage, look, lamplight, add }) {
  const group = new T.Group(), all = [], sky = new T.Vector3(), lamp = new T.Vector3(), at = new T.Vector3();
  let fonts = null;
  group.name = 'boards of toys';
  add(group);

  /**
   * Hangs a board on a thing. It is w meters wide and h high, its middle is the origin of the thing, and it looks to the south of it (its +z).
   * draw(pen, w, h): paints it, with a 2D context, in pixels. glow: 0 like paper, 1 like a screen.
   * Returns { draw(fn) }: call it whenever something else should stand there. fn(pen, w, h).
   */
  function board(thing, { w, h, draw, glow = 0, dense = DENSE }) {
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * dense), height: Math.round(h * dense) }), pen = canvas.getContext('2d'), texture = new T.Texture(canvas);
    texture.flipY = false; texture.colorSpace = T.NoColorSpace; texture.anisotropy = 4;
    const uniforms = {
      uPicture: { value: texture }, uCut: { value: new T.Matrix3().set(1, 0, 0, 0, -1, 1, 0, 0, 1) }, uSize: { value: new T.Vector2(w, h) }, uLampHere: { value: new T.Vector3() }, uGlow: { value: glow }, uInk: { value: 0 },
    };
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), look.material(...boardShader, { uniforms }));
    mesh.name = 'board of a toy';
    mesh.userData = { shadow: false, moves: true };
    mesh.matrixAutoUpdate = mesh.frustumCulled = mesh.visible = false;
    group.add(mesh);
    const one = { thing, mesh, uniforms, lit: new T.Vector3(Infinity), paint: draw };
    const redraw = async fn => {
      one.paint = fn;
      await (fonts ??= Promise.all(FONTS.map(font => document.fonts.load(font))));
      if (one.paint !== fn) return;                    // something newer has come meanwhile
      fn(pen, canvas.width, canvas.height);
      texture.needsUpdate = true;
      one.ready = true;
    };
    redraw(draw).catch(() => {});
    all.push(one);
    return { draw: fn => { redraw(fn).catch(() => {}); } };
  }

  /** Call once for every picture, after everything has moved. */
  function update() {
    for (const { thing, mesh, uniforms, lit, ready } of all) {
      if (!(mesh.visible = !!ready && isShown(thing))) continue;
      thing.updateWorldMatrix(true, false);
      mesh.matrixWorld.copy(thing.matrixWorld);
      at.setFromMatrixPosition(thing.matrixWorld);
      if (lit.distanceTo(at) > .5) { lamplight(at.x, at.z, sky, lamp); uniforms.uLampHere.value.copy(lamp); lit.copy(at); }
    }
  }

  return { board, update };
}
