// Offline checks for the baked island. No Chrome, renderer or art tools required.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { CatmullRomCurve3, DoubleSide, Frustum, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { frontages } from '../art/frontages.mjs';
import { chapters } from '../src/data/chapters.ts';
import { checkTrip } from '../src/lib/trip.ts';
import { pointsOf, toText } from '../src/lib/way.ts';
import { lighten } from '../src/world/afar.js';
import { acre } from '../src/world/countryside/acre.js';
import { andes } from '../src/world/countryside/andes.js';
import { easternDetails } from '../src/world/countryside/eastern-details.js';
import { middleDetails } from '../src/world/countryside/middle-details.js';
import { westernDetails } from '../src/world/countryside/western-details.js';
import { reactor, shelter, shelterPad } from '../src/world/glances.js';
import { makeLight, toward } from '../src/world/light.js';
import { coverShelter } from '../src/world/look/earth.js';
import { AIR, MORNING, hoursOf } from '../src/world/look/hours.js';
import { MODEL_STROKES } from '../src/world/look/crowd.js';
import { FAR, Strokes, islandFacts, paintPart } from '../src/world/look/painter.js';
import { plantsOf } from '../src/world/look/trees/planting.js';
import { paintWindows } from '../src/world/look/windows.js';
import { cutIntoPatches, PRECISION } from '../src/world/patches.js';
import { addPieces, factsOf, makePlace } from '../src/world/place.js';
import { facePlanes } from '../src/world/places/face-planes.js';
import { lineOf } from '../src/world/places/motion.js';
import { prepareScenery } from '../src/world/places/still-cast.js';
import { makeRoad } from '../src/world/road.js';
import { districts, distance, location, original } from '../src/world/route.js';
import { harborPoint, isBeach, makeShore } from '../src/world/sea/shore.js';
import { makeFloor, makeSolids, outline } from '../src/world/solids.js';
import { headMesh } from '../src/world/streets/porcelain.js';
import { prepareTrackBed } from '../src/world/track-bed.js';
import { heightReader, unpackLand, unpackPieces } from '../src/world/unpack.js';
import { direct } from '../src/world/voyage/shots.js';
import { full, short, fullReactor, shortReactor, fullSearch, shortSearch } from '../src/world/voyage/storyboard.js';
import { spoken } from '../src/world/voyage/reader.js';
import { story, written } from '../src/data/story.ts';
import { closerAt } from '../src/data/closer.ts';

const world = (file) => readFileSync(new URL('../public/world/' + file, import.meta.url));
const info = JSON.parse(world('island.json'));
const road = makeRoad(info);
const { land, places } = JSON.parse(world('places.json'));
const surface = unpackLand(gunzipSync(world('land.bin')), land, info);
prepareTrackBed(surface, info, places);
const { heights, covered } = surface;
const height = heightReader(info, heights);
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('A low flyover keeps the local sun and the high views still get their own shadows', () => {
  const sun = new Vector3(), lights = makeLight({ uSun: { value: sun } }, hoursOf(info), AIR, MORNING);
  for (const s of [431, 2880, 3595, 3730]) {
    lights.cut(s);
    const local = sun.clone(), shadow = lights.next[0].clone();
    lights.cut(s, .002);
    assert.ok(sun.distanceTo(local) < .005 && lights.next[0].equals(shadow), 'low flight at ' + s);
    lights.cut(s, 1);
    assert.ok(sun.distanceTo(toward(...AIR.sun)) < .001);
    lights.cut(s, 1, true);
    assert.ok(sun.distanceTo(toward(...MORNING.sun)) < .001);
  }
});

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
  const grid = [];
  for (let z = -190; z < 239; z++)
    for (let x = -105; x < 145; x++) {
      const i = (info.n / 2 - 1 - z) * info.n + info.n / 2 + x;
      grid.push(heights[i], covered[i]);
    }
  assert.equal(digest(grid), 'a780d2f1f4a03651e260f08eb1ba847ec9c89a87e32db2d964659bc0efae1318');
});

