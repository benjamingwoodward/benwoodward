// The oldest joke of the silent films. Beside the road stands a house with a smoking chimney, and out of its window looks a small robot. It is only a front: the robot holds it up from behind,
// with two slats and some tape. Before it lies a cross like the mark of an actor. Whoever stops there sees the blind come down, BACK SOON, and then all of the house comes down around them:
// the car stands exactly where the window falls. Only the chimney has not noticed anything yet. It hangs in the air until somebody looks at it.
// Whoever drives past sees the house sway, and the robot catch it. For passengers it falls around nobody, and the chimney comes along on the roof of their car.
import * as T from 'three';
import { breeze, makeSpring, smooth, wrap } from '../places/motion.js';
import { clamp, makeWay, mix } from './moves.js';

const DEGREE = Math.PI / 180;
const FOOT = { x: 28.7, y: 4.4, z: -32.15 }, FALLS = 50 * DEGREE;                      // the middle of its lower edge, and which way it falls from there, from north to the east
const HALF = 3.5, GAP = 2.6, SILL = .74, HEAD = 3.56, RAISED = .05;                    // meters: the house and its window, as in art/places/toys_front.py, and its lower edge above the stage
const BACK = -2, EDGE = 4.45;                          // from its foot: how far the stage goes behind it and before it
const MARK = 2.05;                                     // from its foot to the cross
const UNEVEN = .19;                                    // the spare wheel makes the back of the car longer than its front. So far before the cross its middle has to stop
const TAKES = 4.3, TAKES_FAST = 3.4, FAST = 6;         // from how far the car rolls onto the cross by itself, and for whom it is less (m/s): who hurries along the road does not want to stop
const AWAY = 6.6;                                      // farther than this from the cross, the car has left
const AWAKE = 30, FAR = 18;                            // meters around the cross. The chimney does not fly further than that
const METER = 139;                                     // of the road, beside the cross
const RIDERS = { from: 121, upright: 118.6, long: 3 }; // road meters where the show for passengers begins. On a phone held upright the house leaves the picture long before the car is beside it
const LAMP = { u: 4.75, v: .4 };                       // where the lamp stands that shines on the cross. For u and v see at()
// The camera: where it is, and what it looks at (u, up, v). At first the house is much taller than the car, then one sees into the window, and then what still hangs there
const SHOTS = { house: [4.2, 3.6, 11.8, .35, 2.3, .4], window: [3.6, 6.6, 9.9, .3, .9, 1.9], sky: [4, 4.4, 10.6, .6, 2.5, .2] };
const LEANS = .17, RIPS = .27, SNAPS = .42;            // radians: how far it leans over before it falls, when the tape gives way, and when the blind goes up. The roof of the car comes at .6
const PULLED = 4, FREE = 5.5;                          // how strongly it falls as long as the tape holds, and afterwards, in 1/s²
const ROBOT = { u: 1.05, v: -1.5 }, SHOULDER = { x: .42, y: 1.015 }, BONE = .725, NECK = 1.23, EYES = .39;           // where it stands, and its measures
const BEAM = 3.9, WIDE = 1.35, LONG = 2.6, PIECES = 4; // the slats: how high and how far apart they hold the house, how long they are, and out of how many pieces each of them is bent
const FLOOR = [{ from: [-.1, .06, -1.2], way: [-1, .01, .03] }, { from: [1.9, .06, -1.15], way: [1, .13, -.12] }];   // where each of them ends up: its lower end, and where it points
const TOPPLES = .55;                                   // seconds that a slat takes to fall over
const PULLS = 7, EACH = .36;                           // the robot winds the house up again with so many pulls, and so many seconds for each
const RIM = [                                          // where dust comes out from below the house: u, v
  [-HALF, .3], [-HALF, 1.4], [-HALF, 2.5], [-HALF, 3.6], [-2.6, 4.3], [-1.3, 4.9], [0, 5.4], [1.3, 4.9], [2.6, 4.3], [HALF, 3.6], [HALF, 2.5], [HALF, 1.4], [HALF, .3],
];
const DUST = ['#f6d9b4', '#ffe9cf', '#e9c39a', '#fff3e2'];
const CAR = -.26, US = .33;                            // radians: how far the robot turns its head to look at the car, and at whoever sits in the picture

const CHIMNEY = { u: 1.35, up: 4.5, v: -.42, high: 1.26 };                             // where it stands: behind the edge of the roof
const HAT = .75, SEAT = [-.3, 1.86, 1.2];              // where it sits on the head of the robot, and on the car: behind the parcel that often rides there already
const WEIGHT = 16;                                     // m/s²: how quickly it falls
const RIDES = 45;                                      // meters that it rides along
const SMOKES = { house: .55, air: .4, head: .3, car: .32 };                            // seconds from one puff to the next
const SMOKE = ['#fff6ea', '#f1e6e0', '#ddd0d6'], RUBBLE = ['#b9553a', '#c4654a', '#8f3d2a', '#fff6e4'];

/**
 * The ways to tell it. before: from the moment when the car stands on the cross. after: from the moment when the house lies around it. turn, nod: the head of the robot. arms: 1 up, 0 down.
 * hop: meters. bow: radians. goes: 1, it has rolled under the chimney. x, tilt: the house shuffles sideways on its lower corners. leans, creaks, ends: when it begins to lean over, for how
 * long, and when the car is free. cues: what else happens, and when, see `cues` below.
 */
