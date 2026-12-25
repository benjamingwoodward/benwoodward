// The water of the island gives back whoever drives into it, in its own way.
// In summer a huge sheet of graph paper comes up below the car and folds itself into a boat around it, and they sail on. Those who find a beach drive ashore over its bow, and
// then the boat is a hat. For everybody else the wind comes after a moment: the paper folds itself into a plane and flies them home.
// Everything on the island began with a drawing on graph paper. This is that sheet, and now it carries a whole car.
// In winter the river freezes around the car. A hand puts the block of ice on the road, and there it glides and turns like a curling stone, until it breaks.
import * as T from 'three';
import { makeJump, makeSpring, smooth, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { outline } from '../solids.js';
import { story } from '../story.js';
import { clamp, mix } from './moves.js';

export const finds = { boat: 'Then a paper boat caught you', ice: 'Then you came out of the river as an ice cube' };

const DEGREE = Math.PI / 180, SIDES = [-1, 1], UP = new T.Vector3(0, 1, 0), NOBODY = { steer: 0, gas: 0, brake: 0 };
const SUMMER = -14;                                    // meters: the water west of here is as cold as ice
const DEEP = .7, SINKS = .55, TIRED = 6;               // meters of water around a car that floats, for how many seconds it does before something comes, and until it can happen again. drive.js would bring it back after 1.4
const HIGHEST = 7;                                     // meters that the camera climbs above the car at most, to look over something
const FOAM = ['#e6f2fa', '#bcd8ec', '#ffffff'], FROST = ['#ffffff', '#e3f3ff', '#b9def5'];

// ---------- the sheet and what becomes of it, in meters
const WIDE = 3, LONG = 4;                              // half its size
const FLOOR = 1.05, STRAIGHT = 1.75, WALL = 1.2;       // the boat: half the width of its floor, half the length of its straight part, and how high its sides reach before their edge is folded over
const BOW = 4.2;                                       // from its middle to its tip
const LIES = .3, SWIMS = -.2;                          // above the sea: the sheet when it lies on the water, and the floor of the boat
const HAT = { wide: .86, deep: .4, high: .98, brim: .34 }, SMALL = 2.2, SITS = [0, 1.84, .1];            // how much smaller its squares are than those of the boat, and where it sits on the car

// ---------- the voyage
const FOLDS = [['left', .95], ['right', 1.18], ['stern', 1.42], ['bow', 1.66]], AFLOAT = 1.75;           // seconds after the paper has come up: the boat folds itself, and it swims
const PATIENT = 2, PLAYS = 4;                          // seconds without anybody at the wheel until the wind comes, and the same for somebody who has steered before
const OUTSIDE = 32;                                    // meters from the road, that is a good 20 from the shore. Further out the wind turns the boat back
const SOAKS = 2.8;                                     // seconds until the paper is too soggy to carry a car
const STEEP = .72, OPENS = .55, OUT = .9, INLAND = 6.5;                                                  // a beach: how much it may rise with every meter. The bow falls open, the car drives, and so many meters further it is ashore
const HALVES = [.22, .44], FLIES = .7, ARRIVES = .75;  // seconds: the boat is pressed flat, folded in half, once more, it flies to the roof, and so long that takes
const GUST = 7.6;                                      // m/s. Then the wind takes the hat
const LAUNCH = .42, TURNS = [['nose', .4], ['sides', .58], ['keel', .76]];                               // seconds: the boat has unfolded and rises, and it folds itself into a plane
const BEND = 9, CLIMBS = .7, SETTLES = .5, ROLLS = 9;  // the plane: meters around which it turns, how steeply it rises and comes down, and meters that it rolls along the road
const WAKE = { every: 1.1, most: 13, fades: 2.6 };     // meters between two points of the wake, how many of them, and how many seconds they live
const START = { x: 61, z: 46, r: 46 }, SEES = 38, HEARS = 45, FLEET = [1.5, 1.25, 1.05];                 // the paper boats at the start: where they are, from how far they see and hear somebody, and half their length, in meters
const YOUNG = .32, ROPE = 2.5;                         // the small ones that follow: how big they are, compared to the big one, and meters from one to the next
const BESIDE = [[-3.7, 2.5], [4.2, -1.5], [-1.5, 6.2], [3.7, 2.5], [-3.9, -1.5], [0, -7]];               // where they may come up: meters to the side of the big one where the camera stands, and behind it
const FLIGHT = [[-3, 1.8, 3], [3, 1.6, 3.6], [.4, 3, 5.4]];                                              // and their places in the air: to the right, up, behind
/** Where the camera is: degrees to the side of the car, meters away from it and above it, how many meters in front of it it looks, and about how many seconds it takes to follow a turn. */
const SEATS = {
  rises: [56, 8.4, 3.2, 0, 1.2], sails: [15, 9.2, 2.4, 2, .6], leads: [26, 15.5, 6, -3, .8], tows: [7, 14, 7.5, -3.4, .8],
  lands: [34, 11.5, 3.8, 1, 1], folds: [30, 13.5, 4.8, 0, 1], flies: [20, 11, 3, 2, .8],
};
const UPRIGHT = 1.25;                                  // times as far away in the upright picture of a phone, or the boat would not fit into it. There the small ones swim below the big one, not beside it

// ---------- rocks. No car ever gets to them, so they are not among the solids
const CLIFFS = -38, OVERHANG = 2.9;                    // north of this z the whole shore is a wall of smooth rock. It reaches out over the water until that is so many meters deep
/** What stands in the sea and on the beaches further south: [x, z, radius, height of its top], in meters. The ones at [27.5, 66.5] and [23, 62.5] are the deck of the jetty at the start. */
const ROCKS = [
  [66, -31.5, 3, 2.5], [73, -33.5, 2, 1], [65, -28, 1.5, 2.5], [75, -31, .5, 1], [69.5, -19.5, 2, 2.5], [75.5, -14.5, 2.5, 1], [78.5, -13, 1, 1], [69, -10, 3, 2.5], [76.5, 1.5, 2, 1], [78.5, 3.5, .5, .5],
  [69.5, 8.5, 1.5, 2.5], [69, 16, 2.5, 3.5], [72, 18, 1.5, 3], [76, 22.5, 2.5, 1], [74, 22, 1, 1], [78.5, 24.5, 1, 1], [67, 27, 2, 3], [60.5, 35.5, 1.5, 2], [64, 41, 1.5, .5], [66, 42.5, .5, .5],
  [64, 47, 1, 1], [59, 44, 1, 1], [60.5, 45.5, 2.5, 1.5], [61.5, 46.5, 1.5, 1.5], [55.5, 42, 2, 1.5], [51, 49, 3, 2.5], [52, 52, 1, 2], [46, 55.5, 1, 1.5], [47.5, 66.5, 1, 1], [46.5, 66, 1.5, 1],
  [40.5, 60.5, 1, 2], [40.5, 64.5, 1, 1.5], [41, 69, 3, 1.5], [36.5, 63.5, 4, 3], [33, 62, 1.5, 3], [27.5, 66.5, 3.5, 1.5], [27.5, 72, .5, 1], [23, 62.5, 2, 1.5], [24, 70, 2.5, 1], [-1.5, 71.5, .5, 1],
  [-4, 69, 2, 1], [-8.5, 62, 1, .5],
];

// ---------- the block of ice
const CUBE = { wide: 1.35, low: -.16, high: 2.25, long: 2.7, edge: .2 };                                 // meters around the car: half its width, its lower and upper side, half its length, and how wide its edges are
const FREEZES = 1.15, LIFTS = 1.5, DRAFT = .55;        // seconds until it is frozen, and until the hand has put it down, and meters of it that are under water when it swims
const RESTS = .45, GLIDES = 6, BORED = 2.8, NEXT = 8;  // on the road: seconds that it stands still, until it breaks, the same without anybody at the pedal, and meters before a ring
const AWAY = 9.2, OVER = 2.9;                          // meters from the camera to the block, and how much higher it is
const WARNS = 1.1, SILENCE = .16, MELTS = 1.6;         // seconds between the first crack and the last, from there to the burst, and until all splinters are gone
const FISH = [0, 1.58, -1.66], ROOF = [0, 2.25, 1.2], BIG = 1.4;                                          // where the fish is frozen in and where it lands, in meters from the middle of the car, and how big it is, compared to fishOf
const DROPS = .55, FLOPS = 1.75;                       // seconds after the burst: it is on the roof, and it leaves

// ---------------------------------------------------------------- what is drawn on the sheet

/** A child has drawn this, and wrote beside it whether it works. The lines are the same as on the giant sheet beside the road, see DRAWING in art/places/child.py: strokes, and points of a photo. */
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
function drawing() {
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

// ---------------------------------------------------------------- paper and ice

/** What is not paper lies on the sheet too, but far beside it: the wake, the clear and the bright parts of the ice, the fish, and the sides of the splinters. */
const FOAMS = 100, CLEAR = -200, BRIGHT = -300, SCALES = -400, SHARDS = -500;

/** uCloser: it comes so many meters closer to the eye than it is, so that the strokes of the water do not cover it while it lies on them. */
const VERTEX = /* glsl */`
attribute vec2 aSheet; uniform float uCloser; varying vec3 vP, vN; varying vec2 vSheet;
void main() {
  vP = position; vN = normal; vSheet = aSheet;
  vec4 seen = viewMatrix * vec4(position, 1.), closer = projectionMatrix * (seen * vec4(vec3(1. - (aSheet.x > 50. ? .6 : uCloser) / length(seen.xyz)), 1.));
  gl_Position = projectionMatrix * seen; gl_Position.z = closer.z / closer.w * gl_Position.w;
}`;

/** uSoaked: how far the water has crept up, in meters above the sea. */
const PAPER = /* glsl */`
uniform vec3 uLampHere; uniform float uSoaked; uniform sampler2D uDrawn; varying vec3 vP, vN; varying vec2 vSheet;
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
  float brush = noise(vSheet * vec2(2.2, 9.)) * .6 + noise(vSheet * vec2(14., 3.)) * .4, drawn = texture2D(uDrawn, vSheet / vec2(6., 8.) + .5).r;
  vec3 c = mix(vec3(.985, .965, .915), vec3(1., .99, .96), brush);
  c = mix(c, vec3(.60, .74, .90), .85 * squares(vSheet / .3 + .02 * noise(vSheet * 1.7)));
  if (gl_FrontFacing) c = mix(c, vec3(.17, .20, .33), smoothstep(.25, .6, drawn) * (.82 + .18 * brush));
  c *= mix(vec3(1.), vec3(.66, .76, .86), smoothstep(.07, -.07, vP.y - uSoaked - .05 * noise(vSheet * 2.3)));
  vec3 front = lit(toLinear(c), vP, N, vec3(.95), uLampHere, 0.), through = lit(toLinear(c * vec3(1., .95, .86)), vP, -N, vec3(.95), uLampHere, 0.);
  put(max(front, through * .82), 1.);
}`;

/** Painted like glass: next to nothing face-on, bright edges, and a few long strokes across. Splinters have sides of one color each. uFrost: how white it is, 0 to 1. */
const ICE = /* glsl */`
uniform vec3 uLampHere; uniform float uFrost; varying vec3 vP, vN; varying vec2 vSheet;
/* The fish that is frozen in, very surprised. Its middle is at 0, 0, and it looks to the left. */
void fish(vec2 at, vec3 N) {
  float eye = length(at - vec2(-.30, .06)), mouth = length((at - vec2(-.60, -.03)) * vec2(1., .8));
  vec3 c = mix(vec3(1., .98, .88), vec3(.05, .60, .62), smoothstep(-.12, .04, at.y + .05 * noise(at * 14.)));
  c *= 1. - .35 * smoothstep(.45, .55, noise(vec2(at.x * 11., at.y * 2.))) * smoothstep(-.16, -.08, at.x);
  if (mouth < .07) c = vec3(.25, .07, .08);
  if (eye < .115) c = eye < .042 ? vec3(.05, .06, .12) : vec3(1.);
  put(lit(toLinear(c), vP, normalize(N + vec3(0., .8, 0.)), vec3(.95), uLampHere, .12), 1.);
}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); N *= dot(N, V) < 0. ? -1. : 1.;
  float near = smoothstep(2., 5.5, distance(cameraPosition, vP));                                         /* nothing hides the view right in front of the eye */
  if (vSheet.x < -450.) {
    float tone = hash(vec2(floor(vSheet.x + .5), 3.)), brush = noise(vP.xy * vec2(3., 7.) + vP.z);
    put(lit(toLinear(mix(vec3(.46, .70, .95), vec3(1.), tone + .25 * (brush - .5))), vP, N, vec3(.95), uLampHere, .16 * tone), mix(.30, .94, tone) * near);
    return;
  }
  if (vSheet.x < -350.) { fish(vSheet - vec2(${SCALES}., 0.), N); return; }
  bool bright = vSheet.x < -250.; vec2 at = vSheet - vec2(bright ? ${BRIGHT}. : ${CLEAR}., 0.);
  float across = at.x * .7 + at.y, along = at.x - at.y * .7, brush = noise(at * vec2(2.3, 7.) + 3.), slant = 1. - dot(N, V);
  float stroke = smoothstep(.66, .70, noise(vec2(across * 3.4, along * .35)) * .75 + noise(vec2(across * 13., along * 1.4)) * .25);
  float white = clamp(uFrost * 1.9 - .9 * noise(at * 5.), 0., 1.), much = bright ? .62 + .3 * brush : .10 + .55 * slant * slant * slant + .42 * stroke;
  vec3 c = mix(vec3(.97, .99, 1.), vec3(.62, .84, .96), bright ? brush * .7 : 1. - .8 * stroke - .2 * slant);
  float needles = noise(vec2(across * 21., along * 1.7)) * .5 + noise(vec2(along * 19., across * 1.4)) * .5;
  c = mix(c, mix(vec3(1.), vec3(.76, .87, .98), smoothstep(.30, .75, needles)), white);                    /* frost */
  put(lit(toLinear(c), vP, normalize(N + vec3(0., 1.2 * white, 0.)), vec3(.95), uLampHere, 0.), mix(much, .95, white) * near);
}`;

/** Something that is folded anew for every picture, and drawn at once. most: how many pieces between three corners it has at most. */
function makeFolds({ look, stage, put, lamplight }, { name, most, fragment, uniforms, ...options }) {
  const [position, normal, sheet] = [3, 3, 2].map(size => new T.BufferAttribute(new Float32Array(most * 3 * size), size).setUsage(T.DynamicDrawUsage));
  const shape = new T.BufferGeometry().setAttribute('position', position).setAttribute('normal', normal).setAttribute('aSheet', sheet);
  const values = { uLampHere: { value: new T.Vector3() }, uCloser: { value: 0 }, ...uniforms }, mesh = new T.Mesh(shape, look.material(VERTEX, fragment, { uniforms: values, side: T.DoubleSide, ...options }));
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
        position.setXYZ(at, x + ox * wide * side, .06, z + oz * wide * side); normal.setXYZ(at, old, 1, 0); sheet.setXY(at, FOAMS + (1 + side) / 2, far);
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

const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/**
 * The sheet on its way to a boat. left, right, bow, stern: 0 lies flat, 1 is folded. droop: radians that its edges hang down, as long as they are flat.
 * Its middle is the origin, the bow looks to -z.
 */
function boatOf({ left, right, bow, stern, droop = 0 }) {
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

/** The pointed middle that every small paper boat has. In the big one a car sits there. up: 0 to 1. */
const peakOf = up => SIDES.map(side => [[side * .3, .7, -2.3, 0, -3], [side * .3, .7, 2.3, 0, 3], [0, .7 + 4 * up, 0, side * 4, 0]]);

/** Turns a point of the flat sheet down around the line from a to b. All of them are [x, z]. */
function under([x, z], [ax, az], [bx, bz], angle) {
  const dx = bx - ax, dz = bz - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), fx = ax + dx * t, fz = az + dz * t, cos = Math.cos(angle);
  return [fx + (x - fx) * cos, -Math.hypot(x - fx, z - fz) * Math.sin(angle), fz + (z - fz) * cos];
}

/** The sheet on its way to a paper plane. nose: its front corners are folded under, sides: its edges too, keel: its middle goes down. flaps: radians that the wings are bent up. */
function planeOf({ nose, sides, keel, flaps }) {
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
      const tip = cloth(end * wide, 0, 0);
      const [a, b, c, d] = [edge(end * wide, 0, 0), edge(0, 0, side * deep * open), edge(0, brim, side * out), edge(end * (wide + .06), brim, side * .07)];
      faces.push([tip, middle, top], [a, b, c], [a, c, d]);
    }
  }
  return faces;
}

// ---------------------------------------------------------------- the block of ice

/** The block with its rounded edges. grown: 0 to 1, how high it is already. */
function cubeOf(grown) {
  const { wide, low, high, long, edge } = CUBE, half = [wide, (high - low) / 2, long], faces = [];
  /** One of the three points at the corner with these signs, the one on the side that looks along this axis. */
  const corner = (axis, signs) => { const [x, y, z] = signs.map((sign, k) => sign * (half[k] - (k === axis ? 0 : edge))); return [x, low + (y + half[1]) * grown, z]; };
  const signs = (axis, way, i, j) => { const all = [way, way, way]; all[(axis + 1) % 3] = i; all[(axis + 2) % 3] = j; return all; };
  const square = ([a, b, c, d]) => faces.push([a, b, c], [a, c, d]);
  for (let axis = 0; axis < 3; axis++) for (const way of SIDES) {
    const next = (axis + 1) % 3, along = (axis + 2) % 3, own = axis * 3 + way * 9;                          // own: every side has other strokes
    square([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = corner(axis, signs(axis, way, i, j)); return [...p, CLEAR + own + p[axis === 2 ? 0 : 2], p[axis === 1 ? 0 : 1]]; }));
    for (const other of SIDES) {
      square([[axis, -1], [next, -1], [next, 1], [axis, 1]].map(([side, end]) => [...corner(side, signs(axis, way, other, end)), BRIGHT + own + other + (side === next ? edge : 0), end * half[along]]));
      if (axis === 0) for (const end of SIDES) faces.push([0, 1, 2].map(side => [...corner(side, [way, other, end]), BRIGHT + (side === 1 ? edge : 0), side === 2 ? edge : 0]));
    }
  }
  return faces;
}

