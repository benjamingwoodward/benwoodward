// The fork of the sixth chapter, see art/chapters/places/crossroads.py: a campus, a desk at the edge of the plateau with a notebook on it, and a construction site that nobody has given a name yet.
// What happens by itself is in the model, see ../acts.js: the sheets on the site fall, and Pureflow stands there. Here is what one hears of it, and what answers: the pages, which come back to
// the notebook for whoever stops at the desk, the lamps on the two signs, which blink along with the car, the room where the light is still on, the old pickup, and the crane.
import * as T from 'three';
import { smooth } from './motion.js';

const RING = 'crossroads', SITE = 749, RACES = 7, RACE = 7.5;                                   // the chapter, the road meter where the site shows what it is, and the seconds after the stop in which the wooden car rolls by
const DECIDES = 10.4, PASSED = 742, BEAT = .5;         // from this second after the stop on the sign without a name blinks, up to this road meter, on and off for so many seconds
const DESK = { x: -6.4, z: 77.2 }, STANDS = 7.6, LETS = 14;                                                          // where the notebook lies, how near one has to stop, and from how far away the pages get up again
const COMES = 2, LATER = .55;                          // seconds that a page needs to come back, and how much later than the first one the second does
const BOOK = [[-6.68, 20.72, 77.25], [-6.09, 20.72, 77.25]];                                    // x, height and z of the two open pages
const SLAPS = [687, 706], FLIES = .6, STICKS = 1.25, LEAVES = 1.3, GLASS = [0, 1.52, 2.42];     // the road meters between which a page lands on the car, how long it stays, and where: on its rear window, in meters from its middle
const PASSES = { from: 20, beside: 5, until: 17, turns: 9 }, HALF = [1, 2.4], RACER = 1.4;      // meters: how far behind the Defender the wooden car moves over, how far it stays there, and when it is back; half the Defender; half the wooden car and the gap between the two
const PARKS = { at: [-30.4, 21.27, 127.9], ax: [.928, 0, -.371] };                              // where it stands in the end
const SHUT = 1.62, CLAPS = .4, HEARS = 40;             // radians: the tailgate; seconds between two books; meters from which the crane hears the horn
const RAD = Math.PI / 180;

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t, hump = u => Math.sin(Math.PI * clamp(u)), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const FLAT = new T.Quaternion(), UPRIGHT = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2);

