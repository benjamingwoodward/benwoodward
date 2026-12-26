// Lamplight for everything that the bake does not know.

/**
 * How much lamplight reaches a point, for trees, flowers and the snow on a twig. known: all places, from the stage.
 * Returns lampsNear(x, y, z): three numbers from 0 to 255, stored like the lamplight of the models (the square root, 255 means 6).
 */
export function makeLamps(known) {
  const lamps = known.filter(({ alone }) => !alone).flatMap(place => place.lamps).filter(({ carried, brief }) => !carried && !brief);       // like the bake, see brief in art/bake.py
  return (x, y, z) => {
    const sum = [0, 0, 0];
    for (const { p, r: reach, c: color, power } of lamps) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2, r = reach * reach;
      if (d > r) continue;
      const light = power * 1.2 / (d + .8) * (1 - (d / r) ** 2) ** 2;
      color.forEach((c, k) => { sum[k] += c * light; });
    }
    return sum.map(v => Math.min(Math.sqrt(v / 6), 1) * 255);
  };
}

/**
 * Some lamps flare up for a moment, for example when somebody honks at the big letters. Whoever wants that sets the `level` of a lamp: 1 is as usual,
 * 4 is four times as bright. Returns a function for every frame. It fills uFlare: the middle of these lamps, and how much more light they give.
 */
export function makeFlare(known, { uFlare: { value: flare } }) {
  const lamps = known.flatMap(place => place.lamps);
  return () => {
    let count = 0;
    flare.set(0, 0, 0, 0);
    for (const { p, level = 1 } of lamps) {
      if (level <= 1) continue;
      count++;
      flare.set(flare.x + p.x, flare.y + p.y, flare.z + p.z, Math.max(flare.w, level - 1));
    }
    if (count) flare.set(flare.x / count, flare.y / count, flare.z / count, flare.w);
  };
}
