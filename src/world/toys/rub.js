// A giant eraser lies beside the road. The whole island is painted over its own construction drawing, and whoever pushes the eraser with the bumper rubs the paint off: behind the
// car stays a stripe of blueprint. The car rolls in its own stripe, so it is a drawing too, and now one can see what drives it: a hamster in a wheel.
// Ten seconds after the last push all the paint comes back, stroke by stroke.
// The eraser is soft and heavy: it takes a moment to start, slides on when the car brakes, and turns when it is pushed at a corner. It never leaves its stretch of the road.
// At the end of that stretch waits the spark, see spark.js. It throws the eraser off the bumper, and it frightens the hamster.
import * as T from 'three';
import { makeJump, makeSpring, smooth, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { touching } from '../solids.js';
import { clamp, mix } from './moves.js';

const WIDE = 2.3, DEEP = 1.16, HIGH = .6;              // meters, see art/places/toys_drawing.py. Its wide side is as wide as the bumper
const HOME = { s: 48.2, side: 2.9 }, RUBBED = [{ s: 45.9, side: 4.5, r: 1.8 }, { s: 47.2, side: 4.1, r: 2 }];               // where it lies, and what it has rubbed out before anybody came: a stripe that leads from the ring to it
const FROM = 46.8, TO = 61, LEFT = -6, RIGHT = 5.2;  // the stretch of the road that it stays on, in road meters and in meters to the right of the middle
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
const FLIES = { up: 5.4, out: 4.4, turns: 1 }, FALLS = 13;                                       // m/s: how the spark throws it off, up and toward the beach, and how often it turns over. m/s2
const BOUNCES = .5, LIES = 1.4;                        // so much of its speed is left when it comes down, and slower than this it stays there, in m/s

// What drives the car, in meters from the middle of the car at ground level.
const HUB = 1.12, RIM = .62, BROAD = .25;              // the wheel of the hamster: how high its hub is, how large it is, and half as wide
const REAR = { up: .42, back: 1.275 };                 // the rear axle, which it turns with a belt
const GEAR = .5, FASTEST = 3.2, PANICS = 6.5;          // the hamster runs half as fast as the car drives, at most so fast, and so fast when it is frightened, in m/s
const KEEPS_UP = .8, GRIPS = 4, STARES = 1.3;          // seconds that a frightened one keeps up with its wheel. Then the wheel carries it round and round. How firmly it holds on, per second. And how long it stares afterwards
const STRIDE = .6, BEATS = 6, FEET = [[-.11, .16, .14], [.11, .16, .14], [-.11, .16, -.19], [.11, .16, -.19]];        // meters for four steps, at most so many of these in a second, and where its legs begin
const SEAT = { from: 45, to: 58, side: 7.8, up: 2.9 }; // the seat on the beach. Further on stands a tree

/** Things inside the car are seen through it: in depth they are three meters closer to the eye. P: where they really are. */
const through = P => /* glsl */`vec3 toEye = cameraPosition - ${P}; vec4 closer = projectionMatrix * viewMatrix * vec4(${P} + toEye * min(3. / length(toEye), .6), 1.); gl_Position.z = closer.z / closer.w * gl_Position.w;`;
/** Lines of the drawing, as ribbons that always face the eye. other: the other end of this piece. side: half as wide as the line, to the left or to the right. */
const VERTEX = /* glsl */`
attribute vec3 other; attribute float side; varying vec3 vAt;
void main() {
  vec3 a = (modelMatrix * vec4(position, 1.)).xyz, b = (modelMatrix * vec4(other, 1.)).xyz;
  vAt = a + normalize(cross(b - a, cameraPosition - a)) * side; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.);
  ${through('vAt')}
}`;
const FRAGMENT = /* glsl */`uniform vec3 uLine; varying vec3 vAt; void main() { put(uLine * 1.3, inkAt(vAt).x); }`;

export const finds = { rub: 'Then you rubbed out the world' };

/** Lines through points as one shape for VERTEX: [[half as wide, [x, y, z], [x, y, z], …], …]. */
function drawn(lines) {
  const shape = new T.BufferGeometry(), position = [], other = [], side = [], index = [];
  for (const [wide, ...points] of lines) points.slice(1).forEach((b, i) => {
    const a = points[i], n = side.length;
    position.push(...a, ...a, ...b, ...b); other.push(...b, ...b, ...a, ...a); side.push(wide, -wide, -wide, wide);
    index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  });
  for (const [name, list, size] of [['position', position, 3], ['other', other, 3], ['side', side, 1]]) shape.setAttribute(name, new T.Float32BufferAttribute(list, size));
  return shape.setIndex(index);
}

/** These copies never become a drawing, wherever they are. They keep their shader, but on their map of the island there is paint everywhere. inside: they are in the car, and only seen where the car has none. */
function stayPainted({ look, stage }, names, inside) {
  const everywhere = new T.DataTexture(new Uint8Array([255, 0]), 1, 1, T.RGFormat);
  everywhere.needsUpdate = true;
  look.scene.traverse(mesh => {
    if (!mesh.isInstancedMesh || !names.includes(mesh.name)) return;
    let { vertexShader, fragmentShader, uniforms } = mesh.material;
    if (inside) {
      vertexShader = vertexShader.replace(/}\s*$/, `${through('vP')} }`);
      fragmentShader = fragmentShader.replace('void main() {', 'uniform sampler2D uThere; void main() { if (texture2D(uThere, vP.xz / 200. + .5).r > .5) discard;');
    }
    mesh.material = new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms: Object.assign(Object.create(uniforms), { uArrival: { value: everywhere }, uThere: uniforms.uArrival }) });
    stage.renderer.compileAsync(mesh, stage.camera, look.scene).catch(() => {});                 // no picture should have to wait for it later
  });
}

