// A sheet of graph paper, as large as a room, and what it folds itself into: a boat around a car, and a plane below it. It is folded anew for every picture.
// Everything on the island began with a drawing on graph paper. This is that sheet, and now it carries a whole car.
import * as T from 'three';
import { smooth } from '../places/motion.js';

export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, low = 0, high = 1) => Math.min(Math.max(v, low), high), DEGREE = Math.PI / 180, SIDES = [-1, 1];

// ---------------------------------------------------------------- the sheet and what becomes of it, in meters

export const WIDE = 3, LONG = 4;                       // half its size
const FLOOR = 1.05, STRAIGHT = 1.75, WALL = 1.2;       // the boat: half the width of its floor, half the length of its straight part, and how high its sides reach before their edge is folded over
export const BOW = 4.2;                                // from its middle to its tip

// ---------------------------------------------------------------- what is drawn on it

/** A child has drawn this, and wrote beside it whether it works. The lines are the same as on the giant sheet beside the road, see DRAWING in art/first/places/child.py: strokes, and points of a photo. */
const LINES = {
  machine: [
    '594,0 443,2 360,10 303,21 154,81 120,101 87,128 47,174 20,217 0,299 13,377 34,447 44,465 67,489', '609,75 570,72 441,30 360,37 311,50 240,81 196,113 120,194 101,228 120,226',
    '594,85 519,75 439,44 378,51 320,65 253,92 230,123 224,145 224,233 236,279 422,287 551,287 587,280 595,273 600,258 584,86', '215,302 613,297 626,293 637,281 646,246',
    '215,302 203,309 198,324 202,339 216,354 216,386 234,419 232,442 243,480 231,522', '111,501 213,525', '122,221 152,288 185,342 231,435', '124,492 201,457 231,435',
    '13,271 17,298 124,492', '13,271 119,225', '106,266 117,283 78,297', '95,316 96,319', '140,306 127,311 134,327 131,333 120,336 105,331', '164,342 144,365 169,360',
  ],
  volts: ['0,46 54,54 34,112 13,147', '90,130 86,140', '165,44 142,49 123,61 130,70 162,80 172,92 160,112 147,120 132,123', '226,47 274,130 318,40 329,22 350,0'],
  warning: [
    '102,1 130,33 190,130 199,149 203,166 203,173 198,178 177,182 146,182 11,174 2,168 0,160 4,146 73,21 88,4 95,0 102,1',
    '93,25 106,36 138,97 174,146 178,156 174,163 131,167 91,167 59,162 34,164 19,159 20,151 67,65 83,29 87,25 93,25',
    '90,71 85,111 87,124 92,136 102,139 107,136 111,125 113,106 110,86 102,68 96,66 90,71', '88,163 93,153 99,150 108,155 113,165',
  ],
  prob: [
    '0,33 6,47 14,59', '0,33 6,24 11,25 15,28 17,35 16,39 10,44 6,41', '21,18 32,39', '23,22 27,12 34,7', '43,11 36,16 35,23 38,26 45,28 51,23 52,19 50,13 43,11',
    '48,0 65,33', '59,19 66,15 70,17 73,21 74,26 73,30 65,33', '33,70 41,71 49,80',
  ],
  not: ['0,39 0,29 1,24 7,23 14,30', '28,18 22,21 21,25 23,32 31,33 35,31 38,25 36,19 28,18', '37,2 57,27', '38,15 56,0'],
};
/** Its middle on the sheet, how it is turned, in quarters to the right, and how wide it is, in meters. When the sheet is a boat, its edges are folded over its sides, so these words can be read from outside. */
const DRAWN = [
  ['machine', -1.2, 2.55, -.07, 2.1], ['volts', 1.3, 2.1, .04, 1.7], ['warning', 1.45, 3.15, .03, .8], ['volts', -1.7, -2.9, .1, 1.6],
  ['prob', -2.62, -.44, 1, 1], ['not', -2.62, .62, 1, .78], ['prob', 2.62, .44, -1, 1], ['not', 2.62, -.62, -1, .78],
];
const FINE = 80, LINE = .06;                           // pixels for each meter, and how thick the lines are, in meters

