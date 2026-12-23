// Snow in three depths, as a painter puts it on: a few large soft blots right in front, clear dabs around the car, and a fine powder far away.
// Every flake has its own place in the world. Boxes around the camera decide which ones are there, so nothing slides along with the view.
import * as T from 'three';
import { BRUSH } from '../materials.js';
import { float, makeDabs, vec3 } from './dabs.js';

/**
 * box: meters around the camera. from, to: a flake fades in between these distances. size: smallest and largest, in meters.
 * least: smallest width on the screen, in thousandths of the picture's height. counts: how many, by quality.
 */
const DEPTHS = [
  { name: 'far', box: [96, 40, 96], from: 16, to: 30, size: [.05, .10], least: 2.6, much: .85, blur: .25, counts: [350, 900, 1700, 2100] },
  { name: 'middle', box: [36, 18, 36], from: 4.5, to: 8, size: [.045, .085], least: 2.8, much: .95, blur: .15, counts: [260, 520, 1100, 1300] },
  { name: 'near', box: [13, 9, 13], from: 1.3, to: 2.8, size: [.05, .10], least: 4, much: .55, blur: 1, counts: [40, 80, 190, 230] },
];

const flakes = ({ box, from, to, size, least, much, blur }, seed) => /* glsl */`
void main() {
  gl_Position = vec4(2., 2., 2., 1.); const vec3 BOX = ${vec3(...box)}; float id = float(gl_InstanceID);
  vec4 r = hash4(vec2(id, ${float(seed)})), q = hash4(vec2(id, ${float(seed + 7)}));
  float much = smoothstep(0., .10, uSnow * 1.9 - q.w); if (much <= 0.) return;
  float fall = .75 + .65 * r.w; vec3 P = r.xyz * BOX + uDrift * (.65 + .55 * q.x) - vec3(0., fall * uTime, 0.); P += eddy(P, q.y) * .30;
  vec3 center = cameraPosition + uAhead * BOX.z * .34, e = mod(P - center + BOX * .5, BOX) - BOX * .5; P = center + e; e = abs(e) / (BOX * .5);
  much *= smoothstep(1., .72, max(e.x, max(e.y, e.z)));
  vec3 E = P - cameraPosition; float dist = length(E); much *= smoothstep(${float(from)}, ${float(to)}, dist); if (much <= 0. || dot(E, uAhead) < 0.) return;
  much *= smoothstep(0., .4, arrived(P, r.x));

  /* against a fast camera a flake is a short stroke */
  float wid = max(mix(${float(size[0])}, ${float(size[1])}, r.w * r.w), ${float(least)} * dist / uPx); vec3 way = uWind - vec3(0., fall, 0.) - uRush, V = E / dist, D = way - V * dot(way, V); float speed = length(D);
  float len = wid * (1.15 + .5 * q.z) + min(speed * .016, wid * 3.5); D = speed > .01 ? D / speed : uRight;
  vec3 c = caught(P); vC = tone(fogged(c, P)); vC2 = vC * vec3(.80, .86, .98);
  dab(P, D, len, wid, ${float(BRUSH.dab)} + floor(q.z * 4.), 1., .1);
  look(much * ${float(much)} * (.65 + .35 * q.x), 1., ${float(blur)}, 0.);
}`;

export function makeSnow(kit) {
  const group = new T.Group(), meshes = DEPTHS.map((depth, i) => makeDabs(kit, { name: `snow ${depth.name}`, count: depth.counts[3], order: 20 + i, vertex: flakes(depth, i * 31 + 3) }));
  group.add(...meshes);
  return {
    group,
    quality(level) { DEPTHS.forEach(({ counts }, i) => { meshes[i].geometry.instanceCount = counts[level]; }); },
    update() { for (const mesh of meshes) mesh.visible = kit.U.uSnow.value > .01; },
  };
}
