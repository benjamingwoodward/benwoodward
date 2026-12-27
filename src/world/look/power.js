// The night when the power goes out. Lamplight is baked into whatever it falls on, so no lamp of the island can be switched off by itself. But everything that takes lamplight can ask how far away it is from
// the one light that stays on. Only ../places/hackathon.js ever pulls the plug.
import * as T from 'three';

const NEAR = .9;                                       // meters around the one light where nothing goes out
const DEEP = 11.4, WIDE = 13;                          // so many meters from there into the hall, and to both sides, stand the tables. What glows there without being a lamp is a screen
const SLANTS = .05;                                    // whoever sits farther to the side loses their screen, and gets it back, a moment after the middle of the row
const float = v => v.toFixed(2);

/**
 * uPower: where the one light is, and how much of a cut there is, 0 to 1. uGrid: the way from there into the hall (x, z). uReach: up to so many meters from the light the lamps burn, and so deep into the hall the screens do.
 * uFlamed: color and reach of the small light that somebody carries, see flame in pigment.js.
 */
export const powerUniforms = () => ({ uPower: { value: new T.Vector4() }, uGrid: { value: new T.Vector2(1, 0) }, uReach: { value: new T.Vector2(1e3, 1e3) }, uFlamed: { value: new T.Vector4(...EMBER) } });
export const EMBER = [1, .56, .22, 9];

export const POWER = /* glsl */`
uniform vec4 uPower, uFlamed; uniform vec2 uGrid, uReach;
/* x: how much power the lamps at P have, and with them all lamplight that falls there. y: the same for what only glows, such as a screen. z: how much light the screens throw on P, as long as no lamp burns. */
vec3 power(vec3 P, vec3 N) {
  if (uPower.w <= 0.) return vec3(1., 1., 0.);
  vec3 d = P - uPower.xyz; float far = length(d), deep = dot(d.xz, uGrid), wide = abs(dot(d.xz, vec2(-uGrid.y, uGrid.x))), lamps = step(far, uReach.x);
  bool desks = deep > ${float(NEAR)} && deep < ${float(DEEP)} && wide < ${float(WIDE)};
  float screens = desks ? step(deep + wide * ${float(SLANTS)}, uReach.y) : far < ${float(NEAR)} ? 1. : lamps;
  return vec3(mix(vec2(1.), vec2(lamps, screens), uPower.w), desks ? uPower.w * (1. - lamps) * screens * smoothstep(1.3, .2, abs(d.y + .1)) * smoothstep(-.35, .85, dot(N, normalize(vec3(uGrid.x, .35, uGrid.y)))) : 0.);
}
float power(vec3 P) { return uPower.w > 0. ? mix(1., step(distance(P, uPower.xyz), uReach.x), uPower.w) : 1.; }
`;

/** The same for a lamp that is drawn from here. p: where it hangs. */
export const powerAt = ({ uPower: { value: { x, y, z, w } }, uReach: { value: reach } }, p) => (w > 0 && Math.hypot(p.x - x, p.y - y, p.z - z) > reach.x ? 1 - w : 1);
