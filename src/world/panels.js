// Hangs up the signs of the island: photos, words and screens, see signs.js. Each loads when the car comes near.
// Its middle is always sharp, because it should be read. Only the edge ends in ragged strokes, so that it belongs into any look.
import * as T from 'three';
import { download } from './download.js';
import { FINE_LAYER } from './place.js';
import { FONTS, GROUND, signFor, swing } from './signs.js';

const NEAR = 50;                                       // meters between the car and a sign when it begins to load
const LIVELY = 24, OFTEN = .08;                        // up to here signs may move, unless they have a reach of their own, and this many seconds lie between two of their pictures
const SHARP = 330, PLAIN = 220, LEAST = 130;           // pixels per meter, on computers, on phones, and where memory is short
const COARSER = .85;                                   // nobody sees that a photo has a little less than that
const seenUpTo = ({ w, h }) => Math.max(NEAR * 1.3, 32 * Math.max(w, h));              // meters, larger signs from farther away. From twice as far the graphics card gets their room back
const FULL = 6;                                        // light that counts as full in the baked models

const vertexShader = /* glsl */`
varying vec3 vP, vN; varying vec2 vU;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;

const fragmentShader = /* glsl */`
uniform sampler2D uPicture; uniform mat3 uCut; uniform vec2 uSize; uniform vec3 uLampHere; uniform float uGlow, uInk, uScreen; varying vec3 vP, vN; varying vec2 vU;
void main() {
  /* strokes 4 cm wide run across the picture. Each ends a little sooner or later than its neighbor, and arrives at its own moment */
  vec2 m = vU * uSize, rest = min(m, uSize - m); float row = floor(m.y / .04 + .35 * noise(vec2(m.x * 3., m.y * 9.))), side = step(.5, vU.x), r = hash(vec2(row, uSize.x + side));
  if (uInk + uScreen < .5 && (rest.x < .055 * r * r || rest.y < .02 * noise(vec2(m.x * 14., side)))) discard;
  if (arrived(vP, hash(vec2(row, 7.))) < .5) discard;
  vec3 q = uCut * vec3(vU, 1.), c = texture2D(uPicture, q.xy / q.z).rgb;
  if (uInk > .5) { if (dot(c, vec3(.333)) > .60) discard; c = vec3(.17, .20, .31); }
  vec3 a = toLinear(c), N = normalize(vN);
  /* a screen shines by itself, also when nothing else has power, and hardly shows what falls on it */
  put(uScreen > .5 ? fogged(mixed(a, vP, N, vec3(.5), uLampHere * .3, sunAt(vP, N), 0.) + glowing(a, uGlow), vP) : lit(a, vP, N, vec3(.9), uLampHere, uGlow), 1.);
}`;

/** How the picture of a sign is drawn. */
const boardShader = [vertexShader, fragmentShader];

/** The matrix that turns places on a face (0 to 1) into places in a picture, so that its corners land on the given four: upper left, upper right, lower right, lower left. */
function cutOut([[ax, ay], [bx, by], [cx, cy], [dx, dy]]) {
  const ex = bx - cx, fx = dx - cx, gx = ax - bx + cx - dx, ey = by - cy, fy = dy - cy, gy = ay - by + cy - dy;
  const det = ex * fy - fx * ey, u = (gx * fy - fx * gy) / det, v = (ex * gy - gx * ey) / det;
  const square = new T.Matrix3().set(bx - ax + u * bx, dx - ax + v * dx, ax, by - ay + u * by, dy - ay + v * dy, ay, u, v, 1);
  return square.multiply(new T.Matrix3().set(1, 0, 0, 0, -1, 1, 0, 0, 1));          // pictures count from the top, faces from the bottom
}

/** The largest part of a picture that has the shape of the face. Portraits lose more at the bottom than at the top. */
function crop(picture, face) {
  const w = Math.min(face / picture, 1), h = Math.min(picture / face, 1), x = (1 - w) / 2, y = (1 - h) * .3;
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
}

/** Light from the lamps of a place on a point that faces n, computed and stored as in art/bake.py. */
function lampsOn(point, n, lamps) {
  const sum = [0, 0, 0], way = new T.Vector3();
  for (const { p, r, c, power, down } of lamps) {
    const far = way.copy(p).sub(point).length();
    if (far > r) continue;
    way.divideScalar(far);
    const light = 2.1 * power * Math.max(way.dot(n) * .92 + .08, 0) / (far * far + .35) * (1 - (far / r) ** 4) ** 2 * (down ? Math.min(Math.max(way.y * 1.15 + .12, 0), 1) : 1);
    c.forEach((v, k) => { sum[k] += v * light; });
  }
  return new T.Vector3(...sum.map(v => Math.sqrt(Math.min(v / FULL, 1))));
}

/** The next larger size takes four times the room, so a photo may be a little coarser than the sign that shows it. */
async function loadPhoto({ srcset }, pixels) {
  const sizes = srcset.split(', ').map(one => one.split(' ')).map(([url, width]) => [url, parseInt(width)]);
  const [url] = sizes.find(([, width]) => width >= pixels * COARSER) ?? sizes.at(-1);
  return createImageBitmap(await download(url, answer => answer.blob()));                   // unpacked in the background
}

/** stage, look: see stage.js and view.js. */
export function makePanels({ stage, look, phone, frugal }) {
  const list = [], now = { time: 0, since: 0, s: 0, age: 0, shaking: 0, touch: matchMedia('(pointer: coarse)').matches }, density = frugal ? LEAST : phone ? PLAIN : SHARP, point = new T.Vector3();
  let next = 0, soon = null;                           // soon: where the camera will come before the car does
  const paint = uniforms => look.material(vertexShader, fragmentShader, { uniforms });
  stage.renderer.compileAsync(new T.Mesh(new T.PlaneGeometry(), paint()), stage.camera, look.scene).catch(() => {});       // no picture should have to wait for it later

  const add = ({ place, panels }) => {
    for (const panel of panels) {
      const sign = panel.sign ?? signFor(place.name, panel.id);
      if (sign) list.push({ sign, panel, place, moves: place.alone, asked: false, mesh: null, since: 0, shown: null });
    }
  };
  stage.places.forEach(place => add({ place, panels: place.panels }));
  stage.on('place', add);

  function hang(one, picture, corners) {
    const { sign, panel, place } = one, { w, h, node, matrix, p } = panel, texture = new T.Texture(picture), n = new T.Vector3().setFromMatrixColumn(matrix, 2).normalize();
    texture.flipY = false; texture.colorSpace = T.NoColorSpace; texture.anisotropy = 8; texture.needsUpdate = true;
    const mesh = one.mesh = new T.Mesh(new T.PlaneGeometry(w, h), paint({
      uPicture: { value: texture }, uCut: { value: cutOut(corners) }, uSize: { value: new T.Vector2(w, h) }, uLampHere: { value: lampsOn(p, n, place.lamps) }, uGlow: { value: sign.glow ?? 0 }, uInk: { value: sign.ink ? 1 : 0 }, uScreen: { value: sign.screen ? 1 : 0 },
    }));
    mesh.name = `sign ${panel.id}`;
    mesh.userData.shadow = false;
    mesh.layers.set(FINE_LAYER);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(place.nodes[node].userData.rest ?? place.nodes[node].matrixWorld).invert().multiply(matrix);
    place.nodes[node].add(mesh);
    mesh.updateMatrixWorld(true);
    if (!one.moves) stage.sight.watch(mesh, new T.Box3().setFromObject(mesh), seenUpTo(panel));
    return texture;
  }

  /** Resolves with the picture of the sign, as soon as it hangs. */
  async function open(one) {
    one.asked = true;
    const { sign, panel: { w, h } } = one, whole = [[0, 0], [1, 0], [1, 1], [0, 1]];
    if (sign.photo) {
      const { photo, corners } = sign, share = corners ? corners[1][0] - corners[0][0] : 1;
      const picture = await loadPhoto(photo, Math.min(w / share, 3) * density);
      const texture = hang(one, picture, corners ?? crop(photo.width / photo.height, w / h));
      texture.onUpdate = () => { texture.onUpdate = null; texture.source.data = null; picture.close(); };          // now the graphics card has it
      return one.texture = texture;
    }
    await Promise.all(FONTS.map(font => document.fonts.load(font)));
    // A laptop seen from a hand's length fills much more of the frame
    // than an outdoor sign. Keep its text legible even on a phone.
    const fine = sign.closeUp ? (frugal ? 480 : 800) / w
      : sign.pixels ? Math.min(sign.pixels * density / SHARP / w, density) : density;
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * fine), height: Math.round(h * fine) });
    one.pen = canvas.getContext('2d');
    redraw(one);
    return one.texture = hang(one, canvas, whole);
  }

  /** Nobody can see it from here. When the car comes back, it hangs there again: the browser has kept its file. */
  function takeDown(one) {
    const { mesh, texture } = one;
    stage.sight.forget(mesh);
    mesh.removeFromParent();
    for (const thing of [mesh.geometry, mesh.material, texture]) thing.dispose();
    if (one.pen) one.pen.canvas.width = one.pen.canvas.height = 0;                             // Safari keeps the memory of a canvas for a while
    Object.assign(one, { asked: false, mesh: null, texture: null, pen: null, shown: null });
  }

  function redraw(one) {
    const { pen, guest } = one, sign = guest ? { ...one.sign, ...guest } : one.sign, shown = sign.show(now);
    if (shown === one.shown) return;
    one.shown = shown;
    sign.draw(pen, pen.canvas.width, pen.canvas.height, shown);
    if (one.texture) one.texture.needsUpdate = true;
  }

  return {
    add,
    /** The signs up to `reach` meters around this place load as well, because somebody will see them before the car is there. */
    expect({ x, z }, reach) { soon = { x, z, reach }; },
    /** For toys: a board with words shows something else for a while. guest: { show(now), draw(pen, w, h, shown) } as in signs.js, what is missing there stays as it is. Null: everything as usual. */
    borrow(place, id, guest) { for (const one of list) if (one.place.name === place && one.panel.id === id) Object.assign(one, { guest, shown: null }); },
    /** A cut can also be a seek in a paused film. Refresh counters before
     *  drawing the new frame, even if no simulation time has passed. */
    update(dt, car, s, age, cut = false) {
      Object.assign(now, { s, age, time: now.time + dt, shaking: Math.min(Math.abs(car.speed) / 9, 1) + GROUND.shock });
      GROUND.swing = swing(now.time, now.shaking);
      if (!cut && (next -= dt) > 0) return;
      next = OFTEN;
      for (const one of list) {
        const far = one.moves ? 0 : point.copy(one.panel.p).distanceTo(car);
        const early = !!soon && !one.moves && Math.hypot(point.x - soon.x, point.z - soon.z) < soon.reach;
        // it goes to the graphics card now, and not in the middle of a flight. If a file does not come, the board stays empty
        if ((far < NEAR || early) && !one.asked) open(one).then(texture => stage.renderer.initTexture(texture)).catch(() => {});
        if (one.texture && far > 2 * seenUpTo(one.panel) && !early && !one.guest) takeDown(one);
        const lively = !!one.guest || far < (one.sign.reach ?? LIVELY);
        one.since = lively ? one.since + OFTEN : 0;
        now.since = one.since;
        if (one.pen && lively) redraw(one);
      }
    },
  };
}
