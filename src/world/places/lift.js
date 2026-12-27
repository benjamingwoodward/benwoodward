// The lift of the fifth chapter, and the run down from its top. Two chairs go round and round. Whoever stops in the orange ring at the valley station is lifted by the roof, car and all,
// and set down on the ledge beside the camp. From there the snow run leads back to the road: little grip, five flags, a snowboarder ahead, and at its foot the car comes to a stop as a snowboard does.
import * as T from 'three';
import { facing, lineOf, makeSwing, smooth, wrap } from './motion.js';

const RING = 2.2, SLOW = .6, WAITS = .7;               // meters from the middle of the ring, m/s, and the seconds after which it begins
const EYE = [0, 3.28, .3], UNDER = .4;                 // where the rope holds the car, in meters from its middle at ground level, and where the rope begins below the trolley
const TAKES = 1, LIFTS = 1.3, RIDES = 7.6, SETS = 1.4, HIGH = 1.55, BACK = 7;                    // seconds of the parts of a ride, how high the car is lifted before it goes, and seconds until the trolley is down again
const LETS = 3;                                        // in the last so many seconds, a pedal lets the car drop into the snow
const ROUND = 48;                                      // seconds of a chair for once around
const EASY = { grip: .8, brisk: 1.5 }, FLAGS = [9, 17, 25, 33, 41], NEAR = 3.4, BOARD = 6.6;                           // on the run: how the car is, see mood in ../drive.js, the flags in meters from the top, how close counts, and seconds of the snowboarder
const FOOT = 7, STOPS = 1.5, TO = 543.5, LANE = 1.1;   // meters before the end of the run where the car begins to turn, the seconds that takes, and the road meter where it then stands
const BRIDGE = 497;                                    // road meter where the snowboarder is seen for the first time

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t, soft = t => smooth(0, 1, t);

