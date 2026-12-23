// How the wheels move over the ground, for everything they leave behind. car: see drive.js. i: the wheel, first the two in front, then the two in the back.
const { abs, cos, sin, hypot, min, max } = Math;

/** 0 if a wheel rolls where it points, 1 if it goes straight across. */
export function asideOf(car, i) {
  const turned = car.yaw - (i < 2 ? car.steer : 0);
  return abs(car.vx * cos(turned) - car.vz * sin(turned)) / max(hypot(car.vx, car.vz), .1);
}

/** How much a wheel slides, 0 to 1: because it goes across, because the tail breaks out, or because the brake holds it. */
export function slideOf(car, i) {
  const fast = hypot(car.vx, car.vz), held = car.brake > .9 && fast > 3 ? .9 : 0, tail = i > 1 ? abs(car.slip) * .3 - .3 : 0;
  return max(held, min(asideOf(car, i) * 2.2 - .4, 1), min(tail, 1), 0) * min(fast / 3, 1);
}
