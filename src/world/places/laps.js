import { distance as roadMeter } from '../route.js';
// The half-mile loop of the fifth chapter, for whoever drives it: the board counts their laps, and the pencil writes them down in blue, one over each of the 52 strokes. The runner gets up
// again and comes along. The hours go by. Nobody claps, nothing on the screen counts, and there is no hint. Whoever really drives all of them gets the two sentences that stand nowhere else.
import * as T from 'three';
import { CAR } from '../drive.js';
import { holder } from '../holder.js';
import { makeMemory } from '../memory.js';
import { makeSpring, smooth, wrap } from './motion.js';
import { RUNNER } from './stride.js';

const LAPS = 52, LINE = -20 * Math.PI / 180;           // the finish line stands there, as an angle from east toward north
const NEAR = 4, SURE = .16, FAIR = .2;                 // meters from the line of the loop, radians after which it is clear which way around somebody goes, and so far behind the finish line one may still begin
const TURNS = 7;                                       // radians: whoever has gone back so far goes around the other way now
const WAITS = 180, LEAVES = 1.2;                       // seconds: so long somebody may be away until the board begins anew, and so long after the loop it is the hour of the road again
const TRACK = RUNNER.track, LARGE = RUNNER.resting / RUNNER.standing;
const SPACE = RUNNER.sweep + .2, SPRINT = 11;         // shoe clearance with a little room to spare, and m/s catching up after a detour
const AHEAD = .44, BESIDE = .03, STEP = 1.16;          // radians that the runner is ahead of the car in the first laps and later, and meters of one step
const HOURS = [[13, 750], [26, 876], [39, 412], [51, 590]].map(([lap, s]) => [lap, roadMeter(s)]);                                     // from this lap on, the light of this road meter: noon, evening, night, and the sun comes up again
const RAD = Math.PI / 180;

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t;
/** 461 → '7 minutes, 41 seconds' */
const spoken = seconds => { const all = Math.round(seconds), parts = [[Math.floor(all / 60), 'minute'], [all % 60, 'second']]; return parts.filter(([n]) => n).map(([n, word]) => `${n} ${word}${n > 1 ? 's' : ''}`).join(', '); };

/**
 * world: see index.js. spots: where the board and the cup are. lamps: those around the loop. over(): the 52 laps of the stop are done, so there is somebody who can get up.
 * later(seconds, run): see mountains.js. cheers(): whoever lies there has seen another lap.
 * Returns { on, laps, falls(), tick(dt) }.
 */
