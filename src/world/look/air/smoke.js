// Smoke from chimneys, steam from hot water and coffee. A plume is a few thin strands that wind around each other as they rise and are drawn out by the wind.
// Every strand is a row of long pulls with a dry or a soft brush, with gaps between them, so one can see through it. At the bottom it still has the color of
// the fire, then it takes the light, and at last the color of the sky.
import * as T from 'three';
import { VISTAS } from '../../vistas.js';
import { BRUSH } from '../materials.js';
import { float } from './dabs.js';
import { makeNear } from './near.js';

const STRANDS = 4, PIECES = 8, ALL = STRANDS * PIECES;
const CURLS = 5;                                       // how far a strand winds around the others on its way up, in radians
const APART = 8;                                       // chimneys that are closer together than this, in meters, take turns: only one of them smokes
const CLEAR = 5;                                       // and none does that is so close to the camera of the last view, or its smoke would hang in front of the storefront

/** life: seconds until it is gone. rise: how far it gets. from, to: how wide it is at the beginning and at the end, all in meters. much: how much paint. */
const KINDS = {
  smoke: { life: 11, rise: 5.6, from: .16, to: 1.5, much: .46 },
  steam: { life: 7, rise: 2.6, from: .18, to: 1.05, much: .56 },
};
/** Plumes that are not of the usual size, by the place and the name of the spot, or else by its kind. spread: how far from the middle it rises, in meters, as from a tub. thin: how much less paint. */
const SPECIAL = {
  'sauna steam': { size: 2, spread: .6 }, 'sauna smoke': { size: .9, thin: .7 }, 'forest smoke': { size: .6, thin: .6 }, 'pure steam': { size: 1.8, spread: 1.3 },
  'shop steam': { size: .16 }, 'hack steam': { size: .16 }, 'market steam': { size: .22 }, 'isles smoke': { size: 1.5 },
  'river smoke-boat': { size: .4, thin: .8 }, 'west smoke-fire': { size: .55, thin: .7 },
};