test('Finer phone bounds in Porvoo skip only triangles wholly outside the frame', () => {
  const entry = places.ch_snowtown, { file, pieces } = entry.big;
  const raw = unpackPieces(gunzipSync(world(file.split('?')[0])), pieces, entry.step);
  const models = phone => {
    const arrays = raw.map((part, i) => lighten({ ...part, index: part.index.slice() }, [], entry.nodes.static.big.includes(i), phone));
    return addPieces(makePlace('ch_snowtown', entry, { info, height }), 'big', arrays).filter(m => m.name === 'static');
  };
  const phone = models(true), desktop = models(false);
  const camera = new PerspectiveCamera(64, 390 / 844, .3, 2200), picture = new Frustum(), corner = new Vector3();
  const span = (mesh, rise, rough = false) => {
    mesh.material.uniforms = { uRise: { value: rise } };
    camera.userData.rough = rough;
    mesh.onBeforeRender(null, null, camera);
    return { ...mesh.geometry.drawRange };
  };
  let skipped = 0;
  for (const [k, mesh] of phone.entries()) {
    const { index, attributes: { position } } = mesh.geometry;
    assert.deepEqual(index.array, desktop[k].geometry.index.array);
    for (const s of [1120, 1240, 1250, 1260, 1270, 1280, 1300]) {
      const p = road.at(s - 10), q = road.at(s);
      camera.position.set(p.x, p.y + 3.85, p.z);
      camera.lookAt(q.x, q.y + 1.25, q.z);
      camera.updateMatrixWorld();
      picture.setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const base = span(desktop[k], 99), fine = span(mesh, 99);
      assert.deepEqual(span(mesh, 1), base, 'rising map');
      assert.deepEqual(span(mesh, 99, true), base, 'mirror');
      assert.ok(!fine.count || (fine.start >= base.start && fine.start + fine.count <= base.start + base.count));
      for (let i = base.start; i < base.start + base.count; i += 3) {
        if (i >= fine.start && i < fine.start + fine.count) continue;
        const outside = plane => [0, 1, 2].every(j => plane.distanceToPoint(corner.fromBufferAttribute(position, index.getX(i + j))) < 0);
        assert.ok(picture.planes.some(outside), `Visible triangle lost at ${s} m`);
        skipped++;
      }
    }
  }
  assert.ok(skipped > 0);
});

test('Both wheel tracks stay at road level beside the harbour and on both sides of the workshop wall', () => {
  // The two carriageways pass within centimetres of each other in plan.
  // A centreline test alone misses a drop beneath the outside wheels.
  for (const [start, end] of [[110, 131], [212, 227], [453, 482]]) {
    for (let s = start; s <= end; s += 0.25) {
      const limit = road.width(s) / 2 - 0.55;
      for (const side of [-limit, -0.775, 0, 0.775, limit]) {
        const { x, y, z } = road.at(s, side);
        const gap = Math.abs(height(x, z) - y);
        assert.ok(gap < 0.06, `Road at ${s} m, offset ${side} m, differs from grade by ${gap.toFixed(3)} m`);
      }
    }
  }
});

function checkClearance(buildings) {
  for (const shape of buildings.all)
    assert.ok([shape.x, shape.z, shape.bottom, shape.top, shape.size, shape.ux, shape.uz].every(Number.isFinite), 'Invalid collision shape');
  for (const [name, line] of Object.entries({ main: road, ...road.lanes })) {
    for (let s = 0; s < line.length; s += 0.25) {
      const { x, y, z } = line.at(s);
      for (const shape of buildings.near(x, z)) {
        if (shape.top <= y + 0.21 || shape.bottom >= y + 2) continue;
        const gap = outline(shape, x, z, {}).gap - line.width(s) / 2;
        assert.ok(Number.isFinite(gap) && gap >= 0.1, `${shape.place ?? shape.at} at ${name} ${s} m has ${gap.toFixed(2)} m of clearance`);
      }
    }
  }
}

test('Street furniture and foundations clear both verges of the road and every side lane', () => {
  checkClearance(makeSolids(frontages(road).solids));
});