/** What drives the car. It runs as fast as the car drives, looks at whoever watches when the car stands, and is seen wherever on the island the car has lost its paint. Where the car has not been painted yet nobody shall know of it. */
function makeEngine(world) {
  const { car, look, stage, put, bring } = world, hub = new T.Object3D(), swing = new T.Object3D(), eye = new T.Vector3(), hair = makeSpring({ period: .3, calm: .25 }), jump = makeJump(), faces = makeSoft(Math.PI);
  let body = null, legs = [], hairs = null, wheel = null, time = 0, fright = 0, shock = Infinity, rests = 0;                           // fright: for how many seconds it runs for its life. shock: how many seconds ago that began
  let cuts = -1, had = false;                                                                     // had: the car has had its paint since it came here
  let rim = 0, feet = 0, angle = 0, fast = 0, stride = 0;                                         // how fast the wheel turns and the hamster runs, in m/s. angle: how far up the wheel it is, forward, and how fast that changes

  bring('toys_drawing', { hamster: 1, hamster_paw: FEET.length, hamster_hair: 1 }).then(({ hamster: [one], hamster_paw: paws, hamster_hair: [spikes] }) => {
    stayPainted(world, ['hamster', 'hamster_paw', 'hamster_hair'], true);
    const ring = (x, r, y = 0, z = 0) => Array.from({ length: 29 }, (_, i) => [x, y + r * Math.cos(i * Math.PI / 14), z + r * Math.sin(i * Math.PI / 14)]);
    const spokes = [0, 1, 2].map(i => [.012, ...[0, Math.PI].map(a => [-BROAD, RIM * Math.cos(a + i * Math.PI / 3), RIM * Math.sin(a + i * Math.PI / 3)])]);
    const rungs = ring(0, RIM).slice(1).filter((_, i) => i % 2).map(([, y, z]) => [.015, [-BROAD, y, z], [BROAD, y, z]]);
    const down = REAR.up - HUB, long = Math.hypot(down, REAR.back), belt = [-1, 1].map(side => [.014, ...[[0, 0, .15], [down, REAR.back, .11]].map(([y, z, r]) => [-BROAD - .07, y + side * r * REAR.back / long, z - side * r * down / long])]);
    const ink = look.material(VERTEX, FRAGMENT, { transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }), lines = list => Object.assign(new T.Mesh(drawn(list), ink), { userData: { shadow: false } });
    wheel = lines([[.024, ...ring(-BROAD, RIM)], [.024, ...ring(BROAD, RIM)], ...rungs, ...spokes]);
    const stand = lines([...belt, [.014, ...ring(-BROAD - .07, .15)], [.014, ...ring(-BROAD - .07, .11, down, REAR.back)], [.018, [-BROAD - .04, down, -.4], [-BROAD - .04, 0, 0], [-BROAD - .04, down, .4]]]);
    stage.renderer.compileAsync(wheel, stage.camera, look.scene).catch(() => {});
    body = one; legs = paws; hairs = spikes;
    hub.position.y = HUB;
    hub.visible = false;
    hub.add(wheel, stand, swing.add(body.add(...legs, hairs)));
    legs.forEach((leg, i) => { leg.position.set(...FEET[i]); leg.visible = true; });
    body.rotation.order = 'YXZ';
    body.visible = true;
    put(hub, stage.carModel.group);
  });

  const scared = () => shock < fright, stares = () => shock < fright + STARES;

  /** How it runs in its wheel: whoever is slower than the wheel is carried up behind, whoever is faster climbs up in front. */
  function run(dt) {
    const mad = scared(), goal = mad ? PANICS : clamp(car.speed * GEAR, -FASTEST, FASTEST), tries = mad && shock > KEEPS_UP ? 0 : goal;
    rim += (goal - rim) * (1 - Math.exp(-dt * (mad ? 6 : 12)));
    feet += (tries - feet) * (1 - Math.exp(-dt * (mad ? 25 : 4)));
    for (let left = Math.min(dt, .1); left > 0; left -= STEP) {
      fast -= (FALLS / RIM * Math.sin(angle) + GRIPS * (fast - (feet - rim) / RIM)) * Math.min(left, STEP);
      angle += fast * Math.min(left, STEP);
    }
    stride += 2 * Math.PI * clamp(feet / STRIDE, -BEATS, BEATS) * dt;
    wheel.rotation.x -= rim / RIM * dt;
    swing.rotation.x = angle;
  }

  return {
    /** It gets a fright, and runs for its life for so many seconds. */
    scare(seconds) { fright = seconds; shock = 0; },
    get scared() { return scared(); },
    /** Somebody honks. */
    startle() { jump.go(2.4); },
    tick(dt) {
      if (!body) return;
      const { x, z } = car;
      time += dt;
      shock += dt;
      const painted = look.arrival.finished({ min: { x: x - RIM, z: z - RIM }, max: { x: x + RIM, z: z + RIM } });
      if (car.cuts !== cuts) { cuts = car.cuts; had = false; }
      had ||= painted;
      hub.visible = had && !painted;
      if (!hub.visible) { angle = fast = 0; rim = feet = clamp(car.speed * GEAR, -FASTEST, FASTEST); return; }
      run(dt);
      rests = Math.abs(rim) + Math.abs(feet) < .2 ? rests + dt : 0;
      const looks = rests > (stares() ? .05 : .4), runs = clamp(Math.abs(feet)), flung = smooth(3, 7, Math.abs(fast));
      if (looks) hub.worldToLocal(eye.copy(stage.camera.position));
      const goal = looks ? Math.atan2(eye.x, eye.z) : feet < -.1 ? 0 : Math.PI, sniffs = looks && !stares() ? .06 * Math.max(Math.sin(time * 2.3), 0) * Math.sin(time * 21) : 0;
      body.position.y = .02 - RIM + runs * .045 * Math.abs(Math.sin(stride)) + jump.step(dt);
      body.rotation.set(runs * .12 * Math.sin(stride + .9) + sniffs, faces.follow(faces.value + wrap(goal - faces.value), .3, dt), scared() ? .07 * Math.sin(time * 80) : 0);
      legs.forEach((leg, i) => { leg.rotation.x = mix(runs * .95 * Math.sin(stride + (i > 1 ? Math.PI : 0) + (i % 2) * .5), i > 1 ? .9 : -.9, flung); });
      const stands = hair.step(dt, stares() ? 1 : 0);
      hairs.visible = stands > .05;
      hairs.scale.setScalar(.74 + .26 * stands);
    },
    rest() { shock = Infinity; hair.set(0); hub.visible = false; },
  };
}