/** Of these faces around a middle, those that look away from the eye come first, or they would be painted over the others. All of it is seen from the car. */
function farFirst(faces, eye) {
  const middle = [0, (CUBE.low + CUBE.high) / 2, 0], from = (a, b) => a.slice(0, 3).map((value, k) => value - b[k]);
  const looksHere = ([a, b, c]) => {
    const [px, py, pz] = from(b, a), [qx, qy, qz] = from(c, a), out = [py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx], dot = way => out[0] * way[0] + out[1] * way[1] + out[2] * way[2];
    return dot(from(a, middle)) * dot(from(eye, a)) > 0;
  };
  const near = faces.filter(looksHere);
  return [faces.filter(face => !near.includes(face)), near];
}

/** The sides of the block in eight panes. Each has its corners, a point `hub` where it will break, and the ends of the cracks around it. Nobody sees its lower side. */
function panesOf() {
  const { wide, low, high, long } = CUBE, panes = [];
  for (const [axis, way] of [[0, -1], [0, 1], [1, 1], [2, -1], [2, 1]]) for (const [from, to] of axis === 2 ? [[-1, 1]] : [[-1, 0], [0, 1]]) {
    /** A point on this side. u: along it, v: across, both from -1 to 1. */
    const on = (u, v) => { const [x, y, z] = [[way, v, u], [v, way, u], [u, v, way]][axis]; return [x * wide, (low + high) / 2 + y * (high - low) / 2, z * long]; };
    const corners = [on(from, -1), on(to, -1), on(to, 1), on(from, 1)], hub = on(mix(from, to, .3 + Math.random() * .4), Math.random() * .8 - .4);
    const short = corners.map((corner, i) => between(hub, between(corner, corners[(i + 1) % 4], .3 + Math.random() * .4), .35 + Math.random() * .3));
    panes.push({ axis, way, corners, hub, cracks: [...corners, ...short] });
  }
  return panes;
}