/** The whole drawing, white on black. */
export function drawing() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 2 * WIDE * FINE, height: 2 * LONG * FINE }), pen = canvas.getContext('2d');
  pen.fillRect(0, 0, canvas.width, canvas.height);
  Object.assign(pen, { strokeStyle: '#fff', lineCap: 'round', lineJoin: 'round', lineWidth: LINE * FINE });
  for (const [name, u, v, turned, wide] of DRAWN) {
    const strokes = LINES[name].map(stroke => stroke.split(' ').map(point => point.split(',').map(Number)));
    const [w, h] = [0, 1].map(k => Math.max(...strokes.flat().map(point => point[k]))), scale = wide * FINE / w;
    pen.setTransform(1, 0, 0, 1, (u + WIDE) * FINE, (v + LONG) * FINE);
    pen.rotate(turned * Math.PI / 2);
    for (const stroke of strokes) {
      pen.beginPath();
      for (const [x, y] of stroke) pen.lineTo((x - w / 2) * scale, (y - h / 2) * scale);
      pen.stroke();
    }
  }
  return Object.assign(new T.CanvasTexture(canvas), { flipY: false, anisotropy: 4 });
}

// ---------------------------------------------------------------- paper

/** What is not paper lies on the sheet too, but far beside it: the wake here, and the parts of the ice in ice.js. */
const FOAMS = 100;

/** uSheetNear: it comes so many meters closer to the eye than it is, so that the strokes of the water do not cover it while it lies on them. */
const VERTEX = /* glsl */`
attribute vec2 aSheet; uniform float uSheetNear; varying vec3 vP, vN; varying vec2 vSheet;
void main() {
  vP = position; vN = normal; vSheet = aSheet;
  vec4 seen = viewMatrix * vec4(position, 1.), closer = projectionMatrix * (seen * vec4(vec3(1. - (aSheet.x > 50. ? .6 : uSheetNear) / length(seen.xyz)), 1.));
  gl_Position = projectionMatrix * seen; gl_Position.z = closer.z / closer.w * gl_Position.w;
}`;

/** uSheetSea: how high the water is that it swims on. uSheetWet: how far that has crept up, in meters. uSheetTurn: 1, or -1 when what was in front is behind now, so that the drawing stays where it is. */
export const PAPER = /* glsl */`
uniform vec3 uLampHere; uniform float uSheetWet, uSheetSea, uSheetTurn; uniform sampler2D uSheetInk; varying vec3 vP, vN; varying vec2 vSheet;
/* How much of this point is covered by the lines of the squares. Lines that are thinner than a pixel get paler instead. */
float squares(vec2 at) {
  vec2 one = max(fwidth(at), 1e-4), line = vec2(.075), wide = clamp(line, one, vec2(.5)), away = abs(fract(at - .5) - .5) * 2.;
  vec2 ink = smoothstep(wide + one * 1.5, wide - one * 1.5, away) * line / wide;
  return max(ink.x, ink.y);
}
/* The wake: short dabs of white like those of the sea. There are fewer and fewer of them as it gets older. across: 0 to 1. */
void foam(float across, float along, float old) {
  float row = floor(across * 4.), cell; vec2 q = vec2(along / mix(.55, 1.05, hash(vec2(row, 3.))) + hash(vec2(row, 7.)) * 3., fract(across * 4.));
  cell = floor(q.x); q.x = fract(q.x);
  float own = hash(vec2(cell, row)), size = mix(.45, .95, hash(vec2(row, cell))), edge = .16 * (noise(vec2(along * 6., across * 13.)) - .5), aside = .3 * (hash(vec2(cell, row + 9.)) - .5);
  if (own < .25 + .8 * old || abs(q.x - .5) + edge > size / 2. || abs(q.y - .5 + aside) + edge > .40 - .20 * old) discard;
  put(lit(toLinear(mix(vec3(1.), vec3(.74, .86, .96), .8 * hash(vec2(cell, row + 5.)))), vP, vec3(0., 1., 0.), vec3(.95), uLampHere, 0.), 1.);
}
void main() {
  if (vSheet.x > 50.) { foam(vSheet.x - ${FOAMS}., vSheet.y, vN.x); return; }
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
  float brush = noise(vSheet * vec2(2.2, 9.)) * .6 + noise(vSheet * vec2(14., 3.)) * .4, drawn = texture2D(uSheetInk, vSheet * uSheetTurn / vec2(6., 8.) + .5).r;
  vec3 c = mix(vec3(.985, .965, .915), vec3(1., .99, .96), brush);
  c = mix(c, vec3(.60, .74, .90), .85 * squares(vSheet / .3 + .02 * noise(vSheet * 1.7)));
  if (gl_FrontFacing) c = mix(c, vec3(.17, .20, .33), smoothstep(.25, .6, drawn) * (.82 + .18 * brush));
  c *= mix(vec3(1.), vec3(.66, .76, .86), smoothstep(.07, -.07, vP.y - uSheetSea - uSheetWet - .05 * noise(vSheet * 2.3)));
  vec3 front = lit(toLinear(c), vP, N, vec3(.95), uLampHere, 0.), through = lit(toLinear(c * vec3(1., .95, .86)), vP, -N, vec3(.95), uLampHere, 0.);
  put(max(front, through * .82), 1.);
}`;

