// The closed warehouse at the end of the street in Texas, on the way out: a gate that rolls aside for whoever comes, crates on shelves that stay closed, one that is still empty, and a loose sheet of metal.
import * as T from 'three';

const NEAR = 15, FAR = 21, OPENS = 1.5, WAY = 3.95;     // meters from which the gate opens, and from which it closes again. Seconds and meters that it needs
const HINGE = -1.85, SHUTS = [.16, 1.2, 2.3];           // the lid of the empty crate stands open, in radians. Seconds: it has fallen shut, begins to open, is open again
const WIND = [5.2, 9.5];                               // seconds between two gusts
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = t => t * t * (3 - 2 * t), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), mix = (a, b, t) => a + (b - a) * t;

export function makeShed({ car, solids, place, play, calm, spot, hand, say, reply, later, burst }) {
  const gate = spot('gate'), next = spot('next'), door = hand('gate'), lid = hand('lid'), sheet = hand('sheet'), yaw = -40 * Math.PI / 180, hung = new T.Vector3(gate.x - 4.9 * Math.cos(yaw), gate.y + 1.8, gate.z + 4.9 * Math.sin(yaw));
  const solid = solids.add({ m: 'metal', place: place.name, at: [gate.x, gate.y, gate.z], ax: [Math.cos(yaw), 0, -Math.sin(yaw)], w: 4, d: .3, h: 3.4 });
  let open = 0, wants = false, wind = 3, told = -Infinity, time = 0;
  lid.turn.x = HINGE;

  const bangs = (loud = 1) => reply('sheet', 1.5, u => { sheet.turn.z = -.16 * Math.abs(Math.sin(u * 2.5 * Math.PI)) * (1 - u) ** 1.2; }) && [.24, .72, 1.18].forEach((late, i) => later(late, () => play('sheet', { at: hung, volume: loud * [1, .6, .3][i] })));
  /** The empty crate shuts itself, and opens again: it is still waiting for something. */
  const claps = () => reply('lid', SHUTS[2], u => {
    const t = u * SHUTS[2];
    lid.turn.x = t < SHUTS[0] ? HINGE * (1 - (t / SHUTS[0]) ** 2) : t < SHUTS[1] ? 0 : HINGE * smooth(clamp((t - SHUTS[1]) / (SHUTS[2] - SHUTS[1])));
  }) && (later(SHUTS[0], () => { play('thud', { at: next, volume: .8 }); burst('dust', 10, next, { wide: .8, out: 1.1, up: .7 }); }), later(SHUTS[1], () => play('creak', { at: next, volume: .7 })));

  return {
    tick(dt) {
      time += dt;
      const far = away(car, gate), was = wants;
      wants = far < (wants ? FAR : NEAR);
      if (wants !== was && !calm) { play('rollgate', { at: gate, pitch: wants ? .8 : .72 }); later(OPENS, () => play('clack', { at: gate, volume: .7, pitch: .7 })); }
      open = calm ? +wants : clamp(open + (wants ? dt : -dt) / OPENS);
      door.at.x = WAY * smooth(open);
      solid.off = open > .45;
      if (!calm && far < 40 && (wind -= dt) < 0) { wind = mix(...WIND, Math.random()); bangs(.8); }
    },
    touch: { gate: () => bangs(.6), sheet: () => bangs(), lid: claps },
    things: [{ at: next, r: 1.4, touch: claps }],
    /** Who has driven up to it looks in: shelves, one lamp, and the sea behind it. */
    stands: [{
      at: { x: 120.2, z: 108.7 }, r: 3.6, after: 1, view: { eye: [115.3, 24.2, 113], look: [124.2, 21.9, 104], lens: 38, back: 1.1 },
      begins() {
        if (time - told < 60) return;
        told = time;
        later(.7, () => { say('Not everything I started is still running. I kept the crates.', { aside: true }); say('The empty one is for whatever I try next.', { aside: true }); });
      },
    }],
  };
}
