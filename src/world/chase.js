// The camera behind the car. It should feel like nothing at all: always where you would have put it yourself.
//
// On the road it hangs over the road behind the car, not behind the car's nose. So it stays calm while the car swings left and right, and
// between houses it looks down the lane. Beside the road it follows the nose.
//
// The places stand beside the road, though, and who only looks down the road misses them. So every stretch of road has a view of its own
// (see postcards.js), composed like a film still: the car in the right third, the place left of it, the horizon in the upper third. The
// camera goes there as far as driving allows: a little at speed, more when the car is slow or drives itself. It comes back behind the car
// when the visitor steers hard, drives backward or leaves the road.
//
// Where something is about to come between the camera and the car, it moves aside in time. If there is no free direction, it comes closer.
import { makeObstacles } from './obstacles.js';
import { POSTCARDS, postcardAt } from './postcards.js';

const DEGREE = Math.PI / 180;

// Where the camera hangs, in meters.
const BOOM = 8.8, HEIGHT = 3.6;                        // behind the car, and above the road
const SHORTEST = 1;                                    // never closer than this, and that only between houses, when somebody looks around there
const CHEST = 1.25;                                    // above the road: the point of the car that must stay visible
const HEADROOM = .65;                                  // below banners over the road

// How the picture is built. Shares are counted from the middle of the picture to its edge.
const LENS = .404, WIDE = 1.78;                        // half the height of what it sees, one meter away, in a picture of 16 to 9: 44 degrees
const ASIDE = .36, ASIDE_TALL = .2, EDGE = .45;        // how far right of the middle the car stands: usually, on a phone, and at most
const HORIZON = .34, LOW = .48, HIGH = .6;             // how far above the middle the horizon lies, and how far below and above it the car may be
const OPEN = { right: .15, bottom: .25 };              // more than this is covered only when a card is open

// How many degrees the view may turn toward a place.
const FAST = 18, SLOW = 35;                            // from about 30 km/h, and below 10
const STANDING = 60;                                   // while a card is open or the car drives itself

const MOVES = ['tilt', 'back', 'far', 'up', 'lens'];   // what a postcard changes besides the turn
const DIRECTIONS = [0, .14, -.14, .28, -.28, .45, -.45, .68, -.68, .95, -.95];       // where to look for a free view, in radians from the best one
const SOON = [[0, .4], [.5, .35], [1, .25]];           // what hides the car now, in half a second and in a second, and how much each counts
const TRIES = 180, FEWEST = 3, MOST = 6;               // so many directions it tries per second, but at least and at most so many per picture
const PATIENCE = .5;                                   // for so many seconds a corner may be in the way while the car turns round or is off the road: the view soon swings past it
const CORNER = 2;                                      // meters: what shortens the boom by less than this is no sudden corner
const MEMORY = .6;                                     // for about so many seconds a bad direction is still avoided: a tree may stand between two of these moments
const SWINGS = 1.6;                                    // radians per second: faster than this the direction to the road behind the car only changes when it is another road
const AHEAD = [0], AROUND = [0, .12, -.12, .24, -.24], NEAR = .36;                   // where it feels for walls: usually, and while somebody turns the view

const HURRY = .6;                                      // seconds that are left of a flight when nobody wants to wait for it
const LANDS = 1;                                       // seconds before its end, from which on a film is not cut short any more. Then it hurries too
const UNCOVERS = 1.6;                                  // seconds in which a film takes over the parts of the picture that the opening has covered

const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;

/** A value that moves to its target like a door with a good closer: quick, soft at both ends, never past it. time is about how long it takes. */
function makeSoft(value = 0) {
  let speed = 0;
  return {
    get value() { return value; },
    get speed() { return speed; },
    set(v) { value = v; speed = 0; },
    follow(target, time, dt) {
      const w = 2 / time, x = w * dt, fade = 1 / (1 + x + .48 * x * x + .235 * x * x * x), gap = value - target, step = (speed + w * gap) * dt;
      speed = (speed - w * step) * fade;
      value = target + (gap + step) * fade;
      return value;
    },
  };
}

