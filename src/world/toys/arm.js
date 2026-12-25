// Whoever comes too close to the robot arm at the workshop is picked up like a toy in a claw machine. The arm shakes the car like a present, takes it for a ride or twirls it,
// and then it throws it on along the road, or puts it down and pats its roof. Who is too fast for it, or stays on the road, only gets the pat, and so does who prefers less motion.
// Visitors who let the car drive by itself would never come close enough. So the arm beckons, and once in every visit the car cannot resist.
import * as T from 'three';
import { smooth, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { clamp, makeWay, mix } from './moves.js';

const DEGREE = Math.PI / 180;
const REACH = 5.35, NEAREST = 2.1, SLIPS = .7;         // meters from its foot to a car that it can take, and how much further that may have rolled until the claw is there
const CALLS = 17;                                      // meters: from here on it waits for the car with an empty claw, and beckons
const GRABS = .62;                                     // seconds until the claw is around the car
const SLOW = 5.5;                                      // m/s. Faster ones get away with a pat on the roof
const TEMPTS = { s: 92.5, side: -3.8, slow: 1.5 };      // where a car that drives by itself comes close to it, see tempt in ../auto.js
const ABOVE = .28, BEHIND = .35;                       // meters: where the claw holds the car, above its wheels and behind its middle
const WIDE = 40 * DEGREE, HALF = .95;                  // how wide the claw opens, and half the width of the car
const OUT = 3.25, HIGH = 5.12;                         // meters from its foot and above it: the wrist, when the car hangs as high as it gets
const LANDS = 104.5, FLIES = 1.25;                     // the road meter where it throws the car, and the seconds in the air
const SHOWN = 1.6, ASKS = .7, STILL = 4;               // seconds: so long nobody can hurry it. Then a pedal that is pressed so long means "go on", and it does. A pedal that was pressed before the claw came counts so many times less
const TIRED = 7, WINKS = 2.5;                          // seconds until it plays again after a throw, and until the next pat after a pat. Whoever comes closer then is taken at once
const ROOF = [0, 1.9, .1], HAND = 3.72, STRETCH = 8.9, WRIST = 3.2;                          // meters: where it pats the car, how long its closed claw is, how far it reaches when it stretches that out, and how far away its wrist is then
const ROLLS = .5, STROLLS = 3, PASSES = -.12;          // m/s: a car that moves, and one that is slow enough for two pats. PASSES: it will not come much closer, as the cosine between its way and the direction away from the arm
const PATS = [[0, 1.5], [.26, .5], [.36, 0], [.5, .55], [.62, 0], [.95, 1.7]];         // seconds, and meters between its claw and the roof
const HELLO = { out: 2.3, up: 3.1, leans: 168 * DEGREE, waves: 27 * DEGREE, pace: 1.9 };   // it waves: where its wrist is then, in meters from its foot and above it, how far its hand is up (180 degrees is straight up), how far it goes to each side, and how often per second
const WAVES = 1.95, SNAPS = [[0, 0], [.4, .62], [1.55, .62], [1.68, .05], [1.8, .62], [1.93, .05], [2.05, .5], [2.2, .5]];   // for so many seconds it waves, and then it snaps twice: seconds, and how wide the fingers are open
const SIGN = { x: 55.7, z: 2.2 };                      // a board beside the road, before the car gets there

/** How far the fingers are open when they touch the sides of something so wide: half its width in meters. */
const around = half => Math.asin((half - .16) / 2.02) - .144;

/**
 * What it does with the car, one after the other for whoever comes back. The numbers say where its wrist is, seen from its foot: side in radians (0 is east, where the road is, and
 * π/2 north), out and up in meters, and how the car is turned: turn (around itself, 0 is across the arm with its nose to the north), pitch, roll. The first moment is the lift.
 */
const ACTS = [
  // It shakes the car like a present, and wonders what is inside.
  { ways: [{ t: 1.05, side: -.1, up: HIGH }, { t: 1.17, up: HIGH - .5, roll: .16 }, { t: 1.32, up: HIGH, roll: -.18 }, { t: 1.47, up: HIGH - .5, roll: .2 }, { t: 1.62, up: HIGH, roll: -.2 }, { t: 1.77, up: HIGH - .5, roll: .16 },
    { t: 1.95, up: HIGH, roll: 0 }, { t: 2.2, turn: .5, roll: .22 }, { t: 2.5, turn: .5, roll: .22 }], rattles: [1.1, 1.85], throws: { flip: { roll: -1 } } },
  // Once around the yard and back.
  { ways: [{ t: 1.05, side: 0, up: HIGH }, { t: 1.95, side: -2.2, up: HIGH - .3, roll: -.42 }, { t: 2.15, side: -2.25, roll: 0 }, { t: 3.05, side: 1, up: HIGH - .3, roll: -.45 }, { t: 3.3, side: 1.1, roll: 0 }], throws: { flip: { pitch: 1 } } },
  // It twirls the car on its wrist, and then it is very kind.
  { ways: [{ t: 1.05, side: .1, up: HIGH }, { t: 1.2, turn: -.4 }, { t: 2.7, turn: 6 * Math.PI, roll: .05 }, { t: 3.1, turn: 6 * Math.PI, roll: 0 }], pats: true },
];

export function create(world) {
  const { car, road, ground, solids, place, drive, watch, play, look, shake, begin, found, calm } = world;
  const at = new T.Vector3(), turned = new T.Quaternion(), goal = new T.Vector3(), other = new T.Quaternion(), about = new T.Quaternion(), euler = new T.Euler(0, 0, 0, 'YXZ');
  const UP = new T.Vector3(0, 1, 0), eye = [makeSoft(), makeSoft(), makeSoft()];
  let arm = null, from = null, phase = null, time = 0, over = null, back = null, flipped = false, count = 0, tired = 0, winks = 0, act = null, way = null, rattled = 0, squeaks = false, wants = false, snapped = 0, pats = 0, passes = false, faces = 0;
  let held = 0, ends = 0, asks = 0, lets = false, hurries = false;                                // seconds that it has the car, and when it is over. asks: for how long somebody has pressed a pedal. lets: they have let go of it once                    // faces: how its claw is turned, seen along the arm

  const { x: footX, z: footZ } = { x: 52.7, z: -3.45 };
  const claw = new T.Vector3(), reachable = [{ at: claw, r: 1.5, stays: true, first: true, touch: greet }];
  const go = next => { phase = next; time = 0; };
  /** How the claw is turned when it holds the car. flipped: the other way around, because that was closer. */
  const onCar = to => to.setFromEuler(euler.set(car.pitch, car.yaw, car.roll)).multiply(about.setFromAxisAngle(UP, flipped ? Math.PI : 0));
  /** Where its wrist is then, seen from the middle of the car. */
  const wrist = () => { const { grip } = arm, s = flipped ? -1 : 1; return [-grip.x * s, ABOVE - grip.y, BEHIND - grip.z * s]; };
  const sideOf = ({ x, z }) => Math.atan2(footZ - z, x - footX);

  // A board beside the road warns everybody, and invites them.
  world.bring('toys_arm', { sign: 1 }).then(({ sign: [sign] }) => {
    const { x, z } = SIGN, y = ground.height(x, z);
    sign.position.set(x, y - .05, z);
    sign.rotation.y = .22;
    sign.visible = true;
    solids.add({ at: [x, y, z], w: .9, d: 0, h: 1.9 });
  });

  /** It is over: the arm goes back to its crates. */
  function end() {
    back?.();
    over?.();
    arm?.back();
    back = over = phase = null;
    tired = TIRED;
  }

  /** It takes the car, or at least it tries to. */
  function grab() {
    over = begin(end, true);
    if (!over) return;
    world.wear('whole', new T.Object3D())();          // whoever rides on the car jumps off in time
    from = arm.lend();
    flipped = Math.abs(wrap(car.yaw - euler.setFromQuaternion(from.turned).y)) > Math.PI / 2;
    go('comes');
    play('servo', { at: goal.set(footX, arm.foot.y + 3, footZ), pitch: .5, volume: 1 });
  }

  function goAlong(moments) {
    way = makeWay(moments);
    ends = moments.at(-1).t;
  }

  /** How it ends, from this moment on: it swings the car back and throws it along the road, or it puts it down there. */
  function ending({ t, side, turn }) {
    if (act.throws) {
      const back = t + Math.max(.55, Math.abs(side + 1.15) / 4.1);
      return [{ t: back, side: -1.15, out: OUT, up: HIGH - .35, turn: 0, pitch: -.5, roll: 0 }, { t: back + .75, side: .02, up: HIGH - .1, turn: 0, pitch: .55, goes: true }];
    }
    const p = road.at(94, -2.75), full = 2 * Math.PI * Math.ceil(turn / 2 / Math.PI - .01);
    return [{ t: t + 1.3, side: sideOf(p), out: Math.hypot(p.x - footX, p.z - footZ), up: p.y + wrist()[1] - arm.foot.y + .03, turn: full + p.yaw - sideOf(p), roll: 0 }];
  }

  /** Does the visitor want to go on? Then they get what comes last at once. dt: seconds */
  function listen(dt) {
    const { gas, brake } = world.hands, presses = gas > .3 || brake > .3;
    lets ||= !presses;
    if (asks < ASKS) asks = presses ? asks + dt / (lets ? 1 : STILL) : 0;
    if (hurries || asks < ASKS || held < SHOWN) return;
    hurries = true;
    const now = { ...way(held), t: held }, last = ending(now);
    if (last.at(-1).t < ends) goAlong([now, ...last]);
  }

  /** The claw is around the car, and closes. From here on the arm goes its way, and the car with it. */
  function take() {
    const by = wrist(), p = drive.point(by), side = sideOf(p), out = Math.hypot(p.x - footX, p.z - footZ), up = p.y - arm.foot.y, vx = car.vx ?? 0, vz = car.vz ?? 0;
    act = ACTS[count % ACTS.length];
    count++;
    wants = lets = hurries = false;
    asks = held = 0;
    const first = act.ways[0], along = side + (Math.abs(wrap(car.yaw - side)) > Math.PI / 2 ? Math.PI : 0);                       // across the arm, whichever way around is closer
    const starts = { t: 0, side, out, up, turn: wrap(car.yaw - side), pitch: 0, roll: 0 }, lies = wrap(along - side);
    const before = { t: .22, side, out, up: up - .02 }, moments = [starts, before, { out: OUT, turn: lies, ...first }, ...act.ways.slice(1)], { t } = moments.at(-1);
    goAlong([...moments, ...ending({ ...makeWay(moments)(t), t })]);
    drive.hold(t => {
      if (t > ends) return null;
      const now = way(held = t), slides = .14 * (1 - Math.exp(-t / .14)) * (1 - smooth(.25, .9, t));                               // it does not stop dead
      return { x: footX + Math.cos(now.side) * now.out + vx * slides, y: arm.foot.y + now.up, z: footZ - Math.sin(now.side) * now.out + vz * slides, yaw: now.side + now.turn, pitch: now.pitch, roll: now.roll };
    }, { by, loose: .25, keeps: Infinity, ends: how => (how === 'dropped' ? letGo() : end()) });
    play('claw', { at: goal, pitch: .7 });
    play('parcel', { at: goal, pitch: .6 });
    world.later(.2, () => play('slideup', { at: car }));
    if (act.pats) for (let t = 1.2; t < 2.6; t += .3) world.later(t, () => play('ratchet', { at: car, pitch: 1.5 + t * .3, volume: .6 }));
    shake(.35);
    look.burst?.('dust', 10, { x: car.x, y: car.y + .2, z: car.z }, { wide: 1.4, out: 2, up: 1 });
    // The camera stands on the other side of the road, and sees everything: the arm, and where the car flies.
    eye.forEach((one, i) => one.set([car.x, car.y + 1.6, car.z][i]));
    let then = 0;
    back = watch({ at: [66.5, 5, -9.5], look: t => {
      const dt = Math.min(t - then, .1), flies = phase !== 'holds', [middle, ahead] = flies ? [.92, .3] : [.55, 0];       // once the car flies, the camera looks where it will be, or it would lose it at the edge of a narrow picture
      then = t;
      return eye.map((one, i) => one.follow(mix([54, 4.6, -4][i], [car.x + (car.vx ?? 0) * ahead, car.y + 1, car.z + (car.vz ?? 0) * ahead][i], middle), .35, dt));
    }, lens: 38, comes: 1, dips: .38, seconds: 12 });          // it dips to pass in front of the mast with the windsock
    go('holds');
  }

  function letGo() {
    const by = wrist();
    if (act.throws) {
      const { x, y, z, yaw } = road.at(LANDS);
      drive.send({ x, y: y + .1, z, yaw }, FLIES);
      drive.flip({ ...act.throws.flip, seconds: FLIES * .86 });
      play('claw', { at: goal, pitch: .9 });
      play('whoosh', { at: goal });
    }
    from = { at: at.clone(), turned: turned.clone(), fingers: around(HALF) };
    go('lets go');
  }

  /** It pats the roof of the car. fast: only once, because the car is gone in a moment. */
  function pat(fast) {
    from = arm.lend();
    faces = euler.setFromQuaternion(from.turned).y - sideOf(from.at);
    passes = fast;
    pats = 0;
    go('pats');
    play('servo', { at: goal.set(footX, arm.foot.y + 3, footZ), pitch: .8, volume: .7 });
  }

  /** Somebody has touched its claw. It turns to them and waves, and the next car that drives by itself is taken once more. */
  function greet() {
    wants = true;
    if (calm) { arm.poke(); return; }
    from = arm.lend();
    faces = euler.setFromQuaternion(from.turned).y - sideOf(from.at);
    snapped = 0;
    go('greets');
    play('servo', { at: goal.set(footX, arm.foot.y + 3, footZ), pitch: .9, volume: .8 });
  }

  /** Turns the claw like a hand in this direction. leans: 0 is down, a quarter turn points there, half a turn is up. waves: how far it goes to its side. t: 0 to 1 on the way there. */
  function turnHand(side, leans, waves, t) {
    other.setFromAxisAngle(UP, side + faces).premultiply(about.setFromAxisAngle(goal.set(Math.sin(side), 0, Math.cos(side)), leans));
    turned.copy(from.turned).slerp(other.premultiply(about.setFromAxisAngle(goal.set(Math.cos(side), 0, -Math.sin(side)), waves)), t);
  }

  /** Its claw is so many meters above the roof, `t` seconds after the pat has begun. */
  const above = t => { const i = Math.max(PATS.findIndex(([when]) => when > t), 1), [[t0, y0], [t1, y1]] = [PATS[i - 1], PATS[i]]; return mix(y0, y1, smooth(t0, t1, t)); };

  /** Is there something to do for it? distance: meters between its foot and the car. */
  function lookAround(distance) {
    if (!arm.expect() || tired || distance < NEAREST) return;
    const { rides, free, here } = world, { vx = 0, vz = 0 } = car, speed = Math.abs(car.speed), fast = speed > SLOW, gentle = calm || car.size > 1.1;
    const leaves = speed > ROLLS && (car.x - footX) * vx + (car.z - footZ) * vz > PASSES * speed * distance;                       // it drives by without coming closer
    const near = Math.hypot(car.x + vx * GRABS - footX, car.z + vz * GRABS - footZ) < REACH;                                      // when the claw is there, the car will be further along
    if (rides && (!count || wants) && !gentle) {
      world.tempt(TEMPTS);
      if (near && here.s > TEMPTS.s - 1) grab();
    } else if (free && near && !fast && !gentle) grab();
    else if (!winks && (rides || free) && distance < STRETCH && (fast || gentle || rides || leaves)) pat(fast || leaves && speed > STROLLS);
  }

  return {
    at: { x: footX, z: footZ }, r: 26,
    /** Its claw. Whoever touches it at the view of the workshop gets what they ask for. */
    get things() { return arm && !phase ? (arm.claw(claw), reachable) : []; },
    tick(dt, distance) {
      arm ??= place('shed')?.life.arm;
      if (!arm) return;
      time += dt;
      tired = Math.max(tired - dt, 0);
      winks = Math.max(winks - dt, 0);
      if (!phase) {
        if (distance < CALLS) lookAround(distance);
      } else if (phase === 'pats') {
        // The claw is stretched out like a hand, and comes down on the roof. The further away the car is, the flatter it lies.
        const t = time - (passes ? -.1 : .35), p = drive.point(ROOF), side = sideOf(p), leans = Math.asin(clamp((Math.hypot(p.x - footX, p.z - footZ) - WRIST) / HAND, .1, .96));
        turnHand(side, leans, 0, smooth(0, passes ? .3 : .5, time));
        goal.set(arm.grip.x, -HAND, arm.grip.z).applyQuaternion(turned).negate().add(p);
        goal.y += above(t);
        at.lerpVectors(from.at, goal, smooth(0, passes ? .26 : .6, time));
        arm.bring(at, turned, mix(from.fingers, 0, smooth(0, .25, time)));
        if (pats < (passes ? 1 : 2) && t > PATS[pats ? 4 : 2][0]) {
          pats++;
          if (Math.hypot(p.x - footX, p.z - footZ) < STRETCH + .4) {
            drive.push({ y: 1.3 });
            play('parcel', { at: p, pitch: .75 });
            shake(.2);
          }
        }
        if (t < PATS.at(-1)[0] && Math.hypot(p.x - footX, p.z - footZ) < STRETCH + 1) return;
        const holds = !!over;                          // it has put the car down before
        end();
        if (!holds) { tired = 0; winks = WINKS; }
        found('pat');
      } else if (phase === 'greets') {
        const { x, z } = world.stage.camera.position, side = arm.inReach(Math.atan2(footZ - z, x - footX)), t = smooth(0, .45, time), i = Math.max(SNAPS.findIndex(([when]) => when > time), 1), [[t0, w0], [t1, w1]] = [SNAPS[i - 1], SNAPS[i]];
        const waves = Math.sin((time - .3) * HELLO.pace * 2 * Math.PI) * smooth(.3, .5, time) * (1 - smooth(WAVES - .5, WAVES - .3, time));
        turnHand(side, HELLO.leans, HELLO.waves * waves, t);
        goal.set(footX + Math.cos(side) * HELLO.out - Math.sin(side) * .3 * waves, arm.foot.y + HELLO.up, footZ - Math.sin(side) * HELLO.out - Math.cos(side) * .3 * waves);
        arm.bring(at.lerpVectors(from.at, goal, t), turned, WIDE * mix(w0, w1, smooth(t0, t1, time)));
        if (snapped < 2 && time > SNAPS[snapped ? 5 : 3][0]) { snapped++; play('claw', { at, pitch: 1.15 }); }
        if (time > SNAPS.at(-1)[0]) { arm.back(); phase = null; }
      } else if (phase === 'comes') {
        const p = drive.point(wrist()), t = smooth(0, GRABS * .9, time);
        goal.set(p.x, p.y + 1.7 * (1 - smooth(GRABS * .45, GRABS, time)), p.z);
        at.lerpVectors(from.at, goal, t);
        turned.copy(from.turned).slerp(onCar(other), t);
        arm.bring(at, turned, mix(from.fingers, WIDE, smooth(0, GRABS / 2, time)));
        if (time < GRABS) return;
        if (Math.hypot(p.x - footX, p.z - footZ) < REACH + SLIPS) take(); else { play('claw', { at: goal }); end(); }
      } else if (phase === 'holds') {
        listen(dt);
        const p = drive.point(wrist()), [begins, stops] = act.rattles ?? [0, 0], rattles = time > begins && time < stops;
        arm.bring(at.set(p.x, p.y, p.z), onCar(turned), mix(WIDE, around(HALF * car.size), smooth(0, .16, time)));
        if (rattles) {
          if ((rattled -= dt) < 0) { rattled = .15; play(squeaks ? 'squeak' : 'clack', { at: p, pitch: squeaks ? .8 : 1.1, volume: .8 }); squeaks = !squeaks; look.burst?.('leaf', 5, { x: car.x, y: car.y + .4, z: car.z }, { wide: 1, out: 1.5, up: .5 }); }
        }
      } else if (phase === 'lets go') {
        // The claw opens, swings on a little, and looks after the car.
        const t = clamp(time / .9), swings = smooth(0, .5, time), side = sideOf(from.at) + .5 * swings * (act.throws ? 1 : 0), out = Math.hypot(from.at.x - footX, from.at.z - footZ);
        at.set(footX + Math.cos(side) * mix(out, 3, swings), from.at.y + (act.throws ? .1 : 1.3) * swings, footZ - Math.sin(side) * mix(out, 3, swings));
        turned.copy(from.turned).slerp(other.setFromAxisAngle(UP, euler.setFromQuaternion(from.turned).y), smooth(.1, .7, time));
        arm.bring(at, turned, mix(from.fingers, WIDE, smooth(0, .1, time)) * (1 - smooth(.6, .9, time)));
        if (act.pats) { if (time > .7) pat(false); return; }
        if (time > .5 && !car.air || time > 2.4) { play('boing', { at: car, pitch: .8 }); end(); found('arm'); }
      }
    },
    rest() { if (phase) end(); tired = winks = 0; },
  };
}
