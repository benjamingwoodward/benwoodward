// node --test scripts/verify-return-path.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { Group } from 'three';
import { makeReturnLine } from '../src/world/return-line.js';
import { makeReturnGuide } from '../src/world/return-guide.js';
import { makeReturnPath } from '../src/world/return-path.js';
import { makeFloor, makeSolids, outline } from '../src/world/solids.js';

function scene(height = () => 2) {
  const ground = { info: {}, height };
  const solids = makeSolids([], ground), floor = makeFloor({ ground, solids });
  const car = { x: 0, y: 2, z: 0, yaw: 0 };
  const road = { at: s => ({ x: s, y: 2, z: -14 }) };
  return { ...makeReturnPath({ car, drive: { floor, solids }, road }), car, road, solids, floor };
}

function check(path, target) {
  assert.ok(path.length > 1 && !path.partial);
  const last = path.at(-1);
  assert.ok(Math.hypot(last.x - target.x, last.y - target.y, last.z - target.z) < .01);
  for (const [i, p] of path.entries()) {
    assert.ok(Number.isFinite(p.x + p.y + p.z));
    if (i) assert.ok(Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) < .75);
  }
}

test('A U-turn leaves the car forwards and stays on the same side across a small steering correction', () => {
  const { update, car, road } = scene();
  car.yaw = Math.PI - .02;
  const first = update(0, .016);
  car.yaw += .04;
  const next = update(0, .016);
  for (const path of [first, next]) {
    check(path, road.at(0));
    assert.ok(path[1].z > 0);
  }
  assert.ok(first[8].x * next[8].x > 0);
});

test('A blocked approach clears the wall and can shorten when the wall moves', () => {
  const { update, road, solids } = scene();
  const wall = solids.add({ at: [0, 2, -7], h: 4, w: 6, d: 3 });
  const path = update(0, .016);
  check(path, road.at(0));
  assert.ok(path.every(p => outline(wall, p.x, p.z, {}).gap >= 1.08));
  solids.move(wall, 10, -7);
  const shorter = update(0, .4);
  check(shorter, road.at(0));
  assert.ok(shorter.length < path.length);
});

test('A narrow alley behind the car calls for reversing instead of turning through a building', () => {
  const { update, road, solids, car } = scene();
  car.yaw = Math.PI;
  for (const x of [-2, 2]) solids.add({ at: [x, 2, -7], h: 4, w: 1, d: 40 });
  const path = update(0, .016);
  check(path, road.at(0));
  assert.ok(path.every(p => Math.abs(p.x) < .4 && p.z <= 0));
});

test('No shortcut through water or up a sheer slope', () => {
  for (const obstacle of [-1, 6]) {
    const { update, road } = scene((x, z) => Math.abs(x) < 3 && z > -9 && z < -5 ? obstacle : 2);
    const path = update(0, .016);
    check(path, road.at(0));
    assert.ok(path.every(p => p.y === 2));
  }
});

test('A bridge and the route underneath it stay on separate levels', () => {
  const { update, floor, car, road, reset } = scene();
  floor.add({ at: [0, 8, -7], w: 12, d: 26 });
  for (const y of [2, 8]) {
    reset();
    car.y = y;
    road.at = s => ({ x: s, y, z: -14 });
    const path = update(0, .016);
    check(path, road.at(0));
    assert.ok(path.every(p => p.y === y));
  }
});

test('Long routes have a finite horizon and a new departure clears the cache', () => {
  const { update, car, road } = scene();
  car.z = 100;
  const far = update(0, .016);
  assert.ok(far.partial && far.length > 2 && far.at(-1).z >= 40);
  assert.equal(update(0, .016), far);
  car.z = 0;
  check(update(3, .016), road.at(3));
});

test('On open ground the line leaves along the bonnet and ends in the direction of the road', () => {
  const { update, road, car } = scene();
  car.x = -23;
  car.yaw = -Math.PI / 2;
  road.at = s => ({ x: 0, y: 2, z: -s, yaw: 0 });
  const path = update(0, .016);
  check(path, road.at(0));
  assert.ok(path[1].x > car.x && Math.abs(path[1].z) < .1);
  assert.ok(path.at(-2).z > 0 && Math.abs(path.at(-2).x) < .1);
});

test('The paint follows the bend beyond the saved metre, even while fading', () => {
  const look = { scene: new Group() }, floor = { height: (x, z, y) => y };
  const road = { length: 80, at: s => ({ x: (s - 32) ** 2 / 100, y: 3 + s * .08, z: -s }) };
  const car = { ...road.at(32), x: -8, yaw: -Math.PI / 2 };
  const path = Array.from({ length: 17 }, (_, i) => ({ ...car, x: car.x + i / 2 }));
  const line = makeReturnLine({ look, drive: { floor }, car, road });
  const { geometry } = look.scene.children[0];
  const painted = () => {
    const { position, mark } = geometry.attributes;
    const indices = geometry.index.array.subarray(0, geometry.drawRange.count);
    return [...new Set(indices)].filter(i => mark.getX(i) === 0)
      .map(i => [position.getX(i), position.getY(i), position.getZ(i)]);
  };
  const follows = s => {
    const p = road.at(s);
    return painted().some(([x, y, z]) => Math.hypot(x - p.x, z - p.z) < .01 && Math.abs(y - p.y) < .2);
  };

  line.update(path, 1, .02, 32);
  assert.ok(follows(42) && follows(54), 'The light should follow the grade and curvature of the road');
  assert.equal(path.length, 17);
  assert.equal(path.at(-1).z, -32);
  line.update(path, .5, .05, null);
  assert.ok(follows(54), 'Rejoining should leave the paint in place during the fade');
  line.update(Object.assign([...path], { partial: true }), 1, .02, 32);
  assert.ok(!follows(42) && follows(32), 'An incomplete route must not imply a shortcut to the road');
  line.update([road.at(78), road.at(79)], 1, .02, 79);
  assert.ok(follows(80) && painted().every(([, , z]) => z >= -80));
  line.dispose();
  assert.equal(look.scene.children.length, 0);
});

test('Brief excursions, side lanes and a lower deck keep the right bookmark', () => {
  const road = { width: () => 6 }, car = { line: road };
  const pathfinder = { update: s => [{}, { s }], reset() {} };
  const line = { update() {}, hide() {} };
  const guide = makeReturnGuide({ road, car, pathfinder, line, finish: 900 });
  const at = (s, distance = 0, on = true) => ({ s, distance, on });
  const drive = (seconds, spot) => guide.track(seconds, spot, true, false);

  drive(1, at(0));
  drive(.3, at(0, 5));
  assert.equal(guide.target, 0);
  drive(.3, at(1));
  assert.equal(guide.target, null);
  assert.equal(guide.visible, false);

  car.line = {};
  drive(.9, at(2));
  assert.equal(guide.visible, true);
  car.line = road;
  assert.equal(drive(.5, at(1, 0, false)).on, false);
  assert.equal(drive(.5, at(190)).s, 1);
  assert.equal(guide.path.at(-1).s, 1);
  assert.equal(drive(.05, at(2)).on, true);
  assert.equal(guide.target, null);
  assert.ok(guide.opacity > 0 && guide.opacity < 1);

  // A fresh departure during that fade starts a fresh delay.
  drive(.1, at(2, 7, false));
  assert.equal(guide.visible, false);
  drive(1, at(2, 8, false));
  assert.equal(guide.path.at(-1).s, 2);
  guide.track(.1, at(30), false, false);
  assert.equal(guide.target, null);
  assert.equal(guide.visible, false);
});
