import { distance, location } from '../route.js';
// The robot arm has just got up from its drawing, and drawn the car. Now it wants to know whether the drawing is right. It lays its pencil down and holds the open claw over the left lane. Whoever
// stops below it is picked up like a toy, turned to both sides, compared, and put back onto the road with a pat on the roof. Whoever wants to drive on presses a pedal, and is down again at once.
// Those who prefer less motion only get the pat.
//
// How it moves is worked out here, from where the claw has to be to the angles of its joints. All of them turn around the same axis, so seen from the side it is a triangle.
import * as T from 'three';
import { smooth, wrap } from '../places/motion.js';

const clamp = (v, low = 0, high = 1) => Math.min(Math.max(v, low), high), mix = (a, b, t) => a + (b - a) * t;
const DEGREE = Math.PI / 180, UP = new T.Vector3(0, 1, 0), RIGHT = new T.Vector3(1, 0, 0), JOINTS = ['yaw', 'lower', 'upper', 'wrist', 'turn', 'open'];
const WHEELS = 5.72, TIPS = 5.34;                      // meters below its wrist: where the wheels of a car are that it holds, and where the tips of the closed claw are
const OPEN = 23 * DEGREE, HOLDS = 7.5 * DEGREE, SHUT = -13 * DEGREE;                          // how far its fingers are turned outward: open, around the car, and closed for a pat
const CALL = { s: distance(177.4), side: -2.05, up: 1.1 };       // where the claw waits, in road meters, meters to the right of the middle, and above where it would hold a car
const NEAR = 17, LEAVES = 34;                          // meters between its foot and the car: here it begins to wait, and from here on it goes back to rest
const BELOW = 1.25, SLOW = .9, TURNED = .7, WAITS = .45;                                      // it takes a car that is so close below the claw, so slow and so straight, for so many seconds
const HIGH = { far: 4.1, up: 8.0, lean: -22 * DEGREE };                                       // where it holds the car up: meters from its foot, on the island, and how far its hand leans out, so that the car comes higher
const LIFTS = [.2, 1.8], LOOKS = [2, 2.9, 4, 4.7], TURNS = 32 * DEGREE, NODS = [4.75, 5.6]; // seconds since it has the car: up, a look at its right side and its left one, and a nod: right
const LANDS = { ahead: 1.2, side: -1.35, seconds: 1.5, hurry: .95 }, SHOWN = .9;              // where it puts the car, from where it has taken it, and in how many seconds. For the first SHOWN seconds nobody can hurry it
const TIRED = 9;                                       // seconds until it wants to play again

/** From the far side of the road: the car in the claw, and behind it the sheet with its drawing. */
const SEAT = {
  wide: { at: [-19.6, 12.6, -95], look: [-14.2, 9.5, -108.6], lens: 39 },
  tall: { at: [-18.2, 13.2, -93], look: [-13.2, 11.2, -108.4], lens: 33 },
};

for (const pose of Object.values(SEAT)) {
  pose.at = location(174, pose.at);
  pose.look = location(174, pose.look);
}