/** The cracks of a pane, thin splinters of white. far: 0 to 1, how far they reach. */
const cracksOf = ({ axis, way, hub, cracks }, far) => cracks.map(end => {
  const along = end.map((value, k) => value - hub[k]), thin = .035 / Math.hypot(...along), across = [0, 0, 0], one = (axis + 1) % 3, two = (axis + 2) % 3;
  across[one] = -along[two] * thin; across[two] = along[one] * thin; across[axis] = way * .012;
  return [[...hub.map((value, k) => value + across[k]), BRIGHT, 0], [...hub.map((value, k) => value - (k === axis ? -across[k] : across[k])), BRIGHT + .07, 0], [...hub.map((value, k) => value + along[k] * far), BRIGHT, 1]];
});

/** What is left of a pane when it breaks: four splinters, { x, y, z, faces }. Their points are counted from there. */
const splintersOf = ({ axis, way, corners, hub }) => corners.map((corner, i) => {
  const all = [corner, corners[(i + 1) % 4], hub], [x, y, z] = [0, 1, 2].map(k => (all[0][k] + all[1][k] + all[2][k]) / 3 - (k === axis ? way * .3 : 0));
  const [a, b, c] = all.map(([px, py, pz]) => [px - x, py - y, pz - z]), tip = [0, 0, 0];
  return { x, y, z, faces: [[a, b, c], [a, b, tip], [b, c, tip], [c, a, tip]].map(face => { const tone = SHARDS + Math.floor(Math.random() * 40); return face.map(point => [...point, tone, 0]); }) };
});

/** A fish, one meter and a quarter long. It looks to -z, and its tail is bent aside by so many meters. */
function fishOf(bend) {
  const put = (x, y, z) => [x, y, z, SCALES + z, y], nose = put(0, -.02, -.62), up = put(0, .25, -.1), down = put(0, -.24, -.08), root = put(bend * .35, 0, .36), faces = [];
  for (const side of SIDES) {
    const cheek = put(side * .11, 0, -.14);
    faces.push([nose, up, cheek], [nose, cheek, down], [root, cheek, up], [root, down, cheek]);
  }
  return [...faces, [root, put(bend, .24, .64), put(bend * .8, 0, .5)], [root, put(bend * .8, 0, .5), put(bend, -.24, .64)], [up, put(0, .38, .1), put(bend * .1, .14, .16)]];
}

// ---------------------------------------------------------------- for both

const pose = new T.Object3D(), closest = {};             // the closest point of something solid
pose.rotation.order = 'YXZ';

/** The matrix of something at this place, turned like this. */
function posed({ x, y, z, yaw, pitch = 0, roll = 0 }, size = 1, up = 0, behind = 0) {
  pose.position.set(x, y + up, z); pose.rotation.set(pitch, yaw, roll); pose.scale.setScalar(size); pose.translateZ(behind); pose.updateMatrix();
  return pose.matrix;
}

/** How high the wall of rock on the northern shore reaches here, about. It is lower at both ends. */
const wall = (ground, x, z) => mix(-1, 2.7 + 2.7 * smooth(-28, -20, x) * smooth(42, 34, x), smooth(-4.4, -2.2, ground.height(x, z)));

/** How high the things reach that stand within so many meters of this point, -Infinity: there are none. crowns: how much of the leaves of a tree counts. */
function tallest({ ground, solids }, x, z, wide, crowns = 0) {
  let high = z < CLIFFS ? wall(ground, x, z) : -Infinity;
  for (const solid of solids.near(x, z)) if (!solid.off && outline(solid, x, z, closest).gap < wide + solid.crown * crowns) high = Math.max(high, solid.top);
  for (const [rockX, rockZ, r, top] of ROCKS) if (top > high && (x - rockX) ** 2 + (z - rockZ) ** 2 < (r + wide) ** 2) high = top;
  return high;
}

/** How high something has to be here to fly above the ground, the trees and the houses. */
const above = (world, x, z) => Math.max(Math.max(world.ground.height(x, z), 0) + 1.6, tallest(world, x, z, 2.4, .5) + .6);

/** How high the camera has to be at [toX, toZ], so that nothing hides what is at [x, y, z]. others: things that are not among the solids, { x, z, r }. */
function lookout(world, [fromX, y, fromZ], [toX, toZ], others = []) {
  let least = 0;
  for (const part of [.3, .5, .7, .85, 1]) {
    const x = mix(fromX, toX, part), z = mix(fromZ, toZ, part);
    let high = Math.max(world.ground.height(x, z), 0, tallest(world, x, z, .8, 1));
    for (const one of others) if (Math.hypot(one.x - x, one.z - z) < one.r + .8) high = Math.max(high, one.r * 1.8);
    least = Math.max(least, y + (high + .8 - y) / part);
  }
  return least;
}

/** The next ring after this road meter, where the car has to stop by itself. */
const ringAfter = (s, road) => story.find(ring => ring.id !== 'start' && ring.s > s)?.s ?? road.length;

// ---------------------------------------------------------------- summer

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
function gently(points, least, climbs, sinks) {
  const high = [...least], long = i => points[i].far - points[i - 1].far;
  for (let i = high.length - 1; i > 0; i--) high[i - 1] = Math.max(high[i - 1], high[i] - climbs * long(i));
  for (let i = 1; i < high.length; i++) high[i] = Math.max(high[i], high[i - 1] - sinks * long(i));
  return high;
}

