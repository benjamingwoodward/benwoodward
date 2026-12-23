// Marks on the road. Ben's age lies there in thick paint like a road marking, or it is shoveled into the snow, so that a little of the dark road shows
// between two small banks. Along the right edge runs a fine measure like on a ruler, with one tick for every year.
import * as T from 'three';
import { makeLine } from '../../road.js';
import { BRUSH } from '../materials.js';
import { awayFrom, birthdays, numbersOn, outlineOf } from './ages.js';
import { float, makeStrokes, vec3 } from './dabs.js';

const TICK = [.36, .8], EVERY = 5, EDGE = .55;         // a short tick, a long one every five years, and their distance from the edge of the road, in meters. Grass covers the edge
const FAR = 75;                                        // seen from closer than this

/** color: red, green and blue. up: meters above the road. lean: how far it leans outward, like the side of a snow bank. open: how much of the sky it sees. */
const INKS = [
  { name: 'paint', color: [.955, .915, .835], up: .05, lean: 0, open: 1 },
  { name: 'packed', color: [.60, .67, .86], up: .045, lean: 0, open: .8 },
  { name: 'road', color: [.25, .23, .31], up: .055, lean: 0, open: .8 },
  { name: 'bank', color: [.97, .965, .955], up: .09, lean: .75, open: 1 },
];
const ink = name => INKS.findIndex(one => one.name === name);

/** The coats of a number, the lowest first. shift: where its strokes begin, as a share of their length. wide: as a share of the pen. dry: how much of what lies below shows through. */
const PAINTED = [{ ink: ink('paint'), brush: BRUSH.loaded, shift: 0, wide: 1.04, dry: 0 }, { ink: ink('paint'), brush: BRUSH.dry, shift: .4, wide: .8, dry: .3 }];
const SHOVELED = [{ ink: ink('packed'), brush: BRUSH.loaded, shift: 0, wide: 1.35, dry: .05 }, { ink: ink('road'), brush: BRUSH.dry, shift: .4, wide: .92, dry: .24 }];
const PULL = .75, OVER = .18, BROAD = .36;             // length of the strokes, how far they reach over each other, and the broadest brush, in meters
const BANK = { out: .07, pull: .42, over: .07, wide: .15 };                                             // what the shovel threw aside. out: how far beside the edge it lies

let seed = 3;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * random();

/** One stroke as three rows of numbers: place and length, direction and width, then brush, dryness, order (0 is painted first) and ink. */
function stroke([ax, ay, az], [bx, by, bz], wide, { brush, dry, order, ink }) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, long = Math.hypot(dx, dy, dz) || 1;
  return [[(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, long + .1], [dx / long, dy / long, dz / long, wide], [brush + (random() * 4 | 0), dry + random() * .1, order, ink]];
}

/** Cuts a line of text points into pieces of about `pull` meters that reach over each other: [[from, to, share of the way], ...]. */
function cut(points, place, pull, over, shift = 0) {
  const spots = points.map(p => place(...p)), far = spots.map((p, i) => (i ? Math.hypot(p[0] - spots[i - 1][0], p[2] - spots[i - 1][2]) : 0)), total = far.reduce((a, b) => a + b), count = Math.max(Math.ceil(total / pull), 1);
  const at = way => {
    let i = 1, left = Math.min(Math.max(way, 0), total);
    while (i < points.length - 1 && left > far[i]) left -= far[i++];
    const t = left / (far[i] || 1);
    return [0, 1].map(k => points[i - 1][k] + (points[i][k] - points[i - 1][k]) * t);
  };
  return Array.from({ length: count }, (_, i) => [at((i + shift) / count * total - over), at((i + 1 + shift) / count * total + over), i / count]);
}

/** A line of a letter falls into pieces where it turns sharply, because there the brush is lifted. */
function pulls(points) {
  const list = [[points.slice(0, 2)]];
  for (let k = 2; k < points.length; k += 2) {
    const [ax, ay] = points.slice(k - 2), [x, y, nx, ny] = points.slice(k), turn = nx === undefined ? 0 : Math.abs(Math.atan2((x - ax) * (ny - y) - (y - ay) * (nx - x), (x - ax) * (nx - x) + (y - ay) * (ny - y)));
    list.at(-1).push([x, y]);
    if (turn > .9) list.push([[x, y]]);
  }
  return list;
}