test('Roadside scenes have finite geometry and leave the main road and side lanes clear', () => {
  const ground = { info, height }, solids = makeSolids([], ground), floor = makeFloor({ ground, solids });
  // Collect the same batches as the gallery without compiling a shader.
  function checkMesh(name, geometry) {
    const { position } = geometry.attributes;
    assert.ok(position.count && position.array.every(Number.isFinite), name);
    geometry.dispose();
  }
  const ctx = {
    road, height, solids, floor, ...acre(road, height),
    display(name, batch) { checkMesh(name, batch.finish()); },
    motion({ mesh }) { checkMesh(mesh.name, mesh.geometry); mesh.material.dispose(); },
  };
  for (const build of [westernDetails, middleDetails, easternDetails]) build(ctx, { U: {}, GLSL: { LIT: '' } });
  checkClearance(solids);

  // The vans drive out over the cliff edge. Follow each path across the
  // apron, then verify that the new deck stops before the paved road.
  for (const id of ['van0', 'van1']) {
    const { points } = places.ch_market.acts.find(a => a.node === id);
    const path = new CatmullRomCurve3(points.map(([x, z, y]) => new Vector3(x, y, -z)));
    for (const { x, y, z } of path.getSpacedPoints(80))
      assert.ok(Math.abs(floor.height(x, z, y) - y) < .12, `${id} off the loading apron at ${x}, ${z}`);
  }
  for (let s = 770; s <= 860; s += .25) {
    for (const side of [-.5, 0, .5]) {
      const { x, y, z } = road.at(s, road.width(s) * side);
      assert.equal(floor.height(x, z, y), height(x, z), `Apron on the road at ${s} m`);
    }
  }
});

test('Portraits have a closed surface with no collapsed triangles at the chin or the crown', () => {
  function closed(points, indices) {
    const edges = new Set();
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const ab = new Vector3().subVectors(points[b], points[a]);
      const ac = new Vector3().subVectors(points[c], points[a]);
      assert.ok(ab.cross(ac).lengthSq() > 0, `collapsed face at ${a}, ${b}, ${c}`);
      for (const [u, v] of [[a, b], [b, c], [c, a]]) {
        const key = u * points.length + v;
        assert.ok(!edges.has(key), `duplicate edge ${u} to ${v}`);
        edges.add(key);
      }
    }
    for (const key of edges) {
      const u = Math.floor(key / points.length), v = key % points.length;
      assert.ok(edges.has(v * points.length + u), `open edge ${u} to ${v}`);
    }
  }
  for (const options of [{}, { slim: true }, { young: true }, { elder: true }]) {
    const points = [], indices = [];
    facePlanes(indices, (x, y, z) => points.push(new Vector3(x, y, z)), options);
    closed(points, indices);
  }
  const small = headMesh(), positions = small.attributes.position;
  closed(Array.from({ length: positions.count }, (_, i) => new Vector3().fromBufferAttribute(positions, i)), small.index.array);
  small.dispose();
});

test('Every pencil stroke on the drafting table has two visible triangles in drawing order', () => {
  const entry = places.ch_observatory, { file, pieces } = entry.big;
  const shapes = unpackPieces(gunzipSync(world(file.split('?')[0])), pieces, entry.step);
  const facts = factsOf('ch_observatory', entry, 'big', { phone: true });
  const { position: p, index } = shapes[facts.findIndex(piece => piece.node === 'sketch')];
  const order = index.slice();
  prepareScenery(shapes, facts);
  assert.deepEqual(index, order);
  assert.equal(index.length, 58 * 6);
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2];
    const area = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]);
    assert.ok(area > .0001, 'missing or backwards stroke at triangle ' + i / 3);
  }
});

test('Roadside trees and shrubs follow the regraded land around New York and Texas', () => {
  const ground = { info, height };
  for (const name of ['ch_crossroads', 'ch_desert']) {
    const place = makePlace(name, places[name], ground);
    const plants = plantsOf(place, ground).filter(p => p.tree || p.kind === 'bush');
    assert.ok(plants.some(p => p.kind === 'mesquite'), name);
    for (const { x, y, z, kind } of plants) {
      assert.equal(y, height(x, z), `${kind} at ${x}, ${z} is off the ground`);
    }
  }
});

