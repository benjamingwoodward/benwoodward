// The car as an exploded drawing, like in an old workshop manual: every part has moved away from its place in a straight line, and a blue line shows the way back. It is made of a second car,
// of the pieces of its body, see pieces.js, and of what nobody ever sees: a frame, an engine and seats, see art/places/toys_apart.py.
import * as T from 'three';
import { CLOSE_LAYER } from '../place.js';
import { smooth } from '../places/motion.js';
import { mix } from './moves.js';
import { makePieces } from './pieces.js';

/**
 * What comes off, in this order. way: meters to the right, up and to the back, for the right side of the car, the left one goes the other way. pegs: where the lines begin, from
 * the middle of the car. Without them it is the middle of the part.
 */
const PARTS = [
  { of: ['roof', 'spoiler'], way: [0, 1.8, 0], pegs: [[.62, 1.74, -.3], [-.62, 1.74, -.3], [.62, 1.74, 1.9], [-.62, 1.74, 1.9]] },
  { of: ['hood'], way: [0, .85, -1.45], pegs: [[.6, 1.1, -1], [-.6, 1.1, -1]] },
  { of: ['shield'], way: [0, 1.15, -.6], pegs: [[0, 1.45, -.5]] },
  { of: ['door_f'], way: [1.7, 0, -.4] },
  { of: ['door_r'], way: [1.7, 0, .5] },
  { of: ['fender'], way: [1.25, 0, -1.25] },
  { of: ['quarter'], way: [1.25, 0, 1.4] },
  { of: ['tailgate'], way: [0, .1, 2.3], pegs: [[0, 1, 1.9]] },
  { of: ['spare'], way: [0, 0, .85], pegs: [] },
  { of: ['tail'], way: [0, 0, 1.5], pegs: [[.42, .55, 1.7], [-.42, .55, 1.7]] },
  { of: ['lamps', 'brake', 'reverse', 'blink_l', 'blink_r'], way: [0, .1, 1], pegs: [] },
  { of: ['grille', 'head'], way: [0, .05, -1.5], pegs: [[.55, .95, -1.6], [-.55, .95, -1.6]] },
  { of: ['bumper'], way: [0, 0, -2.4], pegs: [[.42, .55, -1.6], [-.42, .55, -1.6]] },
  { of: ['sill'], way: [.75, 0, 0], pegs: [] },
  { of: ['wheel_f'], way: [1.85, 0, -.6], pegs: [[.7, .42, -1.275]] },
  { of: ['wheel_r'], way: [1.85, 0, .6], pegs: [[.7, .42, 1.275]] },
  { of: ['engine'], way: [0, .5, -.3], pegs: [[.2, .6, -1.2], [-.2, .6, -1.2]] },
  { of: ['seats'], way: [0, .55, .05], pegs: [[.55, .6, .1], [-.55, .6, .1]] },
];
const SIDES = [['r', 1], ['l', -1]];
const TINY = .001;                                     // as small as that, and inside the car, all of it is drawn once before anybody needs it. So the first picture has not to wait for the graphics card

/** A second car. While the first one is far away from the camera, sight.js hides the pieces of it, but not those of this one. */
function another(twin) {
  const double = twin();
  double.group.traverse(({ isMesh, layers }) => { if (isMesh && !layers.mask) layers.set(CLOSE_LAYER); });
  return double;
}

/** things: the copies of frame, engine, seats, lining, hub and stick, see copies.js. */
export function makeExploded({ stage, twin, put }, { frame: [frame], engine: [engine], seats: [seats], lining: [lining], hub: [hub], stick }) {
  const group = new T.Group(), pieces = makePieces(stage), known = { engine, seats }, nodes = {}, meshes = {}, way = new T.Vector3(), turn = new T.Matrix4(), RIGHT = new T.Vector3(1, 0, 0);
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
    double = another(twin);
    double.group.traverse(one => { if (one.name) (one.isMesh ? meshes : nodes)[one.name] ??= one; });
    nodes.tailgate.add(lining);
    nodes.spare.add(hub);
    parts = PARTS.map(({ of, way: [x, y, z], pegs }) => {
      const [first] = of, pair = !(nodes[first] ?? known[first] ?? shapes[first]);
      const sides = pair ? SIDES.map(([side, sign]) => {
        const all = of.map(name => find(/_[fr]$/.test(name) ? name + side : `${name}_${side}`, shapes));
        return { all, way: [x * sign, y, z], pegs: pegs?.map(([a, b, c]) => [a * sign, b, c]) ?? [all[0].middle] };
      }) : [{ all: of.map(name => find(name, shapes)), way: [x, y, z], pegs }];
      return { name: first, k: 0, sides, stands: first.startsWith('wheel') };
    });
    group.add(double.group);
  }

  return {
    /** What it consists of, in the order in which it comes off, as soon as work() has said true. k: how far each part is on its way, 0 to 1. */
    get parts() { return parts; },
    /** Ink for whatever else is drawn. */
    get ink() { return meshes.static.material; },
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
      meshes.static.visible = meshes.joined.visible = false;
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

const DEEP = .15;                                      // meters from the back of the spare wheel to its middle
const OVER = 2.3, NOSE = { y: 1.02, z: -2.2 };         // meters: so high it flies over the car, and there it sits in front, from the middle of the car

/** The spare wheel once more. It can miss its place, and sit down on the nose of the car. hub: its inside, see toys_apart.py. arrives(place): 0 at the back, 1 on the nose. */
export function makeStray({ stage, twin }, hub, arrives) {
  const { group: car } = stage.carModel, { group: double } = another(twin), group = new T.Group(), home = new T.Vector3();
  const real = car.getObjectByName('spare'), wheel = double.getObjectByName('spare');
  let place = 0, from = 0, goal = 0, gap = 0, t = 1, long = 1;                                   // gap: meters that it still hangs behind the car

  for (let one = wheel; one !== double; one = one.parent) home.applyMatrix4(one.matrix);
  home.z += DEEP;
  wheel.matrix.makeTranslation(0, 0, -DEEP);           // it turns around its middle
  double.removeFromParent();
  hub.visible = true;
  wheel.add(hub);
  group.add(wheel);
  group.visible = false;
  car.add(group);

  function put(where, behind) {
    const a = Math.PI * where;
    place = where;
    group.position.set(home.x * (1 - where), mix(home.y, NOSE.y, where) + OVER * Math.sin(a), mix(home.z, NOSE.z, (1 - Math.cos(a)) / 2) + behind);
    group.rotation.x = -a;                             // its outside looks away from the car, all the way
  }
  function show(yes) { group.visible = yes; real.visible = !yes; }

  return {
    /** It is not where it belongs. */
    get astray() { return group.visible; },
    /** It hangs behind the car, so many meters from its place. */
    hang(meters) { gap = meters; put(0, gap); show(true); },
    /** It flies to 0, the back, or 1, the nose. */
    go(to, seconds) { from = place; goal = to; long = seconds; t = 0; },
    tick(dt) {
      if (t >= 1) return;
      t = Math.min(t + dt / long, 1);
      const part = smooth(0, 1, t);
      put(mix(from, goal, part), gap * (1 - part));
      if (t < 1) return;
      gap = 0;
      show(goal > 0);
      arrives(goal);
    },
    /** It is at home at once. */
    rest() { t = 1; gap = 0; put(0, 0); show(false); },
  };
}
