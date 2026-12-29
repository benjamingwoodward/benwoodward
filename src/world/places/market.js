import { distance as roadMeter } from '../route.js';
// The market of the third chapter, see art/chapters/places/market.py: a shut street, until one white parcel comes down the slide and into the trunk of the car. Then everything opens.
// That is in the model itself, see ../acts.js. Here is what one hears of it, the end of the parcel's way, because the car may stand anywhere, and what answers: the shutters, the vending
// machine, the counter on the roof, the school, and the empty place in the trophy case.
import { makeRecess } from './recess.js';
import { makeSearchDesk } from './search-desk.js';
import * as T from 'three';

const RING = 'market', WAKE = 2.65;                    // the chapter whose ring lets the parcel come, and the seconds after which it lies in the trunk
const BREATH = 8, SOFT = .4;                           // meters before the ring where the music goes silent, and how gently. It comes back together with the lamps
const HOPS = 2.0, SHRINKS = 2.4, GONE = 9;             // seconds: from here on the parcel knows where the car is, and gets smaller. If the car is so many meters away, nobody sees it fly
const OPENS = 1.2, CLOSES = 3.25;                      // seconds: the trunk
const ENDS = 5;                                        // seconds until everything is open and the counter stands still
const HEARS = 46, KIDS = 26, SWING = 20, SQUEAKS = 2.6;                                         // meters from which the horn and the swing are heard, and seconds between two squeaks
const LETS = 8;                                        // every so many bags, the vending machine lets two of them go
const RAD = Math.PI / 180, PAPER = ['#fbf8f0', '#ff4f1f', '#ffd070', '#8fd0c4'];
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = t => t * t * (3 - 2 * t), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), hump = u => Math.sin(Math.PI * clamp(u));

/** What is heard: seconds after the stop, what, where, how loud, how high. */
const MOMENT = [
  [.45, 'ding', 'door'], [.5, 'latch', 'door', .6, .8], [1.27, 'chute', 'slide'], [1.47, 'tally', 'counter', 1.5], [2.2, 'parcel', 'foot', .4, 1.25], [2.6, 'register', 'dollar'], [2.66, 'clack', 'foot', .6, .8],
  [2.68, 'counting', 'counter'], [2.75, 'slats', 'stand0'], [2.78, 'plop', 'heap0', .8, .8], [2.85, 'rollgate', 'gate'], [3, 'slats', 'stand1', 1, 1.08], [3.2, 'van', 'van1'], [3.33, 'plop', 'heap1', .8, .9],
  [3.63, 'plop', 'heap2', .8, 1], [4.1, 'rollover', 'counter'], [4.2, 'van', 'van0', 1, .92],
];

