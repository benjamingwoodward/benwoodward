// Reindeer and sheep. They graze, lift their heads when somebody comes, and get out of the way when they are frightened. A calf stays with its mother.
import { makeFeet } from './feet.js';
import { makeSpring } from './motion.js';
import { away, between, heading, makeEars, makeGaze } from './senses.js';

/**
 * stroll, trot: m/s. size: compared to a reindeer. brave: a car alone does not make it run. nose: how high it is, and how far ahead of the middle, in meters.
 * neck, head: how they are bent to graze, in radians. Minus is down.
 */
const KINDS = {
  deer: { stroll: .9, trot: 2.3, size: 1, nose: [1.3, 1], neck: -1.4, head: .32 },
  graze: { stroll: .9, trot: 2.3, size: 1, nose: [.5, 1], neck: 0, head: 0 },
  calf: { stroll: .9, trot: 2.3, size: .6, nose: [.8, .6], neck: -1.4, head: .32, young: true },
  sheep: { stroll: .5, trot: 1.6, size: .6, nose: [.7, .6], neck: 0, head: -1.26, brave: true },
};
const ALERT = 17, CLOSE = 3.2;                         // meters: it lifts its head, and it is time to leave
const CURIOUS = 7;                                     // seconds, then a car that stands still is not interesting anymore
const HOME = 30, UNSEEN = 18;                          // meters between the car and somebody who has run away: now it walks home, or already now if nobody sees it
const TRACK = { id: 'sheep1', aside: 2.4, comes: 9, gone: 12 };                 // this one stands on the track of the soapbox race. In meters

/** Where the sheep on the track gets out of the way: across the track, straight ahead if it can, otherwise to its left. */
function besideTrack({ home, facing }, stops) {
  const nearest = stops.reduce((best, stop, i) => (away(stop, home) < away(stops[best], home) ? i : best), 0);
  const across = heading(stops[Math.max(nearest - 1, 0)], stops[Math.min(nearest + 1, stops.length - 1)]) + Math.PI / 2, off = across - facing;
  const angle = 2 * Math.cos(off) + Math.sin(off) < 0 ? across + Math.PI : across;
  return { x: home.x - Math.sin(angle) * TRACK.aside, z: home.z - Math.cos(angle) * TRACK.aside };
}

