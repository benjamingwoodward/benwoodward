// How far back everything is that has no real distance: the open sea where it meets the sky, the northern lights, the stars, and the sky itself.
// The numbers are depths as the graphics card has them in the end, and 1 is the last one. All that really stands on the island is in front of them, as far as 760 meters away: see END.

/** Meters from the eye to where the depth ends, for the camera in stage.js. */
export const END = 2100;
export const DEPTH = { sea: .9995, lights: .99955, stars: .99958, sky: .9996 };
/** So many strokes may lie on top of each other in one sky, and so far apart they are. The deepest of them has 290. The sky that goes lies behind the one that comes. */
export const LAYERS = 320, APART = 6e-7;

/**
 * Puts a corner at one of these depths. For vertex shaders. The division is done here, because every graphics card rounds it in its own way, and in every picture anew.
 * Strokes that lie on each other would change places then, and the clouds would flicker whenever the camera turns.
 */
export const AT_DEPTH = /* glsl */`vec4 atDepth(vec4 q, float depth) { return vec4(q.xy / max(q.w, .05), depth, 1.); }`;