/** The strokes of a number. The pen is longer along the road than across it. So a line across the road is wider than one along it, and may take several strokes side by side. */
function numberOf(number) {
  const { lines, scale, pen, place, kind } = number, paths = lines.flatMap(pulls), snow = kind === 'snow', coats = snow ? SHOVELED : PAINTED, rows = [];
  coats.forEach(({ shift, wide, ...how }, coat) => paths.forEach((path, i) => {
    for (const [a, b, share] of cut(path, place, PULL, OVER, shift)) {
      const x = (b[0] - a[0]) * scale[0], y = (b[1] - a[1]) * scale[1], l = Math.hypot(x, y) || 1, broad = Math.hypot(y / l * pen[0], x / l * pen[1]) * wide;            // in meters on the road
      for (let k = 0, lanes = Math.max(Math.round(broad / BROAD), 1); k < lanes; k++) {
        const far = ((k + .5) / lanes - .5) * broad, beside = ([u, v]) => place(u - y / l * far / scale[0], v + x / l * far / scale[1]);
        rows.push(stroke(beside(a), beside(b), broad / lanes * (lanes > 1 ? 1.2 : 1), { ...how, order: (coat * .4 + (i + share) / paths.length) / 1.4 }));
      }
    }
  }));
  if (snow) for (const outline of outlineOf(number)) {
    const away = awayFrom(number);
    for (const [a, b] of cut(outline, place, BANK.pull, BANK.over)) {
      const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, out = away(x - (b[1] - a[1]) * .1, y + (b[0] - a[0]) * .1) > away(x, y);        // the outside is to the left
      const [p, q] = (out ? [a, b] : [b, a]).map(point => place(...point)), dx = q[0] - p[0], dz = q[2] - p[2], far = BANK.out / (Math.hypot(dx, dz) || 1);
      for (const end of [p, q]) { end[0] += dz * far; end[2] -= dx * far; }
      rows.push(stroke(p, q, BANK.wide * between(.7, 1.3), { brush: BRUSH.dab, dry: 0, order: between(.3, 1), ink: ink('bank') }));
    }
  }
  return rows;
}

/** The measure along the edge. */
const measure = line => birthdays().map(({ year, s }) => {
  const long = TICK[+(year % EVERY === 0)], half = line.width(s) / 2 - EDGE, [a, b] = [half, half - long].map(side => { const { x, y, z } = line.at(s, side); return [x, y, z]; });
  return stroke(a, b, .085, { brush: BRUSH.loaded, dry: .12, order: random(), ink: ink(line.kind(s) === 'snow' ? 'road' : 'paint') });
});

const VERTEX = /* glsl */`
attribute vec4 aSpot, aWay, aHow;
const vec3 COLOR[${INKS.length}] = vec3[](${INKS.map(({ color }) => vec3(...color))}), FORM[${INKS.length}] = vec3[](${INKS.map(({ up, lean, open }) => vec3(up, lean, open))});
void main() {
  gl_Position = vec4(2., 2., 2., 1.); vec3 P = aSpot.xyz, E = P - cameraPosition; float dist = length(E); if (dist > ${float(FAR)} || dot(E, uAhead) < -3.) return;
  vec4 r = hash4(aSpot.xz); int ink = int(aHow.w); vec3 form = FORM[ink];
  float here = clamp(arrived(P, .5) * 1.7 - aHow.z * .7, 0., 1.) * smoothstep(${float(FAR)}, ${float(FAR - 15)}, dist), flip = r.z < .5 ? 1. : -1.; if (here <= 0.) return;
  vec3 D = normalize(aWay.xyz), up = normalize(cross(cross(D, vec3(0., 1., 0.)), D)), N = normalize(up + cross(up, D) * form.y), S;
  float len = aSpot.w * smoothstep(0., .8, here), away = 1. - here;
  P += vec3(0., form.x, 0.) - D * (aSpot.w - len) * .5;                                         /* a stroke grows from its beginning */
  Stroke k = Stroke(P, N, D, vec3(0.), len, aWay.w, .06, aHow.x, 0., .15, 0., 0., COLOR[ink] * (.93 + .10 * r.y), vec3(form.z), lampsAt(P), r);
  place(P + landing(r, away * away) * .3, N, D, len / .90, k.wid / .74, position.xy, k.lift, .04, k.S); if (leads()) { shade(k, 0.); vDry = .26 + aHow.y; }
  vUv = brush(position.xy, k.brush, flip); vRelief *= vec4(1., flip, 1., flip);
}`;

export function makeMarks(kit) {
  const { info } = kit.stage.ground, line = makeLine(info.road, info.surface), rows = [...numbersOn(line).flatMap(numberOf), ...measure(line)];
  const attributes = Object.fromEntries(['aSpot', 'aWay', 'aHow'].map((name, i) => [name, new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(row => row[i])), 4)]));
  return { group: makeStrokes(kit, { name: 'marks on the road', count: rows.length, attributes, vertex: VERTEX }) };
}
