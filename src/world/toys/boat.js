// Whoever drives into the sea is caught by a huge sheet of graph paper. It folds itself into a boat around the car, and they sail on. Those who find a beach drive ashore over its bow,
// and then the boat is a hat. For everybody else the wind comes after a moment: the paper folds itself into a plane and flies them home.
// Everything on the island began with a drawing on graph paper. This is that sheet, and now it carries a whole car.
import * as T from 'three';
import { makeJump, makeSpring, smooth, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { outline } from '../solids.js';
import { story } from '../story.js';
import { clamp, mix } from './moves.js';

export const finds = { boat: 'Then a paper boat caught you', ice: 'Then you came out of the river as an ice cube' };

const DEGREE = Math.PI / 180, SIDES = [-1, 1];
const SUMMER = -14;                                    // meters: the water west of here is as cold as ice
const DEEP = .7, SINKS = .55;                          // meters of water around a car that floats, and for how many seconds it does before the paper comes. drive.js would bring it back after 1.4
const WIDE = 3, LONG = 4;                              // half the size of the sheet, in meters
const FLOOR = 1.05, STRAIGHT = 1.75, WALL = 1.2;       // the boat: half the width of its floor, half the length of its straight part, and how high its sides reach before their edge is folded over
const LIES = .3, SWIMS = -.2;                         // meters above the sea: the sheet when it lies on the water, and the floor of the boat
const FOLDS = [['left', .95], ['right', 1.18], ['stern', 1.42], ['bow', 1.66]], AFLOAT = 1.75;           // seconds after the paper has come up: the boat folds itself, and it swims
const PATIENT = 2, PLAYS = 4, TIRED = 6;                          // seconds without anybody at the wheel until the wind comes, the same for somebody who has steered before, and until all of it can happen again
const LAUNCH = .42, TURNS = [['nose', .4], ['sides', .58], ['keel', .76]];                                // seconds: the boat has unfolded and rises, and it folds itself into a plane
const BOW = 4.2;                                       // meters from the middle of the boat to its tip
const BEND = 9, CLIMBS = .7, SINKS_BY = .5;             // the plane: meters around which it turns, and how steeply it rises and sinks
const ROLLS = 9;                                       // meters that it rolls along the road
const STEEP = .72, OPENS = .55, OUT = .9, INLAND = 6.5;                                                 // a beach: how much it may rise with every meter. Then the bow falls open, the car drives, and so many meters further it is ashore
const HALVES = [.22, .44], FLIES = .7, ARRIVES = .75;     // seconds: the boat is pressed flat, folded in half, once more, it flies to the roof, and so long that takes
const HAT = { wide: .86, deep: .4, high: .98, brim: .34 }, SMALL = 2.2;                                // the paper hat, in meters, and how much smaller its squares are than those of the boat
const SITS = [0, 1.84, .1];                            // where it sits on the car, see SEATS in rack.js
const OUTSIDE = 32;                                    // meters from the road, that is a good 20 from the shore. Further out the wind turns the boat back
const FAST = 7.6;                                      // m/s. Then the wind takes the hat
const SOAKS = 2.8;                                     // seconds until the paper is too soggy to carry a car
const NEAR = { x: 61, z: 46, r: 46 }, SEES = 38, HEARS = 45, FLEET = [1.5, 1.25, 1.05];                  // the paper boats at the start: where they are, from how far they see and hear somebody, and half their length, in meters
const YOUNG = .32, ROPE = 2.5;                         // the small ones that follow: how big they are, compared to the big one, and meters from one to the next
const BESIDE = [[-3.7, 2.5], [4.2, -1.5], [-1.5, 6.2], [3.7, 2.5], [-3.9, -1.5], [0, -7]];              // where they may come up: meters to the side of the big one where the camera stands, and behind it
const FLIGHT = [[-3, 1.8, 3], [3, 1.6, 3.6], [.4, 3, 5.4]];                                              // and their places in the air: to the right, up, behind
const WAKE = { every: 1.1, most: 13, fades: 2.6 };     // meters between two points of the wake, how many of them, and how many seconds they live
const FOAM = ['#e6f2fa', '#bcd8ec', '#ffffff'];
const CUBE = { wide: 1.4, low: -.16, high: 2.3, long: 2.75, edge: .24 }, LIFTS = .16;      // the block of ice around the car: half its width, its lower and upper side, half its length, and how wide its rounded edges are, in meters. The wheels do not touch the road
const GLIDES = 6, BORED = 2.6, NEXT = 8, UNTURNS = .5;     // seconds until the ice breaks, the same without anybody at the pedal, meters before a ring, and seconds in which the car stands straight again
const FROST = ['#ffffff', '#e3f3ff', '#b9def5'];

// ---------------------------------------------------------------- what is drawn on the sheet

// A child has drawn this, and wrote beside it whether it works. The lines are the same as on the giant sheet beside the road, see DRAWING in art/places/child.py: strokes, and points of a photo.
const LINES = {
  machine: '594,0 443,2 360,10 303,21 154,81 120,101 87,128 47,174 20,217 0,299 13,377 34,447 44,465 67,489|609,75 570,72 441,30 360,37 311,50 240,81 196,113 120,194 101,228 120,226|594,85 519,75 439,44 378,51 320,65 253,92 230,123 224,145 224,233 236,279 422,287 551,287 587,280 595,273 600,258 584,86|215,302 613,297 626,293 637,281 646,246|215,302 203,309 198,324 202,339 216,354 216,386 234,419 232,442 243,480 231,522|111,501 213,525|122,221 152,288 185,342 231,435|124,492 201,457 231,435|13,271 17,298 124,492|13,271 119,225|106,266 117,283 78,297|95,316 96,319|140,306 127,311 134,327 131,333 120,336 105,331|164,342 144,365 169,360',
  volts: '0,46 54,54 34,112 13,147|90,130 86,140|165,44 142,49 123,61 130,70 162,80 172,92 160,112 147,120 132,123|226,47 274,130 318,40 329,22 350,0',
  warning: '102,1 130,33 190,130 199,149 203,166 203,173 198,178 177,182 146,182 11,174 2,168 0,160 4,146 73,21 88,4 95,0 102,1|93,25 106,36 138,97 174,146 178,156 174,163 131,167 91,167 59,162 34,164 19,159 20,151 67,65 83,29 87,25 93,25|90,71 85,111 87,124 92,136 102,139 107,136 111,125 113,106 110,86 102,68 96,66 90,71|88,163 93,153 99,150 108,155 113,165',
  prob: '0,33 6,47 14,59|0,33 6,24 11,25 15,28 17,35 16,39 10,44 6,41|21,18 32,39|23,22 27,12 34,7|43,11 36,16 35,23 38,26 45,28 51,23 52,19 50,13 43,11|48,0 65,33|59,19 66,15 70,17 73,21 74,26 73,30 65,33|33,70 41,71 49,80',
  not: '0,39 0,29 1,24 7,23 14,30|28,18 22,21 21,25 23,32 31,33 35,31 38,25 36,19 28,18|37,2 57,27|38,15 56,0',
};
/** Its middle on the sheet, how it is turned, in quarters to the right, and how wide it is, in meters. When the sheet is a boat, its edges are folded over its sides, so these words can be read from outside. */
const DRAWN = [
  ['machine', -1.2, 2.55, -.07, 2.1], ['volts', 1.3, 2.1, .04, 1.7], ['warning', 1.45, 3.15, .03, .8], ['volts', -1.7, -2.9, .1, 1.6],
  ['prob', -2.62, -.44, 1, 1], ['not', -2.62, .62, 1, .78], ['prob', 2.62, .44, -1, 1], ['not', 2.62, -.62, -1, .78],
];
const FINE = 80, LINE = .06;                           // pixels for each meter, and how thick the lines are, in meters

/** The whole drawing, white on black. */
function drawing() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 2 * WIDE * FINE, height: 2 * LONG * FINE }), pen = canvas.getContext('2d');
  pen.fillRect(0, 0, canvas.width, canvas.height);
  Object.assign(pen, { strokeStyle: '#fff', lineCap: 'round', lineJoin: 'round' });
  for (const [name, u, v, turned, wide] of DRAWN) {
    const strokes = LINES[name].split('|').map(stroke => stroke.split(' ').map(point => point.split(',').map(Number))), all = strokes.flat(), [w, h] = [0, 1].map(k => Math.max(...all.map(point => point[k]))), k = wide * FINE / w;
    pen.setTransform(1, 0, 0, 1, (u + WIDE) * FINE, (v + LONG) * FINE);
    pen.rotate(turned * Math.PI / 2);
    pen.lineWidth = LINE * FINE;
    for (const stroke of strokes) {
      pen.beginPath();
      for (const [x, y] of stroke) pen.lineTo((x - w / 2) * k, (y - h / 2) * k);
      pen.stroke();
    }
  }
  return Object.assign(new T.CanvasTexture(canvas), { flipY: false, anisotropy: 4 });
}

// ---------------------------------------------------------------- paper