const ACTS = [
  // An accident. It looks for the house everywhere, only not above itself.
  {
    before: makeWay([{ t: 0, turn: CAR, nod: .05, arms: 1, x: 0, tilt: 0 }, { t: .3 }, { t: .5, arms: .3, nod: .25 }, { t: 1, arms: 1, nod: .05 }]),
    early: { shuts: [.32] }, leans: 1.5, creaks: 1,
    after: makeWay([
      { t: 0, turn: CAR, nod: 0, arms: 1, hop: 0, bow: 0, goes: 0 }, { t: .6 }, { t: .85, turn: 1 }, { t: 1.05 }, { t: 1.4, turn: -1.05, goes: .7 }, { t: 1.6, goes: 1 }, { t: 1.85, turn: CAR, nod: .1 },
      { t: 2.1 }, { t: 2.35, turn: 0, nod: -.5 }, { t: 3.05, nod: -.5, arms: 1 }, { t: 3.2, nod: .2, arms: 0 }, { t: 3.6, turn: CAR, nod: .05 },
    ]), late: { hits: [2.3], lets: [3.08, 3.2] }, ends: 4.6,
  },
  // The robot takes aim, and is proud of it. This time it knows about the chimney.
  {
    before: makeWay([
      { t: 0, turn: CAR, nod: .05, arms: 1, x: 0, tilt: 0 }, { t: .16, tilt: .05 }, { t: .34, x: .34, tilt: 0 }, { t: .50, tilt: .05 }, { t: .68, x: .72, tilt: 0 },
      { t: .85, turn: CAR, nod: .05 }, { t: 1, turn: -.75, nod: .2 }, { t: 1.25, turn: -.75, nod: .2, tilt: 0 }, { t: 1.41, tilt: -.05 }, { t: 1.59, x: .1, tilt: 0 },
      { t: 1.75, tilt: -.05 }, { t: 1.93, x: -.22, tilt: 0 }, { t: 2.1 }, { t: 2.2, turn: CAR }, { t: 2.35, tilt: .03 }, { t: 2.5, x: 0, tilt: 0, nod: 0 }, { t: 2.65, nod: .3 }, { t: 2.8, nod: 0 },
    ]), early: { steps: [.34, .68, 1.59, 1.93, 2.5], shuts: [2.85] }, leans: 3.3, creaks: .5,
    after: makeWay([
      { t: 0, turn: CAR, nod: 0, arms: 1, hop: 0, bow: 0, goes: 0 }, { t: .7 }, { t: .9, nod: .28 }, { t: 1.1, nod: 0, turn: US, hop: 0 }, { t: 1.27, hop: .32 }, { t: 1.45, hop: 0 }, { t: 1.62, hop: .32 },
      { t: 1.8, hop: 0, nod: 0, goes: 0 }, { t: 2.05, nod: -.45, turn: 0 }, { t: 2.35, goes: 1 }, { t: 2.8, nod: -.45, arms: 1 }, { t: 2.95, nod: 0, arms: 0, turn: US, bow: 0 }, { t: 3.2 }, { t: 3.55, bow: .42, nod: .3 },
      { t: 3.9 }, { t: 4.2, bow: 0, nod: 0 },
    ]), late: { hats: [2.1], lets: [2.85, 2.93] }, ends: 4.3,
  },
  // Nothing happens. The robot looks out to see why. And it does not go below the chimney any more.
  {
    before: makeWay([{ t: 0, turn: CAR, nod: .05, arms: 1, x: 0, tilt: 0 }, { t: .3 }, { t: .5, arms: .3 }, { t: 1.6 }, { t: 1.9, nod: .2 }, { t: 2.2, turn: US }, { t: 2.6, turn: CAR }, { t: 3 }]),
    early: { shuts: [.32, 2.8], peeps: [1.7] }, leans: 3.1, creaks: .3,
    after: makeWay([
      { t: 0, turn: CAR, nod: 0, arms: 1, hop: 0, bow: 0, goes: 0 }, { t: .6 }, { t: .85, turn: .2, nod: -.4 }, { t: 1.2 }, { t: 1.35, turn: -.3 }, { t: 1.55, turn: .4 }, { t: 1.75, turn: -.3 }, { t: 1.95, turn: .1, nod: -.4 },
      { t: 2.3 }, { t: 2.6, nod: .25 }, { t: 2.9, nod: .1, turn: US }, { t: 3.3, arms: 1 }, { t: 3.45, arms: 0, nod: .1 },
    ]), late: { misses: [1.7], lets: [3.4, 3.5] }, ends: 4.4,
  },
];
// For whoever prefers less motion. The house comes down like a drawbridge, and the chimney like a balloon.
const GENTLE = {
  ...ACTS[0], leans: 1.4, creaks: .6,
  after: makeWay([
    { t: 0, turn: CAR, nod: 0, arms: 1, hop: 0, bow: 0, goes: 0 }, { t: .5 }, { t: .9, turn: .8 }, { t: 1.2 }, { t: 1.7, turn: 0, goes: 1 }, { t: 2.1, nod: -.45 }, { t: 3.5, nod: -.45, arms: 1 }, { t: 3.9, turn: US, nod: .1, arms: 0 },
  ]), late: { hats: [1.9], lets: [3.75, 3.95] }, ends: 4.6,
};
// Whoever lets the car drive by itself does not stop here. So the house falls beside the road, around nobody, and the robot looks after its chimney.
const PASSES = {
  before: makeWay([{ t: 0, nod: .05, arms: 1, x: 0, tilt: 0 }, { t: .2 }]), early: { shuts: [0] }, leans: .6, creaks: .3,
  after: makeWay([{ t: 0, nod: 0, arms: 1, hop: 0, bow: 0, goes: 0 }, { t: 1.5 }, { t: 1.9, arms: 0, nod: .12 }]), late: { flies: [.02], lets: [1.55, 1.75] }, ends: 2.4,
};

