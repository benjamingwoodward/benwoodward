import { location, distance as roadMeter } from '../route.js';
const local = p => location(718, p);
// New York at the crossroads, see art/chapters/places/newyork.py. At the ring everything that was planned lights up, the closing bell rings, both offers on the board turn over to "Deferred", and
// the cab that has been waiting leaves empty. That is in the model itself, see ../acts.js. Here is what one hears of it, and what answers: the bell and the board, for whoever wants to
// see that again, the cabs, which go around the block and stop for the Defender, the bull, and the horns.
import * as T from 'three';
import { makeSpring } from './motion.js';

const RING = 'crossroads', PLAN = roadMeter(704), NAMES = [.7, 2.1, 3.5], CHART = [2.6, 3.02, 3.44, 3.86];                                                    // the chapter, the road meter where the three towers get their names, and seconds
const BELL = 7.9, SECOND = 8.32, DOOR = 8.68, LEAVES = 8.9, QUIET = 2.3, SOFT = .3;                                                                   // seconds after the stop, and how long the music lets the bell ring
const BACK = .6, HOLDS = .55, SHOWS = 3.1;             // seconds: the board turns back to what it said, waits, and then all of it happens once more
const TIRED = 10, FORGETS = 7, SLEEPS = 3;             // touches in a row after which the board has had enough, seconds without one after which it starts to count again, and how long it sleeps
const HALF = 4.95, LOOKS = [2, 2.8, 3.6, 4.4, 5.2, 6.2, 7.4, 8.8, 10], WIDE = 2.46;                                                          // meters: from the middle of a cab to where it stands still, where it looks for somebody ahead, and how near is in its way
const STANDS_BACK = 4.2, STEP = .52, STRIDE = .47;                       // meters: how near the Defender may come to somebody on foot; seconds for one step, and how far a leg swings
const PATIENT = 3.4, AGAIN = 9;                        // seconds that a cab waits without a word
const SHUTS = 8.4, SHUTS_IN = .45, HURRIES = 1.5, LONG = 200;                                 // seconds after the stop when the door of the waiting cab closes, how long that takes, how much faster it goes with somebody right behind it, and what counts as long ago
const NEAR = 48, SNORTS = 40;                          // meters from which the horn is heard
const NOTES = [1, .84], LOWER = .89;                   // two notes, and how much lower the second cab has them
const RAD = Math.PI / 180;

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), hump = u => Math.sin(Math.PI * clamp(u)), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), fromModel = ([x, y, z]) => new T.Vector3(x, z, -y);

