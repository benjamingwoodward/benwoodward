// "Drive for me": the car drives itself along the whole road, for visitors who would rather look out of the window. It is a calm driver: on the right side of the road,
// slower in bends, at the pace of the story (see ../data/chapters.ts), and it stands at every ring. And at the billboard it does what the story says: it misses the
// exit, brakes, backs up and takes it. During the story a light touch adjusts the lane. A sustained turn or either pedal takes the wheel.
import { CAR } from './drive.js';
import { makeEvents } from './events.js';
import { makeLine } from './road.js';

const USUAL = 8, SLOWEST = 4.6;                        // m/s: where the story does not say how fast, and in the sharpest bends
const SIDEWAYS = 3.4, EASES = 1.7, STOPS = 2.6;        // m/s2: in bends, when it slows down for one, and before a ring
const SETS_OFF = 3.2, GAINS = 1.8, BRISK = 6;          // m/s2: how it gets faster, below so many m/s and above
const HANDOVER = .2;                                   // seconds of deliberate steering before taking the wheel
const LEANS = .9;                                      // of the way that it is beside its lane, it aims beyond it
const LAST = 4;                                        // meters before a ring from which on the car finds its place there by itself, see `stop` in drive.js
const LOOKS = 6.5;                                     // meters before a ring where the camera sets off to its view: a good two seconds
const BRAKES = 5.6, BACKS = 4, EASILY = 2.6, STAYS = .4, SLOW = 6.6, CALMS = 24;                          // at the exit: how hard it brakes, how fast it backs up and how softly that ends, seconds until it sets off again, and then so slowly for so many meters
const BEFORE = 40, FAR = 8, LEVEL = 3;                 // meters of road before the exit that belong to the wrong way, and how far beside the road, or above or below it, it cannot find back by itself
const HELD = 3, CRAWLS = .4, ASTRAY = 2;               // so many seconds slower than this, or so many meters beside the road: then it does not find back by itself, and is put there
const PASSES = 2, TEMPTED = 1.8;                       // meters after which it forgets what has tempted it, and how it slows down for that, in m/s2
const READS = 2.5;                                     // seconds that the moment of a ring waits at most, until what was said on the way has been read
const LONGER = 3;                                      // seconds that it stays longer at a ring, as long as a line that belongs there still waits to be said
const NOTHING = { steer: 0, gas: 0, brake: 0, hop: false, horn: false };
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

