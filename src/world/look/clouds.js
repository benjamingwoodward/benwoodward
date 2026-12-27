// What skies are made of: a ground of large strokes, and on it banks, heaps and streaks of cloud, rings of light and rays. skies.js puts them together.
// Angles are in degrees: az around the horizon from east (0) over south (90), el up from the horizon.
import { LAYERS } from './beyond.js';
import { BRUSH } from './materials.js';
import { mixed, shade, toLab, toRGB } from './mixing.js';

const RAD = Math.PI / 180, { long, loaded, soft, dry, dab } = BRUSH;
const WIDEST = 2.1;                                    // degrees. No stroke may be wider than 5 percent of the picture's height
const STEPS = [-.6, 3.7, 8.6, 16.6, 34];               // how high up the first five colors of a palette are

export const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How far it is from one direction to another: positive to the right. */
export const aside = (az, from) => ((az - from) % 360 + 540) % 360 - 180;

/** Random numbers that are the same every time. */
function dice(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }

/**
 * Puts the strokes of a sheet in the order in which the graphics card likes them best: the last one first. Whatever lies under others completely
 * is left out, nobody misses it. But a stroke that comes late hides nothing. Also writes down how many strokes lie on each one, as a multiple of 32 on top of the number of its brush.
 */
function stack(spots, ways) {
  const FINE = .4 * RAD, LOW = -3 * RAD, WIDE = 900, HIGH = 116, covered = new Uint8Array(WIDE * HIGH), height = new Uint16Array(WIDE * HIGH), list = [];
  for (let i = spots.length - 4; i >= 0; i -= 4) {
    const [az, el, length, width] = spots.slice(i, i + 4), [turn, brush, dryness] = ways.slice(i, i + 3), late = dryness >= 1,
      kind = brush - brush % 4, c = Math.cos(turn), s = Math.sin(turn), round = 1 / Math.cos(el);
    const along = Math.max(2, Math.ceil(length / FINE * 1.3)), across = Math.max(2, Math.ceil(width / FINE * 1.3)), closed = kind === dry ? 0 : kind === long ? .55 : .84, all = [], full = [];
    // only what lies well inside is really covered, and a thin stroke hides nothing
    const rim = .6 * FINE, inside = Math.min(.38, .5 - rim / width), begin = Math.max(.07, rim / length);
    let open = 0, over = 0;
    for (let a = 0; a < along; a++) for (let b = 0; b < across; b++) {
      const u = (a + .5) / along, v = (b + .5) / across - .5, x = (u - .5) * length, y = v * width;
      const column = ((Math.round((az + (x * c - y * s) * round) / FINE) % WIDE) + WIDE) % WIDE, row = Math.round((el + x * s + y * c - LOW) / FINE), k = row * WIDE + column;
      if (row < 0 || row >= HIGH) continue;
      if (!covered[k]) open++;
      over = Math.max(over, height[k]);
      all.push(k);
      if (!late && u > begin && u < closed && Math.abs(v) < inside) full.push(k);
    }
    if (open / (along * across) < .04) continue;
    for (const k of all) height[k] = Math.min(over + 1, LAYERS - 1);
    for (const k of full) covered[k] = 1;
    ways[i + 1] += 32 * over;
    list.push(i);
  }
  return list;
}