export function grazer(animal, world) {
  const { car, calm, play, sees, look, stage: { known }, walkable, list } = world, { id, at, home, pose, kind, tame, hungry } = animal, { stroll, trot, brave, young, ...bow } = KINDS[kind];
  const feet = makeFeet(animal, world, KINDS[kind]), gaze = makeGaze(animal), ears = makeEars(animal, calm), down = makeSpring({ period: 1.5, calm: .75, at: hungry ? 1 : 0 }), nose = { x: 0, y: 0, z: 0 };
  const mother = young && list.filter(({ kind }) => kind === 'deer' || kind === 'graze').sort((a, b) => away(a.home, home) - away(b.home, home))[0];
  const valley = kind === 'sheep' && known.find(({ name }) => name === 'valley'), racer = valley && valley.nodes.racer?.position, was = { x: 0, z: 0 };        // was: where the soapbox was just now
  const stops = racer && id === TRACK.id ? valley.spots.filter(({ id }) => id.startsWith('run_')).map(({ p }) => p) : [], verge = stops.length && besideTrack(animal, stops);
  let fear = -1, haste = trot, fled = false, aside = false;                     // fear: seconds until it leaves, or less than 0. haste: how fast it will, in m/s
  let eats = hungry, curious = 0, bored = between(3, 12), restless = between(8, 40), breath = between(1, 4);     // seconds until it does something else, walks a few steps, breathes out

  const taken = (spot, room) => list.some(other => other !== animal && (away(other.goal ?? other.at, spot) < room || away(other.home, spot) < 1.3));
  /** Where to run: away from the car, not across the road, and where nobody else stands or wants to. */
  const refuge = () => {
    const front = { x: car.x - Math.sin(car.yaw) * car.speed, z: car.z - Math.cos(car.yaw) * car.speed }, from = mother?.goal ?? at;        // front: where the car will be in a second
    let best = null, most = -Infinity;
    for (let i = 0; i < 45; i++) {
      const angle = i * 2.4, far = mother?.goal ? 1.4 : 3.5 + i % 4, spot = { x: from.x + Math.cos(angle) * far, z: from.z + Math.sin(angle) * far }, good = away(spot, front) - .2 * away(spot, home);
      if (good < most || taken(spot, young ? 1.3 : 1.9)) continue;
      if ([.5, 1].every(t => walkable(at.x + (spot.x - at.x) * t, at.z + (spot.z - at.z) * t, animal))) { best = spot; most = good; }
    }
    return best;
  };

  /** Neck and head: down in the grass, or up. */
  const eat = (dt, alert) => {
    if ((bored -= dt) < 0) { eats = !eats; bored = eats || !hungry ? between(6, 15) : between(2, 5); }
    const bent = down.step(dt, !alert && !animal.goal && (calm ? hungry : eats) ? 1 : 0);
    if (pose.neck) pose.neck.x = bow.neck * bent;
    if (kind === 'graze') pose.head.x = .8 * (1 - bent); else if (pose.neck || brave) pose.head.x = bow.head * bent;
    pose.head.y *= 1 - bent;
  };

  /** One can see it breathe in the cold. */
  const breathe = (much = 2) => {
    const angle = animal.yaw + pose.head.y, [high, ahead] = bow.nose;
    breath = between(2.4, 4.2);
    nose.x = at.x - Math.sin(angle) * ahead; nose.y = at.y + high; nose.z = at.z - Math.cos(angle) * ahead;
    look.burst?.('breath', much, nose, { wide: .05, out: .15, up: .15, vx: -Math.sin(angle) * .5, vz: -Math.cos(angle) * .5 });
  };

  const scare = (delay = between(.05, .3) + (young ? .3 : 0), speed = trot) => {
    if (fear < 0 && !tame && !(animal.goal && feet.pace >= speed)) { fear = delay; haste = speed; }
  };
  return {
    scare,
    /** A finger on it. The tame one does not run, it lifts its head and snorts. */
    touch() { if (!tame) return scare(0); eats = false; bored = 5; breathe(9); },
    tick(dt, distance) {
      const rolls = racer && away(racer, was) > .3 * dt, other = rolls ? away(at, racer) : Infinity, who = other < distance ? racer : car, near = Math.min(other, distance);
      if (racer) { was.x = racer.x; was.z = racer.z; }
      curious = rolls || Math.abs(car.speed) > .3 ? CURIOUS : curious - dt;
      if (fled && !animal.goal && away(at, home) < .4) fled = false;
      const alert = fled || curious > 0 && near < ALERT;

      if (distance < CLOSE && Math.abs(car.speed) > .5) scare(.15, brave ? stroll * 1.6 : trot);                 // somebody drives off the road
      if (fear >= 0 && (fear -= dt) < 0) {
        const goal = refuge();
        if (goal) { feet.go(goal, haste); fled = true; if (haste === trot) play('hooves', { at, pitch: young || brave ? 1.3 : 1 }); }
      }
      if (fled && !animal.goal && (distance > HOME || distance > UNSEEN && !sees(at, 2))) feet.go(home, stroll);
      if (verge && !fled) {
        const comes = away(racer, home);
        if (!aside && rolls && comes < TRACK.comes) { aside = true; feet.go(verge, trot); }
        if (aside && comes > TRACK.gone && !animal.goal) { aside = false; feet.go(home, stroll); }
      }
      if (!calm && !alert && !tame && !verge && !animal.goal && (restless -= dt) < 0) {
        restless = between(15, 50);
        const angle = between(-Math.PI, Math.PI), spot = { x: home.x + Math.cos(angle) * 1.4, z: home.z + Math.sin(angle) * 1.4 };
        if (walkable(spot.x, spot.z, animal)) feet.go(spot, stroll * .6);
      }
      feet.tick(dt, fled ? who : null);
      gaze(dt, who, near, animal.yaw);
      ears(dt);
      eat(dt, alert);
      if (!calm && !brave && (breath -= dt) < 0 && distance < ALERT) breathe();
    },
    rest() { feet.rest(); fled = aside = false; fear = -1; },
  };
}
