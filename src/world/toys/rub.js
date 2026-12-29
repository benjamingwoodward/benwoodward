import { distance } from '../route.js';
// To a sheet as large as a house and a pencil as long as a car belongs an eraser. It lies beside the road, at the end of a stripe that it has already rubbed out: the whole island is painted over
// its own drawing, and there the drawing shows. Whoever pushes it with the bumper rubs out more. Some seconds after the last push the paint comes back, stroke by stroke.
// It is soft and heavy. It slides on when the car brakes, turns when it is pushed at a corner, and never leaves its stretch of the road.
import * as T from 'three';
import { makeSpring, smooth, wrap } from '../places/motion.js';

const clamp = (v, low = 0, high = 1) => Math.min(Math.max(v, low), high), UP = new T.Vector3(0, 1, 0), STEP = 1 / 120;
const WIDE = 2.3, DEEP = 1.16, HIGH = .6;              // meters, see art/places/yard.py. Its wide side is as wide as the bumper
const HOME = { s: distance(195.4), side: 3.75, turn: .5 };       // where it lies: road meters, meters to the right of the middle, and radians that it is turned
const RUBBED = [[184.4, 3.5, 1.2], [185.6, 3.1, 1.5], [186.8, 3, 1.7], [188, 2.8, 1.8], [189.2, 2.9, 1.8], [190.4, 2.8, 1.8], [191.6, 3, 1.8], [192.8, 3.1, 1.8], [194, 3.4, 1.7]];     // what it has rubbed out before anybody came: road meters, meters to the right, and how large
const FROM = distance(184), TO = distance(201) + 8, LEFT = -2.9, RIGHT = 5.2;  // the stretch that it stays on, in road meters and in meters to the right of the middle
const NOSE = 2.22, BODY = .98, SOFT = .1;              // meters from the middle of the car to its bumper and to its sides, and so far it can be squeezed
const GRIP = 3.4, SPINS = 3.2, ALIGNS = 7, CENTERS = 1.3, HEAVY = .5, SLIPS = 4.5;            // how the ground stops it, in m/s², and its turning; how it lies down flat on the bumper and slides into its middle; what the car loses of its speed; how fast it slips off the bumper where it may not go on, in m/s
const SPOT = 1.9, EVERY = .95, MOST = 34;              // meters: how large the circles are that make the stripe, and one after every so many meters. At most so many
const KEEPS = 8, RETURNS = .14;                        // seconds after the last push until the paint comes back, and between two circles
const ITCHES = 5.4, SCRUBS = 1.1, STROKE = .3;         // seconds between two times that it rubs a little by itself, how long that takes, and how many meters it goes to each side
const CRUMBS = 14, SEEN = 60, ENOUGH = 6;              // how many crumbs there are, meters from which it is awake, and after so many circles somebody has understood it

