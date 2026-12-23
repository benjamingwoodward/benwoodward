// The brush. Everything that is painted in the interface comes from here: the age on a card, the button, the road line, the places on the map.
// One pull of the brush is a bundle of hairs. Each leaves a ridge that catches the light, and runs dry in its own time.
// It paints on a canvas and not in SVG: a stroke can grow a little with every frame, which costs almost nothing while somebody drives.

const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');      // measures lines, is never shown
const LIGHT = [-.6, -.8];                              // it falls from the upper left, as on a desk by the window
const SHADES = 9;                                      // steps from deep to light, and from shade to shine
const SHARPEST = 3;                                    // more pixels per CSS pixel would not be seen
const hands = new WeakMap();                           // for a canvas on which somebody is still painting: how to stop that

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
/** A soft random curve with one value per whole number. */
function wave(roll) {
  const values = Array.from({ length: 64 }, () => roll(-1, 1));
  return x => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return values[i & 63] * (1 - k) + values[i + 1 & 63] * k; };
}
const clamp = (v, low, high) => Math.min(Math.max(v, low), high);
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = color => `rgb(${color.map(Math.round).join()})`;
/** A color between two others, both written as #rrggbb. */
export const mix = (a, b, share) => css(blend(rgb(a), rgb(b), share));

/** All colors a pull can have: its pigments across, and how much light falls on a ridge down. */
function shades(colors) {
  const [deep, body, light] = colors.map(rgb), shine = blend(light, [255, 250, 235], .6), all = [];
  for (let tone = 0; tone < SHADES; tone++) for (let lit = 0; lit < SHADES; lit++) {
    const t = tone / (SHADES - 1) * 2 - 1, l = lit / (SHADES - 1) * 2 - 1, pigment = t < 0 ? blend(body, deep, -t * .6) : blend(body, light, t * .65);
    all.push(css(l > 0 ? blend(pigment, shine, l * .8) : blend(pigment, deep, -l * .85)));
  }
  return all;
}

/**
 * One pull of the brush along `line` (path data).
 *   colors  three pigments: deep, body, light. A single one gives flat color without ridges
 *   dry     0: the brush is full to the end. 1: it runs dry halfway
 *   scale   CSS pixels per unit of the line and the width. shift: where the corner of its field lies, in CSS pixels
 *   part    paint only this part of the line, from 0 to 1
 * Returns { length, paint(ctx, from, to) }, in CSS pixels. Moments go from 0 to 1, so that a stroke can grow on the paper.
 */
