// The camera behind the car. It should feel like nothing at all: always where you would have put it yourself.
//
// On the road it hangs over the road behind the car, not behind the car's nose. So it stays calm while the car swings left and right, and
// between houses it looks down the lane. Beside the road it follows the nose. Where a wall or a hill is in the way it looks for a free
// direction nearby, and if there is none it comes closer and higher.
import { outline } from './solids.js';

const BOOM = 8.8, HEIGHT = 3.6;                        // behind and above the car, in meters
const SHORTEST = 3.4;
const CHEST = 1.25;                                    // the point of the car that must stay visible, above the ground
const LENS = 44;                                       // degrees from top to bottom, for a picture of 16 to 9
const DIRECTIONS = [0, .14, -.14, .28, -.28, .45, -.45, .68, -.68, .95, -.95];                            // where to look for a free view, in radians from the best one

const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;

/** A value that moves to its target like a door with a good closer: quick, soft at both ends, never past it. time is about how long it takes. */
function makeSoft(value = 0) {
  let speed = 0;
  return {
    get value() { return value; },
    set(v) { value = v; speed = 0; },
    follow(target, time, dt) {
      const w = 2 / time, x = w * dt, fade = 1 / (1 + x + .48 * x * x + .235 * x * x * x), gap = value - target, step = (speed + w * gap) * dt;
      speed = (speed - w * step) * fade;
      value = target + (gap + step) * fade;
      return value;
    },
  };
}

/** A soft curve through points, for flights. t runs from 0 (first) to 1 (last). */
function through(points, t) {
  const last = points.length - 1, u = clamp(t) * last, i = Math.min(Math.floor(u), last - 1), f = u - i, p = k => points[clamp(k, 0, last)];
  return points[0].map((_, k) => {
    const a = p(i - 1)[k], b = p(i)[k], c = p(i + 1)[k], d = p(i + 2)[k];
    return b + f * ((c - a) / 2 + f * (a - 2.5 * b + 2 * c - d / 2 + f * ((d - a) / 2 + 1.5 * (b - c))));
  });
}

