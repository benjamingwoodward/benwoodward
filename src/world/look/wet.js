// Wet ground. After a night of rain, in the thaw and on trodden snow a road is a dark mirror: far ahead it carries the sky, lamps and lit windows run down it
// in long broken pulls toward the viewer, and the car stands on its own dark image. Nothing is drawn twice for that. Every stroke of the road follows its
// mirror ray over the maps of the island and asks what stands there and what shines there. How wet it is belongs to the light of the place, see hours.js.
import { COLUMNS_ON } from './gleams.js';

/** How well each ground mirrors when it is wet, in the order of earth.js: grass, rock, dirt, asphalt, cobbles, snow (trodden to ice), sand. */
const TAKES = [0, 0, .8, 1, 1, .6, .3];
/** Where the ray looks down on the maps, in meters from the stroke. The coat below asks for every pixel, so it looks less often. */
const STROKES = [1.6, 4, 8, 15, 28], COAT = [3, 9, 22];

const list = numbers => `float[${numbers.length}](${numbers.map(v => v.toFixed(2)).join(', ')})`;

/** For both kinds of shader, after MIX and EARTH. columns: with one for every lamp and window, see gleams.js. The coat has none, there they would cost too much. */
const words = (AHEAD, columns) => /* glsl */`${columns ? COLUMNS_ON(AHEAD.length) : ''}
uniform float uWet, uSheen;                               /* uWet: 0 is dry, 1: it has just stopped raining. uSheen: 0 if only the strokes mirror something, and the coat below them is just dark */
const float TAKES[7] = ${list(TAKES)}, AHEAD[${AHEAD.length}] = ${list(AHEAD)};
/* How wet a ground of this kind is. road: 1 on it, 0 a few meters beside it. What is paved is wet everywhere, dirt and snow only where wheels have pressed them. */
float wetness(int kind, float road) { return uWet * TAKES[kind] * (kind == 3 || kind == 4 ? 1. : smoothstep(.72, .95, road)); }
/* Puddles stand where the ground is low. 0: only damp, 1: water */
float puddle(vec2 p) { return smoothstep(.47, .60, noise(p * .37 + 3.) * .64 + noise(p * 1.1 + 9.) * .36); }
/* What wet ground shows at P. V: toward the viewer. r: random numbers of the stroke, because a damp road tears the picture into pulls, up and down much more than sideways.
   rgb: the light that comes on top. a: how much of the road's own color it covers, or gold on a blue road would only turn pink. */
vec4 mirroredOn(vec3 P, vec3 V, vec4 r, float pool) {
  vec2 way = -normalize(V.xz + 1e-5); float rise = max(V.y, .02) / max(length(V.xz), .05) * mix(.55 + .9 * r.x, .9 + .2 * r.x, pool), open = 1., clear_ = 1., flatly = turned(max(V.y, 0.));
  way = normalize(way + vec2(-way.y, way.x) * (r.y - .5) * mix(.16, .05, pool)); vec3 lights = vec3(0.), red = vec3(0.);${columns ? ` float fars[${AHEAD.length}], seen[${AHEAD.length}];` : ''}
  for (int i = 0; i < ${AHEAD.length}; i++) {
    float far = AHEAD[i] * (.75 + .5 * r.z), h = far * rise; vec2 at = onMap(P.xz + way * far); vec4 land = textureLod(uLand, at, 0.); vec3 lamp = textureLod(uLamps, at, 0.).rgb;
    lights += lamp * lamp * lum(lamp) * open * smoothstep(.1, .8, h) * smoothstep(6.5, 2.5, h);
    open *= 1. - max(step(.5, land.w) * smoothstep(9., 5., h), smoothstep(-.3, 1.2, land.x - P.y - h));                 /* a house, or a hill */
${columns ? '    fars[i] = far; seen[i] = open;\n' : ''}  }
  /* the car stands in the way: a dark shape, and at its back two red lights */
  vec3 p = (uCarM * vec4(P, 1.)).xyz, w = mat3(uCarM) * vec3(way.x, rise, way.y);
  if (dot(p, p) < 200.) {
    vec2 half_ = vec2(.95, 2.3) * sign(w.xz + 1e-5), slow = 1. / (w.xz + 1e-5), a = (-half_ - p.xz) * slow, b = (half_ - p.xz) * slow; float in_ = max(a.x, a.y), y = p.y + w.y * max(in_, 0.);
    if (min(b.x, b.y) > max(in_, 0.)) {
      float body = smoothstep(2.05, 1.65, y); clear_ = 1. - body; open *= clear_; lights *= clear_; vec3 at = p + w * in_;
      if (in_ > 0. && at.z > 2.2) red = vec3(1., .07, .04) * exp(-pow((abs(at.x) - .74) / .30, 2.) - pow((y - .95) / (y < .95 ? .75 : .35), 2.) - .14 * in_);
    }
  }
  float glass = mix(.05, .16, pool) + mix(.75, 1.25, pool) * pow(flatly, 3.);                 /* more than there is, as a painter would */
  vec3 d = normalize(vec3(way.x, rise, way.y)), shine = (lights * 20. * uLamp + red * uBeams * 1.4) * (.10 + .60 * flatly * flatly)${columns ? ' + columnsOn(P, pool, fars, seen) * clear_ * (.30 + .65 * r.w * r.w) * (.12 + 1.15 * flatly)' : ''};
  return vec4((skyColor(d) + northSheen(d)) * open * glass + shine, min(1.4 * max(shine.r, max(shine.g, shine.b)), .9));
}
`;
export const WET = words(STROKES, true), WET_COAT = words(COAT, false);