/** The paper boat, and all that becomes of it. */
function makeVoyage(world) {
  const { car, drive, road, ground, solids, look, stage, play, watch, shake, begin, later, found, place, calm } = world;
  const paper = makeFolds(world, { name: 'paper boat', most: 190, fragment: PAPER, uniforms: { uSoaked: { value: 0 }, uDrawn: { value: drawing() } } });     // a big boat, three small ones, and a wake
  const hat = new T.Object3D(), turned = new T.Quaternion(), spring = (period, calms) => makeSpring({ period, calm: calm ? 1 : calms });
  hat.rotation.order = 'YXZ';
  const boat = { left: spring(.3, .42), right: spring(.3, .42), bow: spring(.32, .45), stern: spring(.32, .45) }, plane = { nose: spring(.26, .5), sides: spring(.26, .5), keel: spring(.3, .45), size: spring(.5, .7) };
  const small = { thin: spring(.3, .6), first: spring(.34, .5), second: spring(.34, .5), open: spring(.42, .3) }, wants = {};                              // the folds of the boat, the plane and the hat, and where they want to go
  const hull = { x: 0, z: 0, yaw: 0, v: 0, sx: 0, sz: 0, time: 0 }, lift = spring(.85, .42), heel = spring(1.1, .45), dips = spring(1.2, .4), turn = makeSoft(), course = makeSoft();
  const sheet = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, size: 1 }, flock = { ...sheet }, young = [], wake = [];                                     // where the paper is, what the small ones follow in the air, and they themselves
  const eye = [0, 0, 0], gaze = [0, 0, 0], seat = { around: makeSoft(), far: makeSoft(), up: makeSoft(), ahead: makeSoft(), y: makeSoft() };
  let act = null, t = 0, now = 0, told = 0;            // what goes on, since when, the same for the car, which moves in smaller steps, and how much of it has happened
  let count = 0, done = null, back = null, worn = null;                                                    // how often this has begun, what ends the show, what gives the camera back, and what takes the hat off
  let alone = 0, steered = 0, pressed = 0, touches = false;                                                // seconds without anybody at the wheel, with somebody, and with gas against something. touches: it does so right now
  let soggy = 0, dried = false, foam = 0, windy = 0;   // 0 is dry, 1 is as wet as paper can be. Whether it has folded itself anew, seconds until the next splash, and seconds that the wind has pulled at the hat
  let side = 1, folded = 'boat', yaw = 0;              // on which side the camera stands, what the paper is, and where the boat lands
  let way = null, clear = null, far = 0, piece = 0, speed = 0;                                             // the way of the plane, how high the camera has to be there, and how far it is

  /** The next act, or this one from so many seconds on. */
  const go = (next, from = 0) => { act = next; t = now = from; told = 0; };

  /** The visitor drives again, and the paper has a moment for itself. */
  function free() {
    back?.(); done?.();
    back = done = null;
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

  /** How high the camera has to be to see the car from this side, 1 or -1. When it drives ashore, the beach has to be seen as well. */
  function hidden(side) {
    const [aside, away] = SEATS[act], angle = hull.yaw + side * aside * DEGREE, { x, z } = base(), [seenX, seenZ] = act === 'lands' ? at(0, -BOW - 4) : [car.x, car.z];
    return lookout(world, [seenX, Math.max(car.y, 0) + 1, seenZ], [x + Math.sin(angle) * away, z + Math.cos(angle) * away], boats.map(({ object: { position: { x, z } }, r }) => ({ x, z, r })));
  }

  /** The same for every point on the way of the plane, so that the camera climbs before a tree or a wall comes, not behind it. It follows a turn a moment later than the plane. */
  function views(side) {
    const [aside, away] = SEATS.flies;
    return gently(way, way.map(({ x, y, z }, i) => {
      const angle = way[Math.max(i - 5, 0)].yaw + side * aside * DEGREE;
      return lookout(world, [x, y + 1, z], [x + Math.sin(angle) * away, z + Math.cos(angle) * away]);
    }), 1, .8);
  }

  /** The camera sails and flies along. */
  function film(dt) {
    const upright = stage.camera.aspect < 1, [aside, away, up, ahead, soft] = SEATS[act === 'sails' && young.length ? upright ? 'tows' : 'leads' : act], { around } = seat;
    const least = act === 'flies' ? clear[piece] : hidden(side), { x, z } = base();
    around.follow(around.value + wrap(hull.yaw + side * aside * DEGREE - around.value), act === 'sails' ? mix(1.6, soft, smooth(0, 2, t)) : soft, dt);
    seat.far.follow(away * (upright ? UPRIGHT : 1), 1.2, dt); seat.ahead.follow(ahead, 1.2, dt); seat.y.follow(Math.max(car.y, 0), .22, dt);
    seat.up.follow(Math.max(up + 2 * soggy, Math.min(least - seat.y.value, HIGHEST)), act === 'flies' ? .4 : 1, dt);
    eye[0] = x + Math.sin(around.value) * seat.far.value; eye[1] = seat.y.value + seat.up.value; eye[2] = z + Math.cos(around.value) * seat.far.value;
    gaze[0] = mix(x, car.x, .4) - Math.sin(hull.yaw) * seat.ahead.value; gaze[1] = seat.y.value + .9; gaze[2] = mix(z, car.z, .4) - Math.cos(hull.yaw) * seat.ahead.value;
  }

  // ---------- it swims

  /** The paper comes up below the car. */
  function begins() {
    if (act) end();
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

  /** How many meters too high the ground is here for the boat. */
  const shallow = (x, z) => ground.height(x, z) + mix(.5, OVERHANG, smooth(CLIFFS + 4, CLIFFS, z));

  /** Keeps the hull in deep water and away from whatever stands in it. Returns whether it has touched something. */
  function shores(dt) {
    let touched = false;
    /** Something that is `near` meters too close pushes the boat away, never faster than somebody walks. behind: where. */
    const push = (nx, nz, near, behind) => {
      const into = hull.sx * nx + hull.sz * nz, deep = Math.min(near, .5), goes = Math.min(deep * .3, 1.5 * dt);
      touched = true;
      hull.x += nx * goes; hull.z += nz * goes;
      if (into < 0) { hull.sx -= nx * into; hull.sz -= nz * into; hull.v *= .97; }
      hull.yaw += (nx * Math.cos(hull.yaw) - nz * Math.sin(hull.yaw)) * Math.sign(behind) * deep * .03;
    };
    for (const [right, behind] of [[0, -3.3], [0, 3.3], [-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) {
      const [x, z] = at(right, behind), high = shallow(x, z), e = .5;
      if (high > 0) {
        const gx = ground.height(x + e, z) - ground.height(x - e, z), gz = ground.height(x, z + e) - ground.height(x, z - e), long = Math.hypot(gx, gz) || 1;
        push(-gx / long, -gz / long, high / Math.max(long, .3), behind);
      }
      for (const solid of solids.near(x, z)) if (!solid.off && solid.top > -.2 && solid.bottom < 1.5 && outline(solid, x, z, closest).gap < .4) push(closest.nx, closest.nz, .4 - closest.gap, behind);
      /** Is this point too close to something round? Then that pushes as well. */
      const meets = (roundX, roundZ, r) => {
        const dx = x - roundX, dz = z - roundZ, gap = Math.hypot(dx, dz) || .01, near = r + .4 - gap;
        if (near > 0) push(dx / gap, dz / gap, near, behind);
        return near > 0;
      };
      for (const [rockX, rockZ, r] of ROCKS) meets(rockX, rockZ, r);
      for (const one of boats) {
        const { position, name } = one.object;
        if (!meets(position.x, position.z, one.r) || hull.time < one.rocked) continue;
        one.rocked = hull.time + 1.5;
        place('start')?.life?.touch?.['boat paperboat']?.(name, position);
      }
    }
    return touched;
  }

  function sail(dt, { steer, gas, brake }) {
    const { s, distance } = road.nearest(hull.x, hull.z), home = road.at(s), outside = smooth(OUTSIDE - 5, OUTSIDE + 3, distance), keeps = 1 - Math.exp(-2.4 * dt), wind = outside * 4 * dt / Math.max(distance, 1);
    turn.follow(-steer * 1.15 * smooth(-1.2, 2.5, Math.abs(hull.v)) * (hull.v < -.3 ? -1 : 1), .55, dt);
    hull.time += dt;
    hull.v += ((gas - brake * .7) * 4.2 + .5 - hull.v * .65) * dt;
    hull.yaw += (turn.value + outside * 1.5 * clamp(wrap(Math.atan2(hull.x - home.x, hull.z - home.z) - hull.yaw), -1, 1)) * dt;
    hull.sx = mix(hull.sx, -Math.sin(hull.yaw) * hull.v, keeps) - (hull.x - home.x) * wind; hull.sz = mix(hull.sz, -Math.cos(hull.yaw) * hull.v, keeps) - (hull.z - home.z) * wind;
    hull.x += hull.sx * dt; hull.z += hull.sz * dt;
    touches = shores(dt);
  }

  /** The boat on the water. y: how high its floor wants to be, waves: 0 to 1. */
  function swims(dt, hands, y, waves) {
    if (calm) waves = 0;
    sail(dt, hands);
    const { time } = hull;
    lift.step(dt, y);
    heel.step(dt, clamp(turn.value * hull.v * .035, -.16, .16) + waves * (.05 * Math.sin(time * 1.7 + hull.x * .3) + .02 * Math.sin(time * 2.9)));
    dips.step(dt, clamp(hull.v * .008, -.04, .06) + waves * (.035 * Math.sin(time * 1.3 + hull.z * .3) + .02 * Math.sin(time * 2.3)));
    return { x: hull.x, y: lift.value + waves * .06 * Math.sin(time * 1.5), z: hull.z, yaw: hull.yaw, pitch: dips.value, roll: heel.value, rolls: hands.gas * 6 };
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
    const isOpen = ([x, z]) => shallow(x, z) < .2 && young.every(one => Math.hypot(one.x - x, one.z - z) > 2.4) && tallest(world, x, z, 1) < -.2;
    const [x, z] = BESIDE.map(([aside, behind]) => at(aside * side, behind)).find(isOpen) ?? [];
    if (x === undefined) return;
    const one = { x, y: -1, z, yaw: hull.yaw, pitch: 0, roll: 0, form: 'boat', fold: spring(.34, .45), rises: spring(.6, .4), phase: young.length * 1.9 };
    one.rises.set(-1);
    young.push(one);
    play('plop', { at: one, pitch: 1.2 });
    play('fold', { at: one, pitch: 1.4 + young.length * .15, volume: .7 });
    look.burst('water', 6, { x, y: .1, z }, { wide: .3, out: 1, up: 2, colors: FOAM });
  }

  /** Like ducklings: each on a string behind the one before. */
  function paddles(one, i, dt) {
    const [toX, toZ, rope] = i ? [young[i - 1].x, young[i - 1].z, ROPE] : [hull.x, hull.z, ROPE + 2.5], dx = toX - one.x, dz = toZ - one.z, gap = Math.hypot(dx, dz);
    const pull = Math.max(1 - rope / gap, 0) * (1 - Math.exp(-6 * dt)), cos = Math.cos(hull.yaw), sin = Math.sin(hull.yaw), { time } = hull;
    one.x += dx * pull; one.z += dz * pull;
    if (gap > rope) one.yaw += wrap(Math.atan2(-dx, -dz) - one.yaw) * (1 - Math.exp(-4 * dt));
    const ax = one.x - hull.x, az = one.z - hull.z, right = cos * ax - sin * az, out = Math.abs(sin * ax + cos * az) < 4.4 ? Math.max(2.6 - Math.abs(right), 0) * Math.sign(right) : 0;
    one.x += cos * out * 5 * dt; one.z -= sin * out * 5 * dt;                                               // it does not swim through the big one
    one.y = one.rises.step(dt, -.02) + .05 * Math.sin(time * 2.1 + one.phase); one.pitch = .08 * Math.sin(time * 1.9 + one.phase); one.roll = .09 * Math.sin(time * 2.3 + one.phase);
  }

  /** They swim behind the big boat. In the air they fly beside it. */
  function follows(dt) {
    const afloat = act === 'sails' || act === 'lands', form = afloat ? 'boat' : 'plane', { x, y, z } = flock, soon = 1 - Math.exp(-3 * dt), cos = Math.cos(flock.yaw), sin = Math.sin(flock.yaw);
    if (act === 'flies' || act === 'leaves') Object.assign(flock, sheet);
    else if (afloat) Object.assign(flock, { ...sheet, y: sheet.y + 1.5, pitch: 0, roll: 0, size: 1 });
    else Object.assign(flock, { x: x - sin * 9 * dt, y: y + 3.6 * dt, z: z - cos * 9 * dt, pitch: .35, size: Math.max(flock.size - dt * smooth(1, .5, flock.size), 0) });
    young.forEach((one, i) => {
      const flat = one.fold.step(dt, one.form === form || t < i * .12 ? 1 : 0) < .1;
      if (flat && one.form !== form && t > .1) { one.form = form; play('fold', { at: one, pitch: 1.4 + i * .15, volume: .6 }); }
      if (afloat) return paddles(one, i, dt);
      const [right, up, behind] = FLIGHT[i];
      one.x += flock.x - x + (flock.x + cos * right + sin * behind - one.x) * soon; one.y += flock.y - y + (flock.y + up - one.y) * soon; one.z += flock.z - z + (flock.z - sin * right + cos * behind - one.z) * soon;
      one.yaw += wrap(flock.yaw - one.yaw) * 2 * soon; one.pitch += (flock.pitch - one.pitch) * soon; one.roll += (flock.roll * 1.3 + .12 * Math.sin(t * 3 + one.phase) - one.roll) * soon;
    });
  }

  // ---------- it lands

  /** Is there a beach in this direction, so flat that a car can drive ashore? */
  function isBeach(yaw) {
    let high = ground.height(...at(0, -BOW, yaw));
    for (let d = BOW + .7; d < BOW + INLAND; d += .7) {
      const [x, z] = at(0, -d, yaw), before = high;
      high = ground.height(x, z);
      if (Math.abs(high - before) > STEEP * .7 || tallest(world, x, z, 1.3) > high + .3) return false;
    }
    return high > .5;
  }

  /** Which way the boat can land here, if its bow turns a little. Undefined: nowhere. */
  const landing = () => (hull.v < .7 || ground.height(...at(0, -BOW)) < -.4 ? undefined : [0, .15, -.15, .3, -.3, .45, -.45].map(aside => hull.yaw + aside).find(isBeach));

  /** The boat slides up the beach, its bow falls open like that of a ferry, and the car drives out over it. */
  function lands(dt) {
    hull.yaw = mix(yaw, hull.yaw, Math.exp(-6 * dt));
    const slides = clamp(hull.v * .35, .9, 2), d = slides * (1 - Math.exp(-now * hull.v / slides)), sand = (d, least) => Math.max(ground.height(...at(0, -d)) + .05, least);
    const front = sand(d + 2.6, SWIMS), rear = sand(d - 2.6, SWIMS), [x, z] = at(0, -d);
    Object.assign(sheet, { x, y: lift.step(dt, (front + rear) / 2), z, yaw: hull.yaw, pitch: dips.step(dt, Math.atan2(front - rear, 5.2)), roll: heel.step(dt, 0) });
    if (now < OUT) return { ...sheet };
    // Its wheels roll over the floor, over the bow and over the sand.
    const since = now - OUT, goes = d + 6 * (since - .45 * (1 - Math.exp(-since / .45))), on = wheel => sand(wheel, wheel < d + LONG ? sheet.y + Math.sin(sheet.pitch) * (wheel - d) : -9);
    const nose = on(goes + 1.28), tail = on(goes - 1.28), [atX, atZ] = at(0, -goes);
    far = goes - d;
    return far > INLAND ? null : { x: atX, y: (nose + tail) / 2, z: atZ, yaw: hull.yaw, pitch: Math.atan2(nose - tail, 2.56), roll: 0, rolls: 6 };
  }

  // ---------- it flies

  /** The best way home for the plane: a list of points { x, y, z, yaw, far }, the last ones on the road. It ends before the next ring, because nobody shall miss a chapter. */
  function wayHome() {
    const { s: near } = road.nearest(hull.x, hull.z), next = ringAfter(near - 1, road), all = [];
    for (let s = Math.max(near - 34, ROLLS + 1); s <= Math.min(near + 34, next - 6); s += 4) {
      const goal = road.at(s - ROLLS), early = Math.max(near - s, 0) * .25 + Math.max(s + 14 - next, 0) * .8;
      for (let turns = -3; turns <= 3; turns += .5) for (const bow of bows({ x: hull.x, z: hull.z, yaw: hull.yaw + turns }, goal)) {
        all.push({ s, turns, bow, cost: bow.reduce((sum, [, long]) => sum + long, 0) + Math.abs(turns) * 4 + early });
      }
    }
    let best = null;
    for (const { s, turns, bow, cost } of all.sort((a, b) => a.cost - b.cost).slice(0, 30)) {
      const points = [{ x: hull.x, z: hull.z, yaw: hull.yaw + turns, far: 0 }];
      for (const [bends, long] of bow) for (let left = Math.ceil(long / 1.2), d = long / left; left > 0; left--) {
        const { x, z, yaw, far } = points.at(-1), more = -bends * d / BEND, middle = yaw + more / 2;
        points.push({ x: x - Math.sin(middle) * d, z: z - Math.cos(middle) * d, yaw: yaw + more, far: far + d });
      }
      const down = points.at(-1).far;
      for (const p of points) p.y = Math.max(above(world, p.x, p.z), Math.min(p.far * .5, 3.2));
      for (let d = 1; d <= ROLLS; d++) points.push({ ...road.at(s - ROLLS + d), far: down + d });
      const ends = points.at(-1).y;
      gently(points, points.map(({ y }) => y), CLIMBS, SETTLES).forEach((y, i) => { points[i].y = y; });
      const costs = cost + Math.max(...points.map(({ y }) => y)) * 1.2 + Math.max(points[0].y - 1.6, 0) * 4 + (points.at(-1).y - ends) * 8;
      if (!best || costs < best.costs) best = { costs, points };
    }
    if (!best) return null;
    const { points } = best, last = points.length - 1;
    for (let again = 0; again < 2; again++) {          // rounded
      const high = points.map((_, i) => { const near = points.slice(Math.max(i - 2, 0), i + 3); return near.reduce((sum, { y }) => sum + y, 0) / near.length; });
      high.forEach((y, i) => { if (i > 1 && i < last - 2) points[i].y = y; });
    }
    return points;
  }

  function flies(dt) {
    const last = way.length - 1, left = way[last].far - far;
    if (now > LAUNCH) speed += ((left < 15 ? 8 : 13) - speed) * (1 - Math.exp(-2.2 * dt));
    far += speed * dt;
    if (far >= way[last].far - .05) return null;
    while (way[piece + 1].far < far) piece++;
    const a = way[piece], b = way[piece + 1], part = (far - a.far) / (b.far - a.far), slides = .9 * now * Math.exp(-2.5 * now), before = hull.yaw, low = smooth(1, 7, left);
    hull.yaw = course.follow(course.value + wrap(way[Math.min(piece + Math.round(speed / 3), last)].yaw - course.value), mix(.75, .4, smooth(.5, 1.2, now)), dt);
    turn.follow((hull.yaw - before) / dt, .3, dt);
    heel.step(dt, (clamp(turn.value * .42, -.6, .6) - world.hands.steer * .12 + .03 * Math.sin(now * 4)) * low);
    dips.step(dt, Math.atan2(b.y - a.y, b.far - a.far) * .85 * low + .04 * smooth(9, 3, left));
    lift.step(dt, 1.25 * (1 - smooth(3, 12, far)) + .08);
    hull.x = mix(a.x, b.x, part); hull.z = mix(a.z, b.z, part);
    return { x: hull.x + hull.sx * slides, y: mix(a.y, b.y, part) + lift.value, z: hull.z + hull.sz * slides, yaw: hull.yaw, pitch: dips.value, roll: heel.value };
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
    const [here, there] = [side, -side].map(one => { const high = views(one); return { high, costs: high.reduce((sum, y, i) => sum + Math.max(y - way[i].y - SEATS.flies[2], 0), 0) }; });
    if (here.costs > there.costs * 1.2 + 4) { side = -side; clear = there.high; } else clear = here.high;
    go('flies');
    far = piece = speed = 0;
    for (const one in boat) wants[one] = 0;
    for (const one in plane) { plane[one].set(one === 'size' ? 1 : 0); wants[one] = plane[one].value; }
    turn.set(0); course.set(hull.yaw);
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
    windy = 0;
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
  };

  /** The paper has let go of the car. */
  function lets() {
    if (act === 'lands') {
      go('folds');
      lift.set(0); wants.left = wants.right = 1.35;
      for (const one in small) { small[one].set(one === 'thin' ? 1 : 0); wants[one] = small[one].value; }
    } else if (act === 'flies') {
      free();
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
      if (count % 3 === 2 && young.length < FLIGHT.length && t > .2 + young.length * .3 && !calm) hatches();
      if ((yaw = landing()) !== undefined) return runsUp();
      const wet = soaks(dt), over = alone > (steered > .8 ? PLAYS : PATIENT) || pressed > .7;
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
      windy = Math.max(windy + (Math.hypot(car.vx, car.vz) > GUST ? dt : -dt), 0);
      if (windy > .4) { worn(); worn = null; flutters(); }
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
      const part = smooth(.5, 1.6, t);
      speed += (13 - speed) * (1 - Math.exp(-3 * dt));
      sheet.yaw += part * .5 * dt; sheet.pitch = .42 * part; sheet.roll = -.35 * part;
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
    if (act === 'rises' && t < .9) {
      for (let i = 0; i < 4; i++) look.burst('water', 3, near((Math.random() * 2 - 1) * 2.8, .1, (Math.random() * 2 - 1) * 4), { wide: .3, out: 1.6, up: 2.2, colors: FOAM });
    } else if (fast > 1.5) for (const side of SIDES) {
      const drifts = { wide: .2, out: .8, up: 1.2, vx: side * Math.cos(hull.yaw) * .8, vz: -side * Math.sin(hull.yaw) * .8, colors: FOAM };
      look.burst('water', 1, near(side * 1.2, .1, 2), drifts);
      if (fast > 4) look.burst('water', 1, near(side * .4, .1, -3.6), drifts);
    }
  }

  /** Two lines of foam that drift apart behind the boat. */
  function trails() {
    const [x, z] = at(0, 2.6), first = wake[0], long = first ? Math.hypot(x - first.x, z - first.z) : Infinity, strong = smooth(.6, 4, Math.hypot(hull.sx, hull.sz));
    const born = { x, z, right: Math.cos(hull.yaw), behind: -Math.sin(hull.yaw), strong, at: hull.time, far: (first?.far ?? 0) + Math.min(long, WAKE.every) };
    if (long >= WAKE.every) { wake.unshift(born); wake.length = Math.min(wake.length, WAKE.most); }
    for (const side of SIDES) paper.trail([born, ...wake].map(one => {
      const old = clamp((hull.time - one.at) / WAKE.fades), out = side * (.95 + 1.5 * old);
      return { x: one.x + one.right * out, z: one.z + one.behind * out, ox: one.right, oz: one.behind, wide: .3 + .6 * Math.sqrt(old), far: one.far, old: 1 - (1 - old) * one.strong };
    }));
  }

  // ---------- the picture

  /** What the boat or the plane looks like right now. */
  function shape() {
    const { left, right, bow, stern } = boat, { nose, sides, keel } = plane;
    if (folded === 'plane') return planeOf({ nose: nose.value, sides: sides.value, keel: keel.value, flaps: .12 + .05 * Math.sin(t * 9) });
    return boatOf({ left: left.value, right: right.value, bow: bow.value, stern: stern.value, droop: act === 'rises' && !calm ? .5 * (1 - smooth(.25, .75, t)) : 0 });
  }

  /** Folded, the boat is an upright piece of paper, two meters long. Halfway to the roof it is a hat, still flat, and nobody has seen when. */
  function hats() {
    const part = clamp((t - FLIES) / ARRIVES), goes = smooth(0, 1, part), roof = drive.point(SITS), high = lift.value + 2.2 * Math.sin(part * Math.PI);
    const turns = mix(sheet.yaw, car.yaw + 2.5 * Math.PI + wrap(sheet.yaw - car.yaw), goes);
    const there = { x: mix(sheet.x + Math.sin(sheet.yaw), roof.x, goes), y: mix(sheet.y + .7, roof.y + .4, goes) + high, z: mix(sheet.z + Math.cos(sheet.yaw), roof.z, goes), yaw: turns };
    if (part < .5) paper.add(halved(shape(), small.thin.value, small.first.value, small.second.value), posed(there, 1, -.7, -1));
    else paper.add(hatOf(0), posed({ ...there, yaw: turns - Math.PI / 2 }, 1, -.4));
  }

  function draw(dt) {
    const { uSoaked, uCloser } = paper.uniforms, bigger = folded === 'plane' ? plane.size.value : 1;
    paper.begin();
    if (done && act !== 'lands' && act !== 'folds') Object.assign(sheet, { x: car.x, y: car.y, z: car.z, yaw: car.yaw, pitch: car.pitch, roll: car.roll });
    for (const [one, fold] of Object.entries(folded === 'boat' ? boat : plane)) fold.step(dt, wants[one]);
    uSoaked.value = 1.5 * soggy;
    uCloser.value = act === 'rises' && !calm ? .35 * (1 - smooth(.9, 1.5, t)) : 0;
    if (act === 'worn' || act === 'flutters') {
      hat.updateWorldMatrix(true, false);
      paper.add(hatOf(small.open.value), hat.matrixWorld);
    } else if (act === 'folds') hats();
    else paper.add(shape(), posed(sheet, sheet.size * bigger, -.03 - (act === 'rises' ? 1.3 * (1 - smooth(0, calm ? .8 : .3, t)) : 0), -3 * (bigger - 1) * sheet.size));
    if (young.length) follows(dt);
    for (const one of young) {
      const { value } = one.fold, flaps = .14 + .06 * Math.sin(t * 9 + one.phase);
      const faces = one.form === 'plane' ? planeOf({ nose: value, sides: value, keel: value, flaps }) : [...boatOf({ left: value, right: value, bow: value, stern: value }), ...peakOf(value)];
      paper.add(faces.map(face => face.map(([x, y, z, u, v]) => [x, y, z, u * .4, v * .4 - .6])), posed(one, YOUNG * flock.size));                          // their squares are larger, so that one still sees them
    }
    if (act === 'sails' || act === 'lands') trails();
    paper.end(act === 'worn' ? car : sheet);
  }

  return {
    begins, end,
    /** The car or the camera belongs to it right now. */
    get busy() { return !!done; },
    tick(dt) {
      if (Math.hypot(car.x - START.x, car.z - START.z) < START.r && !calm) invites(dt);
      if (!act) return;
      t += dt;
      ticks[act](dt);
      if (!act) return;
      if (dried || act !== 'sails') soggy = Math.max(soggy - dt * 3, 0);
      if (done) film(dt);
      draw(dt);
    },
    /** The horn of a ship, and all small boats answer. */
    honk() {
      if (act !== 'sails') return;
      play('ship', { at: car });
      young.forEach((one, i) => { later(.5 + i * .18, () => play('ship', { at: one, pitch: 2.1 + i * .3, volume: .4 })); });
      fleet().forEach(({ object: { position } }, i) => {
        const gap = Math.hypot(position.x - hull.x, position.z - hull.z);
        if (gap < HEARS) later(.4 + gap / 8, () => play('ship', { at: position, pitch: 1.6 + i * .25, volume: .5 }));
      });
    },
  };
}

// ---------------------------------------------------------------- winter

/** The block of ice, from the river to its last splinter. */
function makeCube(world) {
  const { car, drive, road, ground, look, stage, play, watch, shake, begin, found, calm } = world, spot = new T.Vector3();
  const ice = makeFolds(world, { name: 'ice', most: 150, fragment: ICE, uniforms: { uFrost: { value: 0 } }, transparent: true, depthWrite: false });
  const grown = makeSpring({ period: .9, calm: calm ? 1 : .5 }), swims = makeSpring({ period: .7, calm: calm ? 1 : .3 }), jump = makeJump();
  const stone = { s: 0, side: 0, v: 0, drift: 0, angle: 0, turns: 1 };                                     // on the road: how far along it and beside its middle, how fast both ways, how it is turned, and to which side it turns
  const eye = [0, 0, 0], gaze = [0, 0, 0], stands = eye.map(() => makeSoft()), sees = eye.map(() => makeSoft()), usual = makeSoft();
  let act = null, t = 0, now = 0, done = null, back = null;                                                // the same as for the boat
  let count = 0, from = null, goal = null, lasts = 0;  // how often this has begun, where the water has frozen, where the hand puts the block down, and how many seconds that takes
  let seats = null, swung = 0;                         // the way of the camera beside the block, and how far it has gone around the car, seen from the usual one behind it
  let frost = 0, cracked = 0, hit = 0, reach = 0;      // how white the ice is, how often it has cracked, when that was the last time, and how far the cracks have come
  let idle = 0, sings = 0, stays = 0;                  // seconds: without anybody at the pedal, until the ice sings again, and how long the camera stays after the burst
  let struck = false, bumped = false;                  // the visitor hits the ice right now, and the block has hit the border of the road
  let panes = [], splinters = [], fish = null;

  const go = next => { act = next; t = now = 0; };

  function free() {
    back?.(); done?.();
    back = done = null;
  }

  /** What the car's yaw is, counted on from where the usual camera is. That one goes around the car with every turn that it makes. */
  const turned = () => usual.value + wrap(car.yaw - usual.value);

  function end() {
    free();
    act = fish = null;
    ice.mesh.visible = false;
  }

  /** The water freezes around the car. */
  function begins() {
    if (act) end();
    done = begin(end);
    if (!done) return;
    go('freezes');
    count++;
    from = { x: car.x, z: car.z, yaw: car.yaw };
    goal = landing();
    lasts = LIFTS + Math.hypot(goal.x - car.x, goal.z - car.z) * .03;
    frost = 1; cracked = reach = idle = 0;
    grown.set(0); swims.set(car.y);
    panes = panesOf();
    drive.hold((_, dt) => { now += dt; return moves[act]?.(dt) ?? null; }, { loose: .25, keeps: Infinity, ends: how => (how === 'dropped' ? lets() : end()) });
    const { x, z } = stage.camera.position;
    seats = flight();
    [car.x, 1, car.z].forEach((value, i) => { sees[i].set(value); });
    usual.set(Math.atan2(x - car.x, z - car.z)); swung = 0;
    if (count % 2 === 0) fish = { leap: null, lies: false, bend: 0 };
    film(0);
    back = watch({ at: () => eye, look: () => gaze, lens: 40, comes: walled() ? .02 : .6, goes: 1, seconds: Infinity });
    play('ice', { at: car });
    look.burst('powder', 18, { x: car.x, y: .2, z: car.z }, { wide: 2.4, out: 1.4, up: 1.6, colors: FROST });
  }

  /** Where the hand puts the block down: on the road, not far away, with some room before the next ring, and where nothing high stands in between. */
  function landing() {
    const { s: near } = road.nearest(car.x, car.z), last = ringAfter(near - 1, road) - 14;
    let best = null;
    for (let s = Math.min(Math.max(near - 16, 3), last); s <= Math.min(near + 10, last); s += 2) {
      if (s < last && ringAfter(s - 4, road) < s + 14) continue;
      const p = road.at(s), far = Math.hypot(p.x - car.x, p.z - car.z);
      let high = p.y + 2.2;
      for (let part = .1; part <= 1; part += .1) high = Math.max(high, above(world, mix(car.x, p.x, part), mix(car.z, p.z, part)));
      const cost = high * 1.5 + far * .6 + Math.abs(s - near) * .15;
      if (!best || cost < best.cost) best = { ...p, s, high, cost };
    }
    return best;
  }

  // ---------- the camera

  const upright = () => (stage.camera.aspect < 1 ? UPRIGHT : 1);

  /** Where it is on the road, behind the block. */
  function onRoad(s, side = 0) {
    const { x, y, z } = road.at(Math.max(s - AWAY * upright(), 0), side * .4);
    return [x, y + OVER * upright(), z];
  }

  /** On which side of the car it is right now, as an angle, and how many meters away. */
  function present() {
    const { x, z } = stage.camera.position;
    return { angle: Math.atan2(x - car.x, z - car.z), far: Math.hypot(x - car.x, z - car.z) };
  }

  /**
   * It flies beside the block, from the river to the road: a list of { angle, high }, on which side of it and how many meters above it the camera is. It begins where nothing hides
   * the car in the water, not too far from where the camera is now.
   */
  function flight() {
    const { angle: here } = present(), [toX, , toZ] = onRoad(goal.s), there = Math.atan2(toX - goal.x, toZ - goal.z), away = AWAY * upright(), steps = 12;
    let best = null;
    for (let first = there - Math.PI; first < there + Math.PI; first += Math.PI / 8) {
      const points = [];
      for (let i = 0; i <= steps; i++) {
        const { x, y, z } = hung(i / steps), angle = mix(first, there, smooth(0, 1, i / steps));
        points.push({ angle, far: i, high: Math.max(lookout(world, [x, y + 1, z], [x + Math.sin(angle) * away, z + Math.cos(angle) * away]) - y, OVER * upright()) });
      }
      const cost = Math.max(...points.map(({ high }) => high)) + points[0].high + Math.abs(there - first) + Math.abs(wrap(first - here));
      if (!best || cost < best.cost) best = { cost, points };
    }
    const { points } = best;
    gently(points, points.map(({ high }) => high), 1.5, 1.5).forEach((high, i) => { points[i].high = high; });
    return points;
  }

  /** Would it come through a house on its way to the first of these seats? Then the picture changes at once instead. */
  function walled() {
    const { angle, far } = present(), [seat] = seats;
    return [.15, .3, .45, .6, .75, .9].some(part => {
      const around = angle + wrap(seat.angle - angle) * part, away = mix(far, AWAY * upright(), part);
      return tallest(world, car.x + Math.sin(around) * away, car.z + Math.cos(around) * away, .5) > mix(stage.camera.position.y, car.y + seat.high, part);
    });
  }

  function film(dt) {
    if (act === 'freezes' || act === 'lifts') {
      const part = act === 'lifts' ? clamp(t / lasts) : 0, { x, y, z } = hung(part), steps = seats.length - 1, last = Math.min(Math.floor(part * steps), steps - 1), a = seats[last], b = seats[last + 1];
      const on = part * steps - last, angle = mix(a.angle, b.angle, on), away = AWAY * upright();
      [x + Math.sin(angle) * away, y + mix(a.high, b.high, on), z + Math.cos(angle) * away].forEach((value, i) => { stands[i].set(eye[i] = value); });
    } else onRoad(done ? stone.s : world.here.s, stone.side).forEach((value, i) => { eye[i] = stands[i].follow(value, .35, dt); });
    [car.x, car.y + 1, car.z].forEach((value, i) => { gaze[i] = sees[i].follow(value, .14, dt); });
    usual.follow(turned(), 1.4, dt);
    swung += wrap(Math.atan2(eye[0] - gaze[0], eye[2] - gaze[2]) - usual.value - swung);
  }

  // ---------- the block

  /** It glides along the road, and the road guides it. angle: how far it has turned. The more it lies across, the less room it has. */
  function glide(dt, { steer, gas, brake }, angle, up) {
    const needs = Math.abs(Math.cos(angle)) * CUBE.wide + Math.abs(Math.sin(angle)) * CUBE.long, half = Math.max(road.width(stone.s) / 2 + .3 - needs, .1);
    stone.v = Math.max(stone.v + (gas * 3.8 - brake * 5 - stone.v * .42) * dt, 0);
    stone.drift += (steer * 6 - stone.side * 3 - stone.drift * 1.2) * dt;
    stone.side += stone.drift * dt;
    if (Math.abs(stone.side) > half) {
      bumped ||= Math.abs(stone.drift) > 1.2;
      stone.side = Math.sign(stone.side) * half; stone.drift *= -.5;
    }
    stone.s = Math.min(stone.s + stone.v * dt, road.length - 1);
    const p = road.at(stone.s, stone.side), climbs = Math.atan2(road.at(stone.s + 1.5, stone.side).y - road.at(stone.s - 1.5, stone.side).y, 3);
    return { x: p.x, y: p.y + up + jump.step(dt), z: p.z, yaw: p.yaw + angle, pitch: climbs * Math.cos(angle), roll: climbs * Math.sin(angle) };
  }

  /** In the hand, on its way from the river to the road. part: 0 to 1. */
  function hung(part) {
    const goes = smooth(.25, .85, part), up = smooth(0, .4, part), down = smooth(.7, 1, part);
    return { x: mix(from.x, goal.x, goes), y: mix(mix(-DRAFT, goal.high, up), goal.y - CUBE.low, down), z: mix(from.z, goal.z, goes), yaw: from.yaw + wrap(goal.yaw + Math.PI - from.yaw) * goes };
  }

  /** What the car does, in steps of 1/120 s. */
  const moves = {
    /** Ice is lighter than water. */
    freezes(dt) { return { ...from, y: swims.step(dt, now > .4 ? -DRAFT : -1.1) }; },
    lifts: () => hung(clamp(now / lasts)),
    glides(dt) {
      const rests = now < RESTS, left = -stone.angle * stone.turns;
      if (!rests) stone.angle += stone.turns * (.6 + stone.v * .03) * smooth(-.3, .5, left) * dt;
      return glide(dt, rests ? NOBODY : world.hands, stone.angle, -CUBE.low + .22 * Math.exp(-9 * now) * Math.abs(Math.sin(now * 14)));
    },
    /** The car jumps out of the ice, and stands straight on the road again. */
    bursts(dt) {
      const left = Math.abs(stone.angle), part = clamp(now / (.45 + .15 * left));
      return part < 1 ? glide(dt, NOBODY, stone.angle * (1 - smooth(0, 1, part)), -CUBE.low * (1 - part) + (.4 + .2 * left) * Math.sin(part * Math.PI)) : null;
    },
  };

  /** A star of cracks in every side. The second one is too much for the ice. */
  function cracks() {
    cracked++;
    hit = t;
    jump.go(1.5);
    shake(.15);
    play('ice', { at: car, pitch: .9 + cracked * .35 });
    play('clack', { at: car, pitch: .7, volume: .6 });
    look.burst('powder', 8, { x: car.x, y: car.y + CUBE.high, z: car.z }, { wide: 1.2, out: 1, up: 1.4, colors: FROST });
  }

  /** The block breaks. */
  function breaks() {
    const matrix = posed(car).clone(), cos = Math.cos(car.yaw), sin = Math.sin(car.yaw), { vx, vz } = car;
    go('bursts');
    splinters = panes.flatMap(pane => {
      const { axis, way } = pane, out = [0, 0, 0];
      out[axis] = way;
      return splintersOf(pane).map(({ x, y, z, faces }) => {
        const fast = calm ? .3 : 1.6 + Math.random() * 2.6, aside = out[0] * fast + x * .5, behind = out[2] * fast + z * .3;
        spot.set(x, y, z).applyMatrix4(matrix);
        return {
          faces, x: spot.x, y: spot.y, z: spot.z, yaw: car.yaw, pitch: 0, roll: 0, spins: [0, 1, 2].map(() => (calm ? 0 : Math.random() * 9 - 4.5)),
          vx: vx * .6 + cos * aside + sin * behind, vy: calm ? 0 : 1 + out[1] * 2 + Math.random() * 2, vz: vz * .6 - sin * aside + cos * behind,
        };
      });
    });
    for (const { hub } of panes) {
      const { x, y, z } = spot.set(...hub).applyMatrix4(matrix);
      look.burst('powder', 6, { x, y, z }, { wide: .5, out: 2.4, up: 2, vx: vx * .5, vz: vz * .5, colors: FROST });
      look.burst('confetti', 9, { x, y, z }, { wide: .6, out: 2.6, up: 3.6, vx: vx * .5, vz: vz * .5, colors: FROST });
    }
    play('crunch', { at: car });
    play('ice', { at: car, pitch: 1.7 });
    shake(.4);
  }

  /** The car drives on. The camera stays with it on the road until the usual one is behind the car again. */
  function lets() {
    done?.();
    done = null;
    stays = t + .8;
    found('ice');
  }

  // ---------- the fish

  /** Where it is frozen in: crosswise in front of the windscreen. */
  function inside() {
    const { x, y, z } = spot.set(...FISH).applyMatrix4(posed(car));
    return { x, y, z, yaw: car.yaw + Math.PI / 2, pitch: -car.roll, roll: car.pitch };
  }

  /** It flops about on the roof, sees the river from there, and leaves. */
  function flops() {
    const wild = smooth(0, .2, t - DROPS) * smooth(FLOPS, FLOPS - .15, t), up = clamp(t / DROPS), start = drive.point(FISH), roof = drive.point(ROOF);
    fish.bend = .3 * wild * Math.sin(t * 34);
    Object.assign(fish, { x: mix(start.x, roof.x, up), y: mix(start.y, roof.y, up) + 3.4 * up * (1 - up) + .45 * wild * Math.abs(Math.sin(t * 11)), z: mix(start.z, roof.z, up) });
    Object.assign(fish, { yaw: car.yaw + Math.PI / 2 + .4 * wild * Math.sin(t * 11), pitch: .5 * wild * Math.sin(t * 22), roll: 0 });
    if (up === 1 && !fish.lies) { fish.lies = true; play('plop', { at: fish, pitch: 1.2 }); play('squeak', { at: fish, pitch: 1.5, volume: .6 }); }
    if (t > FLOPS) fish.leap = leap({ x: fish.x, y: fish.y, z: fish.z });
  }

  /** One great leap to some water close by, over everything that is in the way. */
  function leap(a) {
    let best = null;
    for (let far = 4; far < 44; far += 2) for (let i = 0; i < 16; i++) {
      const b = { x: a.x + Math.cos(i * Math.PI / 8) * far, y: -.6, z: a.z + Math.sin(i * Math.PI / 8) * far };
      if (ground.height(b.x, b.z) > -.7 || tallest(world, b.x, b.z, .6) > -.5) continue;
      let up = 2.4;
      for (let part = .1; part < .95; part += .1) {
        const x = mix(a.x, b.x, part), z = mix(a.z, b.z, part);
        up = Math.max(up, (Math.max(ground.height(x, z), tallest(world, x, z, .6, .5)) + .8 - mix(a.y, b.y, part)) / (4 * part * (1 - part)));
      }
      if (!best || far + up * 3 < best.cost) best = { a, b, up, cost: far + up * 3 };
    }
    const { b, up } = best ?? { b: { ...from, y: -.6 }, up: 14 };
    play('boing', { at: a, pitch: 1.3, volume: .5 });
    return { a, b, up, takes: Math.sqrt(up * 8 / 9.8), yaw: Math.atan2(a.x - b.x, a.z - b.z) };
  }

  function flies() {
    const { a, b, up, takes, yaw } = fish.leap, part = (t - FLOPS) / takes, rises = 4 * up * (1 - 2 * part) + b.y - a.y;
    if (part > 1) {
      play('splash', { at: b, pitch: 1.3, volume: .8 });
      look.burst('water', 16, { x: b.x, y: .1, z: b.z }, { wide: .3, out: 1.4, up: 3.2, colors: FOAM });
      fish = null;
      return;
    }
    fish.bend = .22 * Math.sin(t * 26);
    Object.assign(fish, { x: mix(a.x, b.x, part), y: mix(a.y, b.y, part) + 4 * up * part * (1 - part), z: mix(a.z, b.z, part), yaw, pitch: Math.atan2(rises, Math.hypot(b.x - a.x, b.z - a.z)), roll: 0 });
  }

  // ---------- act by act

  const ticks = {
    freezes(dt) {
      grown.step(dt, 1);
      frost = 1 - smooth(.45, FREEZES, t);
      if (calm && t > 1.6) returns();
      else if (!calm && t > FREEZES) {
        go('lifts');
        play('splash', { at: car, volume: .7 });
        look.burst('water', 22, { x: car.x, y: .1, z: car.z }, { wide: 2, out: 1.6, up: 3, colors: FOAM });
      }
    },
    lifts(dt) {
      grown.step(dt, 1);
      if (t < 1 && Math.random() < dt * 22) look.burst('water', 2, { x: car.x, y: car.y + CUBE.low, z: car.z }, { wide: 1.4, out: .4, up: -.4, colors: FOAM });
      if (t < lasts) return;
      // Clonk.
      go('glides');
      stone.turns = Math.sign(usual.value + swung - turned()) || 1;                                     // so that the usual camera comes back the way that it has gone
      Object.assign(stone, { s: goal.s, side: 0, v: 0, drift: 0, angle: -stone.turns * Math.PI });
      struck = true; bumped = false; sings = 1.4;
      play('thud', { at: car });
      play('clack', { at: car, pitch: .6 });
      shake(.35);
      look.burst('powder', 26, { x: car.x, y: car.y + .1, z: car.z }, { wide: 2.2, out: 3, up: .9, colors: FROST });
    },
    glides(dt) {
      const { steer, gas, hop, horn } = world.hands, strikes = hop || horn, room = ringAfter(stone.s, road) - stone.s - stone.v * .7;
      idle = gas || Math.abs(steer) > .15 ? 0 : idle + dt;
      const left = room < NEXT ? 0 : Math.min(GLIDES - t, BORED - idle);
      if (t > RESTS && (strikes && !struck || bumped && t > hit + .6) || !cracked && left < WARNS || cracked < 2 && left <= 0) cracks();
      struck = strikes; bumped = false;
      if ((sings -= dt) < 0 && stone.v > 2) { sings = 1.3; play('ice', { at: car, pitch: .55, volume: .35 }); }
      if (stone.v > 2 && Math.random() < dt * 20) look.burst('powder', 1, { x: car.x, y: car.y + .1, z: car.z }, { wide: 1.6, out: .6, up: .5, colors: FROST });
      if (cracked > 1 && t > hit + SILENCE) breaks();
    },
    /** For those who prefer less motion the car stands on the road in ice that is about to break. */
    stands() {
      if (t < 1.2) return;
      breaks();
      found('ice');
    },
    bursts(dt) {
      for (const one of splinters) {
        one.vy -= 9.8 * dt;
        one.x += one.vx * dt; one.y += one.vy * dt; one.z += one.vz * dt;
        one.yaw += one.spins[0] * dt; one.pitch += one.spins[1] * dt; one.roll += one.spins[2] * dt;
        const floor = Math.max(ground.height(one.x, one.z), 0) + .1;
        if (one.y < floor && one.vy < 0) { one.y = floor; one.vy *= -.25; one.vx *= .5; one.vz *= .5; one.spins = one.spins.map(spin => spin * .4); }
      }
      if (fish) (fish.leap ? flies : flops)();
      if (back && !done && t > stays) free();
      if (t > MELTS && !fish && !back) end();
    },
  };

  /** Whoever prefers less motion is on the road in the next picture. */
  function returns() {
    const guest = fish;
    drive.rescue();                                    // the car is free, so this has ended
    fish = guest;
    go('stands');
    cracked = reach = 1;
  }

  function draw(dt) {
    ice.begin();
    ice.uniforms.uFrost.value = frost;
    reach += (Math.min(cracked * .55, 1) - reach) * (1 - Math.exp(-22 * dt));
    if (act === 'bursts') {
      if (fish) ice.add(fishOf(fish.bend), posed(fish, BIG));
      for (const one of splinters) ice.add(one.faces, posed(one, 1 - smooth(.5, MELTS, t)));
    } else {
      const matrix = posed(car).clone(), { x, y, z } = spot.copy(stage.camera.position).applyMatrix4(matrix.clone().invert()), [far, near] = farFirst(cubeOf(Math.max(grown.value, .02)), [x, y, z]);
      ice.add(far, matrix);
      if (fish && grown.value > .9) ice.add(fishOf(0), posed(inside(), BIG));
      ice.add(near, matrix);
      if (reach > .02) for (const pane of panes) ice.add(cracksOf(pane, reach), matrix);
    }
    ice.end(car);
  }

  return {
    begins, end,
    get busy() { return !!done; },
    tick(dt) {
      if (!act) return;
      t += dt;
      ticks[act](dt);
      if (!act) return;
      if (back) film(dt);
      draw(dt);
    },
  };
}

// ----------------------------------------------------------------

export function create(world) {
  const { car } = world, voyage = makeVoyage(world), cube = makeCube(world);
  let soaked = 0, tired = 0;                           // seconds: in deep water, and until something can come again

  return {
    tick(dt) {
      const busy = voyage.busy || cube.busy;
      tired = busy ? TIRED : Math.max(tired - dt, 0);
      soaked = busy || car.carried ? 0 : Math.max(soaked + (car.wet > DEEP ? dt : -dt), 0);
      if (soaked > SINKS && !tired) {
        soaked = 0;
        if (car.x > SUMMER) voyage.begins(); else { voyage.end(); cube.begins(); }
      }
      voyage.tick(dt);
      cube.tick(dt);
    },
    honk: voyage.honk,
    rest() { voyage.end(); cube.end(); tired = 0; },
  };
}
