// What makes a camera move softly: a value with a good closer, a way through points, and a turn from one direction to another.

/** A value that moves to its target like a door with a good closer: quick, soft at both ends, never past it. time is about how long it takes. */
export function makeSoft(value = 0) {
  let speed = 0;
  return {
    get value() { return value; },
    get speed() { return speed; },
    set(v) { value = v; speed = 0; },
    /** Counts from somewhere else now. It goes on moving as before. */
    shift(by) { value += by; },
    follow(target, time, dt) {
      const w = 2 / time, x = w * dt, fade = 1 / (1 + x + .48 * x * x + .235 * x * x * x), gap = value - target, step = (speed + w * gap) * dt;
      speed = (speed - w * step) * fade;
      value = target + (gap + step) * fade;
      return value;
    },
    /** Where it will be in so many seconds, if it goes on like that. */
    soon(target, time, seconds) { const w = 2 / time, gap = value - target; return target + (gap + (speed + w * gap) * seconds) * Math.exp(-w * seconds); },
  };
}

/** A soft curve through points. t runs from 0 (first) to 1 (last). */
export function through(points, t) {
  const last = points.length - 1, u = Math.min(Math.max(t, 0), 1) * last, i = Math.min(Math.floor(u), last - 1), f = u - i, p = k => points[Math.min(Math.max(k, 0), last)];
  return points[0].map((_, k) => {
    const a = p(i - 1)[k], b = p(i)[k], c = p(i + 1)[k], d = p(i + 2)[k];
    return b + f * ((c - a) / 2 + f * (a - 2.5 * b + 2 * c - d / 2 + f * ((d - a) / 2 + 1.5 * (b - c))));
  });
}

const directionTo = ([x, y, z], [a, b, c]) => ({ yaw: Math.atan2(a - x, c - z), up: Math.atan2(b - y, Math.hypot(a - x, c - z)) });

/**
 * Turns a camera on the move evenly from what it saw to what it shall see. If only the point that it looks at moved from the one to the other, it would pass close
 * to the camera sometimes, and the picture would spin.
 */
export function makeTurn() {
  let around = 0;                                      // radians. It keeps to its way around, even if the other one gets shorter in the meantime
  return {
    /** A new turn takes the shorter way around. */
    begin() { around = 0; },
    /** before: the view that it comes from, { at, look }. part: how much of the turn to `goal` is over, 0 to 1. Returns the point that a camera at `at` looks at. */
    look(before, at, goal, part) {
      const was = directionTo(before.at, before.look), to = directionTo(at, goal), left = to.yaw - was.yaw - around;
      around += left - Math.round(left / (2 * Math.PI)) * 2 * Math.PI;
      const yaw = was.yaw + around * part, up = was.up + (to.up - was.up) * part, far = Math.hypot(...goal.map((v, k) => v - at[k]));
      return [at[0] + Math.sin(yaw) * Math.cos(up) * far, at[1] + Math.sin(up) * far, at[2] + Math.cos(yaw) * Math.cos(up) * far];
    },
  };
}
