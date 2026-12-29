import { distance as roadMeter } from '../route.js';
// The snow of the fourth chapter, see art/chapters/places/arctic.py. Two young men with lanterns walk ahead of the car, always ahead, along the river and round a red house to its door. They knock and
// wait, and somebody opens. The door itself, the board at the station that turns its lines, and how strong the northern lights are, all that is in the model, see ../acts.js. Here is how the two walk,
// what one hears, and what answers: the board, the ice, huskies that nobody ever sees, the firs. Beside the church and at the chapel nothing answers. The town on the other side of the river has its own
// module, see snowtown.js.
//
// The models mark the points: clock (of the station), board, door, step (before that door), chapel (its door), eaves (the edge of its roof), husky0 and husky1.
import * as T from 'three';
import { standOf } from '../../data/finds.ts';
import { LONG } from '../clock.js';
import { facing, lineOf, makeSpring, smooth, wrap } from './motion.js';
import { makeTraveler } from './pilgrim.js';
import { makePanes } from './panes.js';

const RING = 'arctic';                                 // the chapter whose ring opens the door
const RAD = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t, away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), hump = u => Math.sin(Math.PI * clamp(u));

// ---------------------------------------------------------------- how the two walk

const SHOWS = roadMeter(300);                                     // the road meter where the canyon still hides them: whoever turns back that far meets them again at the beginning of their way
const SHARE = .25, LEFT = 7.5, LAST = 18;              // for every meter of the car they walk so many. With so many meters of the road before the ring they have so many left, and then they go to the door, whatever the car does
const PACE = 2.4, HURRY = 5, CLOSE = 45, HOMEWARD = 1.35;       // m/s: as fast as they walk, farther away than CLOSE meters from the car, and when their evening is over
const LAG = .9;                                        // meters: so far behind the first one the second one goes
const STRIDE = 1.24, SWING = .42;                      // meters for two steps, and how far a leg swings, in radians
const WAITS = 1.2;                                     // seconds without a reason to go on, until they turn around to the car and hold up the light
const SHY = 5.5, ASIDE = 3.4;                          // meters: nearer than that they step aside, and at most so far
const LIFT = 1.15;                                     // radians: the arm with the lantern, held up
const AHEAD = 36, CATCHES = .7;                        // meters of the road: so far ahead of the car a lantern of ice lights up. Seconds until it burns
const LEADS = .9, THEIRS = roadMeter(398);                        // how strong the light of the last one is on the snow. From this road meter on the light belongs to the two
const FLAME = 1.1, SEEN = 95;                          // how strong the light of both lanterns is on the snow, and from how many meters somebody would see it
const HEARTH = 2.4, SILL = 1.7;                        // how strong the light is that falls out of the open door, and how many meters before the door it lies

/** What happens at the door: seconds after the stop, what is heard, how loud, how high. They belong to the keys in the model. */
const KNOCKS = [1.9, 2.15, 2.4], BACK = [2.8, 3.7], GOES = 7, AFTER = .85, INSIDE = 1.9, OPENS = 4.85;
const MOMENT = [...KNOCKS.map(late => [late, 'knock', 1.2]), [3.86, 'latch', .8, .9], [4.75, 'creak', .3, .8], [16, 'latch', .5, .8]];
const NOTES = 5.2, WAVE = 52;                          // seconds: the northern lights are heard. Degrees around the horizon, from east toward north: there a wave of light begins
const LEAVES = roadMeter(488), REST = 9;                          // the road meter behind which they come out again, and after so many seconds

// ---------------------------------------------------------------- what is heard, and what answers

