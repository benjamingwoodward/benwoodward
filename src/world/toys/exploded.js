// The car as an exploded drawing, like in an old workshop manual: every part has moved away from its place in a straight line, and a blue line shows the way back. It is made of a second car,
// of the pieces of its body, see pieces.js, and of what nobody ever sees: a frame, an engine and seats, see art/first/places/toys_apart.py.
import * as T from 'three';
import { makePieces } from './pieces.js';

/**
 * What comes off, in this order. says: what it is called. way: meters to the right, up and to the back, for the right side of the car, the left one goes the other way. pegs: where the lines
 * begin, from the middle of the car. Without them it is the middle of the part. at: where that is, if it is not the middle of the pegs.
 */
const PARTS = [
  { of: ['roof', 'spoiler'], says: 'Roof', at: [0, 1.8, .6], way: [0, 1.6, 0], pegs: [[.62, 1.74, -.3], [-.62, 1.74, -.3], [.62, 1.74, 1.9], [-.62, 1.74, 1.9]] },
  { of: ['hood'], says: 'Hood', at: [0, 1.1, -1.2], way: [0, .8, -1.3], pegs: [[.6, 1.1, -1], [-.6, 1.1, -1]] },
  { of: ['shield'], says: 'Windshield', at: [0, 1.45, -.6], way: [0, 1.15, -.6], pegs: [[0, 1.45, -.5]] },
  { of: ['door_f'], says: 'Front door', way: [1.7, 0, -.4] },
  { of: ['door_r'], says: 'Rear door', way: [1.7, 0, .5] },
  { of: ['fender'], says: 'Front fender', way: [1.25, 0, -1.1] },
  { of: ['quarter'], says: 'Rear quarter panel', way: [1.25, 0, 1.2] },
  { of: ['tailgate'], says: 'Tailgate', at: [0, 1.1, 1.95], way: [0, .1, 1.85], pegs: [[0, 1, 1.9]] },
  { of: ['spare'], says: 'Spare wheel', at: [0, 1.05, 2.25], way: [0, 0, .7], pegs: [] },
  { of: ['tail'], says: 'Rear bumper', way: [0, 0, 1.25], pegs: [[.42, .55, 1.7], [-.42, .55, 1.7]] },
  { of: ['lamps', 'brake', 'reverse', 'blink_l', 'blink_r'], says: 'Tail lights', at: [0, 1, 1.95], way: [0, .1, .8], pegs: [] },
  { of: ['grille', 'head'], says: 'Grille', way: [0, .05, -1.25], pegs: [[.55, .95, -1.6], [-.55, .95, -1.6]] },
  { of: ['bumper'], says: 'Front bumper', way: [0, 0, -2], pegs: [[.42, .55, -1.6], [-.42, .55, -1.6]] },
  { of: ['sill'], says: 'Sill', at: [.86, .36, 0], way: [.75, 0, 0], pegs: [] },
  { of: ['wheel_f'], says: 'Front wheel', way: [1.85, 0, -.6], pegs: [[.7, .42, -1.275]] },
  { of: ['wheel_r'], says: 'Rear wheel', way: [1.85, 0, .6], pegs: [[.7, .42, 1.275]] },
  { of: ['engine'], says: 'Engine', at: [0, .85, -1.2], way: [0, .5, -.3], pegs: [[.2, .6, -1.2], [-.2, .6, -1.2]] },
  { of: ['seats'], says: 'Seats', at: [0, 1, .4], way: [0, .55, .05], pegs: [[.55, .6, .1], [-.55, .6, .1]] },
];
const SIDES = [['r', 1], ['l', -1]];
const TINY = .001;                                     // as small as that, and inside the car, all of it is drawn once before anybody needs it. So the first picture has not to wait for the graphics card

