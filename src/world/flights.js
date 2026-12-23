// Where the camera flies: down to the car, and over the island to another place. chase.js does the flying.

/** A point behind a car, `back` meters away and `up` meters above it. */
const behind = ({ x, y, z, yaw }, back, up) => [x + Math.sin(yaw) * back, y + up, z + Math.cos(yaw) * back];

/** What a camera sees right now, as the first shot of a flight. */
export function shotOf({ position, matrixWorld: { elements: m }, fov }) {
  const ahead = 30;
  return { at: position.toArray(), look: [position.x - m[8] * ahead, position.y - m[9] * ahead, position.z - m[10] * ahead], lens: fov };
}

const ASTRAY = 1.1;                                    // radians: whoever comes from farther off the way behind the car than this flies around it

/** From high above down to the car: in a wide bow, so that it arrives from behind. It never passes right over the car, because there the picture would spin. */
export function down(from, car) {
  const { x, y, z, yaw } = car, off = Math.atan2(from.at[0] - x, from.at[2] - z) - yaw, astray = Math.atan2(Math.sin(off), Math.cos(off));
  const shots = [from, { at: behind(car, 46, 19), look: [x, y + 2, z], lens: 38 }];
  if (Math.abs(astray) < ASTRAY) return { seconds: 4.8, shots };
  shots.splice(1, 0, { at: behind({ x, y, z, yaw: yaw + astray / 2 }, 95, 48), look: [x, y, z], lens: 34 });
  return { seconds: 4.8 + Math.abs(astray) * .4, shots };
}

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