const TICKS = 19;                                      // meters to the clock of the station
const CHURCH = { x: 29, z: -7 }, HOLY = 30, LANE = 46, HUSH = [10, 32];           // meters: around the church, and around the chapel, where the horn is ashamed. And how near to the chapel the wind drops
const STILL = 1.6;                                      // seconds that somebody has to stand before the chapel until it is quiet there
const HOWLS = [.8, 3.1], AGAIN = 7;                    // seconds after the horn until the first and the second husky, and until they do it again
const FIR = 16, HARD = 1.6;                            // meters to the nearest fir that lets its snow go when the car comes down so hard (m/s)
const CRACK = { seconds: .9, again: 14, rim: .86, lies: .1 };                                     // how fast it runs to the shore, when there may be another one, how close it gets to the bank, and how high above the lake it lies
/** Who stands still before the chapel sees its door first, and then, very slowly, how small it is under the northern lights. */
const STAND = standOf('chapel');
const TUNE = [0, 3, 5, 7, 10, 12, 15, 17, 19];          // whoever touches the lanterns plays a kantele: half tones above an A
const TURNS = 3.4;                                     // seconds until a line of the board is back where it was

export function create(world) {
  const { car, drive, place, stage, solids, copies, play, look, calm, cue, clock, hand, spot, sound, sees } = world;
  const traveler = makeTraveler(world);
  const { entry, lamps } = place, time = clock.since(RING, 'ring', true), meter = clock.meter(RING), actOf = id => entry.acts.find(({ node }) => node === id);
  const spots = Object.fromEntries(['clock', 'board', 'door', 'step', 'chapel', 'eaves', 'husky0', 'husky1'].map(id => [id, spot(id)]));
  const nearest = p => lamps.reduce((a, b) => (a.p.distanceTo(p) < b.p.distanceTo(p) ? a : b)), burst = calm ? () => {} : (...how) => look.burst?.(...how), { ground } = stage;
  const soon = [], later = (seconds, run) => soon.push({ seconds, run }), answers = new Map();
  /** One answer at a time for every thing. run(u) gets how far it is, 0 to 1, and in the end once more 1. */
  const reply = (id, seconds, run) => { if (answers.has(id)) return false; answers.set(id, { seconds, t: 0, run }); return true; };
  /** The door is still ahead: nobody has stopped there yet. Or somebody has come over the mountains, and sees it for the first time. */
  const ahead = t => t < 0 || t === LONG;

  // ---------------------------------------------------------------- the two with the lanterns

  function makeWalker(id, second) {
    const { way, waits, into, home } = actOf(id), there = lineOf(way), inside = lineOf(into), back = lineOf(home), stands = lineOf([way.at(-1), waits]), deep = new T.Vector3(into.at(-1)[0] * 2 - waits[0], 0, waits[1] - into.at(-1)[1] * 2), light = lamps[entry.lamps.findIndex(({ node }) => node === `${id}_lamp`)];
    const body = hand(id), legs = [hand(`${id}_l`), hand(`${id}_r`)], arm = hand(`${id}_arm`), lamp = hand(`${id}_lamp`), knuckles = hand(`${id}_hand`), prints = second ? null : hand('steps');
    const lift = makeSpring({ period: .9, calm: .8 }), to = new T.Vector3(), at = new T.Vector3(), was = new T.Vector3(), push = new T.Vector3(), shove = new T.Vector3();
    let d = 0, v = 0, yaw = 0, step = 0, swing = 0, waited = 0, h = 0, fresh = true, shown = true;
    const one = {
      light, there,
      /** Where a walker is, without having walked there. */
      put(meters) { d = clamp(meters, 0, there.length); v = 0; h = 0; waited = 0; fresh = true; },
      get d() { return d; }, get shown() { return shown; }, at,
      /** goal: how far a walker should be on the way to the door. t: seconds since the stop, or below 0. homeward: they go home. look: turns around to the car. */
      tick(dt, { goal, t, homeward, greets }) {
        let sight = null, high = .2, slow = false;
        shown = true;
        if (homeward) {
          h += HOMEWARD * dt * (homeward === 1 ? 1 : 0);
          const mine = h - (second ? LAG : 0);
          shown = mine > 0 && mine < back.length;
          back.at(mine, at); back.at(mine + .5, to);
        } else if (t < 0) {                            // on the way, at the pace of the car
          const gap = Math.max(goal - d, 0), top = away(at, car) < CLOSE ? PACE : HURRY;
          v += clamp(Math.min(gap * 1.6, top) - v, -3 * dt, 2 * dt);
          d = Math.min(d + Math.max(v, 0) * dt, there.length);
          there.at(d, at); there.at(d + .5, to);
          const arrived = d > there.length - .15;
          waited = v < .06 ? waited + dt : 0;
          if (arrived) to.copy(spots.door); else if (waited > WAITS) { sight = car; high = 1; slow = true; }
        } else {
          const enters = GOES + (second ? AFTER : 0), u = (t - enters) / INSIDE;
          if (d < there.length) { v = Math.max(PACE, (there.length - d) / Math.max(1.6 - t, .25)); d = Math.min(d + v * dt, there.length); }                                         // there has to be somebody when the door opens
          there.at(d, at); there.at(d + .5, to);
          if (d >= there.length) { stands.at(smooth(...BACK, calm ? 9 : t) * stands.length, at); to.copy(spots.door); }
          high = t < BACK[0] ? .45 : t < OPENS ? .02 : .3;                                                                       // a knock, and then it takes long
          if (u > 0 && !calm) { inside.at(clamp(u) * inside.length, at); inside.at(clamp(u) * inside.length + .4, to); shown = u < 1; if (u > .5) to.copy(deep); }
        }
        if (greets > 0 && !homeward && t < 0) { sight = car; high = 1; }
        if (fresh) { yaw = facing(at, to); push.set(0, 0, 0); was.copy(at); }

        // nobody gets run over: they step out of the way, but not into the house
        const gap = away(car, at), much = shown && gap < SHY ? Math.min((SHY - gap) * 1.1, ASIDE) : 0;
        shove.set(0, 0, 0);
        if (much) {
          const right = [Math.cos(car.yaw), -Math.sin(car.yaw)], side = Math.sign((at.x - car.x) * right[0] + (at.z - car.z) * right[1]) || 1;
          shove.set(right[0] * side * much, 0, right[1] * side * much);
          const out = to.subVectors(at, spots.door).setY(0), near = out.length() < 5 && t > -1;
          if (near) { out.normalize(); const inward = shove.dot(out); if (inward < 0) shove.addScaledVector(out, -inward); }
          sight = car;
        }
        push.lerp(shove, 1 - Math.exp(-dt * 6));
        const lies = ground.height(at.x, at.z);
        at.x += push.x; at.z += push.z;
        const here = ground.height(at.x, at.z);
        if (push.lengthSq() > .01) at.y += here - lies;
        at.y = Math.max(at.y, here);

        // the legs go as far as the walker does, forward and back
        const goes = Math.hypot(at.x - was.x, at.z - was.z), turns = wrap((sight ? facing(at, sight) : facing(at, to)) - yaw), pace = dt > 0 && !fresh ? goes / dt : 0;
        if (dt > 0) yaw += turns * (1 - Math.exp(-dt * (slow ? 3 : 6)));
        const forward = (was.x - at.x) * Math.sin(yaw) + (was.z - at.z) * Math.cos(yaw) >= 0 ? 1 : -1, before = Math.floor(step / Math.PI);
        if (!fresh && goes < 1) step += forward * goes / STRIDE * 2 * Math.PI;
        swing += (SWING * Math.min(pace / 1.2, 1.15) - swing) * Math.min(dt * 7, 1);
        if (shown && Math.floor(step / Math.PI) !== before && pace > .3 && away(at, car) < 30) play('crunch', { at, volume: .28, pitch: 1.25 });
        was.copy(at); fresh = false;

        const lifted = lift.step(dt, high) * LIFT, sways = .16 * Math.sin(step) * swing / SWING;
        body.by.copy(at); body.turn.y = yaw; body.turn.x = -.05 * swing / SWING; body.at.y = .028 * Math.abs(Math.cos(step)) * swing / SWING; body.size = +(shown && !hidden);
        legs[0].turn.x = Math.sin(step) * swing; legs[1].turn.x = -legs[0].turn.x;
        arm.turn.x = lifted; lamp.turn.x = -lifted + sways + .05 * swing / SWING; lamp.turn.z = .6 * sways;
        if (knuckles) {
          const up = calm || homeward ? 0 : smooth(1.35, 1.75, t) * (1 - smooth(2.55, 3, t)), hits = KNOCKS.reduce((sum, late) => sum + hump((t - late + .11) / .22), 0);
          knuckles.turn.x = 1.75 * up + .22 * hits * up;
        }
        if (prints) prints.ink = homeward || t >= 0 && d >= there.length ? 1 : clamp((d + .1) / there.length);
      },
    };
    return one;
  }

  const pair = [makeWalker('ahead', false), makeWalker('other', true)], middle = new T.Vector3(), point = new T.Vector3();
  const hearth = lamps[entry.lamps.findIndex(({ node }) => node === 'spill')], sill = spots.door.clone().add(spots.step.clone().sub(spots.door).setY(0).setLength(SILL));
  let passed = 0, far = 0, last = NaN, homeward = 0, gone = 0, greets = 0;
  /** How far the first one is when the car has come so far. From behind it is the same, seen in a mirror. */
  const awayAt = s => pair[0].there.length - LEFT - Math.max(meter - LAST - s, 0) * SHARE;
  let hidden = false, asks = 0;                        // does a hill stand between them and the eye?
  function walk(dt) {
    if ((asks -= dt) < 0) { const { at: { x, y, z } } = pair[0]; asks = .2; hidden = stage.sight.hides(x, y + 2.4, z); }
    const t = time(), { s } = clock, mirrored = meter - Math.abs(meter - s), comes = ahead(t);
    if (s < SHOWS || !(Math.abs(s - last) < 6)) { far = mirrored; if (comes) { homeward = 0; for (const one of pair) one.put(calm ? Infinity : awayAt(mirrored)); } }       // the map has put the car somewhere else
    last = s; far = Math.max(far, mirrored); greets -= dt;

    // when the car is gone and the door shut, their evening is over
    gone = !comes && t > MOMENT.at(-1)[0] && (s > LEAVES || away(car, spots.door) > 60) ? gone + dt : 0;
    if (!calm && !homeward && gone > REST && t < LONG) homeward = 1;

    const [first, second] = pair, { length } = first.there, goal = calm || far > meter - LAST ? length : awayAt(far), told = !comes && t >= LONG;
    first.tick(dt, { goal, t: comes ? -9 : t, homeward, greets });
    second.tick(dt, { goal: goal >= length ? second.there.length : goal / length * second.there.length - LAG, t: comes ? -9 : t, homeward, greets });
    if (told && !homeward) homeward = 2;                // somebody was here long ago

    const both = pair.filter(one => one.shown);
    if (both.length) { middle.set(0, 0, 0); for (const { light } of both) middle.addScaledVector(light.p, 1 / both.length); }
    const strong = both.length && away(middle, car) < SEEN ? FLAME * (both.length / 2) ** .5 : 0, open = hearth.level;          // the door is open: now the house gives more light than they do
    if (open > 0) { if (both.length) middle.lerp(sill, open); else middle.copy(sill); }
    shine(dt, mix(strong, Math.max(strong, HEARTH), open), comes);
  }

  // ---------------------------------------------------------------- the lanterns of ice that light up ahead of the car, and the one small light that falls on the snow

  const row = entry.lamps.flatMap(({ s }, i) => (s === undefined ? [] : [{ s, lamp: lamps[i], on: 0, more: 0 }])), cores = hand('lights'), flame = { of: null, strength: 0 };
  /** strong: how much light the two throw on the snow around them. comes: nobody has stopped at the door yet. */
  function shine(dt, strong, comes) {
    const reach = calm || !comes ? Infinity : far + AHEAD, count = row.filter(({ s }) => s < reach).length, flickers = i => 1 + .05 * Math.sin(passed * 9 + i * 2.1) + .04 * Math.sin(passed * 23 + i);
    row.forEach((one, i) => {
      one.on += clamp((i < count) - one.on, -4 * dt, dt / CATCHES);
      one.lamp.level = one.on ? (one.on + one.more) * flickers(i) : 0;
    });
    cores.ink = count / row.length;

    // there is only one light that goes along with somebody, see flame in ../look/pigment.js. It goes out, and on again where it is needed
    const leads = count && (count < row.length || far < THEIRS) ? row[count - 1] : null, wanted = leads ?? (strong ? pair : null), goal = wanted === flame.of && wanted ? (leads ? LEADS * leads.on : strong) : 0;
    flame.strength += clamp(goal - flame.strength, -3 * dt, 2 * dt);
    if (flame.of !== wanted && flame.strength <= .001) flame.of = wanted;
    const at = flame.of === pair ? middle : flame.of?.lamp.p, near = at && flame.strength > 0 && away(at, car) < SEEN;
    look.flame?.(near ? at : null, flame.strength * flickers(0));
    if (near && sees(at, 2)) stage.tell('stirs', .4);
  }
  /** They have heard somebody, and lift the light. */
  const nods = () => { if (ahead(time())) greets = 1.8; };

  for (const [late, name, volume, pitch] of MOMENT) if (!calm || name === 'latch') cue(RING, late, () => play(name, { at: spots.door, volume, pitch }));
  cue(RING, NOTES, () => play('lights'));
  cue(RING, OPENS, () => { if (!calm) look.wave?.(WAVE); });

  // ---------------------------------------------------------------- the ice

  const lake = ground.info.lakes.find(({ id }) => id === 'frozen'), line = hand('crack'), [cos, sin] = [Math.cos(lake.turn * RAD), Math.sin(lake.turn * RAD)], REACH = actOf('crack').long;
  const middleOfLake = { x: lake.at[0], z: lake.at[1] };
  let cracks = -1, dry = CRACK.again;
  line.size = 0;
  /** So many meters it is from a point on the ice to the bank, if one goes that way. */
  function toShore({ x, z }, angle) {
    const flat = (u, w) => [(u * cos - w * sin) / lake.rx, (u * sin + w * cos) / lake.ry], [a, b] = flat(x - lake.at[0], z - lake.at[1]), [p, q] = flat(-Math.sin(angle), -Math.cos(angle));
    const A = p * p + q * q, B = a * p + b * q, C = a * a + b * b - CRACK.rim ** 2;
    return C > 0 ? 0 : (-B + Math.sqrt(B * B - A * C)) / A;
  }
  /** The ice cracks from here to the shore, and sings. It holds. */
  function crack(from) {
    const ways = [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI].map(more => { const angle = car.yaw + more; return { angle, far: toShore(from, angle) }; }), best = ways.find(({ far }) => far > 5) ?? ways.reduce((a, b) => (a.far > b.far ? a : b));
    play('icesong', { at: from });
    if (best.far < 1.5) return;
    line.size = clamp(best.far / REACH, .25, 1.35);
    line.by.set(from.x, lake.h + CRACK.lies, from.z); line.turn.y = best.angle;
    cracks = 0; line.ink = calm ? 1 : 0;
  }
  function ice(dt) {
    const wheel = car.wheels.find(one => one.surface === 'ice' && away(one, middleOfLake) < lake.rx && toShore(one, 0) > 0);        // there is black ice on the road too, but that is thin
    if (wheel && dry >= CRACK.again) crack(wheel);
    dry = wheel ? 0 : dry + dt;
    if (cracks >= 0) { cracks += dt; line.ink = calm ? 1 : clamp(cracks / CRACK.seconds) ** .8; if (cracks > CRACK.seconds) cracks = -1; }
  }

  // ---------------------------------------------------------------- the board of the station

  const { when: TURNED } = actOf('word0'), turned = clock.since(RING, TURNED, true), words = entry.acts.filter(({ node }) => node.startsWith('word')), lines = Object.fromEntries(words.map(({ node }) => [node, hand(node)]));
  if (!calm) for (const { wait } of words) cue(TURNED, wait, () => play('departures', { at: spots.board }));
  /** A line turns back to Finnish, and then to English again. */
  function turns(id) {
    if (turned() < words.at(-1).wait + .5 || !reply(id, TURNS, u => { lines[id].turn.x = -Math.PI * smooth(0, .14, u) * (1 - smooth(.86, 1, u)); })) return;
    play('departures', { at: spots.board });
    later(TURNS * .86, () => play('departures', { at: spots.board, pitch: 1.06 }));
  }

  // ---------------------------------------------------------------- everything else that is heard

  let second = 0, stood = 0, howls = 0, silent = false;
  /** Who stands at the chapel hears the room it stands in: the wind has gone, and then the music goes too. */
  const still = yes => { if (yes !== silent) sound?.hush(silent = yes, yes ? 4 : 2.5); };
  const altar = nearest(spots.chapel), windows = makePanes({ place, copies, play }), holy = () => away(car, CHURCH) < HOLY || away(car, spots.chapel) < LANE;
  function listens(dt) {
    const near = away(car, spots.chapel);
    if (away(car, spots.clock) < TICKS && (second -= dt) < 0) { second = Math.max(second + 1, 0); play('second', { at: spots.clock }); }
    sound?.shelter(mix(.3, 1, smooth(...HUSH, near)));
    sound?.lower(holy());
    stood = near < 9 && Math.abs(car.speed) < .4 ? stood + dt : 0;
    altar.level = 1 + .2 * smooth(1.5, 4, stood);
    still(stood > STILL);
    howls -= dt;
  }
  /** Snow slides from the nearest fir, or from the roof of the chapel. */
  drive.on('land', hard => {
    if (hard < HARD || clock.s < roadMeter(312) || clock.s > roadMeter(522) || place.box.distanceToPoint(point.set(car.x, car.y, car.z)) > 9) return;
    if (away(car, spots.eaves) < 14) { burst('powder', 9, spots.eaves, { wide: 1.4, out: .5, up: .1 }); later(.2, () => play('flump', { at: spots.eaves, volume: .5 })); return; }
    const fir = solids.all.filter(({ crown, off }) => crown && !off).map(one => ({ one, gap: away(one, car) - one.crown })).filter(({ gap }) => gap < FIR).sort((a, b) => a.gap - b.gap)[0]?.one;
    if (!fir) return;
    const gap = away(fir, car) || 1;
    later(.18, () => { look.shake?.(fir.at, .5, [(fir.x - car.x) / gap, (fir.z - car.z) / gap]); look.shed?.(fir); play('flump', { at: { x: fir.x, y: fir.top - fir.h * .6, z: fir.z } }); });
  });

  return {
    stands: [STAND],
    tick(dt) {
      passed += dt;
      walk(dt); traveler(dt); ice(dt); listens(dt); windows.tick(dt);
      for (const [id, one] of answers) { one.t += dt; const u = Math.min(1, one.t / one.seconds); one.run(u); if (u === 1) answers.delete(id); }
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
    },
    leave() { still(false); look.flame?.(null); flame.strength = 0; sound?.shelter(1); sound?.lower(false); },
    /** The horn. Far away a husky answers, and then an older one. Not beside the church or the chapel, and not while somebody waits at a door. */
    honk(distance, answered) {
      if (distance > 9) return false;
      const t = time();
      nods();
      if (holy() || !ahead(t) && t < GOES + 3) return true;
      if (answered || howls > 0) return true;
      howls = AGAIN;
      HOWLS.forEach((late, i) => later(late, () => play('howl', { at: spots[`husky${i}`], pitch: i ? .92 : 1.04 })));
      return true;
    },
    touch: {
      word: turns, 'ahead other': nods,
      door: () => { if (answers.has('door') || !ahead(time()) && time() < MOMENT.at(-1)[0] + 1) return; reply('door', 1, () => {}); KNOCKS.forEach(late => later(late - KNOCKS[0], () => play('knock', { at: spots.door }))); },
    },
    things: [
      ...row.map((one, i) => ({ at: one.lamp.p, r: .7, touch: () => { if (one.on && reply(one, 1.6, u => { one.more = 1.4 * hump(u ** .5); })) play('light', { at: one.lamp.p, pitch: 2 ** (TUNE[i % TUNE.length] / 12) }); } })),
      { at: spots.board, r: 1.2, touch: () => words.forEach(({ node }, i) => later(i * .3, () => turns(node))) }, { at: new T.Vector3(lake.at[0], lake.h, lake.at[1]), r: 4.5, touch: at => { if (dry > 2) { dry = 0; crack(at); } } },
      ...windows.things,
    ],
  };
}
