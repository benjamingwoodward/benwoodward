// Light in the air, as a painter does it. Around every lamp lies a soft glow. Around street lamps that stand free, one can see the strokes it is made of, but
// only at the second look: a few short ones that tremble around the flame, from gold over rose to violet. All of it is light and no paint, so it never darkens
// what is behind it. Falling snow makes it wider and stronger.
import * as T from 'three';
import { outline } from '../../solids.js';
import { BRUSH } from '../materials.js';
import { float } from './dabs.js';
import { makeNear } from './near.js';

export const TOWER = 2.5;                              // a lamp with more halo than this is a lighthouse, see beams.js
/** Lanterns are large enough to light up the snow around them. The other lamps are bulbs. */
export const isLantern = ({ halo, size }) => halo >= .7 && halo <= TOWER && size >= .06;
/** Strokes in front of a wall look like a target and not like light. So only lamps with nothing but air around them get any, for so many meters. */
const AIR = 3;
/**
 * Where the strokes around a street lamp may be: in rings that nobody sees as such, because every stroke is somewhat off its ring and SKIP of them are left out.
 * count: places in the ring. at: its radius as a share of the halo. much: how strong the strokes are.
 */
const RINGS = [{ count: 9, at: .30, much: .60 }, { count: 13, at: .52, much: .48 }, { count: 17, at: .76, much: .18 }, { count: 21, at: 1.02, much: .11 }], SKIP = .4;
/** What a lamp shines on is baked, but not if somebody carries it, or if it burns only for a while. Then a soft pool of light lies below it. wide: times its halo. UNDER: meters from the flame to the ground. */
const POOL = { wide: 1.25, bright: .5 }, UNDER = .45;
const first = RINGS.map((_, i) => RINGS.slice(0, i).reduce((sum, { count }) => sum + count, 0)), STROKES = first.at(-1) + RINGS.at(-1).count, list = key => RINGS.map(ring => float(ring[key]));

const SHARED = /* glsl */`
/* The light of a lamp fades over rose into violet. Gold alone would turn gray on a blue night. far: 0 at the flame, 1 where the light ends */
vec3 fading(vec3 c, float far) {
  bool warm = c.r > c.b; vec3 rose = warm ? vec3(.80, .22, .15) : vec3(.20, .34, .85), violet = warm ? vec3(.27, .10, .30) : vec3(.12, .12, .50);
  return far < .5 ? mix(c, rose, far * 2.) : mix(rose, violet, far * 2. - 1.);
}
/* How far the light reaches. It breathes a little. */
float reachOf(float R, float own) { return R * (1. + .4 * uSnow) * (1. + .04 * sin(uTime * 1.2 + own * 40.) * (1. - uCalm)); }
`;
const GLOW = /* glsl */`
attribute vec4 aLight, aShine; attribute float aSeen;     /* aLight: place and radius, below 0 for a pool of light on the ground. aShine: color, and a number of its own */
void main() {
  gl_Position = vec4(2., 2., 2., 1.); bool pool = aLight.w < 0.; float own = aShine.w, R = reachOf(abs(aLight.w), own); vec3 P = aLight.xyz - vec3(0., pool ? ${float(UNDER)} : 0., 0.), E = P - cameraPosition;
  float px = R * uPx / length(E), strong = uDark * aSeen * (.8 + .7 * uSnow) * (pool ? 1. : smoothstep(250., 120., px)) * arrived(aLight.xyz, own); if (strong < .01 || dot(E, uAhead) < 0.) return;
  float bright = pool ? ${float(POOL.bright)} : mix(.40, .20, smoothstep(20., 110., px)); vC = fading(aShine.rgb, .08) * bright; vC2 = fading(aShine.rgb, .75) * bright;
  widest = 1e3;
  dab(P, uRight, R * 2.5, R * 2.5 * (pool ? clamp(abs(E.y) / length(E), .1, 1.) : 1.), ${BRUSH.soft}., 1., pool ? 1. : R * .5); look(strong * .6, 0., 1., 0.);
}`;
const STROKE = /* glsl */`
attribute vec4 aLight, aShine; attribute float aSeen;
const int FIRST[${RINGS.length}] = int[](${first}); const float COUNT[${RINGS.length}] = float[](${list('count')}), AT[${RINGS.length}] = float[](${list('at')}), MUCH[${RINGS.length}] = float[](${list('much')});
void main() {
  gl_Position = vec4(2., 2., 2., 1.); if (uDark < .01) return; int n = gl_InstanceID % ${STROKES}, ring = 0; for (int i = 1; i < ${RINGS.length}; i++) if (n >= FIRST[i]) ring = i;
  float own = aShine.w; vec4 r = hash4(vec3(own * 91., float(n), 3.)), q = hash4(vec3(own * 53., float(n), 8.));
  float R = reachOf(aLight.w, own), far = distance(aLight.xyz, cameraPosition), px = R * uPx / far;
  /* none where a lamp stands closer than the car, because they would lie on its black paint like brown squares */
  float much = r.w < ${float(SKIP)} ? 0. : uDark * aSeen * MUCH[ring] * smoothstep(22., 50., px) * smoothstep(140., 75., px) * smoothstep(10., 14., far) * (.55 + .7 * r.z) * (.8 + .7 * uSnow) * arrived(aLight.xyz, r.x);
  if (much < .01 || dot(aLight.xyz - cameraPosition, uAhead) < 0.) return;
  float a = (float(n - FIRST[ring]) + .7 * (r.x - .5)) / COUNT[ring] * 6.2832 + own * 6.28 + uTime * .03 * (ring % 2 == 1 ? -1. : 1.) * (1. - uCalm), at = R * AT[ring] * (.75 + .5 * r.y), part = at * 6.2832 / COUNT[ring];
  vC = fading(aShine.rgb, float(ring) / 3.2 + (q.x - .5) * .22) * .75; vC2 = turnHue(vC, (q.y - .5) * .5, 1.1) * (.75 + .35 * q.z);
  /* they lie in the air behind the lamp, so its post and whatever stands close behind it stay clear of them */
  dab(aLight.xyz + onScreen(a) * at, onScreen(a + 1.5708 + (q.z - .5) * .4), part * (.46 + .32 * q.x), R * .095 * (.75 + .6 * r.x), (q.w < .6 ? ${BRUSH.loaded}. : ${BRUSH.long}.) + floor(r.x * 4.), r.z < .5 ? 1. : -1., -1.6);
  look(much, 0., .40, 0.);
}`;