const VERTEX = /* glsl */`
attribute vec2 aSheet; uniform float uCloser; varying vec3 vP, vN; varying vec2 vSheet;
void main() {
  vP = position; vN = normal; vSheet = aSheet;
  vec4 seen = viewMatrix * vec4(position, 1.), closer = projectionMatrix * (seen * vec4(vec3(1. - (aSheet.x > 50. ? .6 : uCloser) / length(seen.xyz)), 1.));
  gl_Position = projectionMatrix * seen; gl_Position.z = closer.z / closer.w * gl_Position.w;
}`;

const FRAGMENT = /* glsl */`
uniform vec3 uLampHere; uniform float uSoaked, uFrost; uniform sampler2D uDrawn; varying vec3 vP, vN; varying vec2 vSheet;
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
/* Clear ice is painted like glass: bright edges, a few long strokes across, and nothing in between. */
void ice(vec2 at, vec3 N, bool rim) {
  float across = at.x * .7 + at.y, along = at.x - at.y * .7, wet = noise(vec2(across * 2.6, along * .45)) * .72 + noise(vec2(across * 11., along * 1.6)) * .28;
  if (!rim && wet < .66 - uFrost * .7) discard;
  if (rim && noise(at * vec2(3.1, 9.)) < .12) discard;
  vec3 c = mix(vec3(.96, .99, 1.), rim ? vec3(.66, .84, .95) : vec3(.74, .89, .97), noise(at * vec2(2.3, 7.) + 3.));
  put(lit(toLinear(c), vP, N, vec3(.95), uLampHere, 0.), 1.);
}
void main() {
  if (vSheet.x > 50.) { foam(vSheet.x - 100., vSheet.y, vN.x); return; }
  if (vSheet.x < -50.) { bool rim = vSheet.x < -250.; ice(vSheet + vec2(rim ? 300. : 200., 0.), normalize(vN) * (gl_FrontFacing ? 1. : -1.), rim); return; }
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
  float brush = noise(vSheet * vec2(2.2, 9.)) * .6 + noise(vSheet * vec2(14., 3.)) * .4, drawn = texture2D(uDrawn, vSheet / vec2(6., 8.) + .5).r;
  vec3 c = mix(vec3(.985, .965, .915), vec3(1., .99, .96), brush);
  c = mix(c, vec3(.60, .74, .90), .85 * squares(vSheet / .3 + .02 * noise(vSheet * 1.7)));
  if (gl_FrontFacing) c = mix(c, vec3(.17, .20, .33), smoothstep(.25, .6, drawn) * (.82 + .18 * brush));
  c *= mix(vec3(1.), vec3(.66, .76, .86), smoothstep(.07, -.07, vP.y - uSoaked - .05 * noise(vSheet * 2.3)));
  vec3 front = lit(toLinear(c), vP, N, vec3(.95), uLampHere, 0.), through = lit(toLinear(c * vec3(1., .95, .86)), vP, -N, vec3(.95), uLampHere, 0.);
  put(max(front, through * .82), 1.);
}`;

const MOST = 190;                                      // pieces between three corners, at the same time: a big boat, three small ones, and a wake

/** All the paper of this toy, and the wake of the boat. It is folded anew for every picture, and drawn at once. */
function makePaper({ look, stage, put, lamplight }) {
  const [position, normal, sheet] = [3, 3, 2].map(size => new T.BufferAttribute(new Float32Array(MOST * 3 * size), size).setUsage(T.DynamicDrawUsage)), corners = [0, 1, 2].map(() => new T.Vector3());
  const shape = new T.BufferGeometry().setAttribute('position', position).setAttribute('normal', normal).setAttribute('aSheet', sheet), uniforms = { uLampHere: { value: new T.Vector3() }, uSoaked: { value: 0 }, uFrost: { value: 0 }, uCloser: { value: 0 }, uDrawn: { value: drawing() } };
  const mesh = new T.Mesh(shape, look.material(VERTEX, FRAGMENT, { uniforms, side: T.DoubleSide })), along = new T.Vector3(), across = new T.Vector3(), sky = new T.Vector3();
  shape.boundingSphere = new T.Sphere(new T.Vector3(), 30);
  mesh.name = 'paper boat';
  mesh.userData.moves = true;
  mesh.frustumCulled = mesh.visible = false;
  put(mesh);
  stage.renderer.compileAsync(mesh, stage.camera, look.scene).catch(() => {});                              // no picture should have to wait for it later
  let count = 0;
  return {
    mesh,
    /** How far the water has crept up, in meters above the sea. */
    set soaked(high) { uniforms.uSoaked.value = high; },
    /** How white the ice is, 0 to 1. */
    set frost(much) { uniforms.uFrost.value = much; },
    /** It comes so many meters closer to the eye than it is, so that the strokes of the water do not cover it while it lies on them. */
    set closer(meters) { uniforms.uCloser.value = meters; },
    begin() { count = 0; },
    /** Puts pieces where the matrix says. Each is a list of three corners: [x, y, z, u, v], where it is, and where it lies on the sheet, in meters. */
    add(faces, matrix) {
      for (const [a, b, c] of faces) {
        if (count === MOST) return;
        const face = (b[3] - a[3]) * (c[4] - a[4]) < (c[3] - a[3]) * (b[4] - a[4]) ? [a, b, c] : [a, c, b];              // its front is the side that has been drawn on
        face.forEach(([x, y, z], i) => corners[i].set(x, y, z).applyMatrix4(matrix));
        along.subVectors(corners[1], corners[0]); across.subVectors(corners[2], corners[0]); along.cross(across).normalize();
        corners.forEach(({ x, y, z }, i) => { const at = count * 3 + i; position.setXYZ(at, x, y, z); normal.setXYZ(at, along.x, along.y, along.z); sheet.setXY(at, face[i][3], face[i][4]); });
        count++;
      }
    },
    /** One line of the wake. points: { x, z, ox, oz, wide, far, old }, where its middle is, which way leads across it, how wide it is, how many meters it is long up to there, and its age, from 0 to 1. */
    trail(points) {
      const put = ({ x, z, ox, oz, wide, far, old }, side, at) => { position.setXYZ(at, x + ox * wide * side, .06, z + oz * wide * side); normal.setXYZ(at, old, 1, 0); sheet.setXY(at, 100.5 + side / 2, far); };
      for (let i = 1; i < points.length && count < MOST - 1; i++, count += 2) [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]].forEach(([next, side], k) => put(points[i - 1 + next], side, count * 3 + k));
    },
    end({ x, y, z }) {
      shape.setDrawRange(0, count * 3);
      shape.boundingSphere.center.set(x, y, z);
      for (const one of [position, normal, sheet]) one.needsUpdate = true;
      lamplight(x, z, sky, uniforms.uLampHere.value);
      mesh.visible = count > 0;
    },
  };
}

// ---------------------------------------------------------------- folds

const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/**
 * The sheet on its way to a boat. left, right, bow, stern: 0 lies flat, 1 is folded. droop: radians that its edges hang down, as long as they are flat.
 * Its middle is the origin, the bow looks to -z.
 */
