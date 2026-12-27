// Lit windows: the brightest and thickest paint in the picture. A few dabs tell of a room: curtains, a lamp, a plant, or the candles of a Nordic winter.
import * as T from 'three';
import { RISEN } from './drawing/rise.js';
import { BRUSH, GLASS } from './materials.js';
import { dice, rgb } from './painter.js';

const WARM = ['#ffd878', '#ffc04a', '#ffe496', '#ffa638', '#ffcb60'], HONEY = ['#ffc55c', '#ffad3c', '#ffd588', '#ff9430', '#ffb94c'],
  NIGHT = ['#1f2c5c', '#27366e', '#1a2450', '#33427c'], LEAVES = ['#5f7f3c', '#8fa84e', '#a8b45a', '#4f7044'];
const CLOTH = [['#ffe4b4', '#ffcc8c'], ['#ff8f5a', '#e8663c'], ['#ffd9a0', '#f5b56a'], ['#f8dec4', '#ffc090']];
const WHITE = [255, 255, 255], NONE = [0, 0, 0], UP = Math.PI / 2, WINTER = -14;           // west of this x the lamps burn like honey

/** Paints all windows of a place. mesh: see windowsOf in ../place.js. Adds to `out`, in island coordinates. */
export function paintWindows(mesh, out) {
  const matrix = new T.Matrix4(), middle = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(), outward = new T.Vector3(), info = mesh.geometry.attributes.pane;
  for (let i = 0; i < mesh.instanceMatrix.count; i++) {
    mesh.getMatrixAt(i, matrix);
    matrix.extractBasis(right, up, outward);
    middle.setFromMatrixPosition(matrix);
    const width = right.length(), height = up.length(), seed = info.getX(i), power = info.getY(i), lit = power > .02, random = dice(Math.floor(seed * 1e9) + 1), normal = outward.normalize().toArray();
    right.divideScalar(width); up.divideScalar(height);

    /* x, y: -.5 to .5 across the pane. angle: 0 is sideways. */
    const dab = (x, y, angle, length, wide, brush, color, glow, lift) => {
      const place = middle.clone().addScaledVector(right, x * width).addScaledVector(up, y * height).addScaledVector(outward, .004),
        along = right.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle));
      out.add(place.toArray(), normal, along.toArray(), length, wide, brush + (random() * 4 | 0), lift, rgb(color), glow > 0 ? GLASS : 0, WHITE, 0, NONE, glow * power * 255, .02);
    };
    const pick = list => list[random() * list.length | 0], loose = () => random() - .5;
    if (!lit) {
      for (let k = 0; k < 5; k++) dab(-.4 + k * .2, loose() * .3, UP + loose() * .1, height * (.7 + .3 * random()), width * .26, BRUSH.long, pick(NIGHT), 0, .004);
      dab(-.15, .1, UP - .35, height * .7, width * .10, BRUSH.dry, '#7f95d8', 0, .008);
      continue;
    }
    // the room: warm paint, brightest around its lamp
    const warm = middle.x < WINTER ? HONEY : WARM, lamp = (seed - .5) * .4, columns = Math.max(3, Math.round(width / .17));
    for (let k = 0; k < 2; k++) for (let c = 0; c < columns; c++) {
      const x = -.5 + (c + .5) / columns, near = 1 - Math.min(1, Math.hypot(x - lamp, .15) * 1.7);
      dab(x, (k - .5) * .46 + loose() * .06, UP + loose() * .14, height * .58, width / columns * 1.25, BRUSH.loaded, pick(warm), .22 + .22 * near + .08 * random(), .003 + .002 * random());
    }
    const cloth = CLOTH[seed * 97 % 4 | 0];
    if (seed * 13 % 1 > .25) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) dab(side * (.47 - k * .055), .02 + loose() * .04, UP + side * k * .05, height * (.94 - k * .05),
        width * .085, BRUSH.long, cloth[k % 2], .16 + .05 * random(), .008 + k * .001);
    dab(lamp, .16, 0, Math.min(.20, width * .26), Math.min(.18, width * .24), BRUSH.drop, '#fff3c4', .80, .010);

    const story = seed * 57 % 1, sill = -.5;
    if (story < .42) for (let k = -3; k <= 3; k++) dab(k * .09, sill + .30 - Math.abs(k) * .055, 0, .045, .045, BRUSH.drop, '#fff6d0', .95, .014);
    else if (story < .75) {
      const x = .18 + loose() * .12;                   // slim leaves that fan out from a pot, with the light of the room behind them
      dab(x, sill + .07, 0, width * .12, height * .11, BRUSH.dab, '#b8643c', .22, .012);
      for (let k = -3; k <= 3; k++) dab(x + k * .026, sill + .20 - Math.abs(k) * .012, UP - k * .30 + loose() * .2, height * (.21 - .02 * Math.abs(k)),
        width * .05, BRUSH.flick, pick(LEAVES), .20 + .12 * random(), .014);
    }
  }
}