/** Something that is folded anew for every picture, and drawn at once. most: how many pieces between three corners it has at most. */
export function makeFolds({ look, stage, put, lamplight }, { name, most, fragment, uniforms, ...options }) {
  const [position, normal, sheet] = [3, 3, 2].map(size => new T.BufferAttribute(new Float32Array(most * 3 * size), size).setUsage(T.DynamicDrawUsage));
  const shape = new T.BufferGeometry().setAttribute('position', position).setAttribute('normal', normal).setAttribute('aSheet', sheet);
  const values = { uLampHere: { value: new T.Vector3() }, uSheetNear: { value: 0 }, uSheetSea: { value: 0 }, ...uniforms }, mesh = new T.Mesh(shape, look.material(VERTEX, fragment, { uniforms: values, side: T.DoubleSide, ...options }));
  const corners = [0, 1, 2].map(() => new T.Vector3()), along = new T.Vector3(), across = new T.Vector3(), sky = new T.Vector3();
  shape.boundingSphere = new T.Sphere(new T.Vector3(), 30);
  mesh.name = name;
  mesh.userData.moves = true;
  mesh.frustumCulled = mesh.visible = false;
  put(mesh);
  stage.renderer.compileAsync(mesh, stage.camera, look.scene).catch(() => {});                              // no picture should have to wait for it later
  let count = 0;
  return {
    mesh, uniforms: values,
    begin() { count = 0; },
    /** Puts pieces where the matrix says. Each is a list of three corners: [x, y, z, u, v], where it is, and where it lies on the sheet, in meters. */
    add(faces, matrix) {
      for (const [a, b, c] of faces) {
        if (count === most) return;
        const face = (b[3] - a[3]) * (c[4] - a[4]) < (c[3] - a[3]) * (b[4] - a[4]) ? [a, b, c] : [a, c, b];              // its front is the side that has been drawn on
        face.forEach(([x, y, z], i) => corners[i].set(x, y, z).applyMatrix4(matrix));
        along.subVectors(corners[1], corners[0]); across.subVectors(corners[2], corners[0]); along.cross(across).normalize();
        corners.forEach(({ x, y, z }, i) => {
          const at = count * 3 + i;
          position.setXYZ(at, x, y, z); normal.setXYZ(at, along.x, along.y, along.z); sheet.setXY(at, face[i][3], face[i][4]);
        });
        count++;
      }
    },
    /** One line of the wake. points: { x, z, ox, oz, wide, far, old }, where its middle is, which way leads across it, how wide it is, how many meters it is long up to there, and its age, from 0 to 1. */
    trail(points) {
      const set = (at, { x, z, ox, oz, wide, far, old }, side) => {
        position.setXYZ(at, x + ox * wide * side, values.uSheetSea.value + .06, z + oz * wide * side); normal.setXYZ(at, old, 1, 0); sheet.setXY(at, FOAMS + (1 + side) / 2, far);
      };
      for (let i = 1; i < points.length && count < most - 1; i++, count += 2) {
        [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]].forEach(([next, side], k) => set(count * 3 + k, points[i - 1 + next], side));
      }
    },
    /** That was all. x, y, z: about where it is. */
    end({ x, y, z }) {
      shape.setDrawRange(0, count * 3);
      shape.boundingSphere.center.set(x, y, z);
      for (const one of [position, normal, sheet]) one.needsUpdate = true;
      lamplight(x, z, sky, values.uLampHere.value);
      mesh.visible = count > 0;
    },
  };
}

// ---------------------------------------------------------------- folds

export const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/**
 * The sheet on its way to a boat. left, right, bow, stern: 0 lies flat, 1 is folded. droop: radians that its edges hang down, as long as they are flat.
 * Its middle is the origin, the bow looks to -z.
 */
