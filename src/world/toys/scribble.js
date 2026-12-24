// Lines on paper that a pencil draws while everybody looks on, and the hand that moves the pencil. Nobody sees the hand.
import * as T from 'three';
import { MAT } from '../glsl.js';
import { geometryOf } from '../place.js';
import { makeSpring } from '../places/motion.js';
import { through } from '../soft.js';
import { clamp } from './moves.js';

const STEP = .045;                                     // meters between two corners of a line
const BEGINS = .55;                                    // a line begins and ends thinner than it is: that much is left of it
const HOPS = .05, UP = .16;                            // seconds from one line to the next, and how high the point is lifted there, in meters
const LANDS = 9, CLEARS = .42;                         // how quickly the hand is where it is wanted, and how high it lifts the pencil for every meter on the way there

/** Reads '1,2 3,4|5,6 7,8': two lines through points, right and down. wide, tall: meters for 1. from: the point that shall be 0. */
export const readLines = (text, [wide, tall], [x0, y0] = [0, 0]) => text.split('|').map(line => line.split(' ').map(point => { const [x, y] = point.split(',').map(Number); return [(x - x0) * wide, (y - y0) * tall]; }));

/**
 * lines: [[[x, z], …], …] in meters, the way a hand would draw them. wide: how thick they are. speed: meters per second. color: [r, g, b], 0 to 255.
 * Returns the mesh, which lies flat, for how many seconds it is drawn, and draw(t): what is there after t seconds. That returns where the point of the pencil is, { x, z, up }.
 */
export function makeLines(lines, { material, color, wide = .05, speed = 3.2 }) {
  const corners = [], index = [], rows = [];
  let t = 0;
  for (const points of lines) {
    const long = points.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - points[i][0], z - points[i][1]), 0), count = Math.max(Math.ceil(long / STEP), 2);
    const all = Array.from({ length: count + 1 }, (_, i) => through(points, i / count));
    t += rows.length ? HOPS : 0;
    all.forEach(([x, z], i) => {
      const [a, b] = [all[Math.max(i - 1, 0)], all[Math.min(i + 1, count)]], far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, half = wide / 2 * (BEGINS + (1 - BEGINS) * clamp(Math.min(i, count - i) / 2)) / far;
      const n = corners.length / 6, sx = (b[1] - a[1]) * half, sz = (a[0] - b[0]) * half;
      corners.push(x + sx, 0, z + sz, x - sx, 0, z - sz);
      if (i) index.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2, n * 2 - 1, n * 2 + 1);
      rows.push({ t: t + i / count * long / speed, x, z, drawn: index.length });
    });
    t = rows.at(-1).t;
  }
  const count = corners.length / 3, every = (...values) => { const all = new Uint8Array(count * 4); for (let i = 0; i < count; i++) all.set(values, i * 4); return all; };
  const box = new T.Box3().setFromArray(corners), flat = values => new Int8Array(every(...values).buffer);
  const geometry = geometryOf({
    position: Float32Array.from(corners), normal: flat([0, 127, 0, 0]), tint: every(...color, MAT.sign), sky: every(255, 255, 255, 0), lamp: every(0, 0, 0, 0), way: flat([127, 0, 0, 0]),
    coat: new Float32Array(count * 2), index: Uint16Array.from(index),
  }, { lo: box.min.toArray(), hi: box.max.toArray() });
  const mesh = Object.assign(new T.Mesh(geometry, material), { userData: { shadow: false } });
  return {
    mesh, seconds: t,
    draw(at) {
      let i = 0;
      while (i < rows.length - 2 && rows[i + 1].t <= at) i++;
      const a = rows[i], b = rows[i + 1], part = clamp((at - a.t) / (b.t - a.t || 1)), hops = b.drawn === a.drawn;
      geometry.setDrawRange(0, at <= 0 ? 0 : at >= t ? index.length : a.drawn);
      return { x: a.x + (b.x - a.x) * part, z: a.z + (b.z - a.z) * part, up: hops ? UP * 4 * part * (1 - part) : 0 };
    },
  };
}

/** The hand. pencil: an object that stands on its point. */
export function makeHand(pencil) {
  const point = new T.Vector3(), gap = new T.Vector3(), before = new T.Vector3(), upright = new T.Vector3(0, 1, 0), end = new T.Vector3();
  const swings = [0, 1].map(() => makeSpring({ period: .55, calm: .5 }));
  let follows = null;
  return {
    /** Where the point of the pencil is. */
    point,
    /** Call in every frame. what: who tells it where to go now, if that changes it takes the pencil over there. to: { x, z, up }. lean: where the end of the pencil is, seen from its point, [x, z] in meters for 1 m of its length. */
    step(dt, what, { x, z, up = 0 }, [lx, lz]) {
      if (follows !== what) { if (follows) gap.set(point.x - x, point.y - up, point.z - z); follows = what; before.set(x, 0, z).add(gap); }
      gap.multiplyScalar(Math.exp(-LANDS * dt));
      point.set(x + gap.x, up + gap.y + Math.hypot(gap.x, gap.z) * CLEARS, z + gap.z);
      const [a, b] = [[lx, point.x - before.x], [lz, point.z - before.z]].map(([lean, moved], i) => swings[i].step(dt, lean - clamp(moved / Math.max(dt, .004) * .05, -.5, .5)));
      before.copy(point);
      pencil.position.copy(point);
      pencil.quaternion.setFromUnitVectors(upright, end.set(a, 1, b).normalize());
    },
    /** It is there at once, and stands still. */
    set(what, { x, z }, [lx, lz]) { follows = what; gap.set(0, 0, 0); before.set(x, 0, z); swings[0].set(lx); swings[1].set(lz); this.step(0, what, { x, z }, [lx, lz]); },
  };
}
