// The brush. Everything that is painted in the interface comes from here: the age on a card, the button, the road line, the places on the map.
// One pull of the brush is a bundle of hairs. Each leaves a ridge that catches the light, and runs dry in its own time.

const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');      // measures lines, is never shown
const LIGHT = [-.6, -.8];                              // it falls from the upper left, as on a desk by the window

/** Random numbers that are the same on every visit. */
function dice(seed) {
  let a = seed * 2654435769 | 0;
  return (low = 0, high = 1) => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return low + ((t ^ t >>> 14) >>> 0) / 4294967296 * (high - low);
  };
}
/** A soft random curve through one value per whole number. */
function wave(roll, low, high) {
  const values = Array.from({ length: 64 }, () => roll(low, high));
  return x => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return values[i & 63] * (1 - k) + values[i + 1 & 63] * k; };
}
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/**
 * One pull of the brush along `line` (path data, in CSS pixels).
 *   colors  three pigments: deep, body, light
 *   dry     0: the brush is full to the end. 1: it runs dry halfway
 * Returns { length, paint(ctx, from, to) }. Moments go from 0 to 1, so a stroke can grow on the paper.
 */
export function pull(line, width, colors, { seed = 1, dry = .5 } = {}) {
  ruler.setAttribute('d', line);
  const roll = dice(seed), length = ruler.getTotalLength(), pace = Math.min(2.5, width / 5), steps = Math.ceil(length / pace), count = Math.max(6, Math.round(width / 1.05));
  const [deep, body, light] = colors.map(rgb), shine = mix(light, [255, 250, 235], .55);

  // where the brush is at every step, and which way is across
  const spine = Array.from({ length: steps + 1 }, (_, i) => ruler.getPointAtLength(i / steps * length));
  const across = spine.map((_, i) => {
    const a = spine[Math.max(i - 2, 0)], b = spine[Math.min(i + 2, steps)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return [-(b.y - a.y) / l, (b.x - a.x) / l];
  });

  // the hairs: how thick the paint lies on each, which pigment it carries and for how long
  const blend = wave(roll, -1, 1), sway = wave(roll, -1, 1), swell = wave(roll, 0, 1), height = Array.from({ length: count }, () => roll());
  const hairs = height.map((h, i) => {
    const side = (i + .5) / count * 2 - 1, rim = Math.abs(side) ** 6;
    const slope = ((height[i + 1] ?? -.5) - (height[i - 1] ?? -.5)) * .5 - Math.sign(side) * rim * .7;
    return { side: side + roll(-.4, .4) / count, slope, tone: blend(side * 2.2 + 9) * .75 + roll(-.35, .35), from: roll(0, .5) * width * .22 + rim * width * .16, load: 1.06 - dry * roll(0, .62) ** 1.5 - rim * roll(0, .1), grain: wave(roll, 0, 1), thick: width / count * roll(1.15, 1.6) };
  });

  /** The color of a hair at a step: its pigment, and the light on its ridge. */
  function color(hair, i) {
    const tone = hair.tone + sway(i * pace / width * .7 + hair.side + 8) * .3, lit = -hair.slope * (across[i][0] * LIGHT[0] + across[i][1] * LIGHT[1]) * (.7 + .5 * swell(i * pace / width * 2 + hair.side * 3 + 8));
    const pigment = tone < 0 ? mix(body, deep, Math.min(-tone * .55, 1)) : mix(body, light, Math.min(tone * .6, 1));
    return `rgb(${(lit > 0 ? mix(pigment, shine, Math.min(lit * .75, .8)) : mix(pigment, deep, Math.min(-lit * .9, .85))).map(Math.round).join()})`;
  }

  return {
    length,
    paint(ctx, from = 0, to = 1) {
      const first = Math.floor(from * steps), last = Math.min(Math.ceil(to * steps), steps);
      ctx.lineCap = 'butt';
      for (const hair of hairs) {
        ctx.lineWidth = hair.thick;
        const press = i => hair.side * width / 2 * (.9 + .1 * Math.min(i * pace / width * 2, 1));
        for (let i = first; i < last; i += 3) {
          const left = hair.load - i / steps, end = Math.min(i + 3, steps);
          if (i * pace < hair.from || left < 0 || (left < .22 * dry && hair.grain(i * .8) > .35 + left / (.22 * dry) * .65)) continue;
          ctx.strokeStyle = color(hair, i);
          ctx.beginPath();
          for (let k = Math.max(i - 1, 0); k <= end; k++) ctx.lineTo(spine[k].x + across[k][0] * press(k), spine[k].y + across[k][1] * press(k));
          ctx.stroke();
        }
      }
    },
  };
}
