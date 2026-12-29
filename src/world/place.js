// One place on the island as three.js objects: its pieces, its windows, and what the game knows about it.
// Everything comes from art/ (see kit.py): the shapes in files, the facts (lamps, windows, panels, spots ...) in places.json.
import * as T from 'three';

const ROOMS = ['home', 'shop', 'church', 'shed', 'office', 'dark'];
const TREE_HEIGHT = { spruce: 6.2, pine: 6.4, birch: 5.6, bare: 5, oak: 5, palm: 6.8, poplar: 7.6, mesquite: 3.5 };

/* Which camera sees what. Everything else is on layer 0, for all of them. Layer 2 belongs to the look, see crowd.js. */
export const FINE_LAYER = 1;                           // small detail: not for mirrors and other side pictures
export const CLOSE_LAYER = 3;                          // the single pieces of a place near the camera, and what is too far away for a mirror
export const MIRROR_LAYER = 4;                         // the same place as one shape, see afar.js: up close only mirrors use that
const SLACK = 1;                                       // meters: when pieces become one shape, their corners move by less than this

// Blender's x east, y north, z up becomes the browser's x east, y up, z south
const turn = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), back = turn.clone().invert();
const vector = a => new T.Vector3(a[0], a[1], a[2]);
const chance = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

/** Where a node rests inside its parent. */
function restOf({ at, rot }) {
  const [x, y, z] = rot.map(degrees => degrees * Math.PI / 180);
  return new T.Matrix4().makeTranslation(...at).multiply(turn).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, z, 'ZYX'))).multiply(back);
}

/** For what stays where it is inside its parent: from now on nobody works that out again. Whoever moves it switches this back on, see makeMovable in places/index.js. */
export function standStill(object) {
  object.updateMatrix();
  object.matrixAutoUpdate = false;
}

/** The same for a group in which nothing is ever moved, whatever else comes into it: three.js would go through all of it in every picture. */
export function restForGood(group) {
  standStill(group);
  group.updateMatrixWorld(true);
  group.updateMatrixWorld = () => {};
}

/** Once the graphics card has the numbers, the page does not need to keep them. Where the browser can do that, their memory is free at once. */
function letGo() {
  const { buffer, byteLength } = this.array;
  this.array = null;
  if (byteLength === buffer.byteLength) buffer.transfer?.(0);
}

/** Turns unpacked arrays into a geometry. The painter adds way (where the strokes run) and coat (meters along and across them). whole, lists: see afar.js. */
export function geometryOf({ position, normal, tint, sky, lamp, way, coat, index, whole = index.length, lists = [whole, index.length - whole], slices }, { lo, hi }) {
  const g = new T.BufferGeometry(), attribute = (array, size, normalized) => new T.BufferAttribute(array, size, normalized).onUpload(letGo);
  g.setAttribute('position', attribute(position, 3));
  g.setAttribute('normal', attribute(normal, 4, true));
  g.setAttribute('tint', attribute(tint, 4, true));
  g.setAttribute('sky', attribute(sky, 4, true));
  g.setAttribute('lamp', attribute(lamp, 4, true));
  if (way) g.setAttribute('way', attribute(way, 4, true));
  if (coat) g.setAttribute('coat', attribute(coat, 2));
  g.setIndex(attribute(index, 1));
  Object.assign(g.userData, { whole: lists[0], lists, slices });
  chooseList(g, 0);
  g.boundingBox = new T.Box3(vector(lo), vector(hi));
  g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
  return g;
}

/** What is left of a geometry while its piece sleeps, see doze.js: how large it is, and how long its lists are. */
export function emptied({ boundingBox, boundingSphere, userData }) { return Object.assign(new T.BufferGeometry(), { boundingBox, boundingSphere, userData: { ...userData } }); }

/** A shape can have shorter lists of triangles behind the first one, see lighten in afar.js. level: draws that one from now on, or the last one that is there. */
export function chooseList(geometry, level) {
  const { lists, slices } = geometry.userData;
  geometry.userData.level = level;
  while (level > 0 && !lists[level]) level--;
  const from = lists.slice(0, level).reduce((sum, n) => sum + n, 0), count = lists[level];
  geometry.setDrawRange(from, count);
  Object.assign(geometry.userData, { from, count, cut: slices?.[level] });
}

/** Where every node of a place rests on the island. */
function restsOf(nodes) {
  const rests = {}, find = id => rests[id] ??= restOf(nodes[id]).premultiply(nodes[id].parent ? find(nodes[id].parent) : new T.Matrix4());
  Object.keys(nodes).forEach(find);
  return rests;
}

/** A window or a panel on another node, in the meters of this one. It may lie right in front of a wall here. */
function seenFrom(one, theirs, mine) {
  const m = mine.clone().invert().multiply(theirs), turned = a => vector(a).transformDirection(m).toArray();
  return { ...one, at: vector(one.at).applyMatrix4(m).toArray(), r: turned(one.r), u: turned(one.u) };
}

