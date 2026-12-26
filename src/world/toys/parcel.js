// The road is a life: at fifteen it comes to a first shop, and at twenty-two to a machine that checks parcels. So a parcel stands at the roadside before the shop like somebody
// who wants a lift, and the number on its label is where it wants to go. It leaps at every car. The car knocks it out of the picture, and for a second nothing happens. Then the
// trunk opens, the parcel drops into it, and the trunk closes again. Nobody sees any more of it until the machine is near. There it knocks from inside, and then it cannot wait any
// longer: it leaps out and through the ring, ding, and onto the back of the small robot that works there. Whoever drives on then reads what has happened. The next time there are
// two of them, and then three that come running.
import * as T from 'three';
import { makeSpring, smooth, wrap } from '../places/motion.js';
import { clamp, mix } from './moves.js';

const WAITS = { s: 102, side: 3.3 };                   // the right side of the road, on the grass, where everybody who comes can see it
const RUN = [[110, 3.2], [111.6, 4.9], [113.4, 2.9]], RUNS = 6, STOPS = 101;                       // from here they come running when they are three, so many m/s, and not further than there
const NEAR = 45, SEES = 24, STAYS = 9;                 // meters: from here on it is awake, from here on it hops, and whoever was as close as this has met it
const LATE = [108, 148];                               // road meters: whoever is here has gone by, or began behind it. Near Redo the road comes close once more, and that does not count
const SIZE = 1.25, LARGE = 1.8, MOST = 3;              // how much larger it is than its model, and at the machine, which is seen from further away. And how many there are at most
const FRONT = 2.2, REACH = 6.8;                        // meters: from the middle of the car to its ends, and how far it leaps to the side
const HOP = { beat: 1, from: .3, long: .54, falls: 13 }, STEP = { beat: .36, from: .08, long: .26, falls: 26 };           // seconds and m/s²: one hop at the roadside, and one step when they run
const LEAPS = .38, UP = 17, FALLS = 13;                // seconds of the leap, then m/s and m/s²: how it flies when the car hits it
const HARD = 5, SHOCK = 12;                            // m/s: when the car comes down so hard, because a robot has thrown it for example, everything so many meters around it jumps
const FLIES = .62, NOTHING = .25, DOWN = .44;          // seconds until it may have left the picture, until the trunk opens for it, and until it is in there
const WAY = [[0, 8.6, 3.2], [0, 5, 3.9], [0, 2.3, 3.4]];                                          // how it gets there, as points of the car: from above the picture, and in from behind
// The trunk, in meters from the middle of the car on the ground: its floor, and how far back it is. There is no room behind the tailgate, so its inside is a picture, see art/first/places/toys_parcel.py.
// What lies in there gets a little smaller, as if it were further away, and as flat as a picture itself. And so high may all of them be together: they squeeze each other.
const TRUNK = { floor: .85, back: 2.11, size: .86, flat: .05, high: .78 }, SILL = [0, 1.25, 2.95];                     // SILL: where one is that has leapt out of it
const OPENS = .32, STAYS_OPEN = .22, SHOWS = .8, WIDE = 1.15;                                      // seconds until the tailgate is open, and until it closes behind somebody, or behind somebody who has not been seen flying. And how far it may swing
const PATIENT = 20;                                    // seconds of driving that it waits until the car takes its costume off
const RESTLESS = [378, 432], CLOSE = 26;               // road meters where it knows that the machine is near, and meters from the ring where it leaps
const KNOCKS = .75, SLIPS = .13, NEXT = .45;           // seconds between two knocks, until it is out of the trunk, and how long the next one waits after it
const HOLDS = .3, LETS = .55;                          // seconds in the ring: until it knows, and until the parcel may go
const VIEW = 407;                                      // road meter from where one looks at the machine. The words wait until the car drives on from there
const BACK = .8;                                       // meters: how high the back of the robot is
const GONE = 60;                                       // meters: so far away nobody sees that the parcels are at the shop again
const LINES = ['Ordered at 15. Delivered at 22.', 'Seven years, door to door.', 'Some parcels just like the ride.'];

