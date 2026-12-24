// A giant eraser lies beside the road. The whole island is painted over its own construction drawing, and whoever pushes the eraser with the bumper rubs the paint off: behind the
// car stays a stripe of blueprint. The car rolls in its own stripe, so it is a drawing too. Ten seconds after the last push all the paint comes back, stroke by stroke.
// The eraser is soft and heavy: it takes a moment to start, slides on when the car brakes, and turns when it is pushed at a corner. It never leaves its stretch of the road.
// From the second time on there is something under the paint that was drawn here and never built.
import * as T from 'three';
import { makeSpring, smooth, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { touching } from '../solids.js';
import { clamp, mix } from './moves.js';

const WIDE = 2.3, DEEP = 1.16, HIGH = .6;              // meters, see art/places/toys_drawing.py. Its wide side is as wide as the bumper
const HOME = { s: 48.2, side: 2.9 }, RUBBED = [{ s: 45.9, side: 4.5, r: 1.8 }, { s: 47.2, side: 4.1, r: 2 }];               // where it lies, and what it has rubbed out before anybody came: a stripe that leads from the ring to it
const FROM = 46.8, TO = 58.2, LEFT = -6, RIGHT = 5.2;  // the stretch of the road that it stays on, in road meters and in meters to the right of the middle
const WAKES = 40, SEEN = 22;                           // meters from the car: it is awake, and it shows what it can do
const ITCHES = 4.2, SCRUBS = 1.15, STROKE = .34;       // seconds between two times that it rubs a little all by itself, how long that takes, and how many meters it goes to each side

const STEP = 1 / 120;                                  // seconds
const STIFF = 90, DAMPS = 6, SOFT = .24;               // how hard it answers the bumper: per meter that it is squeezed, and per m/s. So many meters it can be squeezed
const GRIP = 3.2, DRAG = .3, SPINS = 3, INERTIA = .55; // how the ground stops it: m/s2, more for each m/s, and its turning, per second
const WEIGHT = .22, HEAVY = .6;                        // of the car. And how much of its speed the car loses in a second of pushing, so that there is time to look
const HOLDS = 26, CENTERS = 2.4, ALONG = 1.7, ALIGNS = 40, CORNER = .4;                         // it slides into the middle of the bumper and lies down flat on it. But it goes sideways over the ground only so fast (ALONG, m/s), so a sharp turn loses it
const SLIPS = 5.2, SOON = .4;                          // m/s: this fast it slips off the bumper sideways where it may not go on, and that begins so many seconds before
const COMES = 3.4, REACHES = 2.7, AGAIN = 5;           // meters: whoever comes so close and is no further than this beside it is met halfway. Not right after having left it, in seconds
const OVER = .55;                                      // meters: a car that flies higher than this does not touch it
const LEAVES = 4;                                      // seconds after the last push until it gets off the road

const SPOT = 2.8, EVERY = 1, BEHIND = 1.2;             // meters: how large the circles are that make the stripe, one after every meter, a little behind the eraser
const KEEPS = 10, RETURNS = .13, DRIES = 2.5;          // seconds after the last push until the paint comes back, between two circles, and until all of it is there
const DRY = 7.5;                                       // meters to the right of the road: beyond that is water, which stays as it is
const SPARED = [{ s: 43, side: 0, r: 3.5 }, { s: 61.6, side: 7.5, r: 4.4 }];                              // the ring and the photo are never rubbed out
const MEADOW = ['#7f9a45', '#a3b457', '#4f7f55', '#c7b94c'], ROAD = ['#c39a62', '#dcb882', '#a9805a', '#e4c79c'];
const CRUMBS = 24, FEW = 8;                            // how many crumbs there are, and on a weak device
const STAYS = 55;                                      // road meter: the camera does not go further, because a tree stands there
const AHEAD = 4.2, AROUND = 3.5, LINE = .085, ABOVE = .06;                                      // meters: a sketch lies so far in front of the eraser, and so much paint goes around it. How wide its lines are, and how high above the ground

/** What was drawn here and never built. Centimeters, x to the right and y up. | ends a line. A point that stands there twice is a corner. */
const SKETCHES = [
  // a desk lamp that honks
  `-95,-200 -95,-200 95,-200 95,-200 60,-165 0,-155 -60,-165 -95,-200|-12,-157 -82,-48|14,-157 -58,-60|-55,-36 -58,-22 -72,-16 -86,-24 -88,-38 -78,-50 -64,-50 -55,-36|-84,-22 14,72|-62,-40 34,52
  |-30,-128 -20,-118 -44,-116 -34,-104 -58,-102 -48,-90|42,66 40,80 26,86 12,80 10,66 22,56 36,58 42,66
  |12,84 -30,130 -98,150|34,86 20,142 8,212|-98,150 -92,172 -62,200 -22,218 8,212 2,186 -30,164 -70,150 -98,150|42,78 82,112 104,170|46,58 100,70 164,60|104,170 124,164 152,130 168,88 164,60 146,66 120,96 106,136 104,170
  |44,54 84,30 122,-22|36,46 46,8 44,-52|122,-22 104,-26 78,-32 56,-44 44,-52 62,-62 88,-58 112,-42 122,-22
  |-118,176 -100,206 -66,232|-136,190 -114,226 -76,252|190,178 206,130 206,86|212,190 230,136 230,88|146,-52 132,-74 104,-90|166,-60 150,-90 116,-108`,
  // a hen that has learned to fly
  `-120,-30 -100,-84 -30,-112 50,-104 100,-60 112,-4 118,34 130,58|-120,-30 -96,-12 -60,6|84,96 82,128 106,150 140,146 158,120 152,84 130,58|92,146 82,168 102,166 108,186 124,166 140,178 142,146
  |157,116 157,116 196,100 196,100 154,88|126,122 124,108 136,98 150,104 152,118 142,128 128,124|84,116 126,114|136,113 141,112|146,82 140,66 150,56 158,68 150,80
  |-120,-30 -160,-16 -190,20 -176,34 -146,8|-176,34 -180,64 -160,70 -132,20|-160,70 -146,92 -130,82 -112,14|20,-40 -10,10 -60,60 -96,130 -112,196 -84,190 -66,160|-84,190 -64,208 -40,190 -30,150|-40,190 -14,204 6,182 6,138
  |6,182 32,186 44,156 40,96 52,30 60,-14 20,-40|-20,-111 -52,-146 -92,-160|-92,-160 -118,-150|-92,-160 -120,-168|-92,-160 -112,-184|22,-110 -4,-152 -40,-176|-40,-176 -66,-170|-40,-176 -66,-190|-40,-176 -54,-202
  |84,84 50,74 22,92 -8,82|82,70 52,58 26,74 -2,62 -8,82|-150,-70 -212,-74|-140,-96 -196,-104|-196,110 -146,112|-208,140 -140,144`,
  // a toaster that goes for a walk
  `-130,-60 -130,60 -118,84 -90,92 90,92 118,84 130,60 130,-60 118,-78 90,-84 -90,-84 -118,-78 -130,-60|-130,-44 130,-44|-86,92 -84,150 -96,166 -88,190 -62,194 -34,194 -8,190 0,166 -12,150 -10,92|-68,110 -68,170 -28,172 -28,110
  |22,92 24,122 14,136 22,158 46,162 74,162 98,158 106,136 94,122 96,92|130,10 164,10|164,-6 164,26 176,30 184,10 176,-10 164,-6|-60,30 -58,14 -44,10 -34,20 -38,36 -52,40 -60,30|34,30 36,14 50,10 60,20 56,36 42,40 34,30
  |-46,24 -44,22|48,24 50,22|-34,-8 -10,-22 16,-22 36,-8|-60,-84 -84,-124 -52,-166|-40,-84 -62,-122 -34,-156|-52,-166 -60,-186 -20,-192 4,-184 -4,-166 -34,-156|40,-84 78,-110 92,-158|62,-84 98,-104 112,-150
  |92,-158 88,-180 132,-186 156,-172 142,-154 112,-150|-70,212 -62,226 -70,242|-34,212 -26,228 -34,244|44,180 52,194 44,210|76,180 84,196 76,212|-164,-120 -202,-122|-156,-150 -204,-154`,
];

const VERTEX = /* glsl */`varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
/** The lines are there as long as the paint is gone, and light up before it comes back, like all lines of the drawing. */
const FRAGMENT = /* glsl */`uniform vec3 uLine; varying vec3 vAt; void main() { vec2 ink = inkAt(vAt); put(mix(uLine * 1.15, vec3(1.35, 1.02, .62), ink.y * .75) * (1. + ink.y), ink.x); }`;

export const finds = { rub: 'Then you rubbed out the world' };

/**
 * When the whole island has its paint, after the summit and always for those who want less motion, the shaders do not ask any more where some is missing (see `settled` in
 * ../look/drawing/arrival.js), and nothing could be rubbed out. So as long as something is bare, they hear that it is nearly the whole island. Returns bare(circles).
 */
export function makeBare({ stage: { U }, bare }) {
  const { uBeyond } = U;
  let some = false;
  U.uBeyond = { get value() { return some ? Math.min(uBeyond.value, .999) : uBeyond.value; } };
  return circles => { some = circles.length > 0; bare(circles); };
}

/** A soft line through points: [[x, y], …]. */
function eased(points) {
  if (points.length < 3) return points;
  const last = points.length - 1, closed = points[0].join() === points[last].join(), at = i => points[closed ? (i + last) % last : clamp(i, 0, last)], out = [];
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [at(i - 1), points[i], points[i + 1], closed ? at(i + 2) : points[Math.min(i + 2, last)]];
    if (b.join() === c.join()) continue;
    for (let f = 0; f < 1; f += .2) out.push([0, 1].map(k => b[k] + f * ((c[k] - a[k]) / 2 + f * (a[k] - 2.5 * b[k] + 2 * c[k] - d[k] / 2 + f * ((d[k] - a[k]) / 2 + 1.5 * (b[k] - c[k]))))));
  }
  return [...out, points[last]];
}

/** The sketches, one at a time, flat on the ground. show(which, x, z, yaw): there, with its upper end in the direction of yaw. */
function makeSketch({ look, put, ground }) {
  const shape = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([], 3));
  const mesh = new T.Mesh(shape, look.material(VERTEX, FRAGMENT, { transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
  mesh.frustumCulled = mesh.visible = false;
  put(mesh);
  return {
    show(which, x, z, yaw) {
      const s = Math.sin(yaw), c = Math.cos(yaw), corners = [], index = [];
      for (const text of SKETCHES[which % SKETCHES.length].split('|')) {
        const line = eased(text.trim().split(/\s+/).map(point => point.split(',').map(v => v / 100)));
        line.forEach((p, i) => {
          const a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, line.length - 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (a[1] - b[1]) / long * LINE / 2, ny = (b[0] - a[0]) / long * LINE / 2;
          for (const side of [-1, 1]) {
            const u = p[0] + nx * side, v = p[1] + ny * side, px = x + u * c - v * s, pz = z - u * s - v * c;
            corners.push(px, ground.height(px, pz) + ABOVE, pz);
          }
          const n = corners.length / 3;
          if (i) index.push(n - 4, n - 3, n - 2, n - 2, n - 3, n - 1);
        });
      }
      shape.setAttribute('position', new T.Float32BufferAttribute(corners, 3)).setIndex(index);
      mesh.visible = true;
    },
    hide() { mesh.visible = false; },
  };
}

export function create(world) {
  const { car, road, ground, solids, stage, drive, watch, play, look, begin, found, sees, calm } = world, bare = makeBare(world);
  const start = road.at(HOME.s, HOME.side), spared = SPARED.map(({ s, side, r }) => ({ ...road.at(s, side), r })), patch = RUBBED.map(({ s, side, r }) => ({ ...road.at(s, side), r }));
  const body = { x: 0, y: 0, z: 0, yaw: 0, ux: 1, uz: 0, vx: 0, vz: 0, turn: 0, half: [WIDE / 2, DEEP / 2], radius: 0, size: Math.hypot(WIDE, DEEP) / 2, m: 'rubber' };
  const core = { half: [WIDE / 2 - .15, DEEP / 2 - .15], round: .15 }, box = { half: [.6, 1.835], round: .34 }, before = { x: 0, z: 0, yaw: 0, cuts: -1 }, hit = {};             // the car, as in ../drive.js
  const squeezed = makeSpring({ period: .32, calm: .3 }), heading = makeSoft(), rises = makeSoft(), sketch = makeSketch(world), middle = new T.Vector3();
  let eraser = null, time = 0, near = null;
  let last = -Infinity, touched = false, meets = false, atHome = true, depth = 0, nx = 0, nz = 1, slips = 0;       // last: when it was pushed or touched. depth: how far it is squeezed, and (nx, nz): in which direction
  let itches = 0, scrub = 0;                                                                      // seconds until it rubs by itself, and how long it still does
  let spots = [], fresh = true, way = 0, rubbed = 0, sound = 0, gone = 0, turns = 0;              // way: meters since the last circle. turns: how often somebody has begun to push it
  let hidden = null;                                                                              // where a sketch lies that nobody has seen yet
  let crumbs = [], nextCrumb = 0;
  let over = null, back = null, backs = false, pushing = 0, rested = -Infinity;                   // backs: the car pushes in reverse gear. pushing: for how many seconds

  world.bring('toys_drawing', { eraser: 1, crumb: world.weak || calm ? FEW : CRUMBS }).then(({ eraser: [one], crumb }) => {
    stayPainted(['eraser', 'crumb']);
    crumbs = crumb.map(thing => Object.assign(thing, { spot: null, size: 0 }));
    eraser = one;
    eraser.rotation.order = 'YXZ';
    eraser.visible = true;
    home();
  });

  /** These copies never become a drawing, wherever they lie. They keep their shader, but on their map of the island there is paint everywhere. */
  function stayPainted(names) {
    const everywhere = new T.DataTexture(new Uint8Array([255, 0]), 1, 1, T.RGFormat);
    everywhere.needsUpdate = true;
    look.scene.traverse(mesh => {
      if (!mesh.isInstancedMesh || !names.includes(mesh.name)) return;
      const { vertexShader, fragmentShader, uniforms } = mesh.material;
      mesh.material = new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms: Object.assign(Object.create(uniforms), { uArrival: { value: everywhere } }) });
    });
  }

  // ---------------------------------------------------------------- the block of rubber
  function home() {
    Object.assign(body, { x: start.x, z: start.z, yaw: start.yaw, vx: 0, vz: 0, turn: 0 });
    near = road.nearest(body.x, body.z, HOME.s);
    depth = slips = scrub = 0;
    itches = ITCHES / 2;
    touched = meets = false;
    atHome = true;
  }

  /** A force (fx, fz) at a point, for h seconds. */
  function force(x, z, fx, fz, h) {
    body.vx += fx * h; body.vz += fz * h;
    body.turn += ((z - body.z) * fx - (x - body.x) * fz) * CORNER / INERTIA * h;
  }

  /** It goes sideways as seen from the car, toward this speed. */
  function drift(goal, most) {
    const more = clamp(goal - body.vx * box.ux - body.vz * box.uz, -most, most);
    body.vx += box.ux * more; body.vz += box.uz * more;
  }

  /** The car pushes it. part: how much of this frame is over. spin: how fast the car turns. */
  function push(h, part, spin) {
    const yaw = before.yaw + wrap(car.yaw - before.yaw) * part;
    box.x = mix(before.x, car.x, part); box.z = mix(before.z, car.z, part); box.ux = Math.cos(yaw); box.uz = -Math.sin(yaw);
    const dx = body.x - box.x, dz = body.z - box.z, off = dx * box.ux + dz * box.uz, behind = dz * box.ux - dx * box.uz;         // how far it is from the middle of the car: to the right, and to the back
    if (car.y > body.y + OVER || !touching(box, body, hit)) {
      depth = 0;
      meets = world.free && time - last > AGAIN && car.speed > 1 && -behind > 0 && -behind < 2.8 + COMES && Math.abs(off) < REACHES;
      if (meets) drift(clamp(-off * CENTERS, -ALONG, ALONG), HOLDS * h);
      return;
    }
    nx = -hit.nx; nz = -hit.nz; depth = hit.depth;
    const rx = hit.x - box.x, rz = hit.z - box.z, px = car.vx + spin * rz, pz = car.vz - spin * rx;                              // how fast the car moves there
    const closing = (px - body.vx - body.turn * (hit.z - body.z)) * nx + (pz - body.vz + body.turn * (hit.x - body.x)) * nz, hard = Math.max(STIFF * depth + DAMPS * closing, 0);
    force(hit.x, hit.z, nx * hard, nz * hard, h);
    if (depth > SOFT) { body.x += nx * (depth - SOFT); body.z += nz * (depth - SOFT); depth = SOFT; }
    if (world.hands.gas || world.hands.brake) {                                                 // a car that drives by itself does not feel it
      const back = (hard * WEIGHT + Math.max(car.vx * nx + car.vz * nz, 0) * HEAVY) * h;
      drive.push({ x: -nx * back, z: -nz * back });
    }
    if (Math.abs(car.speed) > .2) touched = true;                                               // and not when it only leans on a car that stands
    if (Math.abs(nz * box.ux - nx * box.uz) < .8) return;                                       // not at one of its bumpers
    const aside = car.vx * box.ux + car.vz * box.uz + spin * behind;
    drift(slips ? aside + slips * SLIPS : clamp(aside - off * CENTERS, -ALONG, ALONG), HOLDS * (slips ? 2 : 1) * h);
    if (!slips) body.turn -= (Math.sin(2 * (body.yaw - yaw)) / 2 * ALIGNS + (body.turn - spin) * 7) * h;
  }

  /** Posts and walls push it out. */
  function meet() {
    core.x = body.x; core.z = body.z; core.ux = body.ux; core.uz = body.uz;
    for (const solid of solids.near(body.x, body.z)) {
      if (solid.off || solid.bottom > body.y + .5 || solid.top < body.y + .15 || !touching(core, solid, hit)) continue;
      const into = body.vx * hit.nx + body.vz * hit.nz;
      core.x = body.x += hit.nx * hit.depth; core.z = body.z += hit.nz * hit.depth;
      if (into < 0) force(hit.x, hit.z, -hit.nx * into, -hit.nz * into, 1);
      if (depth && !slips) slips = Math.sign((body.x - solid.x) * box.ux + (body.z - solid.z) * box.uz) || 1;
    }
  }

  /** How many meters outside of its stretch of the road is that? */
  const outside = (s, side) => Math.max(s - TO, FROM - s, 0) + Math.max(side - RIGHT, LEFT - side, 0);

  /** Where it may not go on it slips off the bumper: 1 to the right of the car, -1 to the left, whatever brings it back. 0: it may go on. */
  function edge() {
    const { yaw } = road.at(near.s), c = Math.cos(yaw), n = Math.sin(yaw), s = near.s - (body.vx * n + body.vz * c) * SOON, side = near.side + (body.vx * c - body.vz * n) * SOON;
    const after = way => outside(s + way * Math.sin(car.yaw - yaw) * WIDE, side + way * Math.cos(car.yaw - yaw) * WIDE);
    return outside(s, side) ? (after(-1) < after(1) ? -1 : 1) : 0;
  }

  /** It goes to a point by itself, as erasers do: rub, rub, rub. */
  function shuffle({ x, z }) {
    const dx = x - body.x, dz = z - body.z, far = Math.hypot(dx, dz), fast = Math.min(far * 4, 2) * (.3 + 1.2 * Math.abs(Math.sin(time * 7)));
    if (far < .06) return;
    body.vx = dx / far * fast; body.vz = dz / far * fast;
    body.turn -= Math.sin(2 * (body.yaw - road.at(near.s).yaw)) * .12;
  }

  /** What it does when nobody pushes it: it makes way for a car that drives by itself, and it does not stay on the road, nor on the beach. */
  function idle() {
    const { rides, here } = world, ahead = near.s - here.s, beside = near.side < -1 ? -4.4 : 4.3, off = Math.abs(near.side) >= Math.abs(beside) - .2;
    if (rides && ahead > -4 && ahead < 14) { if (!off) shuffle(road.at(near.s, beside)); return; }
    if (atHome) { shuffle(start); return; }
    if (time - last > LEAVES && (!off || outside(near.s, near.side) > .3)) shuffle(road.at(clamp(near.s, FROM, TO), beside));
  }

  function move(dt) {
    const spin = wrap(car.yaw - before.yaw) / dt, steps = Math.ceil(dt / STEP), h = dt / steps, { x, z } = body;
    if (before.cuts !== car.cuts) Object.assign(before, { x: car.x, z: car.z, yaw: car.yaw, cuts: car.cuts });
    near = road.nearest(body.x, body.z, near.s);
    if (depth && !slips) slips = edge();
    if (touched) atHome = false; else if (!meets) idle();
    touched = false;
    const grip = outside(near.s, near.side) > .5 ? GRIP * 5 : GRIP;
    for (let i = 1; i <= steps; i++) {
      push(h, i / steps, spin);
      const fast = Math.hypot(body.vx, body.vz), left = Math.max(1 - (grip + DRAG * fast) * h / (fast || 1), 0);
      body.vx *= left; body.vz *= left; body.turn *= Math.exp(-SPINS * h);
      body.x += body.vx * h; body.z += body.vz * h; body.yaw += body.turn * h;
      body.ux = Math.cos(body.yaw); body.uz = -Math.sin(body.yaw);
      meet();
    }
    if (time - last > .5) slips = 0;
    Object.assign(before, { x: car.x, z: car.z, yaw: car.yaw });
    return Math.hypot(body.x - x, body.z - z);
  }

  /** Puts the model where the body is: it follows the ground, and gives way like rubber. When it itches, it rubs a little to and fro and leans on its worn end. */
  function pose(dt) {
    const { ux, uz } = body, t = SCRUBS - scrub, far = scrub ? STROKE * smooth(0, .12, t) * smooth(0, .3, scrub) : 0, itch = far * Math.sin(t * 16.4), x = body.x + ux * itch, z = body.z + uz * itch;
    const height = (a, b) => ground.height(x + ux * a - uz * b, z + uz * a + ux * b), left = height(-.9, 0), right = height(.9, 0), front = height(0, .45), rear = height(0, -.45);
    const soft = squeezed.step(dt, depth), wide = Math.abs(nx * ux + nz * uz), deep = Math.abs(nz * ux - nx * uz);
    body.y = (left + right + front + rear) / 4;
    eraser.position.set(x + nx * soft / 2, body.y, z + nz * soft / 2);
    middle.copy(eraser.position).y += HIGH / 2;
    eraser.rotation.set(-Math.atan2(front - rear, .9), body.yaw, Math.atan2(right - left, 1.8) - (far + itch) * .2);
    eraser.scale.set(1 - soft * wide / WIDE, 1 + soft * .4, 1 - soft * deep / DEEP);
  }

  // ---------------------------------------------------------------- the stripe
  const flakes = (count, x, z, more) => { look.burst?.('paint', count, { x, y: body.y + .1, z }, { wide: 1, out: 1.5, up: 2.2, vx: body.vx * .5, vz: body.vz * .5, colors: Math.abs(near.side) < 2.5 ? ROAD : MEADOW, ...more }); };

  /** A crumb is left behind and lies in this circle. */
  function crumble(spot) {
    const one = crumbs[nextCrumb++ % (crumbs.length || 1)], a = Math.random() * 7, far = Math.random() * 1.5;
    if (!one) return;
    const x = spot.x + Math.cos(a) * far, z = spot.z + Math.sin(a) * far;
    one.position.set(x, ground.height(x, z), z);
    one.rotation.y = a * 5;
    one.scale.setScalar(.01);
    Object.assign(one, { spot, size: .8 + Math.random() * .7, visible: true });
  }

  /** The paint comes off here, but not from what is spared. Returns the new circle, if there is one. */
  function wipe(x, z) {
    const r = Math.min(SPOT, ...spared.map(one => Math.hypot(one.x - x, one.z - z) - one.r)), spot = { x, z, r };
    if (r < 1.5 || near.side > DRY) return null;
    spots.push(spot);
    fresh = true;
    return spot;
  }

  /** It has moved so many meters, and the paint comes off behind it. */
  function rub(meters, dt) {
    const fast = Math.hypot(body.vx, body.vz);
    way += meters;
    sound -= dt;
    if (fast > .8 && sound < 0) { sound = .42; play('rub', { at: body, pitch: .8 + fast * .05, volume: Math.min(.4 + fast * .12, 1) }); }
    if (way < EVERY || fast < .1) return;
    way = 0;
    const x = body.x - body.vx / fast * BEHIND, z = body.z - body.vz / fast * BEHIND, spot = wipe(x, z);
    flakes(9, x, z);
    if (!spot) return;
    if (hidden && Math.hypot(hidden.x - x, hidden.z - z) < 1.2) { Object.assign(spot, hidden, { r: AROUND }); hidden = null; }
    if (!calm) for (let i = turns > 1 ? 2 : 1; i > 0; i--) crumble(spot);
  }

  /** The paint comes back where the oldest circle was, and takes its crumbs with it. */
  function fade() {
    if (!spots.length || time - last < KEEPS || time < gone) return;
    gone = time + RETURNS;
    const [spot] = spots.splice(0, 1);
    for (const one of crumbs) if (one.spot === spot) one.size = 0;
    fresh = true;
    stage.tell('stirs', DRIES);
    if (!spots.length) world.later(DRIES, () => { if (!spots.length) sketch.hide(); });
  }

  /** From the second time on something lies under the paint ahead, upright for whoever looks at it, see film. */
  function hide() {
    const { yaw } = road.at(near.s), way = Math.sign(Math.cos(car.yaw - yaw) * car.speed) || 1, s = near.s + way * AHEAD;
    hidden = null;
    sketch.hide();
    if (s < FROM + 1 || s > TO) return;
    hidden = road.at(s, clamp(world.here.side, LEFT + 2, RIGHT - 2));
    sketch.show(turns - 2, hidden.x, hidden.z, hidden.yaw + (aside() ? Math.PI / 2 : way < 0 ? Math.PI : 0));
  }

  // ---------------------------------------------------------------- the camera
  const aside = () => !calm && stage.camera.aspect > 1;
  /** Where the car goes, also in reverse gear. */
  const course = () => car.yaw + (backs ? Math.PI : 0);
  /** From the beach, so that one picture shows the eraser, the car and the stripe behind it. When the car has stopped, it rises and shows more of the stripe. An upright picture is too narrow for that and looks down from behind. */
  function film() {
    backs = car.speed < 0;
    const wide = aside(), beach = Math.sign(Math.cos(course() - road.at(near.s).yaw)) || 1;
    const at = (behind, right, up) => { const s = Math.sin(heading.value), c = Math.cos(heading.value); return [car.x + s * behind + c * right, car.y + up, car.z + c * behind - s * right]; };
    heading.set(course());
    rises.set(0);
    const eye = () => {
      const r = rises.value, past = world.here.s - STAYS, behind = 1.6 + 3 * r;
      return wide ? at(beach > 0 ? Math.max(behind, past) : Math.min(behind, -past), beach * (7.6 + r), 5.4 + 3 * r) : at(5.5 + 4 * r, beach * 3.5, 8.5 + 4 * r);
    };
    return watch({ at: eye, look: () => at(wide ? 1 + 3 * rises.value : 5.5 * rises.value - 1, 0, .4), lens: 46, comes: .8, goes: 1.1, seconds: 12 });
  }

  function end() {
    back?.();
    over?.();
    back = over = null;
    rested = time;
  }

  /** It rubs a little by itself, so that everybody sees what it is. */
  function scratch() {
    if (scrub || touched) return false;
    scrub = SCRUBS;
    itches = ITCHES;
    play('rub', { at: body, volume: .6 });
    for (const side of calm ? [] : [-1, 1]) flakes(7, body.x + body.ux * side, body.z + body.uz * side, { wide: .3, up: 2.6 });
    return true;
  }

  /** A finger makes it rub too, and then the paint comes off all around it. */
  function touch() {
    if (!scratch()) return;
    last = time;
    wipe(body.x, body.z);
  }

  return {
    at: { x: start.x, z: start.z }, r: WAKES,
    get things() { return eraser ? [{ at: middle, r: 1.3, stays: true, touch }] : []; },
    enter() { fresh = true; },
    leave() { this.rest(); bare([]); },
    tick(dt, distance) {
      if (!eraser) return;
      time += dt;
      heading.follow(heading.value + wrap(course() - heading.value), .9, dt);
      const pushed = touched, meters = move(dt);
      scrub = Math.max(scrub - dt, 0);
      if (atHome && !calm && distance < SEEN && (itches -= dt) < 0) scratch();
      pose(dt);
      rub(meters, dt);
      for (const one of crumbs) if (one.visible) { const s = one.scale.x + clamp(one.size - one.scale.x, -4 * dt, 6 * dt); one.scale.setScalar(s); one.visible = s > 0; }
      if (touched) {
        if (!pushed && time - last > 3) { turns++; play('squeak', { at: body }); if (turns > 1) hide(); }
        last = time;
        rubbed += meters;
        pushing = Math.hypot(body.vx, body.vz) > 1.5 ? pushing + dt : 0;
        if (rubbed > 3) found('rub');
      } else pushing = 0;
      if (!over && !calm && pushing > .3 && time - rested > 6) { over = begin(end); if (over) back = film(); }
      if (over) {
        const stands = Math.abs(car.speed) < 1.5;
        rises.follow(stands ? 1 : 0, 1.4, dt);
        if (time - last > (stands ? 2.4 : 1)) end();
      }
      if (!atHome && !spots.length && time - last > KEEPS && distance > 12 && !sees(body, 2) && !sees(start, 2)) home();
      fade();
      if (fresh) { fresh = false; bare([...patch, ...spots]); }
    },
    rest() {
      if (over) end();
      home();
      for (const one of crumbs) one.visible = false;
      sketch.hide();
      hidden = null;
      spots = [];
      way = rubbed = pushing = 0;
      last = rested = -Infinity;
      fresh = true;
    },
  };
}
