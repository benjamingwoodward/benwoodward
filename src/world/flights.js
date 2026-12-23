// Where the camera flies: down to the car, and over the island to another place. chase.js does the flying.

/** A point behind a car, `back` meters away and `up` meters above it. */
const behind = ({ x, y, z, yaw }, back, up) => [x + Math.sin(yaw) * back, y + up, z + Math.cos(yaw) * back];

/** What a camera sees right now, as the first shot of a flight. */
export function shotOf({ position, matrixWorld: { elements: m }, fov }) {
  const ahead = 30;
  return { at: position.toArray(), look: [position.x - m[8] * ahead, position.y - m[9] * ahead, position.z - m[10] * ahead], lens: fov };
}

/** From high above down to the car: in a wide bow, so that it arrives from behind. */
export const down = (from, car) => ({ seconds: 4.8, shots: [from, { at: behind(car, 46, 19), look: [car.x, car.y + 2, car.z], lens: 38 }] });

/** Up from here, across the island, and down to where the car is now. */
export function across(from, car) {
  const [x, y, z] = from.at, far = Math.hypot(car.x - x, car.z - z);
  return {
    seconds: 2.6 + far * .014,
    shots: [
      from,
      { at: [(x + car.x) / 2, Math.max(y, car.y) + 12 + far * .3, (z + car.z) / 2], look: [car.x, car.y, car.z], lens: 42 },
      { at: behind(car, 24, 9), look: [car.x, car.y + 1.5, car.z], lens: 42 },
    ],
  };
}
