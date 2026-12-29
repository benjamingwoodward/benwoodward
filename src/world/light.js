// The light along the road. Every part of the story has its own season and time of day, and the road leads from one to the next.
//
// Nothing here cuts. While you drive, the light follows the road. When you jump, it takes about two seconds to get there.
// If the sun would have to run across the sky, a cloud passes instead: it fades out, moves, and comes back.
// The shadows of a new sun take a while to draw, see shadow.js. Until they are there the old sun goes on shining, so no place is left without light.
import * as T from 'three';

/**
 * The lights that a look may choose from. It says where on the road each of them rests: `at`, a stretch in meters. Between two stretches the lights blend.
 * sun: where the direct light comes from, as an angle from east toward north and a height, both in degrees. moon: it is the moon.
 * Colors come with a strength. sunC: the sun or moon itself. up, low, ground: light from the sky on faces that look up, sideways
 * and down. zenith, horizon, haze: the sky. fog: how soon things fade into the haze. lamp: lamps and windows. beams: the headlights.
 * The rest is weather, from 0 to 1.
 *
 * A look may add more to them. Everything that is not in SPECIAL goes to the uniform of the same name (haze to uHaze).
 */
export const LIGHTS = [
  { name: 'spring dawn', sun: [-36, 8], sunC: ['#ffb48c', 1.9], up: ['#7f97dc', .50], low: ['#d9b4c4', .42], ground: ['#8d8478', .28],
    zenith: ['#4a68b6', .58], horizon: ['#ffc7a6', .95], haze: ['#cbb4cc', .62], fog: .0040, lamp: .8, beams: .35, petals: .2 },
  { name: 'spring morning', sun: [-30, 32], sunC: ['#ffe8c4', 1.85], up: ['#93b9f0', .56], low: ['#c9d8d4', .44], ground: ['#9c9a6c', .28],
    zenith: ['#3a80d2', .62], horizon: ['#d9e8ec', .88], haze: ['#c4d9e2', .72], fog: .0022, lamp: .25, petals: .55 },
  { name: 'summer morning', sun: [-14, 22], sunC: ['#ffcf86', 2.35], up: ['#8db0ea', .55], low: ['#e0caa0', .46], ground: ['#a8965e', .31],
    zenith: ['#3d84cc', .62], horizon: ['#ffe9b8', .95], haze: ['#e0d6b4', .68], fog: .0027, lamp: .3 },
  { name: 'summer afternoon', sun: [-40, 40], sunC: ['#ffdfa8', 2.2], up: ['#7fb0ee', .60], low: ['#d8d0b8', .46], ground: ['#a8a070', .30],
    zenith: ['#2f7ecb', .66], horizon: ['#f2ead2', .90], haze: ['#d0dcdc', .70], fog: .0020, lamp: .25 },
  { name: 'autumn evening', sun: [104, 13], sunC: ['#ff9f52', 2.6], up: ['#7e92d6', .50], low: ['#dca98c', .44], ground: ['#9c7c58', .30],
    zenith: ['#41609f', .58], horizon: ['#ffc27c', .98], haze: ['#dda98e', .58], fog: .0032, lamp: .9, leaves: .7 },
  { name: 'low winter sun', sun: [205, 9], sunC: ['#ffd3a2', 2.0], up: ['#86a4dc', .58], low: ['#b9bfd6', .46], ground: ['#a9b4d0', .34],
    zenith: ['#5a86c4', .62], horizon: ['#ffe2c0', .95], haze: ['#c6cbdc', .72], fog: .0055, lamp: .8, snow: .35 },
  { name: 'winter sunset', sun: [196, 5], sunC: ['#ff8046', 1.9], up: ['#5a78d0', .56], low: ['#a78cc0', .42], ground: ['#7a7cb4', .28],
    zenith: ['#2a4288', .58], horizon: ['#ff9a70', .92], haze: ['#a487b6', .50], fog: .0046, lamp: 1.35, beams: .5, snow: .15 },
  { name: 'blue hour', moon: true, sun: [120, 34], sunC: ['#7f96e0', .16], up: ['#4668c8', .52], low: ['#5a68b4', .38], ground: ['#46589c', .26],
    zenith: ['#14296a', .60], horizon: ['#c08296', .55], haze: ['#5c66a8', .42], fog: .0050, lamp: 1.6, beams: 1, stars: .35, snow: .2 },
  { name: 'winter night', moon: true, sun: [120, 34], sunC: ['#9db6f4', .42], up: ['#3f5ca8', .37], low: ['#31467f', .28], ground: ['#2c3a62', .20],
    zenith: ['#080f2a', .80], horizon: ['#24406e', .50], haze: ['#1d2c58', .42], fog: .0052, lamp: 1.45, beams: 1, stars: .8, snow: .45, aurora: .3 },
  { name: 'northern lights', moon: true, sun: [130, 36], sunC: ['#a4c4f0', .46], up: ['#3d68a8', .38], low: ['#2f4f80', .28], ground: ['#2c3f62', .20],
    zenith: ['#07102c', .80], horizon: ['#1f4a6a', .50], haze: ['#1a3558', .42], fog: .0046, lamp: 1.4, beams: 1, stars: 1, snow: .1, aurora: 1 },
  { name: 'first thaw', moon: true, sun: [140, 40], sunC: ['#a9c8f0', .52], up: ['#3a66a4', .38], low: ['#2f5a78', .29], ground: ['#2a4258', .20],
    zenith: ['#06142e', .80], horizon: ['#1f4c68', .50], haze: ['#1c3f5c', .42], fog: .0060, lamp: 1.3, beams: 1, stars: 1, aurora: .45 },
  { name: 'deep blue night', moon: true, sun: [150, 38], sunC: ['#a0b0ff', .46], up: ['#3c50b0', .38], low: ['#3a4490', .28], ground: ['#30386c', .20],
    zenith: ['#0a0e34', .80], horizon: ['#2c3c80', .50], haze: ['#232c64', .42], fog: .0044, lamp: 1.5, beams: 1, stars: 1, leaves: .15 },
  { name: 'sunrise', sun: [52, 5], sunC: ['#ffb27c', 2.0], up: ['#7c8edc', .52], low: ['#e0a9b4', .44], ground: ['#8c88a8', .30],
    zenith: ['#3e5cae', .60], horizon: ['#ffbf92', 1], haze: ['#d8a8b4', .60], fog: .0030, lamp: 1, beams: .3, stars: .12 },
  { name: 'first sun', sun: [-28, 9], sunC: ['#ff9e7c', 1.7], up: ['#7d95e4', .56], low: ['#c0a4cc', .45], ground: ['#9a9cc8', .33],
    zenith: ['#4468b4', .60], horizon: ['#ffc6a8', .95], haze: ['#cfb0c8', .60], fog: .0030, lamp: .8, beams: .4, stars: .1, snow: .06 },
];

