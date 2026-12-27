// The open sea: long level strokes on rings around the island. The farther out, the flatter and the closer in value, until the sea meets the sky.
import * as T from 'three';
import { DEPTH } from './beyond.js';
import { DAB } from './brushes.js';
import { BRUSH } from './materials.js';
import { dice } from './painter.js';
import { cut, showSectors } from './sectors.js';
import { CORNER } from './shapes.js';
import { PLACE } from './strokes.js';
import { WATER } from './water.js';

const BESIDE = 24, TO = 40000, GROW = 1.05;              // the first ring in meters beyond the edge of the map, the last one from its middle, and how much larger each one is
const LONG = .15, OVERLAP = 1.7;                       // length of a stroke in radians, and how often a ring is covered
const BEYOND = 1.2;                                    // how far out a stroke may have its middle. 1 is the edge of the picture

const STROKE = /* glsl */`
attribute vec4 aSpot, aDice;
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vec3 P = vec3(aSpot.x, 0., aSpot.y), E = P - cameraPosition; float dist = length(E), len = aSpot.z, high = uAir * smoothstep(1500., 600., dist);       /* where sea and sky meet it is as from the road */
  vec4 r = aDice, seen = projectionMatrix * viewMatrix * vec4(P, 1.);
  if (seen.w < 0. || abs(seen.x) > seen.w * ${BEYOND} + len) return;
  float here = arrived(P, r.x); if (here <= r.y * .8) return;

  /* a ring is as thick as it looks from here, but never thinner than a fine brush. From high above single slender strokes lie on the dark water */
  float thick = max(2.4, abs(cameraPosition.y) * aSpot.w * uPx / (dist * dist) * 1.7) * (.7 + .6 * r.z); if (thick > mix(60., 400., high)) return;
  thick = min(thick, mix(60., max(min(7. + 7. * r.z, (1.2 + 1.2 * r.z) * uPx / dist), 2.4), high));
  float n = (r.w < .6 ? ${BRUSH.soft}. : ${BRUSH.long}.) + floor(r.x * 4.); vec2 k = corner(position.xy, n, 1.);
  vec3 D = normalize(vec3(-E.z, 0., E.x)); D = normalize(mix(D, vec3(uRight.x, 0., uRight.z) * sign(dot(D, uRight) + 1e-4), uAir));
  vec3 path = glitter(P, r); if (path.z - path.y < .03) return;
  len *= mix(1., .22 + .45 * r.x * r.x, path.x * uGold); thick *= mix(1., .6 + .8 * r.y, path.x * uGold);
  float spark = path.x * high * (1. - .6 * uGold); len *= mix(1., .16 + .4 * r.x * r.x, spark); thick *= mix(1., .42, spark);            // from high above glitter is made of small sparks, or it would be yellow bars
  P += D * len * ((path.y + path.z) * .5 - .5); len *= path.z - path.y;
  vec4 q = projectionMatrix * viewMatrix * vec4(P + D * len * k.x, 1.); q.y += k.y * thick / 500. * q.w;
  if (uAir > .5) {                                     // from above it sorts as what it is, a thin skin on the water, so that it ends at the islets
    vec3 ray = vec3((q.xy / q.w + projectionMatrix[2].xy) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -1.) * mat3(viewMatrix);
    float far = (cameraPosition.y - .1 - .5 * r.x) / max(-ray.y, .01); q.z = min(projectionMatrix[3][2] / far - projectionMatrix[2][2], ${DEPTH.sea} - .00001 * r.x) * q.w;
  } else {                                             // seen flat its lower half would sink into the water, so it sorts as if it lay a little closer
    float closer = min(thick * dist / max(abs(cameraPosition.y) * uPx, 1.) * .6, .5); vec4 z = projectionMatrix * viewMatrix * vec4(P - E * closer, 1.);
    vec3 ray = vec3((q.xy / q.w + projectionMatrix[2].xy) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -1.) * mat3(viewMatrix); float skin = max(cameraPosition.y - .6, .5 * cameraPosition.y) / max(-ray.y, .01);
    q.z = (min(max(z.z / z.w, projectionMatrix[3][2] / skin - projectionMatrix[2][2]), ${DEPTH.sea}) - .00001 * r.x) * q.w;
  }
  if (dist > 800.) q /= q.w;                           // far out they all have the same depth, but for a little chance. See beyond.js why that is divided here
  gl_Position = q; vUv = brush(k, n, 1.); if (!leads()) return;

  vec3 c = openSea(P, r); c = mix(c, shining(r.y), .8 * path.x); c = gilded(turnHue(c, (r.w - .5) * .16, 1.08), P, r.z); float calm = exp(-dist * .004);
  vC = c; vC2 = turnHue(c, (r.x - .5) * .3, 1.08) * (1. + (r.y - .5) * .22 * calm); vShine = c * .1; vRelief = vec4(0., .5, 0., .3) * (.25 + .5 * calm);
  vDry = .26 + .25 * r.y;
}`;

export function makeSea({ stage, U, GLSL }) {
  const FROM = stage.ground.info.size / 2 + BESIDE, random = dice(23), spots = [], numbers = [];
  for (let ring = FROM; ring < TO; ring *= GROW) {      // from near to far: what lies under other strokes is not painted at all then
    const count = Math.ceil(Math.PI * 2 / LONG * OVERLAP), shift = random();
    for (let i = 0; i < count; i++) {
      const a = (i + shift + random() * .6) / count * Math.PI * 2, out = ring * (1 + (random() - .5) * (GROW - 1));
      spots.push(Math.cos(a) * out, Math.sin(a) * out, ring * LONG * (.5 + random()), ring * (GROW - 1));
      numbers.push(random(), random(), random(), random());
    }
  }
  const material = new T.ShaderMaterial({
    uniforms: U, vertexShader: `${GLSL.LIT}${GLSL.SHADE}${PLACE}${CORNER}${WATER}${STROKE}`, fragmentShader: DAB, side: T.DoubleSide, alphaToCoverage: true,
  });
  const strokes = cut(material, [['aSpot', new Float32Array(spots)], ['aDice', new Float32Array(numbers)]], i => Math.atan2(spots[i * 4 + 1], spots[i * 4]),
    a => [FROM * .95, TO * 1.15].flatMap(out => [Math.cos(a) * out, 0, Math.sin(a) * out, 1]));       // the straight line between two corners is not as far out as the ring
  strokes.name = 'sea strokes';
  return {
    strokes,
    /** Call once per frame. */
    update(camera) { showSectors(strokes, camera, BEYOND, Infinity, LONG * 1.6); },
    dispose() { for (const { geometry } of strokes.children) geometry.dispose(); material.dispose(); },
  };
}
