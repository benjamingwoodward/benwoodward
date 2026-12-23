// The dark shape under the strokes of the plants, one mesh per place. It fills the gaps, throws the shadow, and is what the water mirrors.
import * as T from 'three';
import { underMaterial } from '../under.js';
import { dressOf } from './dress.js';
import { KIND } from './plant.js';

/**
 * copies: [{ plant, row, x, y, z, turn, size, lamp }]. Returns two geometries in island coordinates that share their corners:
 * what can be seen, and everything that throws a shadow.
 */
export function undercoat(copies) {
  let corners = 0;
  for (const { plant: { solid } } of copies) corners += solid.position.length / 3;
  const position = new Float32Array(corners * 3), normal = new Int8Array(corners * 4), tint = new Uint8Array(corners * 4), sky = new Uint8Array(corners * 4), lamp = new Uint8Array(corners * 4), way = new Int8Array(corners * 4), coat = new Float32Array(corners * 2), seen = [], hidden = [];
  let first = 0;
  for (const { plant: { solid: s }, row, x, y, z, turn, size, lamp: glow } of copies) {
    const dress = dressOf(row), c = Math.cos(turn), d = Math.sin(turn), many = s.position.length / 3, colors = dress.colors.map(hex => { const v = parseInt(hex.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; });
    for (let i = 0; i < many; i++) {
      const o = first + i, [a, b, e] = s.position.slice(i * 3, i * 3 + 3), kind = s.tint[i * 3 + 2], gone = kind === KIND.snow && dress.snow < .5 || kind === KIND.leaf && dress.leaves < .3, k = gone ? 0 : size;
      position.set([x + (a * c + e * d) * k, y + b * (gone ? 0 : size), z + (e * c - a * d) * k], o * 3);
      const n = s.normal.slice(i * 3, i * 3 + 3), w = s.way.slice(i * 3, i * 3 + 3), color = colors[s.tint[i * 3]], light = .62 + .76 * s.tint[i * 3 + 1], v = Math.max(0, Math.min(255, s.sky[i] * 255));
      normal.set([(n[0] * c + n[2] * d) * 127, n[1] * 127, (n[2] * c - n[0] * d) * 127, 0], o * 4);
      way.set([(w[0] * c + w[2] * d) * 127, w[1] * 127, (w[2] * c - w[0] * d) * 127, 0], o * 4);
      tint.set([...color.map(q => Math.min(255, q * light)), 0], o * 4);
      sky.set([v, v, v, 0], o * 4); lamp.set([...glow, 0], o * 4);
      coat[o * 2] = s.coat[i * 2] * size; coat[o * 2 + 1] = s.coat[i * 2 + 1] * size;
    }
    for (const i of s.index) seen.push(first + i);
    for (const i of s.hidden) hidden.push(first + i);
    first += many;
  }
  const g = new T.BufferGeometry(), all = new T.BufferGeometry(), set = (name, array, size, whole) => g.setAttribute(name, new T.BufferAttribute(array, size, whole));
  set('position', position, 3); set('normal', normal, 4, true); set('tint', tint, 4, true); set('sky', sky, 4, true); set('lamp', lamp, 4, true); set('way', way, 4, true); set('coat', coat, 2);
  g.setIndex(seen);
  g.computeBoundingSphere();
  all.setAttribute('position', g.attributes.position);
  all.setIndex([...seen, ...hidden]);
  all.boundingSphere = g.boundingSphere;
  return { seen: g, shadow: all };
}

export const undercoatMaterial = kit => underMaterial(kit);
