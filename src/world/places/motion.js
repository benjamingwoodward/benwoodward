// Small machines that make things move like things.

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
