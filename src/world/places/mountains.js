// The mountains of the fifth chapter, see art/chapters/places/mountains.py. At the ring the 52 laps go by, and the night with them. The film can draw out the model's five seconds, see ../clock.js.
// Here is what one hears of it, and everything that answers: the runner, who has earned a rest, the loop for whoever drives it (laps.js), the lift and the run (lift.js), a bicycle that wins
// by half a wheel, a swimmer, six medals, and the peak, which gives back every horn.
import * as T from 'three';
import { distance, location, starts } from '../route.js';

const local = p => location(571, p);
import { findOf, standOf } from '../../data/finds.ts';
import { makeLaps } from './laps.js';
import { makeRunner } from './stride.js';
import { gateTurn } from './gate.js';
import { makeLift } from './lift.js';
import { breeze, makeSpring, makeSwing, smooth } from './motion.js';

const RING = 'mountains', BEGINS = 1, ENDS = 5.2, LAPS = 52, LIES = 5.98;                       // the chapter, the seconds between which the laps are written, and when the runner falls into the snow
const RUNS = .9, FALLS = 5.3, STRIDE = .21;            // the runner sets off, is done, and seconds from one foot to the other
const COMES = distance(548), HEARS = 60;                         // from this road meter on one hears the runner, and so many meters away
const PEAK = local([97, 34, 12]), ICE = local([92, 29, -8]), FAR = local([60, 40, -120]);                             // x, height and z of what gives back the horn
const NEAR = 40;                                       // meters: only the closest one within reach answers the horn
const NIGHT = starts[4], MORNING = distance(590);                      // road meters: here the night of the snow ends, and here the sun is up. For whoever climbs to the camp first it rises there
const HALF = .36, FRONT = 1.55, ALONE = 2.45, SIDE = 1.55, EDGE = 2.95, PERIOD = 1.5;            // the bicycle: half a wheel, meters from its middle to the nose of the car when both are level, how far to the right it rides, and how quick its legs are

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t, hump = u => Math.sin(Math.PI * clamp(u)), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Rain blows in over the ridge on the approach. Use the model's time for
// the clearing and real seconds for each flash and the delayed thunder.
// The first flight only borrows the runner. The car is still at the harbour.
function forecast(clock, time) {
  const at = clock.meter(RING);
  return s => {
    if (s < at - 70 || s > at + 78) return null;
    const t = time();
    if (t >= 6.25) return null;
    const here = 1 - smooth(at + 30, at + 78, s);
    const cloud = here * smooth(at - 70, at - 24, s) * (1 - smooth(4.18, 6.25, t));
    const rain = here * smooth(at - 44, at - 6, s) * (1 - smooth(4.96, 6.2, t));
    const seconds = clock.ring(RING)?.time ?? -1;
    const second = clock.cinema === 'full' && seconds >= 11.3;
    return { cloud, rain, second, age: seconds - (second ? 11.3 : 1.2) };
  };
}