function boatOf({ left, right, bow, stern, droop = 0 }) {
  const faces = [], rim = FLOOR + WALL, wing = WIDE - rim, down = Math.sin(droop), flat = Math.cos(droop), far = LONG - STRAIGHT;
  const ends = SIDES.map(end => {
    const t = end < 0 ? bow : stern, keel = 1.3;
    return { end, t, K: [...between([0, -keel * down, end * (STRAIGHT + keel * flat)], [0, .12, end * 2.95], t), 0, end * (STRAIGHT + keel)], E: [...between([0, -far * down, end * (STRAIGHT + far * flat)], [0, .36, end * 2.2], t), 0, end * LONG] };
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

/** The pointed middle that every small paper boat has. In the big one a car sits there. up: 0 to 1. */
const peakOf = up => SIDES.map(side => [[side * .3, .7, -2.3, 0, -3], [side * .3, .7, 2.3, 0, 3], [0, .7 + 4 * up, 0, side * 4, 0]]);

/** Turns a point of the flat sheet down around the line from a to b. All of them are [x, z]. */
function under([x, z], [ax, az], [bx, bz], angle) {
  const dx = bx - ax, dz = bz - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), fx = ax + dx * t, fz = az + dz * t, cos = Math.cos(angle);
  return [fx + (x - fx) * cos, -Math.hypot(x - fx, z - fz) * Math.sin(angle), fz + (z - fz) * cos];
}

/** The sheet on its way to a paper plane. nose: its front corners are folded under, sides: its edges too, keel: its middle goes down. flaps: radians that the wings are bent up. */
function planeOf({ nose, sides, keel, flaps }) {
  const faces = [], deep = .75, down = keel * 78 * DEGREE, half = 180 * DEGREE, N = [0, -LONG], A = [WIDE, WIDE - LONG], B = [2.75, LONG], C = [WIDE, -LONG], D = [WIDE, LONG];
  for (const side of SIDES) {
    /** The middle of the sheet goes down, so everything beside it comes closer, and the wings are bent up. */
    const put = ([x, y, z], [u, v]) => { const d = deep * (v + LONG) / 2 / LONG, out = x - d; return [side * (out < 0 ? x : d * Math.cos(down) + out * Math.cos(flaps)), y + Math.max(out, 0) * Math.sin(flaps), z, side * u, v]; };
    const n = put([0, 0, -LONG], N), b = put([B[0], 0, B[1]], B), q = [side * deep * Math.cos(down), 0, LONG, side * deep, LONG], m = [0, -deep * Math.sin(down), LONG, 0, LONG];
    const c = put(under(C, N, A, nose * .99 * half), C), a = put(under(A, N, B, sides * .99 * half), A), d = put(under(D, N, B, sides * .99 * half), D);
    faces.push([n, q, b], [n, m, q], [n, c, a], [n, a, d], [n, d, b]);
  }
  return faces;
}

/** Something that stands upright is pressed flat, folded in half, front over back, and then once more. thin: 1 to 0, first, second: 0 to 1. */
const halved = (faces, thin, first, second) => faces.map(face => face.map(([x, y, z, u, v]) => {
  x *= thin;
  for (const [middle, side, angle] of [[0, -1, first * Math.PI], [2, 1, -second * Math.PI]]) {
    const far = z - middle;
    if (far * side > 0) [x, z] = [x * Math.cos(angle) + far * Math.sin(angle), middle + far * Math.cos(angle) - x * Math.sin(angle)];
  }
  return [x, y, z, u, v];
}));

/** A paper hat, as wide as the car. open: 0 lies flat, 1 sits on a head. On its brim one can read what was on the sides of the boat. */
function hatOf(open) {
  const { wide, deep, high, brim } = HAT, faces = [], out = deep * open + .09;
  for (const side of SIDES) {
    const cloth = (x, y, z) => [x, y, z, side * x * SMALL, -y * SMALL], edge = (x, y, z) => [x, y, z, side * (WIDE - y / brim * .75), -x * SMALL];
    const top = cloth(0, high, 0), middle = cloth(0, 0, side * deep * open);
    for (const end of SIDES) {
      const tip = cloth(end * wide, 0, 0), [a, b, c, d] = [edge(end * wide, 0, 0), edge(0, 0, side * deep * open), edge(0, brim, side * out), edge(end * (wide + .06), brim, side * .07)];
      faces.push([tip, middle, top], [a, b, c], [a, c, d]);
    }
  }
  return faces;
}

// ---------------------------------------------------------------- ice

const FACE = -200, RIM = -300;                         // where the clear and the bright parts of the ice lie on the sheet: far beside the paper

/** A block of clear ice with rounded edges. grown: 0 to 1, how high it is already. */
function cubeOf(grown) {
  const { wide, low, high, long, edge } = CUBE, faces = [], half = [wide, (high - low) / 2, long], middle = (high + low) / 2;
  const put = ([x, y, z], u, v, kind) => [x, low + (y + half[1]) * grown, z, kind + u, v];
  /** A corner of the side that looks along `axis`: a, b are -1 or 1. */
  const corner = (axis, way, a, b) => { const p = [0, 0, 0], one = (axis + 1) % 3, two = (axis + 2) % 3; p[axis] = way * half[axis]; p[one] = a * (half[one] - edge); p[two] = b * (half[two] - edge); return p; };
  for (let axis = 0; axis < 3; axis++) for (const way of SIDES) {
    const [a, b, c, d] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = corner(axis, way, i, j); return put(p, p[axis === 2 ? 0 : 2] + axis * 3, p[axis === 1 ? 0 : 1], FACE); });
    faces.push([a, b, c], [a, c, d]);
  }
  for (let axis = 0; axis < 3; axis++) for (const i of SIDES) for (const j of SIDES) {
    // the edge along this axis, between the sides that look along the other two
    const one = (axis + 1) % 3, two = (axis + 2) % 3, ends = SIDES.map(k => [corner(one, i, j, k), corner(two, j, k, i)]);
    const [[a, b], [c, d]] = ends, at = axis * 2 + i * .5 + j;
    faces.push([put(a, at, -half[axis], RIM), put(b, at + edge, -half[axis], RIM), put(d, at + edge, half[axis], RIM)], [put(a, at, -half[axis], RIM), put(d, at + edge, half[axis], RIM), put(c, at, half[axis], RIM)]);
  }
  for (const x of SIDES) for (const y of SIDES) for (const z of SIDES) faces.push([put(corner(0, x, y, z), 0, 0, RIM), put(corner(1, y, z, x), edge, 0, RIM), put(corner(2, z, x, y), 0, edge, RIM)]);
  return faces;
}

/** What is left of it when it breaks: splinters { faces, x, y, z }, their middles as seen from the car. */
function splintersOf() {
  const { wide, low, high, long } = CUBE, half = [wide, (high - low) / 2, long], middle = (high + low) / 2, all = [];
  for (let axis = 0; axis < 3; axis++) for (const way of SIDES) {
    if (axis === 1 && way < 0) continue;
    const one = (axis + 1) % 3, two = (axis + 2) % 3, at = (a, b, deep = 0) => { const p = [0, 0, 0]; p[axis] = way * (half[axis] - deep); p[one] = a * half[one]; p[two] = b * half[two]; p[1] += middle; return p; };
    const hub = at(Math.random() * .8 - .4, Math.random() * .8 - .4), rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    rim.forEach(([a, b], i) => {
      const [c, d] = rim[(i + 1) % 4], corners = [at(a, b), at(c, d), hub], deep = [0, 1, 2].map(k => (corners[0][k] + corners[1][k] + corners[2][k]) / 3 - (k === axis ? way * .45 : 0));
      const mid = [0, 1, 2].map(k => (corners[0][k] + corners[1][k] + corners[2][k] + deep[k]) / 4), put = (p, u, v, kind) => [...p.map((value, k) => value - mid[k]), kind + u, v], [p, q, h] = corners;
      all.push({ x: mid[0], y: mid[1], z: mid[2], faces: [[put(p, 0, 0, RIM), put(q, 1.6, 0, RIM), put(h, .8, 1.2, RIM)], ...[[p, q], [q, h], [h, p]].map(([a, b]) => [put(a, 0, 0, FACE), put(b, 1.6, 0, FACE), put(deep, .8, .8, FACE)])] });
    });
  }
  return all;
}

// ---------------------------------------------------------------- the show

/** An angle from 0 to a whole turn. */
const round = angle => angle - Math.floor(angle / 2 / Math.PI) * 2 * Math.PI;

/** The ways of something that flies straight on, or in bends of BEND meters, from one place and heading to another. Each has three pieces: [1 to the right, -1 to the left or 0, how many meters]. */
function* bows(a, b) {
  for (const p of SIDES) for (const q of SIDES) {
    const x = b.x - a.x + (q * Math.cos(b.yaw) - p * Math.cos(a.yaw)) * BEND, z = b.z - a.z - (q * Math.sin(b.yaw) - p * Math.sin(a.yaw)) * BEND, far = Math.hypot(x, z);
    if (p !== q && far < 2 * BEND) continue;
    const yaw = Math.atan2(-x, -z) - (p === q ? 0 : p * Math.asin(2 * BEND / far));
    yield [[p, round(p * (a.yaw - yaw)) * BEND], [0, p === q ? far : Math.sqrt(far * far - 4 * BEND * BEND)], [q, round(q * (yaw - b.yaw)) * BEND]];
  }
}

/** How high somebody is at each of these points who has to be at least as high as `least` there, and climbs and sinks only so many meters with every meter of the way. */
function glides(points, least, climbs, sinks) {
  const high = [...least], long = i => points[i].far - points[i - 1].far;
  for (let i = high.length - 1; i > 0; i--) high[i - 1] = Math.max(high[i - 1], high[i] - climbs * long(i));
  for (let i = 1; i < high.length; i++) high[i] = Math.max(high[i], high[i - 1] - sinks * long(i));
  return high;
}

/** Where the camera is: degrees to the side of the car, meters away from it and above it, how many meters in front of it it looks, and about how many seconds it takes to follow a turn. */
const SEATS = { rises: [56, 8.4, 3.2, 0, 1.2], sails: [15, 9.2, 2.4, 2, .6], leads: [26, 15.5, 6, -3, .8], tows: [7, 14, 7.5, -3.4, .8], lands: [34, 11.5, 3.8, 1, 1], folds: [30, 13.5, 4.8, 0, 1], flies: [20, 11, 3, 2, .8], glides: [24, 10, 3.4, 1, .9], bursts: [24, 10, 3.4, 1, .9] };
const HIGHEST = 7;                                     // meters that the camera climbs above the car at most, to look over something
const UPRIGHT = 1.25;                                  // times as far away in the upright picture of a phone, or the boat would not fit into it. There the small ones swim below the big one, not beside it
const NOBODY = { steer: 0, gas: 0, brake: 0 }, UP = new T.Vector3(0, 1, 0);

