// The road is a life: at fifteen it comes to a first shop, and at twenty-two to a machine that checks parcels. So a parcel stands at the roadside before the shop like somebody
// who wants a lift, and the number on its label is where it wants to go. It leaps at every car. The car knocks it out of the picture, and for a second nothing happens. Then it
// lands on the roof. There it stays, wherever the car goes, and in the winter it gets a cap of snow. When the machine comes in sight it cannot wait any longer: it leaps through
// the ring, ding, and onto the back of the small robot that works there. Whoever drives on then reads what has happened. The next time there are two of them, and then three that come running.
import * as T from 'three';
import { makeSpring, smooth, wrap } from '../places/motion.js';
import { clamp, mix } from './moves.js';

const WAITS = { s: 104, side: 3.3 };                   // the right side of the road, on the grass, where everybody who comes can see it
const RUN = [[110, 3.2], [111.6, 4.9], [113.4, 2.9]], RUNS = 6, STOPS = 101;                       // from here they come running when they are three, so many m/s, and not further than there
const NEAR = 45, SEES = 24, STAYS = 9;                 // meters: from here on it is awake, from here on it hops, and whoever was as close as this has met it
const LATE = [108, 148];                               // road meters: whoever is here has gone by, or began behind it. Near Redo the road comes close once more, and that does not count
const SIZE = 1.25, LARGE = 1.8, MOST = 3;              // how much larger it is than its model, and at the machine, which is seen from further away. And how many there are at most
const FRONT = 2.2, REACH = 6.8;                        // meters: from the middle of the car to its ends, and how far it leaps to the side
const HOP = { beat: 1, from: .3, long: .54, falls: 13 }, STEP = { beat: .36, from: .08, long: .26, falls: 26 };           // seconds and m/s²: one hop at the roadside, and one step when they run
const LEAPS = .38, UP = 17, FALLS = 13;                // seconds of the leap, then m/s and m/s²: how it flies when the car hits it
const HARD = 5, SHOCK = 12;                            // m/s: when the car comes down so hard, because a robot has thrown it for example, everything so many meters around it jumps
const FLIES = .62, NOTHING = .62, DOWN = .36, SKY = 9; // seconds until it may have left the picture, until it comes back, and until it is on the roof. And from how many meters it falls
const SEATS = [['roof', [0, 1.86, .25]], ['back', [-.42, 1.86, 1.35]]], ROOM = .8;                 // where it sits, and where when somebody else sits there. And how many meters away from others
const PATIENT = 20;                                    // seconds of driving that it waits until the car takes its costume off
const SNOW = [195, 345], GREEN = 372;                  // road meters: here it snows on the parcel, and there it shakes that off
const RESTLESS = [378, 432], CLOSE = 26;               // road meters where it knows that the machine is near, and meters from the ring where it leaps
const AIMS = .16, NEXT = .45;                          // seconds that it ducks before that, and how long the next one waits after it
const HOLDS = .3, LETS = .55;                          // seconds in the ring: until it knows, and until the parcel may go
const VIEW = 407;                                      // road meter from where one looks at the machine. The words wait until the car drives on from there
const BACK = .8;                                       // meters: how high the back of the robot is
const GONE = 60;                                       // meters: so far away nobody sees that the parcels are at the shop again
const LINES = ['Ordered at 15. Delivered at 22.', 'Seven years, door to door.', 'Some parcels just like the ride.'];

export const finds = { parcel: 'Then you delivered a parcel' };

/** On a bow from a to d: it leaves a toward b, and comes to d from c. */
const bow = (out, a, b, c, d, f) => out.set(0, 0, 0).addScaledVector(a, (1 - f) ** 3).addScaledVector(b, 3 * (1 - f) ** 2 * f).addScaledVector(c, 3 * (1 - f) * f * f).addScaledVector(d, f ** 3);

