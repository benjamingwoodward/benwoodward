// The bolt: from the machine down to the paper, over it to the next sheet, and there along the road.
import { band, chance, clamp, ctx, fill, free, glow, line, mix, part, soft } from './pen.js';
import { HOT, WARM } from './machine.js';
import { FIRES, LANDS } from './times.js';

const { abs, exp, floor, max, min, sin } = Math;
/** Uneven, but without a jump: the same for the same number. */
const rough = (w, seed) => { const i = floor(w), u = w - i; return mix(chance(i + seed), chance(i + 1 + seed), u) * 2 - 1; };
const jag = (w, seed) => rough(w / 60, seed) + .6 * rough(w / 26, seed + 71) + .35 * rough(w / 11, seed + 139);

/** white: the line that it leaves on the paper, up to the road. strike: where it hits. */
export function makeBolt(white, strike) {
  const trace = line([[-4000, white[0][1]], ...white].flatMap(p => [...p, 0]));
  let muzzle = null;
  return (t, from, { large, unit }) => {
    muzzle = from ?? muzzle ?? [strike[0] - 900, strike[1], 100];
    const head = flash(t, muzzle, strike, unit), far = trace.long - (strike[0] - muzzle[0]);
    if (t > FIRES) { ctx.globalAlpha = 1; fill('#fff', 1, () => band(trace, 3, far + 60, t > LANDS ? trace.long : far + head)); }
  };
}

/** Returns how far its head has come. t: the time. */
function flash(t, muzzle, strike, wide) {
  const far = strike[0] - muzzle[0], u = part(t, FIRES, LANDS), head = far * mix(u, soft(u), .35), since = t - LANDS;
  if (t < FIRES || since > .3) return 0;
  const seed = floor(t * 26) * 17, tail = max(0, head - far * mix(.55, .4, u)) + (since > 0 ? far * .4 * soft(since / .2) : 0), gone = since > 0 ? exp(-since * 9) : 1;
  const at = w => { const fall = soft(w / 300), low = soft((far - w) / 160); return [muzzle[0] + w, muzzle[1] + (strike[1] - muzzle[1]) * soft((w - far + 60) / 60), mix(muzzle[2], 24, fall) * low + 2]; };
  const calm = w => min(w / 40, 1) * min((far - w) / 30 + .1, 1);
  const jagged = (add, half, from, to, amp) => { for (let w = from; w < to + 9; w += 9) { const s = min(w, to), [x, y, z] = at(s), a = amp * calm(s), fade = clamp((s - from) / 160 + .15); add(x, y + jag(s, seed) * a, max(z + jag(s + 500, seed + 9) * a, 1), half * fade); } };
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, s, c] of [[34, .1, WARM], [13, .22, WARM], [5, .8, WARM], [2.2, 1, HOT]]) fill(c, s * gone, () => {
    free(add => jagged(add, wide * w / 2, tail, head, 15));
    for (let k = floor(tail / 90) + 1; k * 90 < head; k++) {          // some of it finds another way down
      const b = seed + k * 31, w0 = k * 90 - 40 * chance(b), side = chance(b + 1) < .5 ? -1 : 1, long = 40 + 90 * chance(b + 2), [x, y, z] = at(w0);
      if (chance(b + 3) < .45 || w > 20) continue;
      free(add => { for (let i = 0; i <= 6; i++) { const q = i / 6; add(x + long * q * .8 + 7 * rough(i, b), y + side * long * q * .7 + 9 * rough(i * 1.7, b + 5) + jag(w0, seed) * 15, max(z * (1 - q) + 6 * rough(i, b + 9) * (1 - q), .5), wide * w / 4 * (1 - q * .8)); } });
    }
  });
  ctx.globalCompositeOperation = 'source-over';
  const [x, y, z] = at(head);
  glow(x, y, z, 150, .5 * gone); glow(x, y, z, 46, .9 * gone, 1, 1);
  for (let i = 1; i < 6; i++) glow(...at(max(head - i * 90, 0)).map((v, k) => k === 2 ? 0 : v), 120, .2 * gone * (1 - i / 6), .35);
  return head;
}
