// Things that are in the way: walls, posts, tree trunks. And things to drive on that are not the ground: bridge decks, jetties, ice.
// Everything is kept in squares, so that the car, loose things and the camera only ever look at the few that are nearby.
import { makeLine } from './road.js';

const SQUARE = 8, REACH = 3;                           // every square lists all things that come within REACH meters of it
const FOOT = 3;                                        // walls go this far below their base, because the ground beside a house is not level
const STAIR = .22, RAMP = .5;                          // a wheel climbs onto a solid this high, and onto a deck this high
const FROZEN_WEST_OF = -16;                            // the stream runs through snow there
const BOARD = 4;                                       // pictures wider than this stand on posts beside the road. The car fits below, the camera does not

/** A map of squares. Things need x, z and size (how far they reach from there). */
function makeSquares() {
  const squares = new Map(), none = [], key = (x, z) => Math.floor(x / SQUARE) * 4096 + Math.floor(z / SQUARE);
  const each = ({ x, z, size }, visit) => {
    const reach = REACH + size;
    for (let i = Math.floor((x - reach) / SQUARE); i <= Math.floor((x + reach) / SQUARE); i++) {
      for (let j = Math.floor((z - reach) / SQUARE); j <= Math.floor((z + reach) / SQUARE); j++) visit(i * 4096 + j);
    }
  };
  return {
    enter: thing => each(thing, k => { if (!squares.has(k)) squares.set(k, []); squares.get(k).push(thing); }),
    leave: thing => each(thing, k => { const here = squares.get(k), i = here?.indexOf(thing) ?? -1; if (i >= 0) here.splice(i, 1); }),
    near: (x, z) => squares.get(key(x, z)) ?? none,
  };
}

/**
 * list holds what place files call solids, in island coordinates (see collect): { at: [x, y, z], ax: [x, y, z], w, d, h }.
 * That is a box, w wide along ax and d deep, or a circle of diameter w if d is 0. Trees may add `crown`, the radius of their leaves, which only the camera avoids.
 * Out of each it makes a solid that also has: x, z, bottom, top, half (its half sizes, [0, 0] for a circle), radius (0 for a box) and off (true: ignore me for now).
 */
export function makeSolids(list = [], ground) {
  const squares = makeSquares(), all = [];

  const add = ({ m, place, at, ax = [1, 0, 0], w, d, h, crown = 0, cone = false, off = false }) => {
    const [x, y, z] = at, l = Math.hypot(ax[0], ax[2]) || 1, low = ground ? ground.height(x, z) : y;
    const half = d ? [w / 2, d / 2] : [0, 0], radius = d ? 0 : w / 2, size = Math.max(Math.hypot(...half), radius, crown);
    // They are asked thousands of times per second, and that is only cheap as long as all of them have the same fields in the same order
    const solid = {
      m, place, at, ax, w, d, h, crown, cone, off, x, z, ux: ax[0] / l, uz: ax[2] / l, half, radius, size, top: Math.max(y, low) + h,
      bottom: y > low + 1.5 ? y : Math.min(y, low) - FOOT,             // a beam high above the ground stays a beam: drive under it
      vx: 0, vz: 0,                                    // how fast it moves, see move
    };
    all.push(solid);
    squares.enter(solid);
    return solid;
  };

  const moving = new Set();
  /**
   * For things that move by themselves, like a gate or a truck. dt: the seconds since it was moved last. With that it does not only stand in the way, but pushes the car along, until
   * the next picture. y: where it ends below, if it goes up or down.
   */
  const move = (solid, x, z, yaw, dt = 0, y) => {
    if (dt > 0) { solid.vx = (x - solid.x) / dt; solid.vz = (z - solid.z) / dt; moving.add(solid); }
    squares.leave(solid);
    solid.x = x; solid.z = z;
    if (y !== undefined) { solid.bottom = y; solid.top = y + solid.h; }
    if (yaw !== undefined) { solid.ux = Math.cos(yaw); solid.uz = -Math.sin(yaw); }
    squares.enter(solid);
  };
  /** The car has felt them. Whatever goes on moving says so again. */
  const rest = () => { for (const solid of moving) solid.vx = solid.vz = 0; moving.clear(); };
  /** Takes something away for good. */
  const remove = solid => { squares.leave(solid); moving.delete(solid); const i = all.indexOf(solid); if (i >= 0) all.splice(i, 1); };

  list.forEach(add);
  return { all, add, move, rest, remove, /** All solids within reach of a point. Do not change the list. */ near: squares.near };
}

