// Where the camera flies: down to the car, and over the island to another place. chase.js does the flying.
//
// The end of a flight is a car, { x, y, z, yaw }, with the camera behind it. Or the view of a place, see endOf: then that is the car, and it looks away from the camera.

/** A point behind a car, `back` meters away and `up` meters above it, or as much farther as the camera hangs behind something larger. */
const behind = ({ x, y, z, yaw, far = 0, high = 0 }, back, up) => [x + Math.sin(yaw) * (back + far), y + up + high, z + Math.cos(yaw) * (back + far)];

const BOOM = 9, HEIGHT = 3.5;                          // meters: so far behind a car and above it the camera hangs

/** The view of a place, one of VISTAS, as the end of a flight. */
export function endOf({ at: [x, y, z], look: [a, b, c] }) {
  return { x: a, y: b, z: c, yaw: Math.atan2(x - a, z - c), far: Math.hypot(x - a, z - c) - BOOM, high: y - b - HEIGHT };
}

/** What a camera sees right now, as the first shot of a flight. */
export function shotOf({ position, matrixWorld: { elements: m }, fov }) {
  const ahead = 30;
  return { at: position.toArray(), look: [position.x - m[8] * ahead, position.y - m[9] * ahead, position.z - m[10] * ahead], lens: fov };
}

const BOW = .5;                                        // of the angle between where somebody comes from and where the flight ends, this much is left at its highest point
const ASTRAY = 1.1;                                    // radians: whoever comes from farther off the way behind the car than this flies around it

// If something stands in its way, a flight sets off first to where the camera looks, or back from there, and comes down more from a side or from higher up.
const LEAVES = [0, 10, -10], CLIMBS = 8;               // meters
const COMES = [[0, 0], [.35, 0], [-.35, 0], [0, 7], [.7, 0], [-.7, 0], [.35, 7], [-.35, 7], [0, 14]];                 // radians to the side, and meters higher

/** From high above down to the car: in a wide bow, so that it arrives from behind. It never passes right over the car, because there the picture would spin. */
export function down(from, car) {
  const { x, y, z, yaw } = car, off = Math.atan2(from.at[0] - x, from.at[2] - z) - yaw, astray = Math.atan2(Math.sin(off), Math.cos(off)), farOff = Math.abs(astray) > ASTRAY;
  const bow = { at: behind({ x, y, z, yaw: yaw + astray / 2 }, 95, 48), look: [x, y, z], lens: 34 };
  const ways = COMES.map(([aside, up]) => [from, ...(farOff ? [bow] : []), { at: behind({ ...car, yaw: yaw + aside }, 46, 19 + up), look: [x, y + 2, z], lens: 38 }]);
  return { seconds: 4.8 + (farOff ? Math.abs(astray) * .4 : 0), ways };
}

/**
 * Up from here, across the island, and down to where the car is now. Whoever comes from another side than the one where the flight ends flies around the car in
 * a bow, and does not pass over it, because there the picture would spin.
 */
export function across(from, car) {
  const { x, y, z, yaw } = car, [fx, fy, fz] = from.at, [lx, , lz] = from.look, dx = fx - x, dz = fz - z, far = Math.hypot(dx, dz), ahead = Math.hypot(lx - fx, lz - fz);
  const off = Math.atan2(dx, dz) - yaw, astray = Math.atan2(Math.sin(off), Math.cos(off)), side = yaw + astray * BOW, out = far / 2 + (car.far ?? 0) * Math.abs(astray) / Math.PI;
  const over = { at: [x + Math.sin(side) * out, Math.max(fy, y) + 12 + far * .3, z + Math.cos(side) * out], look: [x, y, z], lens: 42 };
  const ways = LEAVES.flatMap(first => COMES.map(([aside, up]) => [
    from,
    ...(first ? [{ at: [fx + (lx - fx) / ahead * first, fy + CLIMBS, fz + (lz - fz) / ahead * first], look: [x, y, z], lens: from.lens }] : []),
    over,
    { at: behind({ ...car, yaw: yaw + aside }, 24, 9 + up), look: [x, y + 1.5, z], lens: 42 },
  ]));
  return { seconds: 2.6 + far * .014, ways };
}