/** An empty sheet. colors: seven of them, from the horizon up, then a cloud in the light and in the shade. */
export function makeSheet(colors, seed) {
  const random = dice(seed), spread = () => random() + random() - 1, spots = [], ways = [], tints = [], palette = colors.map(toLab);
  /** The plain color of the sky at some height. */
  const ramp = el => { let i = 0; while (i < 3 && el > STEPS[i + 1]) i++; return mixed(palette[i], palette[i + 1], smooth(STEPS[i], STEPS[i + 1], el)); };
  return {
    random, palette, ramp,
    /** A random number from -1 to 1, mostly small. */
    spread,
    /** The color that lies on the sheet at a place, before there are clouds. */
    sky: (az, el) => ramp(el),
    /**
     * One stroke. length and width in degrees. turn: 0 is level, 90 is upright. dryness: how early the paint runs out. loose: how much neighbors differ.
     * power: more than 1 makes it shine. late: it comes only when all of the sea is painted, see sky.js.
     */
    stroke(az, el, length, width, turn, brush, color, { dryness = .30, loose = 1, power = 1, late = false } = {}) {
      const near = shade(color, 1 + (random() - .5) * .05 * loose, (random() - .5) * .10 * loose);
      spots.push(az * RAD, el * RAD, length * RAD, Math.min(width, WIDEST) * RAD);
      ways.push(turn * RAD, brush + Math.floor(random() * 4), dryness + .22 * random() + (late ? 1 : 0), random());
      tints.push(...toRGB(near), Math.round(64 * power));
    },
    done() {
      const list = stack(spots, ways), pick = numbers => list.flatMap(i => numbers.slice(i, i + 4));
      return { spots: new Float32Array(pick(spots)), ways: new Float32Array(pick(ways)), tints: new Uint8Array(pick(tints)) };
    },
  };
}

/**
 * The ground of a sky. way(az, el): which way the strokes run. wild: how much they differ, in degrees. size: length of the largest strokes, in degrees.
 * calm: more than 1 brings the colors closer together. glow: { az, el, reach, much, color } warms a part of the sky. rest: { az, el, reach }, where the eye finds nothing at all.
 */
export function wash(sheet, { way = () => 0, wild = 5, size = 17, calm = 1.6, glow = null, rest = null, top = 40 }) {
  const { random, spread, stroke, ramp } = sheet, full = 17 / size;
  if (glow) sheet.sky = (az, el) => mixed(ramp(el), glow.color, glow.much * Math.exp(-((aside(az, glow.az) / glow.reach) ** 2) - (((el - glow.el) / glow.reach * 1.6) ** 2)));
  // a first thin coat, so that no paper shows
  for (let i = 0; i < 520; i++) {
    const az = i * 360 * .618 % 360, el = -1 + (top + 1) * i / 520;
    stroke(az, el, 19, 2.1, spread() * 8, soft, sheet.sky(az, el), { loose: .4, dryness: .1 });
  }
  for (const [count, length, width, high] of [[900 * full, size, 2.1, top], [1500 * full, size * .65, 1.5, top * .8], [800, size * .4, .95, top * .6]]) for (let i = 0; i < count; i++) {
    const az = (i + random()) / count * 360 * 7.3 % 360, el = -1.2 + (high + 1.2) * random() ** 1.25, kind = random(),
      still = rest ? Math.exp(-((aside(az, rest.az) / rest.reach) ** 2) - (((el - rest.el) / rest.reach * 2) ** 2)) : 0, own = 1 / calm * (1 - .85 * still);
    stroke(az, el, length * (.6 + .8 * random()), width * (.75 + .4 * random()), way(az, el) + spread() * wild,
      kind < .72 + .2 * still ? soft : kind < .92 ? long : loaded, sheet.sky(az, el + spread() * 1.4 * own), { loose: 1.2 * own });
  }
}

/** A long flat bank. Light from a low sun lies on its belly. much: how closed it is. */
export function bank(sheet, { az, el, wide, thick, lit, dark, rise = 0, much = 1, clear = 1 }) {
  const { random, spread, stroke, sky } = sheet, rows = Math.max(2, Math.round(thick / .6)), lumps = [random() * 9, random() * 9];
  for (let row = 0; row < rows; row++) for (let i = 0, count = Math.round(wide / 4.2 * much); i < count; i++) {
    const u = (i + random()) / count * 2 - 1, lump = .62 + .38 * Math.sin(u * 7 + lumps[0]) * Math.sin(u * 3.1 + lumps[1]), thin = Math.sqrt(1 - u * u * .96) * lump, v = row / (rows - 1);
    const x = az + u * wide / 2, y = el + (v - .3) * thick * thin + u * rise + spread() * .12, body = mixed(lit, dark, smooth(.05, .8, v + spread() * .2));
    stroke(x, y, (4 + 8 * random()) * (.45 + .65 * thin), thick / rows * (1.2 + .6 * random()) * (.5 + .6 * thin),
      spread() * 2.5 + Math.atan2(rise * 2, wide) / RAD, random() < .6 ? soft : random() < .6 ? long : dry,
      mixed(sky(x, y), body, clear * (.35 + .65 * clamp(thin * 1.2))), { dryness: .30 + .25 * (1 - thin), loose: .7 });
  }
}

