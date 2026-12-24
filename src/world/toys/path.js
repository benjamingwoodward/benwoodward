// The way that the car has taken, so that something can follow it: ducklings, a soapbox car on a rope, a small robot. When the car reverses, they roll back on the same way.
const STEP = .12;                                      // meters between two points
const MOST = 520;                                      // points, that is a good sixty meters
const KEYS = ['x', 'y', 'z', 'yaw', 'pitch', 'roll'];
const TAIL = 2.75, GAP = .6;                           // meters from the middle of the car to the back of its spare wheel and a bit more, and between two that follow it
const between = (a, b, t) => a + (b - a) * t, turn = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

/** car, ground: see ../drive.js and ../ground.js. */
export function makePath({ car, ground }) {
  let points = [], cuts = NaN;                         // the newest one comes last
  const parade = [];                                   // whoever follows the car, one behind the other

  /** Nobody has seen how the car got here. Then it came straight, on the ground. */
  function begin() {
    cuts = car.cuts;
    points = Array.from({ length: MOST }, (_, i) => {
      const far = (MOST - i) * STEP, x = car.x + Math.sin(car.yaw) * far, z = car.z + Math.cos(car.yaw) * far;
      return { x, y: ground.height(x, z), z, yaw: car.yaw, pitch: 0, roll: 0 };
    });
  }

  return {
    /**
     * Somebody wants to follow the car, `long` meters long, and stands in line behind the others who do. Returns { meters, leave() }: how far behind the middle of the car its own middle
     * belongs right now, for `behind`. When somebody in front leaves, that gets less, softly.
     */
    follow(long) {
      const one = { long, meters: TAIL + long / 2 + parade.reduce((sum, other) => sum + other.long + GAP, 0), leave() { const i = parade.indexOf(one); if (i >= 0) parade.splice(i, 1); } };
      parade.push(one);
      return one;
    },
    /** Call once per frame, after the car has moved. */
    update(dt) {
      let from = TAIL * (car.size ?? 1);
      for (const one of parade) { one.meters += (from + one.long / 2 - one.meters) * (1 - Math.exp(-2.5 * dt)); from += one.long + GAP; }
      if (car.cuts !== cuts) return begin();
      for (let last = points.at(-1), before = points.at(-2); points.length > 2 && Math.hypot(car.x - before.x, car.y - before.y, car.z - before.z) < Math.hypot(last.x - before.x, last.y - before.y, last.z - before.z); [last, before] = [points.at(-1), points.at(-2)]) points.pop();
      const last = points.at(-1), far = Math.hypot(car.x - last.x, car.y - last.y, car.z - last.z);
      if (far < STEP) return;
      points.push(Object.fromEntries(KEYS.map(key => [key, car[key]])));
      if (points.length > MOST) points.shift();
    },
    /** Where the middle of the car was so many meters ago along its way: { x, y, z, yaw, pitch, roll }. Up to sixty. Writes into `out`. */
    behind(meters, out = {}) {
      let b = car, left = meters;
      for (let i = points.length - 1; i >= 0; i--) {
        const a = points[i], long = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
        if (left <= long && long > 0) {
          const t = left / long;
          for (const key of ['x', 'y', 'z', 'pitch', 'roll']) out[key] = between(b[key], a[key], t);
          out.yaw = b.yaw + turn(a.yaw - b.yaw) * t;
          return out;
        }
        left -= long;
        b = a;
      }
      return Object.assign(out, Object.fromEntries(KEYS.map(key => [key, b[key]])));
    },
  };
}
