// Small machines that make things move like things.
import * as T from 'three';

const STEP = 1 / 60;                                   // seconds

/** 0 up to `from`, 1 after `to`, and a soft way between them. */
export function smooth(from, to, value) {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
}

/** An angle the short way around, so between half a turn to the right and half a turn to the left. */
export const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;
/** Not further than `most` to either side. */
export const within = (value, most) => Math.min(Math.max(value, -most), most);

/** Something that hangs and swings: a bell, a sign, a flag. period: seconds for one swing. calm: how soon it comes to rest. */
export function makeSwing({ period = 1.6, calm = .35 } = {}) {
  const pull = (2 * Math.PI / period) ** 2;
  let angle = 0, speed = 0;
  return {
    get angle() { return angle; },
    get speed() { return speed; },
    /** A push, in radians per second. */
    push(more) { speed += more; },
    /** Moves on by dt seconds and returns the angle. */
    step(dt) {
      speed += (-pull * angle - 2 * calm * speed) * dt;
      angle += speed * dt;
      return angle;
    },
  };
}

/**
 * Something with weight that goes where it is told: it starts softly, goes a little too far, and settles.
 * period: seconds for one swing if nothing held it back. calm: how well it is held, 1 lets it arrive without going too far. at: where it begins
 */
export function makeSpring({ period = 1.2, calm = .7, at = 0 } = {}) {
  const rate = 2 * Math.PI / period;
  let value = at, speed = 0;
  return {
    get value() { return value; },
    get speed() { return speed; },
    /** A push, in units per second. */
    push(more) { speed += more; },
    /** Puts it somewhere at once, and lets it rest there. */
    set(to) { value = to; speed = 0; },
    /** Moves on by dt seconds toward the goal and returns where it is now. */
    step(dt, goal) {
      for (let left = dt; left > 0; left -= STEP) {    // slow devices draw few pictures, and a stiff spring would shoot past its goal in one long step
        const t = Math.min(left, STEP);
        speed += ((goal - value) * rate - 2 * calm * speed) * rate * t;
        value += speed * t;
      }
      return value;
    },
  };
}

/**
 * How lively a place is: 0 from 25 meters away on, 1 when the car is there. near: see index.js. Weak devices show a place from there on
 * as one mesh that stands still (afar.js), so everything begins at rest and swells from there.
 */
export const awake = near => smooth(.52, .75, near);
/** From this distance on nobody sees any difference, and everything may go back to where it rests. */
export const isFar = near => near < .14;

/** A small jump, for whoever gets a fright. */
export function makeJump() {
  let up = 0, speed = 0;
  return {
    /** How high it is, in meters. */
    get up() { return up; },
    /** fast: meters per second. */
    go(fast = 2.6) { if (!up) speed = fast; },
    /** Moves on by dt seconds and returns how high it is. */
    step(dt) {
      if (!speed) return 0;
      speed -= 9.8 * dt;
      up = Math.max(up + speed * dt, 0);
      if (!up) speed = 0;
      return up;
    },
  };
}

/** The wind: wanders between -1 and 1 and never repeats itself. time: seconds. Things in different places get a different phase. */
export const breeze = (time, phase = 0) => .6 * Math.sin(time * .9 + phase) + .4 * Math.sin(time * 2.3 + phase * 1.7);

/** Tells once when the car comes closer to a point than so many meters, and again only after it has been away. */
export function makePassing(car, { x, z }, meters) {
  let close = false;
  return () => {
    const now = Math.hypot(car.x - x, car.z - z) < (close ? meters + 3 : meters), comes = now && !close;
    close = now;
    return comes;
  };
}

const UP = new T.Vector3(0, 1, 0), FRONT = new T.Vector3(0, 0, 1), here = new T.Vector3(), ahead = new T.Vector3();
const tilt = new T.Euler(0, 0, 0, 'YXZ'), rolled = new T.Quaternion();
const AHEAD = .2;                                      // meters, to find out where a line is going

/** Which way a part looks that stands upright, in radians: 0 is north, more is further to the left, as for the car. The front of a model is its own -y. */
export const headingOf = ({ object: { quaternion: { y, w } } }) => 2 * Math.atan2(y, w) + Math.PI;

/**
 * Puts a part somewhere on the island, as if it drove or flew there. Only for parts that do not hang on another one.
 * yaw: where its nose points, see headingOf. pitch lifts the nose, lean tips it to its right. nose: 1 if it goes with its own +y ahead, as things on a belt do.
 */