/** world: see yard.js. */
export function makeRub({ car, drive, road, ground, look, play, sees, calm, bring, note }) {
  const middle = road.at(HOME.s, 0), it = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, spin: 0 }, squash = makeSpring({ period: .32, calm: .3 }), normal = new T.Vector3(), lean = new T.Quaternion(), turn = new T.Quaternion();
  const trail = RUBBED.map(([s, side, r]) => { const { x, z } = road.at(distance(s), side); return { x, z, r }; }), circles = [];
  let eraser = null, crumbs = [], asked = false, owed = 0, last = { x: 0, z: 0 }, idle = 0, rubbed = 0, returns = 0, scratches = 0, itch = 2, next = 0, pushed = false, awake = false;

  function settle() {
    const { x, z, yaw } = road.at(HOME.s, HOME.side);
    Object.assign(it, { x, z, yaw: yaw + HOME.turn, vx: 0, vz: 0, spin: 0 });
    last = { x, z };
    rubbed = 0;
  }
  const bare = () => look.arrive('bare', awake ? [...trail, ...circles] : []);
  /** The car and the eraser stay painted, wherever they are. */
  const keep = () => look.arrive('keep', awake ? [{ x: car.x, y: car.y + .9, z: car.z, r: 2.95 }, { x: it.x, y: ground.height(it.x, it.z) + .3, z: it.z, r: 1.5 }] : []);

  /** The bumper, or a side of the car, moves it out of the way. Returns whether they touch. */
  function push() {
    if (car.y > ground.height(it.x, it.z) + HIGH * .9) return false;
    const ax = -Math.sin(car.yaw), az = -Math.cos(car.yaw), rx = -az, rz = ax, dx = it.x - car.x, dz = it.z - car.z, f = dx * ax + dz * az, r = dx * rx + dz * rz;
    const c = Math.abs(Math.cos(it.yaw - car.yaw)), s = Math.abs(Math.sin(it.yaw - car.yaw)), ahead = (c * DEEP + s * WIDE) / 2 + NOSE - SOFT - Math.abs(f), aside = (s * DEEP + c * WIDE) / 2 + BODY - SOFT - Math.abs(r);
    if (ahead <= 0 || aside <= 0) return false;
    const front = ahead < aside, sign = Math.sign(front ? f : r) || 1, nx = (front ? ax : rx) * sign, nz = (front ? az : rz) * sign, deep = front ? ahead : aside, fast = car.vx * nx + car.vz * nz, own = it.vx * nx + it.vz * nz;
    it.x += nx * deep; it.z += nz * deep;
    if (fast > own) { it.vx += nx * (fast - own); it.vz += nz * (fast - own); if (fast - own > 1.5) { squash.push(Math.min((fast - own) * .5, 3)); play('fump', { at: it, volume: .5, pitch: .9 }); } }
    if (front) {
      const slides = -r * CENTERS - (it.vx * rx + it.vz * rz);                                  // into the middle of the bumper
      it.vx += rx * slides * STEP * 8; it.vz += rz * slides * STEP * 8;
      it.spin += (wrap(2 * (car.yaw - it.yaw)) / 2 * ALIGNS - it.spin) * STEP * 10;
    }
    return true;
  }

  /** It stays on its stretch: at the ends it slips off the bumper to the side, and further out it stands like a wall. */
  function stay() {
    const { s, side } = road.nearest(it.x, it.z), { yaw } = road.at(s), rx = Math.cos(yaw), rz = -Math.sin(yaw), way = it.vx * -Math.sin(yaw) + it.vz * -Math.cos(yaw);
    if ((s > TO && way > 0 || s < FROM && way < 0) && side < RIGHT - .3) { it.vx += (rx * SLIPS - it.vx) * .2; it.vz += (rz * SLIPS - it.vz) * .2; }
    const over = side > RIGHT ? side - RIGHT : side < LEFT ? side - LEFT : 0;
    if (!over) return;
    it.x -= rx * over; it.z -= rz * over;
    const out = it.vx * rx + it.vz * rz;
    if (out * over > 0) { it.vx -= rx * out; it.vz -= rz * out; }
    const speed = car.vx * rx + car.vz * rz;           // the car behind it cannot go on either
    if (pushed && speed * over > 0) drive.push({ x: -rx * speed * .35, z: -rz * speed * .35 });
  }

  function rubs(dt) {
    const far = Math.hypot(it.x - last.x, it.z - last.z), fast = Math.hypot(it.vx, it.vz);
    if (fast > .4 && (scratches -= dt * Math.max(fast / 4, .6)) < 0) { scratches = .3; play('rub', { at: it, volume: .7, pitch: .85 + Math.min(fast, 9) * .03 }); }
    if (far > EVERY) {
      last = { x: it.x, z: it.z };
      circles.push({ x: it.x, z: it.z, r: SPOT });
      if (circles.length > MOST) circles.shift();
      bare();
      idle = 0;
      if (++rubbed === ENOUGH) note('rub');
      const crumb = crumbs[next++ % CRUMBS], angle = 6.28 * Math.random(), x = it.x + Math.cos(angle) * 1.3, z = it.z + Math.sin(angle) * 1.3;
      crumb.visible = true;
      crumb.position.set(x, ground.height(x, z) + .02, z);
      crumb.rotation.y = angle * 3;
      crumb.scale.setScalar(.9 + .5 * Math.random());
    }
    idle += dt;
    if (idle < KEEPS || !circles.length || (returns -= dt) > 0) return;
    returns = RETURNS;
    circles.shift();
    bare();
    if (!circles.length) for (const crumb of crumbs) crumb.visible = false;
  }

  function show(dt) {
    itch -= dt;
    if (itch < -SCRUBS) itch = ITCHES;
    const scrubs = itch < 0 && !pushed && !calm && !circles.length ? STROKE * Math.sin(-itch / SCRUBS * 6 * Math.PI) * smooth(0, .15, -itch) * smooth(SCRUBS, SCRUBS - .2, -itch) : 0;
    if (itch < 0 && itch + dt >= 0 && !circles.length && !calm && sees(it, 2, SEEN)) play('rub', { at: it, volume: .5 });
    const x = it.x + Math.cos(it.yaw) * scrubs, z = it.z - Math.sin(it.yaw) * scrubs, y = ground.height(x, z), e = .5, flat = squash.step(dt, 0);
    normal.set(ground.height(x - e, z) - ground.height(x + e, z), 2 * e, ground.height(x, z - e) - ground.height(x, z + e)).normalize();
    eraser.position.set(x, y - .02, z);
    eraser.quaternion.setFromUnitVectors(UP, normal).multiply(turn.setFromAxisAngle(UP, it.yaw));
    eraser.scale.set(1 + .03 * flat, 1 + .05 * flat, 1 - .06 * flat);
  }

  settle();
  return {
    at: middle,
    tick(dt) {
      const far = Math.hypot(car.x - it.x, car.z - it.z), near = far < SEEN;
      if (!asked && near) { asked = true; bring({ eraser: 1, crumb: CRUMBS }).then(all => { [eraser] = all.eraser; crumbs = all.crumb; eraser.visible = true; awake = true; bare(); }).catch(error => console.error('Nothing is rubbed out.', error)); }
      if (!eraser) return;
      if (near !== awake) { awake = near; if (!near) { circles.length = 0; settle(); for (const crumb of crumbs) crumb.visible = false; } eraser.visible = near; bare(); keep(); }
      if (!near) return;
      owed = Math.min(owed + dt, .1);
      pushed = false;
      while (owed >= STEP) {
        owed -= STEP;
        if (!car.held && !car.carried && far < 7) pushed = push() || pushed;
        const fast = Math.hypot(it.vx, it.vz), slower = fast ? Math.max(1 - GRIP * STEP / fast, 0) : 0;
        it.vx *= slower; it.vz *= slower; it.spin *= 1 - SPINS * STEP;
        it.x += it.vx * STEP; it.z += it.vz * STEP; it.yaw += it.spin * STEP;
      }
      if (pushed) drive.push({ x: -car.vx * HEAVY * dt, z: -car.vz * HEAVY * dt });
      if (pushed || it.vx || it.vz) stay();
      rubs(dt);
      show(dt);
      keep();
    },
  };
}