/** things: the copies of frame, engine, seats, lining, hub and stick, see copies.js. */
export function makeExploded({ stage, twin, put }, { frame: [frame], engine: [engine], seats: [seats], lining: [lining], hub: [hub], stick }) {
  const group = new T.Group(), pieces = makePieces(stage), known = { engine, seats }, nodes = {}, meshes = {}, body = [], way = new T.Vector3(), turn = new T.Matrix4(), RIGHT = new T.Vector3(1, 0, 0);
  let double = null, parts = null, drawn = 0;
  group.visible = false;
  group.add(frame, engine, seats, ...stick);
  for (const one of [frame, engine, seats, lining, hub]) one.visible = true;
  put(group);

  /** Finds or makes what a part consists of. Some of it is in the second car, and moves by its matrix. */
  function find(name, shapes) {
    if (nodes[name]) return { node: nodes[name] };
    if (known[name]) return { thing: known[name] };
    const thing = Object.assign(new T.Mesh(shapes[name], meshes.static.material), { name, userData: { moves: true } });
    group.add(thing);
    return { thing, middle: shapes[name].boundingBox.getCenter(new T.Vector3()).toArray() };
  }

  function assemble(shapes) {
    double = twin();
    double.group.traverse(one => { if (one.name) (one.isMesh ? meshes : nodes)[one.name] ??= one; if (/^(static|joined)$/.test(one.name)) body.push(one); });
    nodes.tailgate.add(lining);
    nodes.spare.add(hub);
    parts = PARTS.map(({ of, says, at, way: [x, y, z], pegs }) => {
      const [first] = of, pair = !(nodes[first] ?? known[first] ?? shapes[first]);
      const sides = pair ? SIDES.map(([side, sign]) => {
        const all = of.map(name => find(/_[fr]$/.test(name) ? name + side : `${name}_${side}`, shapes));
        return { all, way: [x * sign, y, z], pegs: pegs?.map(([a, b, c]) => [a * sign, b, c]) ?? [all[0].middle] };
      }) : [{ all: of.map(name => find(name, shapes)), way: [x, y, z], pegs }];
      for (const [i, one] of sides.entries()) {
        const mean = one.pegs?.length ? [0, 1, 2].map(k => one.pegs.reduce((sum, peg) => sum + peg[k], 0) / one.pegs.length) : [0, 0, 0];
        one.at = new T.Vector3(...(at ? [at[0] * (pair ? SIDES[i][1] : 1), at[1], at[2]] : mean));
      }
      return { name: first, says, k: 0, sides, stands: first.startsWith('wheel') };
    });
    group.add(double.group);
  }

  return {
    /** What it consists of, in the order in which it comes off, as soon as work() has said true. k: how far each part is on its way, 0 to 1. */
    get parts() { return parts; },
    /** Every part with its name, and where it is on the island right now: [{ says, at }]. */
    get names() {
      const lid = parts?.find(({ name }) => name === 'tailgate');
      return parts?.flatMap(({ name, says, sides, k, stands }) => sides.map(({ at, way: [x, y, z] }) => {
        const [a, b, c] = name === 'spare' ? lid.sides[0].way.map(v => v * lid.k) : [0, 0, 0];                                 // the spare wheel hangs on the tailgate
        return { says, at: new T.Vector3(at.x + x * k + a, at.y + y * k + b + (stands ? 0 : frame.position.y), at.z + z * k + c).applyMatrix4(group.matrixWorld) };
      })) ?? [];
    },
    /** Call in every frame until it returns true. */
    work() {
      if (drawn > 1) return true;
      if (parts) { group.visible = !drawn++; group.scale.setScalar(group.visible ? TINY : 1); this.pose(0); return false; }
      const shapes = pieces.work();
      if (shapes) assemble(shapes);
      return false;
    },
    /** Shows this instead of the car, or the car again. */
    show(yes) {
      group.visible = yes;
      stage.carModel.group.visible = !yes;
    },
    /** Puts every part where its k says. up: how high all but the wheels hang, in meters. turned: how far the wheel in front on the right has been turned, in radians. */
    pose(up, turned = 0) {
      const { position, quaternion } = stage.carModel.group;
      group.position.copy(position);
      group.quaternion.copy(quaternion);
      double.follow();
      for (const one of body) one.visible = false;
      frame.position.y = up;
      let used = 0;
      for (const { sides, k, stands, name } of parts) for (const { all, pegs, way: [x, y, z] } of sides) {
        const rise = stands ? 0 : up, long = Math.hypot(x, y, z) * k;
        for (const { thing, node } of all) {
          if (thing) { thing.position.set(x * k, y * k + rise, z * k); continue; }
          const { elements } = node.matrix;
          elements[12] += x * k; elements[13] += y * k + (name === 'spare' ? 0 : rise); elements[14] += z * k;                       // the spare wheel hangs on the tailgate and rises with it
        }
        for (const [a, b, c] of pegs) {
          const line = stick[used++];
          line.visible = long > .05;
          line.position.set(a, b + rise, c);
          line.scale.set(Math.max(long, .01), 1, 1);
          line.quaternion.setFromUnitVectors(RIGHT, way.set(x, y, z).normalize());
        }
      }
      while (used < stick.length) stick[used++].visible = false;
      nodes.wheel_fr.children[0].matrix.multiply(turn.makeRotationX(-turned));
    },
  };
}