test('All eight Texas prickly pears reach the soil without burying their lower pads', () => {
  const entry = places.ch_desert, { file, pieces } = entry.big;
  const shapes = unpackPieces(gunzipSync(world(file.split('?')[0])), pieces, entry.step);
  prepareScenery(shapes, factsOf('ch_desert', entry, 'big', { phone: true }));
  const centres = [
    [116.6, 209.8], [114.6, 225.6], [120.8, 222.7], [178.6, 206.2],
    [185.6, 204], [191, 198.2], [202.4, 218.6], [189, 221.5],
  ];
  for (const [x, z] of centres) {
    let base = Infinity;
    for (const n of entry.nodes.static.big) {
      const { position: p, tint } = shapes[n];
      for (let i = 0, j = 3; i < p.length; i += 3, j += 4) {
        // Only leaves count. The brickwork at the entrance shares this footprint.
        if (tint[j] === 9 && Math.hypot(p[i] - x, p[i + 2] - z) < 1) base = Math.min(base, p[i + 1]);
      }
    }
    const depth = height(x, z) - base;
    assert.ok(depth > 0 && depth < .3, `Prickly pear at ${x}, ${z} is ${depth} m into the soil`);
  }
});

test('The stone footing of the red cottage reaches the ground at all four corners', () => {
  const [x, y, z] = location(1084, [99.4, 26.86, 60.05]);
  for (const dx of [-1.85, 1.85]) {
    for (const dz of [-2.8, 2.8]) {
      const grade = height(x + dx, z + dz);
      assert.ok(grade >= y - 3.98 && grade < y, `Ground at the corner is ${grade} m high`);
    }
  }
});

test('The garage drive passes between the two end posts of the pond fence', () => {
  const entry = places.ch_workshop, { file, pieces } = entry.big;
  const shapes = unpackPieces(gunzipSync(world(file.split('?')[0])), pieces, entry.step);
  prepareScenery(shapes, factsOf('ch_workshop', entry, 'big', { phone: true }));
  const workshop = makePlace('ch_workshop', entry, { info, height });
  const meshes = addPieces(workshop, 'big', shapes).filter(mesh => mesh.name === 'static');
  for (const mesh of meshes) mesh.material.side = DoubleSide;
  // Look along the driveway at the height of the top rail.
  const hits = (side) => {
    const lane = road.lanes.garage, a = lane.at(1.5, side), b = lane.at(6, side);
    const ray = new Raycaster(new Vector3(a.x, 5.23, a.z), new Vector3(b.x - a.x, 0, b.z - a.z).normalize(), 0, 4.5);
    return ray.intersectObjects(meshes).length > 0;
  };
  for (const side of [-2.9, 2.25]) assert.ok(hits(side), 'Missing end post at ' + side);
  for (const side of [-1.8, -1, 0, .5, 1.8]) assert.ok(!hits(side), 'Fence in the drive at ' + side);
});

test('The phone can hold the paint for every place, including moving windows and optional models', () => {
  const phone = true, island = islandFacts(info, heights, places, phone);
  let total = 0;
  const panes = (mesh) => {
    if (!mesh) return;
    const strokes = new Strokes(256, FAR.models);
    paintWindows(mesh, strokes);
    total += strokes.count;
  };
  for (const [name, entry] of Object.entries(places)) {
    const place = makePlace(name, entry, { info, height });
    panes(place.windows);
    for (const kind of ['big', 'fine']) {
      if (!entry[kind]) continue;
      const { file, pieces } = entry[kind];
      const shapes = unpackPieces(gunzipSync(world(file.split('?')[0])), pieces, entry.step);
      const facts = factsOf(name, entry, kind, { phone });
      prepareScenery(shapes, facts);
      for (const strokes of paintPart(shapes, facts, island)) total += strokes?.count ?? 0;
      if (kind === 'big') for (const mesh of addPieces(place, kind, shapes)) panes(mesh.userData.panes);
    }
  }
  assert.ok(total <= MODEL_STROKES.phone, `Need ${total} strokes, have ${MODEL_STROKES.phone}`);
});

