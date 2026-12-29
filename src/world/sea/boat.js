// Whoever drives into the sea is carried. A sheet of graph paper comes up below the car and folds itself into a boat around it, and they sail on, for as long as they like. On a beach the
// bow falls open and the car drives ashore. Whoever lets go is taken by the wind: to the beach with the fire, if that is not too far, or else the boat folds itself into a plane and flies
// them back to the road. So nobody is ever stuck out there. The boat stays on its beach. When the car comes back to it, it unfolds, and whoever drives onto the sheet is flown home to the
// place where they left the road: that makes the way to the fire a round trip.
import * as T from 'three';
import { makeSpring, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { boatOf, BOW, clamp, DEGREE, drawing, LONG, makeFolds, mix, PAPER, planeOf, posed, SIDES } from './paper.js';
import { bows, gently, harborPoint, isBeach, smooth } from './shore.js';

const FOAM = ['#e6f2fa', '#bcd8ec', '#ffffff'], NOBODY = { steer: 0, gas: 0, brake: 0 };
const LIES = .3, SWIMS = -.2;                          // above the water: the sheet when it lies on it, and the floor of the boat
const FOLDS = [['left', .95], ['right', 1.18], ['stern', 1.42], ['bow', 1.66]], AFLOAT = 1.75;           // seconds after the paper has come up: the boat folds itself, and it swims
const PATIENT = 3, PLAYS = 4;                          // seconds without anybody at the wheel until the wind comes, and the same for somebody who has steered before
const LONGEST = 168;                                   // seconds: then the wind comes for everybody
const OUTSIDE = 32;                                    // meters from the shore. Further out the wind turns the boat back
const REACH = 190;                                     // meters by water to the fire: from further away the plane is the better way
const BERTH = { ...harborPoint(-124.4, -88.2), y: -.2, yaw: -2.24, pitch: 0, roll: 0 };                          // where it lies then, for those who have not seen it land
const GATE = harborPoint(-133, -82), HOME = harborPoint(-113, -82);                                          // the wind comes from the open sea here, straight to where the beach is flat enough
const STEEP = .5, OPENS = .55, OUT = .9, INLAND = 6.5; // a beach: how much it may rise in a step of .7 m. The bow falls open, the car drives, and so many meters further it is ashore
const STROLLS = 5;                                     // m/s: how the car rolls to the fire if nobody touches anything
const INVITES = 13, AWAY = 16, ABOARD = 6.2, BOARDS = 1.3;                                             // meters from the boat on the beach: closer, and it unfolds, after the car was that far away. The front wheels are at the edge of the sheet, and seconds until the car stands straight on it
const LAUNCH = .42, TURNS = [['nose', .4], ['sides', .58], ['keel', .76]];                               // seconds: the boat has unfolded and rises, and it folds itself into a plane
const BEND = 9, CLIMBS = .62, SETTLES = .5, ROLLS = 9; // the plane: meters around which it turns, how steeply it rises and comes down, and meters that it rolls along the road
const WAKE = { every: 1.1, most: 13, fades: 2.6 };     // meters between two points of the wake, how many of them, and how many seconds they live
const HIGHEST = 7;                                     // meters that the camera climbs above the car at most, to look over something
/** Where the camera is: degrees to the side of the car, meters away from it and above it, how many meters in front of it it looks, and about how many seconds it takes to follow a turn. */
const SEATS = { rises: [56, 8.8, 3.2, 0, 1.2], sails: [17, 11, 3.1, 2.5, .7], lands: [34, 12, 3.9, 1, 1], boards: [34, 11, 3.4, 0, 1], flies: [20, 12, 3.2, 2, .8] };
const UPRIGHT = 1.3;                                   // times as far away in the upright picture of a phone, or the boat would not fit into it

/** world: see index.js. */
export function makeBoat(world) {
  const { car, drive, road, ground, solids, look, stage, play, chase, shore, rings, calm } = world;
  const paper = makeFolds(world, { name: 'paper boat', most: 90, fragment: PAPER, uniforms: { uSheetWet: { value: 0 }, uSheetTurn: { value: 1 }, uSheetInk: { value: drawing() } } });
  const spring = (period, calms) => makeSpring({ period, calm: calm ? 1 : calms });
  const boat = { left: spring(.3, .42), right: spring(.3, .42), bow: spring(.32, .45), stern: spring(.32, .45) }, plane = { nose: spring(.26, .5), sides: spring(.26, .5), keel: spring(.3, .45), size: spring(.5, .6) }, wants = {};
  const hull = { x: 0, z: 0, yaw: 0, v: 0, sx: 0, sz: 0, time: 0 }, lift = spring(.85, .42), heel = spring(1.1, .45), dips = spring(1.2, .4), turn = makeSoft(), course = makeSoft(), unfolds = makeSoft();
  const sheet = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, size: 1 }, wake = [], closest = {}, next = {};
  const eye = [0, 0, 0], gaze = [0, 0, 0], seat = { around: makeSoft(), far: makeSoft(), up: makeSoft(), ahead: makeSoft(), y: makeSoft() };
  let act = null, t = 0, now = 0, told = 0;            // what goes on, since when, the same for the car, which moves in smaller steps, and how much of it has happened
  let level = 0, sent = false;                         // how high this water is, and whether they jumped: then the wind always goes to the fire
  let holds = false, back = null;                      // does the paper carry the car? And what gives the camera back
  let alone = 0, steered = 0, pressed = 0, touches = false, blown = false;                                // seconds without anybody at the wheel, with somebody, and with a pedal against something. Does the wind steer?
  let vain = false;                                    // the pedal that led nowhere is still held. The wind does not mind it, or whoever just keeps pressing would lie at the shore for minutes
  let berth = null;                                    // how the boat lies on the beach
  let leads = false, left = false, invites = false;    // the car rolls to the fire by itself, it has driven away from the boat on the beach, and that has unfolded for it
  let enters = false, slow = 0;                        // the wind has come to the beach, and for how many seconds it has not moved the boat any more
  let aims = 1, tries = 0;                             // from how many degrees beside the boat the camera looks at it, and seconds until it thinks about that again
  let foam = 0, lap = 0, side = 1, folded = 'boat', yaw = 0;    // seconds until the next splash, and until the next wave is heard under the paper, on which side the camera stands, what the paper is, and where the boat lands
  let way = null, clear = null, far = 0, piece = 0, speed = 0;                                             // the way of the plane, how high the camera has to be there, and how far it is

  /** The next act. */
  const go = next => { act = next; t = now = told = 0; };
  /** The usual camera again. */
  function free() { back?.(); back = null; }
  /** Everything is over at once. */
  function end() { free(); act = null; holds = false; wake.length = 0; paper.mesh.visible = false; }
  /** So many meters to the right of the middle of the boat, and behind it. */
  const at = (right, behind, yaw = hull.yaw) => [hull.x + Math.cos(yaw) * right + Math.sin(yaw) * behind, hull.z - Math.sin(yaw) * right + Math.cos(yaw) * behind];

  // ---------------------------------------------------------------- the camera

  /** What the camera moves with. When the car drives ashore, it stays with the boat. */
  const base = () => (act === 'lands' ? sheet : car);

  /** How high the camera has to be to see the car from so many degrees to its side. When it drives ashore, the beach has to be seen as well. */
  function hidden(aside) {
    const [, away] = SEATS[act], angle = hull.yaw + aside * DEGREE, { x, z } = base(), [seenX, seenZ] = act === 'lands' ? at(0, -BOW - 4) : [car.x, car.z];
    return shore.lookout([seenX, Math.max(car.y, level) + 1, seenZ], [x + Math.sin(angle) * away, z + Math.cos(angle) * away]);
  }

  /** The same for every point on the way of the plane, so that the camera climbs before a tree or a wall comes, not behind it. It follows a turn a moment later than the plane. */
  function views(side) {
    const [aside, away] = SEATS.flies;
    return gently(way, way.map(({ x, y, z }, i) => {
      const angle = way[Math.max(i - 5, 0)].yaw + side * aside * DEGREE;
      return shore.lookout([x, y + 1, z], [x + Math.sin(angle) * away, z + Math.cos(angle) * away]);
    }), 1, .8);
  }

  /** From where the camera sees the car best: over the water, and not over the edge of a cliff. It only changes its mind for something much better. */
  function choose(sure = false) {
    const [aside, , up] = SEATS[act], y = Math.max(car.y, level) + up;
    let least = Infinity, best = aims;
    for (const side of SIDES) for (const more of [0, 40, 85]) {
      const angle = side * (aside + more), costs = Math.max(hidden(angle) - y, 0) + more * .02 + (sure || angle === aims ? 0 : 1.5);
      if (costs < least) { least = costs; best = angle; }
    }
    aims = best;
    side = Math.sign(best);
  }

  /** The camera leaves its place behind the car and comes along, on the side from which one sees more. */
  function watches() {
    const [, away, up] = SEATS[act];
    choose(true);
    seat.around.set(car.yaw + aims * DEGREE); seat.far.set(away * (stage.camera.aspect < 1 ? UPRIGHT : 1)); seat.up.set(up); seat.ahead.set(0); seat.y.set(Math.max(car.y, level));
    film(0);
    back = chase.watch({ at: () => eye, look: () => gaze, lens: 42, comes: .8, goes: 1.2, seconds: Infinity });
  }

  /** The camera sails and flies along. */
  function film(dt) {
    const upright = stage.camera.aspect < 1, [aside, away, up, ahead, soft] = SEATS[act], { around } = seat, flies = act === 'flies', { x, z } = base();
    if (!flies && (tries -= dt) < 0) { tries = .3; choose(); }
    const angle = flies ? side * aside : aims, least = flies ? clear[piece] : hidden(angle);
    around.follow(around.value + wrap(hull.yaw + angle * DEGREE - around.value), act === 'sails' ? mix(1.6, soft, smooth(0, 2, t)) : soft, dt);
    seat.far.follow(away * (upright ? UPRIGHT : 1), 1.2, dt); seat.ahead.follow(ahead * (upright ? .3 : 1), 1.2, dt); seat.y.follow(Math.max(car.y, level), .22, dt);
    seat.up.follow(Math.max(up, Math.min(least - seat.y.value, HIGHEST)), act === 'flies' ? .4 : 1, dt);
    eye[0] = x + Math.sin(around.value) * seat.far.value; eye[1] = seat.y.value + seat.up.value; eye[2] = z + Math.cos(around.value) * seat.far.value;
    gaze[0] = mix(x, car.x, .4) - Math.sin(hull.yaw) * seat.ahead.value; gaze[1] = seat.y.value + .9; gaze[2] = mix(z, car.z, .4) - Math.cos(hull.yaw) * seat.ahead.value;
  }

  // ---------------------------------------------------------------- it swims

  const holding = (how = {}) => drive.hold((_, dt) => { now += dt; return moves[act]?.(dt) ?? null; }, { loose: .15, keeps: Infinity, ends: why => { holds = false; if (why === 'dropped') lets(); else if (act !== 'rests') end(); }, ...how });

  /** The paper comes up below the car. jumped: they came over the cliff, on purpose. */
  function begins(jumped = false) {
    if (act) end();
    if (!holding()) return false;
    holds = true;
    level = car.wet + car.y; sent = jumped;
    if (Math.abs(level) < .5) level = 0;               // the sea, and not a lake
    go('rises');
    Object.assign(hull, { x: car.x, z: car.z, yaw: car.yaw, sx: car.vx * .6, sz: car.vz * .6, v: 1.4, time: 0 });
    lift.set(car.y - level); heel.set(car.roll); dips.set(car.pitch); turn.set(0);
    for (const one in boat) { wants[one] = +calm; boat[one].set(+calm); }
    if (calm) told = FOLDS.length;
    folded = 'boat'; sheet.size = 1; alone = steered = pressed = slow = 0; blown = enters = vain = false;
    paper.uniforms.uSheetSea.value = level;
    play('bubble', { at: car });
    play('cloth', { at: car, pitch: .7 });
    watches();
    return true;
  }

  /** How many meters too high the ground is here for the boat. */
  const shallow = (x, z) => ground.height(x, z) - level + .5;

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
      for (const solid of solids.near(x, z)) if (!solid.off && solid.top > level - .2 && solid.bottom < level + 1.5 && world.outline(solid, x, z, closest).gap < .4) push(closest.nx, closest.nz, .4 - closest.gap, behind);
    }
    return touched;
  }

  function sail(dt, { steer, gas, brake }) {
    const land = level ? null : shore.land(hull.x, hull.z, OUTSIDE + 8), outside = land ? smooth(OUTSIDE - 5, OUTSIDE + 3, land.far) * !blown : 0, keeps = 1 - Math.exp(-2.4 * dt), wind = outside * 4 * dt;
    turn.follow(-steer * 1.15 * smooth(-1.2, 2.5, Math.abs(hull.v)) * (hull.v < -.3 ? -1 : 1), .55, dt);
    hull.time += dt;
    hull.v += ((gas - brake * .7) * 4.2 + .5 - hull.v * .65) * dt;
    hull.yaw += (turn.value + (outside && 1.5 * outside * clamp(wrap(Math.atan2(-land.x, -land.z) - hull.yaw), -1, 1))) * dt;
    hull.sx = mix(hull.sx, -Math.sin(hull.yaw) * hull.v, keeps); hull.sz = mix(hull.sz, -Math.cos(hull.yaw) * hull.v, keeps);
    if (outside) { hull.sx += land.x * wind; hull.sz += land.z * wind; }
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
    return { x: hull.x, y: level + lift.value + waves * .06 * Math.sin(time * 1.5), z: hull.z, yaw: hull.yaw, pitch: dips.value, roll: heel.value, rolls: hands.gas * 6 };
  }

  /** The wind has the wheel. It knows the way around every rock. */
  function wind() {
    enters = Math.hypot(hull.x - GATE.x, hull.z - GATE.z) < (enters ? 30 : 7);
    const { x, z } = enters ? HOME : shore.wind(hull.x, hull.z, GATE, next), turns = wrap(Math.atan2(hull.x - x, hull.z - z) - hull.yaw);
    return { steer: clamp(-1.5 * turns, -1, 1), gas: enters ? .75 : 1.5 - .7 * smooth(.5, 1.6, Math.abs(turns)), brake: 0 };
  }

  // ---------------------------------------------------------------- it lands

  /** Is there a beach in this direction, so flat that a car can drive ashore? */
  function opens(yaw) {
    let high = ground.height(...at(0, -BOW, yaw));
    for (let d = BOW + .7; d < BOW + INLAND; d += .7) {
      const [x, z] = at(0, -d, yaw), before = high;
      high = ground.height(x, z);
      if (Math.abs(high - before) > STEEP || shore.tallest(x, z, 1.3) > high + .3) return false;
    }
    return high > .5;
  }

  /** Which way the boat can land here, if its bow turns a little. Undefined: nowhere. */
  const landing = () => (level || hull.v < .7 || !isBeach(hull.x, hull.z) || ground.height(...at(0, -BOW)) < -.4 ? undefined : [0, .15, -.15, .3, -.3, .45, -.45].map(aside => hull.yaw + aside).find(opens));

  /** The height of the sand so many meters in front of the boat, but at least so much. */
  const sand = (d, least) => Math.max(ground.height(...at(0, -d)) + .05, least);

  /** The boat slides up the beach, its bow falls open like that of a ferry, and the car drives out over it. */
  function lands(dt) {
    hull.yaw = mix(yaw, hull.yaw, Math.exp(-6 * dt));
    const slides = clamp(hull.v * .35, .9, 2), d = slides * (1 - Math.exp(-now * hull.v / slides)), front = sand(d + 2.6, SWIMS), rear = sand(d - 2.6, SWIMS), [x, z] = at(0, -d);
    Object.assign(sheet, { x, y: lift.step(dt, (front + rear) / 2), z, yaw: hull.yaw, pitch: dips.step(dt, Math.atan2(front - rear, 5.2)), roll: heel.step(dt, 0) });
    if (now < OUT) return { ...sheet };
    // Its wheels roll over the floor, over the bow and over the sand.
    const since = now - OUT, goes = d + 6 * (since - .45 * (1 - Math.exp(-since / .45))), on = wheel => sand(wheel, wheel < d + LONG ? sheet.y + Math.sin(sheet.pitch) * (wheel - d) : -9);
    const nose = on(goes + 1.28), tail = on(goes - 1.28), [atX, atZ] = at(0, -goes);
    far = goes - d;
    return far > INLAND ? null : { x: atX, y: (nose + tail) / 2, z: atZ, yaw: hull.yaw, pitch: Math.atan2(nose - tail, 2.56), roll: 0, rolls: 6 };
  }

  /** Nobody has touched anything since the wind came: the car rolls on along the beach, and stands where one sees the fire. Any pedal ends that. */
  function strolls() {
    const lane = road.lanes.campfire, points = [new T.Vector3(car.x, 0, car.z), new T.Vector3(car.x - Math.sin(car.yaw) * 1.6, 0, car.z - Math.cos(car.yaw) * 1.6)];
    for (let s = lane.nearest(car.x, car.z).s + 5; s < lane.length - 1; s += 4) { const { x, z } = lane.at(s); points.push(new T.Vector3(x, 0, z)); }
    { const { x, z } = lane.at(lane.length - .3); points.push(new T.Vector3(x, 0, z)); }
    const curve = new T.CatmullRomCurve3(points, false, 'centripetal'), length = curve.getLength(), p = new T.Vector3(), n = new T.Vector3();
    let gone = 0, fast = STROLLS, turned = car.yaw;
    leads = true;
    drive.hold((_, dt) => {
      const left = length - gone;
      if (left < .05) return null;
      fast = Math.min(fast + 2 * dt, STROLLS, Math.sqrt(2 * 1.6 * left) + .1);
      gone += fast * dt;
      curve.getPointAt(Math.min(gone / length, 1), p); curve.getTangentAt(Math.min(gone / length, 1), n);
      const wanted = Math.atan2(-n.x, -n.z);
      turned += wrap(wanted - turned) * (1 - Math.exp(-7 * dt));
      const high = d => ground.height(p.x - Math.sin(turned) * d, p.z - Math.cos(turned) * d), nose = high(1.28), tail = high(-1.28);
      return { x: p.x, y: (nose + tail) / 2, z: p.z, yaw: turned, pitch: Math.atan2(nose - tail, 2.56), roll: 0, rolls: fast };
    }, { loose: .1, stands: true, keeps: .12, ends: () => { leads = false; } });
  }

  // ---------------------------------------------------------------- it flies

  /** The next ring after this road meter, where the car has to stop by itself. */
  const ringAfter = s => rings.find(ring => ring > s) ?? road.length;

  /**
   * The best way home for the plane: a list of points { x, y, z, yaw, far }, the last ones on the road, where the car has left it, however far away that is. It ends before the next ring, because
   * nobody shall miss a chapter. Below a high cliff it circles first.
   */
  function wayHome() {
    const near = world.last(), next = ringAfter(near - 1), all = [];
    for (let s = Math.max(near - 34, ROLLS + 1); s <= Math.min(near + 34, next - 6); s += 4) {
      const goal = road.at(s - ROLLS), early = Math.max(near - s, 0) * .25 + Math.max(s + 14 - next, 0) * .8;
      for (let turns = -3; turns <= 3; turns += .5) for (const bow of bows({ x: hull.x, z: hull.z, yaw: hull.yaw + turns }, goal, BEND)) {
        all.push({ s, turns, bow, cost: bow.reduce((sum, [, long]) => sum + long, 0) + Math.abs(turns) * 4 + early });
      }
    }
    all.sort((a, b) => a.cost - b.cost);
    const tries = clamp(90 / all[0].cost, .25, 1);     // the longer the way, the longer it takes to look at one
    let best = null;
    for (const [circles, many] of [[0, 30], [-1, 14], [1, 14], [-2, 10], [2, 10]]) {
      if (circles && best && best.starts < 3) break;
      for (const { s, turns, bow, cost } of all.slice(0, Math.ceil(many * tries))) {
        const points = [{ x: hull.x, z: hull.z, yaw: hull.yaw + turns, far: 0 }];
        for (const [bends, long] of circles ? [[Math.sign(circles), Math.abs(circles) * 2 * Math.PI * BEND], ...bow] : bow) for (let left = Math.ceil(long / 1.2), d = long / left; left > 0; left--) {
          const { x, z, yaw, far } = points.at(-1), more = -bends * d / BEND, middle = yaw + more / 2;
          points.push({ x: x - Math.sin(middle) * d, z: z - Math.cos(middle) * d, yaw: yaw + more, far: far + d });
        }
        const down = points.at(-1).far;
        for (const p of points) p.y = Math.max(shore.above(p.x, p.z), level + Math.min(p.far * .5, 3.2));
        for (let d = 1; d <= ROLLS; d++) points.push({ ...road.at(s - ROLLS + d), far: down + d });
        const ends = points.at(-1).y;
        gently(points, points.map(({ y }) => y), CLIMBS, SETTLES).forEach((y, i) => { points[i].y = y; });
        const starts = points[0].y - level - 1.6, costs = cost + Math.abs(circles) * 40 + Math.max(...points.map(({ y }) => y)) * .6 + Math.max(starts, 0) * 9 + (points.at(-1).y - ends) * 12;
        if (!best || costs < best.costs) best = { costs, points, starts };
      }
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
    if (now > LAUNCH) speed += ((left < 15 ? 8 : left > 60 && far > 25 ? 17 : 13) - speed) * (1 - Math.exp(-2.2 * dt));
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

  // ---------------------------------------------------------------- one thing leads to another

  /** The boat has reached a beach. */
  function runsUp() {
    if (calm) return returns(true);
    go('lands');
    choose(true);
    far = 0;
    play('plop', { at: car, pitch: .6 });
    play('thud', { at: car, pitch: .8 });
    chase.shake(.2);
  }

  /** Nobody steers, and the fire is too far away. */
  function blows() {
    way = calm ? null : wayHome();
    if (!way) return returns(false);
    const [here, there] = [side, -side].map(one => { const high = views(one); return { high, costs: high.reduce((sum, y, i) => sum + Math.max(y - way[i].y - SEATS.flies[2], 0), 0) }; });
    if (here.costs > there.costs * 1.2 + 4) { side = -side; clear = there.high; } else clear = here.high;
    go('flies');
    far = piece = speed = 0;
    for (const one in boat) wants[one] = 0;
    for (const one in plane) { plane[one].set(one === 'size' ? 1 : 0); wants[one] = plane[one].value; }
    turn.set(0); course.set(hull.yaw);
    lift.set(sheet.y - way[0].y);
    play('gust', { at: car });
    play('cloth', { at: car });
  }

  /** Whoever prefers less motion is there in the next picture: on the beach beside the boat, or back on the road. */
  function returns(ashore) {
    const fire = blown || sent && act !== 'boards', { x, y, z, yaw } = road.lanes.campfire.at(road.lanes.campfire.length - .4);
    world.found('boat');
    drive.free();
    end();
    if (!fire) return drive.rescue(ashore ? null : world.last());
    drive.put(x, z, yaw, y);
    // The boat is there too, because it is the way back.
    act = 'rests'; t = told = 9; left = true; blown = sent = invites = false;
    Object.assign(sheet, BERTH, { size: 1 }); berth = BERTH; unfolds.set(0);
    for (const one in boat) boat[one].set(wants[one] = 1);
    draw(0);
  }

  /** The car has come back, and stands on the sheet. That turns to where it looks, without the drawing on it, and takes it home. */
  function boards() {
    if (!holding()) return;
    holds = true; blown = sent = false; level = 0;
    go('boards');
    if (calm) return returns(false);
    if (Math.abs(wrap(car.yaw - sheet.yaw)) > Math.PI / 2) { sheet.yaw += Math.PI; sheet.pitch *= -1; sheet.roll *= -1; paper.uniforms.uSheetTurn.value *= -1; }
    Object.assign(hull, { x: car.x, z: car.z, yaw: car.yaw, v: 0, sx: 0, sz: 0 });
    heel.set(car.roll); dips.set(car.pitch); turn.set(0);
    folded = 'boat'; far = car.y; speed = Math.min(car.speed, 8);
    play('cloth', { at: car, pitch: .8 });
    watches();
  }

  /** What the car does, in steps of 1/120 s. */
  const moves = {
    rises: dt => swims(dt, now > 1.3 || calm ? world.hands : NOBODY, now > AFLOAT - .15 || calm ? SWIMS : now > .08 ? LIES : car.y - level, smooth(1.4, 2.4, now)),
    sails: dt => swims(dt, blown ? wind() : world.hands, SWIMS, 1),
    lands, flies,
    boards() {
      const u = clamp(now / BOARDS), part = u * (1 - u) ** 2 * speed * BOARDS / ABOARD + u * u * (3 - 2 * u), on = smooth(0, .35, part);         // as fast as it was, and then it stands
      return { x: mix(hull.x, sheet.x, part), y: mix(far, sheet.y, on), z: mix(hull.z, sheet.z, part), yaw: hull.yaw + wrap(sheet.yaw - hull.yaw) * part, pitch: mix(dips.value, sheet.pitch, on), roll: mix(heel.value, sheet.roll, on), rolls: speed * (1 - u) };
    },
  };

  /** The paper has let go of the car. */
  function lets() {
    world.found('boat');
    free();
    if (act === 'lands') {
      const led = blown && Math.hypot(sheet.x - HOME.x, sheet.z - HOME.z) < 16;
      left = invites = false; berth = null;
      unfolds.set(0);
      go('rests');
      wants.bow = 1;
      if (led) strolls();
    } else if (act === 'flies') {
      go('leaves');
      Object.assign(sheet, { x: car.x, y: car.y, z: car.z, yaw: car.yaw, pitch: 0, roll: 0 });
      speed = Math.hypot(car.vx, car.vz) + 2;
      wants.keel = 0;
      play('thud', { at: car, volume: .7 });
    } else end();
  }

  // ---------------------------------------------------------------- what the paper does

  const ticks = {
    rises(dt) {
      if (told < FOLDS.length && t > FOLDS[told][1]) {
        wants[FOLDS[told][0]] = 1;
        play('fold', { at: car, pitch: .85 + told * .08 });
        chase.shake(.12);
        told++;
      }
      if (t > AFLOAT + .1) { go('sails'); play('ship', { at: car, volume: .7 }); }
      splashes(dt);
    },
    sails(dt) {
      const { steer, gas, brake } = world.hands, steers = Math.abs(steer) > .15, pedal = gas > .1 || brake > .1, late = t > LONGEST;
      vain &&= pedal;
      if ((steers || pedal && !vain) && !late) { if (blown) blown = false; alone = steers ? 0 : Math.max(alone - dt, 0); } else alone += dt;
      if (steers) steered += dt;
      pressed = touches && (gas || brake) && Math.hypot(hull.sx, hull.sz) < 1.5 ? pressed + dt : 0;
      splashes(dt);
      laps(dt);
      if ((yaw = landing()) !== undefined) return runsUp();
      slow = blown && Math.hypot(hull.sx, hull.sz) < .8 ? slow + dt : 0;
      if (slow > 5) return blows();
      if (blown || !(late || pressed > 1.5 || alone > (sent ? 2 : steered > .8 ? PLAYS : PATIENT))) return;
      vain = pressed > 1.5;
      if (!level && shore.wind(hull.x, hull.z, GATE, next).far < (sent || late ? Infinity : REACH)) {
        if (calm) { blown = true; return returns(true); }
        blown = true; pressed = 0;
        play('gust', { at: car, volume: .7 });
        play('cloth', { at: car, volume: .7, pitch: .8 });
      } else blows();
    },
    lands(dt) {
      if (!told && t > OPENS) { told = 1; wants.bow = -.12; play('fold', { at: sheet, pitch: .8 }); play('thud', { at: sheet, pitch: 1.3, volume: .5 }); }
      if (t < .5) splashes(dt);
    },
    /** The boat stays where it is, for this visit. When the car comes back to it, it unfolds, and folds itself again behind it. */
    rests(dt) {
      const dx = sheet.x - car.x, dz = sheet.z - car.z, far = Math.hypot(dx, dz), open = left && !car.held && !car.carried && far < (invites ? AWAY : INVITES);
      if (!told && t > .6) { told = 1; play('fold', { at: sheet }); }
      if (!berth) berth = { y: sheet.y, pitch: sheet.pitch };
      left ||= far > AWAY;
      if (open !== invites) {
        invites = open; t = 1;
        for (const one in boat) wants[one] = +!open;
        play('cloth', { at: sheet, volume: .8 });
        play('fold', { at: sheet, pitch: open ? .8 : 1 });
      }
      // Flat it lies on the water and on the sand, and not in them.
      const [front, rear] = [-LONG, LONG].map(d => Math.max(ground.height(sheet.x + Math.sin(sheet.yaw) * d, sheet.z + Math.cos(sheet.yaw) * d) + .1, LIES)), up = unfolds.follow(+open, .3, dt);
      sheet.y = mix(berth.y, (front + rear) / 2, up); sheet.pitch = mix(berth.pitch, Math.atan2(front - rear, 2 * LONG), up);
      if (open && t > 1.3 && far < ABOARD && car.speed > 1 && Math.abs(wrap(Math.atan2(-dx, -dz) - car.yaw)) < .7) boards();
    },
    boards() { if (t > BOARDS) { for (const [one, value] of [['x', car.x], ['z', car.z], ['yaw', car.yaw]]) hull[one] = value; heel.set(car.roll); dips.set(car.pitch); blows(); } },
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
    foam = .08;
    const fast = Math.hypot(hull.sx, hull.sz), near = (right, y, behind) => { const [x, z] = at(right, behind); return { x, y: level + y, z }; };
    if (act === 'rises' && t < .9) {
      for (let i = 0; i < 4; i++) look.burst('water', 3, near((Math.random() * 2 - 1) * 2.8, .1, (Math.random() * 2 - 1) * 4), { wide: .3, out: 1.6, up: 2.2, colors: FOAM });
    } else if (fast > 1.5) for (const side of SIDES) {
      const drifts = { wide: .2, out: .8, up: 1.2, vx: side * Math.cos(hull.yaw) * .8, vz: -side * Math.sin(hull.yaw) * .8, colors: FOAM };
      look.burst('water', 1, near(side * 1.2, .1, 2), drifts);
      if (fast > 4) look.burst('water', 1, near(side * .4, .1, -3.6), drifts);
    }
  }

  /** Small waves under a hull of paper: the faster it is, the more of them it meets. */
  function laps(dt) {
    if ((lap -= dt) > 0) return;
    const fast = smooth(0, 4.5, Math.hypot(hull.sx, hull.sz));
    lap = mix(2.4, .8, fast) * (.6 + .8 * Math.random());
    play('plop', { at: car, volume: mix(.22, .5, fast) * (.7 + .5 * Math.random()), pitch: .55 + .35 * Math.random() });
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

  // ---------------------------------------------------------------- the picture

  /** What the boat or the plane looks like right now. */
  function shape() {
    const { left, right, bow, stern } = boat, { nose, sides, keel } = plane;
    if (folded === 'plane') return planeOf({ nose: nose.value, sides: sides.value, keel: keel.value, flaps: .12 + .05 * Math.sin(t * 9) });
    return boatOf({ left: left.value, right: right.value, bow: bow.value, stern: stern.value, droop: act === 'rises' && !calm ? .5 * (1 - smooth(.25, .75, t)) : 0 });
  }

  function draw(dt) {
    const bigger = folded === 'plane' ? plane.size.value : 1;
    paper.begin();
    if (holds && act !== 'lands' && act !== 'boards') Object.assign(sheet, { x: car.x, y: car.y, z: car.z, yaw: car.yaw, pitch: car.pitch, roll: car.roll });
    for (const [one, fold] of Object.entries(folded === 'boat' ? boat : plane)) fold.step(dt, wants[one]);
    paper.uniforms.uSheetNear.value = act === 'rises' && !calm ? .35 * (1 - smooth(.9, 1.5, t)) : act === 'rests' || act === 'boards' ? .35 * unfolds.value : 0;
    paper.add(shape(), posed(sheet, sheet.size * bigger, -.03 - (act === 'rises' ? 1.3 * (1 - smooth(0, calm ? .8 : .3, t)) : 0), -3 * (bigger - 1) * sheet.size));
    if (act === 'sails' || act === 'lands') trails();
    paper.end(sheet);
  }

  return {
    begins, end,
    /** The car belongs to it right now. */
    get busy() { return holds || leads; },
    /** It is in the water, or on a beach: then everything around it is painted, although no road leads there. */
    get swims() { return leads || holds && act !== 'flies' && act !== 'boards'; },
    /** For tests: what goes on. */
    get act() { return act; }, sheet,
    tick(dt) {
      // On its beach nothing moves any more, until the car comes back.
      if (!act || act === 'rests' && t > 3 && !invites && left && Math.hypot(car.x - sheet.x, car.z - sheet.z) > INVITES) return;
      t += dt;
      ticks[act](dt);
      if (!act) return;
      if (back) film(dt);
      draw(dt);
    },
    /** The horn of a ship. */
    honk() { if (act === 'sails') play('ship', { at: car }); },
  };
}
