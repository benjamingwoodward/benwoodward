// The last office. Parcels ride around on the belt: a stamp opens the web stores, and the ring in the wall checks whatever passes. Two small robots
// carry things to the van, and letters leave through glass tubes and fly out over the valley.
import * as T from 'three';
import { awake, headingOf, isFar, makeJump, makePath, makeSpring, pose, smooth, wrap } from './motion.js';

const BELT = .5;                                       // meters per second
const STAMP = { deep: .28, down: .3, stays: .5, up: 1, ready: 1.2 };          // how far it comes down in meters, and when it is where, in seconds
const BOTS = 1, WHEELBASE = .56;                       // meters per second, and meters between the wheels of a robot
const MAIL = { speed: 4.5, pause: 3.6, out: 13 };      // letters: meters per second, seconds between two, and how many meters they fly over the valley
const GREEN = [[111, 232, 166], [205, 250, 222]];
const TURN = .9, AGAIN = 1.5;                          // seconds: the big letters turn around once, and then once more
const SHINE = 6;                                       // meters: lamps so close to the big letters light them up

/** The belt with its stamp and its ring. */
function makeBelt({ parts, part, play, look }, points) {
  const press = part('press'), ring = part('ring'), belt = makePath(points, { closed: true, nose: 1 }), place = ({ object }) => belt.find(object.position);
  const riders = [...parts('store'), ...parts('parcel')]
    .map(rider => ({ rider, rest: place(rider), store: rider.object.name.startsWith('store'), size: makeSpring({ period: .5, calm: .25, at: 1 }) }));
  const atPress = place(press), atRing = place(ring), pace = makeSpring({ period: 1.4, calm: 1 }), whirl = makeSpring({ period: 2.4, calm: .8 });
  const after = (one, mark) => ((one.rest + moved - mark) % belt.length + belt.length) % belt.length;                      // how many meters ago it passed there
  let moved = 0, stamps = -1, under = null, turned = 0;

  /** The stamp comes down on the store below it, and the store springs open. */
  function stamp(dt) {
    const before = stamps;
    stamps += dt;
    press.move(0, -STAMP.deep * (smooth(0, STAMP.down, stamps) - smooth(STAMP.stays, STAMP.up, stamps)), 0);
    if (before < STAMP.down && stamps >= STAMP.down) play('stamp', { at: press.object.position });
    if (before < STAMP.stays && stamps >= STAMP.stays) look.burst?.('confetti', 26, under.rider.object.position, { out: 1.6, up: 2.6 });
    if (stamps > STAMP.ready) stamps = -1;
  }

  /** The ring has seen a parcel, and all is well with it. */
  function check() {
    whirl.push(9);
    play('check', { at: ring.object.position });
    look.burst?.('confetti', 10, ring.object.position, { out: 1.5, up: 1, colors: GREEN });
  }

  return {
    check,
    /** Somebody squeezes a parcel. */
    squeeze(name) { riders.find(({ rider }) => rider.object.name === name)?.size.push(-7); },
    step(dt, runs) {
      let next = belt.length;                          // meters until the next store is below the stamp
      for (const one of riders) if (one.store && one !== under) next = Math.min(next, belt.length - after(one, atPress));
      if (runs && stamps < 0 && next < .012) { stamps = 0; under = riders.find(one => one.store && one !== under && belt.length - after(one, atPress) < .013); }
      if (stamps >= 0) stamp(dt);
      else if (under && after(under, atPress) > .5 && after(under, atPress) < 2) under = null;
      const speed = stamps >= 0 ? 0 : Math.min(BELT * pace.step(dt, runs ? 1 : 0), next * 1.6 + .01), step = Math.max(speed, 0) * dt;
      moved += step;
      for (const one of riders) {
        const at = after(one, atRing);
        belt.carry(one.rider, one.rest + moved);
        one.rider.object.scale.y = one.size.step(dt, one === under && stamps >= 0 && stamps < STAMP.stays ? 1 - .24 * smooth(0, STAMP.down, stamps) : 1);
        if (step && at < step) check();
      }
      turned += (.35 * pace.value + Math.max(whirl.step(dt, 0), 0)) * dt;
      ring.turn('y', turned);
    },
    reset() {
      moved = turned = 0;
      stamps = -1;
      under = null;
      for (const spring of [pace, whirl]) spring.set(0);
      ring.turn('y', 0);
      press.move(0, 0, 0);
      for (const { rider, rest, size } of riders) { size.set(1); rider.object.scale.y = 1; belt.carry(rider, rest); }
    },
  };
}

