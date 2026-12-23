// The animals of the island. Each one stands where a place has marked a spot for it, lives quietly, and notices the car.
//
// A life is what one animal does:
//   tick(dt, distance)  in every frame while the car is around, this many meters away
//   scare()             the horn, or somebody comes too close
//   rest()              the car is far away, so everything is as in the beginning
import { Vector3 } from 'three';
import { makeWalkable } from './feet.js';
import { grazer } from './grazers.js';
import { makeHerd } from './herd.js';
import { makeSpring, smooth } from './motion.js';
import { away, between, clamp, heading, makeEars, makeGaze, wrap } from './senses.js';

const AWAKE = 60;                                      // meters from the car. Animals further away stand still
const NEAR = 13;                                       // this close they are drawn even behind the camera, because of their shadows
const HEARD = 26;                                      // the horn frightens up to this many meters away
const CROUCH = .35, LEAP = .8, DIVE = .3;              // seconds: how the fox gets away
const BOLD = 6.6, PASSED = 12;                         // meters: closer than this is too close for the fox, and up to here it takes leave when the car drives on

/** It watches the car come, and then it is gone: one leap, over the rock behind it if there is one, and head first into the snow. */
function fox(animal, { car, calm, play, look, solids, stage: { ground } }) {
  const { at, home, facing, pose: { body, head, tail } } = animal, gaze = makeGaze(animal, { far: 24, near: 17 }), ears = makeEars(animal, calm);
  const behind = q => away(q, home) < 3 && Math.abs(wrap(heading(home, q) - facing - Math.PI)) < 1.3;
  const rock = solids.near(home.x, home.z).filter(q => q.radius > .3 && q.radius < .8 && behind(q)).sort((a, b) => away(a, home) - away(b, home))[0];
  const course = rock ? heading(home, rock) : facing + Math.PI, far = rock ? away(home, rock) + rock.radius + .5 : 2;
  const landing = ground.height(home.x - Math.sin(course) * far, home.z - Math.cos(course) * far) - ground.height(home.x, home.z);        // the snow is as deep there as here
  let t = -1, time = 0, nearest = Infinity;           // t: seconds since it left, or less than 0. nearest: how close the car has been
  /** Leans forward, around its middle. A sitting body lies flat in the air then. */
  const lean = angle => { body.x = -angle; body.shift.set(0, .25 * (1 - Math.cos(angle)), .25 * Math.sin(angle)); head.x = Math.max(angle, 0) * .7; };
  const scare = () => { if (t < 0) { t = 0; play('hooves', { at: home, volume: .5, pitch: 1.6 }); } };
  return {
    scare,
    tick(dt, distance) {
      nearest = Math.min(nearest, distance);
      if (distance < BOLD || distance < PASSED && distance > nearest + .5) scare();
      if (t < 0) {
        gaze(dt, car, distance, animal.yaw);
        ears(dt);
        if (!calm) tail.y = Math.sin((time += dt) * .9) * .12;
        return;
      }
      if (t < CROUCH + LEAP && t + dt >= CROUCH + LEAP) look.burst?.('powder', 26, at, { wide: .3, out: 1.3, up: 2 });
      t += dt;
      const turned = smooth(0, CROUCH, t), leap = clamp((t - CROUCH) / LEAP, 0, 1), dive = smooth(0, DIVE, t - CROUCH - LEAP), gone = leap * far + dive * .5;
      animal.yaw = facing + wrap(course - facing) * turned;
      head.y *= 1 - turned;
      at.set(home.x - Math.sin(course) * gone, home.y + landing * leap + 3.4 * leap * (1 - leap) - 1.1 * dive, home.z - Math.cos(course) * gone);
      lean(.45 * smooth(0, .6, turned) + .55 * smooth(0, .35, leap) + .9 * smooth(.4, 1, leap));
    },
    rest() { t = -1; nearest = Infinity; lean(0); },
  };
}

/** Asleep. Only the ears hear the car. */
function sleeper(animal, { calm }) {
  const { pose: { ear_l, ear_r } } = animal, ears = makeEars(animal, calm), listen = makeSpring({ period: .8 });
  let heard = 0;
  return {
    scare() { heard = 4; },
    tick(dt, distance) {
      heard = Math.max(heard - dt, 0);
      ears(dt);
      ear_l.x = ear_r.x = -.5 * listen.step(dt, heard || distance < 9 ? 1 : 0);
    },
  };
}

