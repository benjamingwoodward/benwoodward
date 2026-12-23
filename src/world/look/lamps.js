// How much lamplight reaches a point, for things that the bake does not know: trees, flowers, snow on a twig.

/** known: all places, from the stage. Returns lampsNear(x, y, z): three numbers from 0 to 255, stored like the lamplight of the models (the square root, 255 means 6). */
export function makeLamps(known) {
  const lamps = known.filter(({ alone }) => !alone).flatMap(place => place.lamps);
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