test('Every terrain patch finishes blending at the position and normal of the next mesh', () => {
  for (const [patch, { fine, rough, horizon }] of cutIntoPatches(surface).entries()) {
    for (const [before, after] of [[fine, rough], [rough, horizon]]) {
      // Follow the actual triangle order, skipping the faces which disappear
      // when two of their vertices converge on the same coarser vertex.
      let to = 0;
      const at = (i, axis) => before.position[3 * i + axis] + before.collapse[4 * i + axis] / PRECISION;
      const same = (i, j) => [0, 1, 2].every((a) => Math.abs(at(i, a) - at(j, a)) < 1 / PRECISION);
      for (let start = 0; start < before.index.length; start += 3) {
        const [a, b, c] = before.index.subarray(start, start + 3);
        if (same(a, b) || same(b, c) || same(a, c)) continue;
        for (const i of [a, b, c]) {
          const j = after.index[to++];
          assert.equal(before.collapse[i * 4 + 3], patch);
          for (let d = 0; d < 3; d++) {
            assert.ok(Math.abs(at(i, d) - after.position[j * 3 + d]) <= 0.5 / PRECISION);
            assert.equal(before.slope[i * 3 + d], after.normal[j * 3 + d]);
          }
        }
      }
      assert.equal(to, after.index.length);
    }
  }
});

test('The Andes meet the hiker’s boots and stay clear of the harbour bend', () => {
  const harbor = places.ch_harbor;
  const walker = harbor.acts.find(a => a.node === 'walker');
  assert.ok(walker.flat, 'keep the hiker upright while climbing');
  const path = new CatmullRomCurve3(walker.points.map(([x, z, y]) => new Vector3(x, y, -z)));
  const footsteps = path.getSpacedPoints(walker.points.length * 12);
  const material = new MeshBasicMaterial({ side: DoubleSide });
  for (const phone of [false, true]) {
    const meshes = [];
    andes({ phone, display: (_, b) => meshes.push(new Mesh(b.finish(), material)) }, harbor);
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    const surface = ({ x, z }) => {
      ray.ray.origin.set(x, 20, z);
      return ray.intersectObjects(meshes)[0]?.point.y;
    };
    for (const [i, foot] of footsteps.entries()) {
      const offset = surface(foot) - foot.y;
      assert.ok(Math.abs(offset) < .05, 'trail sample ' + i + ' off by ' + offset);
    }
    for (let s = 100; s <= 142; s += .5) {
      assert.equal(surface(road.at(s, road.width(s) / 2)), undefined, 'road at ' + s);
    }
    for (const mesh of meshes) mesh.geometry.dispose();
  }
  material.dispose();
});

test('The paper boat can find its way to the relocated harbour from the open sea', () => {
  const berth = harborPoint(-124.4, -88.2);
  assert.ok(isBeach(berth.x, berth.z));
  assert.ok(height(berth.x, berth.z) < 0);
  const solids = makeSolids(Object.values(places).flatMap((p) => p.solids.filter((v) => v.node === 'static')));
  const shore = makeShore({ ground: { info, height }, solids });
  assert.ok(Number.isFinite(shore.wind(-239, -221, harborPoint(-133, -82)).far));
});

test('The lift follows the station cables from the pickup ring to the top of the snow run', () => {
  const { nodes, acts, spots } = places.ch_mountains;
  const path = lineOf(acts.find(a => a.node === 'trolley').way);
  const start = path.at(0, new Vector3()), end = path.at(path.length, new Vector3());
  const pad = id => new Vector3(...spots.find(s => s.id === id).at);
  const hook = pad('hook');
  const above = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < .002 && p.y > q.y;
  assert.ok(start.distanceTo(new Vector3(...nodes.trolley.at)) < .002, 'trolley starts at its mount');
  assert.ok(above(start, hook), 'sling hangs over the orange ring');
  assert.ok(Math.abs(height(hook.x, hook.z) - hook.y) < .02, 'snow meets the pickup ring');
  assert.ok(above(end, pad('ledge')), 'trolley stops over the ledge');
  assert.ok(above(end, road.lanes.snowboard.at(3.2)), 'ledge meets the downhill run');

  const ring = acts.find(a => a.node === 'chair0').ring;
  const base = new Vector3(...nodes.chair0.at);
  // The outgoing and returning cables straddle the wheel at the valley station.
  const across = lineOf([ring[0], ring.at(-2)]);
  assert.ok(Math.abs(across.length - 3) < .002);
  const wheel = across.at(across.length / 2, new Vector3());
  assert.ok(above(wheel, base) && Math.abs(wheel.y - base.y - .1) < .002, 'chairs turn around the station wheel');
});

