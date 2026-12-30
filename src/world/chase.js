// The camera behind the car. It should feel like nothing at all: always where you would have put it yourself.
//
// On the road it hangs over the road behind the car, not behind the car's nose. So it stays calm while the car swings left and right, and
// between houses it looks down the lane. Beside the road it follows the nose.
//
// The places stand beside the road, though, and who only looks down the road misses them. So every stretch of road has a view of its own
// (see glances.js), composed like a film still: the car in the right third, the place left of it, the horizon in the upper third. The
// camera goes there as far as driving allows: a little at speed, more when the car is slow or drives itself. It comes back behind the car
// when the visitor steers hard or leaves the road. And while the car stands on a ring, it leaves the car altogether for a view of the place (see scenic.js).
//
// A car in reverse gear is a car that drives forward in the other direction. So the camera swings around to its front, and everything else stays as it is.
//
// Where something is about to come between the camera and the car, it moves aside in time. If there is no free direction, it comes closer.
import { cardAt } from './glances.js';
import { makeObstacles } from './obstacles.js';
import { makeScenic } from './scenic.js';
import { makeSoft, makeTurn, through } from './soft.js';

const DEGREE = Math.PI / 180;

// Where the camera hangs, in meters.
const BOOM = 8.8, HEIGHT = 3.6;                        // behind the car, and above the road
const SHORTEST = 1;                                    // never closer than this, and that only between houses, when somebody looks around there
const CHEST = 1.25;                                    // above the road: the point of the car that must stay visible
const HEADROOM = .65;                                  // below banners over the road

// How the picture is built. Shares are counted from the middle of the picture to its edge.
const LENS = .404, WIDE = 1.78;                        // half the height of what it sees, one meter away, in a picture of 16 to 9: 44 degrees
const ASIDE = .11, ASIDE_TALL = .07, EDGE = .58;       // how far right of the middle the car stands: usually, on a phone, and at most
const HORIZON = .39, LOW = .39, HIGH = .6;             // how far above the middle the horizon lies, and how far below and above it the car may be
const OPEN = { right: .15, bottom: .25 };              // more than this is covered only when words need a large part of the picture

// How many degrees the view may turn toward a place.
const FAST = 18, SLOW = 43;                            // from about 30 km/h, and below 10
const STANDING = 60;                                   // while that is so, or the car drives itself

const ALL = { above: 0, below: 0 };                    // the window shows all of the picture
const MOVES = ['tilt', 'back', 'far', 'up', 'lens'];   // what a glance changes besides the turn
const DIRECTIONS = [0, .14, -.14, .28, -.28, .45, -.45, .68, -.68, .95, -.95];       // where to look for a free view, in radians from the best one
const SOON = [[0, .4], [.5, .35], [1, .25]];           // what hides the car now, in half a second and in a second, and how much each counts
const TRIES = 180, FEWEST = 3, MOST = 6;               // so many directions it tries per second, but at least and at most so many per picture
const PATIENCE = .5;                                   // for so many seconds a corner may be in the way while the car turns round or is off the road: the view soon swings past it
const CORNER = 2;                                      // meters: what shortens the boom by less than this is no sudden corner
const MEMORY = .6;                                     // for about so many seconds a bad direction is still avoided: a tree may stand between two of these moments
const SWINGS = 1.6;                                    // radians per second: faster than this the direction to the road behind the car only changes when it is another road

// When the car drives backward.
const ROLLS = .6, SURELY = 1.4;                        // meters: after so many the camera swings around, and for visitors who prefer less motion it is there at once after so many
const GAS = .1, FORWARD = .3, BOUNCES = .6;            // who gives so much gas wants to drive forward again, and who is this fast (m/s) for so many meters does. A car that bumps into something comes back by less
const SETS_OFF = 1.1, ARRIVES = .4, GAINS = .35;       // seconds: how lazily the swing begins, how quickly it ends, see makeSoft, and how long it takes to get from one to the other
const PASSES = 1.2, LASTS = 2;                         // seconds: as long as it swings, a corner may be in the way for a moment on the road too. After the second time the swing is over for sure
const SOONER = [.06, .1, .14, .18, .22, .26, .3, .35, .4];                             // seconds: so far it looks ahead for things in the way while it swings
const DRAWS_IN = .14, CLOSES = 20;                     // seconds until it begins to draw closer before them, and how fast it does that, in m/s
const NEAREST = 2.6, SHORTER = .7;                     // meters: closer to the car than this it does not go for a roof or a tree, and in such steps it looks for the longest boom
const BESIDE = [.25, .5, .75];                         // on these parts of the way around the car it looks for walls, to find the side that is free