export function create(world) {
  const { car, road, place, play, look, calm, cue, clock, hand, spot, sound, parcel } = world;
  const { nodes, entry, lamps } = place, time = clock.since(RING, 'ring', true), over = () => time() > ENDS, point = new T.Vector3();
  const spots = Object.fromEntries(['door', 'slide', 'school', 'sweets', 'vending', 'gate', 'counter', 'foot', 'swings', 'prize'].map(id => [id, spot(id)]));
  const hands = Object.fromEntries(['first', 'stand0', 'stand1', 'gates', 'flap', 'wave', 'seller', 'kid0', 'kid1', 'coil0', 'coil1', 'sweet0', 'sweet1', 'crank', 'wheel0', 'wheel1', 'wheel2', 'wheel3', 'wheel4',
    'minutes', 'hours', 'third', 'heap0', 'heap1', 'heap2', 'swing'].map(id => [id, hand(id)]));
  const recess = makeRecess(world, hands);
  makeSearchDesk(world);
  /** Where something is: a point that the model has marked, or the middle of a part. */
  const at = name => spots[name] ?? new T.Vector3().setFromMatrixPosition(nodes[name].matrixWorld);
  const nearest = p => lamps.reduce((a, b) => (a.p.distanceTo(p) < b.p.distanceTo(p) ? a : b)), prize = nearest(spots.prize), till = nearest(at('dollar')), burst = calm ? () => {} : (...how) => look.burst?.(...how);

  // ---------------------------------------------------------------- the first parcel

  for (const [late, name, where, volume, pitch] of MOMENT) if (!calm || ['ding', 'clack'].includes(name)) cue(RING, late, () => play(name, { at: at(where), volume, pitch }));
  cue(roadMeter(206), .35, () => play('zip', { at: spots.sweets, volume: .8 }));
  cue(roadMeter(206), .8, () => play('cloth', { at: spots.sweets, volume: .8 }));
  cue(roadMeter(213), 0, () => play('schoolbell', { at: spots.school }));
  cue(RING, OPENS, () => parcel.open());
  cue(RING, WAKE, () => { parcel.land(!calm && away(car, spots.foot) < GONE); });
  cue(RING, CLOSES, () => parcel.close());

  const ring = road.at(clock.meter(RING));
  let silent = false;
  /** No music from the last meters before the stop until the lamps go on: nothing has been sold yet, and one should hear that. The machines of the depot do not run either. */
  function listens() {
    const t = time(), waits = !calm && t < WAKE - .05 && (t >= 0 || away(car, ring) < BREATH && parcel.state === 'none');
    if (waits !== silent) sound?.hush(silent = waits, SOFT);
    sound?.still(RING, t < WAKE);
  }

  const flight = hands.first, [x, y, z] = entry.acts.find(({ node }) => node === 'first').keys.at(-1).at, end = new T.Vector3().setFromMatrixPosition(nodes.first.userData.rest).add(point.set(x, z, -y));
  /** The last hop is bent, so that it ends in the trunk of the car, wherever that is by now. */
  function flies() {
    const t = time();
    flight.by.set(0, 0, 0); flight.size = 1; flight.turn.y = 0;
    if (t < HOPS || t > WAKE + .1) return;
    const { x, y, z } = parcel.mouth;
    if (Math.hypot(x - end.x, z - end.z) > GONE) { flight.size = 0; return; }                    // nobody waits for it: it is simply there
    const near = smooth(clamp((t - HOPS) / (WAKE - HOPS)));
    flight.by.set(x, y, z).sub(end).multiplyScalar(near);
    flight.turn.y = near * (car.yaw - Math.round(car.yaw / Math.PI) * Math.PI);                   // its band looks out of the trunk, and it has one in front and one at the back
    flight.size = 1 + (parcel.size - 1) * smooth(clamp((t - SHRINKS) / (WAKE - SHRINKS)));
  }

  // ---------------------------------------------------------------- answers

  /** What answers right now: every thing has one answer at a time. run(u) gets how far it is, 0 to 1, and in the end once more 1. */
  const answers = new Map(), soon = [], later = (seconds, run) => soon.push({ seconds, run });
  const reply = (id, seconds, run) => { if (answers.has(id)) return false; answers.set(id, { seconds, t: 0, run }); return true; };
  const HAND = .24, HALF = 1.0;                        // radians: a hand's width, and half way down

  /** One shutter. Before the first parcel it lifts a little, and nobody is there yet. After it, it claps. */
  function shutter(id) {
    const shut = !over(), gate = id === 'gates', goes = u => (shut ? -HAND * hump(u * 1.15) : HALF * hump(u) * (gate ? .7 : 1));
    if (!reply(id, shut ? .5 : .62, u => { hands[id].turn.x = goes(u); })) return;
    const p = gate ? spots.gate : at(id);
    play(gate ? 'rollgate' : 'slats', { at: p, volume: shut ? .4 : .7, pitch: shut ? .8 : 1.15 });
    later(shut ? .42 : .3, () => play('clack', { at: p, volume: shut ? .5 : .4, pitch: .8 }));
  }
  /** An arm goes up and waves. */
  const lifts = id => reply(id, 1.7, u => { const up = smooth(clamp(Math.min(u * 6, (1 - u) * 5))); hands[id].turn.set(-160 * RAD * up, 0, .34 * Math.sin(u * 6 * Math.PI) * up); });
  const jumps = id => reply(id, .95, u => { hands[id].at.y = .34 * Math.abs(Math.sin(u * 2 * Math.PI)); }) && [.02, .48].forEach(late => later(late, () => play('step', { at: at(id), volume: .5, pitch: 1.2 })));
  const kids = () => { jumps('kid0'); later(.14, () => jumps('kid1')); };

  let bags = 0;
  /** The spiral turns, and one bag falls out of it. */
  function sweet(id = bags % 2) {
    const bag = hands[`sweet${id}`], coil = hands[`coil${id}`], twice = (bags + 1) % LETS === 0;
    if (!reply(`sweet${id}`, 2.3, u => {
      const push = clamp(u / .5), drop = clamp((u - .5) / .17), fresh = clamp((u - .8) / .2);
      coil.turn.z = -4 * Math.PI * smooth(push);
      if (u < .8) { bag.at.set(0, -1.15 * drop * drop, .26 * smooth(push)); bag.turn.x = .7 * drop; bag.size = u < .76 ? 1 : 0; }
      else { bag.at.set(0, 0, -.3 * (1 - smooth(fresh))); bag.turn.x = 0; bag.size = smooth(fresh); }
    })) return;
    bags++;
    play('coil', { at: spots.vending });
    later(1.5, () => play('plop', { at: spots.vending, volume: .9 }));
    if (twice) later(.5, () => { sweet(1 - id); play('ding', { at: spots.vending, volume: .7 }); });
  }

  /** The wheels go round once and show the same number again. Before the first parcel only the crank rattles. */
  function count() {
    const shut = !over();
    if (!reply('counter', shut ? .5 : 1.5, u => {
      if (shut) { hands.crank.turn.x = -.5 * hump(u); return; }
      hands.crank.turn.x = -4 * Math.PI * smooth(u);
      for (let i = 0; i < 5; i++) hands[`wheel${i}`].turn.x = 2 * Math.PI * smooth(clamp(u * 1.35 - (4 - i) * .07)) * (u < 1);
    })) return;
    if (shut) { play('tally', { at: spots.counter, volume: 1.2, pitch: .8 }); return; }
    play('counting', { at: spots.counter });
    later(1.3, () => play('ding', { at: spots.counter }));
  }

  /** The bell of the school. Its clock runs once around, because the last lesson is over sooner that way. */
  function rings() {
    if (!reply('school', 2.2, u => { const goes = smooth(u) * (u < 1); hands.minutes.turn.z = -4 * Math.PI * goes; hands.hours.turn.z = -4 * Math.PI / 12 * goes; })) return;
    play('schoolbell', { at: spots.school, volume: 2 });
    later(.5, kids);
  }

  /** Over the empty place in the trophy case the lamp gets bright for a moment. Later the cup turns there. */
  function shines() {
    const won = nodes.third.visible;
    if (!reply('prize', won ? 1.8 : 1.3, u => { prize.level = 1 + 1.9 * hump(u); if (won) hands.third.turn.y = 2 * Math.PI * smooth(u) * (u < 1); })) return;
    play(won ? 'twinkle' : 'latch', { at: spots.prize, volume: won ? 1 : .5, pitch: 1.4 });
  }
  const sells = () => reply('dollar', .9, u => { till.level = 1 + 1.4 * hump(u); }) && play('register', { at: at('dollar') });
  const thumps = id => reply(id, .5, u => { hands[id].size = 1 + .07 * Math.sin(u * 3 * Math.PI) * (1 - u); }) && (play('parcel', { at: at(id), pitch: .85 }), burst('dust', 3, at(id), { wide: .9, out: .8, up: .6 }));
  const pushes = () => reply('swing', 5.2, u => { hands.swing.turn.x = 16 * RAD * Math.sin(u * 4 * Math.PI) * hump(u); }) && play('squeak', { at: at('swing') });
  /** The first shop closes for a moment, and opens again. */
  const zips = () => reply('flap', 1.3, u => { hands.flap.turn.x = 62 * RAD * hump(u); }) && (play('zip', { at: spots.sweets }), lifts('seller'));

  let squeak = 0;
  return {
    tick(dt) {
      recess.tick(dt); listens(); flies();
      for (const [id, one] of answers) { one.t += dt; const u = Math.min(1, one.t / one.seconds); one.run(u); if (u === 1) answers.delete(id); }
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
      if (!calm && away(car, spots.swings) < SWING && (squeak -= dt) < 0) { squeak = SQUEAKS; play('squeak', { at: spots.swings, volume: .28, pitch: .92 }); }
    },
    leave() { if (silent) sound?.hush(silent = false); },
    /** The horn. The shutters answer it one after the other, away from the car, and whoever is there lifts an arm. */
    honk(distance, answered) {
      if (answered || clock.s > roadMeter(300)) return false;
      const list = ['stand0', 'stand1', 'gates'].map(id => ({ id, far: away(car, id === 'gates' ? spots.gate : at(id)) })).filter(({ far }) => far < HEARS).sort((a, b) => a.far - b.far);
      list.forEach(({ id }, i) => later(.12 + i * .16, () => shutter(id)));
      if (over()) later(.35, () => lifts('wave'));
      if (away(car, spots.sweets) < KIDS) { later(.25, () => lifts('seller')); later(.4, kids); }
      return list.length > 0;
    },
    touch: {
      'stand gates': id => shutter(id.startsWith('gates') ? 'gates' : id), 'sweet coil': id => sweet(+id.at(-1)), 'wheel crank': count, 'minutes hours': rings, third: shines, dollar: sells,
      heap: thumps, kid: jumps, 'seller flap': zips, wave: () => lifts('wave'), swing: pushes, van: id => play('toot', { at: at(id), pitch: id === 'van0' ? .85 : 1 }),
    },
    things: [
      { at: recess.seller, r: .65, touch: zips },
      { at: recess.pupil, r: .52, touch: () => jumps('kid0') },
      { at: recess.girl, r: .51, touch: () => jumps('kid1') },
      { at: spots.vending, r: 1.7, touch: () => sweet() }, { at: spots.counter, r: 3.2, touch: count }, { at: spots.school, r: 1.7, touch: rings }, { at: spots.sweets, r: 2.4, touch: zips }, { at: spots.prize, r: 1.3, touch: shines },
    ],
  };
}