/** road, drive: see road.js and drive.js. chapters, pace, detour: see ../data/chapters.ts. clock: see clock.js. leftAt(): the road meter where the car was on the main road last. returnAt(): the departure during a narrated detour, or null. reads(id): is somebody still reading what was said on the way to the stop of this chapter? */
export function makeAuto({ road, drive, chapters, pace: paces, detour: exit, clock, leftAt, returnAt = () => null, reads }) {
  const { car } = drive, { on, tell } = makeEvents(), limits = limitsOf(road, paces);
  // On a narrated drive the guide already sets the pace on open roads.
  // Keep the bend and braking limits without imposing the sightseeing cap.
  const narrated = limitsOf(road, null);
  const wrong = wrongWay(road, exit);                  // the road up to the exit, and then straight on
  let active = false, patient = false, s = 0, next = 0, pace = 0, waits = 0, along = 0, slow = 0;       // patient: at every ring it waits for goOn(). pace: how fast it would like to go. along: meters of the wrong way
  let phase = 'road';                                  // or stands, at a ring. At the exit: misses, sees, backs, turns
  let idle = 0;                                        // seconds that it has stood at a ring before its moment begins
  let talks = false;                                   // something waits to be said, see `talks` below
  let turned = false, held = 0, astray = false, lure = null;                                            // turned: it has taken the exit in this drive. held: seconds in which it did not get on. lure: see tempt

  let shift = 0, turning = 0;
  function laneAt(line, at) {
    if (line === road && lure) return lure.side;
    const half = line.width(at) / 2, room = half - CAR.width / 2;
    const usual = Math.min(half / 2, room - .35);
    return line === road && phase === 'road' ? clamp(usual + shift, .15 - room, room - .15) : usual;
  }
  /** The wheels for the arc that leads to a point of a line, so many meters ahead, or behind the car. Whoever only looks ahead cuts the bends, so it also leans toward its lane. */
  function steer(line, from, reach) {
    const off = reach > 0 ? clamp(laneAt(line, from) - line.nearest(car.x, car.z, from).side, -1, 1) * LEANS : 0, aim = line.at(from + reach, laneAt(line, from + reach) + off), dx = aim.x - car.x, dz = aim.z - car.z;
    return clamp(Math.atan(2 * CAR.base * (dx * Math.cos(car.yaw) - dz * Math.sin(car.yaw)) / (dx * dx + dz * dz)) / car.lock, -1, 1);
  }
  /** The pedals for this speed. */
  function pedals(wanted) {
    const more = wanted - car.speed;
    return { gas: more > -.4 ? clamp(wanted * .065 + more * .5) : 0, brake: more < -.5 ? clamp(-more * .16) : 0 };
  }
  const reach = () => 3 + .5 * Math.abs(car.speed), drives = (line, from, speed) => ({ ...NOTHING, steer: steer(line, from, reach()), ...pedals(speed), exact: true });

  /** On the road: as fast as the story wants it here, and softly to the next ring. */
  function follow(dt) {
    const spot = road.nearest(car.x, car.z, s);
    s = spot.s; astray = Math.abs(spot.side) > road.width(s) / 2 + ASTRAY;
    if (lure && s > lure.s + PASSES) lure = null;
    const ring = chapters[next], left = ring.s - s;
    if (!turned && s > exit.at - BEFORE / 2 && s < exit.at) { phase = 'misses'; along = BEFORE - (exit.at - s); return miss(dt); }
    if (clock.reading && !patient) {
      if (left <= 0 && next < chapters.length - 1) next++;
      pace = Math.min(narrated(s), pace + SETS_OFF * dt, drive.storySpeed ?? USUAL);
      return drives(road, s, pace);
    }
    if (left < LAST) {
      drive.stop = ring.s;
      if (Math.abs(left) < .2 && Math.abs(car.speed) < .15 && ((idle += dt) > READS || !reads(ring.id))) { phase = 'stands'; idle = 0; waits = patient ? Infinity : ring.seconds; pace = 0; clock.begin(ring.id); tell('wait', ring); }
      return { ...NOTHING, steer: steer(road, s, reach()), exact: true };
    }
    pace = Math.min(limits(s), pace + (pace < BRISK ? SETS_OFF : GAINS) * dt, Math.abs(car.speed) + 3, Math.sqrt(2 * STOPS * Math.max(left, 0)), s < slow ? SLOW : Infinity, lure ? Math.sqrt(lure.slow ** 2 + 2 * TEMPTED * Math.max(lure.s - s, 0)) : Infinity);
    return drives(road, s, pace);
  }

  /** The exit goes by. The car brakes and stands a little beyond it. */
  function miss(dt) {
    along = wrong.nearest(car.x, car.z, along).s; s = Math.min(exit.at, exit.at + along - BEFORE);
    const left = BEFORE + exit.far - along, v = Math.abs(car.speed);
    if (v < .2 && left < 1 || left < -1.5) { phase = 'sees'; waits = exit.wait; clock.miss(); return NOTHING; }
    if (left > v * v / 2 / BRAKES) { pace = Math.min(limits(s), pace + GAINS * dt, v + 3); return drives(wrong, along, Math.max(pace, 1.5)); }
    return { ...NOTHING, steer: steer(wrong, along, reach()), brake: clamp(v * v / 2 / Math.max(left, .15) / 9.5, .05), exact: true };
  }

  /** Backward, until the exit lies ahead again. */
  function back() {
    along = wrong.nearest(car.x, car.z, along).s; s = Math.min(exit.at, exit.at + along - BEFORE);
    const left = along - BEFORE + exit.back, v = -car.speed, most = Math.min(BACKS, Math.sqrt(2 * EASILY * Math.max(left, 0)));
    if (left < .35 && v < .5 || left < 0) { phase = 'turns'; waits = STAYS; return { ...NOTHING, gas: v > .3 ? .5 : 0, exact: true }; }
    return { ...NOTHING, steer: steer(wrong, along, -(2.6 + .5 * Math.abs(v))), brake: v < most ? clamp((most - v) * .8 + .15) : 0, gas: v > most + .15 ? clamp(v * v / 2 / Math.max(left, .2) / 9) : 0, exact: true };
  }

  function wait(dt) {
    waits -= dt;
    if (waits > 0 || talks && phase === 'stands' && waits > -LONGER) return NOTHING;
    if (phase === 'sees') { phase = 'backs'; return back(); }
    if (phase === 'turns') { turned = true; slow = exit.at + CALMS; }
    if (phase === 'stands') { drive.stop = null; next++; if (!chapters[next]) { stop(); tell('end'); return NOTHING; } }
    phase = 'road'; pace = 0;
    return follow(dt);
  }

  /** From where the car is, to the end of the road. From a side lane, or from far out, it goes back to where it has left the road: another part of the road may pass close by, high above. */
  function begin() {
    const spot = road.nearest(car.x, car.z, leftAt()), there = road.at(spot.s), isFar = spot.distance > FAR || Math.abs(there.y - car.y) > LEVEL;
    const target = returnAt();
    s = target ?? (isFar ? leftAt() : spot.s);
    if (target !== null || isFar || Math.cos(car.yaw - there.yaw) < 0) drive.rescue(s);
    phase = 'road'; shift = turning = held = idle = 0; astray = false; pace = Math.abs(car.speed); slow = 0; drive.stop = null;
    turned = s > exit.at - BEFORE / 2;
    next = chapters.findIndex(chapter => chapter.s > s + 1);
  }

  function stop() {
    if (!active) return;
    active = false;
    lure = null;
    drive.stop = null;
    tell('stop');
  }

  return {
    /** asks: at the rings it waits until somebody says that it goes on. Behind the last ring there is nothing left to drive. */
    start(asks = false) {
      patient = asks;
      begin();
      if (next < 0) return;
      active = true;
      tell('start');
    },
    /** The car is somewhere else now. */
    again() { if (active) { begin(); if (next < 0) stop(); } },
    stop,
    get active() { return active; },
    /** It stands at a ring, and drives on by itself when the time has come. */
    get waits() { return active && phase === 'stands'; },
    /** It does not have to wait any longer. */
    goOn() { if (phase === 'stands') waits = -LONGER; },
    /** Does a line still wait to be said? */
    set talks(yes) { talks = yes; },
    /** The chapter whose view belongs in the picture now, because the car is just about to reach its ring or stands there, or null. */
    get ring() { const ring = chapters[next]; return active && !clock.reading && ring && (phase === 'stands' || phase === 'road' && ring.s - s < LOOKS) ? ring : null; },
    /** At the exit: 'misses', 'sees', 'backs' or 'turns', and null anywhere else. */
    get detour() { return active && !['road', 'stands'].includes(phase) ? phase : null; },
    /** The road meter of the car. Beyond the exit, on the wrong way, more than that. */
    get s() { return this.detour ? exit.at + along - BEFORE : s; },
    /** Something beside the road looks interesting: until it is past road meter s, the car keeps `side` meters to the right of the middle, and there it only goes `slow` m/s. Null: not any more. */
    tempt(spot) { lure = spot; },
    /** Call it every frame with what the visitor does. Returns what the car should do: the same, or its own idea while it drives. */
    read(dt, hands) {
      if (!active) return hands;
      // A nudge biases the point we steer towards. Let that offset settle
      // gently when the key or stick is released. Pedals always win at once.
      const shares = clock.reading && !patient && phase === 'road' && !car.carried;
      const amount = Math.abs(hands.steer);
      turning = shares && amount > .32 ? turning + dt : 0;
      const gas = hands.gas > .1 && !(shares && hands.nudge);
      if (gas || hands.brake > .1 || hands.hop || (shares ? turning >= HANDOVER : amount > .1)) {
        stop();
        return hands;
      }
      const nudge = shares && amount > .06 ? hands.steer * .96 : 0;
      shift += (nudge - shift) * (1 - Math.exp(-dt * (nudge ? 11 : 2.6)));
      if (car.carried) return NOTHING;
      held = phase === 'road' && (astray || Math.abs(car.speed) < CRAWLS && (drive.storySpeed ?? USUAL) > .75) ? held + dt : 0;
      if (held > HELD) { held = pace = 0; astray = false; drive.rescue(); return NOTHING; }
      const own = phase === 'road' ? follow(dt) : phase === 'misses' ? miss(dt) : phase === 'backs' ? back() : wait(dt);
      return hands.horn ? { ...own, horn: true } : own;
    },
    /** `start` and `stop`: the car drives by itself, or not any more. `wait` (chapter): it stands at a ring. `end`: and that was the last one. */
    on,
  };
}

