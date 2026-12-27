// The bolt: from the machine down to the paper, over it to the next sheet, and there into the road. Behind it lies the white line of the page, see components/world/Lead.astro.
import { EMBER, HOT, K, WARM, band, chance, clamp, fill, free, glow, halo, line, mix, part, put, quick, rough, shining, soft, sparks } from './pen.js';
import { lit } from './sheet.js';
import { FIRES, LANDS } from './times.js';

const { cos, exp, floor, max, min, PI, sin } = Math;
const jag = (w, seed) => rough(w / 62, seed, true) + .55 * rough(w / 27, seed + 71, true) + .3 * rough(w / 11, seed + 139, true);

/** bend: the last points of the white line, from the level part of it into the road. strike: where it hits. */
export function makeBolt(bend, strike, foot) {
  const from = foot[0] + 330, trace = line([...Array.from({ length: 40 }, (_, i) => [mix(from, bend[0][0], i / 40), bend[0][1]]), ...bend].flatMap(p => [...p, 0])), rays = Array.from({ length: 13 }, (_, i) => [i / 13 * 2 * PI + .3 * chance(i), mix(.45, 1, chance(i + .5))]);
  let muzzle = [foot[0], foot[1], 140];

  /** t: the time. from: where the muzzle is now. unit: 1 in a large window. Returns a function that adds the light, as the others do. */
  return (t, from, unit) => {
    if (from) muzzle = from;
    const far = strike[0] - muzzle[0], u = part(t, FIRES, LANDS), head = far * mix(u, soft(u), .3), since = t - LANDS;
    if (t < FIRES) return null;
    const drawn = t < LANDS ? head - 330 : trace.long;
    fill('#fff', 1, () => band(trace, 3, 0, drawn, 0, 5)); fill(HOT, exp(-max(since, 0) * 7), () => band(trace, 3, drawn - 260, drawn, 200, 5));          // not golden: with all the light on top that would become yellow
    return since < .55 && (() => light(t, far, u, head, since, unit));
  };

  function light(t, far, u, head, since, unit) {
    const seed = floor(t * 28) * 17, tail = since > 0 ? far * mix(.6, 1, quick(since / .16)) : max(0, head - far * mix(.6, .42, u)), gone = since > 0 ? exp(-since * 11) : 1;
    // it falls down to the paper, runs low over it, and strikes
    const at = w => { const low = soft((far - w) / 150); return [muzzle[0] + w, muzzle[1] + (strike[1] - muzzle[1]) * soft((w - far + 70) / 70), mix(muzzle[2], 26, soft(w / 320)) * low + 1]; };
    const point = (w, seed, much) => { const [x, y, z] = at(w), a = much * min(w / 40, 1) * clamp((far - w) / 40 + .06); return [x, y + jag(w, seed) * a, max(z + jag(w + 500, seed + 9) * a * .8, 1)]; };
    const arc = (half, seed, much, most) => free(add => { for (let w = tail; w < head + 7; w += 7) { const s = min(w, head); add(...point(s, seed, much), half * clamp((s - tail) / 130 + .1)); } }, most);
    const forks = (half, most) => {                    // some of it finds another way down
      for (let k = floor(tail / 74) + 1; k * 74 < head; k++) {
        const b = seed + k * 31, w0 = k * 74 - 40 * chance(b), side = chance(b + 1) < .5 ? -1 : 1, long = 50 + 110 * chance(b + 2);
        if (chance(b + 3) < .4) continue;
        const [x, y, z] = point(max(w0, 0), seed, 17);
        free(add => { for (let i = 0; i <= 8; i++) { const q = i / 8; add(x + long * q * .9, y + side * long * q * .75 + 22 * q * rough(i, b, true), max(z * (1 - q * q) + 8 * rough(i, b + 9, true) * q * (1 - q), .5), half * (1 - q * .85)); } }, most);
      }
    };
    if (tail < head && gone > .02) {
      for (let i = 0; i < 9; i++) { const w = head - (head - tail) * i / 9, p = at(w); if (put(...p)) { const r = min(74, 190 / K); glow(p, r, .34 * gone * (1 - i / 11)); glow([p[0], p[1], 0], r * 1.7, .22 * gone * (1 - i / 11), .4); } }
      shining(() => { for (const [w, s] of halo(10, .75)) fill(EMBER, s * gone, () => arc(w * unit, seed, 17, w * 3.2)); });
      fill(WARM, .8 * gone, () => { arc(.8 * unit, seed + 400, 30, 3); forks(1.5 * unit, 4); });
      fill(WARM, gone, () => arc(2.4 * unit, seed, 17, 9));
      fill('#fffaf0', gone, () => { arc(1.3 * unit, seed, 17, 5); forks(.7 * unit, 2); });
    }
    const tip = at(head);
    if (since < 0) { lit(tip, 230 * unit, .9); glow(tip, 60, 1, 1, 1); glow(tip, 170, .55); }

    // the discharge and the strike: light, rays on the paper, and what flies off
    glow(muzzle, 115, exp((FIRES - t) * 16), 1, 1); glow(muzzle, 380, .6 * exp((FIRES - t) * 10));
    sparks(muzzle, t - FIRES, 18, 260 * unit, 40);
    if (since >= 0) {
      const dies = exp(-since * 9), place = [...strike, 0];
      lit(place, 420 * unit * quick(since / .2), exp(-since * 6)); glow(place, 210 * unit, exp(-since * 14), .75, 1); glow(place, 330 * unit, .6 * dies, .7);
      shining(() => fill(HOT, dies, () => { for (const [a, r] of rays) { const to = 190 * unit * r * quick(since / .13), from = to * mix(.25, .9, part(since, .05, .4)); band(line([strike[0] + cos(a) * from, strike[1] + sin(a) * from, .5, strike[0] + cos(a) * to, strike[1] + sin(a) * to, .5]), 3.4 * unit, 0, Infinity, 60); } }));
      sparks(place, since, 34, 420 * unit, 90);
    }
  };
}
