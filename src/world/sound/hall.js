// The room everything is heard in.
import { Filter, edges, space } from './tools.js';

/** What a warm wooden hall gives back to a clap: a few early answers from the walls, then a cloud that gets darker as it fades. rate: that of the audio system itself. */
export function hall(roll, rate) {
  const sides = space(2.6, rate, 2);
  for (const side of sides) {
    const dark = new Filter(rate, 6000, .5), thin = new Filter(rate, 170, .6);
    for (let i = 0; i < 9; i++) { const at = .011 + .058 * roll() ** 1.3; side[Math.round(at * rate)] += (roll() < .5 ? -1 : 1) * .5 * (1 - at * 9); }
    for (let i = Math.round(.018 * rate); i < side.length; i++) {
      const t = i / rate;
      if (i % 64 === 0) dark.tune(700 + 5200 * Math.exp(-t / .45));
      side[i] += (roll() * 2 - 1) * Math.min(1, (t - .018) / .05) * 10 ** (-3 * t / 2.3) * .16;
      side[i] = dark.run(thin.run(side[i]).high).low;
    }
    edges(side, rate, .0001, .2);
  }
  const power = Math.sqrt(sides[0].reduce((sum, v) => sum + v * v, 0));
  return { rate, loop: false, channels: sides.map(side => side.map(v => v / power)) };
}