/**
 * What the background worker should know about each piece in a file of a place, in the order of the file.
 *   entry    from places.json. part: 'big' or 'fine'
 *   copies   { node: [matrix, ...] } for a node that is there several times
 * windows and panels: all of the place, as seen from this node. The painter keeps its strokes off them.
 * matrix: where the piece rests, for those that can move. rests: all places where it does. Glass has none, because from afar it cannot be seen.
 */
export function factsOf(name, entry, part, { phone, copies = {} }) {
  const facts = [], rests = restsOf(entry.nodes);
  for (const [node, { [part]: numbers = [] }] of Object.entries(entry.nodes)) for (const number of numbers) {
    const [windows, panels] = [entry.windows, entry.panels].map(list => list.map(one => one.node === node ? one : seenFrom(one, rests[one.node], rests[node]))), rest = rests[node].elements;
    facts[number] = {
      place: name, node, number, fine: part === 'fine', phone, windows, panels, alone: !!entry.alone,
      matrix: node === 'static' ? undefined : rest, rests: node.startsWith('clear') || entry.nodes[node].moves ? [] : copies[node]?.map(({ elements }) => elements) ?? [rest],
    };
  }
  return facts;
}

/** Nobody is at home behind this window. */
export const isDark = ({ room, seed, lit }) => room === 'dark' || seed >= lit;

/** All windows of a place as one mesh of quads. The attribute `pane` holds: seed, light on (0 or 1), room number, width / height. */
function windowsOf(list, matrixOf) {
  if (!list.length) return null;
  const quad = new T.PlaneGeometry(1, 1), mesh = new T.InstancedMesh(quad, undefined, list.length), pane = new Float32Array(list.length * 4), m = new T.Matrix4();
  list.forEach((w, i) => {
    const right = vector(w.r).multiplyScalar(w.w), up = vector(w.u).multiplyScalar(w.h), out = vector(w.r).cross(vector(w.u));
    mesh.setMatrixAt(i, m.copy(matrixOf(w.node)).multiply(new T.Matrix4().makeBasis(right, up, out).setPosition(...w.at)));
    pane.set([w.seed, isDark(w) ? 0 : w.power ?? 1, ROOMS.indexOf(w.room), w.w / w.h], i * 4);
  });
  quad.setAttribute('pane', new T.InstancedBufferAttribute(pane, 4));
  mesh.name = 'windows';
  mesh.computeBoundingSphere();
  standStill(mesh);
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
    standStill(node);
    (parent ? makeNode(parent) : group).add(node);
    return node;
  };
  Object.keys(entry.nodes).forEach(makeNode);
  standStill(group);
  group.updateMatrixWorld(true);
  group.userData.nodes = nodes;

  const still = new T.Matrix4(), matrixOf = id => nodes[id]?.matrixWorld ?? still;
  const placed = fact => ({ ...fact, place: name, p: vector(fact.at).applyMatrix4(matrixOf(fact.node)) });
  const spots = entry.spots.map(placed), edge = ground.info.size / 2;                  // the height map ends there, and beyond are only the small islands
  const trees = spots.filter(({ id }) => id.slice(0, 5) === 'tree_' && id.slice(5) in TREE_HEIGHT).map(({ id, p: { x, y, z }, h }) => {
    const kind = id.slice(5);
    return { kind, x, z, y: Math.max(Math.abs(x), Math.abs(z)) < edge ? ground.height(x, z) : y, seed: chance(x, z), h: h ?? TREE_HEIGHT[kind] * (.78 + .5 * chance(z, x)) };
  });
  const box = new T.Box3();
  for (const part of [entry.big, entry.fine]) if (part) for (const [id, { big = [], fine = [] }] of Object.entries(entry.nodes)) {
    for (const k of part === entry.big ? big : fine) box.union(new T.Box3(vector(part.pieces[k].lo), vector(part.pieces[k].hi)).applyMatrix4(matrixOf(id)));
  }
  return {
    name, alone: !!entry.alone, group, nodes, matrixOf, box, models: [], windows: windowsOf(entry.windows.filter(({ node }) => !entry.nodes[node]?.moves), matrixOf),
    lamps: entry.lamps.map(lamp => ({ ...placed(lamp), power: lamp.p })), spots, trees,
    panels: entry.panels.map(panel => ({ ...placed(panel), matrix: new T.Matrix4().makeBasis(vector(panel.r), vector(panel.u), vector(panel.n)).setPosition(...panel.at).premultiply(matrixOf(panel.node)) })),
    solids: entry.solids, floors: entry.floors, files: { big: entry.big, fine: entry.fine }, step: entry.step, entry,
  };
}

// What is outside the picture is left out by three.js. But it looks at a ball around each shape, and around a long wall that ball is huge.
// So here the boxes count, right before something is drawn: `picture` is what the camera sees that is drawing now.
const picture = new T.Frustum(), view = new T.Matrix4(), around = new T.Box3();
const lookThrough = ({ projectionMatrix, matrixWorldInverse }) => picture.setFromProjectionMatrix(view.multiplyMatrices(projectionMatrix, matrixWorldInverse));