export function create({ car, road, place, play, look, calm, cue, clock, hand, spot, sound, solids }) {
  const { nodes, entry } = place, act = (name, what) => entry.acts.find(one => one.node === name && (!what || one.do === what)), time = clock.since(RING, 'ring', true), over = () => time() > SECOND + .5;
  const at = name => new T.Vector3().setFromMatrixPosition(nodes[name].matrixWorld), burst = calm ? () => {} : (...how) => look.burst?.(...how), bell = at('bell'), snort = spot('snort') ?? bell;
  const hands = Object.fromEntries(['ticker', 'bell', 'board1', 'board2', 'board3', 'board4', 'board5', 'name1', 'name2', 'name3', 'chart0', 'chart1', 'chart2', 'chart3', 'cab', 'cabdoor', 'taxi0', 'taxi1'].map(id => [id, hand(id)]));
  hands.board5.size = 0;

  const answers = new Map(), soon = [], later = (seconds, run) => soon.push({ seconds, run });
  const reply = (id, seconds, run) => { if (answers.has(id)) return false; answers.set(id, { seconds, t: 0, run }); return true; };

  // ---------------------------------------------------------------- the closing bell

  if (calm) cue(RING, 0, () => play('closing', { at: bell }));
  else {
    NAMES.forEach((late, i) => cue(PLAN, late, () => { play('latch', { at: at(`name${i + 1}`), volume: .5, pitch: 1.5 }); play('note', { at: at(`name${i + 1}`), volume: .8, pitch: [1, 1.26, 1.5][i] }); }));
    CHART.forEach((late, i) => cue(RING, late, () => play('note', { at: at(`chart${i}`), volume: .55, pitch: [1, 1.12, 1.26, 1.5][i] * 1.33 })));
    cue(RING, BELL, () => play('closing', { at: bell }));
    [BELL, SECOND].forEach((late, i) => cue(RING, late + .05, () => play('clack', { at: at(`board${i + 1}`), volume: 1.1, pitch: .72 })));
    cue(RING, DOOR, () => play('cabdoor', { at: at('cab') }));
    cue(RING, LEAVES, () => play('pull', { at: at('cab') }));
  }
  let silent = false;
  /** The bell rings alone. The music comes back when the plan has been put aside. */
  function listens() {
    const t = time(), waits = !calm && t > BELL - .1 && t < BELL + QUIET;
    if (waits !== silent) sound?.hush(silent = waits, SOFT);
  }

  let touches = 0, rests = 0;
  /** Everything about the bell and the board, at this many seconds after the stop, or, with null, whenever it is. */
  const shows = t => { for (const id of ['bell', 'board1', 'board2', 'board3', 'board4']) hands[id].time = t; };
  /** The board says one word more. */
  const sleeps = () => reply('exchange', SLEEPS + .5, u => {
    const t = u * (SLEEPS + .5), up = clamp(t / .2) * clamp((SLEEPS + .5 - t) / .2);
    hands.board4.size = u < 1 ? 0 : 1; hands.board5.size = u < 1 ? 1 : 0; hands.board5.turn.x = 88 * RAD * (1 - up);
  }) && (play('clack', { at: at('board4'), volume: 1.1, pitch: .7 }), later(.5, () => play('snore', { at: bell, volume: .6 })), later(SLEEPS + .3, () => play('clack', { at: at('board4'), volume: 1, pitch: .75 })));
  /** Somebody touches the Exchange. Before the bell has rung, the board only rattles. After it, everything happens once more, as often as they like, but not more often than that. */
  function rings() {
    touches++; rests = 0;
    if (calm) { reply('exchange', 2.5, () => {}) && play('closing', { at: bell }); return; }
    if (!over()) { reply('exchange', .5, u => { for (const id of ['board1', 'board2']) hands[id].turn.x = -.16 * hump(u * 1.6) * (u < 1); }) && play('clack', { at: at('board1'), volume: .5, pitch: 1.1 }); return; }
    if (!reply('exchange', BACK + HOLDS + SHOWS, u => {
      const t = u * (BACK + HOLDS + SHOWS), begins = BACK + HOLDS;
      shows(u === 1 ? null : t < BACK ? SECOND + .4 - (SECOND + .45 - BELL) * t / BACK : t < begins ? BELL - .05 : BELL + t - begins);
      if (u === 1 && touches >= TIRED) { touches = 0; later(.4, sleeps); }
    })) return;
    [0, .34].forEach(late => later(late, () => play('clack', { at: at('board1'), volume: .7, pitch: .95 })));
    later(BACK + HOLDS, () => play('closing', { at: bell }));
    [0, SECOND - BELL].forEach(late => later(BACK + HOLDS + late + .05, () => play('clack', { at: at('board1'), volume: 1, pitch: .72 })));
  }

  const turns = makeSpring({ period: 1.6, calm: 1 });
  let hurry = 0, turned = 0;
  /** The line of prices around the corner is in a hurry for a while. */
  const hurries = () => { if (hurry < .8) play('whirr', { at: at('ticker'), volume: .5, pitch: .9 }); hurry = 2.2; };
  function ticks(dt) {
    hurry -= dt;
    hands.ticker.turn.y = -(turned = (turned + turns.step(dt, hurry > 0 ? 1.5 : 0) * dt) % (2 * Math.PI));
  }

  // ---------------------------------------------------------------- the ones who walk in step, from the subway into the tower

  const rows = ['row0', 'row1'].map(id => ({ body: hand(id), left: hand(`${id}_l`), right: hand(`${id}_r`), id, phase: act(id, 'path').phase })), pace = makeSpring({ period: .9, calm: 1, at: calm ? 0 : 1 });
  let walked = 0, steps = 0;
  function walk(dt) {
    const free = !calm && !rows.some(({ id }) => away(at(id), car) < STANDS_BACK);                        // they wait until the Defender is gone
    const v = Math.max(pace.step(dt, free ? 1 : 0), 0); walked += v * dt; steps += v * dt / STEP * Math.PI;
    for (const { body, left, right, phase } of rows) { body.time = walked + phase; left.turn.x = Math.sin(steps) * STRIDE * v; right.turn.x = -left.turn.x; }
  }

  // ---------------------------------------------------------------- the cabs

  /** One cab on its line. `t`: how far it is, in seconds of its act. */
  function makeCab(id) {
    const { points, seconds, phase = 0, wait = 0, loop } = act(id, 'path'), once = loop === false, curve = new T.CatmullRomCurve3(points.map(fromModel), !once, 'centripetal'), way = curve.getSpacedPoints(Math.max(40, points.length * 12)), length = curve.getLength();
    const share = u => (once ? (u * u * (3 - 2 * u)) * .35 + u * .65 : u), q = new T.Vector3();
    /** Where it is after so many meters, and what is a bit further. */
    const put = (meters, out) => { const x = (once ? clamp(meters / length) : (meters / length % 1 + 1) % 1) * (way.length - 1), i = Math.min(x | 0, way.length - 2); return out.lerpVectors(way[i], way[i + 1], x - i); };
    const cab = { id, once, seconds, wait, pace: makeSpring({ period: 1.1, calm: 1, at: 1 }), t: phase, waits: 0, at: new T.Vector3(), yaw: 0, put, meters: () => share(once ? clamp(cab.t / seconds) : (cab.t / seconds % 1 + 1) % 1) * length };
    // Use the model's exact tangent (acts.js). A shorter tangent turns
    // its collision box ahead of the visible front wing on the sharp bend.
    cab.look = () => {
      const m = cab.meters(), last = way.length - 1, i = Math.min(Math.floor(m / length * last), last - 1);
      put(m, cab.at);
      q.subVectors(way[Math.min(i + 2, last)], way[Math.max(i - 1, 0)]);
      if (q.x || q.z) cab.yaw = Math.atan2(-q.x, -q.z);
    };
    cab.look();
    cab.solid = solids.add({ m: 'metal', place: place.name, at: cab.at.toArray(), ax: [Math.cos(cab.yaw), 0, -Math.sin(cab.yaw)], w: 2.02, d: 4.96, h: 1.87 });
    return cab;
  }
  const cabs = [makeCab('taxi0'), makeCab('taxi1'), makeCab('cab')], point = new T.Vector3(), ends = [new T.Vector3(), new T.Vector3()];

  /** Meters until something is in the way of a cab: the Defender, or another cab. */
  function room(cab) {
    const meters = cab.meters();
    for (const far of LOOKS) {
      cab.put(meters + far, point);
      if (ends.some(end => away(end, point) < WIDE) || cabs.some(other => other !== cab && away(other.at, point) < WIDE)) return far;
    }
    return Infinity;
  }
  const honks = (cab, low = 1, volume = 1) => NOTES.forEach((note, i) => later(i * .27, () => play('honk', { at: cab.at, volume, pitch: note * low })));

  const wall = road.lanes.wallstreet;
  let early = 0, chased = false;
  /** The one at the corner leaves after the bell. If somebody takes its road before that, it closes its door and drives ahead of them. */
  function leaves(dt, cab) {
    const own = time() - cab.wait, comes = car.line === wall && car.s < 14 || car.fork?.lane === wall && !car.fork.joins;
    if (own > LONG) { cab.t = cab.seconds; early = 0; }
    if (own <= 0 && !comes && !early) { cab.t = 0; hands.cabdoor.time = null; return false; }
    if (own <= 0 && !early) { play('cabdoor', { at: cab.at }); later(.4, () => play('pull', { at: cab.at })); }
    if (own <= 0 || early) { early += dt; hands.cabdoor.time = SHUTS + early; if (early < SHUTS_IN) return false; }
    chased = car.line === wall && away(car, cab.at) < 13;
    return cab.t < cab.seconds;
  }
  function drives(dt) {
    ends.forEach((end, i) => end.set(car.x - Math.sin(car.yaw) * (i ? -1.35 : 1.35), car.y, car.z - Math.cos(car.yaw) * (i ? -1.35 : 1.35)));
    for (const cab of cabs) {
      const goes = !cab.once || leaves(dt, cab), far = goes ? room(cab) : Infinity;
      const pace = cab.pace.step(dt, clamp((far - HALF) / 4)), slow = clamp(far <= HALF ? Math.min(pace, .02) : pace);
      if (goes) cab.t += dt * slow * (cab.once && chased ? HURRIES : 1);
      hands[cab.id].time = goes || cab.t > 0 ? cab.wait + cab.t : null;
      cab.look();
      solids.move(cab.solid, cab.at.x, cab.at.z, cab.yaw, dt, cab.at.y - .05);
      cab.waits = goes && slow < .1 ? cab.waits + dt : 0;
      if (cab.waits > PATIENT) { cab.waits = PATIENT - AGAIN; honks(cab, cab.id === 'taxi1' ? LOWER : 1, .8); }
    }
  }

  // ---------------------------------------------------------------- what else answers

  const snorts = (much = 16) => reply('bull', 1.4, () => {}) && (play('steam', { at: snort, volume: .9 }), burst('breath', much, snort, { wide: .5, out: 1, up: .5 }));
  const flickers = id => over() && reply(id, .5, u => { hands[id].size = u < 1 && Math.floor(u * 7) % 2 ? 0 : 1; }) && play('latch', { at: at(id), volume: .5, pitch: 1.5 });
  /** The curve on the tower goes up once more. */
  const climbs = () => time() > CHART[3] + 1 && reply('chart', 2.2, u => { for (let i = 0; i < 4; i++) hands[`chart${i}`].size = u < 1 && u * 2.2 < .3 + i * .42 ? 0 : 1; })
    && [0, 1, 2, 3].forEach(i => later(.3 + i * .42, () => play('note', { at: at(`chart${i}`), volume: .6, pitch: [1, 1.12, 1.26, 1.5][i] * 1.33 })));
  const thing = (x, h, y, r, touch) => ({ at: new T.Vector3(...local([x, h, -y])), r, touch }), tap = (name, volume = 1, pitch = 1) => p => play(name, { at: p ?? car, volume, pitch });

  return {
    things: [
      thing(-49.8, 27, -108.2, 6.4, rings), thing(-48.9, 21.6, -93.6, 2.4, () => snorts()), thing(-93, 21, -76.4, 1.5, tap('pages', .8)), thing(-40.6, 21.4, -87.6, 1.3, tap('ding', .8)),
      thing(-138.2, 24, -121.2, 5, tap('twinkle')),
    ],
    touch: { 'bell board': rings, ticker: hurries, name: flickers, chart: climbs, 'taxi cab': id => honks(cabs.find(cab => id.startsWith(cab.id)) ?? cabs[2]) },
    tick(dt) {
      listens(); ticks(dt); drives(dt); walk(dt);
      if ((rests += dt) > FORGETS) touches = 0;
      for (const [id, one] of answers) { one.t += dt; const u = Math.min(1, one.t / one.seconds); if (u === 1) answers.delete(id); one.run(u); }
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
    },
    leave() { if (silent) sound?.hush(silent = false); },
    /** The horn. In New York that is a question, and there is always somebody who answers it, and somebody who answers the answer. */
    honk(_, answered) {
      if (answered || car.line === road && (clock.s < roadMeter(690) || clock.s > roadMeter(800))) return false;
      const [first, second] = [...cabs].sort((a, b) => away(car, a.at) - away(car, b.at));
      if (away(car, first.at) > NEAR) return false;
      later(.3, () => honks(first)); later(1.15, () => honks(second, LOWER, .8));
      if (away(car, snort) < SNORTS) later(.5, () => snorts());
      return true;
    },
  };
}