/** The panes under those strokes, all windows of the island as one mesh. take(mesh) moves the windows of a place over there. */
export function makePanes(kit, room = 1600) {
  const quad = new T.PlaneGeometry(1, 1), mesh = new T.InstancedMesh(quad, paneMaterial(kit), room), pane = new T.InstancedBufferAttribute(new Float32Array(room * 4), 4), matrix = new T.Matrix4();
  quad.setAttribute('pane', pane);
  mesh.name = 'panes';
  mesh.count = 0;
  mesh.frustumCulled = false;
  return {
    mesh,
    take(windows) {
      const from = windows.geometry.attributes.pane, count = Math.min(windows.count, room - mesh.count);
      for (let i = 0; i < count; i++) {
        windows.getMatrixAt(i, matrix);
        mesh.setMatrixAt(mesh.count, matrix);
        pane.copyAt(mesh.count++, from, i);
      }
      mesh.instanceMatrix.needsUpdate = pane.needsUpdate = true;
      windows.count -= count;                          // nothing is drawn twice
    },
    dispose() { quad.dispose(); mesh.material.dispose(); mesh.dispose(); },
  };
}

/** A warm or a dark pane. The water mirrors it too. */
const paneMaterial = ({ U, GLSL }) => new T.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`${GLSL.ARRIVED}${RISEN}
    uniform float uSheet; attribute vec4 pane; varying vec4 vPane; varying vec2 vUv; varying vec3 vP, vN;
    void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); w.xyz = risen(w.xyz, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix * instanceMatrix) * vec3(0., 0., 1.));
      /* on the sheet, a window that is only drawn lies on top of the lines around it, as on the page */
      vec3 e = (viewMatrix * w).xyz; float far = length(e); e *= 1. - uSheet * step(arrived(vP, .5), .5) * (.4 + .003 * far) / far;
      vPane = pane; vUv = uv; gl_Position = projectionMatrix * vec4(e, 1.); }`,
  fragmentShader: /* glsl */`${GLSL.LIT}${GLSL.PAPER}
    varying vec4 vPane; varying vec2 vUv; varying vec3 vP, vN;
    void main() {
      float d = length(vUv - vec2(.5 + (vPane.x - .5) * .4, .62));
      vec3 lit = mix(vec3(1.5, .86, .30), vec3(.95, .34, .08), smoothstep(.0, .75, d)) * (.55 + .55 * uLamp); lit = mix(vec3(.03, .045, .12), lit, power(vP));
      float here = step(.5, arrived(vP, .5));          // as long as it is only drawn, a lit window is a flat warm patch
      float shines = vPane.y * awake(vP) * mix(onSheet(vP), 1., max(here, 1. - uSheet));               // the islets are not on the sheet, and neither is their light
      gl_FragColor = vec4(mix(mix(paper(vP, vN, 0.), vec3(.03, .045, .12), here), mix(vec3(1., .571, .133), lit, here), shines), 1.);
    }`,
});
