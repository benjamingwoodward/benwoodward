// Past the end of the road. Behind the barrier with the words "Not built yet" sleeps the pencil that is going to draw what comes next. After the ending, whoever presses the gas once more wakes it up:
// the barrier steps aside, and the pencil draws a road into the air just ahead of the car, until the car is faster. Then it stands in the empty air, and falls, but not far. The umbrella of the
// lighthouse has come after it, and brings it home.
import * as T from 'three';
import { PAINT_LAYER } from '../look/crowd.js';
import { smooth, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { clamp, makeWay, mix } from './moves.js';

const DEGREE = Math.PI / 180, GRAVITY = 13;            // m/s², as in ../drive.js
const SUMMIT = 446, HOME = 443;                        // road meters: whoever rests beyond the first has seen the ending, and below the second the way to it begins anew, see `climbs` in ../visit.js
const LONG = 6.6;                                      // meters: the pencil
const SLEEPS = .62, LIES = .06, FOOT = [.8, -3.1, .3]; // it leans on the barrier from behind, so steep in radians, or lies there. And where its other end stands
const HANGS = 3.4, SHUT = [.22, 1.9];                  // meters from the roof of the car up to the top of the umbrella, and how wide and tall the umbrella is when it is closed, see ../places/top.js
const ROOF = [0, 1.86, .1], AXLE = 1.275;              // meters: where the umbrella takes the car, and half the way between its axles
/** Meters from the barrier along the drawn road: where it takes the car, where the car notices that there is no road any more, how far it goes for less motion, and where it is free again if the visitor changes their mind. */
const BEGINS = -1.7, ENDS = 18.6, SHADE = 6, BACK = -4.4;
const FAST = 7, CRAWLS = 2.6;                          // m/s on the drawing, with and without gas
const LEAD = 7, CLOSE = 3.6;                           // meters: so far ahead of the car the pencil would like to be, and so close the car may come
const ASIDE = 3.8;                                     // meters that the barrier goes to the side
const LEAVES = .35, RETURNS = 1.2;                     // seconds in which the road that was drawn there before runs away, and in which it comes back
const FALLS = 1.1;                                     // seconds that the pencil needs to fall down and to understand
const STARES = 1.05, LOOKS = .6;                       // seconds that the car stands in the empty air, and how long before the end of them it looks down
const LANDS = 452;                                     // the road meter where the umbrella puts it down: in the middle of the ring
const LEAVE = 1.7;                                     // seconds that the gulls stay

/**
 * Where the camera stands (at), what it looks at (look, or else the car), and in how many seconds it goes there (slow): to the side, up and back. above: at first it looks so many meters higher,
 * because the umbrella needs room. car: where the car hangs by then.
 *   out       it keeps beside the car while that drives out, until it waits beyond the end of the drawing and a little below it. From there it sees the face of the car, behind it the pencil,
 *             and far behind both the lighthouse with its umbrella
 *   poster    it rises and flies over the pencil until it is in front of the barrier, and the car hangs in front of the rising sun, above the words
 *   home      it goes down the road, when everybody comes home
 */
const SHOTS = {
  lens: 38,
  out: { from: { at: [-11, 17.8, -11.5], look: [.5, 17.2, -8.8] }, at: [-1, 12.5, -29], look: [9.2, 16.8, -20], slow: [.5, .5, .5] },
  poster: { at: [-5.6, 18.5, -2.5], slow: [1, .45, 1.05], above: 1.7, car: { x: 6.3, y: 18.65, z: -13.85, yaw: 1.2 } },
  home: { at: [-17, 20.8, 6.5], look: [-6.4, 17.4, -2.7], slow: [1.1, 1.1, 1.1] },
};
/** The same for a phone that is held upright: its picture is narrow. */
const UPRIGHT = {
  ...SHOTS, lens: 46,
  out: { ...SHOTS.out, from: { ...SHOTS.out.from, look: [1.3, 17.2, -9.9] }, look: [9.6, 16.8, -20.6] },
  poster: { ...SHOTS.poster, car: { x: 4.2, y: 18.65, z: -11.8, yaw: 1.2 } },
};

/** What is different for whoever comes back. deep: how many meters the car falls. late: the umbrella had to hurry. oops: the pencil has a word to say, and then the wind turns the umbrella inside out. */
const ROUNDS = [
  { deep: 1.55, words: "You're covered." },
  { deep: 3.9, late: true, words: 'Still covered.' },
  { deep: 1.55, oops: true, words: 'Mostly covered.' },
];

export const finds = { covered: 'Then you drove past the end of the road' };

// ---------------------------------------------------------------- the drawing

/**
 * The road to the next island as it is drawn already, see ../look/drawing/next.js. Every row of its list is one piece of a line: both ends, each with the meters along the line, and
 * then its weight, when it begins, how long it takes and how long the line is (less than 0: its twin on the water). The road comes first, and its first two lines are its edges.
 */
function readRoad(next) {
  const { array } = next.geometry.attributes.from.data, lines = [];
  let row = 0;
  for (; array[row * 12 + 9] < .3; row++) {
    const [x, y, z, meters, a, b, c, , weight, , , whole] = array.subarray(row * 12, row * 12 + 12);
    if (whole < 0) continue;
    if (!meters) lines.push({ weight, points: [[x, y, z]] });
    lines.at(-1).points.push([a, b, c]);
  }
  const [left, right] = lines.map(({ points }) => points);
  return {
    lines, rows: row,
    /** A point of the road: s meters from the barrier, side meters to the right of the middle, and so high above it. */
    at(s, side = 0, up = 0) {
      const i = clamp(Math.floor(s), 0, left.length - 2), f = s - i, l = left[i].map((one, k) => mix(one, left[i + 1][k], f)), r = right[i].map((one, k) => mix(one, right[i + 1][k], f));
      const share = side / Math.hypot(r[0] - l[0], r[1] - l[1], r[2] - l[2]);
      return l.map((one, k) => (one + r[k]) / 2 + (r[k] - one) * share + (k === 1 ? up : 0));
    },
  };
}

const round = (x, y, wide, high, from = 90, turn = 360) => Array.from({ length: 17 }, (_, i) => { const a = (from + turn * i / 16) * DEGREE; return [x + wide * Math.cos(a), y + high * Math.sin(a)]; });
/** The letters that it knows, 1 high: how wide they are, and lines through points, to the right and up. */
const LETTERS = {
  O: [.95, round(.4, .5, .38, .5)], o: [.7, round(.3, .3, .27, .3)], p: [.7, [[.04, .6], [0, -.42]], round(.3, .3, .27, .3, 180, -360)],
  s: [.5, [[.42, .48], [.26, .6], [.08, .5], [.12, .36], [.34, .25], [.4, .1], [.24, 0], [.02, .1]]], z: [.7, [[0, .56], [.5, .6], [0, 0], [.56, .02]]],
};

/**
 * What the pencil draws, and the way that its point goes, all of it in meters along the road, meters to the right and height, and in seconds of a pencil that is in no hurry.
 * ends: when it gives up. oops: when it has written what it thinks of that.
 */
function plan() {
  const lines = [], way = [{ t: 0, p: [.2, -2.2, 0] }], posts = [[], []];
  let t = 0;
  const draw = (points, lasts, begin = t, weight = 1) => { lines.push({ points, begin, lasts, weight }); };
  const go = (seconds, ...p) => { way.push({ t: t += seconds, p }); };
  const trace = (points, seconds) => { draw(points, seconds); for (const p of points.slice(1)) go(seconds / (points.length - 1), ...p); };

  // Planks, one from the left and one from the right. At every third the pencil jumps up for a post, and a rail runs after it.
  for (let i = 0; i < 9; i++) {
    const s = .3 + i * 1.08, side = i % 2 ? 1 : -1, a = 2.15 * side, b = -a;
    go(.09, s + .4, a, 0);
    draw([[s, a], [s, b]], .17); draw([[s + .8, a], [s + .8, b]], .17);
    draw([[s, a], [s + .8, a]], .05); draw([[s, b], [s + .8, b]], .05, t + .14);
    go(.17, s + .4, b, 0);
    if (i % 3) continue;
    for (const [k, row] of posts.entries()) {
      const edge = k ? 2.3 : -2.3, before = row.at(-1);
      draw([[s + .4, edge, -.1], [s + .4, edge, 1.1]], .1);
      if (before !== undefined) for (const up of [1.05, .55]) draw([[before, edge, up], [s + .4, edge, up]], .3, t + .08, up > 1 ? 1 : .4);
      row.push(s + .4);
    }
    go(.1, s + .4, b, 1.1);
  }
  // It gets out of breath. The planks lie across each other, then there are only dashes left of them, and at last a squiggle.
  for (const [s, turn, off, wide] of [[10.3, .3, .1, 1.9], [11.4, -.42, -.25, 2.1], [12.5, .5, .3, 1.6], [13.4, -.75, -.1, 1.6]]) {
    const side = turn > 0 ? -1 : 1, end = d => [s + d * wide * Math.sin(turn), off + d * side * wide, d * .06];
    go(.12, ...end(1));
    draw([end(1), end(-1)], .2);
    if (s < 12) draw([end(1), end(-1)].map(([u, v, w]) => [u + .8, v * .9, w]), .2);
    go(.2, ...end(-1));
  }
  draw([[posts[0].at(-1), -2.3, 1.05], [8.6, -2.35, .9], [9.8, -2.5, .2]], .3, t - .9); draw([[posts[1].at(-1), 2.3, 1.05], [8.8, 2.3, 1.2], [10.6, 2.4, .7], [11.2, 2.5, -.4]], .4, t - .9);
  for (const [s, side, wide] of [[14.2, .5, .8], [14.8, -.4, .5]]) {
    go(.08, s, side - wide, 0);
    draw([[s, side - wide], [s, side + wide]], .1);
    go(.1, s, side + wide, 0);
  }
  const curl = Array.from({ length: 33 }, (_, i) => { const u = i / 32, r = .7 * (1 - .5 * u); return [15.3 + .9 * u + r * .6 * Math.sin(u * 19), .5 + 1.5 * u + r * Math.cos(u * 19), -.5 * u * u]; });
  go(.12, ...curl[0]);
  trace(curl, .6);
  const ends = t;

  // Above the end of the road, for whoever looks from the left and from ahead, as the camera does by then.
  let x = 0;
  for (const letter of 'Oops') {
    const [wide, ...strokes] = LETTERS[letter];
    for (const [i, points] of strokes.entries()) {
      const drawn = points.map(([u, up]) => { const right = (x + u) * 1.9; return [17 - right * .93, 1.9 - right * .37, 3 + up * 1.9 + .25 * Math.sin(x * 4)]; });
      go(i ? .04 : .1, ...drawn[0]);
      trace(drawn, i || letter !== 'p' ? .2 : .1);
    }
    x += wide;
  }
  return { lines, way, ends, oops: t };
}

/** Three letters above it say that it sleeps. */
const dreams = () => [[-1.7, 3, .42, .3], [-1.1, 3.55, .62, .9], [-.25, 4.3, .85, 1.5]].map(([side, up, size, begin]) => ({ points: LETTERS.z[1].map(([x, y]) => [FOOT[0], side + x * size, up + y * size]), begin, lasts: .4, weight: 1 }));

/** A mesh that draws these rows of a list like that of the next island. */
function like(next, list, from, count) {
  const { geometry: { attributes, index }, material, renderOrder } = next, geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', attributes.position);
  geometry.setIndex(index);
  ['from', 'to', 'line'].forEach((name, i) => geometry.setAttribute(name, new T.InterleavedBufferAttribute(list, 4, from * 12 + i * 4)));
  geometry.instanceCount = count;
  const mesh = Object.assign(new T.Mesh(geometry, material), { frustumCulled: false, renderOrder, visible: false, userData: { shadow: false } });
  mesh.layers.set(PAINT_LAYER);
  return mesh;
}

/** Lines of light like those of the next island, and the clock that says how much of them is there: begin and lasts count in its seconds. */
function makeLines(next, lines) {
  const rows = [];
  for (const { points, begin, lasts, weight } of lines) {
    const ways = [0];
    for (let i = 1; i < points.length; i++) ways.push(ways[i - 1] + Math.hypot(...points[i].map((v, k) => v - points[i - 1][k])));
    for (let i = 1; i < points.length; i++) rows.push(...points[i - 1], ways[i - 1], ...points[i], ways[i], weight, begin, lasts, ways.at(-1));
  }
  const clock = { value: 0 }, mesh = like(next, new T.InstancedInterleavedBuffer(new Float32Array(rows), 12), 0, rows.length / 12);
  const { uniforms, vertexShader, fragmentShader, side, transparent, depthWrite, blending, blendSrc, blendDst } = next.material;
  mesh.material = new T.ShaderMaterial({ uniforms: Object.assign(Object.create(Object.getPrototypeOf(uniforms)), { uShare: clock }), vertexShader, fragmentShader, side, transparent, depthWrite, blending, blendSrc, blendDst });
  return { mesh, clock };
}

export function create(world) {
  const { car, road, ground, solids, place, drive, watch, play, look, shake, found, calm } = world;
  const UP = new T.Vector3(0, 1, 0), v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), euler = new T.Euler(0, 0, 0, 'YXZ');
  const { x: endX, z: endZ } = road.at(459);
  let seen = 0, rests = 0, asked = false, things = null;                     // seen: 1 as soon as the ending is on the screen, 2 when the visitor sits in the car again. things: all that this toy needs, when it is there
  let phase = null, time = 0, over = null, back = null, count = 0, now = ROUNDS[0], fresh = true;                             // fresh: the gas that is pressed now belongs to what comes next, not to what is over

  const go = next => { phase = next; time = 0; };

  // ---------------------------------------------------------------- what is there

  async function fetch() {
    const next = look.scene.getObjectByName('next island'), top = place('top'), [sign, umbrella] = ['barrier', 'umbrella'].map(name => top?.part(name)?.object);
    if (asked || !sign || !umbrella || !next?.geometry.instanceCount) return;
    asked = true;
    const { pencil: [pencil], stick: [stick], gull: gulls, wing } = await world.bring('toys_covered', { pencil: 1, stick: 1, gull: 2, wing: 4 });
    const way = readRoad(next), drawn = plan(), onRoad = line => ({ ...line, points: line.points.map(p => way.at(...p)) });
    // The road that is there already runs away toward the next island before the pencil gets to work. So its lines are told from their other end, and they are whole at the time -1 and gone at 0.
    const lines = makeLines(next, [...drawn.lines.map(onRoad), ...way.lines.map(({ points, weight }) => ({ points: [...points].reverse(), weight, begin: -.01, lasts: -.98 }))]);
    const snores = makeLines(next, dreams().map(onRoad)), rest = like(next, next.geometry.attributes.from.data, way.rows, next.geometry.instanceCount - way.rows);
    for (const one of [lines.mesh, snores.mesh, rest]) world.put(one);
    gulls.forEach((one, i) => { one.add(wing[i * 2], wing[i * 2 + 1]); });
    const { x, y, z } = sign.position, [a, , b] = way.at(FOOT[0], -2), [c, , d] = way.at(FOOT[0], -1), middle = way.at(FOOT[0], FOOT[1] + Math.cos(SLEEPS) * LONG / 2, FOOT[2] + Math.sin(SLEEPS) * LONG / 2);
    things = {
      top, next, way, drawn, lines, snores, rest, pencil, stick, gulls, wing,
      sign: { object: sign, home: sign.position.clone(), turned: sign.quaternion.clone(), solid: solids.all.find(one => one.place === 'top' && Math.hypot(one.x - x, one.z - z) < .5) },
      umbrella: { object: umbrella, home: umbrella.position.clone(), turned: umbrella.quaternion.clone() },
      log: Object.assign(solids.add({ at: [a, y - .2, b], ax: [c - a, 0, d - b], w: 2.6, d: .9, h: 2 }), { off: true }),    // nobody drives through the pencil from behind
      touched: [{ at: new T.Vector3(...middle), r: 2, touch: calls }],
    };
  }

  /** The pencil is there, and our own drawing takes the place of the one behind the barrier. They look the same, but ours can change. */
  function shows(yes) {
    const { next, lines, snores, rest, pencil, stick, gulls, log } = things;
    if (yes) next.layers.disableAll(); else next.layers.set(PAINT_LAYER);                         // it says for itself whether it is visible
    lines.mesh.visible = snores.mesh.visible = rest.visible = pencil.visible = yes;
    stick.visible = gulls[0].visible = gulls[1].visible = false;
    log.off = !yes;
  }

  // ---------------------------------------------------------------- the pencil

  /** What it does and since when, how much of the old road is there, for how many seconds it has drawn (ink), how steep it leans, whether it has given up, where it is, and how far it has come on its hop. */
  const pen = { does: 'sleeps', since: 0, old: 1, ink: 0, all: 0, turn: SLEEPS, gives: false, at: new T.Vector3(), turned: new T.Quaternion(), from: new T.Vector3(), before: new T.Quaternion(), way: 1, seconds: 1, hop: 0 };
  /** It begins something else, and hops over there first: in so many seconds, so high. */
  function does(what, seconds = 0, hop = 0) {
    if (pen.does === what) return false;
    Object.assign(pen, { does: what, since: 0, way: seconds ? 0 : 1, seconds, hop });
    pen.from.copy(pen.at); pen.before.copy(pen.turned);
    return true;
  }
  /** This much is drawn now: first the old road goes, then the new one comes. */
  function inks(old, ink) {
    Object.assign(pen, { old, ink });
    things.lines.clock.value = ink || -old;
  }
  /** at: its point. up: a point toward which it stands. tall: stretched or squeezed. */
  function pose(at, up, dt, tall = 1) {
    q.setFromUnitVectors(UP, v.set(...up).sub(w.set(...at)).normalize());
    if (pen.way < 1) pen.way = Math.min(pen.way + dt / pen.seconds, 1);
    const f = smooth(0, 1, pen.way);
    pen.at.lerpVectors(pen.from, w, f).y += pen.hop * 4 * pen.way * (1 - pen.way);
    pen.turned.copy(pen.before).slerp(q, f);
    const { pencil } = things;
    pencil.position.copy(pen.at); pencil.quaternion.copy(pen.turned); pencil.scale.set(2 - tall, tall, 2 - tall);
  }

  /** Where its point is when it has drawn for so many seconds. */
  function pointAt(t) {
    const { way, ends } = things.drawn, i = clamp(way.findIndex(one => one.t > t), 1, way.length - 1), a = way[i - 1], b = way[i], long = b.t - a.t, f = clamp((t - a.t) / long);
    const hops = long < .125 && b.p[2] < .5 && t < ends - .7 ? 1.4 * f * (1 - f) : 0;
    return a.p.map((one, k) => mix(one, b.p[k], f) + (k === 2 ? hops : 0));
  }

  /** It leans on the barrier from behind, or lies there: so steep, in radians. */
  function leans(dt, turn) {
    const [s, side, up] = FOOT, { way } = things, tip = way.at(s, side + Math.cos(turn) * LONG, up + Math.sin(turn) * LONG);
    pen.turn = turn;
    pose(tip, way.at(s, side, up), dt);
  }

  /** It sleeps, and snores. */
  function sleeps(dt) {
    const t = time % 5.2, { snores: { clock }, sign } = things;
    clock.value = calm ? 2 : t < 3.6 ? t : 2 * (1 - smooth(3.6, 4.1, t));
    if (t < dt) play('snore', { at: sign.home, volume: .5 });
    leans(dt, SLEEPS + (calm ? 0 : .013 * Math.sin(time * Math.PI * 2 / 2.6)));
  }

  /** It has lost what it was leaning on. There it lies, looks up, and sees a car. */
  function falls(dt) {
    does('falls');
    const t = pen.since += dt, lands = Math.sqrt((SLEEPS - LIES) / 3.8), { way } = things;
    leans(dt, t < lands ? SLEEPS - 3.8 * t * t : LIES + .1 * Math.max(Math.sin((t - lands) * Math.PI / .22), 0) * (t < lands + .22) + .3 * smooth(FALLS - .4, FALLS - .2, t));
    if (t < lands || t - dt >= lands) return;
    const [x, y, z] = way.at(FOOT[0], 1);
    play('thud', { at: { x, y, z }, pitch: 1.2 });
    shake(.2);
    look.burst('powder', world.weak ? 8 : 18, { x, y: y - .2, z }, { wide: 2.6, out: 1.6, up: 1.4 });
  }

  /** It draws as fast as it can, but it gets tired. s: where the car is. */
  function draws(dt, s) {
    const { drawn: { ends }, way, sign: { home } } = things, [at] = pointAt(pen.ink), gap = at - s, was = pen.ink;
    pen.gives ||= gap < CLOSE && at > 13 || was >= ends;
    if (pen.old) inks(Math.max(pen.old - dt / LEAVES, 0), 0);
    else inks(0, Math.min(was + dt * (pen.gives ? 3 : mix(3.4, 1.35, smooth(1, 11, at)) * smooth(LEAD + 1, LEAD - .5, gap)), ends));
    if (pen.gives) { stands(dt); return; }
    if (does('draws', .4, 1.5)) { play('boing', { at: home, pitch: .8 }); play('zip', { at: home, pitch: .8 }); }
    pen.since += dt;
    const p = pointAt(pen.ink), waits = pen.ink === was, beats = t => Math.floor(t);
    if (waits) p[2] += .3 * Math.abs(Math.sin(pen.since * 7));                                    // it waits, and taps on the road
    const [x, y, z] = way.at(...p);
    if (waits ? beats(pen.since * 7 / Math.PI) !== beats((pen.since - dt) * 7 / Math.PI) : beats(pen.ink / .26) !== beats(was / .26)) play(waits ? 'tick' : 'pencil', { at: { x, y, z }, pitch: .85 + .3 * Math.random(), volume: .7 });
    pose([x, y, z], way.at(p[0] + .5, p[1] * .45, LONG), dt);
  }

  /** It has to wake up first. */
  function works(dt, s) {
    if (pen.does === 'sleeps' || pen.does === 'falls' && pen.since < FALLS) falls(dt); else draws(dt, s);
  }

  /** It cannot go on, and stands there out of breath. over: how far it bends over to look down. */
  function stands(dt, over = 0) {
    does('stands', .4, .9);
    pen.since += dt;
    const { way } = things, puffs = calm ? 0 : .035 * Math.sin(pen.since * 9);
    pose(way.at(13, 3.2), way.at(13 + over * 3, 3.6 - over * 2.4, LONG), dt, 1 + puffs);
  }

  /** The pencil in its hurry says what everybody thinks. */
  function writes(dt) {
    const { drawn: { oops }, way } = things;
    does('writes', .3, .4);
    inks(0, Math.min(pen.ink + dt, oops));
    const p = pointAt(pen.ink);
    pose(way.at(...p), way.at(p[0] - 1.2, p[1] + 2, p[2] + LONG), dt);
  }

  /** It turns round and rubs everything out, on its way back to the barrier. */
  function rubs(dt) {
    const { drawn: { ends }, way } = things, was = pen.since;
    if (does('rubs', .35, 1)) { pen.all = pen.ink; play('boing', { at: car, pitch: 1.1 }); }
    pen.since += dt;
    inks(0, Math.max(pen.ink - dt * pen.all / 1.2, 0));
    const [s, , up] = pointAt(now.oops ? pen.ink : Math.min(pen.ink, ends)), side = 1.5 * Math.sin(pen.since * 15), hop = .35 * Math.abs(Math.sin(pen.since * 9));
    if (Math.floor(was / .3) !== Math.floor(pen.since / .3)) { const [x, y, z] = way.at(s, side); play('rub', { at: { x, y, z }, pitch: .9 + .3 * Math.random(), volume: .7 }); }
    pose(way.at(s, side * .7, up + hop + LONG), way.at(s, side, up + hop), dt);
  }

  /** It rubs everything out and hides behind the barrier. When that stands (leaned: again) the pencil leans on it, and the old road comes back. */
  function tidies(dt, leaned) {
    if (pen.ink > 0) { rubs(dt); return; }
    does('hides', .45, .8);
    leans(dt, pen.turn + clamp((leaned ? SLEEPS : LIES) - pen.turn, -2.4 * dt, .75 * dt));
    if (leaned) inks(Math.min(pen.old + dt / RETURNS, 1), 0);
  }

  /** It is as if nothing had happened. */
  function asleep() {
    inks(1, 0);
    Object.assign(pen, { does: 'sleeps', way: 1, gives: false });
    leans(0, SLEEPS);
  }

  // ---------------------------------------------------------------- the barrier

  const step = makeSoft(), bow = makeSoft(), low = makeSoft();
  /** The barrier goes so many meters to the right, like somebody who carries a wardrobe. It gets there in so many seconds. nods: it leans over to the car, in radians. ducks: it makes itself small, 0 to 1. */
  function moveSign(dt, aside, { seconds = 1, nods = 0, ducks = 0, jumps = 0 } = {}) {
    const { sign: { object, home, turned }, top } = things, was = step.value;
    step.follow(aside, seconds / 2, dt); bow.follow(nods, .22, dt); low.follow(ducks, .2, dt);
    const walks = calm ? 0 : clamp(Math.abs(step.speed) / 2.5), rocks = Math.sin(step.value * Math.PI / .85) * .16 * walks;
    object.position.copy(home).addScaledVector(v.set(1, 0, 0).applyQuaternion(turned), step.value);
    object.position.y = mix(home.y, ground.height(object.position.x, object.position.z), clamp(step.value)) + Math.abs(rocks) * 1.1 + jumps;
    object.quaternion.copy(turned).multiply(q.setFromEuler(euler.set(bow.value, -.35 * walks * Math.sign(step.speed), rocks)));
    object.scale.y = 1 - .35 * low.value;
    top.place.stirred = true;
    if (Math.floor(was / .85) !== Math.floor(step.value / .85)) play('step', { at: object.position, pitch: .6 });
  }

  // ---------------------------------------------------------------- the umbrella

  const cloth = { hand: new T.Vector3(), tail: new T.Vector3() };                                 // where its handle is, and the direction from there to its top
  /** The umbrella is so far on its way from the lighthouse (0) to the roof of the car (1), and so far open. Less than 0: the wind has turned it inside out. ahead: it flies with its handle ahead. */
  function moveUmbrella(goes, open, ahead = 0) {
    const { umbrella: { object, home }, stick, top } = things, { hand, tail } = cloth, roof = drive.point(ROOF);
    hand.copy(home).y -= HANGS;
    tail.copy(hand).sub(roof).normalize().lerp(UP, 1 - ahead * smooth(0, .3, goes) * (1 - smooth(.75, 1, goes))).normalize();
    hand.lerp(roof, goes).y += 2 * Math.sin(Math.PI * goes);
    q.setFromUnitVectors(UP, tail);
    const wide = open < 0 ? .94 : mix(SHUT[0], 1, open);
    object.quaternion.copy(q);
    object.position.copy(hand).addScaledVector(tail, HANGS);
    object.scale.set(wide, open < 0 ? Math.min(open, -.05) : mix(SHUT[1], 1, open), wide);
    stick.position.copy(hand); stick.quaternion.copy(q);
    stick.visible = goes > 0;
    top.place.stirred = true;
  }
  /** It has seen that coming: it shuts, and flies after the car. t: seconds until it has got it, less than 0. */
  function chases(t) {
    const quick = now.late ? .58 : .7;
    moveUmbrella(clamp(1 + t / quick) ** 2, 1 - smooth(-quick - .25, -quick, t), 1);
  }

  // ---------------------------------------------------------------- two gulls

  let birds = 0;                                       // seconds since they are there
  /** They come by and look in: one sits on the hood, the other one flies beside a window. Then they fly on. */
  function flock(dt) {
    const { gulls, wing } = things, chest = drive.point([0, 1.45, -.1]), t = birds += dt;
    gulls.forEach((gull, i) => {
      const seat = drive.point(i ? [-2.05, 1.35, .85] : [-.2, 1.44, -1.5]), comes = 1 - smooth(-1.3, -.1 + .25 * i, t), goes = smooth(LEAVE + .3 * i, LEAVE + 1.9, t), sits = i ? 0 : 1 - smooth(.01, .08, comes + goes);
      gull.visible = comes < 1 && goes < 1;
      gull.position.set(seat.x - 11 * comes - 9 * goes, seat.y + 4.5 * comes + 6 * goes + .1 * Math.sin(t * 7 + i * 2) * (1 - sits), seat.z + (2 - 5 * i) * comes - 6 * goes);
      const flies = smooth(.05, .4, comes) + smooth(0, .25, goes), x = mix(chest.x - seat.x, goes ? -9 : 11, clamp(flies)), z = mix(chest.z - seat.z, goes ? -6 : 5 * i - 2, clamp(flies));
      gull.rotation.set(0, Math.atan2(x, z), .3 * sits * Math.sin(t * 3));                        // it puts its head on one side, and on the other
      for (const [k, side] of [1, -1].entries()) {
        const one = wing[i * 2 + k];
        one.position.x = side * .13 * sits;
        one.scale.x = 1 - .3 * sits;
        one.rotation.set(0, (k ? Math.PI : 0) + side * 1.3 * sits, (.15 + .6 * Math.sin(t * (13 + i) + i)) * (1 - sits));
      }
    });
  }

  // ---------------------------------------------------------------- the car

  const ride = { s: 0, speed: 0, side: makeSoft(), brakes: 0, returns: false, done: false }, air = { time: 0, way: null, begins: 0, ends: 0, x: 0, y: 0, z: 0, yaw: 0, turn: makeSoft() };

  /** Where the car is, seen from the drawn road, and how the road lies. */
  function placed() {
    const { way } = things, a = way.at(0), b = way.at(4), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), x = car.x - a[0], z = car.z - a[2];
    return { s: (x * dx + z * dz) / l, side: (z * dx - x * dz) / l, yaw: Math.atan2(-dx, -dz) };
  }
  /** The car stands in front of the barrier, or comes to it. */
  function isThere() {
    const { s, side, yaw } = placed();
    return world.free && s < 1 && s > -16 && Math.abs(side) < 3.5 && Math.abs(wrap(car.yaw - yaw)) < .8;
  }
  /** Somebody in the car wants to go on, although the road is over. Whoever steers hard wants to turn round. */
  const wants = () => fresh && world.hands.gas > .1 && Math.abs(world.hands.steer) < .6 && isThere();
  /** The horn or a finger wakes the pencil too. It opens the barrier, begins to draw, and waits for a while. */
  function calls() { if (pen.does === 'sleeps' && isThere()) wakes(); }
  function wakes() {
    go('opens');
    pen.gives = false;
    things.sign.solid.off = things.log.off = true;
    play('creak', { at: things.sign.home });
  }

  /** How high the road is: first there is snow, then there are the lines. */
  const high = s => { const [x, , z] = things.way.at(s); return mix(ground.height(x, z), things.way.at(Math.max(s, 0))[1], smooth(-.7, .5, s)); };
  function onRoad(s, side) {
    const { way } = things, [x, , z] = way.at(s, side), a = way.at(s + AXLE), b = way.at(s - AXLE), front = high(s + AXLE), rear = high(s - AXLE);
    return { x, y: (front + rear) / 2, z, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), pitch: Math.atan2(front - rear, 2 * AXLE) };
  }

  /** For how many seconds the car stands in the empty air, and how many it falls. */
  const stares = () => (now.oops ? things.drawn.oops - things.drawn.ends + .5 : STARES), falling = () => Math.sqrt(2 * now.deep / GRAVITY);

  /** The car is on the drawing. How fast it goes is still up to the visitor, and a little where. */
  function rides() {
    const { s, side, yaw } = placed(), turned = wrap(car.yaw - yaw), last = calm ? SHADE : ENDS;
    over = world.begin(end);
    if (!over) return;
    now = ROUNDS[count++ % ROUNDS.length];
    Object.assign(ride, { s, speed: Math.max(car.speed, CRAWLS), brakes: 0, returns: false, done: false });
    ride.side.set(side);
    world.hour(455);
    drive.hold((t, dt) => {
      const { gas, brake, steer } = world.hands, decided = ride.s > last - 4, left = last - ride.s;
      ride.brakes = brake > .3 && !decided ? ride.brakes + dt : 0;
      ride.returns = ride.done || ride.brakes > .7 || ride.returns && gas < .1;
      const ahead = pointAt(pen.ink)[0] - ride.s, most = pen.gives ? FAST : Math.max((ahead - CLOSE + .4) * 4, 0);
      const isBack = ride.s < BACK && ride.speed <= 0, isFree = isBack && (!ride.done || step.value < .05 && (gas < .1 || time > 14));     // whoever still holds the pedal would push against the barrier
      const wish = ride.returns ? isBack ? 0 : -3.5 : ride.brakes ? 0 : Math.min(calm ? CRAWLS : mix(CRAWLS, FAST, clamp(gas)), most, Math.sqrt(Math.max(14 * left, 0)));
      ride.speed += clamp(wish - ride.speed, -13 * dt, 4 * dt);
      ride.s += ride.speed * dt;
      if (phase === 'nothing' && time > stares() || isFree) return null;
      ride.side.follow(clamp(steer, -1, 1) * .9, .8, dt);
      const at = onRoad(ride.s, ride.side.value), down = phase === 'nothing' ? smooth(-LOOKS, .3 - LOOKS, time - stares()) : 0;
      at.yaw += turned * Math.exp(-t * 2.5) - clamp(ride.side.speed / Math.max(ride.speed, 3), -.3, .3);
      at.pitch -= .17 * down;
      at.roll = down * .012 * Math.sin(time * 38);                                                // it holds its breath
      at.rolls = ride.speed;
      return at;
    }, { stands: true, loose: .3, keeps: Infinity, ends: how => { if (how !== 'dropped') gives(how); else if (phase === 'nothing') drops(); else closes(); } });
    go('rides');
  }

  /** From where it is now the car flies along these moments, see moves.js. lets: at the end of them it is let go. */
  function fly(moments, lets) {
    const { time, x, y, z, yaw } = air;
    Object.assign(air, { begins: time, ends: lets ? time + moments.at(-1).t : Infinity, way: makeWay([{ t: 0, x, y, z, yaw }, ...moments]) });
  }

  /** There it goes. The umbrella takes it by the roof, and from then on it hangs. */
  function drops() {
    const { x, y, z } = drive.point(ROOF), { yaw } = car, { deep, late, oops } = now, caught = falling(), n = 7;
    Object.assign(air, { time: 0, x, y: y - deep, z, yaw });
    fly([{ t: 1, x }]);
    air.turn.set(0);
    drive.hold((t, dt) => {
      const since = t - caught, { gas, steer } = world.hands;
      air.time = t;
      if (since < 0) return { x, y: y - GRAVITY / 2 * t * t, z, yaw };
      if (t > air.ends) return null;
      Object.assign(air, air.way(t - air.begins));
      const swings = GRAVITY * caught / n * Math.exp(-3 * since) * Math.sin(n * since), puffs = late ? .3 * pants(since) : 0, sinks = oops ? 1.1 * smooth(.95, 1.4, since) * (1 - smooth(1.8, 3, since)) : 0;
      return { x: air.x, y: air.y - swings - puffs - sinks, z: air.z, yaw: air.yaw + air.turn.follow(phase === 'hangs' ? -.5 * clamp(steer, -1, 1) : 0, .8, dt), rolls: gas * 9 };                       // the wheels still turn
    }, { by: ROOF, loose: .8, keeps: Infinity, ends: how => { if (how !== 'dropped') gives(how); else lands(); } });
    go('falls');
    play('slidedown', { at: car, pitch: late ? .8 : 1 });
  }
  /** The umbrella had to run. How far it has closed again, gasping for breath, 0 to 1. */
  const pants = since => (.5 - .5 * Math.cos(since * 11)) * smooth(.4, .8, since) * (1 - smooth(3.4, 4.2, since));

  function comesHome() {
    const { home } = things.sign, { x, y, z, yaw } = road.at(LANDS);
    go('returns');
    fly([{ t: 1.3, x: home.x + .3, y: home.y + 2.95 + ROOF[1], z: home.z - .2, yaw: 1.8 }, { t: 2.9, x, y: y + ROOF[1], z, yaw: yaw + Math.PI }, { t: 3 }], true);
    birds = Math.max(birds, LEAVE);
    frame('home');
    play('gust', { at: car, pitch: 1.2 });
  }

  function lands() {
    go('lands');
    play('thud', { at: car });
    play('latch', { at: car });
    look.burst('powder', 12, { x: car.x, y: car.y + .1, z: car.z }, { wide: 1.6, out: 2, up: 1 });
  }

  /** The car is free again, and everybody else goes back to where they were. */
  function closes() {
    const done = over;
    over = null;
    fresh = false;
    follows();
    world.hour(null); world.headlights(null);
    go('closes');
    done?.();
  }

  /** Somebody else needs the car. Far out in the air it is above another part of the road, and that would begin to tell its story. So the car is back on the summit at once. */
  function gives(how) {
    if (how === 'freed' && ride.s > SHADE) drive.place(LANDS);
    if (over) end();
  }

  /** It is over right now, and everything is as it was. */
  function end() {
    closes();
    phase = null;
    const { umbrella, stick, top, sign, gulls, log } = things;
    umbrella.object.position.copy(umbrella.home); umbrella.object.quaternion.copy(umbrella.turned); umbrella.object.scale.setScalar(1);
    stick.visible = gulls[0].visible = gulls[1].visible = false;
    for (const one of [step, bow, low]) one.set(0);
    moveSign(0, 0);
    sign.solid.off = log.off = false;
    top.place.stirred = true;
    asleep();
  }

  // ---------------------------------------------------------------- the camera

  const eye = [0, 1, 2].map(() => makeSoft()), aim = [0, 1, 2].map(() => makeSoft());
  let shot = null, age = 0;                             // age: for how many seconds it has been this shot
  /** The camera goes to one of SHOTS, or stays there. What it looks at is never far below or above the car. */
  function frame(name) {
    const shots = world.stage.camera.aspect < 1 ? UPRIGHT : SHOTS;
    if (shot !== shots[name]) age = 0;
    shot = shots[name];
    if (back || calm) return;
    const goal = (a, b) => a.map((one, k) => mix(one, b[k], smooth(0, ENDS - 3, ride.s + ride.speed * SHOTS.out.slow[k])));                               // a soft value is late by this much
    const from = () => goal((shot.from ?? shot).at, shot.at), looks = () => (shot.look ? goal((shot.from ?? shot).look, shot.look) : [car.x, 0, car.z]);
    for (const [k, one] of from().entries()) eye[k].set(one);
    for (const [k, one] of looks().entries()) aim[k].set(one);
    let then = 0;
    back = watch({
      at(t) {
        const dt = Math.min(t - then, .1), to = looks(), above = (shot.above ?? 0) * (1 - smooth(1, 2.4, age += dt));
        then = t;
        to[1] = clamp(to[1], car.y + 1.25 + above, car.y + 3.2) + (phase === 'falls' && now.oops ? 1.3 : 0);         // an umbrella that is inside out is taller
        aim.forEach((one, k) => one.follow(to[k], phase === 'falls' ? .25 : shot.look ? shot.slow[k] : .4, dt));
        return from().map((one, k) => eye[k].follow(one, shot.slow[k], dt));
      },
      look: () => aim.map(one => one.value), lens: shots.lens, comes: 2.2, goes: 1.3, seconds: 30,
    });
  }

  /** It is behind the car again. */
  function follows() {
    back?.();
    back = null;
  }

  // ---------------------------------------------------------------- the story

  const STORY = {
    /** The barrier has noticed the car, and steps aside. The pencil falls down, and gets to work. */
    opens(dt) {
      const { s, side, yaw } = placed(), { gas, steer } = world.hands, turned = wrap(car.yaw - yaw), startled = time < .32, hurry = clamp(-s / Math.max(car.speed, 3) * .8, .35, 1);
      const comes = Math.abs(side) < 3 && Math.abs(turned) < .6 && (Math.abs(steer) < .6 || steer * turned > -.2);         // or else the visitor steers away, and nobody holds them back
      moveSign(dt, startled ? 0 : clamp(side + 2.9, ASIDE, 6), { seconds: hurry, nods: startled ? .3 : 0, jumps: startled && !calm ? .3 * Math.sin(time * Math.PI / .32) : 0 });
      if (pen.does === 'sleeps' && time < .5) leans(dt, SLEEPS); else works(dt, s);
      Object.assign(ride, { s, speed: car.speed });
      if (comes && s > -5 && gas > .1) frame('out'); else if (!comes || s < -6 || car.speed < .5) follows();
      if (comes && s > BEGINS && s < 6) rides();
      else if (time > 7 || !world.free || s < -18) closes();
    },
    rides(dt) {
      moveSign(dt, ASIDE, { nods: ride.s > -3 && ride.s < 4 ? .3 : 0 });
      works(dt, ride.s);
      frame('out');
      if (calm && ride.s > SHADE - .2) go('shades'); else if (ride.s > ENDS - .1 && ride.speed < .4) go('nothing');
    },
    /** One second of nothing. Only the umbrella has noticed already. */
    nothing(dt) {
      const left = stares() - time;
      moveSign(dt, ASIDE);
      if (now.oops) writes(dt); else stands(dt);
      chases(-left - falling());
      if (left < LOOKS && left + dt >= LOOKS) { world.headlights(1); play('plink', { at: car }); }
    },
    falls(dt) {
      const since = air.time - falling(), { late, oops } = now, passes = t => since > t && since - dt <= t;
      moveSign(dt, since < .3 ? ASIDE : 0);
      if (since < 0) { stands(dt, smooth(0, .3, time)); chases(since); return; }
      if (since - dt < 0) { play('fump', { at: car }); shake(.5); }
      if (oops && passes(.95)) { play('gust', { at: car }); play('rip', { at: car, pitch: .6, volume: .5 }); }
      if (oops && passes(1.75)) { play('fump', { at: car, pitch: 1.15 }); shake(.3); }
      const saved = oops ? 2 : 1.1, opens = smooth(0, .22, since) + .12 * Math.sin(since * 14) * Math.exp(-4 * since), flips = oops ? smooth(.95, 1.1, since) * (1 - smooth(1.7, 1.85, since)) : 0;
      moveUmbrella(1, late ? opens - .4 * pants(since) : mix(opens, -.7 + .08 * Math.sin(since * 40), flips));
      if (since < saved - .65) stands(dt, 1 - smooth(.1, .5, since)); else tidies(dt);
      if (since < saved) return;
      go('rises');
      frame('poster');
      fly([{ t: 1.9, ...shot.car, y: shot.car.y + ROOF[1] }]);
      birds = -2.3;
      play('gust', { at: car, pitch: .8 });
    },
    rises(dt) {
      floats(dt);
      if (time > 2) { go('hangs'); world.say(now.words); }
      else if (world.hands.brake > .3) comesHome();
    },
    /** The picture to remember. */
    hangs(dt) {
      floats(dt);
      if (time > 3.2 || world.hands.brake > .3) comesHome();
    },
    returns(dt) {
      floats(dt, 1.5 - Math.abs(time - 1.2) * 3);
    },
    /** The umbrella lets go, and flies home. */
    lands(dt) {
      moveSign(dt, 0);
      tidies(dt, true);
      moveUmbrella(smooth(0, 1, 1 - (time - .15) / 1.3), 1 - smooth(0, .3, time) * (1 - smooth(1.4, 1.7, time)));
      if (time > 1) follows();
      if (time > 1.75) { closes(); found('covered'); }
    },
    /** For whoever prefers less motion: the car waits on the drawing, and the umbrella comes and opens above it. */
    shades(dt) {
      moveSign(dt, ride.s < BACK ? 0 : ASIDE);
      if (ride.s < BEGINS) tidies(dt, step.value < .5); else stands(dt);
      moveUmbrella(smooth(.4, 2.2, time) * (1 - smooth(6.6, 8.2, time)), time < 4 ? 1 - smooth(.1, .5, time) * (1 - smooth(2.2, 2.6, time)) : 1 - smooth(6.2, 6.6, time) * (1 - smooth(8, 8.4, time)));
      if (time > 2.2 && time - dt <= 2.2) play('fump', { at: car });
      if (time > 2.7 && time - dt <= 2.7) { world.say(now.words); found('covered'); }
      ride.done = time > 6.3;
    },
    /** Everything goes back to where it was. If the visitor wants to go on, it begins again. */
    closes(dt) {
      const { sign, log } = things, clear = step.value < .05 || Math.abs(placed().s) > 2.7;
      if (wants()) { wakes(); return; }
      moveSign(dt, clear ? 0 : ASIDE);
      tidies(dt, step.value < .5);
      sign.solid.off = log.off = step.value > .05;
      if (step.value > .02 || pen.old < 1 || pen.turn < SLEEPS - .01) return;
      phase = null;
      asleep();
    },
  };
  /** The umbrella holds the car in the air, and everybody down there does as if nothing had happened. */
  function floats(dt, ducks = 0) {
    moveSign(dt, 0, { ducks: clamp(ducks) });
    tidies(dt);
    moveUmbrella(1, now.late ? 1 - .4 * pants(air.time - falling()) : 1);
    flock(dt);
  }

  return {
    at: { x: endX, z: endZ }, r: 34, beyond: true,
    tick(dt) {
      const { here, free } = world;
      rests = 0;
      fresh ||= world.hands.gas < .1;
      if (free && here.s > 455.2) seen = 2;                                                       // nobody gets there before the ending
      if (!over && (here.s < HOME || Math.abs(here.side) > 13)) seen = 0;
      if (seen && !things) fetch();
      if (!things) return;
      const { pencil, snores } = things;
      if (!phase && pencil.visible !== seen > 1) {
        if (seen > 1) { shows(true); asleep(); } else if (!world.sees(pencil.position, LONG)) shows(false);
      }
      if (!pencil.visible) return;
      time += dt;
      if (phase) { snores.clock.value = 0; STORY[phase](dt); return; }
      sleeps(dt);
      if (wants()) wakes();
    },
    leave() {
      if (phase) end();
      seen = 0;
      if (things) shows(false);
    },
    get things() { return !phase && things?.pencil.visible ? things.touched : []; },
    honk() {
      if (phase === 'hangs') birds = Math.max(birds, LEAVE); else if (!phase && things?.pencil.visible) calls();
    },
    /** Comes when the ending begins, and once more when the visitor comes back from it to drive on. Twice at once: they go somewhere else. */
    rest() {
      if (phase) end();
      seen = rests++ || world.here.s < SUMMIT ? 0 : seen + 1;
      if (seen < 2 && things) shows(false);                                                       // the ending is as quiet as the first time
    },
  };
}
