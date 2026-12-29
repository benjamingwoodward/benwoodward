// The camera blocking, small performances and original streets are authored in
// metres on the 2026 island. Only the links between those streets grow.
import districts from '../../art/districts.json' with { type: 'json' };

export { districts };
export const starts = districts.map((row) => Number(row[1]));
export const length = 3900;

const knots = districts.flatMap(([, , a, b, at]) => [
  [a, at],
  [b, at + b - a],
]);
function convert(s, k) {
  let i = 1;
  while (i < knots.length - 1 && s > knots[i][k]) i++;
  const a = knots[i - 1],
    b = knots[i];
  return a[1 - k] + ((s - a[k]) / (b[k] - a[k])) * (b[1 - k] - a[1 - k]);
}
export const distance = (s) => convert(s, 0);
export const original = (s) => convert(s, 1);

const oldFrom = [0, 132, 210, 300, 525, 672, 828, 925, 1160, 1242];
export function location(oldS, [x, y, z]) {
  const [, , , , , dx, dz] = districts.find((row, i) => oldS < (oldFrom[i + 1] ?? Infinity));
  return [x + dx, y, z + dz];
}
