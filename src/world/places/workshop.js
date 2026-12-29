import { location } from '../route.js';
const local = p => location(174, p);
import { makeSketchbook } from './sketchbook.js';
import { makeParents } from './parents.js';
// The workshop of the second chapter, see art/chapters/places/workshop.py. That the drawing of the arm gets up, waves, takes the pencil and draws the car is in the model itself,
// see ../acts.js. Here is what one hears of it, and what answers: the arm waves back at the horn, the welder looks up from the work, the seismometer writes down every hop, and
// the electric car looks after whoever drives by.
//
// The models mark the points: sheet (the drawing on the big table), page (Ben's real one beside it), weld, desk (the lamp in the window under the roof), finish (of the wooden car's race), board1 (the drawing
// of the electric car), board2 (of the seismometer).
import * as T from 'three';
import { findOf, standOf } from '../../data/finds.ts';
import { GROUND } from '../signs.js';

const RING = 'workshop';                               // the chapter whose ring makes the drawing get up
const HEARS = { arm: 40, door: 30, plane: 60, desk: 60 };                                       // meters from which the horn reaches them
const ROLLS = 7;                                       // seconds after the stop until the door of the garage goes up, as in the model
const WELDS = 44, WRITES = 32, STARES = 22, SCRATCHES = 26;                                     // meters from which somebody notices the welding light, the seismometer, the eye, and the pencil
const RESTS = 3;                                       // seconds after its last line until the arm has time to answer
const STEP = .55;                                      // seconds: the pencil that goes over the lines of the arm until somebody stops is at its next corner, see pencil_draw in the model
const RAD = Math.PI / 180, SPARKS = ['#eaf6ff', '#9fdcff', '#fff1cc'], PAPER = ['#fbf8f0', '#ff4f1f', '#2b2a2f', '#ffd070'];
const clamp = (v, a, b) => Math.min(Math.max(v, a), b), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), smooth = t => t * t * (3 - 2 * t);

/** What is heard while the drawing gets up: seconds after the stop, what, how loud, how high. They belong to the keys in the model. */
const MOMENT = [
  [.28, 'fold', 1.2], [.34, 'rustle', .5], [.92, 'clack', .5, 1.25], [1.27, 'clack', .55, 1.1], [1.57, 'clack', .6], [1.3, 'servo', 1.6],
  [2.25, 'claw', .55, 1.2], [2.25, 'note', 1, 1], [2.65, 'claw', .4, 1.35], [3.05, 'claw', .55, 1.2], [3.05, 'note', 1, 1.335], [3.45, 'claw', .4, 1.35], [3.85, 'note', 1, 1.498],
  [4.0, 'servo', 1.6, .85], [4.8, 'servo', 1.4, 1.1], [6.86, 'claw', .7], [6.95, 'latch', .5, 1.3],
];

/** In front of the garage lies the outline of a car, in chalk. Whoever parks in it for a while sees the car slide apart into all its parts, see ../toys/apart.js. This is what the camera shows then: all of them, and the open garage behind. */
const OUTLINE = {
  at: { x: local([-38.5, 0, -120.3])[0], z: local([-38.5, 0, -120.3])[2] }, r: 3, view: {
    eye: local([-42.2, 11.2, -127.4]), look: local([-38.2, 7.1, -119.8]), lens: 51, then: { eye: local([-41.2, 10.3, -127.6]), look: local([-38.3, 7.2, -119.7]), lens: 50, from: 3, to: 13 },
    tall: { eye: local([-42.4, 14.4, -126]), look: local([-38.4, 8.4, -120.4]), lens: 46 },
  },
};

