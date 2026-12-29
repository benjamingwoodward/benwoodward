import { location, distance as roadMeter } from '../route.js';
const local = p => location(872, p);
// The seventh chapter, see art/chapters/places/desert.py: a street of houses that all look the same. One door after the other opens when the car comes along. Then a garage opens, a machine says hello, and every
// phone in the street rings at once. The doors, the garage and the board move by themselves, see ../acts.js. Here is what one hears of it, what comes in numbers (mailboxes, signs, the marks of a phone that
// rings: art/places/street.py), the orange light that leaves the street along the wires, and what answers: houses, horn, mailboxes, the phone booth, and the machine itself, which one can talk to.
import * as T from 'three';
import { lasts, speaking } from '../sound/speech.js';
import { STEP } from '../sound/numbers.js';
import { makeSpring } from './motion.js';
import { makeShed } from './shed.js';
import { makeWellhead } from './wellhead.js';
import { makeTippers, makeWeed, makeWire } from './street.js';

const RING = 'desert';
const KNOCK = .5, FIRST = 1.35, OPEN = 2.1, SAYS = 2.85, CALLS = 3.3, STOPS = 6.35, BOOKED = 5, COUNT = 6, STANDS = 8.3, STILL = [8.22, 9.45], WORKS = 9.6;        // seconds after the stop, see desert.py
const NEXT = .16;                                      // seconds from one phone to the next, away from the garage
const NEAREST = [6, 7, 4, 5, 2, 3, 0, 1], OWN = 8;     // the houses in the order in which their phones begin, and the one with the garage
const BEATS = ['rr......rr......', '....rr......rr..', '..rr......rr....', '......rr......rr', 'rr..rr..rr..rr..'];                                             // as in ../sound/texas.js
const SCALE = [0, 4, 7, 9, 12, 16, 19, 24];            // half tones: every door is a note higher
const SUM = 1040000, RUNS = 2.3;
const LEAVES = roadMeter(877.5), ENDS = roadMeter(941), AHEAD = 30;          // road meters where the orange light sets out and where it goes out, and how far it runs ahead of the car
const BARS = 13, CALM = 7;                             // lines of the voice. Seconds between two calls, once everything has been said
const HEARS = 44, BOOTH = 17, STAYS = 4.4;             // meters: the horn, the phone that begins to ring when a car comes, and who stops beside it
const RAD = Math.PI / 180, ASKS = '“Hi, do you have a minute?”', ANSWERS = ['Are you a real person?', 'I’m not interested.', 'Can you come on Tuesday?'];
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = t => t * t * (3 - 2 * t), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), hump = u => Math.sin(Math.PI * clamp(u)), up = half => 2 ** (half / 12);