/** A small robot on its way. On an open way it turns around at the end. On grass it leans with the ground, in the hall the floor is flat. */
function makeBot(bot, points, closed, ground) {
  const { x, y, z } = bot.object.position, front = headingOf(bot), rest = new T.Vector3(x, y, z), here = new T.Vector3(), ahead = new T.Vector3();
  let nearest = 0;
  points.forEach((point, i) => { if (point.distanceTo(rest) < points[nearest].distanceTo(rest)) nearest = i; });
  const path = makePath(points.map((point, i) => i === nearest ? rest : point), { closed }), begin = path.find(rest), pace = makeSpring({ period: 1.6, calm: 1 }), jump = makeJump();
  let at = begin, side = 1, yaw = front, waits = 0;
  /** Puts it there. */
  function stand() {
    const east = -Math.sin(yaw) * WHEELBASE / 2, south = -Math.cos(yaw) * WHEELBASE / 2, high = (dx, dz) => ground.height(here.x + dx, here.z + dz);
    const nose = high(east, south), tail = high(-east, -south), left = high(south, -east), right = high(-south, east), level = (nose + tail + left + right) / 4;
    const grass = smooth(.16, .04, here.y - level);
    pose(bot, here.x, here.y + (level - here.y) * grass + jump.up, here.z, yaw, grass * Math.atan2(nose - tail, WHEELBASE), grass * Math.atan2(left - right, WHEELBASE));
  }

  return {
    /** It stops, and looks at whoever honks. fast: it also jumps, so many meters per second. */
    startle(fast = 0) { waits = 2.2; jump.go(fast); },
    step(dt, goes, car) {
      waits = Math.max(waits - dt, 0);
      const left = closed ? Infinity : side > 0 ? path.length - at : at;                         // meters to the end, where it turns around
      if (left < .05) { side = -side; pace.set(0); }
      at += side * BOTS * Math.max(pace.step(dt, goes && !waits ? 1 : 0), 0) * smooth(0, .8, left + .1) * dt;
      path.at(at + side * .15, ahead);
      path.at(at, here);
      const sees = waits ? car : ahead, goal = at === begin && !waits ? front : Math.atan2(here.x - sees.x, here.z - sees.z);
      yaw += wrap(goal - yaw) * (1 - Math.exp(-3.5 * dt));
      jump.step(dt);
      stand();
    },
    reset() { at = begin; side = 1; yaw = front; pace.set(0); pose(bot, x, y, z, front); },
  };
}

/** A letter in its tube. It shoots up, leaves through the trumpet, and gets small over the valley. */
function makeLetter({ object }, points) {
  const out = points.at(-1).clone().sub(points.at(-2)).normalize(), end = points.at(-1);
  const flight = [.35, .7, 1].map(share => end.clone().addScaledVector(out, MAIL.out * share).add(new T.Vector3(0, -2.2 * share * share, 0)));
  const path = makePath([...points, ...flight]), rests = object.quaternion.clone(), begin = path.find(object.position);
  const before = new T.Vector3(), now = new T.Vector3(), here = new T.Vector3();                 // which way it goes: at rest, and now
  const way = (meters, into) => into.subVectors(path.at(meters + .15, into), path.at(meters - .15, here)).normalize();
  way(begin, before);
  let at = begin, speed = 0;
  const put = () => {
    path.at(at, object.position);
    object.quaternion.setFromUnitVectors(before, way(at, now)).multiply(rests);
    object.scale.setScalar(Math.max(Math.min(smooth(0, .4, at), smooth(path.length, path.length - 4, at)), .01));
  };
  return {
    send() { if (!speed) speed = .4; },
    step(dt) {
      if (!speed) return;
      speed = Math.min(speed + 6 * dt, MAIL.speed);
      at += speed * dt;
      if (at >= path.length) at = 0;                   // the next letter
      else if (at - speed * dt < begin && at >= begin) { at = begin; speed = 0; }
      put();
    },
    reset() { at = begin; speed = 0; put(); },
  };
}