/**
 * A heap: round tops in the light, a flat base in the shade. lit, body, dark: three colors. from: where the light comes from (0 right, 90 above).
 * The strokes follow the round shapes, so that they stand in space.
 */
export function heap(sheet, { az, el, wide, tall, lit, body, dark, from, puffs = 9, lean = 0 }) {
  const { random, spread, stroke, sky } = sheet, balls = [];
  for (let i = 0; i < puffs; i++) {
    const u = (i + .5) / puffs * 2 - 1 + spread() * .10, high = tall * Math.max(1 - Math.abs(u + lean * .3) ** 1.5, .12) * (.72 + .42 * random());
    for (let k = 0, storeys = Math.max(1, Math.round(high / (wide * .13))); k < storeys; k++) {
      const v = (k + .5) / storeys, r = Math.min(wide * .15, high * .62) * (1.15 - .45 * v) * (.70 + .6 * random());
      balls.push({ x: az + (u * wide / 2 + spread() * r * .4) * (1 - .28 * v) + lean * v * wide * .16, y: el + v * high, r, v: v * high / tall });
    }
  }
  balls.sort((a, b) => b.y - a.y);
  const around = ({ x, y, r }, angle, share, length, width, brush, color, options) => {
    const a = angle * RAD, high = y + Math.sin(a) * r * share;
    if (high > el) stroke(x + Math.cos(a) * r * share, high, r * length, r * width, angle + 90 + spread() * 16, brush, color, options);
  };
  for (const ball of balls) {
    const low = mixed(dark, body, smooth(.02, .7, ball.v)), many = Math.max(5, Math.round(ball.r * 5));
    for (let i = 0; i < many; i++) around(ball, random() * 360, .25 + .5 * random(), 1.2, .62, soft, low, { loose: .7 });
    for (let i = 0; i < many * 1.5; i++) {             // the side toward the light, closed and bright at its rim
      const off = spread() * 80, bright = Math.cos(off * RAD) * (.4 + .6 * smooth(0, .5, ball.v));
      around(ball, from + off, .50 + .40 * random(), .90, .40, random() < .5 ? loaded : dab, mixed(low, lit, .2 + .8 * bright), { loose: .6 });
    }
  }
  for (let i = 0; i < wide * 2.2; i++) {               // below, it melts into the haze
    const u = spread() * .88, y = el + random() * .9 - .35, long_ = clamp(wide / 24, .4, 1);
    stroke(az + u * wide / 2, y, (1.6 + 3.6 * random()) * long_, .5 + .5 * random(), spread() * 5, random() < .7 ? soft : dry,
      mixed(sky(az, y), dark, clamp(.75 + (y - el) * .5 - .4 * Math.abs(u), .1, .9)), { loose: .6, dryness: .36 });
  }
}