export function create(world) {
  const { car, road, place, play, look, calm, cue, clock, hand, sees, say, finds, note } = world, { nodes, entry, lamps } = place, act = name => entry.acts.find(({ node }) => node === name);
  const time = clock.since(RING, 'ring', true), over = () => time() > ENDS + 1, burst = calm ? () => {} : (...how) => look.burst?.(...how);
  const weather = forecast(clock, time), runner = makeRunner(world);
  look.weather?.(weather);
  world.sound?.weather?.(weather);
  const rest = name => new T.Vector3().setFromMatrixPosition(nodes[name].userData.rest), at = name => new T.Vector3().setFromMatrixPosition(nodes[name].matrixWorld);
  const middle = rest('mate'), board = entry.panels.find(({ id }) => id === 'num:laps'), spots = { board: board ? new T.Vector3(...board.at) : middle, cup: rest('cup') };
  const posts = entry.lamps.flatMap(({ node }, i) => (/^post/.test(node) ? [lamps[i]] : []));

  let early = false;                                   // somebody has seen the sun rise from the camp, before they have come to the loop
  const answers = new Map(), soon = [], later = (seconds, run) => soon.push({ seconds, run });
  const reply = (id, seconds, run) => { if (answers.has(id)) return false; answers.set(id, { seconds, t: 0, run }); return true; };

  // ---------------------------------------------------------------- the 52 laps

  if (calm) cue(RING, 0, () => play('clack', { at: spots.board }));
  else {
    cue(RING, .02, () => play('pencil', { at: middle, volume: 1.1, pitch: .7 }));
    cue(RING, .5, () => play('clack', { at: middle, volume: .6 }));
    // one bundle of five strokes after the other, and with every bundle the cards of the board fall
    for (let n = 0; n < LAPS; n += 5) {
      const begins = BEGINS + (ENDS - BEGINS) * n / LAPS;
      cue(RING, begins, () => play('pencil', { at: middle, volume: .55, pitch: 1.25 }));
      cue(RING, begins + .32, () => { play('pencil', { at: middle, volume: .95, pitch: .95 }); play('clack', { at: spots.board, volume: .45, pitch: 1.1 }); });
    }
    cue(RING, LIES, () => { play('flump', { at: at('done'), volume: .9 }); burst('powder', 14, at('done'), { wide: 1.6, out: 1.6, up: 1.1 }); });
  }
  let foot = 0;
  /** The only thing one hears of a marathon that nobody has come to: shoes on gravel. They are there before one sees anybody, and then they stop. */
  function steps(dt) {
    const t = time(), waits = t < RUNS && clock.s > COMES && clock.s < clock.meter(RING) + 6;
    if (calm || !(waits || t >= RUNS && t < FALLS)) return;
    if ((foot -= dt) > 0) return;
    foot += STRIDE;
    if (foot < 0) foot = STRIDE;
    if (!waits) {
      if (weather(car.s)?.rain > .1) burst('water', 3, at('leg_l'), { wide: .2, out: .8, up: .8 });
      else burst('dust', 1, at('leg_l'), { wide: .5, out: .5, up: .4 });
    }
    play('step', { at: waits ? middle : at('leg_l'), volume: waits ? .5 * (1 - clamp(away(car, middle) / HEARS)) : 1.1, pitch: 1.05 });
  }

  const [chest, thumb] = ['chest', 'thumb'].map(hand);
  let breath = 0;
  /** The runner lies there and catches some breath. That takes a while. */
  function rests(dt) {
    const t = time() - LIES, slow = smooth(0, 60, t);
    if (t < 0 || calm) return;
    breath += dt / mix(.9, 3.2, slow);
    chest.size = 1 + mix(.09, .035, slow) * Math.sin(breath * 2 * Math.PI);
    if (t < 25 && Math.floor(breath) !== Math.floor(breath - dt)) burst('breath', 2, { ...at('done'), y: at('done').y + .5 }, { wide: .2, out: .15, up: .6 });
  }
  const cheers = () => reply('thumb', 1.6, u => { const up = smooth(0, .2, u) * (1 - smooth(.75, 1, u)); thumb.turn.y = -1.25 * up; });

  const sprinter = hand('runs');                       // the one who runs 52 laps in five seconds. Nobody drives through the runner: whoever is on the loop before the laps are done has it to themselves
  const laps = makeLaps({ ...world, hour: s => world.hour(s ?? (early ? MORNING : null)) }, { spots, lamps: posts, over, later, cheers }), lift = makeLift(world, { later });

  // ---------------------------------------------------------------- the bicycle

  // The starting line moved with the mountains. Keep the length of the race
  // local to the arch, since the next stretch of road grew after the finish.
  const race = act('bicycle'), from = distance(race.from), to = from + (race.to - race.from);
  const bike = hand('bicycle'), start = rest('bicycle'), pace = makeSpring({ period: PERIOD, calm: 1, at: from }), aside = makeSpring({ period: .9, calm: 1, at: ALONE });
  let rides = false, kicks = 0, age = 0;               // kicks: half turns of the pedals
  function cycles(dt) {
    age += dt;
    const s = clock.s, on = car.line === road && Math.abs(car.s - s) < 3, wins = HALF * (1 + smooth(distance(630), distance(640), s)), narrow = car.side > EDGE - SIDE;
    const level = s + FRONT + wins + Math.max(car.speed, 0) * PERIOD / Math.PI;                       // it sees the car coming, so it has got going before the car is there, and never falls behind
    if (!rides && on && level > from && s > from - 20 && s < from + 8) { rides = true; play('bicycle', { at: start, volume: .8 }); }
    if (rides && s < from - 45 && !sees(at('bicycle'), 1.5) || rides && pace.value > to - .2 && Math.abs(s - to) > 70 && !sees(at('bicycle'), 1.5)) { rides = false; pace.set(from); aside.set(ALONE); }
    const before = pace.value, goal = !rides ? from : clamp((on ? level : before) + (narrow ? 2.6 : 0), before, to);                     // it never goes back. Who reverses is waited for
    if (rides && on && before < to - 1 && level >= to - 1) note('bike');                          // half a wheel ahead, below the arch
    const now = pace.step(dt, goal), p = road.at(now, aside.step(dt, rides && on ? clamp(car.side + SIDE, ALONE, EDGE) : ALONE)), fast = (now - before) / dt, slope = Math.atan2(road.at(now + .6).y - road.at(now - .6).y, 1.2);
    kicks += dt * clamp(fast * .28, 0, 2.1);
    const sways = smooth(.6, 3, fast), waits = rides ? 1 - sways : 0;
    bike.by.set(p.x - start.x, p.y - start.y + .03 * sways * Math.abs(Math.sin(kicks * Math.PI * 2)), p.z - start.z);
    bike.turn.set(slope, p.yaw + (calm ? 0 : .10 * waits * breeze(age * 1.1)), calm ? 0 : .075 * sways * Math.sin(kicks * Math.PI * 2) + .05 * waits * breeze(age * 1.4, 2));
  }

  // ---------------------------------------------------------------- answers

  const medals = hand('medals'), hang = makeSwing({ period: 1.3, calm: .5 }), hail = hand('hail');
  let under = false;
  function chimes(dt) {
    const m = rest('medals'), now = Math.hypot(car.x - m.x, car.z - m.z) < 4.5;
    if (now && !under) { hang.push(Math.min(Math.abs(car.speed) * .16 + .5, 2)); play('medals', { at: m }); }
    under = now;
    medals.turn.x = calm ? 0 : hang.step(dt);
  }
  const waves = () => reply('hail', 2.6, u => { const up = smooth(0, .14, u) * (1 - smooth(.84, 1, u)); hail.size = up; hail.turn.z = .42 * Math.sin(u * 7 * Math.PI) * up; }) && [play('splash', { at: at('swimmer'), volume: .3, pitch: 1.4 }), burst('water', 6, at('swimmer'), { wide: .5, out: .6, up: 1 })];
  /** The cards of the board fall back to nothing, and return to where they were. */
  const shows = () => {
    const counter = world.acts.counter(place, 'laps'), was = counter.text;
    reply('board', .9, u => { counter.text = u < .5 ? '0' : was; }) && [0, .45].forEach(late => later(late, () => play('clack', { at: spots.board, volume: .8, pitch: 1.1 - late * .4 })));
  };
  /** Snow comes down from the wall behind the loop. */
  const slip = (much = 8) => { for (let k = 0; k < 3; k++) burst('powder', much, { x: ICE[0] - 3 + k * 1.6, y: ICE[1] - 4 - k * 1.3, z: ICE[2] + 4 + k * 5 }, { wide: 2.2, out: 1, up: .3 }); };

  let calls = 0;
  /** The peak answers after a moment, the glacier with a groan, and then something far away. All of them get quieter and duller. */
  function echoes() {
    if (calls > 0) return;
    calls = 5.5;
    const [peak, ice, far] = [PEAK, ICE, FAR].map(([x, y, z]) => ({ x, y, z }));
    later(.9, () => play('echo', { at: peak, volume: 1, pitch: .985 }));
    later(2.1, () => { play('echo', { at: ice, volume: .5, pitch: .96 }); play('crackle', { at: ice, volume: .7, pitch: .6 }); slip(); });
    later(4, () => play('echo', { at: far, volume: .3, pitch: .93 }));
  }

  // ---------------------------------------------------------------- what a finger finds

  const thing = (x, h, y, r, touch) => ({ at: new T.Vector3(...local([x, h, -y])), r, touch }), tap = (name, volume = 1, pitch = 1) => p => play(name, { at: p ?? car, volume, pitch });
  const cabin = local([80, 0, -34]);
  const tent = lamps.filter((_, i) => { const [x, , z] = entry.lamps[i].at; return Math.hypot(x - cabin[0], z - cabin[2]) < 2.5; });
  let burnt = 0;
  /** The lamp in the tent is what calls whoever is still down on the road. */
  function burns(dt) { burnt += dt; const much = .55 + .75 * finds.calls('expedition'); for (const lamp of tent) lamp.level = much * (calm ? 1 : 1 + .1 * Math.sin(burnt * 2.3) + .05 * Math.sin(burnt * 7.1)); }
  const lights = () => reply('tent', 2.4, u => { for (const lamp of tent) lamp.level = 1 + 1.6 * hump(u); }) && play('cloth', { at: tent[0]?.p ?? car, volume: .9 });
  const things = [
    thing(79.8, 21.6, 31.2, 2.6, lights), thing(83.7, 20.6, 34.5, 1.3, tap('rustle')), thing(86.2, 21.2, 41.9, 1, tap('clack', .8, .8)), thing(83.2, 22, 43, 1.3, tap('creak', .8)),
    thing(66, 14, 3.5, 2.8, () => lift.calls()), thing(79.8, 15.2, -21.5, 2.2, tap('clack', .7)), thing(93, 25, -12, 6, p => { slip(12); play('fump', { at: p, volume: .9 }); }),
    { at: spots.board, r: 1.7, touch: shows },
  ];

  const camp = standOf('expedition', calm);
  let groans = 14, last = null;
  return {
    things,
    // The cable crosses the camp's parking area before setting the car down.
    // Keep its camera until the sling has released the car.
    get busy() { return lift.rides; },
    /** The light rises over the route map and the peak behind camp. */
    stands: [{
      ...camp,
      begins: () => { if (clock.s < MORNING) early = true; if (last === 'camp') return; groans = Math.min(groans, 4.5); last = 'camp'; say(findOf('expedition').words, { aside: true }); say('I’ve thought about climbing Denali.', { aside: true }); },
    }],
    touch: {
      'done chest thumb': cheers, 'chair': () => lift.claps(), 'trolley sling rope': () => lift.calls(), cup: () => laps.falls(), medals: () => { hang.push(1.6); play('medals', { at: at('medals') }); },
      'swimmer hail': waves, bicycle: () => play('bicycle', { at: at('bicycle'), volume: .8 }), boarder: () => play('whoosh', { at: at('boarder'), volume: .5 }), 'pencil': () => play('pencil', { at: middle, volume: 1, pitch: .8 }),
    },
    tick(dt) {
      burns(dt); runner(dt);
      steps(dt); rests(dt); laps.tick(dt); lift.tick(dt); cycles(dt); chimes(dt);
      if (!answers.has('hail')) hail.size = 0;
      sprinter.size = !over() && (laps.on || away(car, middle) < 14.4) ? 0 : 1;
      sprinter.turn.y = !calm && clock.cinema === 'full' ? gateTurn(clock.elapsed) : 0;
      for (const [id, one] of answers) { one.t += dt; const u = Math.min(1, one.t / one.seconds); one.run(u); if (u === 1) answers.delete(id); }
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
      calls -= dt;
      if (clock.s > MORNING || clock.s < NIGHT) early = false;
      if (away(car, camp.at) > 20) last = null;
      if (!calm && (groans -= dt) < 0 && clock.s > distance(530) && clock.s < distance(640)) { groans = 50 + 45 * Math.random(); if (time() > 9 || time() < 0) play('glacier', { at: { x: ICE[0], y: ICE[1], z: ICE[2] }, volume: .8 }); }
    },
    honk(_, answered) {
      if (answered || clock.s < distance(530) || clock.s > distance(668)) return false;
      echoes();
      // one of them says something too: the closest
      const [[far, answer]] = [[away(car, at('done')), over() && !laps.on ? cheers : () => {}], [away(car, at('swimmer')), waves], [away(car, rest('chair0')), () => lift.claps()], [away(car, rest('medals')), () => { hang.push(1.2); play('medals', { at: at('medals') }); }]].sort((a, b) => a[0] - b[0]);
      if (far < NEAR) later(.3, answer);
      return true;
    },
  };
}