export function create({ car, drive, road, chase, solids, place, play, look, calm, cue, clock, hand, spot, say }) {
  const { nodes, entry, lamps } = place, act = (name, what) => entry.acts.find(one => one.node === name && (!what || one.do === what)), time = clock.since(RING, 'ring', true);
  const at = name => new T.Vector3().setFromMatrixPosition(nodes[name].matrixWorld), burst = calm ? () => {} : (...how) => look.burst?.(...how), nearest = p => lamps.reduce((a, b) => (a.p.distanceTo(p) < b.p.distanceTo(p) ? a : b));

  const answers = new Map(), soon = [], later = (seconds, run) => soon.push({ seconds, run });
  const reply = (id, seconds, run) => { if (answers.has(id)) return false; answers.set(id, { seconds, t: 0, run }); return true; };

  // ---------------------------------------------------------------- the pages

  const sheets = ['sheet0', 'sheet1'].map((id, i) => ({ id, i, hand: hand(id), t: act(id, 'path').phase ?? 0, away: 0, from: new T.Vector3(), turned: new T.Quaternion() }));
  const goal = new T.Vector3(), turn = new T.Quaternion(), half = new T.Quaternion(), size = new T.Vector3(), heading = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
  let home = 0, wants = false, stuck = null, landed = clock.s > SLAPS[1];

  /** Takes a page off its way around: from here on it goes where `carry` puts it. */
  const takes = sheet => { nodes[sheet.id].matrixWorld.decompose(sheet.from, sheet.turned, size); };
  /** Puts a page that has been taken so far (0 to 1) toward a place, with a bow of this many meters. */
  function carry(sheet, to, quaternion, u, bow = 0) {
    const { hand, from, turned } = sheet;
    hand.by.set(mix(0, to.x - from.x, u), mix(0, to.y - from.y, u) + bow * hump(u), mix(0, to.z - from.z, u));
    hand.turn.setFromQuaternion(half.copy(turned).invert().multiply(turn.copy(turned).slerp(quaternion, u)), 'YXZ');
  }
  const lets = ({ hand }) => { hand.by.set(0, 0, 0); hand.turn.set(0, 0, 0); };

  /** One of them slaps against the rear window, once in every visit. There is nothing on it. */
  function slaps(dt) {
    if (!stuck) {
      if (calm || landed || clock.s < SLAPS[0] || clock.s > SLAPS[1] || home > 0 || car.speed < 3) return;
      landed = true;
      stuck = { sheet: sheets[0], t: 0 };
      takes(stuck.sheet);
      play('rustle', { at: car, volume: .7, pitch: 1.2 });
    }
    const { sheet } = stuck, before = stuck.t, t = stuck.t += dt, leaves = t - FLIES - STICKS;
    if (before < FLIES && t >= FLIES) play('fold', { at: car, volume: .9, pitch: 1.1 });
    if (before < FLIES + STICKS && leaves >= 0) play('pages', { at: car, volume: .8 });
    if (leaves > LEAVES) { lets(sheet); stuck = null; return; }
    const shakes = t > FLIES && leaves < 0 ? .06 * Math.sin(t * 34) + .05 * Math.sin(t * 21) : 0;
    goal.copy(drive.point(GLASS));
    heading.setFromAxisAngle(UP, car.yaw).multiply(UPRIGHT).multiply(half.setFromAxisAngle(size.set(1, 0, 0), shakes));
    carry(sheet, goal, heading, leaves < 0 ? smooth(0, FLIES, t) : 1 - smooth(0, LEAVES, leaves), leaves < 0 ? .7 : 1.6);
  }

  /** Who stops at the desk brings them back: they lie down in the notebook one after the other, and get up again when nobody is there anymore. */
  function gathers(dt) {
    if (wants && away(car, DESK) > LETS) wants = false;
    const before = home;
    home = clamp(home + (wants && !stuck ? dt : -dt * 1.4), 0, COMES + LATER);
    if (before === 0 && home > 0) { sheets.forEach(takes); play('pages', { at: DESK_AT, volume: 1 }); }
    if (before > 0 && home === 0) sheets.forEach(lets);
    for (const sheet of sheets) {
      if (home === 0) { if (stuck?.sheet !== sheet) sheet.t += dt; sheet.hand.time = sheet.t; continue; }
      const start = sheet.i * LATER, u = smooth(start, start + COMES, home), [x, y, z] = BOOK[sheet.i];
      carry(sheet, goal.set(x, y, z), FLAT, u, 1.1);
      if (wants && before < start + COMES && home >= start + COMES) play(sheet.i ? 'pencil' : 'rustle', { at: DESK_AT, volume: sheet.i ? .6 : .8 });
    }
  }
  const DESK_AT = new T.Vector3(DESK.x, 20.8, DESK.z);
  let told = false;
  function reads() {
    wants = true;
    if (told) return;
    told = true;
    say('This is where I wrote down what I wanted from my life.', { aside: true, hold: 4 });
  }
  /** From further away a touch is enough. */
  function opens() { chase.watch({ at: [-3.3, 22.6, 79.9], look: [-6.9, 20.9, 76.9], lens: 42, seconds: 6 }); reads(); }

  // ---------------------------------------------------------------- the two signs

  const winks = { 1: nearest(spot('wink_r') ?? DESK_AT), '-1': nearest(spot('wink_l') ?? DESK_AT) };
  let blink = 0;
  /** The lamp over an arrow blinks along with the car. When the decision has been made, the road without a name says once more where it is. */
  function points(dt) {
    const decided = time() > DECIDES && clock.s < PASSED && clock.s > 700 && !car.fork && !car.signal, near = car.fork?.name === 'wallstreet' || car.line === road.lanes.wallstreet;
    blink = decided ? blink + dt : 0;
    winks[1].level = near && car.signal === 1 ? 1 : 0;
    winks[-1].level = decided && (calm || Math.floor(blink / BEAT) % 2 === 0) ? 1 : 0;
  }

  // ---------------------------------------------------------------- the construction site, and the wooden car

  const name = at('name'), site = at('scaffold');
  if (!calm) {
    [0, .4].forEach((late, i) => { cue(SITE, late, () => play('zip', { at: at(i ? 'sheetB' : 'sheetA'), volume: .7, pitch: .8 })); cue(SITE, late + .95, () => { play('cloth', { at: site, volume: 1.4, pitch: .8 }); burst('dust', 14, { x: site.x, y: 21.4, z: site.z }, { wide: 3.5, out: 1.4, up: .7 }); }); });
    cue(SITE, 1.25, () => play('rumble', { at: site, volume: .8 }));
    cue(SITE, 2.9, () => play('thud', { at: site, volume: .7, pitch: .8 }));
    cue(SITE, 1.6, () => play('ding', { at: name, volume: .9 }));
    for (let late = 0; late < RACE - 1; late++) cue(RING, RACES + late, () => play('roll', { at: at('v_racer'), volume: late > 3 ? 1 : .5, seconds: 1.3 }));
    cue(RING, RACES + 4.6, () => play('toot', { at: at('v_racer'), volume: .7, pitch: 1.2 }));       // when the bell has rung
  }
  const racer = hand('v_racer'), parked = solids.add({ m: 'wood', place: place.name, ...PARKS, w: 2, d: 2.5, h: 1.1, off: true }), from = new T.Vector3();
  let keeps = 0, over = 0;                             // the side of the Defender that it takes: 1 right, -1 left, 0 while it is far away. And how many meters it has moved over
  /** The wooden car does not drive through anybody. It goes around the Defender, wherever that stands, on the side where the road has more room. */
  function rolls(dt) {
    const t = time() - RACES, before = over, arrived = t > RACE;
    parked.off = !arrived || parked.off && away(car, parked) < 4;
    if (calm || t < 0 || arrived) keeps = over = 0; else {
      const foot = road.at(clock.s), cos = Math.cos(foot.yaw), sin = Math.sin(foot.yaw), turned = car.yaw - foot.yaw;
      from.setFromMatrixPosition(nodes.v_racer.matrixWorld).sub(racer.by);
      const dx = from.x - car.x, dz = from.z - car.z, ahead = -dx * sin - dz * cos, right = dx * cos - dz * sin, side = (car.x - foot.x) * cos - (car.z - foot.z) * sin;
      const room = HALF[0] * Math.abs(Math.cos(turned)) + HALF[1] * Math.abs(Math.sin(turned)) + RACER;
      const near = smooth(-PASSES.from, -PASSES.beside, ahead) * (1 - smooth(PASSES.beside, PASSES.until, ahead)) * (1 - smooth(RACE - 1.6, RACE - .2, t));
      keeps = near && (keeps || (side < 0 ? 1 : -1));
      over = near * keeps * Math.max(room - right * keeps, 0);
      racer.by.set(over * cos, 0, -over * sin);
    }
    if (!over) racer.by.set(0, 0, 0);
    if (dt > 0) racer.turn.y += (clamp((before - over) / (dt * PASSES.turns), -.4, .4) - racer.turn.y) * Math.min(1, dt * 5);
  }

  const [jib, guard, gate] = ['jib', 'guard', 'gate'].map(hand), man = at('guard');
  let side = 1;
  /** The arm of the crane swings over with the pane of glass, and whoever stands below it takes a step back and has a look. */
  const swings = () => reply('jib', 6.5, u => { jib.turn.y = 24 * RAD * side * smooth(0, .38, u) * (1 - smooth(.55, 1, u)); if (u === 1) side = -side; }) && (play('toot', { at: at('jib'), volume: 1, pitch: .52 }), play('servo', { at: at('jib'), volume: .5, pitch: .6 }),
    later(.7, steps));
  const steps = () => reply('guard', 4.2, u => { const back = smooth(0, .12, u) * (1 - smooth(.86, 1, u)); guard.at.z = -.75 * back; guard.at.y = .06 * hump(u / .12) + .06 * hump((u - .86) / .14); guard.turn.x = -.16 * smooth(.1, .2, u) * (1 - smooth(.8, .9, u)); })
    && [.05, .3].forEach(late => later(late, () => play('step', { at: man, volume: .7 })));

  // ---------------------------------------------------------------- the pickup, and the room where the light is on

  let shut = false, bed = null;
  /** The tailgate. It bounces once, as they do. */
  const flaps = () => reply('gate', .5, u => { const goes = shut ? 1 - smooth(0, .55, u) + .10 * hump((u - .55) / .45) : smooth(0, .8, u); gate.turn.x = -SHUT * goes; if (u === 1) shut = !shut; })
    && (bed ??= at('gate'), shut ? [.27, .48].forEach((late, i) => later(late, () => play('thud', { at: bed, volume: i ? .3 : .7, pitch: 1.3 }))) : later(.38, () => { play('thud', { at: bed, volume: .5, pitch: 1.5 }); play('latch', { at: bed, volume: .8, pitch: .8 }); }));

  const books = [0, 1, 2, 3].map(i => ({ hand: hand(`book${i}`), at: at(`book${i}`) })), room = new T.Vector3(-3.8, 22.2, 103.1), bulb = nearest(room);
  let closed = false;
  /** Four textbooks fall shut, one after the other, and then only the laptop is on. Or they open again. */
  function studies() {
    const all = CLAPS * 3 + .55;
    if (!reply('books', all, u => {
      books.forEach(({ hand }, i) => { const goes = smooth(i * CLAPS, i * CLAPS + .5, u * all), lies = closed ? 1 - goes : goes; hand.turn.z = -Math.PI * lies; hand.at.y = .035 * lies; });
      bulb.level = closed ? mix(.25, 1, u) : mix(1, .25, smooth(.8, 1, u));
      if (u === 1) closed = !closed;
    })) return;
    chase.watch({ at: [-2.6, 22.9, 99.2], look: [-4.1, 21.7, 103.2], lens: 40, seconds: all + 2.6 });
    books.forEach(({ at }, i) => later(i * CLAPS + (closed ? .1 : .42), () => play(closed ? 'pages' : 'thud', { at, volume: closed ? .5 : .6, pitch: 1.3 - i * .06 })));
    if (!closed) later(all, () => play('latch', { at: room, volume: .6, pitch: 1.3 }));
  }
  const thing = (x, h, y, r, touch) => ({ at: new T.Vector3(x, h, -y), r, touch }), tap = (name, volume = 1, pitch = 1) => p => play(name, { at: p ?? car, volume, pitch });

  return {
    things: [
      thing(DESK.x, 20.7, -DESK.z, 1.5, opens), { at: room, r: 2.2, touch: studies }, thing(6.7, 21.6, -100.6, 2.6, flaps), thing(-26.6, 21.8, -129.6, 1.1, steps), thing(.6, 31, -105.6, 2, tap('bell', .7, 1.3)),
      thing(-27.6, 23.5, -81.9, 2, tap('clack', .6, .8)), thing(-26.4, 23.5, -95.6, 2, tap('clack', .6, .8)),
    ],
    touch: { sheet: id => play('rustle', { at: at(id), volume: .9 }), book: studies, gate: flaps, jib: swings, guard: steps, name: () => play('ding', { at: name, volume: .9 }), 'v_racer v_wheels': () => play('toot', { at: at('v_racer'), pitch: 1.2 }) },
    /** Who stands at the desk looks over it, to the bay and to the rock where the road will end. */
    stands: [{ at: DESK, r: STANDS, after: .9, view: { eye: [-3.1, 22.7, 80.4], look: [-7.6, 21.2, 76.2], lens: 44, back: 1.2 }, begins: reads }],
    tick(dt) {
      slaps(dt); gathers(dt); points(dt); rolls(dt);
      if (away(car, DESK) > 30) told = false;
      for (const [id, one] of answers) { one.t += dt; const u = Math.min(1, one.t / one.seconds); if (u === 1) answers.delete(id); one.run(u); }
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
    },
    honk(_, answered) {
      if (answered || away(car, man) > HEARS || clock.s < SITE - 12 && car.line === road) return false;
      later(.3, swings);
      return true;
    },
  };
}