export function create(world) {
  const parents = makeParents(world), sketchbook = makeSketchbook(world);
  const { car, place, play, look, calm, cue, clock, hand, spot, sees, finds, say } = world;
  const { nodes, entry, lamps } = place, soon = [], later = (seconds, run) => soon.push({ seconds, run }), time = clock.since(RING, 'ring', true);
  const at = name => { const p = new T.Vector3(); return () => p.setFromMatrixPosition(nodes[name].matrixWorld); }, arm = at('claw_l'), door = at('door'), plane = at('plane'), racer = at('racer');
  const [sheet, page, weld, desk, finish, ecar, seismometer] = ['sheet', 'page', 'weld', 'desk', 'finish', 'board1', 'board2'].map(spot), nearest = p => lamps.reduce((a, b) => (a.p.distanceTo(p) < b.p.distanceTo(p) ? a : b));
  const torch = nearest(weld), light = nearest(desk), hands = Object.fromEntries(['arm_turn', 'arm_wrist', 'door', 'plane', 'racer', 'shed_needle', 'shed_eye'].map(name => [name, hand(name)]));
  const burst = calm ? () => {} : (...how) => look.burst?.(...how), actOf = node => entry.acts.find(act => act.node === node && (act.keys?.some(({ ink }) => ink !== undefined) ?? act.do === 'path'));

  // ---------------------------------------------------------------- what gets up, and what it draws

  for (const [late, name, volume, pitch] of MOMENT) cue(RING, late, () => play(name, { at: arm(), volume, pitch }));
  const { keys } = actOf('car_drawn'), lines = keys.flatMap((key, i) => (i && key.ink > keys[i - 1].ink ? [[keys[i - 1].t, key.t]] : []));
  const strokes = lines.reduce((all, [from, to]) => { const last = all.at(-1); if (last && from - last[1] < .02 && to - last[0] < .62) last[1] = to; else all.push([from, to]); return all; }, []), DONE = keys.at(-1).t;
  for (const [from, to] of strokes) if (to - from > .05) cue(RING, from, () => play('pencil', { at: sheet, volume: 1.5, pitch: clamp(.5 / (to - from), .8, 1.5) }));
  cue(RING, DONE + .2, () => play('servo', { at: arm(), volume: 1.4, pitch: .9 }));
  cue(RING, DONE + 1.5, () => play('note', { at: arm(), pitch: 2 }));
  for (const [late, name, volume] of [[7.1, 'latch', .8], [7.2, 'ratchet', .6], [9.1, 'clack', .5]]) cue(RING, late, () => opened < 0 && play(name, { at: door(), volume }));
  let scratch = 0;
  /** Until somebody stops, a pencil goes over the lines of the arm. */
  function sketch(dt) {
    if (time() >= 0 || away(car, sheet) > SCRATCHES || (scratch -= dt) > 0) return;
    scratch = STEP * (Math.random() < .3 ? 2 : 1);
    play('pencil', { at: sheet, volume: .8 });
  }

  // ---------------------------------------------------------------- the race of the wooden car, and the plane

  const race = actOf('racer'), flight = actOf('plane');
  let rolls = 0, was = racer().clone(), won = clock.s > race.until;
  function run(dt) {
    // A driver can now approach the garage straight from the harbour.
    // Roll the little car around the first bend of its own plank track
    // before the Defender reaches the chalk outline in front of the door.
    const clear = .34 * (1 - smooth(clamp((away(car, weld) - 9) / 9, 0, 1)));
    const progress = clamp((clock.s - race.when) / (race.until - race.when), 0, 1);
    hands.racer.time = progress < clear ? race.seconds * clear : null;
    const now = racer(), goes = now.distanceTo(was) > .01;
    was.copy(now);
    if (goes && (rolls -= dt) <= 0) { rolls = 1; play('roll', { at: now, volume: 1.4, seconds: 1.3 }); }
    if (!won && clock.s >= race.until) {
      won = true;
      play('ding', { at: finish });
      burst('confetti', 34, finish, { wide: 1.2, out: 1.6, up: 1.4, colors: PAPER });
    } else if (clock.s < race.when) won = false;
  }
  const flies = clock.since(RING, flight.when), up = () => { const t = flies(); return t >= 0 && t < flight.seconds; };
  cue(flight.when, .05, () => play('zip', { at: plane(), volume: .8 }));
  cue(flight.when, .3, () => play('whirr', { at: plane(), volume: 1.2 }));
  for (const [late, volume] of [[1, 1], [3.8, .9], [6.6, .8], [9.4, .8], [12.2, 1]]) cue(flight.when, late, () => play('drone', { at: plane(), volume: 1.6 * volume, pitch: .8 }));
  cue(flight.when, flight.seconds - .2, () => play('thud', { at: plane(), volume: .3, pitch: 1.6 }));

  // ---------------------------------------------------------------- the garage: somebody is welding in there

  /* Its light falls out of the window toward the road, and out of the door that stands half open. That is all one sees from the road: whoever comes into the yard finds out who it is. */
  const pane = hand('arc'), falls = ['arc1', 'arc2', 'arc3'].map(id => nearest(spot(id)));
  // Low enough to let the wooden car out, but the Defender needs the
  // shutter fully raised. The welder and hoist occupy the back of the bay.
  const sill = new T.Vector3().setFromMatrixPosition(nodes.door.userData.rest);
  const travel = entry.acts.find(act => act.node === 'door').keys.at(-1).t;
  const shutter = world.solids.add({ at: [sill.x, sill.y - 1, sill.z], w: .2, d: 4.7, h: 2.6, m: 'metal', place: place.name });
  world.solids.add({ at: [sill.x + 4.9, sill.y - 1, sill.z], w: 4.6, d: 6.7, h: 2.2, m: 'metal', place: place.name });
  let opened = finds.open('garage') ? Infinity : -1;
  function lifts(dt) {
    shutter.off = door().y > sill.y + 1.24;
    // The ring may have opened it first. Keep the bottom on its original
    // track and swing the top into the garage, clear of the painted gable.
    if (opened >= 0) opened += dt;
    const at = opened < 0 ? time() : Math.max(time(), ROLLS + opened);
    const progress = calm && at >= 0 ? 1 : clamp((at - ROLLS) / travel, 0, 1);
    hands.door.time = ROLLS + travel * progress;
    hands.door.turn.z = -90 * RAD * smooth(progress);
  }
  lifts(0);
  let burns = 0, rest = .6, glow = 0, tick = 0, spray = 0;
  function welds(dt) {
    tick += dt;
    const near = away(car, weld) < WELDS, much = finds.calls('garage');
    if (opened >= 0) burns = 0;                        // there is somebody at the door now
    if (near && opened < 0 && burns <= 0 && (rest -= dt) <= 0) { burns = 1 + 1.6 * Math.random(); rest = .9 + 1.8 * Math.random(); play('crackle', { at: weld, volume: .8 * much, pitch: 1.3 }); }
    if (burns > 0) {
      burns -= dt;
      if ((spray -= dt) <= 0) {
        spray = .09 + .08 * Math.random();
        if (sees(weld, 1, WELDS)) burst('spark', 4, weld, { wide: .1, out: 2.2, up: 1.6, colors: SPARKS });
        if (Math.random() < .25) play('crackle', { at: weld, volume: .5 * much, pitch: 1.2 + .4 * Math.random() });
      }
    }
    glow += ((burns > 0 ? 1 : 0) - glow) * Math.min(1, dt * 14);                    // it wavers slowly: whoever gets ill from flashing lights must be able to look at it
    const wavers = glow * (calm ? 1 : 1 + .23 * Math.sin(tick * 11) + .1 * Math.sin(tick * 17));
    torch.level = .25 + 1.5 * wavers;
    for (const light of falls) light.level = wavers * (.4 + much);
    pane.size = +(glow > .45);
  }

  // ---------------------------------------------------------------- the seismometer and the eye

  let air = 0, stare = 0;
  function shakes(dt) {
    if (car.air > 0) air = car.air;
    else if (air) { if (air > .12 && away(car, seismometer) < WRITES) { GROUND.shock = Math.max(GROUND.shock, clamp(air * 1.7, .3, 1.4)); play('pencil', { at: seismometer, volume: .7 }); } air = 0; }
    GROUND.shock *= Math.exp(-dt * 1.7);
    hands.shed_needle.turn.z = -19 * RAD * clamp(GROUND.swing, -1.5, 1.5);
  }
  const home = nodes.shed_eye.userData.rest.clone().invert(), seen = new T.Vector3(), eye = at('shed_eye');
  let nods = 0;
  function looks(dt) {
    seen.set(car.x, car.y + 1.2, car.z);
    const near = seen.distanceTo(eye()) < STARES;
    seen.applyMatrix4(home);
    const { turn } = hands.shed_eye, side = near ? Math.atan2(seen.x, seen.z) : 0, high = near ? clamp(-Math.atan2(seen.y, Math.hypot(seen.x, seen.z)), -.4, .4) : 0, soft = 1 - Math.exp(-dt * 5);
    if (near && !stare) play('chirp', { at: eye(), volume: .7 });
    stare = near;
    turn.y += Math.atan2(Math.sin(side - turn.y), Math.cos(side - turn.y)) * soft;
    nods = Math.max(0, nods - dt);
    turn.x += (high + .5 * Math.sin(nods * 9) * Math.min(1, nods * 2) - turn.x) * Math.min(1, soft * 2);
  }

  // ---------------------------------------------------------------- what waits for those who come closer

  const outline = { ...OUTLINE, after: Infinity };
  let yard = null, asked = false;
  function wake() {
    asked = true;
    import('../toys/yard.js').then(({ makeYard }) => { yard = makeYard({ ...world, began: time, done: DONE + 2.9, stand: outline }); }).catch(error => console.error('The workshop only shows itself from the road.', error));
  }

  // ---------------------------------------------------------------- answers

  /** One thing at a time answers. It has so many seconds, and in every frame gets how far it is, 0 to 1. */
  let answer = null;
  const reply = (seconds, run) => { if (answer) return false; answer = { seconds, t: 0, run }; return true; };
  const free = () => time() > DONE + RESTS && (yard?.armIsFree ?? true);
  /** Two waves with the hand that holds the pencil. */
  const wave = () => reply(2, u => {
    const swing = Math.sin(u * 4 * Math.PI) * smooth(Math.min(1, u * 6, (1 - u) * 4));
    hands.arm_wrist.turn.x = 26 * RAD * swing; hands.arm_turn.turn.y = 6 * RAD * swing;
  }) && (play('servo', { at: arm(), volume: 1.6 }), [.5, 1, 1.5].forEach((late, i) => later(late, () => play('note', { at: arm(), pitch: [1, 1.335, 1.498][i] }))));
  const knock = () => opened < 0 && reply(.9, u => { hands.door.at.y = .22 * Math.abs(Math.sin(u * 2 * Math.PI)) * (1 - u * .5); }) && (burns = 0, rest = 2.6, [0, .45].forEach(late => later(late + .2, () => play('clack', { at: door(), volume: .7, pitch: .8 }))));
  const dip = () => reply(1.1, u => { hands.plane.turn.z = 38 * RAD * Math.sin(u * Math.PI) * Math.sin(u * 2 * Math.PI + .6); }) && play('whirr', { at: plane(), volume: 1.3 });
  const blink = () => reply(1.5, u => { light.level = u < 1 ? (u * 4 % 1 < .5 ? 2.6 : .1) : 1; }) && [0, .19, .375, .56].forEach(late => later(late * 2, () => play('latch', { at: desk, volume: .5, pitch: 1.5 })));
  const hop = () => reply(.6, u => { hands.racer.at.y = .35 * Math.sin(u * Math.PI); }) && play('toot', { at: racer() });
  const peek = () => { nods = 1; play('chirp', { at: eye() }); play('ding', { at: eye(), volume: .7 }); };

  const things = [
    parents.thing,
    { at: page, r: 2.7, photo: 'drawing' },
    { at: ecar, r: 1.1, touch: peek }, { at: seismometer, r: 1.1, touch: () => { GROUND.shock = 1; play('pencil', { at: seismometer }); } },
    { at: weld, r: .9, touch: () => { burns = 1.4; } }, { at: desk, r: .8, touch: blink },
  ];

  return {
    /** Whoever stops in the yard gets to see it: the door goes up, and the welding stops. */
    found(id) {
      if (id !== 'garage' || opened >= 0) return;
      opened = 0;
      if (!calm && time() < ROLLS) for (const [late, name, volume] of [[.1, 'latch', .8], [.2, 'ratchet', .6], [2.1, 'clack', .5]]) later(late, () => play(name, { at: door(), volume }));
      later(1.6, () => say(findOf('garage').words, { aside: true }));
    },
    tick(dt) {
      parents.tick(dt); sketchbook?.(dt);
      sketch(dt); run(dt); lifts(dt); welds(dt); shakes(dt); looks(dt);
      if (!asked) wake();
      yard?.tick(dt, opened);
      if (answer) { answer.t += dt; const u = Math.min(1, answer.t / answer.seconds); answer.run(u); if (u === 1) answer = null; }
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
    },
    leave() { torch.level = .25; pane.size = 0; for (const light of falls) light.level = 0; yard?.leave(); },
    /** The arm has the car in its claw. */
    get busy() { return !!yard?.busy; },
    /** The horn. Who is closest and has nothing else to do answers it. */
    honk(distance, answered) {
      if (answered) return false;
      const ways = [[free() && HEARS.arm, sheet, wave], [up() && HEARS.plane, plane(), dip], [HEARS.door, door(), knock], [HEARS.desk, desk, blink], [yard?.spark.HEARS, yard?.spark.at, yard?.spark.strike]].filter(([reach, p]) => reach && away(car, p) < reach);
      if (!ways.length) return false;
      ways.sort(([, a], [, b]) => away(car, a) - away(car, b))[0][2]();
      return true;
    },
    stands: [outline, standOf('garage')],
    touch: { 'skin_ claw_ pen_held arm_': () => free() && wave(), door: knock, racer: hop, plane: dip, shed_eye: peek },
    get things() { return [...yard?.things ?? [], ...things]; },
  };
}
