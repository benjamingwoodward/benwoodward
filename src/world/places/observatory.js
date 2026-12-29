import { location, distance as roadMeter } from '../route.js';
import { standOf } from '../../data/finds.ts';
const local = p => location(1342, p);
import { makeGlobe } from './globe.js';
// The summit, see art/chapters/places/observatory.py. Nobody asks for anything here: the band goes silent, the dome turns with the car, and in the cabin somebody is still drawing. At the end of
// the road a line of light runs along the whole way, from the harbor up to here. That is in the model itself, see ../acts.js. Here is what one hears of it, and what answers.
import { makeAfternoon } from './afternoon.js';
import * as T from 'three';
import { makePencil } from './pencil.js';

const RING = 'observatory', STARTS = .15, RUNS = 3.2, FROM = 2, TO = roadMeter(1338.6);                         // the light: seconds after the stop, seconds it needs, and its road meters. The same as in the model
const SCALE = [-12, -8, -5, -3, 0, 4, 7, 9, 12, 16];   // half steps: one note for each chapter that the light passes, up to the summit
const FAR = [['ship', .7, 1], ['ratchet', .3, 1.1], ['bell', .4, 1], ['crunch', .5, 1], ['latch', .35, 1.5], ['toot', .22, 1.1], ['porch', .4, 1], ['closing', .3, 1], ['relay', .5, 1], ['latch', .3, .8]];    // and what answers there, very softly: what, how loud, how high
const EYE = local([-87, 60, -47]), NEAR = 9;                  // from where one looks back over the island, and how far away from there the notes are heard
const TURNS = [roadMeter(1298), [0, 2.1, 4.2, 9.5, 11.6, 13.3]];  // the road meter from which the dome turns with the car, and the seconds of its crank
const OPENS = 5.4;                                     // seconds after the stop: a pencil begins to scratch behind the cabin, where the bridge is
const LINE = 24, RESTS = 6, LIFTS = .5;                // seconds: so long the pencil needs for the next island, then it is looked at, and so long the hand is on its way to the paper
const REACH = [.85, 1.18];                             // the arm is one piece. So much shorter or longer it may get so that the pencil stays on the paper
const HEARS = 40, GLOWS = [3.6, 88];                   // meters from which somebody at the desk hears the horn, and the seconds in which the way is lit
/** Where the dome looks when somebody turns it on: the workshop, the mountains, and the sea where nothing is yet (turned from where it comes to rest, in degrees). */
const LOOKS = [-34, 22, 150, 0];
const RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = t => t * t * (3 - 2 * t), hump = u => Math.sin(Math.PI * clamp(u)), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** At which second the light is at a road meter. It runs like the path in the model. */
const passes = s => { const goal = (s - FROM) / (TO - FROM); let a = 0, b = 1; for (let i = 0; i < 24; i++) { const u = (a + b) / 2; if (u * u * (3 - 2 * u) * .35 + u * .65 < goal) a = u; else b = u; } return STARTS + RUNS * a; };

/** The way of the pencil, as the shoulder sees it: the middle of each triangle of the drawing, in the order in which they are drawn. */
function wayOf(sketch, arm) {
  const mesh = sketch.children.find(({ geometry }) => geometry?.index), points = [];
  if (!mesh?.geometry.index.array) return points;      // the graphics card has them already
  const { index, attributes: { position } } = mesh.geometry, into = arm.userData.rest.clone().invert().multiply(sketch.userData.rest), corner = new T.Vector3();
  for (let i = 0; i < mesh.geometry.userData.whole; i += 3) {                                          // behind these are the shorter lists for far away
    const middle = new T.Vector3();
    for (let k = 0; k < 3; k++) middle.add(corner.fromBufferAttribute(position, index.getX(i + k)));
    points.push(middle.divideScalar(3).applyMatrix4(into));
  }
  return points;
}