/** camera: a three.js PerspectiveCamera. road is optional. calm: for visitors who prefer less motion. */
export function makeChase(camera, { ground, solids, road, calm = false }) {
  const trail = makeSoft(), height = makeSoft(), boom = makeSoft(BOOM), dodge = makeSoft(), lift = makeSoft(), ahead = makeSoft(), lens = makeSoft(LENS), onRoad = makeSoft(), coverRight = makeSoft(), coverBottom = makeSoft(), bank = makeSoft();
  const orbit = { yaw: 0, up: 0, rest: 9 }, spot = {}, view = { at: [0, 0, 0], look: [0, 0, 1], lens: LENS, roll: 0 };
  let cuts = -1, jump = true, free = 1, wanted = 0, time = 0, tremble = 0, flight = null, looks = 0;

  // ---------- what is in the way ----------
  /**
   * Looks from the car toward the camera. Returns how much of the way is free of walls (0 to 1), and in `leaves` how much of it is hidden by trees.
   * The camera itself needs more room than the line of sight, because roofs stick out over walls.
   */
  const result = { free: 1, leaves: 0 };
  function probe(x, y, z, dx, dy, dz) {
    const steps = Math.ceil(Math.hypot(dx, dz) / .55);
    result.free = 1; result.leaves = 0;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, px = x + dx * t, py = y + dy * t, pz = z + dz * t, room = .12 + .75 * t * t;
      for (const solid of solids.near(px, pz)) {
        if (solid.off || py < solid.bottom || py > solid.top + .4) continue;
        if (solid.crown) {
          const up = clamp((py - solid.at[1]) / solid.h);                                                 // trees are cones, more or less
          if (up > .15 && Math.hypot(px - solid.x, pz - solid.z) < solid.crown * 1.25 * (1 - up) + .3 * t) result.leaves += 1 / steps;
          continue;
        }
        if (Math.max(solid.half[0], solid.half[1], solid.radius) < .4) continue;                          // a lamp post hides nothing
        if (outline(solid, px, pz, spot).gap < room) { result.free = (i - 1) / steps; return result; }
      }
    }
    return result;
  }

  /** How much higher the camera must be so that no hill is between it and the car. */
  function overHills(x, y, z, dx, dy, dz) {
    let more = Math.max(ground.height(x + dx, z + dz) + 1.3 - (y + dy), 0);
    for (let t = .3; t < 1; t += .14) more = Math.max(more, (ground.height(x + dx * t, z + dz * t) + .5 - (y + dy * t)) / t);
    return more;
  }

  /** Picks the direction with the best view, but does not change its mind for little. */
  function choose(x, y, z, yaw, length, up) {
    let best = 0, least = Infinity;
    for (const turn of DIRECTIONS) {
      const dx = Math.sin(yaw + turn) * length, dz = Math.cos(yaw + turn) * length, { free, leaves } = probe(x, y, z, dx, up, dz);
      const cost = (1 - free) * 7 + leaves * 5 + Math.min(overHills(x, y, z, dx, up, dz), 4) * .35 + Math.abs(turn) * 1.1 + Math.abs(turn - wanted) * .5;
      if (cost < least) { least = cost; best = turn; }
    }
    return best;
  }

  // ---------- following ----------
  /** Where the road is behind and ahead of the car, as directions: { back, front, trust }. */
  function lane(car) {
    const line = car.line ?? road;
    if (!line) return null;
    const off = wrap(car.yaw - line.at(car.s).yaw), way = Math.abs(off) > Math.PI / 2 ? -1 : 1, askew = way > 0 ? off : wrap(off + Math.PI), half = line.width(car.s) / 2;
    const trust = (1 - smooth(half - .2, half + 1.6, Math.abs(car.side))) * (1 - smooth(.55, 1.15, Math.abs(askew)));
    const behind = line.at(car.s - way * BOOM, car.side * .5), before = line.at(car.s + way * (5 + Math.abs(car.speed) * .7), car.side * .5);
    return { trust, back: Math.atan2(behind.x - car.x, behind.z - car.z), front: Math.atan2(car.x - before.x, car.z - before.z), rise: (car.y - behind.y) / BOOM };
  }

  /** The view for driving. Fills `view`. */
  function follow(dt, car) {
    const fast = Math.abs(car.speed), here = lane(car), tall = camera.aspect < 1 ? 1.12 : 1;
    if (jump) { trail.set(car.yaw); height.set(car.y); onRoad.set(here?.trust ?? 0); boom.set(BOOM * tall); }

    // The direction from the car to the camera. In reverse gear it stays where it is.
    if (car.speed > -.3 || car.carried) trail.follow(trail.value + wrap(car.yaw - trail.value), mix(.9, .42, smooth(.5, 5, fast)), dt);
    const trust = onRoad.follow(here?.trust ?? 0, .7, dt);
    let yaw = trail.value + (here ? wrap(here.back - trail.value) * trust : 0);

    const x = car.x, y = height.follow(car.y, .32, dt) + CHEST, z = car.z;
    const length = (BOOM + .07 * fast) * tall, up = HEIGHT * (tall > 1 ? 1.2 : 1) - CHEST - (here ? here.rise * trust * BOOM * .5 : 0) + orbit.up * 5;
    if (jump || looks++ % 4 === 0) wanted = choose(x, y, z, yaw, length, up);
    if (jump) { dodge.set(wanted); lift.set(0); }
    yaw += dodge.follow(wanted, .55, dt) + orbit.yaw;

    // Walls shorten the boom, quickly. It grows back slowly. Closer means higher, to look over the car. Hills only lift it.
    let dx = Math.sin(yaw) * length, dz = Math.cos(yaw) * length;
    const open = probe(x, y, z, dx, up, dz).free, reach = Math.max(length * open, SHORTEST), hill = overHills(x, y, z, dx, up, dz);
    if (jump) { boom.set(reach); lift.set(hill); }
    boom.follow(reach, reach < boom.value ? .16 : 1.4, dt);
    free = Math.min(boom.value, reach + .5) / length;
    const higher = lift.follow(hill, hill > lift.value ? .22 : .9, dt), close = 1 - free;
    dx *= free; dz *= free;
    const at = [x + dx, Math.max(y + up * mix(1, free, .35) + close * 1.1 + higher, ground.height(x + dx, z + dz) + .9), z + dz];

    // It looks past the car to where the road goes, and a little into the curve.
    const front = here && trust > .01 ? mix(car.turn * .35, wrap(here.front - yaw), trust) : car.turn * .35;
    if (jump) ahead.set(clamp(front * .55, -.45, .45));
    const turn = yaw + ahead.follow(clamp(front * .55, -.45, .45), .5, dt), far = 4.2 * free;
    view.look = [x - Math.sin(turn) * far, y + .1 + orbit.up * -.5 + (here ? here.rise * trust * 2 : 0), z - Math.cos(turn) * far];
    view.at = at;
    const shape = .404 * (1.78 / camera.aspect) ** .3;                                                    // tall pictures need a wider lens, or there is only car in them
    view.lens = lens.follow(Math.atan(shape) * 114.6 + 6 * smooth(4, 13, fast), .8, dt);
    if (jump) lens.set(view.lens);
    view.roll = calm ? 0 : bank.follow(clamp(car.turn * car.speed * -.0022, -.02, .02), .5, dt);
  }

  /** The view of the driver when nobody drags: it comes back by itself, sooner when the car moves. */
  function restOrbit(dt, car) {
    orbit.rest += dt;
    if (orbit.rest < (Math.abs(car.speed) > 2 ? .8 : 2.5)) return;
    const back = Math.exp(-2.2 * dt);
    orbit.yaw *= back; orbit.up *= back;
  }

  // ---------- putting it into the camera ----------
  function aim({ at, look, lens, roll }, wish, dt) {
    camera.position.set(...at);
    camera.up.set(0, 1, 0);
    camera.lookAt(...look);
    if (roll) camera.rotateZ(roll);
    if (tremble > .002) {                              // short and small: a nudge, not an earthquake
      camera.rotateX(tremble * .011 * Math.sin(time * 61)); camera.rotateY(tremble * .008 * Math.sin(time * 47 + 1));
      tremble *= Math.exp(-7 * dt);
    }
    camera.fov = lens;
    // Something covers a part of the picture: move the picture, not the camera, so that nothing looks tilted.
    const right = coverRight.follow(wish?.right ?? 0, calm ? .05 : .6, dt), bottom = coverBottom.follow(wish?.bottom ?? 0, calm ? .05 : .6, dt), w = camera.aspect * 1000;
    if (jump) { coverRight.set(wish?.right ?? 0); coverBottom.set(wish?.bottom ?? 0); }
    if (Math.abs(right) + Math.abs(bottom) > .001) camera.setViewOffset(w, 1000, right * w / 2, bottom * 620, w, 1000);
    else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** The view during a flight: along the shots and into the driving view, which goes on living underneath. */
  function flying(dt) {
    flight.t = Math.min(flight.t + dt / flight.seconds * flight.speed, 1);
    const t = flight.t * flight.t * (3 - 2 * flight.t), shots = [...flight.shots, view], pose = { at: through(shots.map(s => s.at), t), look: through(shots.map(s => s.look), t), lens: through(shots.map(s => [s.lens ?? LENS]), t)[0], roll: view.roll * t };
    pose.at[1] = Math.max(pose.at[1], ground.height(pose.at[0], pose.at[2]) + mix(2.5, .9, t));
    if (flight.t === 1) { const { done } = flight; flight = null; done(true); }
    return pose;
  }

  return {
    get calm() { return calm; }, set calm(v) { calm = v; },
    /** The best view behind the car right now, for others who want to plan a flight to it: { at, look, lens }. */
    view,
    /**
     * Call it once per frame, after the car has moved.
     * wish: how much of the picture something else covers, { right: 0..1, bottom: 0..1 }. The car then moves to the middle of what is left.
     */
    update(dt, car, wish) {
      time += dt;
      if (car.cuts !== cuts) { cuts = car.cuts; jump = true; }
      follow(dt, car);
      restOrbit(dt, car);
      aim(flight ? flying(dt) : view, wish, dt);
      jump = false;
    },
    /** Next time, be there at once instead of moving there. */
    cut() { jump = true; },
    /** Looks around: turns the camera around the car, in radians. It returns by itself after a while. */
    look(yaw, up = 0) { orbit.yaw = clamp(orbit.yaw + yaw, -Math.PI, Math.PI); orbit.up = clamp(orbit.up + up, -.35, .9); orbit.rest = 0; },
    /** A knock. k from 0 to 1. */
    shake(k) { if (!calm) tremble = Math.max(tremble, clamp(k)); },
    /** Flies along shots ([{ at: [x, y, z], look: [x, y, z], lens }]) and into the driving view. Resolves to false if it was cut short by the next flight. */
    fly(shots, seconds = 5) {
      flight?.done(false);
      flight = null;
      if (calm || !shots?.length) { jump = true; return Promise.resolve(true); }
      return new Promise(done => { flight = { shots, seconds, speed: 1, t: 0, done }; });
    },
    /** The visitor does not want to wait: the rest of the flight takes a moment. */
    skip() { if (flight) flight.speed = Math.max(flight.speed, flight.seconds * (1 - flight.t) / .7); },
    get flying() { return !!flight; },
    /** Is a ball of radius r at this point in the picture? Loose things ask before they go home. */
    sees(x, y, z, r = 1) {
      const e = camera.matrixWorldInverse.elements, depth = -(e[2] * x + e[6] * y + e[10] * z + e[14]);
      if (depth < -r) return false;
      const tall = Math.tan(camera.fov * Math.PI / 360) * 1.6, px = e[0] * x + e[4] * y + e[8] * z + e[12], py = e[1] * x + e[5] * y + e[9] * z + e[13];
      return Math.abs(px) < Math.max(depth, 0) * tall * camera.aspect + r && Math.abs(py) < Math.max(depth, 0) * tall + r && depth < 90;
    },
  };
}