/** world: see yard.js. began(): seconds since the drawing has got up, below 0 before that. */
export function makeArm({ car, drive, road, chase, stage, place, play, calm, hands, hand, note, began, done }) {
  const { nodes, entry } = place, restOf = name => nodes[name].userData.rest, from = (name, parent) => new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(restOf(parent)).invert().multiply(restOf(name)));
  const foot = new T.Vector3().setFromMatrixPosition(restOf('arm_turn')), stands = new T.Euler().setFromRotationMatrix(restOf('arm_turn'), 'YXZ').y;
  const mast = from('arm_upper', 'arm_lower'), boom = from('arm_wrist', 'arm_upper'), claw = from('claw_l', 'arm_wrist').add(from('claw_r', 'arm_wrist')).multiplyScalar(.5);
  const A = mast.y, B = Math.hypot(boom.y, boom.z), BENT = Math.atan2(-boom.z, boom.y), LONG = A + B - .01, reach = new T.Vector3(), turn = new T.Quaternion(), more = new T.Quaternion(), euler = new T.Euler(0, 0, 0, 'YXZ');

  // What its model does with it while it draws, and how it stands afterwards. From there on it is moved here
  const keysOf = (node, axis) => entry.acts.find(act => act.node === node && act.keys?.some(key => key[axis])).keys;
  const angles = t => Object.fromEntries([['yaw', 'arm_turn', 'rz'], ['lower', 'arm_lower', 'rx'], ['upper', 'arm_upper', 'rx'], ['wrist', 'arm_wrist', 'rx']].map(([joint, node, axis]) => [joint, (keysOf(node, axis).findLast(key => key.t <= t + .001) ?? {})[axis] * DEGREE]));
  const drawn = angles(Infinity), rests = { ...drawn, yaw: drawn.yaw + stands, turn: 0, open: 0 }, lays = { ...angles(6.95), turn: 0, open: 0 };
  lays.yaw += stands;
  const parts = Object.fromEntries(['arm_turn', 'arm_lower', 'arm_upper', 'arm_wrist', 'claw_l', 'claw_r', 'pen_held', 'pencil_draw'].map(name => [name, hand(name)]));
  const call = road.at(CALL.s, CALL.side), now = { ...rests }, before = { ...rests }, goal = { ...rests };
  let step = null, time = 0, waits = 0, tired = 0, laid = false, had = null, down = null, back = null, wants = 0, idle = 0, heard = 0;

  /**
   * The joints for a hand whose point `deep` below the wrist is at `to`, leans out by so much, and looks in the direction `heading`. Where the arm is too short, `to` becomes the next point that
   * it reaches. All is written into `pose`.
   */
  function solve(pose, to, heading, lean = 0, deep = WHEELS) {
    pose.turn = wrap(heading - pose.yaw);
    for (let i = 0; i < 6; i++) {
      reach.set(claw.x, -deep, claw.z).applyAxisAngle(UP, pose.turn).applyAxisAngle(RIGHT, lean);
      const x = to.x - foot.x, z = to.z - foot.z, aside = mast.x + boom.x + reach.x, ahead = Math.sqrt(Math.max(x * x + z * z - aside * aside, .04));
      const out = ahead - reach.z, high = to.y - foot.y - reach.y, far = Math.hypot(out, high), short = Math.min(far, LONG), up = Math.atan2(out, high);
      const lower = up - Math.acos(clamp((A * A + short * short - B * B) / (2 * A * short), -1, 1)), upper = up + Math.acos(clamp((B * B + short * short - A * A) / (2 * B * short), -1, 1)) + BENT;
      pose.yaw = Math.atan2(x, z) - Math.atan2(aside, ahead);
      pose.lower = lower; pose.upper = upper - lower; pose.wrist = lean - upper;
      if (far > LONG) { const gap = (short - far) / far; to.y += high * gap; to.x += Math.sin(pose.yaw) * out * gap; to.z += Math.cos(pose.yaw) * out * gap; }
      pose.turn = wrap(heading - pose.yaw);
    }
    return pose;
  }

  /** Puts the model there. */
  function show({ yaw, lower, upper, wrist, turn: aside, open }) {
    const moves = !!step;
    for (const part of Object.values(parts)) part.time = moves ? 99 : null;
    if (laid) parts.pen_held.time = parts.pencil_draw.time = 6.8;                               // as it was before it has taken the pencil: that lies on the sheet
    parts.arm_turn.turn.y = moves ? yaw - rests.yaw : 0;
    parts.arm_lower.turn.x = moves ? lower - rests.lower : 0;
    parts.arm_upper.turn.x = moves ? upper - rests.upper : 0;
    if (moves) parts.arm_wrist.turn.setFromQuaternion(turn.setFromAxisAngle(RIGHT, wrist - rests.wrist).multiply(more.setFromAxisAngle(UP, aside))); else parts.arm_wrist.turn.set(0, 0, 0);
    parts.claw_l.turn.z = moves ? -open : 0;
    parts.claw_r.turn.z = moves ? open : 0;
  }

  const go = next => { step = next; time = 0; Object.assign(before, now); };
  /** On the way from where it was to `goal`. */
  function swing(share) { for (const joint of JOINTS) now[joint] = before[joint] + (joint === 'yaw' || joint === 'turn' ? wrap(goal[joint] - before[joint]) : goal[joint] - before[joint]) * share; }
  const hums = (pitch, volume = 1.3) => play('servo', { at: { x: foot.x, y: foot.y + 3, z: foot.z }, pitch, volume });

  /** The way the claw looks when it holds the car: along it, or the other way around if that is closer. */
  const along = () => { const other = Math.abs(wrap(car.yaw - now.yaw - now.turn)) > Math.PI / 2; return { heading: car.yaw + (other ? Math.PI : 0), other }; };
  const isBelow = () => Math.hypot(car.x - call.x, car.z - call.z) < BELOW && Math.abs(wrap(2 * (car.yaw - call.yaw))) / 2 < TURNED;

  const watch = () => { back = chase.watch({ ...SEAT[stage.camera.aspect < 1 ? 'tall' : 'wide'], comes: 1, goes: 1.1, seconds: Infinity }); };

  // ---------------------------------------------------------------- the car in the claw

  const spot = new T.Vector3(), held = { heading: 0, lean: 0 };
  /** Where the car is after t seconds in the claw. */
  function holds(t) {
    const { x, y, z, heading, high } = had;
    if (down) {
      const k = smooth(0, down.seconds, t - down.t), { to } = down;
      spot.set(mix(down.x, to.x, k), mix(down.y, to.y, k), mix(down.z, to.z, k));
      held.heading = down.heading + wrap(to.heading - down.heading) * k;
      held.lean = down.lean * (1 - smooth(0, .8, k));
      return;
    }
    const k = smooth(...LIFTS, t), [a, b, c, d] = LOOKS, nod = smooth(NODS[0], NODS[0] + .1, t) * (1 - smooth(NODS[1] - .2, NODS[1], t));
    spot.set(mix(x, high.x, k), mix(y, high.y, k) - .03 * smooth(0, .12, t) * (1 - smooth(.12, .25, t)), mix(z, high.z, k));
    held.heading = heading + TURNS * (smooth(a, b, t) - 2 * smooth(b, c, t) + smooth(c, d, t));
    held.lean = HIGH.lean * smooth(.15, .9, k) + .13 * nod * Math.sin((t - NODS[0]) * 15);
  }

  /** Down again, onto the road, straight ahead. */
  function lower(seconds) {
    const { s } = road.closest(had.x, had.z), p = road.at(s + LANDS.ahead, LANDS.side);
    down = { t: had.t, seconds, x: spot.x, y: spot.y, z: spot.z, heading: held.heading, lean: held.lean, to: { x: p.x, y: p.y, z: p.z, heading: p.yaw + (Math.abs(wrap(p.yaw - held.heading)) > Math.PI / 2 ? Math.PI : 0) } };
    hums(.8);
  }

  function take() {
    const { heading, other } = along(), aside = Math.atan2(call.x - foot.x, call.z - foot.z);
    had = { x: car.x, y: car.y, z: car.z, t: 0, heading, high: { x: foot.x + HIGH.far * Math.sin(aside), y: HIGH.up, z: foot.z + HIGH.far * Math.cos(aside) } };
    down = null;
    wants = heard = 0;
    const flip = new T.Quaternion().setFromAxisAngle(UP, other ? Math.PI : 0), q = new T.Quaternion(), pose = { ...now };
    const caught = drive.hold(t => {
      had.t = t;
      if (down && t > down.t + down.seconds + .06) return null;
      holds(t);
      solve(pose, spot, held.heading, held.lean);
      euler.setFromQuaternion(q.setFromAxisAngle(UP, pose.yaw).multiply(turn.setFromAxisAngle(RIGHT, held.lean)).multiply(more.setFromAxisAngle(UP, pose.turn)).multiply(flip));
      return { x: spot.x, y: spot.y, z: spot.z, yaw: euler.y, pitch: euler.x, roll: euler.z, stands: t < LIFTS[0] || !!down && t > down.t + down.seconds - .05 };
    }, { loose: .12, keeps: Infinity, ends: how => { if (how === 'dropped') go('opens'); else quit(); } });
    if (!caught) { had = null; go('calls'); return; }
    now.open = HOLDS;
    go('holds');
    note('arm');
  }

  /** The car is somewhere else all of a sudden. */
  function quit() { back?.(); back = had = down = null; tired = TIRED; if (step) go('goes'); }

  // ---------------------------------------------------------------- one thing after the other

  const does = {
    lays() {
      if (!time) hums(1);
      Object.assign(goal, lays, { open: 0 });
      swing(smooth(0, 1.2, time));
      if (time > 1.2 && !laid) { laid = true; play('claw', { at: car, volume: .5, pitch: 1.2 }); play('pencil', { at: foot, volume: .6 }); }
      now.open = OPEN * .5 * smooth(1.15, 1.35, time);
      if (time > 1.5) { hums(.9); go('calls'); }
    },
    /** The open claw hangs over the lane and aims at whoever comes. Now and then it snaps: come closer. */
    calls(dt) {
      idle += dt;
      const away = Math.hypot(car.x - call.x, car.z - call.z), aims = 1 - smooth(1.6, 7, away), beside = (car.x - call.x) * Math.cos(call.yaw) - (car.z - call.z) * Math.sin(call.yaw);
      spot.set(call.x, call.y + CALL.up + (calm ? 0 : .07 * Math.sin(idle * 1.3)), call.z).addScaledVector(reach.set(Math.cos(call.yaw), 0, -Math.sin(call.yaw)), clamp(beside, -.9, 1) * aims);
      goal.yaw = now.yaw; goal.turn = now.turn;
      solve(goal, spot, call.yaw + (Math.abs(wrap(call.yaw - before.yaw - before.turn)) > Math.PI / 2 ? Math.PI : 0));
      const beat = idle % 4.2, snaps = calm ? 0 : Math.max(0, Math.sin(clamp(beat / .9) * Math.PI * 2)) * aims + Math.max(0, Math.sin(clamp(beat / .9) * Math.PI * 2)) * .6 * (1 - aims);
      goal.open = OPEN - 11 * DEGREE * snaps;
      const share = smooth(0, 1.5, time);
      if (share < 1) swing(share); else Object.assign(now, goal);
      if (beat < dt && !calm && time > 1.5) play('claw', { at: spot, volume: .35, pitch: 1.3 });
      waits = share === 1 && !tired && isBelow() && Math.abs(car.speed) < SLOW && !car.held && !car.carried ? waits + dt : 0;
      if (waits > WAITS) { waits = 0; hums(.7); go(calm ? 'pats' : 'comes'); if (!calm) watch(); }
    },
    comes() {
      const { heading } = along();
      if (Math.hypot(car.x - call.x, car.z - call.z) > BELOW + .5 || Math.abs(car.speed) > SLOW * 2) { back?.(); back = null; go('calls'); return; }
      goal.yaw = now.yaw; goal.turn = now.turn;
      solve(goal, spot.set(car.x, car.y, car.z), heading);
      goal.open = OPEN;
      swing(smooth(0, .62, time));
      now.open = mix(now.open, HOLDS, smooth(.6, .82, time));
      if (time > .84) { play('claw', { at: car, volume: 1.1 }); chase.shake(.12); take(); }
    },
    holds(dt) {
      if (!back && !calm) watch();                     // whoever comes straight from the view of the ring is still on the way back from there
      holds(had.t);
      solve(now, spot, held.heading, held.lean);
      now.open = HOLDS;
      const cues = [[LIFTS[0], () => hums(1.1, 1.6)], [LOOKS[0], () => hums(1.25)], [LOOKS[1], () => hums(1.05)], [NODS[0] + .05, () => play('note', { at: car, pitch: 1 })], [NODS[0] + .42, () => play('note', { at: car, pitch: 1.335 })]];
      while (!down && heard < cues.length && had.t > cues[heard][0]) cues[heard++][1]();
      if (!down && had.t > SHOWN && (hands.gas > .3 || hands.brake > .3)) { if ((wants += dt) > .12) lower(LANDS.hurry); }
      if (!down && had.t > NODS[1]) lower(LANDS.seconds);
    },
    opens() {
      if (!time) { play('claw', { at: car, volume: .8, pitch: 1.1 }); play('thud', { at: car, volume: .3, pitch: 1.4 }); }
      const k = smooth(.15, .7, time);
      now.open = mix(HOLDS, OPEN, smooth(0, .2, time));
      goal.yaw = now.yaw; goal.turn = now.turn;
      solve(goal, spot.set(down.to.x, down.to.y + 1.2 * k, down.to.z), down.to.heading);
      Object.assign(now, goal, { open: now.open });
      if (time > .3) { back?.(); back = null; }
      if (time > .75) { had = down = null; go(Math.abs(car.speed) < .5 ? 'pats' : 'goes'); }
    },
    /** With closed fingers on the roof: well done. */
    pats() {
      if (Math.abs(car.speed) > 1 || car.held) { tired = TIRED; go('goes'); return; }
      const touch = t => Math.max(0, 1 - Math.abs(time - t) / .13), high = .95 * (1 - smooth(.35, .75, time)) + .42 - .42 * Math.max(touch(.95), touch(1.35)) + 1.1 * smooth(1.5, 1.9, time);
      goal.yaw = now.yaw; goal.turn = now.turn;
      solve(goal, spot.set(car.x, car.y + 1.99 + high, car.z), along().heading + Math.PI / 2, -.5, TIPS);
      goal.open = SHUT;
      swing(smooth(0, .8, time));
      if (heard < 9 && time > .95) { heard = 9; pat(); }
      if (heard < 10 && time > 1.35) { heard = 10; pat(); }
      if (time > 1.9) { heard = 0; tired = TIRED; if (calm) note('arm'); go('goes'); }
    },
    goes() {
      if (!time) hums(1.05, .8);
      Object.assign(goal, rests);
      swing(smooth(0, 1.6, time));
      if (time > 1.6) go('sleeps');
    },
    sleeps() { Object.assign(now, rests); if (!tired && Math.hypot(car.x - foot.x, car.z - foot.z) < NEAR) { hums(.9); go('calls'); } },
  };
  function pat() { play('thud', { at: car, volume: .28, pitch: 1.7 }); if (!calm) drive.push({ y: -.7 }); }

  return {
    get busy() { return !!had || step === 'pats' || step === 'comes'; },
    /** It is empty-handed and has time: then the horn makes it wave. */
    get free() { return !step || step === 'sleeps' || step === 'calls'; },
    tick(dt) {
      const away = Math.hypot(car.x - foot.x, car.z - foot.z);
      tired = Math.max(tired - dt, 0);
      if (!step) { if (began() > done && away < NEAR && !car.held) { heard = 0; go('lays'); } else return; }
      else if (away > LEAVES && !had && step !== 'sleeps' && step !== 'goes') go('goes');
      does[step](dt);
      time += dt;
      show(now);
    },
    rest() { if (had) drive.free(); },
  };
}
