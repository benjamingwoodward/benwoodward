// How plants move: in the wind, in the air that the car drags along, and when something bumps into them.
//
// Every plant has one row in a table on the graphics card. Its strokes and the dark shape under them read the same row, so they move as one.
import * as T from 'three';
import { GUSTS } from '../air/wind.js';
import { COLUMNS, dressTable } from './dress.js';
import { KIND } from './plant.js';

const ACROSS = 64, CELLS = 5;                          // plants side by side in the table, and how many times four numbers each of them has
const REACH = 9;                                       // meters from the car in which plants feel it. The nearest stand four meters from the middle of the road
const SLOW = 3, FAST = 14, JUMP = 60;                  // m/s: from where on they feel it, where it is strongest, and what must be a car that was put somewhere else
const DROP = .3, FALL = 1.6, LATE = .7;                // a bump stronger than this shakes snow off. Seconds until it has landed, and by how much the last of it starts later
const pace = high => 5 / Math.sqrt(high + .4);         // how fast a plant swings. Tall ones are slow
const widest = high => .3 + .1 * high;                 // meters: the top of a tree never swings farther, however often it is bumped

/** For vertex shaders that know uTime. bent(): how far a point of a plant is from where it would be without wind. colorOf(): what a column of the dress looks like. */
export const MOTION = /* glsl */`${GUSTS}
uniform highp sampler2D uPlants, uDress;
/* push: how far the top is pushed aside by the car. soft: how much the plant gives way. snow: when it was shaken, and which share lay on it before and after */
struct Plant { vec3 foot, lamp, snow; vec2 push; float high, dress, soft, luck, shiver; };
Plant plantAt(int n) {
  ivec2 at = ivec2(n % ${ACROSS} * ${CELLS}, n / ${ACROSS}); vec4 a = texelFetch(uPlants, at, 0), b = texelFetch(uPlants, at + ivec2(1, 0), 0), c = texelFetch(uPlants, at + ivec2(2, 0), 0);
  return Plant(a.xyz, texelFetch(uPlants, at + ivec2(4, 0), 0).rgb, texelFetch(uPlants, at + ivec2(3, 0), 0).xyz, c.xy, a.w, b.x, b.y, b.z, c.z);
}
/* It bends like a rod that is held at its foot: hardly at all below, most at the tip. Tall plants are slow. */
vec3 bent(vec3 P, Plant p) {
  float h = max(P.y - p.foot.y, 0.), up = min(h / p.high, 1.15), t = uTime * 3.2 / sqrt(p.high + .4) + p.luck * 40.; vec2 air = uLean.xz * (1. + 1.5 * gust(p.foot.xz)), side = vec2(-air.y, air.x);
  vec2 d = (air * (.45 + .32 * sin(t) + .13 * sin(t * 2.3 + P.x * 1.1 + P.y * .9)) + side * (.2 * sin(t * .8 + 2.) + .1 * sin(t * 1.9 + P.z * 1.3))) * p.soft * .035 * sqrt(p.high);
  d = (d + p.push + p.shiver * .035 * vec2(sin(uTime * 31. + P.y * 2.), cos(uTime * 27. + P.y * 3.))) * up * up;
  return vec3(d.x, -.5 * dot(d, d) / max(h, .2), d.y);
}
/* row: which dress, tone: 0 dark to 1 light */
vec3 colorOf(int row, int column, float tone) { return min(texelFetch(uDress, ivec2(column, row), 0).rgb * (.62 + .76 * tone), 1.); }
`;