const pick = key => `(steam ? ${float(KINDS.steam[key])} : ${float(KINDS.smoke[key])})`;
const VERTEX = /* glsl */`
attribute vec4 aFrom, aPlume; attribute float aSeen;     /* aFrom: place and size. aPlume: a number of its own, 1 for steam, spread, and how much paint */
bool steam = false; float wideAt(float u) { return mix(${pick('from')}, ${pick('to')}, pow(u, .75)) * aFrom.w; }
float turnAt(float u, float strand) { return strand * ${(Math.PI * 2 / STRANDS).toFixed(3)} + aPlume.x * 6.28 + pow(u, .7) * ${float(CURLS)} - uTime * .28; }
/* Where a strand is at u, from 0 (the chimney) to 1 (gone): up, away with the wind, and in lazy curls. from: where it left the water, if it comes from a tub. */
vec3 strandAt(float u, float strand, vec2 from) {
  float own = aPlume.x, size = aFrom.w, turn = turnAt(u, strand), far = wideAt(u) * .46;
  vec3 C = aFrom.xyz + vec3(from.x, 0., from.y) * (1. - .4 * u) + vec3(0., ${pick('rise')} * pow(u, .85) * size, 0.) + uLean * u * ${pick('life')} * mix(.10, .60, u) * min(size, 1.);
  C += vec3(sin(u * 6. - uTime * .33 + own * 40.), 0., cos(u * 5. - uTime * .27 + own * 70.)) * .70 * u * size;
  return C + vec3(cos(turn), 0., sin(turn)) * far;
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.); steam = aPlume.y > .5;
  int n = gl_InstanceID % ${ALL}; float strand = float(n % ${STRANDS}), piece = float(n / ${STRANDS}), own = aPlume.x;
  float turn = uTime / ${pick('life')} + (piece + strand / ${float(STRANDS)}) / ${float(PIECES)} + own, u = fract(turn); vec4 r = hash4(vec3(own * 97., float(n), mod(floor(turn), 499.)));
  const float HALF = ${float(1 / PIECES)}; vec2 from = sqrt(r.y) * aPlume.z * vec2(cos(r.z * 6.28), sin(r.z * 6.28));
  vec3 A = strandAt(max(u - HALF, 0.), strand, from), B = strandAt(min(u + HALF, 1.), strand, from), P = (A + B) * .5, D = B - A; float len = length(D);
  D /= max(len, 1e-3); if (dot(P - cameraPosition, uAhead) < 0.) return;
  float much = smoothstep(0., .07, u) * pow(1. - u, 1.2) * ${pick('much')} * aPlume.w * (.35 + 1.1 * r.x * r.x) * aSeen * arrived(aFrom.xyz, own); if (much < .008) return;

  /* where a strand comes around to the side of the light it is bright, and behind the others it lies in their shade */
  float a = turnAt(u, strand), sunny = .5 + .5 * dot(normalize(vec3(cos(a), .3, sin(a))), uSun); vec3 lamp = lampsAt(P), sky = skyColor(normalize(P - cameraPosition));
  vec3 c = uUp * .8 + uLow * .5 + uSunC * sunny * .6 + lamp * lamp * 3.5 * uLamp; c = fogged(c, P);
  /* it is always a little lighter than the sky behind it, or one would not see it in the evening */
  c = mix(c, lum(c) * vec3(1.08, 1., .96), steam ? .5 : .4); c *= max((lum(sky) * (steam ? 1.8 : 1.5) + .02) / max(lum(c), 1e-4), 1.); c = mix(c, sky * 1.3, .4 * u) * (.80 + .32 * sunny);
  c += vec3(1., .50, .20) * uLamp * (steam ? .06 : .26) * exp(-u * 8.);
  vC = tone(c); vC2 = turnHue(vC, (r.z - .5) * .5, 1.12) * (.80 + .30 * r.w);
  /* very close to the viewer the strokes would look like tape, so there they are soft */
  float wide = wideAt(u) * .40 * (.6 + .8 * r.y), blur = max((steam ? .50 : .12) + .45 * u, .85 * smoothstep(45., 130., wide * uPx / distance(P, cameraPosition))); widest = 46. + 300. * blur * blur;
  dab(P, D, len * (1. + .6 * r.w + .5 * blur), wide * (1. + .7 * blur), (steam || r.y < .4 ? ${BRUSH.soft}. : ${BRUSH.dry}.) + floor(r.z * 4.), r.w < .5 ? 1. : -1., 0.); look(much, .90, blur, 0.);
}`;

export function makeSmoke(kit) {
  const near = makeNear(kit, { name: 'smoke', numbers: ['aFrom', 'aPlume'], strokes: ALL, most: 26, reach: [38, 48, 85, 110], order: 12, vertex: VERTEX }), moving = [], smoking = [];
  let count = 0;
  return {
    group: near.mesh,
    dress({ name, place, spots }) {
      if (name === 'defender') return;                 // the car has its own breath, see trails.js
      for (const { id, p, at, node } of spots) {
        const kind = id.startsWith('steam') ? 'steam' : /^(smoke|chimney)/.test(id) ? 'smoke' : null;
        if (!kind || kind === 'smoke' && (smoking.some(other => other.distanceTo(p) < APART) || Math.hypot(p.x - VISTAS.top.at[0], p.z - VISTAS.top.at[2]) < CLEAR)) continue;
        const { size = 1, spread = 0, thin = 1 } = SPECIAL[`${name} ${id}`] ?? SPECIAL[`${name} ${kind}`] ?? {}, source = p.clone();
        near.add(source, [[0, 0, 0, size], [count++ * .618034 % 1, +(kind === 'steam'), spread, thin]]);
        if (node === 'static' && kind === 'smoke') smoking.push(p);
        if (node !== 'static') moving.push({ source, at: new T.Vector3(...at), node: place.nodes[node] });
      }
    },
    quality: near.quality,
    update({ camera }) {
      for (const { source, at, node } of moving) source.copy(at).applyMatrix4(node.matrixWorld);          // the boat takes its smoke along
      near.update(camera);
    },
  };
}