/** How fast it may go at each meter: the pace of the story, where a later line counts more than an earlier one, slower in bends, and it slows down for them in time. */
function limitsOf(road, paces) {
  const sideways = paces ? SIDEWAYS : 4.8, deceleration = paces ? EASES : 2.8;
  const count = Math.ceil(road.length) + 1, list = Float32Array.from({ length: count }, (_, m) => {
    const wanted = paces ? paces.findLast(([from, to]) => m >= from && m < to)?.[2] ?? USUAL : Infinity;
    const a = Math.max(m - 3, 0), b = Math.min(m + 3, road.length), bend = Math.abs(road.at(a).yaw - road.at(b).yaw) / (b - a);
    return Math.min(wanted, Math.max(Math.sqrt(sideways / Math.max(bend, .001)), SLOWEST));
  });
  for (let m = count - 2; m >= 0; m--) list[m] = Math.min(list[m], Math.sqrt(list[m + 1] ** 2 + 2 * deceleration));
  return s => { const m = clamp(s, 0, count - 1.001), i = m | 0; return list[i] + (list[i + 1] - list[i]) * (m - i); };
}

/** The road up to the exit and then straight on, as somebody drives it who misses the exit. It begins BEFORE meters before the exit. */
function wrongWay(road, { lane, at }) {
  const line = road.lanes[lane], points = [];
  for (let d = -BEFORE; d < 0; d += .5) { const p = road.at(at + d); points.push([p.x, p.z, p.y, road.width(at + d) / 2]); }
  for (let d = 0; d < Math.min(line.length, 60); d += .5) { const p = line.at(d); points.push([p.x, p.z, p.y, line.width(d) / 2]); }
  return makeLine(points, [[0, 'asphalt']]);
}