/** Turns a stroke of a plant into a stroke of this copy: its dress, its place in the wind, and light that shines through leaves. See strokeMaterial in ../strokes.js. */
export const BEND = /* glsl */`${MOTION}
vec3 moved; float leafy, low;
void bend(inout Stroke s, vec4 number) {
  Plant p = plantAt(int(number.x + .5)); ivec3 code = ivec3(s.color * 255. + .5); vec4 r = fract(s.rnd * vec4(7.1, 5.3, 9.7, 3.9)); int column = code.x, kind = code.z, row = int(p.dress + r.x);
  vec4 parts = texelFetch(uDress, ivec2(16, row), 0), more = texelFetch(uDress, ivec2(17, row), 0);
  float share = kind == ${KIND.leaf} ? parts.r : kind == ${KIND.flower} ? parts.g : kind == ${KIND.snow} ? parts.b : kind == ${KIND.ground} ? (column == 15 ? more.r : parts.a) : 1.;
  if (r.y > share) { s.len = 0.; return; }
  s.color = colorOf(row, column, s.color.g); leafy = kind == ${KIND.leaf} || kind == ${KIND.needle} || kind == ${KIND.flower} ? more.b : 0.; low = more.a;
  float blown = leafy > 0. ? gust(s.P.xz) : 0.; s.color *= 1. + .20 * blown;                    // leaves show their pale side in a gust

  float t = uTime * (3. + 2.5 * r.z) + r.w * 40., blow = .3 + .5 * length(uLean.xz) + .9 * blown + 3. * p.shiver; vec3 flutter = vec3(sin(t), .5 * sin(t * 1.3 + 1.), cos(t * .9)) * s.wind * blow;
  moved = bent(s.P, p) + flutter * .018; s.P += moved; s.D = normalize(s.D + flutter * .10);

  if (kind == ${KIND.snow} && r.z > p.snow.z) {                              // shaken off
    float fall = uTime - p.snow.x - r.w * ${LATE.toFixed(1)}; vec3 way = vec3(r.x - .5, -3.2 * fall, r.y - .5) * max(fall, 0.);
    if (r.z > p.snow.y || fall > ${FALL.toFixed(1)} || s.P.y + way.y < p.foot.y) { s.len = 0.; return; }
    moved += way; s.P += way; s.len *= 1. - .3 * clamp(fall, 0., 1.);
  }
}`;

export const LIGHT = /* glsl */`
void light(Stroke s, float away) {
  s.P -= moved;                                                              // light and shade stay where they are, otherwise leaves would flicker
  if (leafy > 0. && s.sky.g > .3) {                                          // leaves are thin: against the sun they glow
    float against = max(dot(normalize(s.P - cameraPosition), uSun), 0.) * smoothstep(.45, -.35, dot(s.N, uSun)); against *= against;
    if (against > .02) { s.glow = leafy * against * lum(uSunC) * .7 * s.sky.g * sunlight(s.P, uSun) / (1. + 5. * uLamp); s.color = min(s.color * mix(vec3(1.), vec3(1.16, 1.06, .72), against), 1.); }
  }
  s.N = normalize(mix(s.N, vec3(0., 1., 0.), low));
  shade(s, away);
}`;