export function create(world) {
  const { car, drive, road, ground, solids, look, stage, play, watch, shake, begin, later, found, place, calm } = world, paper = makePaper(world);
  const pose = new T.Object3D(), hat = new T.Object3D(), turned = new T.Quaternion(), edge = {}, spring = (period, calms) => makeSpring({ period, calm: calm ? 1 : calms });
  pose.rotation.order = hat.rotation.order = 'YXZ';
  const boat = { left: spring(.3, .42), right: spring(.3, .42), bow: spring(.32, .45), stern: spring(.32, .45) }, plane = { nose: spring(.26, .5), sides: spring(.26, .5), keel: spring(.3, .45), size: spring(.5, .7) };
  const small = { thin: spring(.3, .6), first: spring(.34, .5), second: spring(.34, .5), open: spring(.42, .3) }, wants = {};                                    // the folds of the boat, of the plane and of the hat, and where they want to go
  const hull = { x: 0, z: 0, yaw: 0, v: 0, sx: 0, sz: 0, time: 0 }, lift = spring(.85, .42), heel = spring(1.1, .45), dips = spring(1.2, .4), turn = makeSoft(), nose = makeSoft();
  const sheet = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, size: 1 }, flock = { ...sheet }, young = [], wake = [];                                                      // where the paper is, where those that follow it in the air look, and these small ones
  const eye = [0, 0, 0], gaze = [0, 0, 0], seat = { around: makeSoft(), far: makeSoft(), up: makeSoft(), ahead: makeSoft(), y: makeSoft() };
  let act = null, t = 0, now = 0, told = 0;            // what goes on, since when, the same for the car, which moves in smaller steps, and how much of it has happened
  let count = 0, soaked = 0, tired = 0, foam = 0;      // how often this has begun, and seconds: in deep water, until it can happen again, until the next splash
  let alone = 0, steered = 0, pressed = 0, touches = false, soggy = 0, dried = false;                     // seconds without anybody at the wheel, with somebody, and with gas against something. soggy: 0 is dry, 1 is as wet as paper can be
  let done = null, back = null, worn = null;           // what ends the show, what gives the camera back, and what takes the hat off
  let side = 1, folded = 'boat', yaw = 0, way = null, clear = null, far = 0, piece = 0, speed = 0;                       // on which side the camera stands, what the paper is, where the boat lands, the way of the plane, and how high the camera has to be there

  const stone = { line: null, s: 0, side: 0, v: 0, drift: 0, angle: 0, forth: 1, turns: 1 }, grown = spring(.5, .45);      // the block of ice on the road, see glides
  let chills = 0, frost = 0, strikes = 0, lifted = false, idle = 0, splinters = [];                        // how often it has frozen, how white the ice is, how often it was hit, whether the hand has the car, seconds without gas, and what is left

  /** The next act, or this one from so many seconds on. */
  const go = (next, from = 0) => { act = next; t = now = from; told = 0; };

  /** The visitor drives again, and the paper has a moment for itself. */
  function free() {
    back?.(); done?.();
    back = done = null;
    tired = TIRED;
  }

  /** Everything is over at once. */
  function end() {
    free();
    worn?.();
    worn = act = null;
    young.length = wake.length = 0;
    paper.mesh.visible = false;
  }

  /** So many meters to the right of the middle of the boat, and behind it. */
  const at = (right, behind, yaw = hull.yaw) => [hull.x + Math.cos(yaw) * right + Math.sin(yaw) * behind, hull.z - Math.sin(yaw) * right + Math.cos(yaw) * behind];

  // ---------- the boats at the start

  let boats = [];
  /** The paper boats that wait in the shallows, where the first look down the road ends. */
  const fleet = () => (boats.length ? boats : boats = (place('start')?.parts('paperboat') ?? []).map(({ object }, i) => ({ object, r: FLEET[i], turn: makeSoft(), jump: makeJump(), called: false, rocked: 0 })));

  /** They turn to whoever comes near, one after the other, and hop: come, the water is lovely. Their bow and their stern look the same. */
  function invites(dt) {
    fleet().forEach((one, i) => {
      const { position, quaternion } = one.object, x = car.x - position.x, z = car.z - position.z, gap = Math.hypot(x, z), angle = Math.atan2(-z, x) - 2 * Math.atan2(quaternion.y, quaternion.w);
      quaternion.premultiply(turned.setFromAxisAngle(UP, one.turn.follow((angle - Math.round(angle / Math.PI) * Math.PI) * smooth(SEES, SEES - 8, gap), .9, dt)));
      position.y += one.jump.step(dt);
      if (gap > SEES) one.called = false;
      else if (!one.called && gap < SEES - 6) { one.called = true; later(i * .3, () => { one.jump.go(3); play('plop', { at: position, pitch: 1.1 + i * .15, volume: .4 }); }); }
    });
  }

  // ---------- the camera

  /** What the camera moves with. When the car drives ashore, it stays with the boat. */
  const base = () => (act === 'lands' || act === 'folds' ? sheet : car);

  /** How high the camera has to be at x, z, so that nothing hides what is at [fromX, y, fromZ]. */
  function lookout([fromX, y, fromZ], toX, toZ) {
    let least = 0;
    for (const part of [.3, .5, .7, .85, 1]) {
      const x = mix(fromX, toX, part), z = mix(fromZ, toZ, part);
      let high = Math.max(ground.height(x, z), 0);
      for (const solid of solids.near(x, z)) if (!solid.off && outline(solid, x, z, edge).gap < .8 + solid.crown) high = Math.max(high, solid.top);
      for (const { object: { position }, r } of boats) if (Math.hypot(position.x - x, position.z - z) < r + .8) high = Math.max(high, r * 1.8);
      least = Math.max(least, y + (high + .8 - y) / part);
    }
    return least;
  }

  /** The same for right now, if it stands on this side, 1 or -1. When the car drives ashore, the beach has to be seen as well. */
  function hidden(side) {
    const [aside, away] = SEATS[act], angle = hull.yaw + side * aside * DEGREE, { x, z } = base(), [seenX, seenZ] = act === 'lands' ? at(0, -BOW - 4) : [car.x, car.z];
    return lookout([seenX, Math.max(car.y, 0) + 1, seenZ], x + Math.sin(angle) * away, z + Math.cos(angle) * away);
  }

  /** The same for every point on the way of the plane, so that the camera climbs before a tree or a wall comes, not behind it. It follows a turn a moment later than the plane. */
  function lookouts(side) {
    const [aside, away] = SEATS.flies;
    return glides(way, way.map(({ x, y, z }, i) => { const angle = way[Math.max(i - 5, 0)].yaw + side * aside * DEGREE; return lookout([x, y + 1, z], x + Math.sin(angle) * away, z + Math.cos(angle) * away); }), 1, .8);
  }

  /** The camera sails and flies along. */
  function film(dt) {
    const upright = stage.camera.aspect < 1, leads = act === 'sails' && young.length > 0, [aside, away, up, ahead, soft] = SEATS[leads ? upright ? 'tows' : 'leads' : act], goal = hull.yaw + side * aside * DEGREE, { around } = seat;
    around.follow(around.value + wrap(goal - around.value), act === 'sails' ? mix(1.6, soft, smooth(0, 2, t)) : soft, dt); seat.far.follow(away * (upright ? UPRIGHT : 1), 1.2, dt); seat.ahead.follow(ahead, 1.2, dt); seat.y.follow(Math.max(car.y, 0), .22, dt);
    seat.up.follow(Math.max(up + 2 * soggy, Math.min((act === 'flies' ? clear[piece] : hidden(side)) - seat.y.value, HIGHEST)), act === 'flies' ? .4 : 1, dt);
    const { x, z } = base();
    eye[0] = x + Math.sin(around.value) * seat.far.value; eye[1] = seat.y.value + seat.up.value; eye[2] = z + Math.cos(around.value) * seat.far.value;
    gaze[0] = mix(x, car.x, .4) - Math.sin(hull.yaw) * seat.ahead.value; gaze[1] = seat.y.value + .9; gaze[2] = mix(z, car.z, .4) - Math.cos(hull.yaw) * seat.ahead.value;
  }

  // ---------- it swims

  /** The paper comes up below the car. */
  function catches() {
    done = begin(end);
    if (!done) return;
    go('rises');
    count++;
    Object.assign(hull, { x: car.x, z: car.z, yaw: car.yaw, sx: car.vx, sz: car.vz, v: 1.4, time: 0 });
    lift.set(car.y); heel.set(car.roll); dips.set(car.pitch); turn.set(0);
    for (const one in boat) { wants[one] = +calm; boat[one].set(+calm); }
    if (calm) told = FOLDS.length;
    folded = 'boat'; sheet.size = 1; alone = steered = pressed = soggy = 0; dried = false;
    drive.hold((_, dt) => { now += dt; return moves[act]?.(dt) ?? null; }, { loose: .15, keeps: Infinity, ends: how => (how === 'dropped' ? lets() : end()) });
    play('bubble', { at: car });
    play('cloth', { at: car, pitch: .7 });
    const [aside, away, up] = SEATS.rises;
    side = hidden(1) > hidden(-1) ? -1 : 1;
    seat.around.set(car.yaw + side * aside * DEGREE); seat.far.set(away); seat.up.set(up); seat.ahead.set(0); seat.y.set(0);
    film(0);
    back = watch({ at: () => eye, look: () => gaze, lens: 40, comes: .7, goes: 1.2, seconds: Infinity });
  }

  /** Keeps the hull in deep water and away from whatever stands in it. Returns whether it has touched something. */
  function shores() {
    let touches = false;
    /** Something that is `deep` meters too close pushes the boat away. right, behind: where. */
    const push = (nx, nz, deep, behind) => {
      const into = hull.sx * nx + hull.sz * nz;
      touches = true;
      hull.x += nx * deep * .3; hull.z += nz * deep * .3;
      if (into < 0) { hull.sx -= nx * into; hull.sz -= nz * into; hull.v *= .97; }
      hull.yaw += (nx * Math.cos(hull.yaw) - nz * Math.sin(hull.yaw)) * Math.sign(behind) * deep * .03;
    };
    for (const [right, behind] of [[0, -3.3], [0, 3.3], [-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) {
      const [x, z] = at(right, behind), high = ground.height(x, z) + .5, e = .5;
      if (high > 0) {
        const gx = ground.height(x + e, z) - ground.height(x - e, z), gz = ground.height(x, z + e) - ground.height(x, z - e), long = Math.hypot(gx, gz) || 1;
        push(-gx / long, -gz / long, Math.min(high / Math.max(long, .3), .5), behind);
      }
      for (const solid of solids.near(x, z)) if (!solid.off && solid.top > -.2 && solid.bottom < 1.5 && outline(solid, x, z, edge).gap < .4) push(edge.nx, edge.nz, .4 - edge.gap, behind);
      for (const one of boats) {
        const { position, name } = one.object, dx = x - position.x, dz = z - position.z, gap = Math.hypot(dx, dz);
        if (gap > one.r + .4) continue;
        push(dx / gap, dz / gap, one.r + .4 - gap, behind);
        if (hull.time > one.rocked) { one.rocked = hull.time + 1.5; place('start')?.life?.touch?.['boat paperboat']?.(name, position); }
      }
    }
    return touches;
  }

  function sail(dt, { steer, gas, brake }) {
    const { s, distance } = road.nearest(hull.x, hull.z), home = road.at(s), outside = smooth(OUTSIDE - 5, OUTSIDE + 3, distance), rate = turn.follow(-steer * 1.15 * smooth(-1.2, 2.5, Math.abs(hull.v)) * (hull.v < -.3 ? -1 : 1), .55, dt), keeps = 1 - Math.exp(-2.4 * dt);
    hull.time += dt;
    hull.v += ((gas - brake * .7) * 4.2 + .5 - hull.v * .65) * dt;
    hull.yaw += (rate + outside * 1.5 * clamp(wrap(Math.atan2(hull.x - home.x, hull.z - home.z) - hull.yaw), -1, 1)) * dt;
    hull.sx = mix(hull.sx, -Math.sin(hull.yaw) * hull.v, keeps) - (hull.x - home.x) / distance * outside * 4 * dt; hull.sz = mix(hull.sz, -Math.cos(hull.yaw) * hull.v, keeps) - (hull.z - home.z) / distance * outside * 4 * dt;
    hull.x += hull.sx * dt; hull.z += hull.sz * dt;
    touches = shores();
  }

  /** The boat on the water. y: how high its floor wants to be, waves: 0 to 1. */
  function swims(dt, hands, y, waves) {
    if (calm) waves = 0;
    sail(dt, hands);
    const at = hull.time;
    lift.step(dt, y);
    heel.step(dt, clamp(turn.value * hull.v * .035, -.16, .16) + waves * (.05 * Math.sin(at * 1.7 + hull.x * .3) + .02 * Math.sin(at * 2.9)));
    dips.step(dt, clamp(hull.v * .008, -.04, .06) + waves * (.035 * Math.sin(at * 1.3 + hull.z * .3) + .02 * Math.sin(at * 2.3)));
    return { x: hull.x, y: lift.value + waves * .06 * Math.sin(at * 1.5), z: hull.z, yaw: hull.yaw, pitch: dips.value, roll: heel.value, rolls: hands.gas * 6 };
  }

  /** Every third time the paper gets soggy. The boat sinks deeper and deeper, sighs, and folds itself anew just in time. Returns whether it still sinks. */
  function soaks(dt) {
    if (calm || dried || count % 3) return false;
    if (soggy === 0 || Math.floor(soggy * 4) < Math.floor((soggy + dt / SOAKS) * 4)) play(soggy > .7 ? 'creak' : 'bubble', { at: car, pitch: 1 - .3 * soggy });
    soggy = Math.min(soggy + dt / SOAKS, 1);
    wants.left = wants.right = 1 - .24 * soggy; wants.bow = wants.stern = 1 - .14 * soggy;
    if (soggy < 1) return true;
    dried = true;
    play('gust', { at: car, pitch: .6, volume: .5 });
    return false;
  }

  // ---------- the small ones, every second time

  /** One more small boat comes up beside the big one, wherever there is room. */
  function hatches() {
    const isOpen = ([x, z]) => ground.height(x, z) < -.3 && young.every(one => Math.hypot(one.x - x, one.z - z) > 2.4) && !solids.near(x, z).some(solid => !solid.off && solid.top > -.2 && outline(solid, x, z, edge).gap < 1);
    const [x, z] = BESIDE.map(([aside, behind]) => at(aside * side, behind)).find(isOpen) ?? [];
    if (x === undefined) return;
    const one = { x, y: -1, z, yaw: hull.yaw, pitch: 0, roll: 0, form: 'boat', fold: spring(.34, .45), rises: spring(.6, .4), phase: young.length * 1.9 };
    one.rises.set(-1);
    young.push(one);
    play('plop', { at: one, pitch: 1.2 });
    play('fold', { at: one, pitch: 1.4 + young.length * .15, volume: .7 });
    look.burst('water', 6, { x, y: .1, z }, { wide: .3, out: 1, up: 2, colors: FOAM });
  }

  /** They swim behind the big boat like ducklings, each on a string behind the one before. In the air they fly beside it. */
  function follows(dt) {
    const swims = act === 'sails' || act === 'lands', form = swims ? 'boat' : 'plane', { x, y, z } = flock, soon = 1 - Math.exp(-3 * dt), cos = Math.cos(flock.yaw), sin = Math.sin(flock.yaw);
    if (act === 'flies' || act === 'leaves') Object.assign(flock, sheet);
    else if (swims) Object.assign(flock, { ...sheet, y: sheet.y + 1.5, pitch: 0, roll: 0, size: 1 });
    else Object.assign(flock, { x: x - sin * 9 * dt, y: y + 3.6 * dt, z: z - cos * 9 * dt, pitch: .35, size: Math.max(flock.size - dt * smooth(1, .5, flock.size), 0) });
    young.forEach((one, i) => {
      if (one.fold.step(dt, one.form === form || t < i * .12 ? 1 : 0) < .1 && one.form !== form && t > .1) { one.form = form; play('fold', { at: one, pitch: 1.4 + i * .15, volume: .6 }); }
      if (swims) {
        const [toX, toZ, rope] = i ? [young[i - 1].x, young[i - 1].z, ROPE] : [hull.x, hull.z, ROPE + 2.5], dx = toX - one.x, dz = toZ - one.z, gap = Math.hypot(dx, dz), pull = Math.max(1 - rope / gap, 0) * (1 - Math.exp(-6 * dt));
        one.x += dx * pull; one.z += dz * pull;
        if (gap > rope) one.yaw += wrap(Math.atan2(-dx, -dz) - one.yaw) * (1 - Math.exp(-4 * dt));
        const ax = one.x - hull.x, az = one.z - hull.z, right = Math.cos(hull.yaw) * ax - Math.sin(hull.yaw) * az, behind = Math.sin(hull.yaw) * ax + Math.cos(hull.yaw) * az, out = Math.abs(behind) < 4.4 ? Math.max(2.6 - Math.abs(right), 0) * Math.sign(right) : 0;
        one.x += Math.cos(hull.yaw) * out * 5 * dt; one.z -= Math.sin(hull.yaw) * out * 5 * dt;               // it does not swim through the big one
        one.y = one.rises.step(dt, -.02) + .05 * Math.sin(hull.time * 2.1 + one.phase); one.pitch = .08 * Math.sin(hull.time * 1.9 + one.phase); one.roll = .09 * Math.sin(hull.time * 2.3 + one.phase);
      } else {
        const [right, up, behind] = FLIGHT[i];
        one.x += flock.x - x + (flock.x + cos * right + sin * behind - one.x) * soon; one.y += flock.y - y + (flock.y + up - one.y) * soon; one.z += flock.z - z + (flock.z - sin * right + cos * behind - one.z) * soon;
        one.yaw += wrap(flock.yaw - one.yaw) * 2 * soon; one.pitch += (flock.pitch - one.pitch) * soon; one.roll += (flock.roll * 1.3 + .12 * Math.sin(t * 3 + one.phase) - one.roll) * soon;
      }
    });
  }

  // ---------- it lands

  /** Is there a beach in this direction, so flat that a car can drive ashore? */
  function isBeach(yaw) {
    let high = ground.height(...at(0, -BOW, yaw));
    for (let d = BOW + .7; d < BOW + INLAND; d += .7) {
      const [x, z] = at(0, -d, yaw), before = high;
      high = ground.height(x, z);
      if (Math.abs(high - before) > STEEP * .7 || solids.near(x, z).some(solid => !solid.off && solid.top > high + .3 && outline(solid, x, z, edge).gap < 1.3)) return false;
    }
    return high > .5;
  }

  /** Which way the boat can land here, if its bow turns a little. Undefined: nowhere. */
  const landing = () => (hull.v < .7 || ground.height(...at(0, -BOW)) < -.4 ? undefined : [0, .15, -.15, .3, -.3, .45, -.45].map(aside => hull.yaw + aside).find(isBeach));

  /** The boat slides up the beach, its bow falls open like that of a ferry, and the car drives out over it. */
  function lands(dt) {
    hull.yaw = mix(yaw, hull.yaw, Math.exp(-6 * dt));
    const slides = clamp(hull.v * .35, .9, 2), d = slides * (1 - Math.exp(-now * hull.v / slides)), under = (d, least) => Math.max(ground.height(...at(0, -d)) + .05, least);
    const front = under(d + 2.6, SWIMS), rear = under(d - 2.6, SWIMS), [x, z] = at(0, -d);
    Object.assign(sheet, { x, y: lift.step(dt, (front + rear) / 2), z, yaw: hull.yaw, pitch: dips.step(dt, Math.atan2(front - rear, 5.2)), roll: heel.step(dt, 0) });
    if (now < OUT) return { ...sheet };
    // Its wheels roll over the floor, over the bow and over the sand.
    const since = now - OUT, goes = d + 6 * (since - .45 * (1 - Math.exp(-since / .45))), on = wheel => under(wheel, wheel < d + LONG ? sheet.y + Math.sin(sheet.pitch) * (wheel - d) : -9), nose = on(goes + 1.28), tail = on(goes - 1.28), [atX, atZ] = at(0, -goes);
    far = goes - d;
    return far > INLAND ? null : { x: atX, y: (nose + tail) / 2, z: atZ, yaw: hull.yaw, pitch: Math.atan2(nose - tail, 2.56), roll: 0, rolls: 6 };
  }

  // ---------- it flies

  /** How high the plane has to be here, above the ground, the trees and the houses. */
  function above(x, z) {
    let y = Math.max(ground.height(x, z), 0) + 1.6;
    for (const solid of solids.near(x, z)) if (!solid.off && outline(solid, x, z, edge).gap < 2.4 + solid.crown * .5) y = Math.max(y, solid.top + .6);
    return y;
  }

  /** The best way home for the plane: a list of points { x, y, z, yaw, far }, the last ones on the road. It ends before the next ring, because nobody shall miss a chapter. */
  function wayHome() {
    const { s: near } = road.nearest(hull.x, hull.z), next = story.find(({ id, s }) => id !== 'start' && s > near - 1)?.s ?? road.length, all = [];
    for (let s = Math.max(near - 34, ROLLS + 1); s <= Math.min(near + 34, next - 6); s += 4) {
      const goal = road.at(s - ROLLS);
      for (let turns = -3; turns <= 3; turns += .5) for (const bow of bows({ x: hull.x, z: hull.z, yaw: hull.yaw + turns }, goal)) all.push({ s, turns, bow, cost: bow.reduce((sum, [, long]) => sum + long, 0) + Math.abs(turns) * 4 + Math.max(near - s, 0) * .25 + Math.max(s + 14 - next, 0) * .8 });
    }
    let best = null;
    for (const { s, turns, bow, cost } of all.sort((a, b) => a.cost - b.cost).slice(0, 30)) {
      const points = [{ x: hull.x, z: hull.z, yaw: hull.yaw + turns, far: 0 }];
      for (const [bends, long] of bow) for (let left = Math.ceil(long / 1.2), d = long / left; left > 0; left--) {
        const { x, z, yaw, far } = points.at(-1), more = -bends * d / BEND, middle = yaw + more / 2;
        points.push({ x: x - Math.sin(middle) * d, z: z - Math.cos(middle) * d, yaw: yaw + more, far: far + d });
      }
      const lands = points.at(-1).far;
      for (const p of points) p.y = Math.max(above(p.x, p.z), Math.min(p.far * .5, 3.2));
      for (let d = 1; d <= ROLLS; d++) points.push({ ...road.at(s - ROLLS + d), far: lands + d });
      const ends = points.at(-1).y;
      glides(points, points.map(({ y }) => y), CLIMBS, SINKS_BY).forEach((y, i) => { points[i].y = y; });
      const costs = cost + Math.max(...points.map(({ y }) => y)) * 1.2 + Math.max(points[0].y - 1.6, 0) * 4 + (points.at(-1).y - ends) * 8;
      if (!best || costs < best.costs) best = { costs, points };
    }
    const { points } = best ?? {};
    for (let again = 0; points && again < 2; again++) points.map((_, i) => points.slice(Math.max(i - 2, 0), i + 3).reduce((sum, { y }) => sum + y, 0) / Math.min(i + 3, 5, points.length - i + 2)).forEach((y, i) => { if (i > 1 && i < points.length - 3) points[i].y = y; });
    return points;
  }

  function flies(dt) {
    const last = way.length - 1, left = way[last].far - far;
    if (now > LAUNCH) speed += ((left < 15 ? 8 : 13) - speed) * (1 - Math.exp(-2.2 * dt));
    far += speed * dt;
    if (far >= way[last].far - .05) return null;
    while (way[piece + 1].far < far) piece++;
    const a = way[piece], b = way[piece + 1], part = (far - a.far) / (b.far - a.far), slides = .9 * now * Math.exp(-2.5 * now), before = hull.yaw;
    hull.yaw = nose.follow(nose.value + wrap(way[Math.min(piece + Math.round(speed / 3), last)].yaw - nose.value), mix(.75, .4, smooth(.5, 1.2, now)), dt);
    const rate = turn.follow((hull.yaw - before) / dt, .3, dt), low = smooth(1, 7, left);
    heel.step(dt, (clamp(rate * .42, -.6, .6) - world.hands.steer * .12 + .03 * Math.sin(now * 4)) * low);
    dips.step(dt, Math.atan2(b.y - a.y, b.far - a.far) * .85 * low + .04 * smooth(9, 3, left));
    lift.step(dt, 1.25 * (1 - smooth(3, 12, far)) + .08);
    hull.x = mix(a.x, b.x, part); hull.z = mix(a.z, b.z, part);
    return { x: hull.x + hull.sx * slides, y: mix(a.y, b.y, part) + lift.value, z: hull.z + hull.sz * slides, yaw: hull.yaw, pitch: dips.value, roll: heel.value };
  }

  // ---------- in winter

  /** The water freezes around the car, before the usual hand lifts it out. */
  function freezes() {
    done = begin(end);
    if (!done) return;
    go('freezes');
    chills++; strikes = idle = 0; lifted = false; frost = 1;
    grown.set(0);
  }

  /** The hand has let go, and there it stands. */
  function stands() {
    const p = car.line.at(car.s);
    go('glides');
    Object.assign(stone, { line: car.line, s: car.s, side: car.side, v: 0, drift: 0, angle: 0, forth: Math.cos(car.yaw - p.yaw) < 0 ? -1 : 1, turns: car.side > 0 ? 1 : -1 });
    hull.yaw = car.yaw; hull.x = car.x; hull.z = car.z;
    drive.hold((_, dt) => { now += dt; return moves[act]?.(dt) ?? null; }, { loose: 0, keeps: Infinity, stands: true, ends: how => (how === 'dropped' ? lets() : end()) });
    play('thud', { at: car, pitch: 1.2 }); play('clack', { at: car, pitch: .7 }); play('ice', { at: car, pitch: .7 });
    shake(.35);
    look.burst('snow' in {} ? 'snow' : 'powder', 14, { x: car.x, y: car.y + .1, z: car.z }, { wide: 1.6, out: 2.4, up: .8, colors: FROST });
    const [aside, away, up] = SEATS.glides;
    side = hidden(1) > hidden(-1) ? -1 : 1;
    seat.around.set(hull.yaw + side * aside * DEGREE * .4); seat.far.set(away * .9); seat.up.set(up); seat.ahead.set(1); seat.y.set(car.y);
    film(0);
    back = watch({ at: () => eye, look: () => gaze, lens: 40, comes: .8, goes: 1, seconds: Infinity });
  }

  /** The block glides along the road like a curling stone, and the road guides it. angle: how far it has turned. */
  function slides(dt, { steer, gas, brake }, angle, up) {
    const { line, forth } = stone, half = line.width(stone.s) / 2 - 1.2;
    stone.v = Math.max(stone.v + (gas * 5.5 - brake * 5 - stone.v * .3) * dt, 0);
    stone.drift += (steer * forth * 7 - stone.side * 3 - stone.drift * 1.2) * dt;
    stone.side += stone.drift * dt;
    if (Math.abs(stone.side) > half) { stone.side = Math.sign(stone.side) * half; stone.drift *= -.5; }
    stone.s = clamp(stone.s + forth * stone.v * dt, 1, line.length - 1);
    const p = line.at(stone.s, stone.side), climbs = Math.atan2(line.at(stone.s + 1.5, stone.side).y - line.at(stone.s - 1.5, stone.side).y, 3) * forth;
    hull.yaw = p.yaw + (forth < 0 ? Math.PI : 0);
    return { x: p.x, y: p.y + up, z: p.z, yaw: hull.yaw + angle, pitch: climbs * Math.cos(angle), roll: climbs * Math.sin(angle) };
  }

  /** It breaks, and the car stands on its wheels again. */
  function breaks() {
    go('bursts');
    stone.angle = wrap(stone.angle);
    const cos = Math.cos(car.yaw), sin = Math.sin(car.yaw);
    splinters = splintersOf().map(({ faces, x, y, z }) => {
      const out = [cos * x + sin * z, cos * z - sin * x], far = Math.hypot(...out) || 1, fast = 2 + Math.random() * 3;
      return { faces, x: car.x + out[0], y: car.y + y, z: car.z + out[1], yaw: car.yaw, pitch: 0, roll: 0, vx: out[0] / far * fast + car.vx * .7, vy: 1.5 + y * 1.4 + Math.random() * 2, vz: out[1] / far * fast + car.vz * .7, spins: [Math.random() * 8 - 4, Math.random() * 8 - 4] };
    });
    play('crunch', { at: car }); play('ice', { at: car, pitch: 1.5 });
    shake(.4);
    look.burst('powder', 30, { x: car.x, y: car.y + 1, z: car.z }, { wide: 2, out: 4, up: 3, colors: FROST });
    look.burst('confetti', 40, { x: car.x, y: car.y + 1.4, z: car.z }, { wide: 1.6, out: 3.4, up: 5, colors: FROST });
  }

  // ---------- one thing leads to another

  /** The boat has reached a beach. */
  function runsUp() {
    if (calm) return returns();
    go('lands');
    if (hidden(side) > hidden(-side) + .8) side = -side;
    far = 0;
    play('plop', { at: car, pitch: .6 });
    play('thud', { at: car, pitch: .8 });
    shake(.2);
  }

  /** Nobody steers, so the wind takes the paper. */
  function blows() {
    way = calm ? null : wayHome();
    if (!way) return returns();
    const views = [side, -side].map(lookouts), [here, there] = views.map(view => view.reduce((sum, high, i) => sum + Math.max(high - way[i].y - SEATS.flies[2], 0), 0));
    if (here > there * 1.2 + 4) side = -side;
    clear = here > there * 1.2 + 4 ? views[1] : views[0];
    go('flies');
    far = piece = speed = 0;
    for (const one in boat) wants[one] = 0;
    for (const one in plane) { plane[one].set(one === 'size' ? 1 : 0); wants[one] = one === 'size' ? 1 : 0; }
    turn.set(0); nose.set(hull.yaw);
    lift.set(lift.value - way[0].y);
    play('gust', { at: car });
    play('cloth', { at: car });
  }

  /** Whoever prefers less motion is back on the road in the next picture, and wears the hat already. */
  function returns() {
    drive.rescue();
    small.open.set(1);
    wears();
  }

  function wears() {
    worn = world.wear('roof', hat, { at: SITS, ends: () => { worn = null; if (act === 'worn') flutters(); } });
    go('worn');
    foam = 0;
    play('fold', { at: car, pitch: 1.7 });
    play('plop', { at: car, pitch: .8, volume: .6 });
    found('boat');
  }

  /** The wind takes the hat. */
  function flutters() {
    go('flutters');
    speed = Math.hypot(car.vx, car.vz) * .5;
    Object.assign(sheet, { x: hat.position.x, y: hat.position.y, z: hat.position.z, yaw: car.yaw });
    hat.rotation.setFromQuaternion(hat.quaternion, 'YXZ');
    play('gust', { at: car });
  }

  /** What the car does, in steps of 1/120 s. */
  const moves = {
    rises: dt => swims(dt, now > 1.3 || calm ? world.hands : NOBODY, now > AFLOAT - .15 || calm ? SWIMS : now > .08 ? LIES : car.y, smooth(1.4, 2.4, now)),
    sails: dt => swims(dt, world.hands, SWIMS - .55 * soggy, 1),
    lands, flies,
    glides: dt => slides(dt, now > .3 ? world.hands : NOBODY, stone.angle += stone.turns * (now > .3 ? .25 + stone.v * .13 : 0) * dt, LIFTS + .5 * Math.exp(-9 * now) * Math.abs(Math.sin(now * 16))),
    bursts: dt => { const part = clamp(now / UNTURNS), pose = slides(dt, NOBODY, stone.angle * (1 - smooth(0, 1, part)), LIFTS * (1 - part) + .5 * Math.sin(part * Math.PI)); return part < 1 ? pose : null; },
  };

  /** The paper has let go of the car. */
  function lets() {
    if (act === 'bursts') { free(); found('ice'); return; }
    if (act !== 'lands') free();
    if (act === 'lands') {
      go('folds');
      lift.set(0); wants.left = wants.right = 1.35;
      for (const one in small) { small[one].set(one === 'thin' ? 1 : 0); wants[one] = small[one].value; }
    } else if (act === 'flies') {
      go('leaves');
      Object.assign(sheet, { x: car.x, y: car.y, z: car.z, yaw: car.yaw, pitch: 0, roll: 0 });
      speed = Math.hypot(car.vx, car.vz) + 2;
      wants.keel = 0;
      play('thud', { at: car, volume: .7 });
      found('boat');
    } else end();
  }

  // ---------- what the paper does

  const ticks = {
    freezes(dt) {
      grown.step(dt, 1);
      frost = Math.max(frost - dt * .55, 0);
      if (told < 4 && t > told * .2) {
        play('ice', { at: car, pitch: .8 + told * .2 });
        look.burst('powder', 6, { x: car.x, y: Math.max(car.y, 0) + .3 + told * .4, z: car.z }, { wide: 1.8, out: 1.2, up: .8, colors: FROST });
        told++;
      }
      if (car.carried) lifted = true; else if (lifted) stands(); else if (t > 2.5) end();
    },
    glides(dt) {
      const { gas, hop, horn } = world.hands, next = stone.line === road ? story.find(({ s }) => s > stone.s)?.s ?? Infinity : stone.line.length;
      grown.step(dt, 1);
      frost = Math.max(frost - dt * .55, 0);
      idle = gas ? 0 : idle + dt;
      if (t > .8 && (t > GLIDES || idle > BORED || next - stone.s < NEXT + stone.v * .5)) breaks();
    },
    bursts(dt) {
      for (const one of splinters) {
        one.vy -= 13 * dt;
        one.x += one.vx * dt; one.y += one.vy * dt; one.z += one.vz * dt;
        one.pitch += one.spins[0] * dt; one.roll += one.spins[1] * dt;
        const low = ground.height(one.x, one.z) + .15;
        if (one.y < low) { one.y = low; one.vy *= -.35; one.vx *= .6; one.vz *= .6; one.spins[0] *= .5; one.spins[1] *= .5; }
      }
      if (t > 2.8) end();
    },
    rises(dt) {
      if (told < FOLDS.length && t > FOLDS[told][1]) {
        wants[FOLDS[told][0]] = 1;
        play('fold', { at: car, pitch: .85 + told * .08 });
        shake(.12);
        told++;
      }
      if (t > AFLOAT + .1) { go('sails'); play('ship', { at: car }); }
      splashes(dt);
    },
    sails(dt) {
      const { steer, gas, brake } = world.hands, steers = Math.abs(steer) > .15;
      alone = steers ? 0 : alone + dt * (gas || brake ? .7 : 1);
      if (steers) steered += dt;
      pressed = touches && gas && Math.hypot(hull.sx, hull.sz) < 1.5 ? pressed + dt : 0;
      splashes(dt);
      if (count % 3 === 2 && young.length < BESIDE.length / 2 && t > .2 + young.length * .3 && !calm) hatches();
      if ((yaw = landing()) !== undefined) return runsUp();
      const wet = !dried && soaks(dt), over = alone > (steered > .8 ? PLAYS : PATIENT) || pressed > .7;
      if (over && !wet) blows();
      else if (dried && soggy === 1) { go('rises', .3); for (const one in boat) wants[one] = 0; }
    },
    lands(dt) {
      if (!told && t > OPENS) { told = 1; wants.bow = -.12; play('fold', { at: sheet, pitch: .8 }); play('thud', { at: sheet, pitch: 1.3, volume: .5 }); }
      if (told === 1 && far > 6) { told = 2; wants.bow = 1; play('fold', { at: sheet }); }
      if (t < .5) splashes(dt);
    },
    /** The empty boat is pressed flat, folded in half, once more, and flies onto the roof. */
    folds(dt) {
      if (told < 3 && t > [0, ...HALVES][told]) { wants[['thin', 'first', 'second'][told]] = told ? 1 : .04; lift.push(2.6); play('fold', { at: sheet, pitch: 1.15 + told * .15 }); told++; }
      for (const one of ['thin', 'first', 'second']) small[one].step(dt, wants[one]);
      lift.step(dt, 0);
      if (done && t > FLIES - .2) free();              // the camera goes back to the car together with the hat
      if (t > FLIES + ARRIVES) wears();
    },
    /** It sits there until the car is too fast for it. */
    worn(dt) {
      small.open.step(dt, 1);
      foam = Math.max(foam + (Math.hypot(car.vx, car.vz) > FAST ? dt : -dt), 0);
      if (foam > .4) { worn(); worn = null; flutters(); }
    },
    flutters(dt) {
      small.open.step(dt, .6);
      speed *= Math.exp(-.8 * dt);
      sheet.x -= Math.sin(sheet.yaw) * speed * dt; sheet.z -= Math.cos(sheet.yaw) * speed * dt; sheet.y += (4.2 * smooth(0, .4, t) + 1.2 * Math.sin(t * 6)) * dt;
      hat.position.set(sheet.x, sheet.y, sheet.z);
      if (!calm) hat.rotation.set(1.2 * Math.sin(t * 4.1), hat.rotation.y + 5 * dt, .9 * Math.sin(t * 5.3 + 1));
      hat.scale.setScalar(1 - smooth(1.8, 2.8, t));
      if (t > 2.8) end();
    },
    flies() {
      if (told < TURNS.length && t > TURNS[told][1]) {
        wants[TURNS[told][0]] = 1;
        folded = 'plane';
        if (!told) wants.size = 1.3;
        play('fold', { at: car, pitch: 1 + told * .1 });
        told++;
      }
    },
    /** The plane slips away below the car and flies on alone. */
    leaves(dt) {
      speed += (13 - speed) * (1 - Math.exp(-3 * dt));
      const free = smooth(.5, 1.6, t);
      sheet.yaw += free * .5 * dt;
      sheet.pitch = .42 * free; sheet.roll = -.35 * free;
      sheet.x -= Math.sin(sheet.yaw) * speed * dt; sheet.z -= Math.cos(sheet.yaw) * speed * dt;
      sheet.y = Math.max(sheet.y + Math.sin(sheet.pitch) * speed * dt, ground.height(sheet.x, sheet.z) + .08);
      if (t > .5) wants.keel = 1;
      sheet.size = 1 - smooth(2.6, 3.6, t);
      if (t > 3.6) end();
    },
  };

  /** Water runs off the paper, and foam lies behind the boat. */
  function splashes(dt) {
    if ((foam -= dt) > 0) return;
    foam = world.weak ? .14 : .07;
    const fast = Math.hypot(hull.sx, hull.sz), near = (right, y, behind) => { const [x, z] = at(right, behind); return { x, y, z }; };
    if (act === 'rises' && t < .9) for (let i = 0; i < 4; i++) look.burst('water', 3, near((Math.random() * 2 - 1) * 2.8, .1, (Math.random() * 2 - 1) * 4), { wide: .3, out: 1.6, up: 2.2, colors: FOAM });
    else if (fast > 1.5) for (const side of SIDES) {
      const drifts = { wide: .2, out: .3, up: .1, vx: side * Math.cos(hull.yaw) * .8, vz: -side * Math.sin(hull.yaw) * .8, colors: FOAM };
      look.burst('powder', 1 + fast * .3, near(side * 1.2, .05, 1.9), drifts);
      if (fast > 4) look.burst('water', 1, near(side * .4, .1, -3.6), { ...drifts, out: .8, up: 1.2 });
    }
  }

  /** Two lines of foam that drift apart behind the boat. */
  function trails() {
    const [x, z] = at(0, 2.6), fast = Math.hypot(hull.sx, hull.sz), first = wake[0], far = first ? Math.hypot(x - first.x, z - first.z) : Infinity;
    const born = { x, z, right: Math.cos(hull.yaw), behind: -Math.sin(hull.yaw), strong: smooth(.6, 4, fast), at: hull.time, far: (first?.far ?? 0) + Math.min(far, WAKE.every) };
    if (far >= WAKE.every) { wake.unshift(born); wake.length = Math.min(wake.length, WAKE.most); }
    for (const side of SIDES) paper.trail([born, ...wake].map(one => {
      const old = clamp((hull.time - one.at) / WAKE.fades), out = side * (.95 + 1.5 * old);
      return { x: one.x + one.right * out, z: one.z + one.behind * out, ox: one.right, oz: one.behind, wide: .3 + .6 * Math.sqrt(old), far: one.far, old: 1 - (1 - old) * one.strong };
    }));
  }

  // ---------- the picture

  /** Something at this place, turned like this. Returns its matrix. */
  function posed({ x, y, z, yaw, pitch, roll }, size, up = 0, behind = 0) {
    pose.position.set(x, y + up, z); pose.rotation.set(pitch, yaw, roll); pose.scale.setScalar(size); pose.translateZ(behind); pose.updateMatrix();
    return pose.matrix;
  }

  /** What the boat or the plane looks like right now. */
  function shape() {
    if (folded === 'plane') return planeOf({ nose: plane.nose.value, sides: plane.sides.value, keel: plane.keel.value, flaps: .12 + .05 * Math.sin(t * 9) });
    return boatOf({ left: boat.left.value, right: boat.right.value, bow: boat.bow.value, stern: boat.stern.value, droop: act === 'rises' && !calm ? .5 * (1 - smooth(.25, .75, t)) : 0 });
  }

  /** Folded, the boat is an upright piece of paper, two meters long. Halfway to the roof it is a hat, still flat, and nobody has seen when. */
  function hats() {
    const part = clamp((t - FLIES) / ARRIVES), goes = smooth(0, 1, part), roof = drive.point(SITS), high = lift.value + 2.2 * Math.sin(part * Math.PI), turns = mix(sheet.yaw, car.yaw + 2.5 * Math.PI + wrap(sheet.yaw - car.yaw), goes);
    const there = { x: mix(sheet.x + Math.sin(sheet.yaw), roof.x, goes), y: mix(sheet.y + .7, roof.y + .4, goes) + high, z: mix(sheet.z + Math.cos(sheet.yaw), roof.z, goes), yaw: part < .5 ? turns : turns - Math.PI / 2, pitch: 0, roll: 0 };
    if (part < .5) paper.add(halved(shape(), small.thin.value, small.first.value, small.second.value), posed(there, 1, -.7, -1));
    else paper.add(hatOf(0), posed(there, 1, -.4));
  }

  /** The paper is folded anew for this picture. */
  function draw(dt) {
    paper.begin();
    paper.frost = frost;
    if (act === 'freezes' || act === 'glides' || act === 'bursts') {
      const { x, y, z, yaw, pitch, roll } = car;
      if (act === 'bursts') for (const one of splinters) paper.add(one.faces, posed(one, 1 - smooth(1.6, 2.7, t)));
      else paper.add(cubeOf(Math.max(grown.value, .02)), posed({ x, y, z, yaw, pitch, roll }, 1));
      return paper.end(car);
    }
    if (done && act !== 'lands' && act !== 'folds') Object.assign(sheet, { x: car.x, y: car.y, z: car.z, yaw: car.yaw, pitch: car.pitch, roll: car.roll });
    for (const [one, fold] of Object.entries(folded === 'boat' ? boat : plane)) fold.step(dt, wants[one]);
    paper.soaked = 1.5 * soggy;
    paper.closer = act === 'rises' && !calm ? .35 * (1 - smooth(.9, 1.5, t)) : 0;
    if (act === 'worn' || act === 'flutters') {
      hat.updateWorldMatrix(true, false);
      paper.add(hatOf(small.open.value), hat.matrixWorld);
    } else if (act === 'folds') hats();
    else {
      const { value } = plane.size, bigger = folded === 'plane' ? value : 1;
      paper.add(shape(), posed(sheet, sheet.size * bigger, -.03 - (act === 'rises' ? 1.3 * (1 - smooth(0, calm ? .8 : .3, t)) : 0), -3 * (bigger - 1) * sheet.size));
    }
    if (young.length) follows(dt);
    for (const one of young) {
      const { value } = one.fold, faces = one.form === 'plane' ? planeOf({ nose: value, sides: value, keel: value, flaps: .14 + .06 * Math.sin(t * 9 + one.phase) }) : [...boatOf({ left: value, right: value, bow: value, stern: value }), ...peakOf(value)];
      paper.add(faces.map(face => face.map(([x, y, z, u, v]) => [x, y, z, u * .4, v * .4 - .6])), posed(one, YOUNG * flock.size));                               // their squares are larger, so that one still sees them
    }
    if (act === 'sails' || act === 'lands') trails();
    paper.end(act === 'worn' ? car : sheet);
  }

  return {
    tick(dt) {
      tired = Math.max(tired - dt, 0);
      soaked = car.wet > DEEP && !done && !car.carried ? soaked + dt : 0;
      if (Math.hypot(car.x - NEAR.x, car.z - NEAR.z) < NEAR.r && !calm) invites(dt);
      if (soaked > SINKS && !tired) { soaked = 0; if (act) end(); if (car.x > SUMMER) catches(); else freezes(); }
      if (!act) return;
      t += dt;
      ticks[act](dt);
      if (!act) return;
      if (dried || act !== 'sails') soggy = Math.max(soggy - dt * 3, 0);
      if (done && back) film(dt);
      draw(dt);
    },
    /** The horn of a ship, and all small boats answer. */
    honk() {
      if (act !== 'sails') return;
      play('ship', { at: car });
      young.forEach((one, i) => { later(.5 + i * .18, () => play('ship', { at: one, pitch: 2.1 + i * .3, volume: .4 })); });
      fleet().forEach(({ object: { position } }, i) => { const gap = Math.hypot(position.x - hull.x, position.z - hull.z); if (gap < HEARS) later(.4 + gap / 8, () => play('ship', { at: position, pitch: 1.6 + i * .25, volume: .5 })); });
    },
    rest() { if (act) end(); tired = 0; },
  };
}
