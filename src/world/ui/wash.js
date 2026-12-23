// The moment when paint takes over the page: broad strokes run from the car over everything that is written on the sheet, out to its edges,
// and take it with them. What they leave behind is the picture.
import { dice, fresh } from './brush.js';
import { pigments } from './paints.js';

const COLORS = ['coral', 'sand', 'cream', 'green', 'ember', 'sand', 'coral', 'fir', 'cream', 'ochre'];
const RUN = 430, APART = 26, LEAVE = 520;              // milliseconds: how long a stroke runs, how much later the next one starts, and how long its end follows
const BRISTLES = 13, STEPS = 22;                       // hairs of a brush, and points along a stroke

const ease = t => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 2.4;

/**
 * from: [x, y], where the strokes start, in CSS pixels. top: the page that they cover reaches from here to the lower edge.
 * covered(): called when nothing can be seen of the page any more. gone(): called when the last stroke has run off the picture.
 */
export function wash(canvas, [x, y], top, covered, gone) {
  canvas.hidden = false;
  const { clientWidth: width, clientHeight: height } = canvas, ctx = fresh(canvas, width, height, 1.5), roll = dice(7), rows = Math.ceil((height - top) / 84) + 1, broad = (height - top) / (rows - 1);
  const strokes = Array.from({ length: rows * 2 }, (_, i) => {
    const right = i % 2, row = top + (Math.floor(i / 2) - .15) * broad, end = right ? width + broad : -broad, turn = x + (right ? 1 : -1) * broad * roll(.6, 1.5), low = row + roll(-.1, .1) * broad;
    // from the car down to its row, and along it to the edge
    const spine = Array.from({ length: STEPS + 1 }, (_, k) => { const t = k / STEPS, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; return [a * x + b * turn + c * end, a * y + b * row + c * low]; });
    const across = spine.map((_, k) => { const [ax, ay] = spine[Math.max(k - 1, 0)], [bx, by] = spine[Math.min(k + 1, STEPS)], l = Math.hypot(bx - ax, by - ay) || 1; return [-(by - ay) / l, (bx - ax) / l]; });
    const long = spine.reduce((sum, [a, b], k) => k ? sum + Math.hypot(a - spine[k - 1][0], b - spine[k - 1][1]) : 0, 0), [deep, body, light] = pigments[COLORS[i % COLORS.length]];
    const hairs = Array.from({ length: BRISTLES + 5 }, (_, h) => {
      const fine = h >= BRISTLES, side = fine ? roll(-.5, .5) : (h + .5) / BRISTLES - .5, line = new Path2D();
      spine.forEach(([a, b], k) => line.lineTo(a + across[k][0] * side * broad * 1.5, b + across[k][1] * side * broad * 1.5));
      return { line, wide: fine ? roll(1, 2.5) : broad * 1.5 / BRISTLES * roll(1.25, 1.9), color: fine ? light : [body, body, light, deep][Math.floor(roll(0, 3.4))], ahead: roll(0, .14) + Math.abs(side) * .12, behind: roll(0, .3) };
    });
    return { long: long * 1.06, hairs, start: Math.floor(i / 2) * APART * 2 + right * APART };
  });
  const full = strokes.at(-1).start + RUN, begin = performance.now();
  let waiting = true;

  requestAnimationFrame(function step(now) {
    const passed = now - begin;
    ctx.clearRect(0, 0, width, height);
    for (const { long, hairs, start } of strokes) for (const { line, wide, color, ahead, behind } of hairs) {
      const head = ease((passed - start) / RUN * (1.14 + ahead) - ahead) * long, tail = ease((passed - full - start * .5) / LEAVE * (1 + behind) - behind) * long;
      if (head <= tail) continue;
      ctx.strokeStyle = color; ctx.lineWidth = wide;
      ctx.setLineDash([head - tail, long * 2]); ctx.lineDashOffset = -tail;
      ctx.stroke(line);
    }
    if (waiting && passed >= full) { waiting = false; covered(); }
    if (passed < full + LEAVE + strokes.at(-1).start) requestAnimationFrame(step); else { canvas.hidden = true; gone(); }
  });
}