/** The seat on the beach, from where both toys are watched: the car from the side, and behind it the machine and the pad. */
function makeSeat(world) {
  const { car, road, stage, watch } = world, along = makeSoft(), beside = makeSoft(), turned = makeSoft();
  let back = null, wanted = false, left = Infinity, other = null, share = 0;                      // left: seconds until it is given up. other: what else it looks at, and how much
  /** Where the seat should be: beside the car, a little ahead of it. */
  function goal() {
    const { s, side } = world.here, { yaw } = road.at(s), drives = -Math.sin(yaw) * car.vx - Math.cos(yaw) * car.vz;
    return { s: clamp(s + drives * .5 + .8 * Math.sign(Math.cos(car.yaw - yaw)), SEAT.from, SEAT.to), side: clamp(side + 6.4, 4.5, SEAT.side) };
  }
  const at = () => { const p = road.at(along.value, beside.value); return [p.x, p.y + SEAT.up, p.z]; };
  const look = () => {
    const ahead = stage.camera.aspect > 1 ? .8 : 0, x = car.x - Math.sin(car.yaw) * ahead, y = road.at(world.here.s).y + 1.2, z = car.z - Math.cos(car.yaw) * ahead, much = turned.value;
    return other ? [mix(x, other.x, much), mix(y, other.y, much), mix(z, other.z, much)] : [x, y, z];
  };
  function quit() { back?.(); back = null; wanted = false; }
  return {
    /** The camera comes here. If it is still on its way back from the view of the ring, it comes as soon as it is there. */
    sit() {
      if (!wanted) { const { s, side } = goal(); along.set(s); beside.set(side); turned.set(share = 0); other = null; }
      wanted = true;
      left = Infinity;
    },
    /** It looks at this point as well: 0 not at all, 1 only there. */
    turn(point, much) { other = point; share = much; },
    /** The camera returns to its place behind the car, after so many seconds. */
    leave(seconds = 0) { left = seconds; if (!left) quit(); },
    tick(dt) {
      if (!wanted) return;
      const { s, side } = goal();
      along.follow(s, .5, dt); beside.follow(side, .5, dt); turned.follow(share, .9, dt);
      back ??= watch({ at, look, lens: stage.camera.aspect > 1 ? 46 : 66, comes: .8, goes: 1.1, seconds: 16 });
      if ((left -= dt) <= 0) quit();
    },
  };
}