/** room: how many plants there can be. */
export function makeMotion({ U, stage }, room) {
  const rows = Math.ceil(room / ACROSS), data = new Float32Array(rows * ACROSS * CELLS * 4), table = new T.DataTexture(data, ACROSS * CELLS, rows, T.RGBAFormat, T.FloatType), dress = dressTable(), dresses = new T.DataTexture(dress.data, COLUMNS, dress.height);
  table.needsUpdate = dresses.needsUpdate = true;
  const plants = [], awake = new Set(), car = stage.car.matrixWorld.elements, last = { x: car[12], z: car[14] }, heading = [0, -1];

  const write = (number, cell, a, b, c, d = 0) => {
    const at = (number * CELLS + cell) * 4;
    data[at] = a; data[at + 1] = b; data[at + 2] = c; data[at + 3] = d;
    table.addUpdateRange(at, 4);
    table.needsUpdate = true;
  };

  /** One step of a plant that swings. It wants to stand upright, and is pushed by fx, fz. */
  const swing = (plant, dt) => {
    const w = pace(plant.high), steps = Math.ceil(dt / .02), t = dt / steps;
    for (let i = 0; i < steps; i++) {
      plant.vx += (w * w * (plant.fx - plant.x1) - .28 * w * plant.vx) * t; plant.vz += (w * w * (plant.fz - plant.z1) - .28 * w * plant.vz) * t;
      plant.x1 += plant.vx * t; plant.z1 += plant.vz * t;
    }
    plant.shiver *= Math.exp(-dt * 2.4);
    if (!plant.fx && !plant.fz && Math.abs(plant.x1) + Math.abs(plant.z1) + Math.abs(plant.vx) + Math.abs(plant.vz) + plant.shiver < .004) { plant.x1 = plant.z1 = plant.vx = plant.vz = plant.shiver = 0; awake.delete(plant); }
    write(plant.number, 2, plant.x1, plant.z1, plant.shiver);
  };

  return {
    uniforms: { uPlants: { value: table }, uDress: { value: dresses } },

    /** Writes down a new plant. number: its row. dress: see rowOf. high: in meters. soft: how much it gives way. lamp: three numbers, 0 to 1. */
    add({ number, x, y, z, high, dress: row, soft, luck, lamp, tree }) {
      plants.push({ number, x, z, high, luck, tree, give: .45 * high / (1 + .35 * high * high) * soft, snow: 1, shaken: -100, x1: 0, z1: 0, vx: 0, vz: 0, fx: 0, fz: 0, shiver: 0 });
      write(number, 0, x, y, z, high); write(number, 1, row, soft, luck); write(number, 2, 0, 0, 0); write(number, 3, -100, 1, 1); write(number, 4, ...lamp);
    },

    /** Call once per frame. */
    update(dt) {
      if (!(dt > 0)) return;                           // a picture between two steps of time, for example when the window has a new size
      const x = car[12], z = car[14], dx = x - last.x, dz = z - last.z, way = Math.hypot(dx, dz), speed = way / dt, power = speed > JUMP ? 0 : Math.min(1, Math.max(0, (speed - SLOW) / (FAST - SLOW)));
      last.x = x; last.z = z;
      for (const plant of awake) plant.fx = plant.fz = 0;
      if (power > 0) {
        heading[0] = dx / way; heading[1] = dz / way;
        for (const plant of plants) {                  // aside, and along with the car
          const u = plant.x - x, v = plant.z - z;
          if (u * u + v * v >= REACH * REACH) continue;
          const far = Math.max(Math.hypot(u, v), .01), near = 1 - far / REACH;
          const push = plant.give * power * near * near * 3.4;
          plant.fx = (u / far * .8 + heading[0] * .7) * push; plant.fz = (v / far * .8 + heading[1] * .7) * push;
          plant.shiver = Math.max(plant.shiver, push * .6);
          awake.add(plant);
        }
      }
      for (const plant of awake) swing(plant, Math.min(dt, .1));
    },

    /** Something bumps into a tree. at: [x, y, z] of its foot. strength: 0 to 1. way: where to, [x, z], one meter long. Without it, where the car is going. */
    shake(at, strength, way = heading) {
      let hit = null, least = 1.5;
      for (const plant of plants) { const far = plant.tree ? Math.hypot(plant.x - at[0], plant.z - at[2]) : 9; if (far < least) { least = far; hit = plant; } }
      if (!hit) return;
      const vx = hit.vx + way[0] * strength * 1.3, vz = hit.vz + way[1] * strength * 1.3, left = Math.sqrt(Math.max(0, widest(hit.high) ** 2 - hit.x1 ** 2 - hit.z1 ** 2)), slower = Math.min(1, left * pace(hit.high) / Math.max(Math.hypot(vx, vz), .01));
      hit.vx = vx * slower; hit.vz = vz * slower; hit.shiver = Math.max(hit.shiver, strength);
      awake.add(hit);
      const now = U.uTime.value, before = hit.snow;
      if (strength < DROP || now - hit.shaken < FALL + LATE) return;     // what is still falling has to land first, or it would vanish in the air
      hit.snow *= 1 - .8 * strength; hit.shaken = now;
      write(hit.number, 3, now, before, hit.snow);
    },
    dispose() { table.dispose(); dresses.dispose(); },
  };
}
