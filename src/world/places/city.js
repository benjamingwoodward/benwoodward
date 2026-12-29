import { location, distance as roadMeter } from '../route.js';
import { standOf } from '../../data/finds.ts';
const local = p => location(1206, p);
// The city, see art/chapters/places/city.py. It sleeps: only the first shop, the warehouse with the robot and one window high up in the large gable have a light on. The robot takes the parcel out of the
// trunk that passes below its hand and lays it on the belt, and wherever the parcel runs, the lamps go on: the week in the long hall, the tower, the stalls, and in the end the large shop, whose
// letters light up one after the other. What moves is in the model itself, see ../acts.js. Here is when it moves, the light, what one hears, and what answers.
//
// Everything follows one moment, `own`: seconds since the stop. Before the stop it does not follow the clock but the car, so that the hand is always above the trunk when the trunk is below the hand.
import { makeBookseller } from './bookseller.js';
import { makeBench } from './bench.js';
import * as T from 'three';
import { awakeAt } from '../look/pigment.js';

const RING = 'city', NIGHT = [roadMeter(1116), roadMeter(1144)], LATE = roadMeter(1216);                                          // the chapter, the road meters between which the lamps go out while everything is still a drawing, and one from which nobody sleeps any more
const OPENS = roadMeter(1185), NEARS = roadMeter(1187.6), BELOW = roadMeter(1193.2);    // road meters of the car: the trunk opens, the hand comes down, and the trunk is below it
const WAITS = -4.4, OVER = -3.4, GRIPS = -2.86, SHUTS = -2.2, HOLDS = -1.2;                      // moments in the keys of the arm: above the road, on its way down, it has the parcel, the trunk closes, it holds the parcel over the belt
const LIES = .6, ARRIVES = 6.6, AWAKE = 8.6;           // the parcel begins to run, is in the shop, and all lamps are on
const CATCHES = .3, REACH = 9;                         // seconds from the trunk into the claw, and meters from which the arm can take something
const [dx, , dz] = local([0,0,0]);
const EAST = dx - 5.4, SHOP = dx - 28.4, WEST = dx - 50, LEADS = 1.2, SWEEPS = 9.2, EDGE = 2.6;               // where the light begins, where it stands when the parcel is in the shop, and where it ends (x). Meters that it is ahead of the parcel, m/s over the front of the shop, and how soft its edge is
const WAVES = [2.8, 5.2], WEEK = 2.3, SOUTH = dz - 72.9;   // seconds in which the arm waves. How long a week takes when somebody touches it, and the line behind which it lies
const HEARS = 60, NEAR = 30;                           // meters from which the horn is heard
/** The seven windows from Monday to Sunday (x), and the steps of a scale. The eighth step is the shop. */
const DAYS = [-7.8, -10.2, -12.5, -14.9, -17.3, -19.6, -22].map(x => x + dx), SCALE = [0, 2, 4, 5, 7, 9, 11].map(step => 2 ** (step / 12));
/** Rows of lamps that one hears going on: x, how high, z. */
const ROWS = [[-6.4, 37, -60], [-13.5, 40, -63], [-17.2, 35, -60], [-22, 36, -58], [-26, 36, -72], [-31, 36, -61.5], [-38, 36, -47]].map(local);
/** What the arm and the parcel sound like: moment, what, where, how loud, how high. */
const MOMENT = [[-3.3, 'servo', 'arm_wrist', 1.2, .9], [-2.86, 'claw', 'held', .9], [-2.7, 'servo', 'arm_base', 1.1, .8], [-1.9, 'servo', 'arm_wrist', .7, 1.1], [.22, 'servo', 'arm_wrist', 1, .85], [.55, 'claw', 'first', .6, 1.2], [.6, 'parcel', 'first', .7, 1],
  [.62, 'rollers', 'first', 1], [.8, 'servo', 'arm_wrist', .7, 1], [2.8, 'servo', 'arm_base', .7, 1.2], [3.3, 'servo', 'arm_base', .7, 1.3], [3.9, 'servo', 'arm_base', .7, 1.2], [6.62, 'parcel', 'first', .6, 1.1], [6.9, 'storefront', 'letters', 1]];
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t), hump = u => Math.sin(Math.PI * clamp(u)), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function create(world) {
  const { car, road, place, play, look, calm, cue, clock, hand, parcel } = world;
  const bookseller = makeBookseller(world), bench = makeBench(world);
  const { nodes, lamps, entry } = place, since = clock.since(RING, 'ring', true), point = new T.Vector3(), turned = new T.Quaternion();
  const arm = ['arm_base', 'arm_lower', 'arm_upper', 'arm_wrist'].map(id => hand(id)), hands = Object.fromEntries(['held', 'first', 'stream', 'minute'].map(id => [id, hand(id)]));
  const spots = { letters: new T.Vector3(...local([-30.6, 40.4, -61.4])), window: new T.Vector3(...local([-29.6, 36.4, -60.6])), week: new T.Vector3(...local([-14.9, 35, -73.6])) };
  const at = name => spots[name] ?? point.setFromMatrixPosition(nodes[name].matrixWorld).clone(), burst = calm ? () => {} : (...how) => look.burst?.(...how);
  const rest = nodes.held.position.clone(), hangs = new T.Vector3(), runs = { x: EAST, y: 36, z: dz - 60 };

  // ---------------------------------------------------------------- the parcel, from the trunk into the claw and onto the belt

  let own = WAITS, takes = -1;                         // takes: seconds since the hand has the parcel out of this trunk, or -1
  const onRoad = () => (car.line === road ? car.s : clock.s);
  /** On the way to the ring. Whoever comes without a parcel sees that the robot has taken one from the shelf. */
  function comes(dt) {
    const s = onRoad();
    if (takes >= 0) { takes += dt; if (own < SHUTS && own + dt >= SHUTS) parcel.close(); return Math.min(own + dt, HOLDS); }
    if (parcel.state !== 'rides') return HOLDS;
    if (s >= OPENS && s < BELOW) parcel.open();
    if (s < BELOW) return s < NEARS ? WAITS : mix(OVER, GRIPS, (s - NEARS) / (BELOW - NEARS));
    parcel.give();
    if (away(car, at('arm_wrist')) > REACH) { parcel.close(); return HOLDS; }
    takes = 0;
    return GRIPS + .001;
  }
  /** After the stop it hurries a little, if the car has been faster than the arm. */
  function goes(dt, t) {
    if (parcel.state === 'rides') { parcel.give(); parcel.close(); }                                // the car has come from quite another place
    if (own < SHUTS && own + dt >= SHUTS) parcel.close();
    if (takes >= 0) takes += dt;
    return t - own > 4 || own > t ? t : Math.min(t, own + dt * (t - own > .3 ? 2.2 : 1.15));
  }
  /** It comes out of the trunk, wherever that is, and is in the claw a moment later. */
  function hang() {
    const { held } = hands, u = takes < 0 ? 1 : clamp(takes / CATCHES);
    held.by.set(0, 0, 0); held.size = 1;
    if (u === 1) return;
    const { parent } = nodes.held, { x, y, z } = parcel.mouth;
    hangs.copy(rest).applyMatrix4(parent.matrixWorld);
    // Clear the tailgate by half a parcel before lifting it into the claw.
    held.by.set(x + .3 * Math.sin(car.yaw), y + .4, z + .3 * Math.cos(car.yaw))
      .sub(hangs).applyQuaternion(parent.getWorldQuaternion(turned).invert()).multiplyScalar(1 - smooth(u));
    held.size = mix(parcel.size, 1, smooth(u));
  }

  // ---------------------------------------------------------------- the light

  let line = WEST, depth = 0, slept = false, north = dz - 41, shown = '', flash = null;
  const plain = lamps.filter(({ node }) => node === 'static' || !entry.nodes[node]?.moves);
  const awake = p => awakeAt({ x: line, y: EDGE, z: depth, w: north }, p);
  const far = t => (t < LIES ? EAST : t < ARRIVES ? Math.max(Math.min(EAST, at('first').x - LEADS), SHOP) : Math.max(SHOP - (t - ARRIVES) * SWEEPS, WEST));

  let week = null;                                     // seconds since somebody has touched the week
  function lights(dt) {
    const s = onRoad(), t = since(), before = line;
    if (t < 0) slept = s < LATE;                       // whoever comes from the other side finds everything awake
    depth = slept && (calm ? t < 0 : own < AWAKE) ? smooth(clamp((s - NIGHT[0]) / (NIGHT[1] - NIGHT[0]))) : 0; north = dz - 41;
    line = !depth ? WEST : calm ? EAST : far(own);
    if (week !== null) {                               // the week goes dark, and the seven days come one after the other
      week += dt;
      if (week > WEEK || depth) { week = null; hands.minute.time = null; }
      else { depth = smooth(clamp(week / .18)); north = SOUTH; line = mix(EAST, WEST, clamp((week - .35) / (WEEK - .4)) ** 1.6); hands.minute.time = 2.4 + 3 * clamp((week - .3) / 1.3); }
    }
    look.wake(line, depth, EDGE, north);
    if (line < before && before <= EAST + .01 && !calm) {
      DAYS.forEach((x, i) => { if (line - 1 < x && before - 1 >= x) play('weekday', { at: { x, y: 35, z: dz - 73.6 }, pitch: SCALE[i], volume: week === null ? 1 : .8 }); });
      if (week === null) for (const [x, y, z] of ROWS) if (line - 1 < x && before - 1 >= x) play('relay', { at: { x, y, z }, volume: .8 });
    }
    const now = `${line.toFixed(1)} ${depth.toFixed(2)} ${north} ${flash ? flash.much.toFixed(2) : 0}`;
    if (now === shown) return;
    shown = now;
    for (const lamp of plain) lamp.level = awake(lamp.p) * (flash?.lamps.includes(lamp) ? 1 + flash.much : 1);
  }

  // ---------------------------------------------------------------- answers

  const answers = new Map(), soon = [], later = (seconds, run) => soon.push({ seconds, run });
  const reply = (id, seconds, run) => { if (answers.has(id)) return false; answers.set(id, { seconds, t: 0, run }); return true; };
  const around = (p, r) => plain.filter(lamp => lamp.p.distanceTo(p) < r), shopLamps = around(spots.window, 5), signLamps = around(spots.letters, 5);
  const flares = (lamps, u, most) => { flash = u < 1 ? { lamps, much: most * hump(u) } : null; };

  let wave = null;
  /** The robot looks after the car and waves. */
  const waves = () => (own > HOLDS && own < WAVES[1] ? false : reply('robot', WAVES[1] - WAVES[0], u => { wave = u < 1 && !calm ? mix(...WAVES, u) : null; })) && [0, .5, 1.1].forEach((late, i) => later(late, () => play('servo', { at: at('arm_wrist'), volume: 1, pitch: 1.2 + .1 * i })));
  /** The week once more: what took that long is over in a moment. */
  const again = () => { if (own < AWAKE || week !== null || calm) return; week = 0; play('relay', { at: spots.week, volume: 1.1, pitch: .8 }); };
  /** Somebody comes into the shop: the bell, the light, and one more parcel jumps onto the belt. */
  const sells = () => own > AWAKE && reply('shop', .9, u => { flares(shopLamps, u, 1.3); hands.stream.at.y = .3 * Math.abs(Math.sin(u * 2 * Math.PI)) * (1 - u); }) && (play('ding', { at: spots.window }), later(.3, () => play('parcel', { at: spots.window, volume: .7, pitch: 1.2 })));
  const shines = () => own > AWAKE && reply('sign', 1.4, u => flares(signLamps, u, 1.6)) && [0, 4, 7].forEach((step, i) => later(i * .09, () => play('weekday', { at: spots.letters, pitch: 2 ** (step / 12), volume: .8 })));

  if (calm) cue(RING, 0, () => { if (parcel.state === 'rides') parcel.give(); play('storefront', { at: spots.letters, volume: .7 }); });

  return {
    tick(dt) {
      bookseller.tick(dt);
      bench(dt);
      const t = since(), before = own;
      if (calm) own = t < 0 ? WAITS : AWAKE + 1;
      else {
        if (t < 0 && own > HOLDS) { own = HOLDS; takes = -1; }                                        // the map has taken somebody back
        own = t < 0 ? comes(dt) : goes(dt, t);
        const led = t < 0 || own < t - .02;
        for (const part of arm) part.time = wave ?? (led ? own : null);
        for (const id of ['held', 'first', 'stream', 'minute']) if (id !== 'minute' || week === null) hands[id].time = led ? own : null;
        hang();
        if (own > before && own - before < .5) for (const [late, name, where, volume, pitch] of MOMENT) if (before < late && own >= late) play(name, { at: name === 'rollers' ? runs : at(where), volume, pitch });
        if (own > LIES && own < ARRIVES + .2) Object.assign(runs, at('first'));
        if (before < 7 && own >= 7 && own - before < .5) burst('spark', 14, spots.letters, { wide: 4, out: 1.2, up: 1.4, colors: ['#ffd98a', '#fff3c8', '#f4a24a'] });
      }
      lights(dt);
      for (const [id, one] of answers) { one.t += dt; const u = Math.min(1, one.t / one.seconds); one.run(u); if (u === 1) answers.delete(id); }
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
    },
    leave() { if (onRoad() < NIGHT[0] || onRoad() > LATE) { look.wake(WEST, 0); shown = ''; } takes = -1; },
    /** The horn. The robot waves, and whoever is behind the windows switches the lamps of the letters on and off. */
    honk(distance, answered) {
      if (answered || away(car, spots.week) > HEARS) return false;
      const near = away(car, at('arm_base')) < HEARS; if (near) waves();
      if (away(car, spots.letters) < NEAR) later(.35, shines);
      return near;
    },
    touch: { arm_: waves, held: waves, minute: again },
    things: [bookseller.thing, ...[-9, -14.9, -20.8].map(x => ({ at: new T.Vector3(...local([x, 34.8, -74.2])), r: 2.9, touch: again })), { at: spots.window, r: 3.2, touch: sells }, { at: spots.letters, r: 2.6, touch: shines }],
    stands: [
      standOf('laboratory', calm),
      { at: new T.Vector3(...local([-28.4, 33.4, -66.4])), r: 4.6, after: 2.6, view: { eye: local([-24.4, 35.5, -68.3]), look: local([-30.3, 36.5, -60.6]), lens: 48, tall: { eye: local([-24.6, 35.7, -69.4]), look: local([-30.2, 37, -61]), lens: 44 } } },         // the window full of shops
    ],
  };
}