export function pose({ object }, x, y, z, yaw, pitch = 0, lean = 0, nose = -1) {
  object.position.set(x, y, z);
  object.quaternion.setFromEuler(tilt.set(nose * pitch, nose < 0 ? yaw + Math.PI : yaw, -nose * lean));
}

/** A line through points for things that travel: a belt, a tube, a track. closed: it leads back to its beginning. nose: see pose. */
export function makePath(points, { closed = false, nose = -1 } = {}) {
  const curve = new T.CatmullRomCurve3(points, closed), length = curve.getLength();
  const at = (meters, out) => curve.getPointAt(closed ? (meters / length % 1 + 1) % 1 : Math.min(Math.max(meters / length, 0), 1), out);
  return {
    length, at,
    /** Puts a part on the line, so many meters from its beginning, looking along it. */
    carry(part, meters, lean = 0) {
      ahead.subVectors(at(meters + AHEAD, ahead), at(meters - AHEAD, here));
      at(meters, here);
      pose(part, here.x, here.y, here.z, Math.atan2(-ahead.x, -ahead.z), Math.atan2(ahead.y, Math.hypot(ahead.x, ahead.z)), lean, nose);
    },
    /** How many meters from its beginning the line comes closest to a point. */
    find(point) {
      let best = 0;
      for (let meters = 0, least = Infinity; meters < length; meters += .02) {
        const away = at(meters, here).distanceToSquared(point);
        if (away < least) { least = away; best = meters; }
      }
      return best;
    },
  };
}

/** Something that goes around and comes home again. It sets off softly, and when it is no longer wanted, it goes on until it is back. seconds: for one round. */
export function makeRound(seconds, { soft = 2.5 } = {}) {
  const full = 1 / seconds, pull = full / soft;
  let at = 0, speed = 0;
  return {
    /** Share of the round, 0 at home. */
    get at() { return at; },
    /** 0 at rest, 1 at full speed. */
    get pace() { return speed / full; },
    /** Moves on by dt seconds. going: whether it is wanted. Returns `at`. */
    step(dt, going) {
      if (!going && at === 0) return 0;
      const goal = going ? full : Math.min(full, Math.sqrt(2 * pull * (1 - at)) + full * .02);
      speed += Math.min(Math.max(goal - speed, -2 * pull * dt), pull * dt);
      at += speed * dt;
      if (at < 1) return at;
      if (going || speed > full * .3) return at -= 1;  // too fast to stop here, so once more around
      return at = speed = 0;
    },
    /** Home at once. */
    reset() { at = speed = 0; },
  };
}

/**
 * Lets a part fly circles that begin and end where it rests. wide: the radius in meters. side: 1 goes around to the right, -1 to the left.
 * lean: how far it leans into the bend. lift: how many meters it rises on the far side.
 */
export function makeCircle(part, { wide, seconds, side = 1, lean = 0, lift = 0 }) {
  const { object } = part, home = object.position.clone(), rest = object.quaternion.clone(), heading = headingOf(part), round = makeRound(seconds);
  const cx = home.x + side * wide * Math.cos(heading), cz = home.z - side * wide * Math.sin(heading);
  return {
    step(dt, going) {
      const turned = side * round.step(dt, going) * 2 * Math.PI, yaw = heading - turned;
      object.position.set(cx - side * wide * Math.cos(yaw), home.y + lift * (.5 - .5 * Math.cos(turned)), cz + side * wide * Math.sin(yaw));
      rolled.setFromAxisAngle(FRONT, side * lean * round.pace);
      object.quaternion.setFromAxisAngle(UP, -turned).multiply(rest).multiply(rolled);
    },
    /** Back where it rests, at once. */
    reset() { round.reset(); this.step(0, false); },
  };
}

/** A line through points of the model, to be walked along: its length, and where somebody is after so many meters. */
export function lineOf(points) {
  const list = points.map(([x, y, z]) => new T.Vector3(x, z, -y)), far = [0];
  for (let i = 1; i < list.length; i++) far.push(far[i - 1] + list[i].distanceTo(list[i - 1]));
  return {
    length: far.at(-1),
    at(d, out) {
      let i = 1;
      while (i < list.length - 1 && far[i] < d) i++;
      return out.lerpVectors(list[i - 1], list[i], T.MathUtils.clamp((d - far[i - 1]) / (far[i] - far[i - 1] || 1), 0, 1));
    },
  };
}
/** The angle around the vertical axis of somebody who looks from a to b. */
export const facing = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);