export const finds = { front: 'Then a house fell down around you' };

/**
 * The only thing here that is what it looks like. It smokes wherever it is. on: the house, the air, the head of the robot (head) or the car, 'falls' when it has come off the car, or null as
 * long as there is none. thing: its model, house, head: what it stands on.
 */
function makeChimney({ car, drive, ground, look, play, wear, worn, calm }, { thing, house, head }) {
  const { u, up, v, high } = CHIMNEY, top = new T.Vector3(), fast = new T.Vector3(), grown = makeSpring({ period: .5, calm: .4 });
  const places = {
    house: () => house.localToWorld(new T.Vector3(u, up, v)),
    head: () => head.localToWorld(new T.Vector3(0, HAT, 0)),
    car: () => drive.point(SEAT),
  };
  let on = 'house', off = null, flight = null, rode = 0, wait = 0;                      // off: takes it off the car. rode: for how many meters it has been riding

  /** It belongs to nobody any more, and stays where it is seen. */
  function leaves(next) {
    if (off) off();
    else if (thing.parent) { thing.updateWorldMatrix(true, false); thing.matrixWorld.decompose(thing.position, thing.quaternion, thing.scale); thing.removeFromParent(); }
    off = null;
    on = next;
    thing.scale.setScalar(1);                          // the car squeezes what it carries
  }

  function sits(place) {
    leaves(place);
    if (place === 'car') {
      if (worn('hood') || worn('whole')) return tumbles();                             // somebody else sits there
      rode = 0;
      off = wear('hood', thing, { at: SEAT, loose: .8, ends() { off = null; tumbles(); } });
      return;
    }
    (place === 'head' ? head : house).add(thing);
    thing.position.set(...place === 'head' ? [0, HAT, 0] : [u, up, v]);
    thing.rotation.set(0, 0, 0, 'YXZ');
  }

  /** It comes down there after so many seconds, wherever that place is by then. turns: how often it turns over on the way. waits: so long it only trembles. then: what happens there */
  function leaps(place, seconds, turns, then, waits = 0) {
    leaves('air');
    flight = { from: thing.position.clone(), yaw: thing.rotation.y, to: places[place] ?? place, seconds, turns, then, t: -waits };
  }

  /** It comes off the car, and goes to pieces beside the road. */
  function tumbles() {
    leaves('falls');
    fast.set(car.vx * .6 + 2 * Math.cos(car.yaw), 2.6, car.vz * .6 - 2 * Math.sin(car.yaw));
  }

  return {
    get on() { return on; },
    /** Somebody has to look after it, wherever the car goes. */
    get busy() { return on !== 'house' && on !== 'head' && on !== null; },
    sits, leaps, tumbles,
    /** The house falls away below it. */
    hangs() { if (on === 'house') { grown.set(0); leaves('air'); } },
    /** It notices that nothing holds it. */
    falls(place, then) { leaps(place, calm ? 1.6 : Math.sqrt(2 * (thing.position.y - (places[place] ?? place)().y) / WEIGHT), 0, then, .22); },
    /** A new one comes up from behind the house. */
    grows() { sits('house'); thing.visible = true; grown.set(-1.7); },
    rest() { flight = null; sits('house'); thing.visible = true; grown.set(0); },
    tick(dt) {
      if (flight) {
        const { from, yaw, to, seconds, turns, then } = flight, t = flight.t += dt, f = clamp(t / seconds), way = calm ? smooth(0, 1, f) : f, { x, y, z } = to();
        thing.position.set(mix(from.x, x, way) + (t < 0 ? .025 * Math.sin(t * 90) : 0), mix(from.y, y, way) + (calm ? 0 : WEIGHT / 2 * seconds * seconds * f * (1 - f)), mix(from.z, z, way));
        thing.rotation.set(2 * Math.PI * turns * f, yaw, 0, 'YXZ');
        if (f === 1) { flight = null; then(); }
      } else if (on === 'house') thing.position.y = up + Math.min(grown.step(dt, 0), .12);
      else if (on === 'car') { if ((rode += Math.hypot(car.vx, car.vz) * dt) > RIDES) tumbles(); }
      else if (on === 'falls') {
        const { position, rotation } = thing;
        fast.y -= WEIGHT * dt;
        position.addScaledVector(fast, dt);
        rotation.set(rotation.x + 5 * dt, rotation.y, rotation.z - 4 * dt);
        if (position.y < ground.height(position.x, position.z) + .2) {
          look.burst?.('powder', 14, position, { wide: .3, out: 1.4, up: 1.4, colors: RUBBLE });
          look.burst?.('sand', 16, position, { wide: .3, out: 2, up: 2.6, colors: RUBBLE });
          play('clack', { at: position, pitch: .5 });
          thing.visible = false;
          on = null;
        }
      }
      if (!(on in SMOKES) || (wait -= dt) > 0) return;
      wait = SMOKES[on];
      const drifts = on === 'car' ? .75 : 0;
      look.burst?.('dust', 2, thing.localToWorld(top.set(0, high, 0)), { wide: .06, out: .2, up: 1, vx: car.vx * drifts, vz: car.vz * drifts, colors: SMOKE });
    },
  };
}