export function pull(line, width, colors, { seed = 1, dry = .5, scale = 1, shift = [0, 0], part = [0, 1] } = {}) {
  ruler.setAttribute('d', line);
  width *= scale;
  const whole = ruler.getTotalLength(), start = part[0] * whole, reach = (part[1] - part[0]) * whole, length = reach * scale;
  const roll = dice(seed), pace = clamp(width / 9, 1.2, 2.5), steps = Math.max(Math.ceil(length / pace), 2), count = Math.max(5, Math.round(width / 1.1));
  const flat = colors.length === 1, palette = flat ? colors : shades(colors), front = wave(roll), back = wave(roll), load = wave(roll), swell = wave(roll), grain = wave(roll), sway = wave(roll);

  // where the brush is at every step, and which way is across
  const spine = Array.from({ length: steps + 1 }, (_, i) => { const { x, y } = ruler.getPointAtLength(start + i / steps * reach); return [x * scale + shift[0], y * scale + shift[1]]; });
  const across = spine.map((_, i) => {
    const [ax, ay] = spine[Math.max(i - 2, 0)], [bx, by] = spine[Math.min(i + 2, steps)], l = Math.hypot(bx - ax, by - ay) || 1;
    return [-(by - ay) / l, (bx - ax) / l];
  });
  const light = across.map(([x, y], i) => -(x * LIGHT[0] + y * LIGHT[1]) * (1 + .4 * swell(i * pace / width * 2)));

  // the hairs: how the paint slopes at each, which pigment it carries, and from where to where it touches the paper
  const height = Array.from({ length: count }, () => roll());
  const hairs = height.map((_, i) => {
    const side = (i + .5) / count * 2 - 1, rim = Math.abs(side) ** 5;
    return {
      side: side + roll(-.3, .3) / count, thick: width / count * roll(1.2, 1.7),
      slope: ((height[i + 1] ?? -.4) - (height[i - 1] ?? -.4)) * .6 - Math.sign(side) * rim * .65,
      tone: load(side * 2.2 + 9) * .8 + roll(-.4, .4),
      from: (.12 + front(side * 1.6 + 9) * .1 + roll(0, .1) + rim * .14) * width / length,
      to: 1 - rim * .1 * width / length - dry * clamp(.3 + back(side * 2.6 + 9) * .34 + roll(-.12, .16), 0, 1) * .55,
    };
  });

  return {
    length,
    paint(ctx, from = 0, to = 1) {
      const first = Math.floor(from * steps), last = Math.min(Math.ceil(to * steps), steps), fading = Math.max(dry * .28 * steps, 1);
      ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
      hairs.forEach((hair, h) => {
        const begin = Math.max(first, Math.round(hair.from * steps)), end = Math.min(last, Math.round(hair.to * steps));
        let now = -1;
        const point = k => { const off = (hair.side + sway(k * pace / width * .8) * .03) * width / 2 * Math.min(.88 + k * pace / width * .12, 1); ctx.lineTo(spine[k][0] + across[k][0] * off, spine[k][1] + across[k][1] * off); };
        ctx.lineWidth = hair.thick;
        for (let i = begin; i < end; i++) {
          // near its end a hair only touches the high grains of the paper
          const bare = dry && grain(i * pace * .22 + h * .45) * .5 + .5 > (hair.to * steps - i) / fading * 1.15 + .12;
          const tone = flat ? 0 : clamp(Math.round((hair.tone + swell(i * pace / width * .6 + h) * .25 + 1) / 2 * (SHADES - 1)), 0, SHADES - 1);
          const lit = flat ? 0 : clamp(Math.round((hair.slope * light[i] + 1) / 2 * (SHADES - 1)), 0, SHADES - 1), color = bare ? -1 : tone * SHADES + lit;
          if (color !== now) {
            if (now >= 0) { point(i); ctx.stroke(); }
            if (color >= 0) { ctx.strokeStyle = palette[color]; ctx.beginPath(); point(Math.max(i - 1, 0)); }
            now = color;
          }
          if (now >= 0) point(i);
        }
        if (now >= 0) { point(Math.max(end, 0)); ctx.stroke(); }
      });
    },
  };
}

/** The same stroke, but its paint only stays inside an area: a Path2D in CSS pixels. */
export const within = (area, stroke) => ({
  length: stroke.length,
  paint(ctx, from, to) { ctx.save(); ctx.clip(area); stroke.paint(ctx, from, to); ctx.restore(); },
});

/** Makes a canvas as sharp as the screen, wipes it, and lets it count in CSS pixels. Whoever still paints on it stops. most: the sharpness that is enough, for what moves fast. */
export function fresh(canvas, width = canvas.clientWidth, height = canvas.clientHeight, most = SHARPEST) {
  const sharp = Math.min(devicePixelRatio, most), ctx = canvas.getContext('2d');
  hands.get(canvas)?.();
  canvas.width = Math.round(width * sharp);
  canvas.height = Math.round(height * sharp);
  ctx.scale(sharp, sharp);
  return ctx;
}

/** Was the paint on this canvas made for the size that it has now? */
export function fits(canvas) {
  const sharp = Math.min(devicePixelRatio, SHARPEST);
  return canvas.width === Math.round(canvas.clientWidth * sharp) && canvas.height === Math.round(canvas.clientHeight * sharp);
}

/** Paints strokes one after the other, as a hand does. time: how many milliseconds that takes, 0 for at once. Returns a function that stops it. */
export function paint(ctx, strokes, time = 0) {
  const whole = strokes.reduce((sum, { length }) => sum + length, 0), start = performance.now();
  let done = 0, frame = 0;
  const go = to => {
    let end = 0;
    for (const stroke of strokes) {
      const begin = end;
      end += stroke.length;
      if (end > done && begin < to) stroke.paint(ctx, Math.max(done - begin, 0) / stroke.length, Math.min(to - begin, stroke.length) / stroke.length);
    }
    done = to;
  };
  const step = now => {
    const t = clamp((now - start) / time, 0, 1);
    go(whole * (1 - (1 - t) ** 1.7));                  // the hand slows down toward the end
    if (t < 1) frame = requestAnimationFrame(step);
  };
  const stop = () => cancelAnimationFrame(frame);
  if (time) { frame = requestAnimationFrame(step); hands.set(ctx.canvas, stop); } else go(whole);
  return stop;
}
