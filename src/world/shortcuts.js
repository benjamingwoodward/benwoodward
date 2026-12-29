import { distance, location as moved } from './route.js';
// Addresses that lead straight to a place, for whoever wants to show it to a friend. /arm sends the browser to /#world/arm, see vercel.json,
// and there the car waits just before it, instead of at the start. /ride is for whoever would rather watch: the car drives all of the way by itself.
// /arctic and the other chapters do the same with the ring of their place.
import { chapters, START } from '../data/chapters.ts';

const BEFORE = 14;                                     // meters before the ring, so that somebody sees where they are and drives the last bit

/**
 * s: how many meters along the road. side: how far to the right of its middle, see road.js. Straight ahead is enough from there.
 * x, z, yaw: a spot beside the road, and which way the car looks there, see drive.js. Then s is the meter of the road whose light shines there.
 */
const originals = {
  ride: { s: START, side: 1.1 },
  laps: { s: 556, side: 1.1 },
  jump: { s: 762, x: -78.25, z: 63.77, yaw: .99 },     // where the lane over the cliff begins
  arm: { s: 160, side: 1.1 },
  lightning: { s: 163, side: 1.1 },
  apart: { s: 150, x: -38.5, z: -120.3, yaw: -Math.PI / 2 },                                    // in the chalk outline, so nobody has to park first
  boat: { s: 34, x: -27.98, z: -134.84, yaw: 1.71 - Math.PI / 2 },                              // on the quay, with nothing but the sea ahead
  bike: { s: 604, side: 1.1 },
};
export const SHORTCUTS = {
  ...Object.fromEntries(Object.entries(originals).map(([name, spot]) => {
    const { s, x, z } = spot;
    const at = { ...spot, s: distance(s) };
    if (x !== undefined) [at.x, , at.z] = moved(s, [x, 0, z]);
    return [name, at];
  })),
  ...Object.fromEntries(chapters.map(({ id, s }) => [id, { s: s - BEFORE, side: 1.1 }])),
};

/** Has somebody sent this address, so that the car drives by itself from the landing on? The button on the first screen says so too, see Page.astro. */
export const rides = () => location.hash === '#world/ride';

/** The spot that the address of the page names, or null. Whoever loads the page again, or comes back to it, finds the car where they have left it. */
export function shortcut() {
  if (/^#world\/(full|short)$/.test(location.hash)) return SHORTCUTS.ride;
  const [navigation] = performance.getEntriesByType('navigation'), name = location.hash.split('/')[1];
  return navigation?.type === 'navigate' && Object.hasOwn(SHORTCUTS, name) ? SHORTCUTS[name] : null;
}