export function create(world) {
  const afternoon = makeAfternoon(world);
  const { car, road, place, play, look, calm, cue, clock, hand } = world;
  const { nodes, lamps } = place, since = clock.since(RING, 'ring', true), at = name => new T.Vector3().setFromMatrixPosition(nodes[name].matrixWorld);
  const spots = { desk: new T.Vector3(...local([-74.2, 44.6, -51.6])), shelf: new T.Vector3(...local([-79, 44.6, -51.7])), lamp: new T.Vector3(...local([-70.9, 44.7, -44.9])), dome: new T.Vector3(...local([-62, 46, -47.2])), bridge: new T.Vector3(...local([-106, 39, -52])) };
  const arm = hand('draws'), sketch = hand('sketch'), dome = hand('dome'), racer = hand('valley_racer');
  const around = (p, r) => lamps.filter(lamp => lamp.p.distanceTo(p) < r && lamp.node === 'static'), desk = around(spots.desk, 1.9), shelf = around(spots.shelf, 3), lamp = lamps.filter(one => one.p.distanceTo(spots.lamp) < 1);

  // ---------------------------------------------------------------- the light on its way up

  const chapters = ['harbor', 'workshop', 'market', 'arctic', 'mountains', 'crossroads', 'desert', 'hackathon', 'city', RING].map(id => clock.meter(id)), eye = new T.Vector3(...EYE);
  const toward = s => { const { x, y, z } = road.at(s); return eye.clone().add(new T.Vector3(x, y, z).sub(eye).setLength(NEAR)); };
  chapters.forEach((s, i) => {
    const p = toward(s), when = calm ? .1 + i * .32 : passes(s), [name, volume, pitch] = FAR[i];
    cue(RING, when, () => { play('weekday', { at: p, volume: .75, pitch: 2 ** (SCALE[i] / 12) }); play(name, { at: p, volume, pitch }); });
  });
  cue(RING, 0, () => play('ratchet', { at: car, volume: .55, pitch: 1.3 }));                          // the handbrake
  cue(RING, OPENS, () => play('pencil', { at: spots.bridge, volume: 1.1, pitch: .85 }));
  for (const seconds of TURNS[1]) cue(TURNS[0], seconds, () => play('turning', { at: spots.dome, volume: 1 }));

  // ---------------------------------------------------------------- answers

  const answers = new Map(), soon = [], later = (seconds, run) => soon.push({ seconds, run });
  const reply = (id, seconds, run) => { if (answers.has(id)) return false; answers.set(id, { seconds, t: 0, run }); return true; };
  const flare = (list, u, most) => { for (const one of list) one.level = 1 + most * hump(u); };
  const lit = () => { const t = since(); return t > GLOWS[0] && t < GLOWS[1]; };

  /** Every place on the way answers with its lights, the nearest first. */
  const ways = ['observatory', 'city', 'hackathon2', 'hackathon', 'desert', 'crossroads', 'mountains', 'arctic2', 'arctic', 'home', 'harbor'].map(id => lamps.filter(({ node }) => node === `way_${id}`));
  const shines = () => lit() && reply('ways', 2.9, u => { const t = u * 2.9; ways.forEach((list, i) => { const v = (t - i * .19) / .8; if (v > 0 && v < 1.3) flare(list, Math.min(v, 1), 1.5); }); })
    && (ways.forEach((_, i) => i < SCALE.length && later(i * .19, () => play('weekday', { at: toward(chapters.at(-1 - i)), volume: .5, pitch: 2 ** (SCALE.at(-1 - i) / 12) }))), true);
  /** Whoever sits over the drawing looks up and waves with the pencil. */
  let waves = 0;
  const greets = () => reply('desk', 2.4, u => { waves = calm ? 0 : clamp(u / .16) * clamp((1 - u) / .2); flare(desk, u, .5); }) && (play('rustle', { at: spots.desk, volume: .7 }), true);
  /** Each time the dome looks somewhere else. */
  let looks = 0, from = 0, to = 0;
  const turns = () => reply('dome', 2.6, u => { dome.turn.y = (from + (to - from) * smooth(u)) * RAD; }) && (from = to, to = LOOKS[looks++ % LOOKS.length], [0, 1.2].forEach(late => later(late, () => play('turning', { at: spots.dome, volume: 1, pitch: late ? 1.04 : 1 }))), true);
  /** The little car of wood rocks on its wheels, and the large one next to it does the same. */
  const rocks = () => reply('racer', 1.5, u => { racer.turn.z = 3 * RAD * Math.sin(u * 5 * Math.PI * 2) * (1 - u) ** 2; }) && (play('clack', { at: at('valley_racer'), volume: .7, pitch: .8 }), true);
  let dark = false;
  const lantern = () => { if (!lit()) return; dark = !dark; play('second', { at: spots.lamp, volume: 1 }); for (const one of lamp) one.level = dark ? 0 : 1; };
  const reads = () => reply('shelf', 1.6, u => flare(shelf, u, .6)) && play('pages', { at: spots.shelf, volume: .8 });

  // ---------------------------------------------------------------- somebody is still drawing

  /* The arm turns in the shoulder so that the tip of the pencil is where the line ends. */
  const way = wayOf(nodes.sketch, nodes.draws), tip = world.spot('tip').clone().applyMatrix4(nodes.draws.userData.rest.clone().invert()), goal = new T.Vector3(), rest = tip.clone().normalize(), toLine = new T.Quaternion(), toWave = new T.Quaternion(), up = new T.Euler();
  function draw(ink, seconds, rests) {
    const n = Math.min(ink * way.length, way.length - 1.001), i = Math.floor(n), a = way[i], b = way[i + 1], leaps = a.distanceTo(b) > .1 ? 1 : 0;
    goal.lerpVectors(a, b, n - i); goal.y += .05 * leaps * hump(n - i);                               // over to the next line it goes through the air
    goal.lerp(tip, smooth(rests));
    toLine.setFromUnitVectors(rest, corner.copy(goal).normalize());
    toWave.setFromEuler(up.set(-122 * RAD, 0, 15 * RAD * Math.sin(seconds * 9), 'YXZ'));
    arm.turn.setFromQuaternion(toLine.slerp(toWave, smooth(waves)), arm.turn.order);
    arm.size = 1 + (clamp(goal.length() / tip.length(), ...REACH) - 1) * (1 - waves);
  }
  const corner = new T.Vector3();

  const pencil = makePencil(world);
  const atlas = makeGlobe(world);
  let time = 0, scratches = 0, inside = false, lights = 1;      // inside: somebody looks through the window. lights: how bright the car lights up the room meanwhile
  const begins = () => { inside = true; }, watches = () => { begins(); time = LINE * .06; };                      // whoever looks over the shoulder sees the island from its first line on
  return {
    tick(dt, near) {
      afternoon.tick(dt);
      time += dt;
      pencil.tick(dt);
      atlas(dt);
      inside &&= Math.abs(car.speed) < .4;
      const before = lights; lights = clamp(lights + (inside ? -dt : dt) / 1.2); if (lights !== before) look.dip?.(smooth(lights));
      // The pencil goes on, all the time: the coast of the next island, over and over
      // A close-up in either film ends on the last pencil strokes,
      // just before the cut to the folded page. Seeking rewinds the ink.
      const end = clock.cinema === 'full' ? 822 : clock.cinema === 'short' ? 259 : 0;
      const round = end && clock.elapsed <= end ? Math.max(0, LINE + clock.elapsed - end + .35) : time % (LINE + RESTS);
      const draws = !calm && round < LINE;
      sketch.ink = calm ? 1 : clamp(round / LINE);
      if (near && way.length > 1) draw(sketch.ink, time, calm ? 1 : Math.max(1 - round / LIFTS, clamp((round - LINE) / LIFTS)));
      if (draws && near && (scratches -= dt) < 0 && away(car, spots.desk) < 22) { scratches = 2.2 + 1.7 * Math.random(); play('pencil', { at: spots.desk, volume: .5, pitch: 1.1 + .2 * Math.random() }); }
      if (dark && lit()) for (const one of lamp) one.level = 0;
      for (const [id, one] of answers) { one.t += dt; const u = Math.min(1, one.t / one.seconds); one.run(u); if (u === 1) answers.delete(id); }
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
    },
    leave() { inside = false; lights = 1; look.dip?.(1); },
    /** The horn. Everything on the way answers with its light, and whoever is still drawing looks up. */
    honk(distance, answered) {
      if (answered || away(car, spots.desk) > HEARS) return false;
      const a = greets(), b = shines();
      return !!(a || b);
    },
    touch: { dome: turns, valley_racer: rocks, draws: greets },
    things: [afternoon.thing, { at: spots.dome, r: 3.4, touch: turns }, { at: spots.desk, r: 1.7, touch: greets }, { at: spots.shelf, r: 2.6, touch: reads }, { at: spots.lamp, r: .7, touch: lantern }],
    stands: [
      standOf('telescope', calm),
      { at: new T.Vector3(...local([-79, 43, -39.6])), r: 3.3, after: 1.6, begins, view: { eye: local([-75.62, 44.94, -48.23]), look: local([-79.72, 44.44, -51.73]), lens: 44, tall: { eye: local([-75.9, 44.9, -48.2]), look: local([-79.4, 44.5, -51.7]), lens: 40 } } },      // through the window: the shelf, and there is still room on it
      { at: new T.Vector3(...local([-72.6, 43, -40.6])), r: 3.2, after: 1.6, begins: watches, view: { eye: local([-73.05, 45.5, -49.2]), look: local([-74.2, 44.64, -52.1]), lens: 46, tall: { eye: local([-73.35, 45.62, -48.9]), look: local([-74.2, 44.45, -52.1]), lens: 56 } } },         // and the desk, where somebody is still drawing
    ],
  };
}