export function create(ctx) {
  const { place, part, car, play, calm } = ctx, spots = [...place.spots].sort((a, b) => a.id < b.id ? -1 : 1);
  const line = start => spots.filter(({ id }) => id.startsWith(start)).map(({ p }) => p);        // the points of a belt, a way or a tube
  if (!part('press') || !part('ring') || !line('loop_').length) return {};
  const belt = makeBelt(ctx, line('loop_')), { ground } = ctx.stage;
  const bots = [makeBot(part('bot1'), line('bot1_'), false, ground), makeBot(part('bot2'), line('bot2_'), true, ground)];
  const letters = [1, 2, 3].map(i => makeLetter(part(`letter${i}`), [...line(`mail${i}_`), ...line(`mail_out${i}`)]));
  const name = part('letters_redo'), hops = makeSpring({ period: .9, calm: .3 });
  const lamps = name ? place.lamps.filter(({ p }) => p.distanceTo(name.object.position) < SHINE) : [];
  let time = 0, mail = MAIL.pause, next = 0, glow = 0, spun = Infinity;                          // the last one: seconds since the big letters began to turn
  const mailFrom = (name, at) => { letters[name.at(-1) - 1].send(); play('cloth', { at, pitch: 1.6 }); };

  return {
    honk(distance) {
      if (distance > 25) return;
      glow = 1;
      hops.push(1.6);
      letters.forEach(letter => letter.send());
      bots.forEach(bot => bot.startle());
      play('chirp', { at: part('bot1').object.position, pitch: 1.2 });
    },
    touch: {
      // They turn around once, and then, as their name says, they do it again.
      letters(_, at) {
        glow = 1;
        hops.push(8);
        play('pop', { at, pitch: .8 });
        if (!calm && spun > AGAIN + TURN) spun = 0;
      },
      letter: mailFrom,
      bot(name, at) { bots[name[3] - 1].startle(2); play('chirp', { at, pitch: 1.2 }); },
      ring: belt.check,
      'store parcel'(name, at) { belt.squeeze(name); play('parcel', { at }); },
    },
    things: [1, 2, 3].map(i => ({ at: line(`mail_out${i}`).at(-1), r: .6, touch: at => mailFrom(`letter${i}`, at) })),
    tick(dt, near) {
      if (isFar(near)) { if (time) for (const one of [belt, ...bots, ...letters]) one.reset(); time = 0; return; }
      const lively = awake(near), goes = !calm && lively > .3;
      time += dt;
      belt.step(dt, calm ? glow > 0 : goes);
      for (const bot of bots) bot.step(dt, goes, car);
      mail -= dt;
      if (goes && mail < 0) { mail = MAIL.pause; letters[next].send(); next = (next + 1) % letters.length; }
      for (const letter of letters) letter.step(dt);
      glow = Math.max(glow - dt / 4, 0);
      const before = spun;
      spun += dt;
      if (before < AGAIN && spun >= AGAIN) { glow = 1; hops.push(8); play('pop', { at: name.object.position, pitch: .95 }); }
      name?.turn('z', 2 * Math.PI * (smooth(0, TURN, spun) + smooth(AGAIN, AGAIN + TURN, spun)));
      name?.move(0, Math.max(hops.step(dt, 0), 0) * .35, 0);
      for (const lamp of lamps) lamp.level = 1 + 3 * smooth(0, .7, glow);
    },
  };
}