/**
 * For a piece: outside the picture it has no triangles. cut: a large one that stands still is drawn from the first to the last of its slices in the picture, see slice in afar.js.
 * ink: only this share of its triangles is there yet, because a pencil is drawing it, see acts.js.
 */
function drawIfSeen(renderer, scene, camera) {
  const { boundingBox, drawRange, userData: { from, count, cut, ink = 1 } } = this.geometry;
  lookThrough(camera);
  drawRange.start = from;
  drawRange.count = picture.intersectsBox(around.copy(boundingBox).applyMatrix4(this.matrixWorld)) ? Math.round(count * ink / 3) * 3 : 0;
  if (!cut || !drawRange.count) return;
  // Only refine the main view once the models have risen to their final
  // heights. Mirrors and the light's cameras keep the original bounds.
  const refine = cut.finer && camera.isPerspectiveCamera && !camera.userData.rough && this.material.uniforms?.uRise?.value > 9;
  const { starts, boxes } = refine ? cut.finer : cut;
  const outside = i => { around.min.fromArray(boxes, i * 6); around.max.fromArray(boxes, i * 6 + 3); return !picture.intersectsBox(around); };
  let first = 0, end = starts.length - 1;
  while (first < end && outside(first)) first++;
  while (end > first && outside(end - 1)) end--;
  drawRange.start = from + starts[first];
  drawRange.count = starts[end] - starts[first];
}

/**
 * A whole place as one mesh, see afar.js. It has several lists of triangles, one shorter than the other. userData.rough of the mesh says which one is drawn, see sight.js. A camera with userData.rough = true gets the second one.
 * Of its list it draws the stretch from the first to the last piece in the picture, but the car always as a whole.
 */
function joinedMesh({ name, alone, box }, shape, pieces) {
  const geometry = geometryOf(shape, { lo: box.min.toArray(), hi: box.max.toArray() }), mesh = new T.Mesh(geometry), sizes = shape.starts;
  const boxes = pieces.map(({ geometry: { boundingBox }, matrixWorld }) => boundingBox.clone().applyMatrix4(matrixWorld).expandByScalar(SLACK));
  const outside = (i, rough) => !alone && (!rough && !pieces[i].visible || !picture.intersectsBox(boxes[i]));       // sight.js knows which pieces stand behind the hill, but it only asks for the eye, not for a mirror
  mesh.name = 'joined';
  mesh.userData = { place: name, node: 'static', afar: true, shadow: false, rough: 0, walls: shape.walls };                // its shadow would fall on its own pieces
  standStill(mesh);
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const starts = sizes[Math.min(camera.userData.rough ? 1 : mesh.userData.rough, sizes.length - 1)];
    let first = 0, end = pieces.length;
    lookThrough(camera);
    while (first < end && outside(first, camera.userData.rough)) first++;
    while (end > first && outside(end - 1, camera.userData.rough)) end--;
    geometry.setDrawRange(starts[first], starts[end] - starts[first]);
  };
  return mesh;
}

/**
 * Adds the big shapes ('big') or the small detail ('fine') to a place. Returns the new meshes. They have no material yet.
 * If the worker has joined the pieces, that shape comes first, and no camera sees the pieces before sight.js says so.
 */
export function addPieces(place, part, arrays) {
  const file = place.files[part], pieces = [], shape = arrays[file?.pieces.length];
  for (const [id, node] of Object.entries(place.entry.nodes)) for (const k of node[part] ?? []) {
    const mesh = pieces[k] = new T.Mesh(geometryOf(arrays[k], file.pieces[k]));
    mesh.name = id;
    mesh.userData = { place: place.name, node: id, number: k, fine: part === 'fine', moves: id !== 'static', clear: id.startsWith('clear'), acts: !!node.moves, lines: arrays[k].lines };
    if (!place.alone) mesh.onBeforeRender = drawIfSeen;
    if (part === 'fine') mesh.layers.set(FINE_LAYER); else if (shape) mesh.layers.disableAll();
    standStill(mesh);
    place.nodes[id].add(mesh);
    mesh.updateMatrixWorld(true);
  }
  if (part === 'big') for (const [id, { moves, big }] of Object.entries(place.entry.nodes)) {
    const list = moves && big?.length ? place.entry.windows.filter(({ node }) => node === id) : [], owner = pieces[big?.[0]];
    if (list.length) { owner.userData.panes = windowsOf(list, () => new T.Matrix4()); owner.add(owner.userData.panes); owner.userData.panes.updateMatrixWorld(true); }
  }
  const made = shape ? [joinedMesh(place, shape, pieces), ...pieces] : pieces;
  if (shape) {
    place.group.add(made[0]);
    made[0].updateMatrixWorld(true);
  }
  place.models.push(...made);
  return made;
}