const AHEAD = [0], AROUND = [0, .12, -.12, .24, -.24], NEAR = .36;                   // where it feels for walls: usually, and while somebody turns the view

const SOON_BY = 5;                                     // meters that the car goes on while the camera leaves it for the view of a place, or comes back
const CHECKS = 60;                                     // so many points of a flight it checks for things in the way
const FINDS = .45;                                     // the part of a flight that it takes to turn to where it goes
const HURRY = .6;                                      // seconds that are left of a flight when nobody wants to wait for it
const LANDS = 1;                                       // seconds before its end, from which on a film is not cut short any more. Then it hurries too
const ONLOOKER = 9, OUT_OF_SIGHT = 26;                 // seconds that the camera watches from aside at most, see watch, and meters from what it looks at to the car, from which on it follows the car again
const UNCOVERS = 1.6;                                  // seconds in which a flight takes over the parts of the picture that words have covered, and in which the ending makes room for its own

const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;

/** camera: a three.js PerspectiveCamera. calm: for visitors who prefer less motion. cards: how the view turns along the road, see glances.js. */
export function makeChase(camera, { ground, solids, overhead = [], road, calm = false, cards }) {
  const { between, foreground, hill, inWall, blocked, toll } = makeObstacles({ ground, solids }), scenic = makeScenic({ toll, height: ground.height }), aside = makeAside({ height: ground.height });

  // Everything that moves softly.
  const right = makeSoft(), bottom = makeSoft();       // the covered parts of the picture
  const trail = makeSoft(), height = makeSoft();       // the direction behind the car, and its height
  const overlook = makeSoft();                        // rise enough to see the first turn of the line over the car
  const onRoad = makeSoft(), lead = makeSoft();        // how much the camera follows the road, and how far it looks into the curve
  const late = makeSoft(), sense = makeSoft(1);        // how far it still has to swing over, and which way along the road the car faces: 1 to the end, -1 to the start
  const share = makeSoft(), gaze = makeSoft(), compose = makeSoft(); // how much the glance counts, and how far the view turns toward the place
  const moves = Object.fromEntries(MOVES.map(key => [key, makeSoft()]));
  const lens = makeSoft(LENS), dodge = makeSoft(), boom = makeSoft(BOOM), lift = makeSoft(), bank = makeSoft();

  const card = { turn: 0, tilt: 0, back: 0, up: 0, lens: 0, tall: 0, far: 0 }, view = { at: [0, 0, 0], look: [0, 0, 1], lens: 44, roll: 0 };
  const orbit = { yaw: makeSoft(), up: makeSoft(), rest: 9 };                                             // how far somebody has turned the view
  const costs = new Float32Array(DIRECTIONS.length), triedAt = new Float32Array(DIRECTIONS.length);
  const gates = solids.all.filter(({ m }) => m === 'board').concat(overhead)
    .map(({ x, z, bottom }) => ({ ...road?.nearest(x, z), bottom })).filter(({ distance }) => distance < 2);
  let dt = 0, time = 0, cuts = -1, jump = true;        // jump: be there at once in this frame, instead of moving there
  let fits = false;                                    // the window has another shape. What depends on that is there at once
  let leaps = false, jumped = false;                   // the next picture, and this one, comes from quite another place than the one before
  let next = 0, wanted = 0, stands = 0, hidden = 0, tremble = 0, backBefore = 0, flight = null;            // flight: see fly
  let shape = 1;                                       // width by height of the part of the picture that nothing covers
  let backs = false, rolled = 0, went = 0, swung = 9;  // the car drives backward, for how many meters it has rolled back, or forward, and how many seconds ago the camera has set off to its other end
  let faces = false;                                   // the camera is in front of the car

  /** Moves a soft value on and returns it. */
  const glide = (soft, target, seconds, atOnce = jump) => { if (atOnce) soft.set(target); return soft.follow(target, seconds, dt); };

  /** Where the car goes: in reverse gear not where its nose points. */
  const headingOf = car => car.yaw + (backs ? Math.PI : 0);

  // ---------- where the road goes ----------
  /** Where the camera would hang behind a car at s. way: 1 if it drives toward the end of the line, -1 if back to the start. */
  const behind = (line, s, side, way) => line.at(s - way * BOOM, side * .5);

  /**
   * The road around the car. back: the direction from the car to the road behind it. front: from the road ahead to the car.
   * rise: how steep it is. askew: how far the car is off its direction. trust: how much the car follows this road, 0 to 1.
   */
  function lane(car) {
    const line = car.line ?? road;
    if (!line) return null;
    const off = wrap(headingOf(car) - line.at(car.s).yaw), way = Math.abs(off) > Math.PI / 2 ? -1 : 1;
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
    for (const { s, bottom, reach = 0 } of gates) {
      const ahead = (s - car.s) * here.way + length;   // so far the camera has to go until it is there
      most = Math.max(most, (height + HEADROOM - bottom) * smooth(7 + 2 * reach, 1.5 + reach, ahead) * smooth(-4.5 - 2 * reach, -.5 - reach, ahead));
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
        const s = car.s + here.way * (backs ? -far : far), from = behind(here.line, s, car.side, here.way);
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

  /** How high the camera hangs above the ground of the car at this share of its full length. Closer means higher, to look down on the car. */
  const raised = (above, share) => above * mix(1, share, .35) + (1 - share) ** 2 * 3;

  /** How long the boom may be where the camera only passes: up to the next wall, and not into a roof or a tree. */
  function passing(x, y, z, yaw, length, above) {
    const ux = Math.sin(yaw), uz = Math.cos(yaw);
    let far = length * between(x, y, z, ux * length, above, uz * length).free;
    while (far > NEAREST && blocked(x + ux * far, y + raised(above, far / length), z + uz * far)) far -= SHORTER;
    return far;
  }

  /**
   * How far the camera can go in this direction. free: without coming close to a wall, clear: without a wall in between. While somebody turns the view, walls to
   * the left and right count a little already, and while it swings to the other end of the car, those that it is about to pass. So it draws closer before a corner, not after.
   */
  function room(x, y, z, yaw, length, above) {
    let free = length, clear = length;
    for (const beside of Math.abs(orbit.yaw.value) > .01 ? AROUND : AHEAD) {
      const way = between(x, y, z, Math.sin(yaw + beside) * length, above, Math.cos(yaw + beside) * length);
      free = Math.min(free, length * mix(way.free, 1, Math.abs(beside) / NEAR));
      if (!beside) clear = length * way.clear;
    }
    if (swung < PASSES) for (const seconds of SOONER) free = Math.min(free, passing(x, y, z, yaw + late.soon(0, ARRIVES, seconds) - late.value, length, above) + Math.max(seconds - DRAWS_IN, 0) * CLOSES);
    return { free: Math.max(free, SHORTEST), clear: Math.max(clear, SHORTEST) };
  }

  // ---------- following ----------
  /** Glances at what stands beside this stretch of road, or gives it up if the visitor steers hard or leaves the road. */
  function takeGlance(car, here) {
    const willing = here?.line === road ? here.trust * (1 - smooth(.2, .5, here.askew)) : 0;
    if (willing) cardAt(car.s, cards, card);
    glide(share, willing, willing < share.value ? .9 : 2.4);
    for (const key of MOVES) glide(moves[key], card[key] * share.value, 1.6);
  }

  /**
   * How far the view turns toward the place, in radians. Who steers must see where the road goes.
   * ahead: the direction of the road in the picture. half: the angle from the middle of the picture to its side. tall: 1 if it stands upright.
   */
  function turnToPlace(car, way, wish, ahead, half, tall) {
    const speed = Math.abs(car.speed), auto = wish?.auto, open = wish?.right > OPEN.right || wish?.bottom > OPEN.bottom;
    const calmly = stands > .7 ? STANDING : SLOW, most = way < 0 || scenic.on ? FAST : auto || open ? calmly : mix(SLOW, FAST, smooth(3, 8, speed));
    const turn = clamp(card.turn + card.tall * tall, -most, most) * DEGREE * way, inSight = clamp(turn, ahead - half * .8, ahead + half * .8);
    return glide(gaze, mix(turn, inSight, auto ? 0 : smooth(1.5, 5, speed)) * share.value, stands > .7 ? 3 : 1.6);
  }

  /** Finds out whether the car drives backward. Returns true when that has just changed. */
  function takeWay(car) {
    went = car.speed > FORWARD && !(car.brake > GAS) ? went + car.speed * dt : 0;
    const forward = went > BOUNCES || car.throttle > GAS;
    rolled = car.speed < 0 && !forward ? rolled - car.speed * dt : 0;
    const now = car.carried ? backs : !jump && (backs ? !forward : rolled > (calm ? SURELY : ROLLS)), turns = now !== backs;           // the hand that brings it back to the road changes nothing
    backs = now;
    if (turns && calm) jump = leaps = true;
    return turns;
  }

  /** The camera sets off to the other end of the car. left: how far it has to swing. Returns the same, or the other way around the car if there is more room. */
  function chooseSide({ x, y, z, turn }, back, left) {
    const other = left - Math.sign(left) * 2 * Math.PI, above = HEIGHT - CHEST;
    if (Math.abs(other) > 1.35 * Math.PI) return left;  // it was on its way to the other side already
    const cost = way => {
      let sum = way * turn > 0 ? 0 : .3;               // the car turns too. So it is shorter against that
      for (const part of BESIDE) { const yaw = back + way * part, { free, hidden } = between(x, y + CHEST, z, Math.sin(yaw) * BOOM, above, Math.cos(yaw) * BOOM); sum += 1 - free + hidden * .4; }
      return sum;
    };
    return cost(left) > cost(other) ? other : left;
  }

  /** The view for driving. Fills `view`. */
  function follow(car, wish) {
    const turns = takeWay(car), speed = Math.abs(car.speed), here = lane(car), way = here?.way ?? 1;
    stands = speed < .4 ? stands + dt : 0;
    takeGlance(car, here);

    // The view is composed for the part of the picture that nothing covers. Narrow pictures see more, and so do fast drivers.
    // That it is suddenly behind another place of the road is no reason to move the picture at once too: a flight still shows what was there before.
    const uncovers = calm ? .05 : flight || wish?.air ? UNCOVERS : .6, atOnce = leaps || fits || calm && jump;
    glide(right, wish?.right ?? 0, uncovers, atOnce);
    glide(bottom, wish?.bottom ?? 0, uncovers, atOnce);
    shape = camera.aspect * (1 - right.value) / (1 - bottom.value);
    const tall = smooth(1, .55, shape);
    const opening = Math.atan(LENS * (WIDE / shape) ** .3) + (3 * smooth(4, 13, speed) + moves.lens.value / 2) * DEGREE;
    const up = glide(lens, Math.tan(opening), .8, jump || fits), wide = up * shape, edge = Math.atan(wide * EDGE);

    // The direction from the car to the camera, before anything turns it. As long as nobody knows whether the car only rolls back a little, it stays where it is.
    if (turns) trail.shift(Math.PI);
    if (jump || backs || car.speed > -.3 || car.carried) glide(trail, trail.value + wrap(headingOf(car) - trail.value), car.held ? 1.4 : mix(.9, .42, smooth(.5, 5, speed)));
    const trust = glide(onRoad, here?.trust ?? 0, .7), back = trail.value + (here ? wrap(here.back - trail.value) * trust : 0);

    // Where the car turns round or takes a side lane, the road behind it is another one all at once. Then the view swings over calmly. When the car drives
    // backward it swings over quickly, because somebody wants to see where that leads.
    const leap = wrap(back - backBefore), tooFar = leap - clamp(leap, -SWINGS * dt, SWINGS * dt);
    if (turns && !jump) {
      const left = wrap(late.value - leap), halfway = swung < PASSES;                                    // whoever changes their mind sees it come back the way that it went
      late.shift((halfway ? left : chooseSide(car, back, left)) - late.value);
      swung = halfway ? GAINS : 0;
    } else if (tooFar && swung < LASTS) late.shift(-tooFar); else if (tooFar) late.set(wrap(late.value - tooFar));
    backBefore = back;
    swung += dt;
    const base = back + glide(late, 0, swung < LASTS ? mix(SETS_OFF, ARRIVES, smooth(0, GAINS, swung)) : .8), ends = swung < LASTS ? back : base;

    // The view turns a little into the curve, and toward the place. The car stands aside for it, and the camera swings around the car
    // as far as that is not enough.
    const front = mix(car.turn * .35, here ? wrap(here.front - base) : 0, trust), into = glide(lead, clamp(front * .25, -.2, .2), .5);
    const turn = into + turnToPlace(car, way, wish, front - into, Math.atan(wide), tall);
    // Stay near the centre of the lane while passing close to shops and
    // trees. Only make room on the left or right as a subject comes in.
    const framing = mix(ASIDE, ASIDE_TALL, tall) + .26 * smooth(2, 22, gaze.value * way / DEGREE) - .42 * smooth(-2, -22, gaze.value * way / DEGREE);
    const aside = clamp(into + Math.atan(wide * framing) * share.value * glide(sense, way, .5), -edge, edge), swing = turn - aside;

    // How far away it hangs, and whether another direction is better.
    const { x, z } = car, y = glide(height, car.y - car.lifted, .32) + CHEST, slope = here ? here.rise * trust : 0;
    const near = car.size === 1 ? 1 : mix(.45, 1, car.size);                                             // a small car is seen from nearer by, but it still looks small
    const length = (BOOM + .07 * speed + moves.back.value + moves.far.value * smooth(1, .8, camera.aspect)) * mix(1, 1.12, tall) * near;
    const guide = calm ? 0 : glide(overlook, wish?.guide ?? 0, .85);
    const high = (HEIGHT * mix(1, 1.2, tall) + guide * 2.25) * near - CHEST + moves.up.value - slope * BOOM * .5 + orbit.up.value * 5;
    const above = high - duck(car, here, length, y + high) * trust;
    wanted = choose(car, here, { base: ends, yaw: ends + swing, to: ends + turn, length, above, sees: wide });           // while it swings around the car, the view at the end of that counts
    const yaw = base + swing + glide(dodge, wanted, hidden ? .3 : mix(.55, .8, smooth(2, 8, speed))) + orbit.yaw.value;

    // Walls shorten the boom, quickly, and at once if they really are in the way. It grows back slowly. Only a corner that comes in between while
    // the car turns round, or beside the road, is given a moment. Closer means higher, to look down on the car. Hills and low walls only lift the camera.
    const dx = Math.sin(yaw) * length, dz = Math.cos(yaw) * length, { free: reach, clear } = room(x, y, z, yaw, length, above);
    const over = Math.max(hill(x, y, z, dx, above, dz), between(x, y, z, dx, above, dz).over);
    if (reach > boom.value && boom.speed < 0) boom.set(boom.value);          // it is close enough now, whatever its momentum says
    const before = boom.value, most = clear + .25, tooLong = glide(boom, reach, reach < before ? .16 : 1.4) > most;
    const waits = tooLong && !jump && trust < .9 && swung > PASSES && before - most > CORNER && hidden < PATIENCE && Math.abs(orbit.yaw.value) < .01
      && !inWall(x + Math.sin(yaw) * before, y + above + lift.value, z + Math.cos(yaw) * before);
    if (tooLong) boom.set(waits ? before : most);
    hidden = waits ? hidden + dt : 0;
    const free = boom.value / length, higher = glide(lift, over, over > lift.value ? .22 : .9);
    const px = x + dx * free, pz = z + dz * free;
    const py = Math.max(y + raised(above, free) + higher, ground.height(px, pz) + .9);

    // It looks down so far that the horizon lies in the upper third, but never so little that the car leaves the picture below, or so much
    // that it leaves it above. When the car is lifted or falls, what counts is where it really is.
    const drop = y - CHEST - car.y, seen = y - Math.sign(drop) * Math.max(Math.abs(drop) - .6, 0), under = Math.atan2(py - seen, length * free);
    const toHorizon = Math.atan(up * HORIZON) - Math.atan(slope) * .5 - moves.tilt.value * DEGREE;
    // A glance based on the tangent alone can miss a building on the
    // outside of a bend. Frame it from the actual eye, after the arm has
    // cleared the nearest wall. Release that correction as soon as the
    // driver turns the camera or leaves the road.
    const bearing = clamp(aside - dodge.value, -edge, edge);
    let correction = 0;
    if (card.subject && way > 0 && !backs) {
      const [tx, , tz] = card.subject;
      const angle = wrap(Math.atan2(px - tx, pz - tz) - yaw);
      const target = clamp(angle * .70, -edge, edge);
      correction = (target - bearing) * card.attention * share.value * smooth(.38, 0, Math.abs(orbit.yaw.value));
    }
    const to = yaw + clamp(bearing + glide(compose, correction, .58), -edge, edge), far = 13;
    const down = clamp(toHorizon, under - Math.atan(up * LOW), under + Math.atan(up * HIGH));
    faces = (px - x) * Math.sin(car.yaw) + (pz - z) * Math.cos(car.yaw) < 0;
    view.at = [px, py, pz];
    view.look = [px - Math.sin(to) * Math.cos(down) * far, py - Math.sin(down) * far, pz - Math.cos(to) * Math.cos(down) * far];
    view.lens = Math.atan(up / (1 - bottom.value)) * 2 / DEGREE;
    view.roll = calm ? 0 : glide(bank, clamp(car.turn * speed * -.0022, -.02, .02), .5);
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
    // The middle of the view goes to the middle of the part that nothing covers. The picture moves, not the camera, so nothing looks tilted. Above and below the window there may be more of it.
    const width = camera.aspect * 1000, { above, below } = camera.userData.beyond ?? ALL;
    if (right.value + bottom.value + above + below > .001) camera.setViewOffset(width, 1000, right.value * width / 2, bottom.value * 500 - above * 1000, width, 1000 * (above + 1 + below));
    else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  // ---------- flying ----------
  /** Along a few shots and into what the camera would see without the flight, all in one soft move. It turns to where it goes at the beginning. t: from 0 to 1. */
  function sweep(shots, t, home) {
    const soft = t * t * (3 - 2 * t), all = [...shots, home], [first, ...others] = all, along = points => through(points, soft);
    const at = along(all.map(shot => shot.at)), goal = along([others[0], ...others].map(({ look }) => look)), lens = along(all.map(({ lens }) => [lens ?? home.lens]))[0];
    at[1] = Math.max(at[1], ground.height(at[0], at[2]) + mix(2.5, .9, soft));
    return { at, look: flight.turn.look(first, at, goal, smooth(0, FINDS, t)), lens, roll: home.roll * soft };
  }

  /**
   * Of all the ways that a flight could take, the first with nothing in it, or else the one that costs least. It ends in what the camera would see without it.
   * What is in one way is probably in the next one too, so there it looks first.
   */
  function clearest(ways, home) {
    const parts = Array.from({ length: CHECKS - 1 }, (_, k) => (k + 1) / CHECKS);
    let best = ways[0], least = Infinity;
    for (const shots of ways) {
      const points = [...shots.map(({ at }) => at), home.at];
      let cost = 0;
      for (let k = 0; k < parts.length && cost < least; k++) {
        const t = parts[k], price = toll(...through(points, t), t);
        if (price) { cost += price; parts.unshift(...parts.splice(k, 1)); }
      }
      if (cost < least) { least = cost; best = shots; }
      if (!least) break;
    }
    return best;
  }

  /** What the camera sees during a flight. The driving view, or the view of a place, goes on living underneath: home. */
  function flying(home) {
    const { now, film } = flight, shots = flight.shots ??= flight.ways && clearest(flight.ways, home), { seconds = 5 } = film;
    flight.speed = mix(flight.haste, flight.speed, Math.exp(-9 * dt));
    now.t = Math.min(now.t + dt * flight.speed, seconds);
    now.seconds = seconds;
    flight.part = now.t / seconds;
    const pose = flight.pose?.(now.t, home) ?? sweep(shots, flight.part, home), scene = pose.scene ?? 0;
    now.key = pose.key;
    if (scene !== flight.scene) leaps = true;
    flight.scene = scene;
    if (flight.part === 1) land();
    return pose;
  }

  /** The flight is over, and what was underneath goes on from here. */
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
    /** Clearance for a projecting sign or row of lights. Reach is half its length along the road. */
    overhead(s, bottom, reach = 0) { gates.push({ s, bottom, reach }); },
    /** The best view behind the car right now, for others who want to plan a flight to it: { at, look, lens }. */
    view,
    /**
     * Call it once per frame, after the car has moved.
     * wish.right, wish.bottom: how much of the picture something else covers there, 0 to 1. wish.auto: true while the car drives itself. wish.air: true while the picture
     * is taken from the air, see overview.js. What covers it counts there too.
     */
    update(seconds, car, wish) {
      dt = seconds;
      time += dt;
      if (car.cuts !== cuts) { cuts = car.cuts; jump = true; }
      follow(car, wish);
      restOrbit(car);
      const heading = headingOf(car), home = scenic.update(dt, view, [-Math.sin(heading) * SOON_BY, -Math.cos(heading) * SOON_BY], { shape, bottom: bottom.value, still: calm, landing: flight?.part ?? 1, fits });
      if (flight || scenic.on || jump && aside.on) aside.end(!!flight || jump);
      aim(wish.shot ?? (flight ? flying(home) : aside.update(dt, home, car, shape, bottom.value)));
      camera.userData.mirrors = scenic.mirrors;        // see reflections in stage.js
      jumped = leaps || !!wish.cut;
      jump = leaps = fits = false;
    },
    /** The window has just got another shape, for example because somebody has turned the phone. Next time, be at once where that needs it. */
    fit() { fits = true; },
    /** Next time, be behind the car at once instead of moving there. A flight that is still on its way ends too, and so does the view of a place. */
    cut() {
      flight?.done(false);
      flight = null;
      scenic.show(null, true);
      aside.end(true);
      jump = true;
    },
    /**
     * For a moment the camera leaves its place behind the car and watches something from aside, for toys. Afterwards it comes back softly.
     *   at, look      where it stands and what it looks at: [x, y, z], or functions that return that, for what moves
     *   lens          degrees that the free part of the picture shows, also on a phone that is held upright
     *   comes, goes   seconds until it is there, and until it is back
     *   dips          how much closer to the car it passes on its way there, as a part of the distance, if something stands in the way
     *   seconds       how long it stays at most
     * Returns a function that ends it, or null if nothing comes of it: in a flight, at the view of a place, and for visitors who prefer less motion.
     */
    watch(shot) { return calm || flight || scenic.on || scenic.share > .02 ? null : aside.begin(shot); },
    /** The camera watches something from aside, or is on its way there or back. */
    get watches() { return aside.on; },
    /** How much of the picture something else covers right now, on the right and below: 0 to 1. */
    get covered() { return { right: right.value, below: bottom.value }; },
    /** Goes to the view of a place, see views.js, and stays there, or comes back behind the car: null. atOnce: without a move, for a flight that ends there. */
    show(vista, atOnce = false) {
      if (calm && !atOnce && scenic.on !== !!vista) leaps = true;
      scenic.show(vista, atOnce);
    },
    /** For how many seconds the camera has been at the view of a place. 0 if it is not there. */
    get there() { return scenic.there; },
    /** How far it has left the car for that: 0 behind the car, 1 there. */
    get share() { return scenic.share; },
    /** The camera is on its way to the view of a place or back. */
    get swings() { return scenic.swings; },
    /** The car drives backward. It still does when it bumps into something and bounces off. */
    get backs() { return backs; },
    /** The camera behind the car is in front of it, because it drives backward or because somebody has turned the view: it looks at the car's face. */
    get faces() { return faces; },
    /** Looks around: turns the camera around the car, or around the place that it shows, in radians. It returns by itself after a while. */
    look(yaw, up = 0) {
      aside.end();
      if (scenic.on) { scenic.turn(yaw, up); return; }
      orbit.yaw.set(clamp(orbit.yaw.value + yaw, -Math.PI, Math.PI));
      orbit.up.set(clamp(orbit.up.value + up, -.35, .9));
      orbit.rest = 0;
    },
    /** A knock. k from 0 to 1. */
    shake(k) { if (!calm) tremble = Math.max(tremble, clamp(k) * (1 - scenic.share)); },
    /**
     * Flies into the driving view in so many seconds. Resolves to false if it was cut short by the next flight. There are two kinds, see flights.js and film.js:
     *   { ways, seconds }           along a few shots, [{ at: [x, y, z], look: [x, y, z], lens }], in one soft move. Several ways to do that, the best one first
     *   { pose, seconds, darken }   a film. pose(t, view): what the camera sees after t seconds, see film.js. darken(): makes the picture dark for a moment, and
     *                               resolves as soon as it is. For those who have seen enough of the film
     */
    fly(film) {
      const { ways, darken } = film, pose = film.pose && ((t, view) => film.pose(t, view));
      flight?.done(false);
      flight = null;
      if (calm || !ways?.length && !pose) { jump = leaps = true; return Promise.resolve(true); }
      return new Promise(done => { flight = { film, ways, pose, darken, done, part: 0, speed: 1, haste: 1, scene: 0, turn: makeTurn(), now: { t: 0, key: null, seconds: film.seconds ?? 5 } }; });
    },
    /** The visitor does not want to wait. A short flight hurries. A film is cut short, because it would race through the houses. */
    skip() {
      if (!flight) return;
      const left = flight.now.seconds - flight.now.t;
      if (flight.pose && left > LANDS) cutShort(flight); else flight.haste = Math.max(flight.haste, left / HURRY);
    },
    /** Null behind the car. During a flight { t, key, seconds }: for how many seconds already, the last key that a film has passed, and how long it is. */
    get flying() { return flight && flight.now; },
    /** In this picture the camera is suddenly somewhere else, because a film has a hidden cut there or was cut short. */
    get jumped() { return jumped; },
    /** Is a ball of radius r at this point in the picture, and not further away than so many meters? Loose things ask before they go home. */
    sees(x, y, z, r = 1, far = 90) {
      const e = camera.matrixWorldInverse.elements, depth = -(e[2] * x + e[6] * y + e[10] * z + e[14]);
      if (depth < -r) return false;
      const tall = Math.tan(camera.fov * Math.PI / 360) * 1.6, px = e[0] * x + e[4] * y + e[8] * z + e[12], py = e[1] * x + e[5] * y + e[9] * z + e[13];
      return Math.abs(px) < Math.max(depth, 0) * tall * camera.aspect + r && Math.abs(py) < Math.max(depth, 0) * tall + r && depth < far;
    },
  };
}

/** The camera that watches something from aside for a moment, see watch. It gets there on a bow around the car, and never through it. height(x, z): of the ground. */
function makeAside({ height }) {
  const goal = makeSoft(), share = makeSoft();         // two of them one after the other begin as softly as they end
  let shot = null, wanted = false, age = 0, around = null;
  const point = (p, t) => (typeof p === 'function' ? p(t) : p);
  const seenFrom = ([x, y, z], [a, b, c]) => ({ yaw: Math.atan2(x - a, z - c), up: Math.atan2(y - b, Math.hypot(x - a, z - c)), far: Math.hypot(x - a, y - b, z - c) });
  /** The same angle as before, but counted so that it is next to the other one. */
  const next = (angle, to) => to + wrap(angle - to);

  function end(atOnce = false) {
    wanted = false;
    if (atOnce) { shot = null; goal.set(0); share.set(0); }
  }

  return {
    get on() { return !!shot; },
    begin(next) {
      const mine = shot = { lens: 40, comes: 1.1, goes: .9, seconds: ONLOOKER, dips: 0, ...next };
      wanted = true;
      age = 0;
      if (share.value < .01) around = null;
      return () => { if (shot === mine) end(); };
    },
    end,
    /** home: what the camera would see behind the car. Returns what it sees. shape: width by height of the free part of the picture, bottom: how much of the picture is covered below. */
    update(dt, home, car, shape, bottom) {
      if (!shot) return home;
      age += dt;
      const look = point(shot.look, age), at = point(shot.at, age);
      if (age > shot.seconds || Math.hypot(car.x - look[0], car.z - look[2]) > OUT_OF_SIGHT) wanted = false;
      const time = wanted ? shot.comes / 4 : shot.goes / 4;
      goal.follow(wanted ? 1 : 0, time, dt);
      const part = clamp(share.follow(goal.value, time, dt));
      if (!wanted && part < .002) { shot = null; goal.set(0); share.set(0); return home; }
      const chest = [car.x, car.y + CHEST, car.z], a = seenFrom(home.at, chest), b = seenFrom(at, look);
      // Keep the turn continuous during each blend. Once the shot fills
      // the frame, a car turning underneath it can come home the short way.
      around = next(b.yaw - a.yaw, part > .99999 ? 0 : (around ?? 0));
      const turned = (from, to, middle) => { const eye = seenFrom(from, to); return { yaw: wrap(eye.yaw - middle.yaw), up: eye.up - middle.up }; };                       // how far it looks past its middle
      const offA = turned(home.at, home.look, a), offB = turned(at, look, b);
      const yaw = a.yaw + around * part, up = mix(a.up, b.up, part), far = mix(a.far, b.far, part) * (1 - shot.dips * Math.sin(Math.PI * part)), pivot = chest.map((v, k) => mix(v, look[k], part));
      const eye = [pivot[0] + Math.sin(yaw) * Math.cos(up) * far, pivot[1] + Math.sin(up) * far, pivot[2] + Math.cos(yaw) * Math.cos(up) * far];
      eye[1] = Math.max(eye[1], height(eye[0], eye[2]) + .7);
      const toYaw = yaw + mix(offA.yaw, offB.yaw, part), toUp = up + mix(offA.up, offB.up, part), long = 13;
      const lens = Math.atan(Math.tan(shot.lens * DEGREE / 2) / Math.min(shape, 1) / (1 - bottom)) * 2 / DEGREE;
      return {
        at: eye, look: [eye[0] - Math.sin(toYaw) * Math.cos(toUp) * long, eye[1] - Math.sin(toUp) * long, eye[2] - Math.cos(toYaw) * Math.cos(toUp) * long],
        lens: mix(home.lens, Math.min(lens, 100), part), roll: home.roll * (1 - part),
      };
    },
  };
}
