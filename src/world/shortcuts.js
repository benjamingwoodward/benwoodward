// Addresses that lead straight to one of the surprises, for whoever wants to show it to a friend. /arm sends the browser to /#world/arm, see vercel.json,
// and there the car waits on the road just before it, instead of at the start.

/** s: how many meters along the road. side: how far to the right of its middle, see road.js. */
export const SHORTCUTS = {
  arm: { s: 87, side: -2.5 },
  bike: { s: 348, side: .8 },
};

/** The spot that the address of the page names, or null. Whoever loads the page again, or comes back to it, finds the car where they have left it. */
export function shortcut() {
  const [navigation] = performance.getEntriesByType('navigation');
  return navigation?.type === 'navigate' && SHORTCUTS[location.hash.split('/')[1]] || null;
}