/**
 * What carries wheels and loose things: the ground, the frozen part of the stream, decks and jetties, and flat tops of low solids.
 * floors are what place files say, in island coordinates: { at, ax, w, d, slope (rise per meter), kind (a surface) }.
 */
export function makeFloor({ ground, solids, floors = [], frozen = true }) {
  const decks = makeSquares(), stream = makeLine(ground.info.stream, [[0, 'water']]), wet = new Map(), cell = (x, z) => Math.floor(x) * 4096 + Math.floor(z);

  // Which square meters touch the stream, and how far along it they are. Everywhere else nobody needs to ask.
  stream.points.forEach(([x, z, , half], i) => {
    const reach = half + 1.5;
    for (let a = Math.floor(x - reach); a <= x + reach; a++) for (let b = Math.floor(z - reach); b <= z + reach; b++) {
      const k = cell(a, b), old = wet.get(k), far = Math.hypot(a + .5 - x, b + .5 - z);
      if (!old || far < old.far) wet.set(k, { s: i / 2, far });
    }
  });

  /** How high the water of the stream stands here, or -Infinity beside it. */
  const streamLevel = (x, z) => {
    const near = wet.get(cell(x, z));
    if (!near) return -Infinity;
    const { s, distance } = stream.nearest(x, z, near.s);
    return distance < stream.width(s) / 2 + .5 ? stream.at(s).y : -Infinity;
  };
  const isIce = x => frozen && x < FROZEN_WEST_OF;

  const add = ({ at: [x, y, z], ax: [ax, , az] = [1, 0, 0], w, d, slope = 0, kind = 'wood' }) => {
    const l = Math.hypot(ax, az) || 1, deck = { x, y, z, ux: ax / l, uz: az / l, half: [w / 2, d / 2], slope, kind, size: Math.hypot(w, d) / 2 };
    decks.enter(deck);
    return deck;
  };
  floors.forEach(add);
  /** For decks that go up and down, turn or travel: what `add` has returned, and where its middle is now. slope: rise per meter, to its back. */
  const move = (deck, { x = deck.x, y = deck.y, z = deck.z, yaw, slope = deck.slope }) => {
    decks.leave(deck);
    Object.assign(deck, { x, y, z, slope });
    if (yaw !== undefined) { deck.ux = Math.cos(yaw); deck.uz = -Math.sin(yaw); }
    decks.enter(deck);
  };

  const floor = {
    add, move, remove: decks.leave,
    /** What the last height was: the surface of a deck or of ice, or null for the ground itself. */
    kind: null,
    /** The height that carries something here. `from` is how high it is now: what is much higher than that is a wall or a ceiling, not a floor. */
    height(x, z, from) {
      let h = ground.height(x, z);
      floor.kind = null;
      if (isIce(x)) { const level = streamLevel(x, z); if (level > h) { h = level; floor.kind = 'ice'; } }
      for (const deck of decks.near(x, z)) {
        const dx = x - deck.x, dz = z - deck.z, along = dx * deck.uz - dz * deck.ux, across = dx * deck.ux + dz * deck.uz, y = deck.y + deck.slope * along;
        if (y < h - .02 || y > from + RAMP || Math.abs(along) > deck.half[1] || Math.abs(across) > deck.half[0]) continue;
        h = y;
        floor.kind = deck.kind;
      }
      for (const { off, top, half, ux, uz, x: sx, z: sz } of solids.near(x, z)) {
        if (off || top <= h || top > from + STAIR || Math.min(half[0], half[1]) < .4) continue;
        const dx = x - sx, dz = z - sz;
        if (Math.abs(dx * ux + dz * uz) < half[0] && Math.abs(dz * ux - dx * uz) < half[1]) { h = top; floor.kind = 'wood'; }
      }
      return h;
    },
    /** How deep the height y is under water here. The sea and the river are at 0. */
    water: (x, z, y) => Math.max((isIce(x) ? 0 : Math.max(streamLevel(x, z), 0)) - y, 0),
  };
  return floor;
}