export function makeLaps({ car, road, place, play, look, calm, hand, acts, sound, say, hour, sees }, { spots, lamps, over, later, cheers }) {
  const track = road.lanes.track, { nodes, entry } = place, home = new T.Vector3().setFromMatrixPosition(nodes.mate.userData.rest), { x: cx, z: cz, y: floor } = home, wide = track.length / 2 / Math.PI;
  const [own, mate, left, right, done, pencil, cup, ...tapes] = ['own', 'mate', 'mate_l', 'mate_r', 'done', 'pencil', 'cup', 'tape0', 'tape1'].map(hand), board = acts.counter(place, 'laps');
  const kept = makeMemory('island-laps'), page = nodes.own.userData.rest, strokes = entry.acts.find(({ node }) => node === 'own').lines, burst = calm ? () => {} : (...how) => look.burst?.(...how);
  const onPage = (x, y, z) => new T.Vector3(x, z, -y).applyMatrix4(page), rests = new T.Vector3().setFromMatrixPosition(nodes.done.userData.rest), lies = onPage(5, -5.4, .42);

  let { laps = 0, seconds = 0 } = kept.recall() ?? {};
  let way = 0, last = null, first = 0, run = 0;        // which way around, the angle a moment ago, where somebody came onto the loop, and how far they are from the finish line where they began, in radians
  let away = LEAVES + 1, torn = -1, evening = 0, silent = false;                       // away: seconds since the car left the loop
  let up = 0, gets = false, phase = 0, faces = 0;      // the runner: 0 lies there, 1 runs. gets: is about to. phase: the steps, faces: the direction of the look
  let writes = null, rolls = -1;                       // the stroke that the pencil is writing, and since when the cup rolls
  const lead = makeSpring({ period: 2.6, calm: .9 }), at = rests.clone(), to = rests.clone(), before = new T.Vector3();

  own.ink = laps / LAPS; mate.size = tapes[0].size = tapes[1].size = 0;
  if (laps) board.text = String(laps);

  /** The angle of a point around the middle of the loop, from east toward north. */
  const angleOf = ({ x, z }) => Math.atan2(cz - z, x - cx);
  const isOn = () => car.line === track && Math.abs(Math.hypot(car.x - cx, car.z - cz) - wide) < NEAR && Math.abs(car.y - floor) < 2;

  /** One more lap is done. */
  function counts() {
    laps++;
    kept.remember({ laps, seconds });
    const middle = laps === LAPS / 2;
    board.text = middle ? 'HALF' : String(laps);
    if (middle) later(2.4, () => { board.text = String(laps); });
    play('clack', { at: spots.board, volume: .8 });
    if (laps <= LAPS) writes = { n: laps - 1, t: 0 };
    if (laps === 10) falls();
    if (middle) say('Halfway. 26 to go.');
    if (laps === LAPS - 1) { sound?.hush(silent = true, 1.2); say('One more lap.'); }
    if (laps === LAPS) ends();
    if (laps > LAPS) later(.4, cheers);
  }
  function ends() {
    torn = 0;
    gets = false;
    play('rip', { at: new T.Vector3(cx + Math.cos(LINE) * wide, floor + 1.2, cz - Math.sin(LINE) * wide) });
    later(3.2, () => say('That’s 52. You can stop now.', { hold: 3.6 }));
    later(3.4, () => say(`Your 52 laps took ${spoken(seconds)}. Mine took a little longer.`));
    later(11, loud);
    later(12, () => holder.ran(seconds));          // from now on there is one more page in the passport
  }

  function loud() { if (silent) sound?.hush(silent = false, 2); }

  /** A paper cup rolls down the empty stand: seconds, and meters up and toward the loop. */
  const WAY = [[0, 0, 0], [.55, 0, .36], [.78, -.5, .62], [1.25, -.5, 1.08], [1.5, -1.02, 1.36], [2.6, -1.02, 2.6]];
  function falls() {
    if (rolls >= 0) return;
    rolls = 0;
    for (const late of [.76, 1.48, 1.75]) later(late, () => play('tick', { at: spots.cup, volume: 1.4, pitch: mix(1.1, .8, late / 1.75) }));
  }

  /** The runner stands at `at`, looks where `yaw` says, as large as `size`. That part turns around the middle of the loop, and there it was modeled at the east, running clockwise. */
  function stand(at, yaw, size) {
    const angle = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));          // the nose is a quarter turn to the right of the line from the middle to the runner
    mate.turn.y = angle; mate.size = size;
    mate.by.set(at.x - cx - Math.cos(angle) * TRACK * size, at.y - floor, at.z - cz + Math.sin(angle) * TRACK * size);
  }

  /** Even when cutting across the grass or rejoining from the other side,
   * keep a full stride clear of the nearest door or bumper. The hands pose
   * on the next frame, so allow for a slide or turn until then. */
  function sidestep(p, dt) {
    const c = Math.cos(car.yaw), s = Math.sin(car.yaw), x = p.x - car.x, z = p.z - car.z;
    const side = x * c - z * s, end = x * s + z * c;
    const swing = Math.abs(car.turn) * dt * CAR.length * car.size / 2;
    const a = Math.abs(side) - CAR.width * car.size / 2 - swing - Math.abs(car.vx * c - car.vz * s) * dt;
    const b = Math.abs(end) - CAR.length * car.size / 2 - swing - Math.abs(car.vx * s + car.vz * c) * dt;
    const gap = Math.hypot(Math.max(0, a), Math.max(0, b));
    if (gap >= SPACE) return;
    // Round the corners. If set down right on top of him, take the shortest way out.
    const across = (side < 0 ? -1 : 1) * (gap ? Math.max(0, a) * (SPACE / gap - 1) : a >= b ? SPACE - a : 0);
    const along = (end < 0 ? -1 : 1) * (gap ? Math.max(0, b) * (SPACE / gap - 1) : b > a ? SPACE - b : 0);
    p.x += across * c + along * s;
    p.z += along * c - across * s;
  }

  /** The runner gets up, runs along on the inside, and lies down again after the last lap. */
  function runs(dt, on) {
    if (calm) return;
    const angle = angleOf(car);
    const was = up;
    up = clamp(up + (gets ? dt : -dt) / 1.7);
    if (was && !up && sees(rests, 2)) play('flump', { at: rests, volume: .9 });
    const rises = smooth(0, .3, up), there = smooth(.28, 1, up);       // first stand up, then run over
    done.size = there > 0 ? 0 : 1; done.turn.x = 88 * RAD * rises;
    if (!there) {
      mate.size = 0;
      at.copy(rests);
      if (over()) sidestep(at, dt);
      done.by.subVectors(at, rests);
      to.copy(at);
      return;
    }
    const ahead = lead.step(dt, way * (laps < 3 ? AHEAD : BESIDE));
    before.copy(at);
    if (on) {
      const mine = angle + ahead, out = Math.min(TRACK, Math.hypot(car.x - cx, car.z - cz) - CAR.width * car.size / 2 - SPACE);
      to.set(cx + Math.cos(mine) * out, floor, cz - Math.sin(mine) * out);
    }
    at.lerpVectors(rests, to, there); at.y = floor;
    before.y = floor;
    at.sub(before).clampLength(0, SPRINT * dt).add(before);
    sidestep(at, dt);
    const far = Math.hypot(at.x - before.x, at.z - before.z);
    if (far > 1e-3) faces = Math.atan2(before.x - at.x, before.z - at.z);
    stand(at, faces, mix(LARGE, 1, there));
    const steps = phase; phase += Math.min(far, 1) / STEP;
    const swing = Math.sin(phase * Math.PI) * smooth(.3, 3, far / dt) * .72;
    left.turn.x = swing; right.turn.x = -swing;
    if (Math.floor(phase) !== Math.floor(steps)) play('step', { at, volume: .8 });
    if (Math.floor(phase / 7) !== Math.floor(steps / 7)) burst('breath', 2, { x: at.x, y: at.y + 3.2, z: at.z }, { wide: .2, out: .3, up: .3 });
  }

  /** The pencil gets up, writes one stroke, and lies down again. */
  function writing(dt) {
    if (!writes) return;
    const before = writes.t, t = writes.t += dt, [ax, ay, bx, by] = strokes[writes.n], u = smooth(.55, .95, t), stands = smooth(0, .5, t) * (1 - smooth(1.1, 1.7, t));
    if (before < .5 && t >= .5) play('pencil', { at: onPage(ax, ay, 0), volume: .7 });
    pencil.turn.x = 65 * RAD * stands;
    pencil.by.subVectors(onPage(mix(bx, ax, u), mix(by, ay, u), .3), lies).multiplyScalar(stands);
    pencil.by.y += 1.1 * Math.sin(Math.PI * stands) * (u > 0 && u < 1 ? 0 : 1);
    own.ink = Math.max(writes.n + u, 0) / LAPS;
    if (t > 1.7) { pencil.turn.x = 0; pencil.by.set(0, 0, 0); own.ink = (writes.n + 1) / LAPS; writes = null; }
  }

  function begins() {
    laps = seconds = 0; torn = -1; way = 0; rolls = -1;
    own.ink = 0; board.text = null; cup.at.set(0, 0, 0); cup.turn.x = 0;
    kept.remember({ laps, seconds });
  }

  return {
    get laps() { return laps; },
    get on() { return away === 0; },
    /** The cup on the stand rolls down. */
    falls,
    tick(dt) {
      const on = isOn(), angle = angleOf(car);
      if (on) {
        if (away > LEAVES) { way = 0; first = angle; last = angle; }
        away = 0;
        const moved = wrap(angle - last);
        last = angle;
        if (Math.abs(car.speed) > .5) seconds += dt;
        if (!way) {
          const so = wrap(angle - first);
          if (Math.abs(so) > SURE) { way = Math.sign(so); run = wrap(angle - LINE) * way; if (run > FAIR) run -= 2 * Math.PI; run += laps * 2 * Math.PI; }
        } else {
          run += moved * way;
          if (run < laps * 2 * Math.PI - TURNS) { way = -way; run = laps * 2 * Math.PI + (wrap(angle - LINE) * way + 2 * Math.PI) % (2 * Math.PI) - 2 * Math.PI; }
          if (run >= (laps + 1) * 2 * Math.PI) counts();
        }
        if (over() && way && laps < LAPS && run > laps * 2 * Math.PI) gets = true;
      } else {
        away += dt; last = angle;
        if (away > WAITS && laps && !sees(home, 14)) begins();
        if (away > LEAVES * 4 && !sees(home, 14)) { gets = false; up = 0; }
      }

      hour(away < LEAVES && laps ? HOURS.findLast(([lap]) => laps >= lap)?.[1] ?? null : null);
      const dark = away < LEAVES && laps >= HOURS[1][0] && laps < HOURS[3][0];
      evening = clamp(evening + (dark ? dt : -dt) / 1.6);
      for (const lamp of lamps) lamp.level = Math.max(lamp.level, evening);
      if (away > LEAVES) loud();

      const last52 = laps === LAPS - 1 && run > (laps + .3) * 2 * Math.PI;
      if (torn >= 0) torn += dt;
      tapes.forEach((tape, i) => {
        tape.size = calm ? 0 : torn >= 0 ? (torn < 14 ? 1 : 0) : last52 ? 1 : 0;
        const opens = torn < 0 ? 0 : 1 - Math.exp(-torn * 7), flutters = torn < 0 ? 0 : Math.exp(-torn * .9) * .3 * Math.sin(torn * 13 + i);
        tape.turn.y = (i ? 1 : -1) * way * (1.75 * opens + flutters); tape.turn.x = .5 * opens;
      });
      if (rolls >= 0 && rolls < 2.6) {
        rolls += dt;
        const k = Math.max(WAY.findIndex(([t]) => t > rolls), 1), [t0, y0, z0] = WAY[k - 1], [t1, y1, z1] = WAY[k], u = clamp((rolls - t0) / (t1 - t0)), drops = y1 < y0;
        cup.at.set(0, mix(y0, y1, drops ? u * u : u), mix(z0, z1, u)); cup.turn.x = mix(z0, z1, u) / .1;
      }
      runs(dt, on);
      writing(dt);
    },
  };
}