export function create(world) {
  const { car, drive, solids, floor, ground, look, play, shake, watch, begin, found, headlights, calm, stage } = world;
  const cos = Math.cos(FALLS), sin = Math.sin(FALLS), AX = [-cos, 0, -sin], UP = new T.Vector3(0, 1, 0);
  /** A point of the stage on the island. u: to the right of whoever looks at the house, up, v: toward the road. */
  const at = (u, up, v) => ({ x: FOOT.x - u * cos + v * sin, y: FOOT.y + up, z: FOOT.z - u * sin - v * cos });
  const list = ({ x, y, z }) => [x, y, z], cross = at(0, 0, MARK), high = at(0, 3, 0), taped = at(ROBOT.u, 3, 0), robotAt = at(ROBOT.u, 1.3, ROBOT.v);

  const set = new T.Object3D(), crew = new T.Object3D();                                // the stage, and on it all that shuffles sideways together
  set.position.set(FOOT.x, FOOT.y, FOOT.z);
  set.rotation.y = Math.PI - FALLS;
  set.add(crew);

  let all = null, chimney = null, wall = null, post = null, guard = null, boards = [], trees = [];
  let phase = 'stands', time = 0, last = 0, clock = 0;                                  // last: the time at the frame before
  let angle = 0, speed = 0, shut = 0, sulks = 0;                                        // of the house, 0: it stands. shut: how far the blind shall come down. sulks: seconds until the robot opens it again
  let act = ACTS[0], count = 0, away = false, passed = false, cheered = -9;             // cheered: when somebody has clapped after the show, see `things`
  let over = null, back = null, roll = null, fresh = false, pressed = 0;                // roll: how the car comes to the cross, as long as it is held. fresh, pressed: see wantsOn
  let winks = 0, dazed = 0;                                                             // seconds that the car still blinks with its lamps, and the robot sees stars
  const still = { turn: 0, nod: 0, arms: 1, hop: 0, bow: 0, x: 0, tilt: 0, goes: 0 }, does = { ...still };   // what the robot and the house do now

  // The house, its blind, the car and the camera. The head of the robot, and its arms. The house pulls it forward, it runs sideways, it rolls under the chimney, and it takes the rope
  const sway = makeSpring({ period: 1.5, calm: .2 }), blind = makeSpring({ period: .34, calm: .5 }), duck = makeSpring({ period: .46, calm: .28 }), crane = SHOTS.house.map(at => makeSpring({ period: 1.8, calm: 1, at }));
  const turn = makeSpring({ period: .4, calm: .8 }), nod = makeSpring({ period: .4, calm: .8 }), arms = makeSpring({ period: .42, calm: .75, at: 1 }), knock = makeSpring({ period: .34, calm: .3 });
  const drag = makeSpring({ period: .7, calm: .45 }), runs = makeSpring({ period: .85, calm: .16 }), goes = makeSpring({ period: .5, calm: 1 }), grip = makeSpring({ period: .5, calm: .9 });
  const slats = FLOOR.map(({ from, way }, i) => ({
    side: i ? 1 : -1, bow: makeSpring({ period: .3, calm: .07 }), loose: 0, falls: false, down: 0, from: new T.Vector3(...from), way: new T.Vector3(...way).normalize(),
  }));

  world.bring('toys_front', { stage: 1, lamp: 1, front: 1, back: 1, blind: 1, chimney: 1, slat: 2 * PIECES + 1, tape: 2, robot: 1, head: 1, eyes: 1, arm: 4 }).then(got => {
    const [lamp] = got.lamp, [front] = got.front, [robot] = got.robot, [head] = got.head, [eyes] = got.eyes, [cloth] = got.blind, rope = got.slat.pop();
    const beside = at(LAMP.u, 0, LAMP.v), land = ground.height(beside.x, beside.z);
    set.add(...got.stage, lamp);
    crew.add(front, robot, rope, ...got.slat, ...got.tape, ...got.arm);
    front.add(...got.back, cloth);
    robot.add(head);
    head.add(eyes);
    head.position.y = NECK;
    eyes.position.y = EYES;
    cloth.position.set(0, HEAD + .04, -.07);
    lamp.position.set(LAMP.u, land - FOOT.y, LAMP.v);
    lamp.rotation.y = Math.atan2(-LAMP.u, MARK - LAMP.v);
    for (const thing of Object.values(got).flat()) thing.visible = true;
    rope.visible = false;
    all = { front, robot, head, eyes, cloth, rope, pieces: got.slat, tapes: got.tape, bones: got.arm };
    chimney = makeChimney(world, { thing: got.chimney[0], house: front, head });
    chimney.rest();

    // What wheels stand on, and what is in their way
    const box = (u, v, w, d, h, y = FOOT.y) => solids.add({ at: list({ ...at(u, 0, v), y }), ax: AX, w, d, h });
    const deck = (u, v, w, d, up = 0, slope = 0) => floor.add({ at: list(at(u, up, v)), ax: AX, w, d, slope });
    const middle = at(0, 0, .6), low = ground.height(middle.x, middle.z);
    deck(0, (BACK + EDGE) / 2, 7.2, EDGE - BACK);
    deck(0, EDGE + 1.1, 6.4, 2.2, -.235, .205);        // the ramp
    box(0, .6, 7.1, 5.2, FOOT.y - .06 - low, low);     // the meadow is lower than the stage, and nobody shall get below it
    solids.add({ at: list({ ...beside, y: land }), w: .9, d: 0, h: 3 });
    post = box(ROBOT.u, ROBOT.v, 1.1, 0, 1.9);
    wall = box((LAMP.u - HALF) / 2, 0, LAMP.u + HALF, .3, 5);                           // as far as the lamp: a car would get wedged in the gap between them
    guard = box(0, 2.3, 2 * HALF, 4.2, 1.2);           // nobody drives below the house when it falls, nor onto it while it is wound up
    guard.off = true;
    const side = [(HALF + GAP) / 2, (SILL + HEAD) / 2, HALF - GAP, HEAD - SILL];
    boards = [[0, SILL / 2, 2 * HALF, SILL], side, [-side[0], ...side.slice(1)], [0, HEAD + .4, 5.4, .8], [0, HEAD + 1.1, 2.2, .6]].map(([u, v, w, d]) => deck(u, v, w, d, -90));
    trees = solids.all.filter(({ crown, x, z }) => crown && Math.hypot(x - FOOT.x, z - FOOT.z) < 7);
    pose();
  });

  const go = next => { phase = next; time = last = 0; };
  /** Is it this moment of the phase just now? */
  const strikes = moment => last < moment && time >= moment;
  /** The house lies there and wheels roll over it, or it stands, and they run into it. */
  function lies(yes) {
    wall.off = yes;
    for (const one of boards) floor.move(one, { y: FOOT.y + (yes ? .1 : -90) });
  }

  // ---------- what one sees ----------
  const [hand, from, way, tip, middle, shoulder, elbow, a, b, line] = Array.from({ length: 10 }, () => new T.Vector3());
  /** Lays something that stands upright from one point to another. long: how long its model is. */
  function lay(thing, p, q, long, thick = 1) {
    const far = line.subVectors(q, p).length();
    thing.position.copy(p);
    thing.quaternion.setFromUnitVectors(UP, line.divideScalar(far));
    thing.scale.set(thick, far / long, thick);
  }
  /** A point behind the house, in the directions of the stage. x: to the right, up: along the wall, out: how far behind it. */
  function behindHouse(x, up, out, to) {
    const c = Math.cos(does.tilt), s = Math.sin(does.tilt), h = up * c + x * s + HALF * Math.abs(s);
    return to.set(x * c - up * s, RAISED + h * Math.cos(angle) + out * Math.sin(angle), h * Math.sin(angle) - out * Math.cos(angle));
  }

  /** Puts everything where it is now. */
  function pose() {
    const { front, robot, head, eyes, cloth, rope, pieces, tapes, bones } = all, up = arms.value, pulls = grip.value;
    const shiver = slats[0].loose || slats[1].loose ? 0 : (.008 + .05 * Math.abs(angle)) * Math.sin(clock * 44);        // it is heavy
    crew.position.x = does.x;
    front.position.y = RAISED + HALF * Math.abs(Math.sin(does.tilt));
    front.rotation.set(angle + shiver * .3, 0, does.tilt);
    cloth.visible = blind.value > .03;
    cloth.scale.y = clamp(blind.value, .03, 1.1);
    robot.position.set(mix(ROBOT.u, CHIMNEY.u, goes.value) + shiver + runs.value, does.hop + .5 * Math.abs(does.tilt), mix(ROBOT.v, CHIMNEY.v, goes.value) + drag.value);
    robot.rotation.set(does.bow - .42 * drag.value + .1 * goes.speed + shiver, 0, does.tilt * 1.6 - .06 * runs.speed);
    head.position.y = NECK + Math.max(knock.value, -.2);
    head.rotation.set(nod.value + .3 * drag.value, turn.value, shiver * 1.5);
    const blinks = clock % 3.7 < .12 || dazed > 0, wide = 1 + .3 * smooth(.1, .5, angle) * smooth(1.6, 1, phase === 'lies' ? time : 0);
    eyes.scale.set(wide, blinks ? .15 : wide, 1);
    robot.updateMatrix();
    slats.forEach((slat, i) => {
      const { side, bow, loose, down } = slat, elbows = bones.slice(i * 2, i * 2 + 2);
      hand.set(side * mix(.80, .80, up), mix(.62, 2.22, up), mix(.42, .2, up)).lerp(a.set(side * .13, 1.4, mix(.55, 1.1, up)), pulls).applyMatrix4(robot.matrix);
      // It is taped to the house, or it is free in the hand, or it has fallen over
      behindHouse(ROBOT.u + side * WIDE, BEAM, .1, tip);
      way.subVectors(tip, hand).normalize();
      const far = tip.distanceTo(hand);
      if (loose) way.lerp(line.set(side * .36, .87, .30).normalize(), loose).normalize();
      from.copy(hand).addScaledVector(way, -.3);
      if (down) { from.lerp(slat.from, smooth(0, .8, down)); way.lerp(slat.way, down * down).normalize(); }
      tip.copy(from).addScaledVector(way, mix(far + .5, LONG, loose));
      middle.addVectors(from, tip).multiplyScalar(.5).add(line.set(side * .35, .45, -.8).multiplyScalar(bow.value * (1 - .8 * down)));
      const point = (t, to) => to.copy(from).multiplyScalar((1 - t) ** 2).addScaledVector(middle, 2 * t * (1 - t)).addScaledVector(tip, t * t);
      for (let n = 0; n < PIECES; n++) lay(pieces[i * PIECES + n], point(n / PIECES, a), point((n + 1.05) / PIECES, b), 1);
      tapes[i].position.copy(tip);
      tapes[i].quaternion.copy(pieces[i * PIECES + PIECES - 1].quaternion);
      // An arm of two bones, with its elbow outside
      shoulder.set(side * SHOULDER.x, SHOULDER.y, 0).applyMatrix4(robot.matrix);
      const reach = line.subVectors(hand, shoulder).length(), bend = Math.sqrt(Math.max(BONE * BONE - reach * reach / 4, 0));
      line.normalize();
      elbow.set(side, -.35, -.5).addScaledVector(line, -a.set(side, -.35, -.5).dot(line)).setLength(bend).addScaledVector(shoulder, .5).addScaledVector(hand, .5);
      lay(elbows[0], shoulder, elbow, BONE);
      lay(elbows[1], elbow, hand, BONE);
    });
    rope.visible = pulls > .6;
    if (rope.visible) lay(rope, hand, behindHouse(ROBOT.u, BEAM, .05, tip), 1, .35);
  }

  // ---------- the show ----------
  /** The car and the camera are free again, whatever the reason. If the house has not begun to fall, it stays up. */
  function end() {
    back?.();
    over?.();
    if (roll) roll.stays = false;
    back = over = roll = null;
    winks = 0;
    stage.carModel.shape();
    headlights(null);
    if (!['comes', 'waits', 'leans'].includes(phase)) return;
    go('stands');
    draw(0);
    sway.push(-.6);
  }

  /** The car rolls onto the cross by itself, like an actor who looks for his mark. */
  function take() {
    over = begin(end);
    if (!over) return;
    const { x: x0, y: y0, z: z0, yaw: yaw0, pitch, roll: tilted } = car, slower = Math.min(7 / Math.max(Math.hypot(car.vx, car.vz), .01), 1), vx = car.vx * slower, vz = car.vz * slower;
    const ahead = Math.PI / 2 - FALLS, turns = wrap((Math.abs(wrap(yaw0 - ahead)) < Math.PI / 2 ? ahead : ahead + Math.PI) - yaw0);          // its side to the house, whichever way it came
    const x1 = cross.x - UNEVEN * Math.sin(yaw0 + turns), z1 = cross.z - UNEVEN * Math.cos(yaw0 + turns);
    const mine = roll = { long: clamp(.6 + .14 * Math.hypot(x0 - x1, z0 - z1), .7, 1.2), stays: true };
    let x = x0, z = z0;
    drive.hold((t, dt) => {
      if (!mine.stays) return null;
      const f = clamp(t / mine.long), there = smooth(0, 1, f), swings = f * (1 - f) ** 2 * mine.long, yaw = yaw0 + turns * smooth(0, .94, f), upright = 1 - smooth(0, .5, f);
      const nx = mix(x0, x1, there) + swings * vx, nz = mix(z0, z1, there) + swings * vz, rolls = -((nx - x) * Math.sin(yaw) + (nz - z) * Math.cos(yaw)) / dt;
      x = nx; z = nz;
      return { x, y: mix(y0, FOOT.y, smooth(0, .7, f)), z, yaw, pitch: pitch * upright, roll: tilted * upright, rolls };
    }, { loose: .4, stands: true, keeps: Infinity, ends: () => { if (roll === mine) end(); } });
    fresh = false;
    pressed = 0;
    act = calm ? GENTLE : ACTS[count < ACTS.length ? count : 1 + (count - 1) % (ACTS.length - 1)];
    play('squeak', { at: cross, pitch: .7, volume: .5 });
    if (chimney.on === 'car') chimney.leaps('house', .9, -1, () => { chimney.sits('house'); play('clack', { at: high, pitch: .8 }); });              // the house wants it back
    const seen = first => () => list(at(...crane.slice(first, first + 3).map(({ value }) => value)));
    crane.forEach((spring, i) => spring.set(SHOTS.house[i]));
    back = watch({ at: seen(0), look: seen(3), lens: 40, comes: 1.2, goes: 1.1, seconds: 14 });
    go('comes');
  }

  /** Has the visitor pressed a pedal since the show began, and means it? Whoever still held one down from before does not. */
  function wantsOn(dt) {
    const { gas, brake } = world.hands, presses = gas > .3 || brake > .3;
    if (!presses) fresh = true;
    pressed = fresh && presses ? pressed + dt : 0;
    return pressed > .25;
  }

  const upright = () => stage.camera.aspect < 1;
  /** Does somebody drive past just now? */
  const passes = () => (world.rides || world.free) && world.here.s > METER - (upright() ? 15 : 3) && world.here.s < METER + 3;
  /** Is this the moment to begin for a passenger? Then the house comes down where they see it best. */
  const rides = () => world.rides && !calm && world.here.s > (upright() ? RIDERS.upright : RIDERS.from) && world.here.s < RIDERS.from + RIDERS.long;

  /** The house sways, and the robot runs from one slat to the other until it stands again. */
  function wobble(way) {
    sway.push(calm ? way * .3 : way);
    runs.push(calm ? .8 : 7 * Math.sign(way));
    play('creak', { at: high, pitch: .8 });
  }

  /** The blind comes down, so far, or it goes up again. */
  function draw(far) {
    if (far === shut) return;
    play('zip', { at: high, pitch: far > shut ? .9 : 1.3, volume: .8 });
    shut = far;
  }

  /** Whoever honks at the robot, or touches the house, has to wait. */
  function sulk() {
    sway.push(calm ? .1 : .3);
    sulks = 1.6;
    draw(1);
  }

  /** The robot lets go of a slat, and it falls over. */
  function drop(slat) {
    slat.falls = true;
    slat.loose = Math.max(slat.loose, .01);
  }

  function rip() {
    if (slats[0].loose) return;
    for (const slat of slats) { slat.loose = .01; slat.bow.push(calm ? 1 : 6); }
    drag.push(calm ? -.5 : -2.4);
    play('rip', { at: taped });
  }

  /** The blind goes up by itself, in the last moment before it would touch the car. */
  function snap() {
    shut = 0;
    if (!calm) blind.push(-9);
    play('fump', { at: cross, pitch: 1.2 });
  }

  /** It is down. Around the car, exactly, is its window. Or the car is not there, see PASSES. */
  function lands() {
    angle = Math.PI / 2;
    speed = calm ? 0 : -.75;
    lies(true);
    play('thud', { at: cross, volume: calm ? .4 : 1 });
    if (roll) { count++; found('front'); }
    go('lies');
    if (calm) return;
    play('gust', { at: cross });
    shake(roll ? .8 : .35);
    for (const [u, v] of RIM) {
      const far = Math.hypot(u, v - MARK), to = at(u / far, 0, (v - MARK) / far), x = to.x - FOOT.x, z = to.z - FOOT.z;
      look.burst?.('powder', 14, at(u, .1, v), { wide: .6, out: .8, up: 1.5, vx: 2.6 * x, vz: 2.6 * z, colors: DUST });
      look.burst?.('leaf', 4, at(u, .1, v), { wide: .6, out: 1, up: 3.5, vx: 3 * x, vz: 3 * z });
    }
    for (const tree of trees) {                        // and the wood around it loses its leaves
      const x = tree.x - cross.x, z = tree.z - cross.z, far = Math.hypot(x, z);
      look.shake?.(tree.at, .7, [x / far, z / far]);
      look.shed?.(tree);
    }
  }

  /** The chimney comes down on the head of the robot. */
  function clonk() {
    knock.push(calm ? -.6 : -4);
    dazed = calm ? 0 : .5;
    play('clack', { at: robotAt, pitch: .6 });
    play('thud', { at: robotAt, pitch: 1.6, volume: .5 });
  }
  function hat() {
    clonk();
    chimney.sits('head');
  }
  /** It has found another house. */
  function moves() {
    chimney.sits('car');
    if (!drive.push({ y: -2.4 })) duck.push(-3);
    shake(.35);
    winks = .8;
    play('thud', { at: car, pitch: 1.2 });
    play('sneeze', { at: car, pitch: 1.3, volume: .6 });
  }

  const beside = () => at(CHIMNEY.u, 0, CHIMNEY.v);
  /** What happens besides, see ACTS. i: how often it has happened before. */
  const cues = {
    shuts: () => draw(1),
    peeps: () => draw(.5),
    steps: () => play('clack', { at: high, pitch: .6, volume: .7 }),
    lets: i => drop(slats[i]),
    hits: () => chimney.falls('head', () => { if (Math.hypot(car.x - cross.x, car.z - cross.z) > FAR) return hat(); clonk(); chimney.leaps('car', .85, 1, moves); }),
    hats: () => chimney.falls('head', hat),
    misses: () => chimney.falls(beside, () => { play('clack', { at: robotAt, pitch: .5 }); chimney.leaps('head', .8, 1, hat); }),
    flies: () => chimney.leaps('car', 1.3, 2, moves),
  };
  /** Gives all of them their cue whose moment has come. */
  function call(list) {
    for (const [name, moments] of Object.entries(list)) moments.forEach((moment, i) => { if (strikes(moment)) cues[name](i); });
  }

  /** One frame of the show. eyesOn: where the robot has to look to see the car. */
  function show(dt, eyesOn) {
    const freed = wantsOn(dt);
    if (freed && phase !== 'falls' && phase !== 'lies') return end();                    // never into the falling wood
    if (phase === 'comes') { if (time > roll.long) go('waits'); }
    else if (phase === 'waits') {
      Object.assign(does, act.before(time));
      call(act.early);
      if (time < act.leans) return;
      go('leans');
      sway.push(.5);
      play('creak', { at: high, pitch: .7 });
    } else if (phase === 'leans') {
      if (time < act.creaks) return;
      go('falls');
      chimney.hangs();
      speed = calm ? 0 : Math.max(sway.speed, .25);
      play('creak', { at: high, pitch: .5 });
    } else if (phase === 'falls') {
      if (calm) angle = mix(LEANS, Math.PI / 2, smooth(0, 2.6, time));                    // like a drawbridge
      else { speed += (angle < RIPS ? PULLED : FREE) * Math.sin(angle) * dt; angle += speed * dt; }
      if (angle > RIPS) rip();
      if (angle > SNAPS && shut) snap();
      if (angle > Math.PI / 2 - .002) lands();
    } else if (phase === 'lies') {
      Object.assign(does, act.after(time));
      call(act.late);
      if (over && (freed && time > .3 || time > act.ends)) end();
      if (time > act.ends) { cheered = -9; go('rests'); }
    }
    if (act === PASSES) does.turn = eyesOn;
  }

  /** The robot winds the house up again, pull by pull, and holds it. */
  function wind() {
    const n = Math.min(time / EACH, PULLS), k = Math.floor(n), pull = smooth(.1, .8, n - k);
    angle = Math.PI / 2 * (1 - (k + pull) / PULLS);
    Object.assign(does, still, { nod: -.15, arms: k < PULLS && n - k < .15 ? 1 : 0, bow: -.3 * Math.sin(Math.PI * (n - k)) });
    if (Math.floor(last / EACH) !== k && k < PULLS) play('ratchet', { at: robotAt, pitch: .9 + k * .05, volume: .7 });
    if (k < PULLS) return;
    lies(false);
    angle = 0;
    sway.set(0);
    sway.push(-.5);
    go('mends');
    play('tape', { at: taped });
  }

  function reset() {
    for (const slat of slats) { slat.loose = slat.down = 0; slat.falls = false; slat.bow.set(0); }
    Object.assign(does, still);
  }

  const answers = {
    house: [{ at: at(0, 2.4, 0), r: 2.6, stays: true, touch: sulk }],
    robot: [{ at: robotAt, r: 1, stays: true, name: 'front robot', touch() { cheered = time; } }],
  };

  return {
    at: cross,
    get r() { return chimney?.busy ? Infinity : AWAKE; },
    /** The house as long as it stands, and after the show the robot. A touch is applause then, and so is the horn: it bows. */
    get things() { return all && phase === 'stands' ? answers.house : phase === 'rests' ? answers.robot : []; },
    tick(dt, near) {
      if (!all) return;
      last = time;
      time += dt;
      clock += dt;
      const x = car.x - FOOT.x, z = car.z - FOOT.z, u = -x * cos - z * sin, v = x * sin - z * cos;
      const eyesOn = clamp(Math.atan2(u - ROBOT.u, v - ROBOT.v), -1.1, 1.1) * smooth(26, 18, near);              // the robot looks after the car
      if (near > AWAY) away = true;
      if (near > AWAKE) passed = false;
      if (phase === 'stands') {
        Object.assign(does, still, { turn: eyesOn });
        if (sulks > 0 && (sulks -= dt) <= 0) draw(0);
        if (!chimney.on && time > 1) chimney.grows();
        if (world.free && away && v > .8 && near < (Math.abs(car.speed) > FAST ? TAKES_FAST : TAKES) && car.size < 1.15) { away = false; sulks = 0; take(); }
        else if (!passed && near < AWAKE && rides() && (over = begin(end, true))) { passed = true; act = PASSES; go('waits'); }
        else if (!passed && near < 20 && passes()) { passed = true; wobble(1.4); }
      } else if (phase === 'rests') {
        const bows = smooth(0, .3, time - cheered) * smooth(1.2, .75, time - cheered);
        Object.assign(does, still, { turn: eyesOn * (1 - bows), arms: 0, nod: .1 + .3 * bows, bow: .42 * bows });
        if (near > AWAY && chimney.on !== 'air') go('winds');
      } else if (phase === 'winds') wind();
      else if (phase === 'mends') {
        for (const slat of slats) { slat.falls = false; slat.down = 1 - smooth(0, .5, time); slat.loose = 1 - smooth(.3, .7, time); }
        if (time > .7) {
          reset();
          go('stands');
          if (chimney.on === 'head') chimney.leaps('house', .8, -1, () => { chimney.sits('house'); play('clack', { at: high, pitch: .8 }); });
        }
      } else show(dt, eyesOn);

      if (['stands', 'comes', 'waits', 'leans', 'mends'].includes(phase)) angle = Math.max(sway.step(dt, phase === 'leans' ? LEANS : .02 + .02 * breeze(clock * 1.4)), -.06);
      else if (phase === 'lies' && speed) {            // it bounces once or twice
        speed += 11 * dt;
        angle += speed * dt;
        if (angle > Math.PI / 2) { angle = Math.PI / 2; speed = speed > .25 ? -speed * .35 : 0; }
      }
      guard.off = phase !== 'winds' && (phase !== 'falls' || !!roll);
      for (const slat of slats) {
        const was = slat.down;
        if (slat.falls) slat.down = Math.min(was + dt / TOPPLES * (.25 + 2.2 * was), 1);
        if (was < 1 && slat.down === 1) { slat.bow.push(1.5); play('clack', { at: at(slat.from.x + slat.side * 1.5, 0, slat.from.z), pitch: slat.side < 0 ? .7 : .8 }); }
        if (slat.loose && phase !== 'mends') slat.loose = Math.min(slat.loose + dt * 7, 1);
        slat.bow.step(dt, slat.loose ? 0 : .03 + Math.abs(angle) * 1.1);
      }
      const open = blind.value < .97;
      if (blind.step(dt, shut) >= .97 && open) play('clack', { at: high, pitch: 1.1, volume: .6 });
      const shot = SHOTS[phase === 'falls' && !shut || phase === 'lies' && time < .8 ? 'window' : phase === 'lies' ? 'sky' : 'house'];
      crane.forEach((spring, i) => spring.step(dt, shot[i]));
      drag.step(dt, slats[0].loose ? 0 : Math.sin(angle) * 1.6);
      grip.step(dt, phase === 'winds' ? 1 : 0);
      runs.step(dt, 0);
      knock.step(dt, 0);
      goes.step(dt, does.goes);
      turn.step(dt, does.turn);
      nod.step(dt, does.nod);
      arms.step(dt, does.arms);
      dazed -= dt;
      if (winks > 0) { winks -= dt; headlights(winks > 0 && winks % .4 > .2 ? 1 : null); }
      if (roll) { const k = duck.step(dt, phase === 'falls' && angle > RIPS ? -.2 : 0); stage.carModel.shape(1 - k * .2, 1 + k, 1 - k * .1); }           // the car pulls its head in
      chimney.tick(dt);
      pose();
    },
    honk(near) {
      if (near > AWAKE) return;
      if (phase === 'stands') sulk();
      if (phase === 'rests') cheered = time;
    },
    bump(solid, hard) {
      if (all && phase === 'stands' && (solid === wall || solid === post)) wobble(-.7);
      if (chimney?.on === 'car' && hard > 3) chimney.tumbles();
    },
    rest() {
      shut = 0;
      if (over) end();
      away = passed = false;
      if (!all) return;
      lies(false);
      guard.off = true;
      reset();
      go('stands');
      angle = speed = sulks = dazed = 0;
      for (const spring of [sway, blind, duck, turn, nod, knock, drag, runs, goes, grip]) spring.set(0);
      arms.set(1);
      chimney.rest();
      pose();
    },
  };
}