/** How far a point is from the outline of a box or circle (negative inside), and which way leads out. Fills and returns `out`: { gap, nx, nz }. */
export function outline(shape, x, z, out) {
  const dx = x - shape.x, dz = z - shape.z;
  if (shape.radius) {
    const l = Math.hypot(dx, dz) || 1e-9;
    out.gap = l - shape.radius; out.nx = dx / l; out.nz = dz / l;
    return out;
  }
  const { ux, uz, half } = shape, a = dx * ux + dz * uz, b = dz * ux - dx * uz;                          // the point in the box's own directions
  const overA = Math.abs(a) - half[0], overB = Math.abs(b) - half[1];
  let na = Math.sign(a) || 1, nb = Math.sign(b) || 1;
  if (overA > 0 && overB > 0) { out.gap = Math.hypot(overA, overB); na *= overA / out.gap; nb *= overB / out.gap; }
  else if (overA > overB) { out.gap = overA; nb = 0; }
  else { out.gap = overB; na = 0; }
  out.nx = na * ux - nb * uz; out.nz = na * uz + nb * ux;
  return out;
}

const spot = {}, FLAT = .03;                           // corners that touch within FLAT meters of each other count as one flat contact

/** Calls visit(x, z) for the four corners of a box. */
function corners({ x, z, ux, uz, half: [a, b] }, visit) {
  for (const p of [-a, a]) for (const q of [-b, b]) visit(x + p * ux - q * uz, z + p * uz + q * ux);
}

/**
 * Does a box with rounded corners (the car) touch a solid? box: { x, z, ux, uz, half, round }, its real size is half + round.
 * If so, fills `out` with the direction that frees the box (nx, nz), how deep they overlap (depth) and where (x, z), and returns true.
 */
export function touching(box, solid, out) {
  const dx = box.x - solid.x, dz = box.z - solid.z, reach = solid.size + box.half[0] + box.half[1] + box.round;
  if (dx * dx + dz * dz > reach * reach || solid.m === 'cloth') return false;                             // most are too far away, and cloth gives way
  return solid.radius ? byCircle(box, solid, out) : byBox(box, solid, dx, dz, out);
}

function byCircle(box, solid, out) {
  outline(box, solid.x, solid.z, spot);
  out.depth = box.round + solid.radius - spot.gap; out.nx = -spot.nx; out.nz = -spot.nz;
  out.x = solid.x - spot.nx * solid.radius; out.z = solid.z - spot.nz * solid.radius;
  return out.depth > 0;
}

/** Two boxes are apart if a line between them exists along one of their four directions. Otherwise the best of the four is the way out. */
function byBox(box, solid, dx, dz, out) {
  const cos = Math.abs(box.ux * solid.ux + box.uz * solid.uz), sin = Math.abs(box.ux * solid.uz - box.uz * solid.ux);
  const [a, b] = box.half, [c, d] = solid.half;
  let gap = -Infinity, bySolid = false;
  const line = (nx, nz, reach, fromSolid) => {
    const along = dx * nx + dz * nz, free = Math.abs(along) - reach;
    if (free > gap) { gap = free; out.nx = along < 0 ? -nx : nx; out.nz = along < 0 ? -nz : nz; bySolid = fromSolid; }
  };
  line(solid.ux, solid.uz, c + a * cos + b * sin, true);
  line(-solid.uz, solid.ux, d + a * sin + b * cos, true);
  line(box.ux, box.uz, a + c * cos + d * sin, false);
  line(-box.uz, box.ux, b + c * sin + d * cos, false);
  if (gap > box.round) return false;

  let count = 0, x = 0, z = 0;
  const meet = (px, pz, far, nx, nz) => {              // keep the closest point, or the middle of several that are equally close
    if (far > gap + FLAT) return;
    if (far < gap - FLAT) count = x = z = 0;
    if (far < gap) { gap = far; out.nx = nx; out.nz = nz; }
    count++; x += px; z += pz;
  };
  if (gap > 0) {                                       // only the rounded edge touches: find the closest pair of points
    gap = Infinity;
    corners(box, (px, pz) => { outline(solid, px, pz, spot); meet(px, pz, spot.gap, spot.nx, spot.nz); });
    corners(solid, (px, pz) => { outline(box, px, pz, spot); meet(px, pz, spot.gap, -spot.nx, -spot.nz); });
    if (gap > box.round) return false;
  } else {                                             // the corners that went in deepest
    const { nx, nz } = out, way = bySolid ? 1 : -1, clear = gap;
    gap = Infinity;
    corners(bySolid ? box : solid, (px, pz) => meet(px, pz, way * (px * nx + pz * nz), nx, nz));
    gap = clear;
  }
  out.depth = box.round - gap; out.x = x / count; out.z = z / count;
  return true;
}

