// The brush. Everything that is painted in the interface comes from here: the age on a card, the button, the road line, the small views.
// One pull of the brush is a bundle of hairs, each a line of its own beside the others. Some run dry before the end, as with real paint.

const SVG = 'http://www.w3.org/2000/svg';
const ruler = document.createElementNS(SVG, 'path');   // measures lines, is never shown

/** Random numbers that are the same on every visit. */
export function dice(seed) {
  let a = seed * 2654435769 | 0;
  return (low = 0, high = 1) => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return low + ((t ^ t >>> 14) >>> 0) / 4294967296 * (high - low);
  };
}

const place = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
/** A smooth line: it bends at every point and passes through the middle between two of them. */
function smooth(points) {
  const middle = i => [(points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2];
  return `M${place(points[0])}${points.slice(1, -1).map((point, i) => `Q${place(point)} ${place(i + 3 === points.length ? points[i + 2] : middle(i + 1))}`).join('')}`;
}

/**
 * One pull of the brush along `line` (path data).
 *   colors: from the darkest to the lightest
 *   dry:    0 the brush is full to the end, 1 it runs dry early
 * Returns path elements as text. Each knows when the brush passes it: --from and --to, 0 to 1. See .hair in hud.css.
 */
export function pull(line, width, colors, { seed = 1, hairs = Math.round(8 + width / 3), dry = .5 } = {}) {
  ruler.setAttribute('d', line);
  const roll = dice(seed), length = ruler.getTotalLength(), steps = Math.max(5, Math.ceil(length / width * 3));
  const spine = Array.from({ length: steps + 3 }, (_, i) => { const { x, y } = ruler.getPointAtLength((i - 1) / steps * length); return [x, y]; });
  const press = t => .86 + .14 * Math.sin(Math.min(t * 5, 1) * Math.PI / 2) - .1 * Math.max(0, t - .7);
  const waves = [roll(0, 7), roll(0, 7)];

  /** The line of one hair, `side` from -1 to 1 across the brush, between two moments of the pull. */
  const hair = (side, from, to) => {
    const at = t => {
      const u = Math.min(Math.max(t, 0), 1) * steps, i = Math.min(Math.floor(u), steps - 1), f = u - i, k = i + 1;
      const x = spine[k][0] + (spine[k + 1][0] - spine[k][0]) * f, y = spine[k][1] + (spine[k + 1][1] - spine[k][1]) * f;
      const a = spine[Math.max(k - 1, 1)], b = spine[Math.min(k + 2, steps + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const off = side * press(t) * width / 2 + Math.sin(t * 5 + waves[0] + side * 2) * width * .012;
      return [x - dy / l * off, y + dx / l * off];
    };
    const n = Math.max(3, Math.ceil((to - from) * steps) + 1);
    return smooth(Array.from({ length: n }, (_, i) => at(from + (to - from) * i / (n - 1))));
  };
  const path = (side, from, to, thick, color) => `<path class="hair" pathLength="1" d="${hair(side, from, to)}" stroke="${color}" stroke-width="${thick.toFixed(1)}" style="--from:${from.toFixed(2)};--to:${to.toFixed(2)}"/>`;

  const paths = [], thick = width / hairs;
  // the body of the paint, a little narrower than the brush
  for (const side of [-.62, -.2, .22, .64]) paths.push(path(side, roll(.01, .04), roll(.86, .95) - dry * roll(.05, .3), width * .27, colors[1]));
  for (let i = 0; i < hairs * 2; i++) {
    const side = (i % hairs + roll(.1, .9)) / hairs * 2 - 1, edge = Math.abs(side) ** 3;
    const tone = Math.sin(side * 5.5 + waves[1]) * .5 + roll(-.75, .75), color = colors[tone < -.45 ? 0 : tone < .3 ? 1 : tone < .85 ? 2 : 3] ?? colors[2];
    const from = roll(0, .04) + edge * roll(0, .08), to = 1 - dry * roll(0, .55) ** 1.6 - edge * roll(0, .12), size = thick * roll(.55, 1.5);
    const gap = from + (to - from) * roll(.55, .95);
    if (roll() < dry * .7) paths.push(path(side, from, gap, size, color), path(side, Math.min(gap + roll(.02, .09), to - .02), to, size * .8, color));
    else paths.push(path(side, from, to, size, color));
  }
  return paths.join('');
}