/** It stays where it is and looks. A dog shows with its tail how glad it is that somebody comes, and tilts its head at the horn. */
function sitter(animal, { car, calm }) {
  const { pose: { head, tail } } = animal, gaze = makeGaze(animal, { far: 28, near: 20, reach: 1.1 }), ears = makeEars(animal, calm), tilt = makeSpring({ period: .9, calm: .5 });
  let time = 0, puzzled = 0;
  return {
    scare() { puzzled = 1.6; },
    tick(dt, distance) {
      const glad = smooth(26, 12, distance);
      puzzled = Math.max(puzzled - dt, 0);
      gaze(dt, car, distance, animal.yaw);
      ears(dt);
      head.z = tilt.step(dt, puzzled ? .35 : 0);
      if (tail && !calm) tail.y = Math.sin((time += dt * (1 + glad)) * 6) * .4 * glad;
    },
  };
}

/** It looks about, and flies off when somebody comes too close. */
function bird(animal, { car, calm, play, look }) {
  const { at, home, facing, pose: { body, wing_l, wing_r } } = animal;
  let t = 0, flies = false, course = 0, wait = between(1, 4), aim = facing;
  const scare = (delay = between(0, .3)) => {
    if (flies) return;
    flies = true; t = -delay; course = heading(car, at) + between(-.6, .6);
    play('wings', { at: home });
    look.burst?.('powder', 4, home, { wide: .1, out: .3, up: .2 });             // some snow falls from the branch
  };
  return {
    scare,
    tick(dt, distance) {
      if (distance < 10) scare();
      if (!flies) {
        if (!calm && (wait -= dt) < 0) { wait = between(1.5, 5); aim = facing + between(-1, 1); }
        animal.yaw += wrap(aim - animal.yaw) * Math.min(dt * 14, 1);
        return;
      }
      if ((t += dt) < 0 || t > 9) return;
      const open = smooth(0, .15, t), beat = Math.sin(t * 7 * 2 * Math.PI), speed = 5 * smooth(0, .8, t);
      course += .25 * dt;
      animal.yaw += wrap(course - animal.yaw) * Math.min(dt * 9, 1);
      at.x -= Math.sin(course) * speed * dt; at.z -= Math.cos(course) * speed * dt;
      at.y += 2.4 * smooth(0, .3, t) * dt;
      body.x = .5 * open * smooth(2.2, .6, t); body.shift.y = -.03 * beat * open;
      wing_l.y = -1.45 * open; wing_r.y = 1.45 * open;
      wing_l.x = wing_r.x = -.9 * beat * open;
      if (t > 8) at.y = -9;                            // too far away to be seen
    },
    rest() { flies = false; aim = facing; for (const wing of [wing_l, wing_r]) wing.set(0, 0, 0); body.x = 0; body.shift.y = 0; },
  };
}

/** It drifts around its spot, and now and then it stands on its head to look for something under water. When somebody frightens it, it paddles to the other side. */
function duck(animal, { car, calm }) {
  const { at, home, facing, pose: { body } } = animal, wide = .8;               // meters: how far it is from its spot
  let angle = facing, side = Math.random() < .5 ? 1 : -1, hurries = false, time = between(0, 9), dives = between(-9, -3);
  return {
    scare() { hurries = true; },
    tick(dt) {
      if (hurries) { const left = wrap(heading(home, car) + Math.PI - angle); side = left < 0 ? -1 : 1; hurries = Math.abs(left) > .3; }
      if (hurries || dives > 2.2) dives = between(-14, -5);
      if (!calm) { time += dt; dives += dt; }
      const under = smooth(0, .5, dives) * smooth(2.2, 1.7, dives), speed = hurries ? 1 : calm ? 0 : .2 * (1 - under);         // m/s
      angle += side * speed * dt / wide;
      at.set(home.x - Math.sin(angle) * wide, home.y + .012 * Math.sin(time * 2.1), home.z - Math.cos(angle) * wide);
      animal.yaw += wrap(angle + side * Math.PI / 2 - animal.yaw) * Math.min(dt * 4, 1);
      body.x = -1.3 * under; body.z = .05 * Math.sin(time * 1.4) + .12 * Math.sin(time * 9) * under;
    },
  };
}