export function boatOf({ left, right, bow, stern, droop = 0 }) {
  const faces = [], rim = FLOOR + WALL, wing = WIDE - rim, down = Math.sin(droop), flat = Math.cos(droop), far = LONG - STRAIGHT, keel = 1.3;
  const ends = SIDES.map(end => {
    const t = end < 0 ? bow : stern;
    const K = [...between([0, -keel * down, end * (STRAIGHT + keel * flat)], [0, .12, end * 2.95], t), 0, end * (STRAIGHT + keel)];
    const E = [...between([0, -far * down, end * (STRAIGHT + far * flat)], [0, .36, end * 2.2], t), 0, end * LONG];
    return { end, t, K, E };
  });
  const walls = SIDES.map(side => {
    const t = side < 0 ? left : right, leans = 62 * DEGREE * t - droop * (1 - t), over = leans - 172 * DEGREE * t;
    const up = [side * (FLOOR + WALL * Math.cos(leans)), WALL * Math.sin(leans)], edge = [up[0] + side * wing * Math.cos(over), up[1] + wing * Math.sin(over)];
    return ends.map(({ end, t: pinch, K, E }) => {
      const low = -far * down * (1 - t), out = end * (STRAIGHT + far * flat), bulge = Math.sin(clamp(pinch) * Math.PI) * .35;
      const F = [side * FLOOR, 0, end * STRAIGHT, side * FLOOR, end * STRAIGHT];
      const R = [...up, end * 1.35, side * rim, end * 1.35], H = [...edge, end * 1.35, side * WIDE, end * 1.35];
      const tip = between([up[0], up[1] + low, out], [0, 2, end * 3.95], pinch), lower = between([edge[0], edge[1] + low, out], [side * .09, 1.35, end * 3.6], pinch);
      tip[1] += bulge; lower[1] += bulge;
      return { F, R, H, K, E, T: [...tip, side * rim, end * LONG], L: [...lower, side * WIDE, end * LONG] };
    });
  });
  const [[a, b], [c, d]] = walls;
  faces.push([a.F, b.F, d.F], [a.F, d.F, c.F], [a.F, c.F, a.K], [b.F, b.K, d.F]);
  for (const [p, q] of walls) {
    faces.push([p.F, q.F, q.R], [p.F, q.R, p.R], [p.R, q.R, q.H], [p.R, q.H, p.H]);
    for (const one of [p, q]) faces.push([one.F, one.K, one.T], [one.F, one.T, one.R], [one.K, one.E, one.T], [one.R, one.T, one.L], [one.R, one.L, one.H]);
  }
  return faces;
}

/** Turns a point of the flat sheet down around the line from a to b. All of them are [x, z]. */
function under([x, z], [ax, az], [bx, bz], angle) {
  const dx = bx - ax, dz = bz - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), fx = ax + dx * t, fz = az + dz * t, cos = Math.cos(angle);
  return [fx + (x - fx) * cos, -Math.hypot(x - fx, z - fz) * Math.sin(angle), fz + (z - fz) * cos];
}

/** The sheet on its way to a paper plane. nose: its front corners are folded under, sides: its edges too, keel: its middle goes down. flaps: radians that the wings are bent up. */
export function planeOf({ nose, sides, keel, flaps }) {
  const faces = [], deep = .75, down = keel * 78 * DEGREE, half = 178 * DEGREE, N = [0, -LONG], A = [WIDE, WIDE - LONG], B = [2.75, LONG], C = [WIDE, -LONG], D = [WIDE, LONG];
  for (const side of SIDES) {
    /** The middle of the sheet goes down, so everything beside it comes closer, and the wings are bent up. */
    const put = ([x, y, z], [u, v]) => {
      const d = deep * (v + LONG) / 2 / LONG, out = x - d;
      return [side * (out < 0 ? x : d * Math.cos(down) + out * Math.cos(flaps)), y + Math.max(out, 0) * Math.sin(flaps), z, side * u, v];
    };
    const n = put([0, 0, -LONG], N), b = put([B[0], 0, B[1]], B), q = [side * deep * Math.cos(down), 0, LONG, side * deep, LONG], m = [0, -deep * Math.sin(down), LONG, 0, LONG];
    const c = put(under(C, N, A, nose * half), C), a = put(under(A, N, B, sides * half), A), d = put(under(D, N, B, sides * half), D);
    faces.push([n, q, b], [n, m, q], [n, c, a], [n, a, d], [n, d, b]);
  }
  return faces;
}

// ---------------------------------------------------------------- where it is

const pose = new T.Object3D();
pose.rotation.order = 'YXZ';

/** The matrix of something at this place, turned like this. */
export function posed({ x, y, z, yaw, pitch = 0, roll = 0 }, size = 1, up = 0, behind = 0) {
  pose.position.set(x, y + up, z); pose.rotation.set(pitch, yaw, roll); pose.scale.setScalar(size); pose.translateZ(behind); pose.updateMatrix();
  return pose.matrix;
}

