// Offline checks for the baked island. No Chrome, renderer or art tools required.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { chapters } from '../src/data/chapters.ts';
import { checkTrip } from '../src/lib/trip.ts';
import { pointsOf, toText } from '../src/lib/way.ts';
import { makeRoad } from '../src/world/road.js';
import { districts, distance, original } from '../src/world/route.js';
import { unpackLand } from '../src/world/unpack.js';
import { full } from '../src/world/voyage/storyboard.js';

const world = (file) => readFileSync(new URL('../public/world/' + file, import.meta.url));
const info = JSON.parse(world('island.json'));
const road = makeRoad(info);
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('The main road is 3.9 km and preserves the scale and stopping points of all ten districts', () => {
  assert.equal(road.length, 3900);
  assert.equal(road.points.length, 7801);
  assert.deepEqual(
    chapters.map((c) => c.from),
    [0, 417, 721, 939, 1335, 1714, 2190, 2582, 3031, 3463],
  );
  let length = 0;
  for (let i = 1; i < road.points.length; i++) {
    const [x, z, y] = road.points[i],
      [px, pz, py] = road.points[i - 1];
    const ds = Math.hypot(x - px, z - pz);
    assert.ok(Math.abs(ds - 0.5) < 0.002, 'station spacing at ' + i / 2);
    assert.ok(Math.abs(y - py) / ds <= 0.18, 'grade at ' + i / 2);
    assert.ok(Math.abs(road.bend(i / 2)) < 1 / 6.5, 'bend at ' + i / 2);
    length += ds;
  }
  assert.ok(Math.abs(length - road.length) < 1.5);
  for (const [, , start, end, at] of districts) {
    assert.equal(distance(end) - distance(start), end - start);
    assert.equal(original(at), start);
  }
});

test('Porvoo has the same half-metre samples, chapel lane, river lane and ground grid as 229bf4b', () => {
  // Reference hashes include the heights and widths of the road, and every
  // height and occupancy bit in the 78 by 134 metre village rectangle.
  const through = info.road.slice(1110 * 2, 1312 * 2 + 1);
  assert.equal(through.length, 405);
  assert.equal(digest([through, info.lanes.chapel, info.lanes.river]), 'ee41633699bf5f3debd8ed977f3ac9c01f322d785940a7d7591681b49ab56c47');
  const { land } = JSON.parse(world('places.json'));
  const { heights, covered } = unpackLand(gunzipSync(world('land.bin')), land, info);
  const grid = [];
  for (let z = -190; z < 239; z++)
    for (let x = -105; x < 145; x++) {
      const i = (info.n / 2 - 1 - z) * info.n + info.n / 2 + x;
      grid.push(heights[i], covered[i]);
    }
  assert.equal(digest(grid), 'a780d2f1f4a03651e260f08eb1ba847ec9c89a87e32db2d964659bc0efae1318');
});

test('Both levels of the viaduct can be selected, driven in either direction and resumed independently', () => {
  const lower = road.at(939),
    upper = road.at(3031);
  assert.equal(lower.x, upper.x);
  assert.equal(lower.z, upper.z);
  assert.ok(upper.y - lower.y > 23);
  for (const here of [939, 3031]) {
    for (const side of [-1, 0, 1])
      for (const sign of [-1, 1]) {
        let last = 3970 - here;
        for (let i = -12; i <= 12; i++) {
          const s = here + (sign * i) / 2,
            { x, y, z } = road.at(s, side);
          last = road.nearest(x, z, last, y).s;
          assert.ok(Math.abs(last - s) < 0.1);
          assert.ok(Math.abs(road.closest(x, z, y).s - s) < 0.1);
        }
      }
  }
});

test('The storm track is still a flat, closed 66.5 metre loop', () => {
  const { track } = road.lanes;
  assert.equal(track.length, 66.5);
  assert.equal(track.round, true);
  assert.deepEqual(track.at(track.length), track.at(0));
  assert.ok(track.points.every((p) => p[2] === track.points[0][2]));
});

test('Earlier trips keep their original coordinates, new ones reach both headlands and the summit', () => {
  for (const v of [1, 2]) {
    assert.deepEqual(pointsOf(toText(100.25, -75.5, 1.2, v), v), [{ x: 100.25, z: -75.5, t: 1.2 }]);
  }
  const samples = [0, 213, 711, 939, 2070, 2780, 3031, 3540, 3900].map((s) => road.at(s));
  const way = samples.map(({ x, z }) => toText(x, z, 1)).join('');
  const trip = checkTrip({ v: 3, s: 3900, far: 3900, way });
  assert.deepEqual(trip, { v: 3, s: 3900, far: 3900, way });
  pointsOf(trip.way).forEach(({ x, z }, i) => assert.ok(Math.hypot(x - samples[i].x, z - samples[i].z) < 0.12));
});

test('All the supplied long biography survives in the driving captions', () => {
  const copy = full.cues.map((c) => c.text).join(' ');
  assert.equal(copy.split(/\s+/).length, 1868);
  assert.equal(new Set(full.cues.map((c) => c.index + '-' + c.paragraph)).size, 53);
  assert.equal(full.cues.at(-1).text, 'I’m looking forward to finding out.');
});