export function makeHalos(kit) {
  const { U } = kit, group = new T.Group(), edge = { x: 0, z: 0, gap: 0 };
  /* Windows have none. Their panes shine by themselves, see ../finish.js, and a glow over the dark frames around them only turned those gray. */
  const glows = makeNear(kit, { name: 'glow of lamps', numbers: ['aLight', 'aShine'], strokes: 1, plugged: true, most: 420, reach: [30, 40, 85, 110], order: 13, vertex: SHARED + GLOW });
  const lanterns = makeNear(kit, { name: 'strokes around street lamps', numbers: ['aLight', 'aShine'], strokes: STROKES, plugged: true, most: 12, reach: [0, 20, 40, 48], order: 14, vertex: SHARED + STROKE });
  const waiting = [];                                  // lanterns that have not been asked yet whether they stand free
  let count = 0, solids = null;
  const standsFree = ({ x, y, z }) => !solids.near(x, z).some(solid => solid.size > 1 && solid.top > y - .5 && outline(solid, x, z, edge).gap < AIR);
  group.add(glows.mesh, lanterns.mesh);
  return {
    group,
    follow({ drive }) { ({ solids } = drive); },
    dress({ lamps }) {
      for (const lamp of lamps) {                      // `level` of a lamp changes its strength at any time, see near.js
        const { p, c, halo } = lamp, shine = [...c, count++ * .618034 % 1];
        if (halo < .05 || halo > TOWER) continue;
        glows.add(p, [[0, 0, 0, halo], shine], lamp);
        if (lamp.carried) glows.add(p, [[0, 0, 0, -halo * POOL.wide], shine], lamp);
        if (isLantern(lamp) && halo >= .9) waiting.push([p, [[0, 0, 0, halo], shine], lamp]);
      }
    },
    quality(level) { glows.quality(level); lanterns.quality(level); },
    update({ camera }) {
      const dark = U.uDark.value > .01;
      if (solids && waiting.length) for (const [p, ...rest] of waiting.splice(0)) if (standsFree(p)) lanterns.add(p, ...rest);
      glows.update(camera, dark);
      lanterns.update(camera, dark);
    },
  };
}