/** Moves a point or direction from one of a place's nodes to island coordinates. rot is in Blender's degrees and directions. */
function toIsland(nodes, name, [x, y, z], isPoint) {
  for (let node = nodes[name]; node; node = nodes[node.parent]) {
    const [rx, ry, rz] = node.rot.map(degrees => degrees * Math.PI / 180);
    let a = x, b = -z, c = y;                          // Blender's x, y, z
    [b, c] = [b * Math.cos(rx) - c * Math.sin(rx), b * Math.sin(rx) + c * Math.cos(rx)];
    [a, c] = [a * Math.cos(ry) + c * Math.sin(ry), c * Math.cos(ry) - a * Math.sin(ry)];
    [a, b] = [a * Math.cos(rz) - b * Math.sin(rz), a * Math.sin(rz) + b * Math.cos(rz)];
    [x, y, z] = [a, c, -b];
    if (isPoint) { x += node.at[0]; y += node.at[1]; z += node.at[2]; }
  }
  return [x, y, z];
}

const CLOTH = /^(flag|sock|pennant)/;                  // these wave high above the road. They do not stop a car, but the camera goes around them

/** The box around a cloth as a solid. */
function clothOf(name, nodes, { pieces }) {
  const { lo, hi } = pieces[nodes[name].big[0]], [w, h, d] = hi.map((v, axis) => v - lo[axis]);
  return { m: 'cloth', at: toIsland(nodes, name, [lo[0] + w / 2, lo[1], lo[2] + d / 2], true), ax: toIsland(nodes, name, [1, 0, 0], false), w, d, h };
}

/** How tall a tree is if its place does not say, and how far its leaves reach, as a share of that. A bare one is mostly air. See art/places/grove.py. */
const TREES = { spruce: [7.6, .15], pine: [8, .26], birch: [6.8, .25], oak: [5.8, .42], bare: [6.4, .12] };

/** A tree as a solid. */
const trunk = (kind, at, h = TREES[kind][0]) => ({ at, w: .44, d: 0, h, crown: h * TREES[kind][1], cone: kind === 'spruce', m: 'tree' });

/** How far the leaves of a tree reach at the height y. A spruce is a cone, the others are a ball on a stem. */
export function crownAt({ top, h, crown, cone }, y) {
  const up = 1 - (top - y) / h;
  if (up < .05 || up > 1) return 0;
  return cone ? crown * Math.min(1.15 * (1 - up), 1) : crown * Math.sqrt(Math.max(1 - ((up - .64) / .38) ** 2, 0));
}

/**
 * Everything the places say about driving, in island coordinates, ready for makeDrive:
 *   solids  what the car bumps into, trees too      floors  decks to drive on      loose  things to knock over: { kind, x, y, z, yaw }
 * places: a list of { name, nodes, solids, floors, spots, big } as they come from the files, so nodes hold { at, rot, parent, big }.
 */
export function collect(places) {
  const solids = [], floors = [], loose = [];
  const sunk = places.flatMap(({ spots = [] }) => spots.filter(({ id }) => id === 'sunk'));               // there a rock has swallowed a tree
  const isSunk = (x, z) => sunk.some(({ at }) => Math.hypot(at[0] - x, at[2] - z) < .01);
  for (const { name, nodes, big, solids: walls = [], floors: decks = [], spots = [], panels = [] } of places) {
    for (const solid of walls) {
      const at = toIsland(nodes, solid.node, solid.at, true), ax = toIsland(nodes, solid.node, solid.ax, false);
      solids.push({ ...solid, place: name, at, ax });
    }
    for (const { node, at, r, w, h } of panels) {
      if (w < BOARD) continue;
      const [x, y, z] = toIsland(nodes, node, at, true);
      solids.push({ m: 'board', place: name, at: [x, y - h / 2, z], ax: toIsland(nodes, node, r, false), w, d: .3, h });
    }
    for (const id of Object.keys(nodes)) if (CLOTH.test(id) && nodes[id].big) solids.push({ ...clothOf(id, nodes, big), place: name });
    const kind = name === 'forest' ? 'ice' : 'wood';                                                      // the floor in the forest is a frozen pond
    for (const deck of decks) floors.push({ kind, ...deck, place: name });
    for (const { id, node, at, f = [0, 0, -1], h } of spots) {
      const [what, kind] = id.split('_'), [x, y, z] = toIsland(nodes, node, at, true);
      if (what === 'tree' && kind in TREES && !isSunk(x, z)) solids.push({ ...trunk(kind, [x, y, z], h), place: name });
      if (what !== 'prop') continue;
      const [ax, , az] = toIsland(nodes, node, f, false);
      loose.push({ kind, x, y, z, yaw: Math.atan2(-ax, -az) });
    }
  }
  return { solids, floors, loose };
}