/** High thin streaks that all run toward one point at the horizon. The closer they are to it, the more they burn: fire, then ember, then ash. */
export function streaks(sheet, { az, count, reach, fire, ember, ash }) {
  const { random, spread, stroke, sky } = sheet;
  for (let j = 0; j < count; j++) {
    const side = j % 2 ? 1 : -1, start = 5 + reach * (j / count) ** 1.15, slope = .05 + .24 * random() ** 1.3;
    const wide = 14 + 26 * random(), thick = .5 + 1.5 * random() ** 1.6, bend = spread() * .7;
    const color = start < reach * .4 ? mixed(fire, ember, start / reach / .4) : mixed(ember, ash, clamp((start - reach * .4) / reach / .5));
    for (let i = 0, n = Math.round(wide / 2.6); i < n; i++) {
      const u = (i + random()) / n, x = start + u * wide, thin = Math.sin(Math.PI * clamp(.06 + u * .9)) ** .8, y = 1 + slope * x + Math.sin(u * 3 + j) * bend + spread() * thick * .4;
      stroke(az + side * x, y, 4 + 8 * random(), thick * (.35 + .75 * thin), side * (Math.atan(slope) / RAD + spread() * 3),
        random() < .55 ? long : random() < .5 ? dry : soft, mixed(sky(az + side * x, y), color, .4 + .6 * thin), { dryness: .30 + .25 * (1 - thin), loose: .9 });
    }
  }
}

/**
 * Light around the sun or the moon: strokes that run around it, fainter with distance. It is no perfect ring: it reaches farther to some sides.
 * disc: size of the light itself, 0 for none.
 */
export function halo(sheet, { az, el, color, reach, much, disc = 0, white = color, count = 420 }) {
  const { random, spread, stroke } = sheet, near = Math.min(reach * .3, 5), turn = random() * 6;
  for (let i = 0; i < 40; i++) {
    const x = az + spread() * near * 1.3, y = el + spread() * near;
    stroke(x, y, near * .7, 2, spread() * 40, soft, mixed(sheet.sky(x, y), color, much * .75), { loose: .3, dryness: .15 });
  }
  for (let i = 0; i < count; i++) {
    const a = random() * 2 * Math.PI, uneven = 1 + .22 * Math.sin(a * 2 + turn) + .16 * Math.sin(a * 5 + turn * 2),
      far = reach * (1 - i / count) * (.75 + .5 * random()) + .4, share = far / (reach * uneven);
    if (share > 1) continue;
    const x = az + Math.cos(a) * far * 1.25, y = el + Math.sin(a) * far * .82, tangent = Math.atan2(Math.cos(a) * .82, -Math.sin(a) * 1.25) / RAD;
    if (y > -.8) stroke(x, y, clamp(far * .7, 1.6, 7) * (.6 + .8 * random()) * (1 - .45 * Math.abs(Math.cos(a))), clamp(far * .2, .5, 1.8),
      tangent + spread() * 26, random() < .7 ? soft : long, mixed(sheet.sky(x, y), color, much * Math.exp(-share * 2.6) * smooth(1, .7, share)), { loose: .6 });
  }
  if (disc) for (let i = 0; i < 9; i++) stroke(az + spread() * disc * .2, el + spread() * disc * .2, disc * 1.9, disc, random() * 180, dab, white, { dryness: .1, loose: .2, power: 1.7 });
}

/**
 * Rays that fan out from the sun: many thin ones, hardly lighter than the sky behind them. No two are equally long or strong.
 * wide, high: how far they reach, in degrees. That is the edge of the picture, and long before it they are quiet. late: they shoot out when all of the sea is painted.
 */
export function rays(sheet, { az, el, light, count, wide, high, much = .4, late = false }) {
  const { random, spread, stroke } = sheet, each = 168 / count;
  for (let j = 0; j < count; j++) {
    const a = (6 + each * (j + .5 + spread() * .7)) * RAD, c = Math.cos(a), s = Math.sin(a), end = (.65 + .35 * random()) / Math.hypot(c / wide, s / high),
      strong = much * (.15 + 1.2 * random() ** 1.6), broad = .6 + .8 * random();
    for (let i = 0, n = Math.round(end * 1.2); i < n; i++) {
      const u = (i + random()) / n, far = 2.4 + (end - 2.4) * u, x = az + c * far, y = el + s * far;
      stroke(x, y, clamp(far * .5, 2, 8), clamp(far * .04, .25, .7) * broad,
        a / RAD + spread() * 1.2, random() < .6 ? soft : long, mixed(sheet.sky(x, y), light, strong * smooth(0, .25, u) * smooth(1, .3, u)), { loose: .2, late });
    }
  }
}
