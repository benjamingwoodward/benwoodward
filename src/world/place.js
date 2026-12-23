// One place on the island as three.js objects: its pieces, its windows, and what the game knows about it.
// Everything comes from art/ (see kit.py): the shapes in files, the facts (lamps, windows, panels, spots ...) in places.json.
import * as T from 'three';

const ROOMS = ['home', 'shop', 'church', 'shed', 'office', 'dark'];
const TREE_HEIGHT = { spruce: 6.2, pine: 6.4, birch: 5.6, bare: 5, oak: 5 };
export const FINE_LAYER = 1;                           // small detail lives here, so that mirrors and other side pictures can leave it out

// Blender's x east, y north, z up becomes the browser's x east, y up, z south
const turn = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), back = turn.clone().invert();
const vector = a => new T.Vector3(a[0], a[1], a[2]);
const chance = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

/** Where a node rests inside its parent. */
function restOf({ at, rot }) {
  const [x, y, z] = rot.map(degrees => degrees * Math.PI / 180);
  return new T.Matrix4().makeTranslation(...at).multiply(turn).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, z, 'ZYX'))).multiply(back);
}

/** Once the graphics card has the numbers, the browser does not need to keep them. */
function letGo() { this.array = null; }

/**
 * Turns unpacked arrays into a geometry. The painter adds way (where the strokes run) and coat (meters along and across them).
 * whole: see coarse.js. Without it there is no coarse version.
 */
export function geometryOf({ position, normal, tint, sky, lamp, way, coat, index, whole = index.length }, { lo, hi }) {
  const g = new T.BufferGeometry(), attribute = (array, size, whole) => new T.BufferAttribute(array, size, whole).onUpload(letGo);
  g.setAttribute('position', attribute(position, 3));
  g.setAttribute('normal', attribute(normal, 4, true));
  g.setAttribute('tint', attribute(tint, 4, true));
  g.setAttribute('sky', attribute(sky, 4, true));
  g.setAttribute('lamp', attribute(lamp, 4, true));
  if (way) g.setAttribute('way', attribute(way, 4, true));
  if (coat) g.setAttribute('coat', attribute(coat, 2));
  g.setIndex(attribute(index, 1));
  g.setDrawRange(0, whole);
  g.userData = { whole, coarse: index.length - whole };
  g.boundingBox = new T.Box3(vector(lo), vector(hi));
  g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
  return g;
}

/**
 * What the painter should know about each piece in a file of a place, in the order of the file.
 *   entry      from places.json. part: 'big' or 'fine'
 *   matrixOf   (node) -> where it rests on the island. Only strokes need that, and only on what can move
 */
export function factsOf(name, entry, part, { phone, matrixOf }) {
  const facts = [];
  for (const [node, { [part]: numbers = [] }] of Object.entries(entry.nodes)) for (const number of numbers) {
    const windows = entry.windows.filter(window => window.node === node), matrix = node === 'static' ? undefined : matrixOf?.(node).elements;
    facts[number] = { place: name, node, number, fine: part === 'fine', phone, windows, matrix, alone: !!entry.alone };
  }
  return facts;
}

