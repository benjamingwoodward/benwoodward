// How the island is seen from the air when the visit begins. The line drawing (scripts/draw-island.mjs), the map and the camera
// (../overview.js) all use it, so the drawing lies exactly on the island when one gives way to the other.

export const AWAY = 250;                               // meters from the eye to the point that it looks at
export const START = -.55;                             // where the eye is at the beginning, counted from south toward east
const BEFORE = 15, MIDDLE = 5;                         // that point lies a little before the middle of the island, so that the island fills the picture evenly

/**
 * tilt: how far the eye looks down. On upright screens it stands higher, so that the island fills more of them.
 * wide, high: what has to be in the picture, in meters around the point that the eye looks at.
 */
export const VIEWS = {
  wide: { tilt: 27 * Math.PI / 180, wide: 156, high: 76 },
  tall: { tilt: 45 * Math.PI / 180, wide: 144, high: 108 },
};

/** The point that the eye looks at, and its directions: to the right, up and ahead. */
export function eyeOf({ tilt }, angle = START) {
  const s = Math.sin(angle), c = Math.cos(angle), flat = Math.cos(tilt), down = Math.sin(tilt);
  return { look: [s * BEFORE, MIDDLE, c * BEFORE], right: [c, 0, -s], up: [-s * down, flat, -c * down], ahead: [-s * flat, -down, -c * flat] };
}

/** Where a point of the island appears on paper: meters to the right and down from the middle of the picture. The third number is how far away it is. */
export function onPaper([x, y, z], view, angle = START) {
  const { look, right, up, ahead } = eyeOf(view, angle), p = [x - look[0], y - look[1], z - look[2]], along = way => p[0] * way[0] + p[1] * way[1] + p[2] * way[2];
  const far = AWAY + along(ahead), k = AWAY / far;
  return [along(right) * k, -along(up) * k, far];
}
