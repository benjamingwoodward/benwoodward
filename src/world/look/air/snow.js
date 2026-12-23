// Snow in three depths, as a painter puts it on: a few large soft blots right in front, clear dabs around the car, and a fine powder far away.
// Every flake has its own place in the world. Boxes around the camera decide which ones are there, so nothing slides along with the view.
// Lanterns nearby have flakes of their own, because their light is where one sees that it snows.
import * as T from 'three';
import { BRUSH } from '../materials.js';
import { float, makeDabs, vec3 } from './dabs.js';
import { isLantern } from './halos.js';
import { makeNear } from './near.js';

/**
 * box: meters around the camera. from, to: a flake fades in between these distances. size: smallest and largest, in meters.
 * least: smallest width on the screen, in thousandths of the picture's height. counts: how many, by quality.
 */
const DEPTHS = [
  { name: 'far', box: [96, 40, 96], from: 16, to: 30, size: [.07, .15], least: 3.4, much: .85, blur: .25, counts: [500, 1100, 2400, 3200] },
  { name: 'middle', box: [36, 18, 36], from: 4.5, to: 8, size: [.06, .13], least: 4, much: .95, blur: .15, counts: [450, 900, 2400, 3400] },
  { name: 'near', box: [13, 9, 13], from: 1.6, to: 3.2, size: [.08, .19], least: 8, much: .60, blur: .85, counts: [40, 80, 190, 230] },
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
  float wid = max(mix(${float(size[0])}, ${float(size[1])}, r.w * r.w), ${float(least)} * dist / uPx);
  vec3 way = uWind - vec3(0., fall, 0.) - uRush, V = E / dist, D = way - V * dot(way, V); float speed = length(D);
  float len = wid * (1.15 + .5 * q.z) + min(speed * .016, wid * 3.5); D = speed > .01 ? D / speed : uRight;
  /* a painter gives snow its white even in the evening, so it stays lighter than what lies behind it */
  vec3 c = caught(P); c = mix(c, vec3(lum(c)), .45) * 1.25 + .03; vC = tone(fogged(c, P)); vC2 = vC * vec3(.84, .88, .98);
  dab(P, D, len, wid, ${float(BRUSH.dab)} + floor(q.z * 4.), 1., .1);
  look(much * ${float(much)} * (.65 + .35 * q.x), 1., ${float(blur)}, 0.);
}`;

/** The flakes of one lantern: how many, and the box in which they fall, in meters. */
const LIT = { count: 56, box: [4.4, 4.4, 4.4] };
const lit = /* glsl */`
attribute vec4 aLight, aShine; attribute float aSeen;    /* aLight: the place of the lantern. aShine: its color, and a number of its own */
void main() {
  gl_Position = vec4(2., 2., 2., 1.); const vec3 BOX = ${vec3(...LIT.box)}; float n = float(gl_InstanceID % ${LIT.count});
  vec4 r = hash4(vec3(aShine.w * 91., n, 5.)), q = hash4(vec3(aShine.w * 57., n, 9.));
  float fall = .75 + .65 * r.w; vec3 P = r.xyz * BOX + uDrift * (.65 + .55 * q.x) - vec3(0., fall * uTime, 0.); P += eddy(P, q.y) * .25;
  vec3 center = aLight.xyz - vec3(0., .5, 0.), e = mod(P - center + BOX * .5, BOX) - BOX * .5, d = center + e - aLight.xyz; P = center + e;
  float much = smoothstep(0., .15, uSnow * 1.9 - q.w) * smoothstep(1., .6, length(e / (BOX * .5))) * uDark * aSeen * smoothstep(0., .4, arrived(P, r.x)), dist = distance(P, cameraPosition);
  if (much < .01 || dot(P - cameraPosition, uAhead) < 0.) return;
  float wid = max(mix(.05, .11, r.w * r.w), 3.6 * dist / uPx); vec3 way = uWind - vec3(0., fall, 0.), D = normalize(way + onScreen(q.z * 6.28) * .4);
  vC = tone(caught(P) + aShine.rgb * uLamp * 1.6 / (.45 + dot(d, d) * 1.2)); vC2 = vC * vec3(.92, .84, .80);
  dab(P, D, wid * (1.2 + .6 * q.z), wid, ${float(BRUSH.dab)} + floor(q.z * 4.), 1., .1); look(much * .95, 1., .15, 0.);
}`;

export function makeSnow(kit) {
  const near = makeNear(kit, { name: 'snow around lanterns', numbers: ['aLight', 'aShine'], strokes: LIT.count, most: 14, reach: [0, 14, 30, 40], order: 23, vertex: lit });
  const group = new T.Group(), meshes = DEPTHS.map((depth, i) => makeDabs(kit, { name: `snow ${depth.name}`, count: depth.counts[3], order: 20 + i, vertex: flakes(depth, i * 31 + 3) }));
  group.add(...meshes, near.mesh);
  return {
    group,
    dress({ lamps }) { lamps.filter(isLantern).forEach((lamp, i) => near.add(lamp.p, [[0, 0, 0, 0], [...lamp.c, Math.abs(i * .618034 + lamp.p.x) % 1]], lamp)); },
    quality(level) { DEPTHS.forEach(({ counts }, i) => { meshes[i].geometry.instanceCount = counts[level]; }); near.quality(level); },
    update({ camera }) {
      const snows = kit.U.uSnow.value > .01;
      for (const mesh of meshes) mesh.visible = snows;
      near.update(camera, snows && kit.U.uDark.value > .01);
    },
  };
}