/** A soft curve through points, for short flights. t runs from 0 (first) to 1 (last). */
function through(points, t) {
  const last = points.length - 1, u = clamp(t) * last, i = Math.min(Math.floor(u), last - 1), f = u - i, p = k => points[clamp(k, 0, last)];
  return points[0].map((_, k) => {
    const a = p(i - 1)[k], b = p(i)[k], c = p(i + 1)[k], d = p(i + 2)[k];
    return b + f * ((c - a) / 2 + f * (a - 2.5 * b + 2 * c - d / 2 + f * ((d - a) / 2 + 1.5 * (b - c))));
  });
}

/** camera: a three.js PerspectiveCamera. calm: for visitors who prefer less motion. postcards: another list of views. */
export function makeChase(camera, { ground, solids, road, calm = false, postcards = POSTCARDS }) {
  const { between, foreground, hill, inWall } = makeObstacles({ ground, solids });

  // Everything that moves softly.
  const right = makeSoft(), bottom = makeSoft();       // the covered parts of the picture
  const trail = makeSoft(), height = makeSoft();       // the direction behind the car, and its height
  const onRoad = makeSoft(), lead = makeSoft();        // how much the camera follows the road, and how far it looks into the curve
  const late = makeSoft(), sense = makeSoft(1);        // how far it still has to swing over, and which way along the road the car faces: 1 to the end, -1 to the start
  const share = makeSoft(), gaze = makeSoft();         // how much the postcard counts, and how far the view turns toward the place
  const moves = Object.fromEntries(MOVES.map(key => [key, makeSoft()]));
  const lens = makeSoft(LENS), dodge = makeSoft(), boom = makeSoft(BOOM), lift = makeSoft(), bank = makeSoft();

  const card = { turn: 0, tilt: 0, back: 0, up: 0, lens: 0, tall: 0, far: 0 }, view = { at: [0, 0, 0], look: [0, 0, 1], lens: 44, roll: 0 };
  const orbit = { yaw: makeSoft(), up: makeSoft(), rest: 9 };                                             // how far somebody has turned the view
  const costs = new Float32Array(DIRECTIONS.length), triedAt = new Float32Array(DIRECTIONS.length);
  const gates = solids.all.filter(({ m }) => m === 'board').map(({ x, z, bottom }) => ({ ...road?.nearest(x, z), bottom })).filter(({ distance }) => distance < 2);
  let dt = 0, time = 0, cuts = -1, jump = true;        // jump: be there at once in this frame, instead of moving there
  let leaps = false, jumped = false;                   // the next picture, and this one, comes from quite another place than the one before
  let next = 0, wanted = 0, stands = 0, hidden = 0, tremble = 0, backBefore = 0, flight = null;            // flight: see fly

  /** Moves a soft value on and returns it. */
  const glide = (soft, target, seconds) => { if (jump) soft.set(target); return soft.follow(target, seconds, dt); };

  // ---------- where the road goes ----------
  /** Where the camera would hang behind a car at s. way: 1 if it drives toward the end of the line, -1 if back to the start. */
  const behind = (line, s, side, way) => line.at(s - way * BOOM, side * .5);

  /**
   * The road around the car. back: the direction from the car to the road behind it. front: from the road ahead to the car.
   * rise: how steep it is. askew: how far the car's nose is off its direction. trust: how much the car follows this road, 0 to 1.
   */
  function lane(car) {
    const line = car.line ?? road;
    if (!line) return null;
    const off = wrap(car.yaw - line.at(car.s).yaw), way = Math.abs(off) > Math.PI / 2 ? -1 : 1;
    const askew = Math.abs(way > 0 ? off : wrap(off + Math.PI)), half = line.width(car.s) / 2;
    const from = behind(line, car.s, car.side, way), to = line.at(car.s + way * (5 + Math.abs(car.speed) * .7), car.side * .5);
    return {
      line, way, askew,
      trust: (1 - smooth(half - .2, half + 1.6, Math.abs(car.side))) * (1 - smooth(.55, 1.15, askew)),
      back: Math.atan2(from.x - car.x, from.z - car.z), front: Math.atan2(car.x - to.x, car.z - to.z), rise: (car.y - from.y) / BOOM,
    };
  }

  /** How much lower a camera at this height must hang to pass below the banners over the road. It ducks in time and comes up again behind them. */
  function duck(car, here, length, height) {
    let most = 0;
    if (here?.line !== road) return most;
    for (const { s, bottom } of gates) {
      const ahead = (s - car.s) * here.way + length;   // so far the camera has to go until it is there
      most = Math.max(most, (height + HEADROOM - bottom) * smooth(7, 1.5, ahead) * smooth(-4.5, -.5, ahead));
    }
    return most;
  }

  // ---------- what is in the way ----------
  const moments = SOON.map(([seconds, counts]) => ({ seconds, counts, x: 0, y: 0, z: 0, turned: 0 }));

  /** Where the car will be now and in the next second, and how far the road behind it has turned by then. base: the direction to it now. */
  function lookAhead(car, here, base) {
    for (const moment of moments) {
      const far = car.speed * moment.seconds;
      let { x, z } = car, y = car.y - car.lifted, turned = 0;
      if (Math.abs(far) > .5 && here?.trust > .5) {
        const s = car.s + here.way * Math.abs(far), from = behind(here.line, s, car.side, here.way);
        ({ x, y, z } = here.line.at(s, car.side));
        turned = wrap(Math.atan2(from.x - x, from.z - z) - base);
      } else if (Math.abs(far) > .5) {
        x -= Math.sin(car.yaw) * far;
        z -= Math.cos(car.yaw) * far;
        y = Math.max(ground.height(x, z), y - 1);
      }
      moment.x = x; moment.y = y + CHEST; moment.z = z; moment.turned = turned;
    }
  }

  /**
   * What it costs to have the camera in this direction from the car at all these moments. A tree that passes by costs little.
   * yaw: the best direction, turn: how far from it. to: where the camera looks.
   */
  function costOf({ yaw, to, length, above, sees }, turn) {
    let cost = 0;
    for (const { counts, x, y, z, turned } of moments) {
      const angle = yaw + turned + turn, dx = Math.sin(angle) * length, dz = Math.cos(angle) * length;
      const { free, hidden, over } = between(x, y, z, dx, above, dz), close = foreground(x + dx, y + above, z + dz, to + turned, sees);
      cost += counts * ((1 - free) * 7 + hidden * 2.4 + close * close * 2 + Math.min(Math.max(hill(x, y, z, dx, above, dz), over), 4) * .35);
    }
    return cost;
  }

  /** Picks the direction with the best view, but does not change its mind for little. Every frame tries a few of them, the first one after a jump all. */
  function choose(car, here, plan) {
    lookAhead(car, here, plan.base);
    for (let k = jump ? DIRECTIONS.length : clamp(Math.round(dt * TRIES), FEWEST, MOST); k > 0; k--) {
      next = (next + 1) % DIRECTIONS.length;
      const cost = costOf(plan, DIRECTIONS[next]);
      costs[next] = jump ? cost : Math.max(cost, costs[next] * Math.exp((triedAt[next] - time) / MEMORY));
      triedAt[next] = time;
    }
    if (jump) wanted = 0;
    let best = 0, least = Infinity;
    for (let i = 0; i < DIRECTIONS.length; i++) {
      const turn = DIRECTIONS[i], cost = costs[i] + Math.abs(turn) * 1.1 + Math.abs(turn - wanted) * .5;
      if (cost < least) { least = cost; best = turn; }
    }
    return best;
  }

  /**
   * How far the camera can go in this direction. free: without coming close to a wall, clear: without a wall in between. While somebody turns
   * the view, walls to the left and right count a little already. So it draws closer before it passes a corner, not after.
   */
  function room(x, y, z, yaw, length, above) {
    let free = length, clear = length;
    for (const beside of Math.abs(orbit.yaw.value) > .01 ? AROUND : AHEAD) {
      const way = between(x, y, z, Math.sin(yaw + beside) * length, above, Math.cos(yaw + beside) * length);
      free = Math.min(free, length * mix(way.free, 1, Math.abs(beside) / NEAR));
      if (!beside) clear = length * way.clear;
    }
    return { free: Math.max(free, SHORTEST), clear: Math.max(clear, SHORTEST) };
  }

  // ---------- following ----------
  /** Takes the postcard of this stretch of road, or gives it up if the visitor steers hard, drives backward or leaves the road. */
  function takePostcard(car, here) {
    const willing = here?.line === road && car.speed > -.3 ? here.trust * (1 - smooth(.2, .5, here.askew)) : 0;
    if (willing) postcardAt(car.s, postcards, card);
    glide(share, willing, willing < share.value ? .9 : 2.4);
    for (const key of MOVES) glide(moves[key], card[key] * share.value, 1.6);
  }

  /**
   * How far the view turns toward the place, in radians. Who steers must see where the road goes.
   * ahead: the direction of the road in the picture. half: the angle from the middle of the picture to its side. tall: 1 if it stands upright.
   */
  function turnToPlace(car, way, wish, ahead, half, tall) {
    const speed = Math.abs(car.speed), auto = wish?.auto, open = wish?.right > OPEN.right || wish?.bottom > OPEN.bottom;
    const calmly = stands > .7 ? STANDING : SLOW, most = way < 0 ? FAST : auto || open ? calmly : mix(SLOW, FAST, smooth(3, 8, speed));
    const turn = clamp(card.turn + card.tall * tall, -most, most) * DEGREE * way, inSight = clamp(turn, ahead - half * .8, ahead + half * .8);
    return glide(gaze, mix(turn, inSight, auto ? 0 : smooth(1.5, 5, speed)) * share.value, stands > .7 ? 3 : 1.6);
  }

  /** The view for driving. Fills `view`. */
  function follow(car, wish) {
    const speed = Math.abs(car.speed), here = lane(car), way = here?.way ?? 1;
    stands = speed < .4 ? stands + dt : 0;
    takePostcard(car, here);

    // The view is composed for the part of the picture that nothing covers. Narrow pictures see more, and so do fast drivers.
    const uncovers = calm ? .05 : flight?.pose ? UNCOVERS : .6;
    glide(right, wish?.right ?? 0, uncovers);
    glide(bottom, wish?.bottom ?? 0, uncovers);
    const shape = camera.aspect * (1 - right.value) / (1 - bottom.value), tall = smooth(1, .55, shape);
    const opening = Math.atan(LENS * (WIDE / shape) ** .3) + (3 * smooth(4, 13, speed) + moves.lens.value / 2) * DEGREE;
    const up = glide(lens, Math.tan(opening), .8), wide = up * shape, edge = Math.atan(wide * EDGE);

    // The direction from the car to the camera, before anything turns it. In reverse gear it stays where it is.
    if (jump || car.speed > -.3 || car.carried) glide(trail, trail.value + wrap(car.yaw - trail.value), mix(.9, .42, smooth(.5, 5, speed)));
    const trust = glide(onRoad, here?.trust ?? 0, .7), back = trail.value + (here ? wrap(here.back - trail.value) * trust : 0);

    // Where the car turns round or takes a side lane, the road behind it is another one all at once. Then the view swings over calmly.
    const leap = wrap(back - backBefore), tooFar = leap - clamp(leap, -SWINGS * dt, SWINGS * dt);
    if (tooFar) late.set(wrap(late.value - tooFar));
    backBefore = back;
    const base = back + glide(late, 0, .8);

    // The view turns a little into the curve, and toward the place. The car stands aside for it, and the camera swings around the car
    // as far as that is not enough.
    const front = mix(car.turn * .35, here ? wrap(here.front - base) : 0, trust), into = glide(lead, clamp(front * .25, -.2, .2), .5);
    const turn = into + turnToPlace(car, way, wish, front - into, Math.atan(wide), tall);
    const aside = clamp(into + Math.atan(wide * mix(ASIDE, ASIDE_TALL, tall)) * share.value * glide(sense, way, .5), -edge, edge), swing = turn - aside;

    // How far away it hangs, and whether another direction is better.
    const { x, z } = car, y = glide(height, car.y - car.lifted, .32) + CHEST, slope = here ? here.rise * trust : 0;
    const length = (BOOM + .07 * speed + moves.back.value + moves.far.value * smooth(1, .8, camera.aspect)) * mix(1, 1.12, tall);
    const high = HEIGHT * mix(1, 1.2, tall) - CHEST + moves.up.value - slope * BOOM * .5 + orbit.up.value * 5;
    const above = high - duck(car, here, length, y + high) * trust;
    wanted = choose(car, here, { base, yaw: base + swing, to: base + turn, length, above, sees: wide });
    const yaw = base + swing + glide(dodge, wanted, hidden ? .3 : mix(.55, .8, smooth(2, 8, speed))) + orbit.yaw.value;

    // Walls shorten the boom, quickly, and at once if they really are in the way. It grows back slowly. Only a corner that comes in between while
    // the car turns round, or beside the road, is given a moment. Closer means higher, to look down on the car. Hills and low walls only lift the camera.
    const dx = Math.sin(yaw) * length, dz = Math.cos(yaw) * length, { free: reach, clear } = room(x, y, z, yaw, length, above);
    const over = Math.max(hill(x, y, z, dx, above, dz), between(x, y, z, dx, above, dz).over);
    if (reach > boom.value && boom.speed < 0) boom.set(boom.value);          // it is close enough now, whatever its momentum says
    const before = boom.value, most = clear + .25, tooLong = glide(boom, reach, reach < before ? .16 : 1.4) > most;
    const waits = tooLong && !jump && trust < .9 && before - most > CORNER && hidden < PATIENCE && Math.abs(orbit.yaw.value) < .01
      && !inWall(x + Math.sin(yaw) * before, y + above + lift.value, z + Math.cos(yaw) * before);
    if (tooLong) boom.set(waits ? before : most);
    hidden = waits ? hidden + dt : 0;
    const free = boom.value / length, higher = glide(lift, over, over > lift.value ? .22 : .9);
    const px = x + dx * free, pz = z + dz * free;
    const py = Math.max(y + above * mix(1, free, .35) + (1 - free) ** 2 * 3 + higher, ground.height(px, pz) + .9);

    // It looks down so far that the horizon lies in the upper third, but never so little that the car leaves the picture below, or so much
    // that it leaves it above. When the car is lifted or falls, what counts is where it really is.
    const drop = y - CHEST - car.y, seen = y - Math.sign(drop) * Math.max(Math.abs(drop) - .6, 0), under = Math.atan2(py - seen, length * free);
    const toHorizon = Math.atan(up * HORIZON) - Math.atan(slope) * .5 - moves.tilt.value * DEGREE;
    const down = clamp(toHorizon, under - Math.atan(up * LOW), under + Math.atan(up * HIGH)), to = yaw + clamp(aside - dodge.value, -edge, edge), far = 13;
    view.at = [px, py, pz];
    view.look = [px - Math.sin(to) * Math.cos(down) * far, py - Math.sin(down) * far, pz - Math.cos(to) * Math.cos(down) * far];
    view.lens = Math.atan(up / (1 - bottom.value)) * 2 / DEGREE;
    view.roll = calm ? 0 : glide(bank, clamp(car.turn * car.speed * -.0022, -.02, .02), .5);
  }

  /** When nobody drags the view any more, it comes back by itself. Sooner when the car moves. */
  function restOrbit(car) {
    orbit.rest += dt;
    if (orbit.rest < (Math.abs(car.speed) > 2 ? .8 : 2.5)) return;
    orbit.yaw.follow(0, 1.3, dt);
    orbit.up.follow(0, 1.3, dt);
  }

  // ---------- putting it into the camera ----------
  function aim({ at, look, lens, roll }) {
    camera.position.set(...at);
    camera.up.set(0, 1, 0);
    camera.lookAt(...look);
    if (roll) camera.rotateZ(roll);
    if (tremble > .002) {                              // short and small: a nudge, not an earthquake
      camera.rotateX(tremble * .011 * Math.sin(time * 61));
      camera.rotateY(tremble * .008 * Math.sin(time * 47 + 1));
      tremble *= Math.exp(-7 * dt);
    }
    camera.fov = lens;
    // The middle of the view goes to the middle of the part that nothing covers. The picture moves, not the camera, so nothing looks tilted.
    const width = camera.aspect * 1000;
    if (right.value + bottom.value > .001) camera.setViewOffset(width, 1000, right.value * width / 2, bottom.value * 500, width, 1000);
    else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  // ---------- flying ----------
  /** Along a few shots and into the driving view, all in one soft move. t: from 0 to 1. */
  function sweep(shots, t) {
    const soft = t * t * (3 - 2 * t), all = [...shots, view], along = key => through(all.map(shot => shot[key]), soft);
    const pose = { at: along('at'), look: along('look'), lens: through(all.map(({ lens }) => [lens ?? view.lens]), soft)[0], roll: view.roll * soft };
    pose.at[1] = Math.max(pose.at[1], ground.height(pose.at[0], pose.at[2]) + mix(2.5, .9, soft));
    return pose;
  }

  /** What the camera sees during a flight. The driving view goes on living underneath. */
  function flying() {
    const { shots, seconds, now } = flight;
    flight.speed = mix(flight.haste, flight.speed, Math.exp(-9 * dt));
    flight.part = Math.min(flight.part + dt / seconds * flight.speed, 1);
    now.t = flight.part * seconds;
    const pose = flight.pose?.(now.t, view) ?? sweep(shots, flight.part), scene = pose.scene ?? 0;
    now.key = pose.key;
    if (scene !== flight.scene) leaps = true;
    flight.scene = scene;
    if (flight.part === 1) land();
    return pose;
  }

  /** The flight is over, and the driving view goes on from here. */
  function land() {
    const { done } = flight;
    flight = null;
    done(true);
  }

  /** Cuts a film short: the picture gets dark, and when the light comes back, the camera is behind the car. */
  async function cutShort(film) {
    if (film.ends) return;
    film.ends = true;
    await film.darken?.();
    if (flight !== film) return;                       // meanwhile it has landed, or another flight has begun
    jump = leaps = true;
    land();
  }

  return {
    get calm() { return calm; }, set calm(v) { calm = v; },
    /** The best view behind the car right now, for others who want to plan a flight to it: { at, look, lens }. */
    view,
    /**
     * Call it once per frame, after the car has moved.
     * wish.right, wish.bottom: how much of the picture something else covers there, 0 to 1. wish.auto: true while the car drives itself.
     */
    update(seconds, car, wish) {
      dt = seconds;
      time += dt;
      if (car.cuts !== cuts) { cuts = car.cuts; jump = true; }
      follow(car, wish);
      restOrbit(car);
      aim(flight ? flying() : view);
      jumped = leaps;
      jump = leaps = false;
    },
    /** Next time, be behind the car at once instead of moving there. A flight that is still on its way ends too. */
    cut() {
      flight?.done(false);
      flight = null;
      jump = true;
    },
    /** Looks around: turns the camera around the car, in radians. It returns by itself after a while. */
    look(yaw, up = 0) {
      orbit.yaw.set(clamp(orbit.yaw.value + yaw, -Math.PI, Math.PI));
      orbit.up.set(clamp(orbit.up.value + up, -.35, .9));
      orbit.rest = 0;
    },
    /** A knock. k from 0 to 1. */
    shake(k) { if (!calm) tremble = Math.max(tremble, clamp(k)); },
    /**
     * Flies into the driving view in so many seconds. Resolves to false if it was cut short by the next flight. There are two kinds, see flights.js and film.js:
     *   { shots, seconds }          along a few shots, [{ at: [x, y, z], look: [x, y, z], lens }], in one soft move
     *   { pose, seconds, darken }   a film. pose(t, view): what the camera sees after t seconds, see pilot.js. darken(): makes the picture dark for a moment, and
     *                               resolves as soon as it is. For those who have seen enough of the film
     */
    fly({ shots, seconds = 5, pose, darken }) {
      flight?.done(false);
      flight = null;
      if (calm || !shots?.length && !pose) { jump = leaps = true; return Promise.resolve(true); }
      return new Promise(done => { flight = { shots, seconds, pose, darken, done, part: 0, speed: 1, haste: 1, scene: 0, now: { t: 0, key: null } }; });
    },
    /** The visitor does not want to wait. A short flight hurries. A film is cut short, because it would race through the houses. */
    skip() {
      if (!flight) return;
      const left = flight.seconds * (1 - flight.part);
      if (flight.pose && left > LANDS) cutShort(flight); else flight.haste = Math.max(flight.haste, left / HURRY);
    },
    /** Null behind the car. During a flight { t, key }: for how many seconds already, and the last key that a film has passed. */
    get flying() { return flight && flight.now; },
    /** In this picture the camera is suddenly somewhere else, because a film has a hidden cut there or was cut short. */
    get jumped() { return jumped; },
    /** Is a ball of radius r at this point in the picture? Loose things ask before they go home. */
    sees(x, y, z, r = 1) {
      const e = camera.matrixWorldInverse.elements, depth = -(e[2] * x + e[6] * y + e[10] * z + e[14]);
      if (depth < -r) return false;
      const tall = Math.tan(camera.fov * Math.PI / 360) * 1.6, px = e[0] * x + e[4] * y + e[8] * z + e[12], py = e[1] * x + e[5] * y + e[9] * z + e[13];
      return Math.abs(px) < Math.max(depth, 0) * tall * camera.aspect + r && Math.abs(py) < Math.max(depth, 0) * tall + r && depth < 90;
    },
  };
}
