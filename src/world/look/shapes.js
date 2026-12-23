// Fits a tight shape with four corners around every brush in an atlas. The graphics card then does not waste time on the empty rim of a stroke.
import * as T from 'three';
import { COLUMNS, ROWS } from './materials.js';

const WIDTH = 512, HEIGHT = 256, ENOUGH = .22;         // paint that is thinner than this is never drawn, see DAB in brushes.js

/** For vertex shaders. corner: turns a corner of the unit square (-.5 to .5) into a corner of brush n. flip: -1 mirrors the stroke. */
export const CORNER = /* glsl */`
uniform vec4 uShapes[${COLUMNS * ROWS * 2}];
vec2 corner(vec2 k, float n, float flip) {
  int i = int(n) * 2; vec4 ends = uShapes[i], rims = uShapes[i + 1]; bool second = k.x > 0., high = k.y * flip > 0.;
  return vec2(second ? ends.y : ends.x, flip * (second ? (high ? rims.w : rims.z) : (high ? rims.y : rims.x)));
}`;

/**
 * The straight line above all points that leaves the least room, as its height at both ends, x0 and x1. It stays inside the cell of the brush.
 * side: 1 for the upper rim of the paint, -1 for the lower one, which is looked at upside down.
 */
function rim(points, x0, x1, side) {
  const up = points.map(([x, y]) => [x, Math.min(side * y, .5)]), hull = [];
  for (const [x, y] of up) {
    while (hull.length > 1) { const [a, b] = hull[hull.length - 2], [c, d] = hull[hull.length - 1]; if ((c - a) * (y - b) >= (d - b) * (x - a)) hull.pop(); else break; }
    hull.push([x, y]);
  }
  // the edge of the hull above the middle, drawn out to both ends
  const i = Math.max(1, hull.findIndex(([x]) => x >= (x0 + x1) / 2)), [a, b] = hull[i - 1], [c, d] = hull[i] ?? hull[i - 1], slope = c > a ? (d - b) / (c - a) : 0;
  let left = b + (x0 - a) * slope, right = b + (x1 - a) * slope;
  // an end that leaves the cell is held at its border, and the other one goes up until nothing crosses the line again
  const needed = (x, end) => up.reduce((most, [p, q]) => ((p - x) / (end - x) > 1e-6 ? Math.max(most, .5 + (q - .5) * (end - x) / (p - x)) : most), -.5);
  if (left > .5) { left = .5; right = needed(x0, x1); } else if (right > .5) { right = .5; left = needed(x1, x0); }
  return [side * left, side * right];
}

/** Looks at the atlas once. Returns two vec4 per brush for `corner`. */
export function fitShapes(renderer, atlas) {
  const target = new T.WebGLRenderTarget(WIDTH, HEIGHT, { depthBuffer: false }), pixels = new Uint8Array(WIDTH * HEIGHT * 4), w = WIDTH / COLUMNS, h = HEIGHT / ROWS, shapes = [];
  const material = new T.ShaderMaterial({ uniforms: { uAtlas: { value: atlas } }, depthTest: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D uAtlas; varying vec2 vUv; void main() { gl_FragColor = texture2D(uAtlas, vUv).aaaa; }' });
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), material), before = renderer.getRenderTarget();
  sheet.frustumCulled = false;
  renderer.setRenderTarget(target);
  renderer.render(sheet, new T.Camera());
  renderer.readRenderTargetPixels(target, 0, 0, WIDTH, HEIGHT, pixels);
  renderer.setRenderTarget(before);
  for (const thing of [target, material, sheet.geometry]) thing.dispose();

  for (let n = 0; n < COLUMNS * ROWS; n++) {
    const low = [], high = [], paint = (x, y) => pixels[(((n / COLUMNS | 0) * h + y) * WIDTH + n % COLUMNS * w + x) * 4] > ENOUGH * 255;
    for (let x = 0; x < w; x++) {
      let a = 0, b = h - 1;
      while (a < h && !paint(x, a)) a++;
      while (b > a && !paint(x, b)) b--;
      if (a === h) continue;
      for (const edge of [x - .5, x + 1.5]) { low.push([edge / w - .5, (a - .5) / h - .5]); high.push([edge / w - .5, (b + 1.5) / h - .5]); }
    }
    if (!low.length) { shapes.push(new T.Vector4(-.5, .5, 0, 0), new T.Vector4(-.5, .5, -.5, .5)); continue; }
    const x0 = Math.max(low[0][0], -.5), x1 = Math.min(low[low.length - 1][0], .5), below = rim(low, x0, x1, -1), above = rim(high, x0, x1, 1);
    shapes.push(new T.Vector4(x0, x1, 0, 0), new T.Vector4(below[0], above[0], below[1], above[1]));
  }
  return shapes;
}