const SPECIAL = ['name', 'at', 'sun', 'moon', 'turn', 'kind', 'made'];
const SETTLE = .7;                                     // seconds until two thirds of the way to a new light are done
const CLOUD = .8;                                      // seconds a cloud needs to cover the sun
const EARLY = .15;                                     // so far on the way to the next light the cloud comes. Then the sun is hidden about half way
const FAR = 35 * Math.PI / 180;                        // the sun does not travel further than this. A cloud passes instead
const STEP = 22.5 * Math.PI / 180;                     // while the sun turns along the road, its shadows follow in steps of this size

const smooth = t => t * t * (3 - 2 * t), unsmooth = v => .5 - Math.sin(Math.asin(1 - 2 * v) / 3);
const clamp = v => Math.min(Math.max(v, 0), 1);

/** A direction from an angle (from east toward north) and a height in degrees. */
export function toward(angle, height) {
  const a = angle * Math.PI / 180, h = height * Math.PI / 180;
  return new T.Vector3(Math.cos(a) * Math.cos(h), Math.sin(h), -Math.sin(a) * Math.cos(h));
}

/** A value from the table as plain numbers. It may be a number, a color with its strength, a color as three numbers, or a list of colors. */
function numbersOf(value) {
  if (typeof value === 'number') return [value];
  if (value.isVector3) return value.toArray();
  if (typeof value[0] === 'string') return new T.Color(value[0]).multiplyScalar(value[1] ?? 1).toArray();
  return value.flatMap(part => (typeof part === 'number' ? part : numbersOf(part)));
}

/** The place in the shaders where a value goes: a function that takes it from a row of numbers, starting at i. */
function goalOf(U, key, value) {
  const name = `u${key[0].toUpperCase()}${key.slice(1)}`, { length } = numbersOf(value), many = length > 3;
  U[name] ??= { value: length === 1 ? 0 : many ? Array.from({ length: length / 3 }, () => new T.Vector3()) : new T.Vector3() };
  const uniform = U[name];
  if (length === 1) return (row, i) => { uniform.value = row[i]; };
  if (many) return (row, i) => uniform.value.forEach((color, k) => color.fromArray(row, i + k * 3));
  return (row, i) => uniform.value.fromArray(row, i);
}

/**
 * U: the uniforms of the stage. lights: the list of a look, in the order of the road.
 * air: one more light, without `at`, for the island seen from the air. What it does not have stays as on the road.
 * morning: the same for the end of the drive, when the camera has risen from the summit.
 * Every light becomes one row of numbers, so that blending is one loop.
 */