/** On a bow from a to d: it leaves a toward b, and comes to d from c. */
const bow = (out, a, b, c, d, f) => out.set(0, 0, 0).addScaledVector(a, (1 - f) ** 3).addScaledVector(b, 3 * (1 - f) ** 2 * f).addScaledVector(c, 3 * (1 - f) * f * f).addScaledVector(d, f ** 3);

export function create(world) {
  const { car, drive, road, ground, floor, stage: { camera, carModel }, place, play, look, shake, say, found, calm } = world, { group } = carModel;
  const tray = new T.Object3D(), door = makeSpring({ period: .5, calm: .55 });                // what they sit on when they are on the robot. And the tailgate, 0 to 1
  const here = new T.Vector3(), there = new T.Vector3(), low = new T.Vector3(), way = [new T.Vector3(), new T.Vector3(), new T.Vector3()], turned = new T.Quaternion(), euler = new T.Euler(0, 0, 0, 'YXZ');
  const home = road.at(WAITS.s, WAITS.side), own = new Set(group.children), parcels = [];
  let den = null, round = 0, machine = null;             // den: the inside of the trunk
  let open = false, shut = true;                         // the trunk shall be open, and it is closed
  let through = 0, onward = 0, told = false;             // how many are through the ring, and for how many seconds the car has been driving on since then

  world.bring('toys_parcel', { parcel: MOST, check: MOST, den: 1 }).then(({ parcel, check, den: [inside] }) => {
    group.add(den = inside);
    own.add(den);
    parcel.forEach((box, i) => {
      box.add(check[i]);
      parcels.push({ box, check: check[i], i, does: null, t: 0, size: SIZE, soft: makeSpring({ period: .34, calm: .2, at: 1 }), at: new T.Vector3(), from: new T.Vector3(), fast: new T.Vector3(), s: 0, yaw: 0, tilt: 0, up: 0, rises: 0, next: 0, still: 0, waits: 0, aims: 0, late: 0, deep: 0, order: 0, met: false, fresh: true });
    });
    lay();
  });

  const go = (one, does) => { one.does = does; one.t = 0; };
  const may = () => world.free || world.rides;
  const all = does => parcels.filter(one => one.does === does);
  /** The one that sits on top of the others, or -1. */
  const top = () => Math.max(-1, ...all('rides').map(({ i }) => i));
  const hide = one => { one.box.visible = false; one.box.removeFromParent(); go(one, 'gone'); };
  /** Can the visitor see something at this point? */
  const seen = point => { low.copy(point).project(camera); return Math.max(Math.abs(low.x), Math.abs(low.y)) < 1.15 && low.z < 1; };

  /** How the car comes to a point: how many meters it is away, ahead on its way, and beside that. */
  function meets({ x, z }) {
    const dx = x - car.x, dz = z - car.z, away = Math.hypot(dx, dz), speed = Math.hypot(car.vx, car.vz), ahead = speed > .8 ? (dx * car.vx + dz * car.vz) / speed : 0;
    return { away, speed, ahead, aside: Math.sqrt(Math.max(away ** 2 - ahead ** 2, 0)), yaw: Math.atan2(-dx, -dz) };
  }

  /** Turns it around its middle. The point is where its underside would be. */
  function tumble({ box, size }, { x, y, z }, pitch, yaw) {
    box.quaternion.setFromEuler(euler.set(pitch, yaw, 0));
    box.position.copy(low.set(0, -size / 4, 0).applyQuaternion(box.quaternion));
    box.position.x += x; box.position.y += y + size / 4; box.position.z += z;
  }

  /** The parcels of this round stand at the roadside, two of them one on top of the other. Three have a way to go. */
  function lay() {
    through = onward = 0;
    told = false;
    for (const one of parcels) {
      const { box, i } = one, { x, y, z, yaw } = round > 1 ? road.at(...RUN[i]) : home;
      box.removeFromParent();
      box.visible = i <= round;
      one.check.visible = one.met = false;
      one.fresh = true;
      one.s = RUN[i][0];
      box.scale.setScalar(one.size = SIZE);
      one.soft.set(1);
      one.up = one.rises = one.still = one.waits = one.aims = one.deep = 0;
      one.at.set(x, Math.max(y, ground.height(x, z)) + (round === 1 ? i * SIZE / 2 : 0), z);
      box.position.copy(one.at);
      box.rotation.set(0, one.yaw = yaw + .3 - i * .5, 0);
      go(one, box.visible ? 'waits' : null);
    }
  }
  const delivered = () => through > round;
  function nextRound() {
    if (!den) return;
    if (delivered()) { if (!told) found('parcel'); round = Math.min(round + 1, MOST - 1); }
    lay();
  }

  /** A costume over the whole car, such as a block of ice. */
  const covered = () => group.children.some(one => one.visible && !own.has(one) && one.position.length() < .1);

  // ---------- the trunk ----------
  /** It is open as long as somebody comes, goes, or wants to be seen. */
  function swing(dt) {
    const more = all('rides').length > 0, yes = parcels.some(({ does, t, aims }) => {
      if (does === 'rides') return aims > 0 || t < (calm ? SHOWS : STAYS_OPEN);
      return does === 'falls' || does === 'slips' || does === 'dives' && t < (more ? 2 * NEXT : STAYS_OPEN);
    });
    if (yes && !open) { shut = false; play('latch', { at: car }); }
    open = yes;
    if (shut) return;
    const wide = door.step(dt, open ? 1 : 0);
    if (!open && wide < 0) close();
    else { den.visible = wide > .03; carModel.gate(Math.min(wide, WIDE)); }
    for (const { box } of all('rides')) box.visible = den.visible;
  }
  function close() {
    door.set(0);
    shut = true;
    den.visible = false;
    carModel.gate(0);
    play('thud', { at: car, volume: .6, pitch: 1.4 });
    play('clack', { at: car, pitch: .8 });
  }
  /** They sit one on top of the other. */
  function stow() {
    let high = TRUNK.floor;
    for (const { box, i } of all('rides')) {
      box.position.set([0, .05, -.04][i], high, TRUNK.back);
      box.rotation.set(0, 0, [0, -.03, .03][i]);
      high += box.scale.y / 2;
    }
  }
  /** How high one of them is in there, 1: as usual. */
  const squeezed = () => Math.min(1, TRUNK.high / (SIZE / 2 * TRUNK.size) / Math.max(all('rides').length, 1));

  function land(one) {
    group.add(one.box);
    one.deep = 1;
    one.next = 0;
    one.soft.set(.6);
    one.box.visible = !shut;
    if (!calm) { one.soft.push(-5); drive.push({ y: -1.4, pitch: .5 }); shake(.25); }
    play('thud', { at: car, pitch: 1.1 });
    play('parcel', { at: car, pitch: .8 });
    look.burst?.('dust', 3, drive.point([0, .9, 2.3]), { wide: .5, out: 1.2, up: .8 });
    if (one.fresh && !one.i) world.later(.35, () => place('shop')?.life.touch.bell());
    one.fresh = false;
    go(one, 'rides');
  }
  /** Somebody is in there. */
  function knock() {
    play('parcel', { at: car, pitch: .7, volume: .7 });
    if (!calm) drive.push({ y: .4, pitch: -.14 });
  }

  /** Up it goes, and out of the picture. Whoever prefers less motion does not see it fly: it ducks, and then it is in the trunk. */
  function fling(one, vx, vz) {
    const { box, from, fast, i } = one;
    play('parcel', { at: box.position, pitch: 1.2 });
    if (calm) { hide(one); return; }
    from.copy(box.position);
    fast.set(vx, UP + i, vz);
    play('boing', { at: from, pitch: 1.15 + i * .15 });
    go(one, 'flies');
  }

  function jump(one, fast) { if (!calm && !one.up && one.does === 'stays') { one.rises = fast; one.soft.push(2); } }

  /** The car turns over, or something carries it. */
  const thrown = () => !!(car.flips.pitch || car.flips.roll) || Math.cos(car.pitch) * Math.cos(car.roll) < .35 || car.held && car.y > ground.height(car.x, car.z) + 1;

  /** Hop after hop, with its label to whoever comes. In a pile the upper one leaves first and comes down last. Three of them run along the road. */
  function hops(one, dt, away, yaw) {
    const { box, at, i } = one, runs = round > 1, { beat, from, long, falls } = runs ? STEP : HOP, lead = runs ? 0 : i * .08, up = from - lead, down = from + long + lead;
    const now = (one.t + (runs ? i * .13 : 0)) % beat, f = clamp((now - up) / (down - up));
    if (now < dt) one.soft.push(-3);
    if (now >= down && now - dt < down) { one.soft.push(-3); play('parcel', { at, pitch: 1.5, volume: .3 }); }
    if (f > 0 && f < 1) {
      one.yaw += wrap(yaw - one.yaw) * (1 - Math.exp(-9 * dt));
      if (runs && away > 5 && one.s > STOPS) { const { x, y, z } = road.at(one.s -= RUNS * dt, RUN[i][1]); at.set(x, floor.height(x, z, y + 1), z); }
    }
    box.position.copy(at).y += falls / 2 * (down - up) ** 2 * f * (1 - f);
    box.rotation.set(0, one.yaw, 0);
  }

  /** The car does not come to it, so it comes by itself. If nobody sees it, it is on its way already. */
  function comes(one) {
    if (!seen(one.at)) { hide(one); return; }
    one.soft.push(-7);
    go(one, 'springs');
  }

  function springUp(one) {
    one.tilt = 0;
    fling(one, 0, 0);
  }
  drive.on('land', fast => {
    if (fast > HARD) all('waits').filter(({ at }) => meets(at).away < SHOCK).forEach(springUp);
    if (fast > 2 && shut && all('rides').length) play('parcel', { at: car, pitch: .7, volume: .4 });
  });

  /** Does the car drive away from the view of the machine, no matter to which side? */
  function drivesOn() {
    const { s } = world.here, { yaw } = road.at(s);
    return (VIEW - s) * (car.vx * Math.sin(yaw) + car.vz * Math.cos(yaw)) > .5;
  }

  /** The ring, the way through it, and the small robot in front of it. */
  function findMachine() {
    const redo = place('redo'), ring = redo?.part('ring'), bot = redo?.part('bot1');
    return ring && bot ? { ring: ring.object.position, bot: bot.object.position, along: redo.spot('loop_01').clone().sub(redo.spot('loop_20')).normalize(), touch: redo.life.touch } : null;
  }

  const ACTS = {
    /** It would like to come along. */
    waits(one, dt) {
      const { at, i } = one, { away, speed, ahead, aside, yaw } = meets(at);
      if (away < SEES && !calm) hops(one, dt, away, yaw);
      one.met ||= away < STAYS;
      one.still = one.met && speed < 1 ? one.still + dt : 0;
      if (!may()) return;
      const { s } = world.here, leaps = ahead > 0 && aside < REACH && (ahead - FRONT) / speed < LEAPS + i * .06, passed = ahead < -3 && s < LATE[1] && (one.met || s > LATE[0]);
      if (!leaps && !passed && one.still < 2) return;
      if (leaps && !calm) { one.from.copy(one.box.position); play('whoosh', { at, pitch: 1.5 }); go(one, 'leaps'); } else comes(one);
    },
    /** Onto the hood, wherever that will be. */
    leaps(one) {
      const f = clamp(one.t / LEAPS), left = LEAPS * (1 - f), side = car.speed < 0 ? -1 : 1, { x, y, z } = drive.point([0, 1.2, -1.65 * side]);
      there.set(x + car.vx * left, y, z + car.vz * left).lerpVectors(one.from, there, f).y += 4 * .55 * f * (1 - f);
      tumble(one, there, one.tilt = -1.3 * f, one.yaw);
      if (f < 1) return;
      drive.push({ y: -1.1, pitch: -.45 * side });
      fling(one, car.vx * .95, car.vz * .95);
    },
    /** Somebody stands there and looks at it, or has gone by. Then it comes by itself. */
    springs(one) { if (one.t > .24 - one.i * .08) springUp(one); },
    flies(one) {
      const { from, fast, t, tilt, yaw } = one;
      tumble(one, there.copy(from).addScaledVector(fast, t).setY(from.y + fast.y * t - FALLS / 2 * t * t), tilt - 9 * t, yaw + 5 * t);
      if (t > FLIES && !seen(there) || t > 2 * FLIES) hide(one);
    },
    /** The pause. It lasts until nobody holds the car any more, it stands on its wheels again, and nothing covers it. They come back one after the other. */
    gone(one, dt) {
      const below = parcels[one.i - 1];
      if (car.held || thrown()) one.t = 0;
      if (covered() && may()) one.waits += dt;
      if (one.t < NOTHING || covered() && one.waits < PATIENT || below?.does === 'gone' || below?.does === 'falls' && below.t < .2) return;
      one.waits = 0;
      one.late = open ? 0 : OPENS;
      if (calm) land(one); else go(one, 'falls');
    },
    /** The trunk opens, and it falls into it. From here on it belongs to the car. */
    falls(one) {
      const f = clamp((one.t - one.late) / DOWN), { box } = one, still = 1 - f;
      if (!f) return;
      if (!box.parent) group.add(box);
      box.visible = true;
      one.deep = smooth(.82, 1, f);
      bow(box.position, ...WAY.map((point, i) => way[i].set(...point)), there.set(0, TRUNK.floor, TRUNK.back), f ** 1.2);
      box.rotation.set(-1.1 * still, 1.6 * still, 0);
      if (f === 1) land(one);
    },
    /** Nobody sees it any more, and only at the machine it lets us know that it is there. */
    rides(one, dt) {
      const { s } = world.here, waits = one.i !== top() || all('slips').length || all('dives').some(({ t }) => t < NEXT);
      if (s < RESTLESS[0] || s > RESTLESS[1] || waits || covered()) return;
      machine ??= findMachine();
      if (!machine || !may() && !one.aims) return;
      if (one.aims) { if ((one.aims -= dt) <= 0) leave(one); return; }
      const { away, speed, ahead } = meets(machine.ring);
      if (away < CLOSE || ahead > 0 && away < speed * 2.4) one.aims = open && door.value > .8 ? .05 : OPENS;
      else if ((one.next -= dt) < 0) { one.next = KNOCKS; knock(); }
    },
    /** Out of the trunk, whatever the car does meanwhile. */
    slips(one) {
      const f = clamp(one.t / SLIPS), { box } = one;
      one.deep = 1 - smooth(0, .5, f);
      box.position.lerpVectors(one.from, there.set(...SILL), f);
      box.rotation.set(0, 0, 0);
      if (f === 1) dive(one);
    },
    /** Through the ring, like a lion in the circus. */
    dives(one, dt) {
      const f = clamp(one.t / one.long), { ring, along } = machine;
      one.size = mix(SIZE, LARGE, f);
      one.yaw += wrap(meets(ring).yaw - one.yaw) * (1 - Math.exp(-6 * dt));
      here.copy(ring).y -= one.size / 4;
      tumble(one, bow(there, one.from, way[0].copy(one.from).setY(one.from.y + one.high), way[1].copy(here).addScaledVector(along, -3.2).setY(here.y + 1.6), here, f), -2 * Math.PI * smooth(.05, .95, f), one.yaw);
      if (f < 1) return;
      machine.touch.ring();
      go(one, 'checks');
    },
    /** The ring holds it for a moment. */
    checks(one) {
      here.copy(machine.ring).y -= LARGE / 4;
      tumble(one, here, 0, one.yaw);
      if (one.t > HOLDS && !one.check.visible) arrive(one);
      if (one.t > LETS) { one.from.copy(here); go(one, 'boards'); }
    },
    /** From the ring onto the robot, wherever that is now. The stamp is still large. */
    boards(one) {
      const f = clamp(one.t / .6), { along, bot } = machine, { box, from, order } = one;
      here.copy(bot).y += BACK + order * LARGE / 2;
      tumble(one, bow(there, from, way[0].copy(from).addScaledVector(along, 1.6).setY(from.y + 1.2), way[1].copy(here).setY(here.y + 1.8), here, f), 0, one.yaw);
      stamp(one, smooth(.35, .9, f));
      if (f < 1) return;
      tray.add(box);
      one.soft.set(.6); one.soft.push(-4);
      play('thud', { at: bot, pitch: 1.4 });
      machine.touch.bot('bot1', bot);
      go(one, 'stays');
    },
    /** On the robot. Its label follows the car. */
    stays(one, dt) {
      const { away, yaw } = meets(machine.bot);
      if (calm && one.t < .1) one.yaw = yaw;
      one.yaw += wrap(yaw + [0, .2, -.15][one.order] - one.yaw) * (1 - Math.exp(-5 * dt));
      if (away > GONE && delivered()) nextRound();
    },
  };

  /** f: from large and in the middle of its label to small and in the corner, so that the number can be read again. */
  function stamp({ check }, f) {
    check.visible = true;
    check.position.set(mix(0, .25, f), mix(.25, .43, f), mix(.38, .335, f));
    check.scale.setScalar(mix(2.2, .62, f));
  }

  function leave(one) {
    if (calm) { one.box.removeFromParent(); one.deep = 0; one.size = LARGE; machine.touch.ring(); arrive(one); tray.add(one.box); go(one, 'stays'); return; }
    one.from.copy(one.box.position);
    play('boing', { at: car, pitch: 1.4 + one.i * .15 });
    drive.push({ y: .6, pitch: -.3 });
    go(one, 'slips');
  }
  /** From here on its place counts in the world. */
  function dive(one) {
    const { box, from } = one;
    box.updateWorldMatrix(true, false);
    box.matrixWorld.decompose(box.position, turned, there);
    box.quaternion.copy(turned);
    box.removeFromParent();
    from.copy(box.position);
    one.yaw = euler.setFromQuaternion(turned).y;
    one.deep = 0;
    const far = from.distanceTo(machine.ring);
    one.long = .55 + .026 * far;
    one.high = Math.max(2 + .3 * far - one.i * 1.6, 3.4);
    play('whoosh', { at: from, pitch: 1.3 });
    go(one, 'dives');
  }

  /** It is through the ring: checked, and delivered. */
  function arrive(one) {
    const { ring } = machine;
    one.order = through++;
    play('ding', { at: ring, pitch: 1 + one.order * .2 });
    play('stamp', { at: ring });
    look.burst?.('confetti', 30, ring, { out: 3, up: 2.4, colors: [[111, 232, 166], [205, 250, 222]] });
    stamp(one, +calm);
    one.soft.push(5);
  }

  /** On the robot they sit one on top of the other too. */
  function pile(dt) {
    let high = 0;
    for (const one of all('stays').sort((a, b) => a.order - b.order)) {
      if (one.up || one.rises) {
        one.rises -= 9.8 * dt;
        one.up = Math.max(one.up + one.rises * dt, 0);
        if (!one.up) { one.rises = 0; one.soft.push(-2.6); }
      }
      one.box.position.set(0, high + one.up, 0);
      one.box.rotation.set(0, one.yaw, 0);
      high += one.up + one.size / 2 * one.soft.value;
    }
  }

  return {
    at: home,
    get r() { return parcels.some(({ does }) => does && does !== 'waits') ? Infinity : NEAR; },
    tick(dt) {
      for (const one of parcels) {
        if (!one.does) continue;
        one.t += dt;
        ACTS[one.does](one, dt);
        const high = one.soft.step(dt, one.does === 'rides' ? squeezed() : 1), size = one.size * mix(1, TRUNK.size, one.deep), wide = size / Math.sqrt(Math.max(high, .2));
        one.box.scale.set(wide, high * size, wide * mix(1, TRUNK.flat, one.deep));
      }
      if (!den) return;
      stow();
      swing(dt);
      if (!through) return;
      const { bot, touch } = machine;
      tray.position.copy(bot).y += BACK;
      pile(dt);
      // The words wait until nobody reads any more. Then the robot and its load say goodbye.
      if (told || !delivered() || !may() || !drivesOn() || (onward += dt) < .2) return;
      told = true;
      say(LINES[round]);
      found('parcel', true);
      touch.bot('bot1', bot);
      for (const one of all('stays')) world.later(.1 + one.order * .08, () => jump(one, 2.6));
    },
    hop() { for (const one of parcels) world.later(.06 + one.i * .06, () => jump(one, 2.8)); },
    honk(distance) {
      if (distance < SEES && may()) all('waits').forEach(comes);
      for (const one of parcels) world.later(.05 + one.i * .08, () => jump(one, 2.6));
    },
    /** A finger calls it. */
    get things() { return all('waits').map(({ box }) => ({ at: box.position, r: .6, touch() { if (may()) all('waits').forEach(comes); } })); },
    rest() {
      if (!den) return;
      if (!shut) carModel.gate(0);
      door.set(0);
      open = den.visible = false;
      shut = true;
      nextRound();
    },
  };
}
