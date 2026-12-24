// What answers when somebody touches the island: the letter boxes, the photos, loose things, animals and machines, trees, the water, and the car.
//
// A line goes from the eye through the point that was touched. Everything that can answer is a ball or a turned box whose place is known anyway, so
// nothing is drawn or read back for this. The nearest one is meant, unless the ground, a wall or a tree is in front of it. Fingers are thick, so if
// the line meets nothing, what it passes closely counts too.
import { Box3, Matrix4, Ray, Vector3 } from 'three';
import { insideApp } from './apps.js';
import { signFor } from './signs.js';
import { crownAt } from './solids.js';

const MOUSE = [0, 8], FINGER = [0, 8, 16, 24];         // pixels beside a thing that still mean it, tried one after the other
const FAR = 80;                                        // meters: further away nobody would see a tree shake or a splash
const PAUSE = .1, RESTS = 1.5;                         // seconds between two looks under the mouse, and after which a mouse that rests is forgotten on the road
const LETTER_BOX = new Box3(new Vector3(-.72, -.45, -1.4), new Vector3(.72, .75, .1));                     // around the door with the name
const DEFENDER = new Box3(new Vector3(-1, .2, -2.3), new Vector3(1, 2.1, 2.3));

/** island: from openIsland. hud: see ui/hud.js. canvas: the picture. play: lets a sound be heard, see sound.js. */
export function makeTouch({ island, hud, canvas, play }) {
  const { stage, look, life, drive: { car, props, solids, floor } } = island, { camera } = stage;
  const ray = new Ray(), eye = ray.origin, local = new Ray(), inverse = new Matrix4(), around = new Box3(), point = new Vector3(), boxes = new Map();
  let pixel = 0;                                       // how wide a pixel is one meter away from the eye, in meters
  let mouse = null, moved = false, rested = 0, wait = 0, shown = null;           // where the mouse is, or null. shown: what it points at

  /** Lays the line through a point of the window. */
  function aim(x, y) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    eye.setFromMatrixPosition(camera.matrixWorld);
    ray.direction.set((x - left) / width * 2 - 1, 1 - (y - top) / height * 2, .5).unproject(camera).sub(eye).normalize();
    pixel = 2 / camera.projectionMatrix.elements[5] / height;
  }

  // ---------------------------------------------------------------- what is there

  /** The box around a part of a model, seen from the part itself. */
  function boxOf({ nodes, entry }, node) {
    if (!boxes.has(nodes[node])) {
      const box = new Box3();
      for (const detail of ['big', 'fine']) for (const k of entry.nodes[node][detail] ?? []) for (const corner of ['lo', 'hi']) box.expandByPoint(point.fromArray(entry[detail].pieces[k][corner]));
      boxes.set(nodes[node], box);
    }
    return boxes.get(nodes[node]);
  }

  /** Where a face is in the window: its upper left corner, and how wide it is. */
  function frameOf({ w, h, matrix }) {
    const { left, top, width, height } = canvas.getBoundingClientRect(), box = new Box3();
    for (const x of [-w / 2, w / 2]) for (const y of [-h / 2, h / 2]) box.expandByPoint(point.set(x, y, 0).applyMatrix4(matrix).project(camera));
    return { x: left + (box.min.x + 1) / 2 * width, y: top + (1 - box.max.y) / 2 * height, width: (box.max.x - box.min.x) / 2 * width };
  }

  /**
   * Opens a page in a new tab. A finger has to wait for the touchend or the click right after its tap, because older iPhones allow new tabs only there.
   * While somebody drives there is no click, see input.js, and a pen has no touchend, so the first of them counts. Inside an app the page takes the
   * place of the island, and the way back leads here again.
   */
  function openPage(href, finger) {
    const waits = new AbortController(), go = () => { waits.abort(); if (insideApp) location.href = href; else open(href, '_blank', 'noopener'); };
    if (!finger) { go(); return; }
    for (const event of ['touchend', 'click']) canvas.addEventListener(event, go, { signal: waits.signal });
    setTimeout(() => waits.abort(), 500);
  }

  /** Everything that answers right now: a ball { at, r } or a box { matrix, box, r }, and what it does. label: what the mouse says. quiet: the mouse says nothing. */
  function things(state) {
    const parts = [...life.touchable(), ...island.toys?.touchable() ?? []], list = [], doors = new Set();
    for (const panel of stage.panels) {
      const { place, node, id, w, h, matrix } = panel, { href, label, photo, ink, honks } = signFor(place, id) ?? {};
      if (href) {
        const door = parts.find(part => part.node === node && part.place.name === place);
        doors.add(door);
        list.push({ matrix, box: LETTER_BOX, r: 1.2, label, what: 'page', act(at, finger) { openPage(href, finger); door?.touch(at); } });
      }
      if ((honks || photo && !ink) && point.setFromMatrixColumn(matrix, 2).dot(ray.direction) < 0) {              // it is seen from the front
        const face = { matrix, box: new Box3(new Vector3(-w / 2, -h / 2, 0), new Vector3(w / 2, h / 2, .03)), r: Math.hypot(w, h) / 2 };
        list.push(photo ? { ...face, what: 'page', act: () => hud.photo(photo, frameOf(panel)) } : { ...face, what: 'car' });
      }
    }
    for (const part of parts) {
      const { place, node, at, r, touch: act, stays } = part;
      if (at) list.push({ at, r, act, what: stays ? 'toy' : undefined });
      else if (place.nodes[node].visible && !doors.has(part)) { const box = boxOf(place, node); list.push({ matrix: place.nodes[node].matrixWorld, box, r: box.getSize(point).length() / 2, act }); }
    }
    for (const prop of props.list) {
      const at = new Vector3(prop.cx, prop.cy, prop.cz);
      if (at.distanceTo(eye) < FAR) list.push({ at, r: 1.15 * Math.max(...prop.half), quiet: true, act() { const { x, z } = levelWay(); props.push(prop, x, z); } });
    }
    if (state === 'drive') list.push({ matrix: stage.car.matrixWorld, box: DEFENDER, r: 3.2, what: 'car' });
    return list;
  }

  // ---------------------------------------------------------------- what the line meets

  /** Which way the line goes, seen from above: one meter long. */
  const levelWay = () => point.copy(ray.direction).setY(0).normalize();

  /** Does the line pass a thing by less than so many pixels? Then `mark` is the point of it that was meant, and `far` is how many meters away that is. */
  function meets(thing, slack) {
    const { at, r, matrix, box } = thing, mark = thing.mark = new Vector3();
    if (box) box.getCenter(mark).applyMatrix4(matrix); else mark.copy(at);
    const wide = slack * pixel * mark.distanceTo(eye);
    if (ray.distanceSqToPoint(mark) > (r + wide) ** 2) return false;
    if (box) {
      local.copy(ray).applyMatrix4(inverse.copy(matrix).invert());
      if (!local.intersectBox(around.copy(box).expandByScalar(wide), mark)) return false;
      box.clampPoint(mark, mark).applyMatrix4(matrix);
    }
    thing.far = mark.distanceTo(eye);
    return true;
  }

  /** Follows a line from the eye until it comes to land or to water, and leaves `point` there. The steps get longer on the way. */
  function follow(way, far, step) {
    for (let t = step; t < far; t += Math.max(step, t * .01)) {
      const { x, y, z } = point.copy(eye).addScaledVector(way, t);
      if (floor.height(x, z, y) > y) return 'land';
      if (floor.water(x, z, y) > 0) return 'water';
    }
  }

  /** Does a line go through the leaves of a tree, `t` meters from the eye? share: how much of them counts. The stem is there from the ground on. */
  const inLeaves = (tree, way, t, share) => [-.8, -.4, 0, .4, .8].some(k => {
    const { x, y, z } = point.copy(eye).addScaledVector(way, t + k * tree.crown);
    return y < tree.top && Math.hypot(x - tree.x, z - tree.z) < Math.max(crownAt(tree, y), .3) * share;
  });

  /** Does a wall or a tree stand between the eye and a point that is `far` meters away? What the point is part of, or lies on, does not count, nor what the eye is in, nor a thin post. */
  function blocks(solid, way, far) {
    const { x, z, ux, uz, half, radius, size, bottom, top, crown } = solid, dx = x - eye.x, dz = z - eye.z, level = way.x ** 2 + way.z ** 2, t = (dx * way.x + dz * way.z) / level;
    if (solid.off || size < .3 || Math.abs(dx * way.z - dz * way.x) > size * Math.sqrt(level)) return false;                    // it is far beside the line
    if (crown) return t > crown && t < far - crown && inLeaves(solid, way, t, .6);
    let from = 0, to = Infinity;
    const between = (at, along, reach) => { from = Math.max(from, (at - reach * Math.sign(along)) / along); to = Math.min(to, (at + reach * Math.sign(along)) / along); };
    between((bottom + top) / 2 - eye.y, way.y, (top - bottom) / 2);
    between(dx * ux + dz * uz, way.x * ux + way.z * uz, radius || half[0]);
    between(dz * ux - dx * uz, way.z * ux - way.x * uz, radius || half[1]);
    return from < to && from > .3 && to < far && from < far - .8;
  }

  /** Is this point behind a hill, a wall or a tree? */
  function hidden(mark) {
    const far = mark.distanceTo(eye), way = new Vector3().subVectors(mark, eye).divideScalar(far);
    return follow(way, far - 1, 1.5) === 'land' || solids.all.some(solid => blocks(solid, way, far));
  }

  /** The thing that is meant at a point of the window. */
  function find(x, y, slacks, state) {
    aim(x, y);
    const all = things(state), least = slacks.at(-1) / 2 * pixel;                 // what is smaller than this on the screen has not been meant
    for (const slack of slacks) {
      const found = all.filter(thing => meets(thing, slack)).sort((a, b) => (b.what === 'toy') - (a.what === 'toy') || a.far - b.far).find(({ r, far, mark }) => 2 * r > least * far && !hidden(mark));
      if (found) return found;
    }
  }

  // ---------------------------------------------------------------- trees and water

  /** The tree that the line goes through first, on its first `far` meters. */
  function findTree(far) {
    const way = ray.direction, level = way.x ** 2 + way.z ** 2, reach = ({ x, z }) => ((x - eye.x) * way.x + (z - eye.z) * way.z) / level;
    return solids.all.filter(solid => solid.crown && !solid.off && reach(solid) > solid.crown && reach(solid) < far + solid.crown && inLeaves(solid, way, reach(solid), 1))
      .sort((a, b) => reach(a) - reach(b)).find(({ x, z, top, h }) => !hidden(new Vector3(x, top - h / 2, z)));
  }

  function shake(tree) {
    const { x, z } = levelWay();
    look.shake?.(tree.at, .8, [x, z]);
    look.shed?.(tree);
    play('rustle', { at: { x: tree.x, y: tree.top - tree.h / 2, z: tree.z } });
  }

  function splash(at) {
    look.burst?.('water', 34, at, { wide: .3, out: 1.3, up: 4.5 });
    play('plop', { at });
  }

  // ---------------------------------------------------------------- the mouse

  function show(next) {
    shown = next;
    canvas.style.cursor = next && !next.quiet ? 'pointer' : '';
    hud.label(next?.label, mouse?.x, mouse?.y);
  }

  return {
    /** Somebody has touched the picture at x, y. finger: not the mouse. state: see visit.js. Returns what it was: 'thing', 'page' (it has opened something), 'toy' (it plays, and the car stays where it is), 'car', 'nature', or nothing. */
    press(x, y, finger, state) {
      if (state !== 'drive' && state !== 'end') return;
      const thing = find(x, y, finger ? FINGER : MOUSE, state);
      if (thing) { thing.act?.(thing.mark, finger); return thing.what ?? 'thing'; }
      const end = follow(ray.direction, FAR, .5), goal = point.clone();
      const tree = findTree(end ? goal.distanceTo(eye) : FAR);                // whoever touches the road does not mean a tree far behind it
      if (tree) { shake(tree); return 'nature'; }
      if (end === 'water' && !hidden(goal)) { splash(goal); return 'nature'; }
    },
    /** The mouse is here now. Without a place: it has left the picture, or it steers. */
    point(x, y) {
      mouse = x === undefined ? null : { x, y };
      moved = true;
      rested = 0;
      if (shown) show(mouse && shown);
    },
    /** Call once per frame. state: see visit.js, or null while the visitor looks at a photo. */
    update(dt, state) {
      wait -= dt;
      rested += dt;
      const drives = Math.abs(car.speed) > .3;
      if (wait > 0 || !mouse && !shown || !moved && !drives && state) return;
      wait = PAUSE;
      moved = false;
      const looks = mouse && (state === 'end' || state === 'drive' && (rested < RESTS || !drives));
      show(looks ? find(mouse.x, mouse.y, MOUSE, state) : null);
    },
  };
}