/** world: see index.js. later(seconds, run): see mountains.js. Returns { tick(dt), claps(), calls(), rides }. */
export function makeLift({ car, drive, chase, road, place, play, look, calm, hand, spot, say, sees, clock }, { later }) {
  const { nodes, entry } = place, act = name => entry.acts.find(({ node }) => node === name), rest = name => new T.Vector3().setFromMatrixPosition(nodes[name].userData.rest);
  const run = road.lanes.snowboard, burst = calm ? () => {} : (...how) => look.burst?.(...how), a = new T.Vector3(), b = new T.Vector3();
  const hook = spot('hook'), ledge = spot('ledge');

  // ---------------------------------------------------------------- the chairs

  const around = act('chair0').ring, cable = lineOf([...around, around[0]]), home = rest('chair0');
  const chairs = [0, 1].map(i => ({ hand: hand(`chair${i}`), at: i / 2, swing: makeSwing({ period: 2.1, calm: .5 }) }));
  let time = 0;
  function turn(dt) {
    if (!calm) time += dt;
    for (const { hand, at, swing } of chairs) {
      const d = (time / ROUND + at) % 1 * cable.length;
      cable.at(d, a); cable.at((d + 1.4) % cable.length, b);
      hand.by.subVectors(a, home); hand.turn.y = facing(a, b); hand.turn.x = swing.step(dt);
    }
  }

  // ---------------------------------------------------------------- the car on the hook

  const [trolley, rope, sling] = ['trolley', 'rope', 'sling'].map(hand), way = lineOf(act('trolley').way), from = { trolley: rest('trolley'), rope: rest('rope'), sling: rest('sling') };
  const long = from.trolley.y - UNDER - from.sling.y, there = run.at(3.2).yaw, swing = makeSwing({ period: 2.4, calm: .7 });
  let ride = null, stood = 0, back = 1, left = true, at = 0, hangs = long, twist = 0, fast = 0;

  /** Puts trolley, rope and sling where they are: so many meters along the cable, with so much rope, turned like the car. */
  function hang(dt) {
    way.at(at, a);
    const angle = swing.step(dt), off = Math.sin(angle) * hangs;
    trolley.by.subVectors(a, from.trolley);
    if (at < way.length - .6) trolley.turn.y = facing(a, way.at(at + .5, b));
    const x = -Math.sin(trolley.turn.y), z = -Math.cos(trolley.turn.y);                                  // along the cable
    b.set(a.x + x * off, a.y - UNDER - hangs * Math.cos(angle), a.z + z * off);
    rope.by.set(a.x - from.rope.x, a.y - UNDER - from.rope.y, a.z - from.rope.z); rope.tall = hangs;
    rope.turn.set(-angle * z, 0, angle * x);
    sling.by.subVectors(b, from.sling); sling.turn.y = twist;
    return b;
  }

  /** Where the eye of the sling is t seconds after somebody has been taken. start: where the car stood. */
  function carries(start) {
    const down = way.at(0, new T.Vector3()).y - UNDER - (start.y + EYE[1]), end = way.at(way.length, new T.Vector3()).y - UNDER - (ledge.y + EYE[1]);
    const turned = start.yaw + wrap(there - start.yaw), all = TAKES + LIFTS + RIDES + SETS;
    return (t, dt) => {
      if (t > all) return null;
      const comes = soft(t / TAKES), lifts = soft((t - TAKES) / LIFTS), goes = clamp((t - TAKES - LIFTS) / RIDES), sets = soft((t - TAKES - LIFTS - RIDES) / SETS), before = at;
      at = way.length * (goes < 1 ? mix(goes, soft(goes), .8) : 1);
      hangs = mix(mix(mix(long, down, comes), down - HIGH, lifts), end, sets);
      const speed = (at - before) / dt;
      swing.push((fast - speed) * .12); fast = speed;
      twist = mix(start.yaw, turned, soft(goes * 1.25 - .25));
      const eye = hang(dt), stands = t < TAKES;
      return { x: mix(start.x, eye.x, comes), y: stands ? start.y + EYE[1] : eye.y, z: mix(start.z, eye.z, comes), yaw: twist, stands };
    };
  }

  function begins() {
    if (ride || back < 1) return;
    play('ding', { at: hook, volume: 1.2 });
    left = false; stood = 0;
    if (calm) { drive.put(ledge.x, ledge.z, there, ledge.y); later(.2, tells); return; }
    const start = { x: car.x, y: car.y, z: car.z, yaw: car.yaw };
    at = fast = 0;
    ride = { t: 0 };
    if (!drive.hold(carries(start), { by: EYE, loose: .28, keeps: t => (t > TAKES + LIFTS + RIDES + SETS - LETS ? .3 : Infinity), ends: () => { ride = null; back = 0; } })) { ride = null; return; }
    later(TAKES - .1, () => play('latch', { at: hook, volume: .9 }));
    later(TAKES + LIFTS + .2, () => play('ratchet', { at: hook, volume: .4 }));
    later(TAKES + LIFTS + 1.6, tells);
    later(TAKES + LIFTS + RIDES + SETS, () => play('latch', { at: ledge, volume: .8 }));
    // from ahead and above, looking back down: below hang the wheels, and behind them lie the loop and its 52 strokes
    const eye = new T.Vector3(), seen = new T.Vector3();
    const along = t => at + mix(9, 5, soft(t / 11));
    chase.watch({
      // up there it comes down below the rail, which would hide the car from above
      at: t => { way.at(Math.min(along(t), way.length), eye); const over = Math.max(along(t) - way.length, 0); return [eye.x + 5.2 + over * .25, eye.y + mix(1.2, -1.4, soft((along(t) - way.length + 6) / 11)), eye.z - over * .55]; },
      look: () => { seen.set(car.x, car.y + 1.1, car.z); return [seen.x, seen.y, seen.z]; },
      lens: 52, comes: 2, goes: 1.4, seconds: TAKES + LIFTS + RIDES + SETS - .6,
    });
  }
  const tells = () => say('In winter, I snowboard in the mountains around Utah.', { aside: true });

  function lifts(dt) {
    const far = Math.hypot(car.x - hook.x, car.z - hook.z), stands = far < RING && Math.abs(car.speed) < SLOW && !car.carried && Math.abs(car.y - hook.y) < 1.5;
    if (far > 5) left = true;
    stood = stands && left ? stood + dt : 0;
    if (ride) { ride.t += dt; return; }
    if (back < 1) {                                    // the empty sling goes home
      back = Math.min(back + dt / BACK, 1);
      at = way.length * (1 - soft(back)); hangs = mix(hangs, long, 1 - Math.exp(-dt * 1.6)); twist *= 1 - Math.min(dt * 1.2, 1);
    } else if (stood > WAITS) { begins(); if (ride) return; }
    hang(dt);
  }

  // ---------------------------------------------------------------- the run

  const boarder = hand('boarder'), slope = lineOf(act('boarder').way), begin = rest('boarder');
  let board = -1, seen = false, easy = null, passed = 0, slides = null;
  function boards(dt) {
    const on = car.line === run, s = on ? car.s : 0;
    if (!seen && clock.s > BRIDGE - 2 && clock.s < BRIDGE + 20) { seen = true; board = 0; }
    if (on && s > 4.5 && s < 12 && board < 0) board = 0;
    if (board < 0) { boarder.size = 1; boarder.by.set(0, 0, 0); return; }
    const before = board;
    board += dt / BOARD * slope.length;
    if (on && board > 6) board = Math.max(board, Math.min(s + 4.5, slope.length));
    const d = Math.min(board, slope.length);
    slope.at(d, a); slope.at(Math.min(d + .8, slope.length), b);
    boarder.by.subVectors(a, begin);
    if (d < slope.length - .5) { boarder.turn.y = facing(a, b); boarder.turn.z = .34 * Math.sin(d * .37 + 1.2); }
    if (Math.floor(before / 2.2) !== Math.floor(board / 2.2) && d < slope.length) burst('powder', 3, a, { wide: .5, out: .8, up: .5 });
    if (board > slope.length + 30 && !sees(a, 1.5) && !on) { board = -1; boarder.turn.set(0, 0, 0); }
  }

  function runs() {
    const on = car.line === run && !ride && Math.abs(car.side) < 5, down = on && Math.cos(car.yaw - run.at(car.s).yaw) > .3;
    if (on && !easy) easy = drive.mood(EASY);
    if (!on && easy) { easy(); easy = null; }
    if (!on) { passed = 0; return; }
    if (down) while (passed < FLAGS.length && car.s > FLAGS[passed]) {
      const flag = run.at(FLAGS[passed], passed % 2 ? 1.5 : -1.5);
      if (Math.hypot(car.x - flag.x, car.z - flag.z) < NEAR + 1) play('ding', { at: flag, volume: .55, pitch: [.75, .84, .94, 1, 1.12][passed] });
      passed++;
    }
    if (down && !slides && !calm && car.speed > 4 && car.s > run.length - FOOT) stops();
  }

  /** At the foot the car turns across its way and stands, with its nose toward where the road goes on. */
  function stops() {
    const start = { x: car.x, y: car.y, z: car.z, yaw: car.yaw, pitch: car.pitch, vx: car.vx, vz: car.vz }, end = road.at(TO, LANE), full = wrap(end.yaw - start.yaw);
    slides = drive.hold((t, dt) => {
      const u = t / STOPS;
      if (u > 1) return null;
      // it leaves with the speed that it has, and arrives without any
      const u2 = u * u, u3 = u2 * u, p = 2 * u3 - 3 * u2 + 1, m = (u3 - 2 * u2 + u) * STOPS, q = 3 * u2 - 2 * u3, x = p * start.x + m * start.vx + q * end.x, z = p * start.z + m * start.vz + q * end.z;
      if (Math.floor(t * 14) !== Math.floor((t - dt) * 14)) burst('powder', Math.round(8 * (1 - u) + 1), { x, y: start.y + .2, z }, { wide: 1.5, out: 3.2 * (1 - u) + .4, up: 2.4 * (1 - u) + .4, vx: car.vx * .5, vz: car.vz * .5 });
      return { x, y: drive.floor.height(x, z, mix(start.y, end.y, u) + 1), z, yaw: start.yaw + full * soft(u * 1.15), pitch: start.pitch * (1 - soft(u)), roll: -.10 * Math.sign(full) * Math.sin(Math.PI * clamp(u * 1.2)), rolls: 0 };
    }, { loose: 0, stands: true, keeps: .25, ends: () => { later(1, () => { slides = null; }); } });
    if (slides) play('fump', { at: car, volume: 1 });
  }

  return {
    /** Somebody is on the hook. */
    get rides() { return !!ride; },
    tick(dt) { turn(dt); lifts(dt); boards(dt); runs(); },
    /** The bars of the chairs clap. */
    claps() { for (const [i, { swing }] of chairs.entries()) { swing.push(1.5 - 3 * i); later(i * .16, () => play('clack', { at: chairs[i].hand.by.clone().add(home), volume: .5, pitch: 1.15 })); } play('squeak', { at: hook, volume: .8, pitch: .7 }); },
    /** Somebody has touched the lift. If their car stands below it, it goes up at once. Otherwise there is only the bell. */
    calls() { if (Math.hypot(car.x - hook.x, car.z - hook.z) < RING + .6 && Math.abs(car.speed) < 1.5 && !car.carried) begins(); else if (!ride) { play('ding', { at: hook, volume: 1.2 }); swing.push(.5); } },
  };
}
