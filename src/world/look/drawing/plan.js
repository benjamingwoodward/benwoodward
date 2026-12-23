// The site plan: the lines that lie on the ground. The road with its middle line and a tick for every year of the story, the lanes, the stream and the coast.
import { story } from '../../story.js';
import { KIND, LineTable } from './table.js';

const LIFT = .05;                                      // meters above the ground
const SLACK = .03;                                     // a point that changes a line by less than this is left out
const ALWAYS = 1e3;                                    // the reach of lines that are never too small
const GAP = .5;                                        // the points of the road are half a meter apart

/** Leaves out the points of a line that are not needed. points: [x, y, z, ...] */
function simplify(points) {
  const count = points.length / 3, keep = new Uint8Array(count), stack = [[0, count - 1]];
  keep[0] = keep[count - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(), ax = points[a * 3], ay = points[a * 3 + 1], az = points[a * 3 + 2], dx = points[b * 3] - ax, dy = points[b * 3 + 1] - ay, dz = points[b * 3 + 2] - az, l = dx * dx + dy * dy + dz * dz || 1;
    let most = SLACK, worst = -1;
    for (let i = a + 1; i < b; i++) {
      const x = points[i * 3] - ax, y = points[i * 3 + 1] - ay, z = points[i * 3 + 2] - az, t = Math.min(Math.max((x * dx + y * dy + z * dz) / l, 0), 1), d = Math.hypot(x - dx * t, y - dy * t, z - dz * t);
      if (d > most) { most = d; worst = i; }
    }
    if (worst < 0) continue;
    keep[worst] = 1;
    stack.push([a, worst], [worst, b]);
  }
  return points.filter((_, i) => keep[i / 3 | 0]);
}

/** Where a road is at point i, `side` meters to the right of its middle. line: [[x, z, height, half width], ...] */
export function beside(line, i, side, { height }) {
  const p = line[i], a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, line.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = p[0] - (b[1] - a[1]) / l * side, z = p[1] + (b[0] - a[0]) / l * side;
  return [x, Math.max(p[2], height(x, z)) + LIFT, z];
}

/** The road meter at which somebody turned each age: [[s, age, is there a ring?], ...]. Between two rings the years are spread evenly, see ageAt in story.js. */
function years() {
  const list = [[story[0].s, story[0].age, true]];
  for (let i = 1; i < story.length; i++) {
    const a = story[i - 1], b = story[i];
    for (let age = a.age + 1; age < b.age; age++) list.push([a.s + (b.s - a.s) * (age - a.age) / (b.age - a.age), age, false]);
    list.push([b.s, b.age, true]);
  }
  return list;
}

/** All of it in one table of lines. ground: from the stage. */
export function planOf(ground) {
  const { info: { road, lanes, stream, coast } } = ground, table = new LineTable();
  const draw = (points, weight, begin, more) => table.add(simplify(points), { weight, begin, reach: ALWAYS, ...more });
  const edges = (line, weight, begin) => { for (const side of [1, -1]) draw(line.flatMap((p, i) => beside(line, i, side * p[3], ground)), weight, begin); };
  edges(road, 1, 0);
  draw(road.flatMap((_, i) => beside(road, i, 0, ground)), .25, .1, { kind: KIND.axis });
  for (const [s, , ring] of years()) {
    const i = Math.round(s / GAP), half = road[i][3], out = ring ? 1.1 : .5;
    for (const side of [1, -1]) table.add([...beside(road, i, side * (half - .25), ground), ...beside(road, i, side * (half + out), ground)], { weight: ring ? 1 : .5, begin: .2, reach: ring ? ALWAYS : 6 });
  }
  for (const { line } of Object.values(lanes)) edges(line, .3, .3);
  edges(stream, .25, .4);
  draw([...coast, coast[0]].flatMap(([x, z]) => [x, LIFT, z]), .8, .15);
  return table;
}