test('The Texas sign, idle telephone and empty chair fit even in portrait', () => {
  const desk = places.ch_desert.spots.find(s => s.id === 'desk').at;
  const sign = [[180, 26.13, 224.45], [180, 24.24, 227.95]];
  const chair = [desk, [166.66, 22.54, 212.26], [166.76, 23.08, 211.8]];
  for (const aspect of [390 / 844, 1, 4 / 3, 16 / 9]) {
    for (const [elapsed, corners] of [[545, sign], [549.4, sign], [549.5, chair], [555.65, chair]]) {
      const { pose } = direct({ sample: full.sample(elapsed), elapsed, mode: 'full', road, aspect });
      const camera = new PerspectiveCamera(pose.lens, aspect, .3, 2200);
      camera.position.set(...pose.at);
      camera.lookAt(...pose.look);
      camera.updateMatrixWorld();
      for (const point of corners) {
        const p = new Vector3(...point).project(camera);
        assert.ok(Math.abs(p.x) < .95 && Math.abs(p.y) < .65 && Math.abs(p.z) < 1, `Out of frame at ${elapsed}s, aspect ${aspect}`);
      }
    }
  }
});

test('The clinic shelter excludes grass on the slab and frames both faces throughout the shot', () => {
  const [meter, side, angle] = shelter, p = road.at(meter, side);
  const turn = p.yaw + Math.PI / 2 + angle, c = Math.cos(turn), s = Math.sin(turn);
  const local = (x, y, z) => new Vector3(p.x + x * c + z * s, p.y + .24 + y, p.z - x * s + z * c);
  for (const n of [info.n, info.n / 2]) {
    const land = new Uint16Array(4 * n * n), step = info.size / n;
    coverShelter({ land, n }, info.size, road);
    const mask = ({ x, z }) => {
      const k = Math.floor((info.size / 2 - z) / step) * n + Math.floor((info.size / 2 + x) / step);
      assert.equal(land[4 * k] | land[4 * k + 1] | land[4 * k + 2], 0);
      return land[4 * k + 3];
    };
    for (const x of [-.45, 0, .45]) for (const z of [-.45, 0, .45]) {
      assert.equal(mask(local(x * shelterPad.width, 0, z * shelterPad.depth)), 0x3c00);
    }
    for (const z of [-1, 1]) assert.equal(mask(local(0, 0, z * shelterPad.depth)), 0);
    assert.equal(mask(road.at(meter)), 0);
  }
  for (const aspect of [390 / 844, 1, 16 / 9, 844 / 390]) {
    for (let elapsed = 608.5; elapsed < 613.1; elapsed += .25) {
      const { pose } = direct({ sample: full.sample(elapsed), elapsed, mode: 'full', road, aspect });
      const camera = new PerspectiveCamera(pose.lens, aspect, .3, 2200);
      camera.position.set(...pose.at);
      camera.lookAt(...pose.look);
      camera.updateMatrixWorld();
      for (const face of [local(.24, 1.27, -.18), local(1.43, 1.63, .46)]) {
        const v = face.project(camera);
        assert.ok(Math.abs(v.x) < .84 && Math.abs(v.y) < .62 && Math.abs(v.z) < 1, `Face cropped at ${elapsed}s, aspect ${aspect}`);
      }
    }
  }
});