export function create(world) {
  const { car, drive, road, ground, floor, stage, place, play, look, shake, wear, say, found, calm } = world, { group } = stage.carModel;
  const load = new T.Object3D(), tray = new T.Object3D();                                    // what they sit on: on the car, and on the robot
  const here = new T.Vector3(), there = new T.Vector3(), low = new T.Vector3(), way = [new T.Vector3(), new T.Vector3(), new T.Vector3()], turned = new T.Quaternion(), euler = new T.Euler(0, 0, 0, 'YXZ');
  const home = road.at(WAITS.s, WAITS.side), own = new Set(group.children), parcels = [];
  let cap = null, white = 0, round = 0, machine = null;
  let off = null, seat = SEATS[0], wore = own;           // off: takes them off the car. wore: what the car had on when they left it
  let through = 0, onward = 0, told = false;             // how many are through the ring, and for how many seconds the car has been driving on since then

  world.bring('toys_parcel', { parcel: MOST, snow: 1, check: MOST }).then(({ parcel, snow, check }) => {
    [cap] = snow;
    parcel.forEach((box, i) => {
      box.add(check[i]);
      parcels.push({ box, check: check[i], i, does: null, t: 0, size: SIZE, soft: makeSpring({ period: .34, calm: .2, at: 1 }), at: new T.Vector3(), from: new T.Vector3(), fast: new T.Vector3(), s: 0, yaw: 0, spin: 0, tilt: 0, up: 0, rises: 0, next: 0, still: 0, waits: 0, aims: 0, order: 0, met: false, fresh: true });
    });
    lay();
  });

  const go = (one, does) => { one.does = does; one.t = 0; };
  const may = () => world.free || world.rides;
  const all = does => parcels.filter(one => one.does === does);
  /** The one that sits on top of the others, or -1. */
  const top = () => Math.max(-1, ...all('rides').map(({ i }) => i));
  const hide = one => { one.box.visible = false; go(one, 'gone'); };
  /** Can the visitor see something at this point? */
  const seen = point => { low.copy(point).project(stage.camera); return Math.max(Math.abs(low.x), Math.abs(low.y)) < 1.15 && low.z < 1; };
  const roofOf = i => { const [, [x, y, z]] = seat; return drive.point([x, y + i * SIZE / 2, z]); };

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
    through = onward = white = 0;
    told = cap.visible = false;
    for (const one of parcels) {
      const { box, i } = one, { x, y, z, yaw } = round > 1 ? road.at(...RUN[i]) : home;
      box.removeFromParent();
      box.visible = i <= round;
      one.check.visible = one.met = false;
      one.fresh = true;
      one.s = RUN[i][0];
      box.scale.setScalar(one.size = SIZE);
      one.soft.set(1);
      one.up = one.rises = one.spin = one.still = one.waits = one.aims = 0;
      one.at.set(x, Math.max(y, ground.height(x, z)) + (round === 1 ? i * SIZE / 2 : 0), z);
      box.position.copy(one.at);
      box.rotation.set(0, one.yaw = yaw + .3 - i * .5, 0);
      go(one, box.visible ? 'waits' : null);
    }
  }
  const delivered = () => through > round;
  function nextRound() {
    if (!cap) return;
    if (delivered()) { if (!told) found('parcel'); round = Math.min(round + 1, MOST - 1); }
    lay();
  }

  // Where it sits. Other toys put things on the car too: a bear on the roof, or a costume over all of it.
  const others = () => group.children.filter(one => one.visible && one !== load && !own.has(one)).map(({ position }) => position);
  const covered = () => group.children.some(one => one.visible && !wore.has(one) && one.position.length() < .1);
  function sit() {
    const taken = others(), free = SEATS.find(([, [x, y, z]]) => !taken.some(at => Math.hypot(at.x - x, at.y - y, at.z - z) < ROOM));
    if (!free) return false;
    seat = free;
    off = wear(seat[0], load, { at: seat[1], loose: 1.6, ends() { off = null; all('rides').forEach(throwOff); } });
    return true;
  }

  function land(one) {
    load.add(one.box);
    one.yaw = [.12, -.22, .16][one.i];
    one.up = one.rises = 0;
    one.next = 5 + one.i;
    one.soft.set(.5);
    if (!calm) { one.soft.push(-5); drive.push({ y: -2.4 }); shake(.35); }
    play('thud', { at: car, pitch: 1.1 });
    play('parcel', { at: car, pitch: .8 });
    look.burst?.('dust', 8, roofOf(one.i), { wide: .6, out: 2.4, up: .7 });
    if (one.fresh && !one.i) world.later(.35, () => place('shop')?.life.touch.bell());
    one.fresh = false;
    go(one, 'rides');
  }

  /** Up it goes, and out of the picture. Whoever prefers less motion does not see it fly: it ducks, and then it is on the roof. */
  function fling(one, vx, vz) {
    const { box, from, fast, i } = one;
    play('parcel', { at: box.position, pitch: 1.2 });
    if (calm) { hide(one); return; }
    from.copy(box.position);
    fast.set(vx, UP + i, vz);
    play('boing', { at: from, pitch: 1.15 + i * .15 });
    go(one, 'flies');
  }

  /** Takes it off the car. From here on its place counts in the world. */
  function takeOff(one) {
    const { box } = one;
    wore = new Set(group.children);
    box.updateWorldMatrix(true, false);
    box.matrixWorld.decompose(box.position, turned, there);
    box.quaternion.copy(turned);
    box.removeFromParent();
    one.from.copy(box.position);
    one.yaw = euler.setFromQuaternion(turned).y;
    one.does = null;
    if (top() < 0) { off?.(); off = null; }
  }

  /** The car turns over, or somebody else wants the seat. It comes back by itself, see `gone`. */
  function throwOff(one) {
    takeOff(one);
    one.tilt = 0;
    fling(one, car.vx * .9, car.vz * .9);
  }

  function jump(one, fast) { if (!calm && !one.up && (one.does === 'rides' || one.does === 'stays')) { one.rises = fast; one.soft.push(2); } }

  /** Nothing less than a somersault throws it off. */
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
  drive.on('land', fast => { if (fast > HARD) all('waits').filter(({ at }) => meets(at).away < SHOCK).forEach(springUp); });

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
      if (one.t < NOTHING || covered() && one.waits < PATIENT || below?.does === 'gone' || below?.does === 'falls' && below.t < .2 || !off && !sit()) return;
      one.waits = 0;
      one.box.visible = true;
      if (calm) land(one); else go(one, 'falls');
    },
    falls(one) {
      const f = clamp(one.t / DOWN), { x, y, z } = roofOf(one.i);
      tumble(one, there.set(x, y + SKY * (1 - f ** 1.25), z), -.5 * (1 - f), car.yaw + 1.2 * (1 - f));
      if (f === 1) { if (off || sit()) land(one); else hide(one); }
    },
    rides(one, dt) {
      if (thrown()) { throwOff(one); return; }
      const { s } = world.here, restless = s > RESTLESS[0] && s < RESTLESS[1];
      one.next -= dt;
      if (one.next < 0) { one.next = restless ? .55 : 6 + Math.random() * 4; jump(one, restless ? 2.2 : 2); }
      if (!restless || one.i !== top() || all('dives').some(({ t }) => t < NEXT)) return;
      machine ??= findMachine();
      if (!machine || !may() && !one.aims) return;
      const { away, speed, ahead } = meets(machine.ring);
      if (one.aims) { if ((one.aims -= dt) <= 0) dive(one); } else if (away < CLOSE || ahead > 0 && away < speed * 2.4) { one.aims = AIMS; one.soft.push(-8); }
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

  function dive(one) {
    takeOff(one);
    if (calm) { one.size = LARGE; machine.touch.ring(); arrive(one); tray.add(one.box); go(one, 'stays'); return; }
    const far = one.from.distanceTo(machine.ring);
    one.long = .55 + .026 * far;
    one.high = 2 + .3 * far - one.i * 1.6;
    play('boing', { at: one.from, pitch: 1.4 + one.i * .15 });
    play('whoosh', { at: one.from, pitch: 1.3 });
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

  /** How they sit one on top of the other: each leans a little more than the one below it. sways: how much what they sit on leans. Returns the last one. */
  function pile(dt, some, sways) {
    let high = 0, tilt = 0, x = 0;
    for (const one of some) {
      const tall = one.size / 2;
      if (one.up || one.rises) {
        one.rises -= 9.8 * dt;
        one.up = Math.max(one.up + one.rises * dt, 0);
        if (!one.up) { one.rises = 0; one.soft.push(-2.6); }
      }
      one.box.position.set(x, high + one.up, 0);
      one.spin *= Math.exp(-8 * dt);
      one.box.rotation.set(0, one.yaw + one.spin, tilt, 'YXZ');
      high += one.up + tall * one.soft.value;
      tilt += sways * .6;
      x -= Math.sin(tilt + sways * .3) * tall;
    }
    return some.at(-1);
  }

  /** The one on top has the snow. */
  function snow(dt, last) {
    const { s } = world.here, was = white;
    white = !last || s > GREEN ? 0 : s < SNOW[1] ? white + clamp(smooth(...SNOW, s) - white, -dt, dt * .2) : white;
    cap.visible = white > .02;
    if (cap.visible) { last.box.add(cap); cap.position.y = .5; cap.scale.set(mix(.8, 1, white), white, mix(.8, 1, white)); }
    else if (last && was > .02) { look.burst?.('powder', 24, roofOf(last.i + 1), { wide: .5, out: 2.4, up: 1.6 }); play('splat', { at: car, pitch: 1.4 }); jump(last, 2.8); }
  }

  return {
    at: home,
    get r() { return parcels.some(({ does }) => does && does !== 'waits') ? Infinity : NEAR; },
    tick(dt) {
      for (const one of parcels) {
        if (!one.does) continue;
        one.t += dt;
        ACTS[one.does](one, dt);
        const high = one.soft.step(dt, 1), wide = one.size / Math.sqrt(Math.max(high, .2));
        one.box.scale.set(wide, high * one.size, wide);
      }
      if (!cap) return;
      snow(dt, pile(dt, all('rides'), load.rotation.z));
      if (!through) return;
      const { bot, touch } = machine;
      tray.position.copy(bot).y += BACK;
      pile(dt, all('stays').sort((a, b) => a.order - b.order), 0);
      // The words wait until nobody reads any more. Then the robot and its load say goodbye.
      if (told || !delivered() || !may() || !drivesOn() || (onward += dt) < .2) return;
      told = true;
      say(LINES[round]);
      found('parcel');
      touch.bot('bot1', bot);
      for (const one of all('stays')) world.later(.1 + one.order * .08, () => jump(one, 2.6));
    },
    hop() { for (const one of parcels) world.later(.06 + one.i * .06, () => jump(one, 2.8)); },
    honk(distance) {
      if (distance < SEES && may()) all('waits').forEach(comes);
      for (const one of parcels) world.later(.05 + one.i * .08, () => jump(one, 2.6));
    },
    /** A finger calls it, or lets it turn on the roof. No chalk around that one (first: false): it is always in the middle of the picture, and nothing beside the road would ever be circled. */
    get things() {
      return [
        ...all('waits').map(({ box }) => ({ at: box.position, r: .6, touch() { if (may()) all('waits').forEach(comes); } })),
        ...all('rides').map(one => ({ at: roofOf(one.i + .5), r: .5, first: false, touch(at) { play('parcel', { at, pitch: 1.3 }); if (!one.up) one.spin = calm ? 0 : 2 * Math.PI; jump(one, 3.6); } })),
      ];
    },
    rest() { off?.(); off = null; nextRound(); },
  };
}