export function makeLight(U, lights, air = null, morning = air) {
  const examples = Object.assign({}, ...lights, air, morning), columns = Object.keys(examples).filter(key => !SPECIAL.includes(key));
  const empty = key => numbersOf(examples[key]).fill(0), goals = columns.map(key => ({ to: goalOf(U, key, examples[key]), length: empty(key).length }));
  const rowOf = (light, without) => new Float32Array(columns.flatMap(key => (light[key] === undefined ? without(key) : numbersOf(light[key]))));
  const keys = lights.map(light => ({ from: light.at[0], to: light.at[1], moon: !!light.moon, sun: toward(...light.sun), row: rowOf(light, empty) }));
  const [above, after] = [air, morning].map(light => light && { sun: toward(...light.sun), row: rowOf(light, key => empty(key).fill(NaN)) });
  const goal = new Float32Array(keys[0].row.length), now = new Float32Array(goal.length), goalSun = new T.Vector3(), turned = new T.Vector3(), sun = U.uSun.value;
  let clear = 1;                                       // 1: the sun shines, 0: it is behind a cloud

  // does the sun turn from the light before to this one, or does a cloud pass?
  keys.forEach((b, i) => { const a = keys[i - 1]; b.turns = !!a && a.moon === b.moon && a.sun.angleTo(b.sun) < FAR * 1.5; });

  /** All suns along the road that get shadows, in order. Where the sun turns there may be one on the way. from: the road meter where the shadows of this one take over. */
  const suns = keys.flatMap((b, i) => {
    const a = keys[i - 1];
    if (!b.turns) return { from: a ? a.to + (b.from - a.to) * EARLY : 0, sun: b.sun };
    const steps = Math.ceil(a.sun.angleTo(b.sun) / STEP);
    return Array.from({ length: steps }, (_, k) => ({
      from: a.to + (b.from - a.to) * unsmooth((k + .5) / steps),
      sun: a.sun.clone().lerp(b.sun, (k + 1) / steps).normalize(),
    }));
  });
  const next = [suns[0].sun, suns[0].sun];             // the sun whose shadows belong here, and the one that comes after it
  /** The number of the sun whose shadows belong to road meter s. */
  const sunAt = s => { let n = 0; while (suns[n + 1]?.from <= s) n++; return n; };

  /** Works out which light belongs to road meter s, seen from the road (high = 0) or from the air (1). ended: the drive is over. */
  const aim = (s, high, ended) => {
    const over = ended ? after : above;
    let i = keys.findIndex(key => s <= key.to);
    const n = sunAt(s);
    if (i < 0) i = keys.length - 1;
    const b = keys[i], a = keys[i - 1] ?? b, way = s >= b.from || a === b ? 1 : (s - a.to) / (b.from - a.to), t = smooth(clamp(way));
    for (let k = 0; k < goal.length; k++) goal[k] = a.row[k] + (b.row[k] - a.row[k]) * t;
    if (b.turns) goalSun.lerpVectors(a.sun, b.sun, t).normalize(); else goalSun.copy(way < EARLY ? a.sun : b.sun);
    next[0] = suns[n].sun;
    next[1] = (suns[n + 1] ?? after ?? suns[n]).sun;                              // from the end of the road the camera rises
    if (!over || !high) return;
    for (let k = 0; k < goal.length; k++) if (!Number.isNaN(over.row[k])) goal[k] += (over.row[k] - goal[k]) * high;
    // A low crane shot may just graze the 30 m edge of the aerial blend.
    // Keep the local shadows until the overhead light is dominant, or
    // a few centimetres of rise can send the sun across the entire sky.
    if (!ended && high < .5) return;
    if (goalSun.angleTo(over.sun) < FAR) goalSun.lerp(over.sun, high).normalize(); else goalSun.copy(over.sun);
    next[1] = next[0];                                                            // and from up here it can only go down to the car
    next[0] = over.sun;
  };

  /** Hands the light over to the shaders. */
  const show = () => {
    let i = 0;
    for (const { to, length } of goals) { to(now, i); i += length; }
    U.uSunC.value.multiplyScalar(clear);
  };

  return {
    /** Whose shadows are needed: those of the present sun, and those of the one that comes next. */
    next,
    /**
     * Call once per frame. s: where the car is. shadows: they say how far the sun may go, see shadow.js. high: 0 on the road, 1 in the air. ended: the drive is over.
     * soon: the road meter whose light comes next, if it is not simply the one further along the road.
     */
    update(dt, s, shadows, high = 0, ended = false, soon) {
      aim(s, high, ended);
      if (soon !== undefined) next[1] = suns[sunAt(soon)].sun;
      const k = 1 - Math.exp(-dt / SETTLE), step = dt / CLOUD, far = sun.angleTo(goalSun) > FAR, cloud = far && shadows.fit(goalSun);
      for (let i = 0; i < now.length; i++) now[i] += (goal[i] - now[i]) * k;
      clear += Math.min(Math.max((cloud ? 0 : 1) - clear, -step), step);
      if (cloud && clear < .01) sun.copy(goalSun);
      if (!far && shadows.fit(turned.copy(sun).lerp(goalSun, k).normalize())) sun.copy(turned);
      show();
    },
    /** This light at once, for the first picture. */
    cut(s, high = 0, ended = false) { aim(s, high, ended); now.set(goal); sun.copy(goalSun); clear = 1; show(); },
  };
}