const cuts = new WeakMap();
/** What both toys show and there is only once: { engine, seat, wants }. wants: the spark is about to strike, and until then the eraser lets go of the camera. */
export function cutaway(world) {
  if (!cuts.has(world.stage)) cuts.set(world.stage, { engine: makeEngine(world), seat: makeSeat(world), wants: false });
  return cuts.get(world.stage);
}

export function create(world) {
  const { car, road, ground, solids, stage, drive, play, look, begin, found, sees, bare, calm } = world, cut = cutaway(world), { engine, seat } = cut;
  const start = road.at(HOME.s, HOME.side), spared = SPARED.map(({ s, side, r }) => ({ ...road.at(s, side), r })), patch = RUBBED.map(({ s, side, r }) => ({ ...road.at(s, side), r }));
  const body = { x: 0, y: 0, z: 0, yaw: 0, ux: 1, uz: 0, vx: 0, vz: 0, turn: 0, half: [WIDE / 2, DEEP / 2], radius: 0, size: Math.hypot(WIDE, DEEP) / 2, m: 'rubber' };
  const core = { half: [WIDE / 2 - .15, DEEP / 2 - .15], round: .15 }, box = { half: [.6, 1.835], round: .34 }, before = { x: 0, z: 0, yaw: 0, cuts: -1 }, hit = {};             // the car, as in ../drive.js
  const squeezed = makeSpring({ period: .32, calm: .3 }), flat = makeSpring({ period: .36, calm: .22 }), middle = new T.Vector3();                                             // flat: how much it is squashed when it comes down
  let eraser = null, awake = false, time = 0, near = null;
  let last = -Infinity, touched = false, meets = false, atHome = true, depth = 0, nx = 0, nz = 1, slips = 0;       // last: when it was pushed or touched. depth: how far it is squeezed, and (nx, nz): in which direction
  let itches = 0, scrub = 0;                                                                      // seconds until it rubs by itself, and how long it still does
  let spots = [], fresh = true, way = 0, sound = 0, gone = 0, turns = 0;              // way: meters since the last circle. turns: how often somebody has begun to push it
  let up = 0, climbs = 0, turning = 0;                                                            // its flight: how high it is, how fast it rises, and how much of its somersault is left, in radians
  let crumbs = [], nextCrumb = 0;
  let over = null, pushing = 0, rested = -Infinity;                                               // pushing: for how many seconds

  world.bring('toys_drawing', { eraser: 1, crumb: world.weak || calm ? FEW : CRUMBS }).then(({ eraser: [one], crumb }) => {
    stayPainted(world, ['eraser', 'crumb']);
    crumbs = crumb.map(thing => Object.assign(thing, { spot: null, size: 0 }));
    eraser = one;
    eraser.rotation.order = 'YXZ';
    eraser.visible = true;
    home();
  });

  // ---------------------------------------------------------------- the block of rubber
  function home() {
    Object.assign(body, { x: start.x, z: start.z, yaw: start.yaw, vx: 0, vz: 0, turn: 0 });
    near = road.nearest(body.x, body.z, HOME.s);
    depth = slips = scrub = up = climbs = turning = 0;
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
    if (up || car.y > body.y + OVER || !touching(box, body, hit)) {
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

  /** The spark throws it off the bumper, toward the beach. */
  function fling() {
    const { yaw } = road.at(near.s), c = Math.cos(yaw), n = Math.sin(yaw);
    body.vx = car.vx / 2 + c * FLIES.out; body.vz = car.vz / 2 - n * FLIES.out;
    up = .01; climbs = FLIES.up; turning = FLIES.turns * 2 * Math.PI;
    play('boing', { at: body });
  }

  /** It flies, comes down and bounces, as rubber does. */
  function fly(dt) {
    turning = Math.max(turning - FLIES.turns * 2 * Math.PI / (2 * FLIES.up / FALLS) * dt, 0);
    climbs -= FALLS * dt;
    up = Math.max(up + climbs * dt, 0);
    if (up) return;
    turning = 0;
    flat.push(-climbs * 1.6);
    play('squeak', { at: body, volume: Math.min(-climbs / 5, 1) });
    climbs = -climbs * BOUNCES > LIES ? -climbs * BOUNCES : 0;
    if (climbs) up = .01;
  }

  function move(dt) {
    if (up) fly(dt);
    const spin = wrap(car.yaw - before.yaw) / dt, steps = Math.ceil(dt / STEP), h = dt / steps, { x, z } = body;
    if (before.cuts !== car.cuts) Object.assign(before, { x: car.x, z: car.z, yaw: car.yaw, cuts: car.cuts });
    near = road.nearest(body.x, body.z, near.s);
    if (depth && !slips) slips = edge();
    if (touched) atHome = false; else if (!meets) idle();
    touched = false;
    const grip = outside(near.s, near.side) > .5 ? GRIP * 5 : GRIP;
    for (let i = 1; i <= steps; i++) {
      push(h, i / steps, spin);
      const fast = Math.hypot(body.vx, body.vz), left = up ? 1 : Math.max(1 - (grip + DRAG * fast) * h / (fast || 1), 0);
      body.vx *= left; body.vz *= left; body.turn *= Math.exp(-SPINS * h);
      body.x += body.vx * h; body.z += body.vz * h; body.yaw += body.turn * h;
      body.ux = Math.cos(body.yaw); body.uz = -Math.sin(body.yaw);
      if (!up) meet();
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
    const squash = clamp(flat.step(dt, 0), -.2, .4);
    body.y = (left + right + front + rear) / 4 + up;
    eraser.position.set(x + nx * soft / 2, body.y + HIGH / 2 * (1 - Math.cos(turning)) + (up && .5 * Math.abs(Math.sin(turning))), z + nz * soft / 2);
    middle.copy(eraser.position).y += HIGH / 2;
    eraser.rotation.set(-Math.atan2(front - rear, .9), body.yaw, Math.atan2(right - left, 1.8) - (far + itch) * .2 + turning);
    eraser.scale.set(1 - soft * wide / WIDE + squash * .3, 1 + soft * .4 - squash, 1 - soft * deep / DEEP + squash * .3);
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
  }

  /** The show is over. hands: the spark goes on from here, with the same camera. */
  function end(hands = false) {
    seat.leave(hands ? .3 : 0);
    over?.(hands ? 0 : undefined);
    over = null;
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

  function rest() {
    if (over) end();
    home();
    for (const one of crumbs) one.visible = false;
    spots = [];
    way = pushing = 0;
    last = rested = -Infinity;
    fresh = true;
  }

  // The hamster drives the car everywhere, so there is no `at` that this toy sleeps away from. Only the eraser does that.
  return {
    get things() { return awake ? [{ at: middle, r: 1.3, stays: true, touch }] : []; },
    tick(dt) {
      const distance = Math.hypot(car.x - start.x, car.z - start.z), wakes = !!eraser && distance < WAKES;
      time += dt;
      engine.tick(dt);
      seat.tick(dt);
      if (awake && !wakes) { rest(); bare([]); }
      awake = wakes;
      if (!awake) return;
      if (engine.scared && touched && !up) fling();
      const pushed = touched, meters = move(dt);
      scrub = Math.max(scrub - dt, 0);
      if (atHome && !calm && distance < SEEN && (itches -= dt) < 0) scratch();
      pose(dt);
      if (!up) rub(meters, dt);
      for (const one of crumbs) if (one.visible) { const s = one.scale.x + clamp(one.size - one.scale.x, -4 * dt, 6 * dt); one.scale.setScalar(s); one.visible = s > 0; }
      if (touched) {
        if (!pushed && time - last > 3) { turns++; play('squeak', { at: body }); }
        last = time;
        pushing = Math.hypot(body.vx, body.vz) > 1.5 ? pushing + dt : 0;
        if (pushing > .15) found('rub');                                                          // before the show begins, because its line is told only as long as nothing goes on
      } else pushing = 0;
      if (!over && pushing > .3 && time - rested > 6) { over = begin(end); if (over) seat.sit(); }
      if (over && cut.wants) end(true); else if (over && time - last > (Math.abs(car.speed) < 1.5 ? 2.4 : 1)) end();
      if (!atHome && !spots.length && time - last > KEEPS && distance > 12 && !sees(body, 2) && !sees(start, 2)) home();
      fade();
      if (fresh) { fresh = false; bare([...patch, ...spots]); }
    },
    honk: engine.startle,
    rest() {
      rest();
      seat.leave();
      engine.rest();
    },
  };
}