test('The Redo shot includes both the parcel pickup and its release onto the belt', () => {
  const { start, ring } = full.parts.find(p => p.id === 'city');
  const { nodes, acts } = places.ch_city;
  const belt = acts.find(a => a.node === 'first' && a.do === 'path');
  // Follow the actual arrival of the trunk at the claw (places/city.js).
  let pickup = start;
  while (pickup < ring && full.sample(pickup).s < distance(1193.2)) pickup += 1 / 30;
  const { x, y, z, yaw } = road.at(full.sample(pickup).s, 1.1);
  const trunk = [x + 2.35 * Math.sin(yaw), y + 1.3, z + 2.35 * Math.cos(yaw)];
  for (const aspect of [390 / 844, 16 / 9]) {
    for (const [elapsed, parcel] of [[pickup, trunk], [ring + belt.wait, nodes.first.at]]) {
      const { pose } = direct({ sample: full.sample(elapsed), elapsed, mode: 'full', road, aspect });
      const camera = new PerspectiveCamera(pose.lens, aspect, .3, 2200);
      camera.position.set(...pose.at);
      camera.lookAt(...pose.look);
      camera.updateMatrixWorld();
      for (const point of [nodes.arm_base.at, parcel]) {
        const p = new Vector3(...point).project(camera);
        assert.ok(Math.abs(p.x) < .95 && Math.abs(p.y) < .95 && Math.abs(p.z) < 1, `Out of shot at ${elapsed}s, aspect ${aspect}`);
      }
    }
  }
});