export function create({ car, solids, place, play, look, calm, cue, clock, hand, spot, sound, say, talk, copies, acts, stage: { ground } }) {
  const { entry } = place, time = clock.since(RING, 'ring', true), over = () => time() > WORKS, burst = calm ? () => {} : (...how) => look.burst?.(...how);
  const list = (name, n) => Array.from({ length: n }, (_, i) => spot(name + i)), phones = list('phone', 9), boxes = list('box', 9), lawns = list('sold', 9), drops = list('drop', 9), poles = list('pole', 4), out = list('out', 5);
  const voice = spot('voice'), desk = spot('desk'), booth = spot('booth'), tower = spot('tower'), hose = spot('sprinkler'), middle = new T.Vector3(...local([58, 24, 117.6])), garage = new T.Vector3(...local([72.1, 23, 109.6])), board = new T.Vector3(...local([72.1, 25.4, 110.7]));
  const houses = Array.from({ length: 8 }, (_, i) => hand(`h${i}`)), doors = Array.from({ length: 8 }, (_, i) => hand(`d${i}`)), light = hand('call'), receiver = hand('receiver'), pump = hand('pump'), counter = acts.counter(place, 'sales');
  const south = i => i === 1 || i === 3 || i === 5 || i === 6, yaw = i => (south(i) ? Math.PI : 0), at = new T.Vector3();

  // ---------------------------------------------------------------- answers

  const answers = new Map(), soon = [], later = (seconds, run) => soon.push({ seconds, run });
  const reply = (id, seconds, run) => { if (answers.has(id)) return false; answers.set(id, { seconds, t: 0, run }); return true; };
  const shed = makeShed({ car, solids, place, play, calm, spot, hand, say, reply, later, burst });
  const wellhead = makeWellhead({ place, copies, solids }, ground);

  // ---------------------------------------------------------------- what comes in numbers

  let set = null, brought = false;
  const tips = makeTippers({ car, calm, falls: ({ name, position }, fast) => { play(name === 'mailbox' ? 'clack' : 'fold', { at: position, volume: clamp(.4 + fast * .06), pitch: name === 'mailbox' ? .8 : .9 }); if (name === 'mailbox') { play('boing', { at: position, volume: .35 }); flags.set(boxes.findIndex(p => away(p, position) < .1), 5); } } });
  const flags = new Map();                             // house: seconds for which its flag still stays up
  const jumps = Array.from({ length: 9 }, () => makeSpring({ period: .42, calm: .42 }));
  async function bring() {
    brought = true;
    const things = await copies.bring('street', { mailbox: 9, flag: 9, rings: 11, sold: 9, no: 1, bar: BARS, spark: 8, weed: 1 });
    boxes.forEach((p, i) => {
      const box = things.mailbox[i], flag = things.flag[i];
      box.position.copy(p); box.rotation.y = yaw(i); box.visible = flag.visible = true;
      box.add(flag); flag.position.set(.18, 1.12, .12);
      tips.add(box, { most: 1.05 });
    });
    lawns.forEach((p, i) => { const sign = things.sold[i]; sign.position.copy(p); sign.rotation.y = yaw(i) + (south(i) ? -42 : 42) * RAD; tips.add(sign, { most: 1.15, wide: .5 }); });
    phones.forEach((p, i) => { const mark = things.rings[i]; mark.position.set(p.x, p.y + .35, p.z); mark.rotation.y = yaw(i); });
    const no = things.no[0]; no.position.copy(spot('no')); no.rotation.y = Math.PI + 40 * RAD; no.visible = true; tips.add(no, { most: 1.15, wide: .5 });
    things.bar.forEach((bar, i) => bar.position.set(voice.x + (i - (BARS - 1) / 2) * .29, voice.y, voice.z));
    set = { ...things, weed: makeWeed({ thing: things.weed[0], car, ground, calm, field: { x: [27, 91].map(x => local([x, 0, 0])[0]), z: [114.6, 120.8].map(z => local([0, 0, z])[2]) }, bounces: (p, fast) => burst('dust', 2, p, { wide: .3, out: .5, up: .3 + fast * .08 }) }) };
  }

  // ---------------------------------------------------------------- phones

  const rings = phones.map(() => ({ from: Infinity, until: 0, beats: BEATS[4] })), began = { t: 0 };
  /** The phone of this house rings, from in so many seconds on. beats: when, as sixteenths of the music. */
  function calls(i, late, seconds, beats) { rings[i].from = began.t + late; rings[i].until = began.t + late + seconds; rings[i].beats = beats; if (!calm) flags.set(i, late + seconds + 1.5); }
  /** Every phone in the street, for so many seconds. */
  const street = seconds => { play('street', { at: middle }); [...NEAREST, OWN].forEach((house, i) => calls(house, i * NEXT, seconds - i * NEXT, BEATS[i % 5])); };
  const ringsAt = i => { const { from, until, beats } = rings[i], t = began.t; if (t < from || t > until) return 0; const k = Math.floor((t - from) / STEP), first = beats[(k + 15) % 16] !== 'r'; return beats[k % 16] === 'r' ? clamp(((first ? 0 : 1) + (t - from) / STEP % 1) / 2, .02, 1) : 0; };
  const one = (i, volume = 1) => { if (rings[i].until > began.t) return; calls(i, 0, STEP * 6.2, 'rr..rr..........'); play('rings', { at: phones[i], volume }); };
  function shakes() {
    for (let i = 0; i < 9; i++) {
      const u = ringsAt(i), mark = set?.rings[i];
      if (houses[i]) houses[i].turn.z = !calm && u ? (.3 + .4 * (1 - u)) * RAD * Math.sin(began.t * 74 + i) : 0;
      if (mark && (mark.visible = u > 0)) mark.scale.setScalar(calm ? 1 : .5 + .62 * u);
    }
  }

  // ---------------------------------------------------------------- light on the wires

  const poleOf = i => poles.reduce((a, b) => { const x = drops[i].x + (south(i) ? 2.1 : -2.1) - 5.5; return Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b; });
  const ways = NEAREST.map(i => {                      // from the garage up to its post, along the posts, and down to this house
    const from = poles.indexOf(poleOf(OWN)), to = poles.indexOf(poleOf(i)), step = Math.sign(to - from) || 1, between = [];
    for (let k = from; k !== to + step; k += step) between.push(poles[k]);
    return makeWire([drops[OWN], ...between, drops[i]], .4);
  });
  const sparks = ways.map(() => ({ from: Infinity, long: .5 })), sends = (k, late, long = .5) => { if (!calm) Object.assign(sparks[k], { from: began.t + late, long }); };
  function runs() {
    sparks.forEach(({ from, long }, k) => {
      const spark = set?.spark[k], u = (began.t - from) / long;
      if (!spark || !(spark.visible = u > 0 && u < 1)) return;
      ways[k].at(u * ways[k].length, spark.position);
      spark.scale.setScalar(.7 + .5 * hump(u));
    });
  }

  const wire = makeWire([drops[OWN], poles[3], ...out], [.35, .3, .45, .45, .45, .45]), start = drops[OWN], bright = { on: false, far: 0, gone: 0, trail: 0 };
  light.size = 0;
  /** The marks of a phone that rings, on both sides of the light, as whoever drives behind it sees them. */
  function marks() {
    const u = began.t * 1.9 % 1, shows = light.size > .3 && u < .8, dx = at.x - car.x, dz = at.z - car.z, turn = Math.atan2(-dz, dx);
    [9, 10].forEach((n, side) => { const mark = set?.rings[n]; if (!mark || !(mark.visible = shows)) return; mark.position.copy(at); mark.rotation.y = turn + side * Math.PI; mark.scale.setScalar(.38 + .4 * u); });
  }
  /** One orange light runs ahead along the wires, out of the street: a call for somebody further on. It waits for whoever drives slowly, and goes out where the wires end. */
  function leads(dt) {
    const t = time(), { s } = clock;
    if (calm || !bright.on && !(t > STANDS && s > LEAVES && s < ENDS - 20 && !bright.gone)) { if (t < 1) bright.gone = 0; return; }
    if (!bright.on) { bright.on = true; bright.far = 0; bright.gone = 0; play('runs', { at: start }); }
    const there = roadMeter(868) + (ENDS - roadMeter(868)) * bright.far / wire.length, fast = clamp(9 + (s + AHEAD - there) * 1.3, 0, 30);
    bright.far = Math.min(bright.far + fast * dt, wire.length);
    if (bright.far >= wire.length) bright.gone += dt;
    wire.at(bright.far, at);
    at.y += .3 + .06 * Math.sin(began.t * 7);
    light.by.subVectors(at, start);
    light.size = clamp(bright.far / 2) * (1 - smooth(clamp(bright.gone / .7))) * (1 + .12 * Math.sin(began.t * 19));
    look.flame?.(at, 1.1 * light.size);
    if ((bright.trail -= dt) < 0) { bright.trail = .05; burst('spark', 2, at, { wide: .12, out: .5, up: .5, colors: ['#ffd070', '#ff8a3c', '#ff4f1f'] }); }
    if (bright.gone > .7 || s < LEAVES - 30) { bright.on = false; bright.gone = 1; light.size = 0; look.flame?.(null); }
    marks();
  }

  // ---------------------------------------------------------------- the machine

  let line = null, waits = CALM;                       // what it says right now: { name, t }
  function speaks(name, where = voice, volume = 1) { play(name, { at: where, volume }); if (where === voice) line = { name, t: 0 }; }
  function waves(dt) {
    if (line && (line.t += dt) > lasts(line.name) + .4) line = null;
    const loud = calm ? .55 : line ? speaking(line.name, line.t) : 0, open = time() > OPEN + .1;
    set?.bar.forEach((bar, i) => {
      bar.visible = open;
      const wide = 1 - Math.abs(i - (BARS - 1) / 2) / (BARS / 2 + .6), own = calm ? .55 + .45 * Math.sin(i * 2.4) : .55 + .45 * Math.sin(began.t * (21 + i * 1.7) + i * 2.1);
      bar.scale.y += (.07 + .03 * Math.sin(began.t * 2.2 + i * .7) + 1.75 * loud * wide * own - bar.scale.y) * clamp(dt * 26);
    });
  }
  const busy = () => talk?.open;
  function sells(i, late = 0) { later(late, () => { if (set && !set.sold[i].visible) { set.sold[i].visible = true; jumps[i].set(0); burst('dust', 5, lawns[i], { wide: .5, out: .9, up: .8 }); } play('stamp', { at: lawns[i], volume: .8 }); }); }
  /** Somebody picks up. */
  function talks(left = [0, 1, 2]) {
    if (!talk || !over() || left.length === 3 && busy()) return;
    play('latch', { at: voice, volume: .7 });
    talk.ask(ASKS, left.map(k => ANSWERS[k]), picked => {
      const k = left[picked];
      later(.35, () => { speaks(['no', 'goodbye', 'tuesday'][k]); say(['“No.”', '“All right. Goodbye.”', '“Tuesday at four. See you then.”'][k], { hold: [1.5, 2, 2.6][k], aside: true }); });
      if (k === 0) later(2.4, () => { if (away(car, voice) < 30) talks(left.filter(other => other)); });
      if (k === 2) { booked = true; sells(OWN, 2.2); }
    }, { gone: () => away(car, voice) > 26, begins: () => speaks('hello') });
  }
  let booked = false, sum = null;
  /** The board counts once more. */
  function counts() { if (!over() || sum !== null) return; sum = 0; play('million', { at: board, volume: .7 }); }
  function adds(dt) {
    if (sum === null || !counter) return;
    sum += dt / RUNS;
    counter.text = sum < 1 ? '$' + Math.round(SUM * smooth(clamp(sum))).toLocaleString('en-US') : null;
    if (sum > 1.4) sum = null;
  }

  // ---------------------------------------------------------------- the moment

  for (const { node, when } of entry.acts.filter(({ node }) => /^d\d$/.test(node))) {
    const i = +node[1], p = phones[i], front = { x: p.x + (south(i) ? -1.75 : 1.75), y: p.y, z: p.z + (south(i) ? -.4 : .4) };
    cue(when, when === RING ? .3 : 0, () => play('rap', { at: front, volume: calm ? .5 : 1 }));
    cue(when, when === RING ? .85 : KNOCK, () => { play('porch', { at: front, pitch: up(SCALE[i]) }); play('latch', { at: front, volume: .5, pitch: .9 }); });
  }
  cue(RING, FIRST, () => sells(7));
  if (!calm) {
    cue(RING, OPEN, () => play('rollgate', { at: garage }));
    cue(RING, OPEN + 1.05, () => play('clack', { at: garage, volume: .8, pitch: .8 }));
    cue(RING, SAYS, () => speaks('hello'));
    cue(RING, CALLS, () => { street(STOPS - CALLS); NEAREST.forEach((_, k) => sends(k, Math.max(k * NEXT - .45, 0))); });
    cue(RING, 1, () => set?.weed.blow(5));
  }
  [6, 4, 5, 2, 3, 0, 1].forEach((house, i) => cue(RING, BOOKED + i * .13, () => { sells(house); play('plink', { at: lawns[house], volume: .5, pitch: up([0, 2, 4, 7, 9, 12, 14][i]) }); }));
  cue(RING, COUNT, () => play('million', { at: board }));

  let silent = false;
  function listens() { const t = time(), quiet = !calm && t > STILL[0] && t < STILL[1]; if (quiet !== silent) sound?.hush(silent = quiet, .25); }
  function signs(dt) {
    if (!set) return;
    const t = time();
    set.sold.forEach((sign, i) => {
      const own = i === OWN ? booked : t > (i === 7 ? FIRST : BOOKED + .9);                            // whoever comes back finds them, and before the stop there are none
      if (own && !sign.visible) { sign.visible = true; jumps[i].set(1); } else if (t < 0 && i !== OWN) sign.visible = false;
      if (sign.visible) sign.scale.y = Math.max(calm ? 1 : jumps[i].step(dt, 1), .02);
    });
    set.flag.forEach((flag, i) => {
      const left = Math.max((flags.get(i) ?? 0) - dt, 0), goal = left > 0 ? 0 : -Math.PI / 2;
      flags.set(i, left);
      flag.rotation.x += (goal - flag.rotation.x) * (calm ? 1 : clamp(dt * 14));
    });
  }

  // ---------------------------------------------------------------- what goes on by itself

  let sprays = 0, rang = 0, stood = 0, lifted = 0, heard = false;
  function sprinkles(dt) {
    if (calm || away(car, hose) > 34) return;
    const was = Math.floor(sprays / STEP); sprays = (sprays + dt) % (STEP * 32);
    const k = Math.floor(sprays / STEP);
    if (k === was) return;
    const n = k % 16, turn = n < 12 ? -1.9 + n / 11 * 3.4 : 1.5 - (n - 11) / 4 * 3.4;
    burst('water', n < 12 ? 4 : 2, hose, { wide: .06, out: .35, up: 2.9, vx: 3.4 * Math.cos(turn), vz: 3.4 * Math.sin(turn) });
  }
  /** The machine works on, long after everybody has gone home. */
  function works(dt) {
    if (calm || !over() || busy() || away(car, middle) > 46 || (waits -= dt) > 0) return;
    waits = CALM + 4 * Math.random();
    const k = Math.floor(Math.random() * NEAREST.length);
    speaks('hello', voice, .45); sends(k, .75, .6); later(1.35, () => one(NEAREST[k], .55));
  }
  /** The last phone on the way out. */
  function boothRings(dt) {
    const far = away(car, booth);
    if (far > 45) { heard = false; stood = 0; return; }
    if (far < BOOTH && !heard && !lifted && !calm) { heard = true; play('rings', { at: booth }); later(1.6, () => play('rings', { at: booth, volume: .8 })); reply('booth', 2.8, u => { receiver.turn.z = .22 * Math.sin(u * 60) * hump(u); }); }
    stood = far < STAYS && Math.abs(car.speed ?? 0) < .4 ? stood + dt : 0;
    if (stood > 1 && !rang) { rang = 1; lifts(); }
    if (far > 14) rang = 0;
    lifted = Math.max(0, lifted - dt);
  }
  /** Somebody takes the receiver: the machine is on the line. */
  function lifts() {
    if (!reply('lifts', 4.6, u => { const k = smooth(clamp(Math.min(u * 9, (1 - u) * 6))); receiver.at.set(0, .85 * k, .3 * k); receiver.turn.x = -.5 * k; })) return;
    lifted = 5; play('latch', { at: booth }); later(4.2, () => play('clack', { at: booth, volume: .5 }));
    later(.45, () => { speaks('ants', booth); say('“Hi, do you have a minute? It’s about your ants.”', { hold: 3.4, aside: true }); });
  }

  const spin = id => reply(id, .55, u => { doors[+id[1]].turn.y = (south(+id[1]) ? 1 : -1) * .5 * hump(u); }), before = i => time() < 0 && clock.s < entry.acts.find(({ node }) => node === `d${i}`)?.when;
  return {
    touch: {
      ...shed.touch,
      h: id => one(+id[1]),
      d: id => { const i = +id[1]; if (before(i)) { play('rap', { at: phones[i], volume: .8 }); return; } if (spin(id)) { play('rap', { at: phones[i] }); play('latch', { at: phones[i], volume: .4 }); } },
      receiver: lifts, board: counts, sales: counts, garage: () => play('sheet', { at: garage, volume: .4, pitch: 1.2 }),
      pump: () => reply('pump', 2.6, u => { pump.turn.x = .13 * Math.sin(u * 6 * Math.PI) * hump(u); }) && play('squeak', { at: new T.Vector3(...local([116, 29, 89])), pitch: .7 }),
    },
    things: [
      ...shed.things, { at: voice, r: 2.3, touch: () => talks() }, { at: board, r: 1.9, touch: counts }, { at: booth, r: 1.3, touch: lifts }, { at: desk, r: .9, touch: () => play('rings', { at: desk }) },
      { at: tower, r: 3.6, touch: () => { if (reply('tower', 1.2, () => {})) { play('tank', { at: tower }); burst('water', 9, { x: tower.x, y: tower.y - 2.4, z: tower.z }, { wide: 2, out: .5, up: .2 }); } } },
      { at: spot('truck'), r: 1.9, touch: p => { if (reply('truck', 1, () => {})) { play('honk', { at: p, volume: .7, pitch: .84 }); burst('leaf', 4, p, { wide: .3, out: .8, up: 1.4, colors: ['#b8c49a', '#cfd6b4'] }); } } },
      ...boxes.map((p, i) => ({ at: new T.Vector3(p.x, p.y + 1.1, p.z), r: .5, touch: () => { flags.set(i, 4); play('clack', { at: p, volume: .5, pitch: 1.3 }); } })),
    ],
    stands: shed.stands,
    tick(dt) {
      if (!brought) bring().catch(error => console.warn('The small things of the street in Texas are not there:', error));
      wellhead();
      began.t += dt;
      listens(); shakes(); runs(); leads(dt); waves(dt); signs(dt); adds(dt); sprinkles(dt); works(dt); boothRings(dt); shed.tick(dt); tips.tick(dt); set?.weed.tick(dt);
      for (const [id, that] of answers) { that.t += dt; const u = Math.min(1, that.t / that.seconds); if (u === 1) answers.delete(id); that.run(u); }
      for (const that of soon) if ((that.seconds -= dt) <= 0) that.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
    },
    leave() { if (bright.on) { bright.on = false; light.size = 0; look.flame?.(null); marks(); } },
    /** The horn. Near the booth its receiver swings. Along the street every phone answers, and a while later the one beside the chair as well, once. */
    honk(_, answered) {
      if (answered) return false;
      if (away(car, booth) < 12) { reply('booth', 2.4, u => { receiver.turn.x = .5 * Math.sin(u * 5 * Math.PI) * (1 - u); }); later(.3, () => play('latch', { at: booth })); return true; }
      if (away(car, middle) > HEARS) return false;
      const t = time();
      if (t < 0) { const i = [...NEAREST].sort((a, b) => away(car, phones[a]) - away(car, phones[b]))[0]; later(.25, () => one(i)); return true; }
      if (!over() || !reply('horn', 5.5, () => {})) return true;
      later(.25, () => street(STEP * 16)); later(.25 + STEP * 16 + 2, () => { play('rings', { at: desk }); });
      return true;
    },
  };
}