/** It lies on a rock in the sea. When it gets too loud it slides into the water, and it comes back when all is quiet. */
function seal(animal, { car, play, look }) {
  const { home, facing, pose: { body } } = animal, gaze = makeGaze(animal, { far: 40, near: 28, reach: .8 }), slide = makeSpring({ period: 2.6, calm: 1 });
  const water = { x: home.x - Math.sin(facing) * 2, y: .1, z: home.z - Math.cos(facing) * 2 };
  let wait = 0;
  const scare = () => { wait = 9; };
  return {
    scare,
    tick(dt, distance) {
      if (distance < 8) scare();
      wait = Math.max(wait - dt, 0);
      gaze(dt, car, distance, animal.yaw);
      const was = slide.value, gone = slide.step(dt, wait ? 1 : 0);
      if (was < .6 && gone >= .6) { play('drip', { at: water, pitch: .6 }); look.burst?.('water', 18, water, { wide: .4, out: 1.2, up: 2 }); }
      body.shift.set(0, -1.3 * gone * gone, -2 * gone);
      body.x = -.5 * Math.sin(Math.min(gone * 1.5, 1) * Math.PI / 2);
    },
  };
}

/** What a finger has to find: the radius of a ball around each kind, in meters. It lies on the ground. */
const ROUND = { deer: .8, graze: .7, calf: .5, sheep: .5, fox: .35, curl: .3, husky: .45, cat: .25, perch: .3, bird: .2, duck: .3, drake: .3, seal: .7 };

const LIVES = { deer: grazer, graze: grazer, calf: grazer, sheep: grazer, fox, curl: sleeper, husky: sitter, cat: sitter, perch: sitter, bird, drake: duck, duck, seal };

export function create(world) {
  const { place, stage, car, add, sees } = world, { nodes } = place, list = [];
  for (const { spots } of stage.known) for (const { id, kind: named = id.replace(/\d+$/, '').replace('reindeer', 'deer'), p, f } of spots) {
    const kind = named === 'graze' && nodes.deer_neck ? 'deer' : named;         // a reindeer with a neck can graze by itself
    if (!LIVES[kind] || !nodes[`${kind}_body`]) continue;
    const facing = Math.atan2(-f[0], -f[2]);
    const hungry = named === 'graze' || kind === 'sheep', tame = id === 'reindeer';                                           // the tame one stands behind a fence
    list.push({ id, kind, home: p.clone(), facing, at: p.clone(), yaw: facing, goal: null, hungry, tame, awake: false, distance: Infinity });
  }
  if (!list.length) return {};
  const herd = makeHerd({ ...world, list }), all = { ...world, list, walkable: makeWalkable({ ...world, list }) };
  for (const animal of list) animal.life = LIVES[animal.kind](animal, all);

  const dressed = herd.dress().then(() => add(herd.group)), paint = () => dressed.then(herd.paint);
  paint();                                             // their strokes may have come first
  stage.on('painted', part => { if (part.place === place) paint(); });

  return {
    tick(dt) {
      herd.clear();
      for (const animal of list) {
        const { at, home, life } = animal, awake = away(home, car) < AWAKE;
        if (!awake && !animal.awake) continue;
        animal.awake = awake;
        animal.distance = away(at, car);
        if (awake) life.tick(dt, animal.distance); else { at.copy(home); animal.yaw = animal.facing; life.rest?.(); }
        if (awake && (animal.distance < NEAR || sees(at, 1.5))) herd.show(animal);
      }
    },
    honk() { for (const { awake, distance, life } of list) if (awake && distance < HEARD) life.scare?.(); },
    get things() { return list.filter(({ awake }) => awake).map(({ at: { x, y, z }, kind, life }) => ({ at: new Vector3(x, y + ROUND[kind], z), r: ROUND[kind], touch: () => (life.touch ?? life.scare)?.(0) })); },
  };
}