/** All windows of a place as one mesh of quads. The attribute `pane` holds: seed, light on (0 or 1), room number, width / height. */
function windowsOf(list, matrixOf) {
  if (!list.length) return null;
  const quad = new T.PlaneGeometry(1, 1), mesh = new T.InstancedMesh(quad, undefined, list.length), pane = new Float32Array(list.length * 4), m = new T.Matrix4();
  list.forEach((w, i) => {
    const right = vector(w.r).multiplyScalar(w.w), up = vector(w.u).multiplyScalar(w.h), out = vector(w.r).cross(vector(w.u));
    mesh.setMatrixAt(i, m.copy(matrixOf(w.node)).multiply(new T.Matrix4().makeBasis(right, up, out).setPosition(...w.at)));
    pane.set([w.seed, w.room !== 'dark' && w.seed < w.lit ? 1 : 0, ROOMS.indexOf(w.room), w.w / w.h], i * 4);
  });
  quad.setAttribute('pane', new T.InstancedBufferAttribute(pane, 4));
  mesh.name = 'windows';
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * Builds a place from its entry in places.json. The pieces follow with addPieces when their files are here.
 * alone: not a place on the island, but something that is moved or repeated, such as the car or a reindeer.
 */
export function makePlace(name, entry, ground) {
  const group = new T.Group(), nodes = {};
  group.name = name;
  const makeNode = id => {
    if (nodes[id]) return nodes[id];
    const node = nodes[id] = new T.Group(), parent = entry.nodes[id].parent;
    node.name = id;
    node.applyMatrix4(restOf(entry.nodes[id]));
    (parent ? makeNode(parent) : group).add(node);
    return node;
  };
  Object.keys(entry.nodes).forEach(makeNode);
  group.updateMatrixWorld(true);
  group.userData.nodes = nodes;

  const still = new T.Matrix4(), matrixOf = id => nodes[id]?.matrixWorld ?? still;
  const placed = fact => ({ ...fact, place: name, p: vector(fact.at).applyMatrix4(matrixOf(fact.node)) });
  const spots = entry.spots.map(placed), edge = ground.info.size / 2;                  // the height map ends there, and beyond are only the small islands
  const trees = spots.filter(({ id }) => id.slice(0, 5) === 'tree_' && id.slice(5) in TREE_HEIGHT).map(({ id, p: { x, y, z }, h }) => {
    const kind = id.slice(5);
    return { kind, x, z, y: Math.max(Math.abs(x), Math.abs(z)) < edge ? ground.height(x, z) : y, seed: chance(x, z), h: h ?? TREE_HEIGHT[kind] * (.78 + .5 * chance(z, x)), snow: x < -14 };
  });
  const box = new T.Box3();
  for (const part of [entry.big, entry.fine]) if (part) for (const [id, { big = [], fine = [] }] of Object.entries(entry.nodes)) {
    for (const k of part === entry.big ? big : fine) box.union(new T.Box3(vector(part.pieces[k].lo), vector(part.pieces[k].hi)).applyMatrix4(matrixOf(id)));
  }
  return {
    name, alone: !!entry.alone, group, nodes, matrixOf, box, models: [], windows: windowsOf(entry.windows, matrixOf),
    lamps: entry.lamps.map(lamp => ({ ...placed(lamp), power: lamp.p })), spots, trees,
    panels: entry.panels.map(panel => ({ ...placed(panel), matrix: new T.Matrix4().makeBasis(vector(panel.r), vector(panel.u), vector(panel.n)).setPosition(...panel.at).premultiply(matrixOf(panel.node)) })),
    solids: entry.solids, floors: entry.floors, files: { big: entry.big, fine: entry.fine }, step: entry.step, entry,
  };
}

/**
 * Draws only the coarse version of a shape where nobody can tell: far away, and in mirrors.
 * A camera can also insist, with userData.coarse = true or false.
 */
function saveTriangles(mesh) {
  const { geometry } = mesh, { whole, coarse } = geometry.userData;
  mesh.onBeforeRender = (renderer, scene, camera) => {
    if (camera.userData.coarse ?? mesh.userData.afar) geometry.setDrawRange(whole, coarse); else geometry.setDrawRange(0, whole);
  };
}

/** Adds the big shapes ('big') or the small detail ('fine') to a place. Returns the new meshes. They have no material yet. */
export function addPieces(place, part, arrays) {
  const made = [];
  for (const [id, node] of Object.entries(place.entry.nodes)) for (const k of node[part] ?? []) {
    const mesh = new T.Mesh(geometryOf(arrays[k], place.files[part].pieces[k]));
    mesh.name = id;
    mesh.userData = { place: place.name, node: id, number: k, fine: part === 'fine', moves: id !== 'static', clear: id.startsWith('clear'), lines: arrays[k].lines };
    if (part === 'fine') mesh.layers.set(FINE_LAYER);
    if (mesh.geometry.userData.coarse) saveTriangles(mesh);
    place.nodes[id].add(mesh);
    mesh.updateMatrixWorld(true);
    made.push(mesh);
  }
  place.models.push(...made);
  return made;
}
