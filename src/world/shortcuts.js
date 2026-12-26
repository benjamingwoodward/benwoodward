// Addresses that lead straight to a place, for whoever wants to show it to a friend. /arm sends the browser to /#world/arm, see vercel.json,
// and there the car waits on the road just before it, instead of at the start.

/** s: how many meters along the road. side: how far to the right of its middle, see road.js. Straight ahead is enough from there. */
export const SHORTCUTS = {
  arm: { s: 160, side: 1.1 },
  lightning: { s: 160, side: 1.1 },
  apart: { s: 160, side: 1.1 },
  boat: { s: 434, side: 1.1 },
  bike: { s: 557, side: 1.1 },
};

/** The spot that the address of the page names, or null. Whoever loads the page again, or comes back to it, finds the car where they have left it. */
export function shortcut() {
  const [navigation] = performance.getEntriesByType('navigation'), name = location.hash.split('/')[1];
  return navigation?.type === 'navigate' && Object.hasOwn(SHORTCUTS, name) ? SHORTCUTS[name] : null;
}