test('The drone clears a parked car throughout its flight over the lab', () => {
  const { points } = places.ch_city.acts.find((act) => act.node === 'drone');
  const path = new CatmullRomCurve3(points.map(([x, z, y]) => new Vector3(x, y, -z)), true);
  for (const { x, y, z } of path.getSpacedPoints(144)) {
    assert.ok(y - height(x, z) >= 3, `Low pass at ${x}, ${z}`);
  }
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

test('The tally strokes sit above the ground and both entrances meet the running surface', () => {
  const [cx, y, cz] = places.ch_mountains.nodes.strokes.at;
  const { position } = surface;
  let inside = 0;
  for (let i = 0; i < position.length; i += 3) {
    const r = Math.hypot(position[i] - cx, position[i + 2] - cz);
    if (r > 12.65) continue;
    assert.ok(position[i + 1] < y + 0.055, 'soil above track or snow');
    if (r < 8.25) inside++;
  }
  assert.ok(inside > 0);
  const { n, size } = info;
  for (let i = -25; i <= 25; i++) for (let j = -25; j <= 25; j++) {
    if (Math.hypot(i, j) > 25) continue;
    const x = cx + i / 2, z = cz + j / 2;
    const cell = Math.floor((size / 2 - z) * n / size) * n + Math.floor((size / 2 + x) * n / size);
    assert.equal(covered[cell], 1, 'grass in the lane');
    assert.ok(Math.abs(height(x, z) - y - 0.055) < 0.01);
  }
  for (const lane of [road.lanes.tracklink, road.lanes.trackout]) {
    for (const side of [-1, 0, 1]) {
      let last;
      for (let s = 0; s <= lane.length; s += 0.25) {
        const { x, z } = lane.at(s, side), h = height(x, z);
        if (s) assert.ok(Math.abs(h - last) < 0.05, 'step on a track entrance');
        last = h;
      }
    }
  }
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
  const paragraphs = story.flatMap(chapter => chapter.paragraphs);
  assert.equal(full.cues.map(c => c.text).join(' '), paragraphs.join(' '));
  assert.equal(new Set(full.cues.map(c => c.index + '-' + c.paragraph)).size, paragraphs.length);
  const spokenText = full.cues.map(c => spoken(c.text)).join(' ');
  assert.equal(spokenText.split(' ').length, 1876);
  assert.match(spokenText, /I was born in London in two thousand three/);
  assert.match(spokenText, /at BYU.*one million dollars.*general manager of Storefront at Redo, where I’m responsible for a billion-dollar business line/);
  assert.doesNotMatch(spokenText, /\[|\]|\$|\d/);
  for (const film of [full, short]) {
    const copy = film.cues.map(c => c.text).join(' ');
    assert.match(copy, /would I have made that walk\? I honestly don’t know\./);
    assert.match(copy, /I could’ve done that yesterday\..*What’s worth building in the first place\?.*sheet of graph paper/);
    assert.equal(film.cues.at(-1).text, 'I owe a great deal to two people who did.');
  }
});

test('The workshop leads to the search, then the first shipment, in both edits', () => {
  const query = 'how to make money online fast';
  assert.match(written.join(' '), /taught myself to code/);
  assert.match(written.join(' '), /working toward building a thorium reactor.*online store.*five figures/);
  assert.ok(closerAt('market').pages.some(p => p.says.includes(query)));
  for (const [film, mode, shot] of [[full, 'full', fullSearch], [short, 'short', shortSearch]]) {
    const copy = film.cues.map(c => c.text).join(' ');
    assert.match(copy, /to code.*bigger.*more complicated.*working toward building a thorium reactor.*Chile.*fifteen-year-old American.*how to make money online fast.*online store.*five figures/);
    const time = (shot.from + shot.end) / 2;
    assert.ok(shot.end - shot.from >= 3);
    assert.ok(film.sample(time).cue.text.includes(query));
    const view = (elapsed, camera = 0, calm = false) => direct({ mode, elapsed, camera, calm, road, aspect: 390 / 844, sample: film.sample(elapsed) });
    assert.equal(view(time).id, 'search');
    assert.notEqual(view(time, 1).id, 'search');
    assert.notEqual(view(time, 0, true).id, 'search');
    assert.ok(shot.end < film.parts[2].ring + 2.65);
    assert.notEqual(view(film.parts[2].ring + 2.65).id, 'search');
  }
});

test('The flyover reveals both towers and keeps the dome and THORIUM sign in frame', () => {
  const { x, z, yaw } = road.at(reactor.s, reactor.side);
  const world = p => new Vector3(...p)
    .applyAxisAngle(new Vector3(0, 1, 0), yaw + Math.PI / 2 + reactor.yaw)
    .add(new Vector3(x, reactor.deck, z));
  for (const [film, mode, shot] of [[full, 'full', fullReactor], [short, 'short', shortReactor]]) {
    assert.ok(film.sample(shot.from).cue.text.includes('thorium reactor'));
    assert.equal(shot.end, film.parts[2].start);
    for (const aspect of [390 / 844, 9 / 16, 1, 4 / 3, 16 / 9]) {
      for (const t of [0, .25, .5, .75, .999]) {
        const elapsed = shot.from + (shot.end - shot.from) * t;
        const { id, pose } = direct({ mode, elapsed, sample: film.sample(elapsed), aspect, road, camera: 0, calm: false });
        assert.equal(id, 'reactor');
        const camera = new PerspectiveCamera(pose.lens, aspect, .3, 2200);
        camera.position.set(...pose.at);
        camera.lookAt(...pose.look);
        camera.updateMatrixWorld();
        const marks = [[3.2, 23, 1.48], [3.2, 10, 9.45], [23.13, 8, 9.3]];
        if (t === 0) marks.push([-16.3, 29, -2.15], [-5.8, 35.1, -12.72]);
        for (const point of marks) {
          const p = world(point).project(camera);
          assert.ok(Math.abs(p.x) < .97 && Math.abs(p.y) < .83 && Math.abs(p.z) < 1, `${mode} at ${elapsed}, aspect ${aspect}: ${point}`);
        }
      }
    }
  }
});

test('The short film holds the Texas counter in view as the run rate is announced', () => {
  const part = short.parts.find(p => p.id === 'desert');
  const { wait, seconds } = places.ch_desert.acts.find(a => a.node === 'sales' && a.do === 'count');
  const reveal = part.actionAt + wait + seconds;
  const board = makePlace('ch_desert', places.ch_desert, { info, height }).panels.find(p => p.id === 'num:sales');
  for (const elapsed of [reveal, reveal + 2]) {
    const sample = short.sample(elapsed);
    assert.ok(sample.rests && sample.cue?.text.includes('$1M'), 'show the total with its line at ' + elapsed);
    for (const aspect of [390 / 844, 16 / 9]) {
      const { pose } = direct({ sample, elapsed, mode: 'short', road, aspect, camera: 0, calm: false });
      assert.ok(pose, 'hold on the counter');
      const camera = new PerspectiveCamera(pose.lens, aspect, .3, 2200);
      camera.position.set(...pose.at);
      camera.lookAt(...pose.look);
      camera.updateMatrixWorld();
      for (const x of [-.5, .5]) for (const y of [-.5, .5]) {
        const p = new Vector3(board.w * x, board.h * y, 0).applyMatrix4(board.matrix).project(camera);
        assert.ok(Math.abs(p.x) < .95 && Math.abs(p.y) < .8 && Math.abs(p.z) < 1, 'fit the whole number above the caption');
      }
    }
  }
});
