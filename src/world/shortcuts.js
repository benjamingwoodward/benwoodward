// Addresses that lead straight to one of the surprises, for whoever wants to show it to a friend. /arm sends the browser to /#world/arm, see vercel.json,
// and there the car waits on the road just before it, instead of at the start.

/**
 * toy: what plays there, see toys/index.js. It is ready before the car can move. s: how many meters along the road. side: how far to the right of its middle, see road.js.
 * Or x, z and yaw, where the car waits beside the road. From each of these spots nobody has to steer: straight ahead is enough.
 */
export const SHORTCUTS = {
  arm: { toy: 'arm', s: 87, side: -2.5 },
  lightning: { toy: 'spark', s: 47, side: -.5 },
  apart: { toy: 'apart', s: 36, x: 43.6, z: 41.2, yaw: .42 },
  boat: { toy: 'boat', s: 72, x: 60.8, z: 17, yaw: -1.84 },
  house: { toy: 'front', s: 131, side: -5 },
  bike: { toy: 'bike', s: 348, side: .8 },
};

/** The spot that the address of the page names, or null. Whoever loads the page again, or comes back to it, finds the car where they have left it. */
export function shortcut() {
  const [navigation] = performance.getEntriesByType('navigation'), name = location.hash.split('/')[1];
  return navigation?.type === 'navigate' && Object.hasOwn(SHORTCUTS, name) ? SHORTCUTS[name] : null;
}
