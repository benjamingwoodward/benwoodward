// Rain from one small cloud. Every drop is a single long pull with the brush: it falls a little aslant and at a speed of its own, grows thin toward its upper end,
// and where it lands a few small dabs jump up from the street. The cloud is a model, and where it stands there is a spot whose name begins with "rain".
import { BRUSH } from '../materials.js';
import { float, vec } from './dabs.js';
import { makeNear } from './near.js';

const DROPS = 88, CROWN = 3, ALL = DROPS * (1 + CROWN);
const CLOUD = { long: 2.7, wide: 1.15, turn: 82 };     // half the length and the width of its underside in meters, and which way it lies, in degrees from east toward north
const FALL = [.115, -1, .05], LEAPS = .36, WAITS = .3; // the way of a drop, and how long its crown jumps and its place stays empty, in seconds

const VERTEX = /* glsl */`
attribute vec4 aFrom; attribute float aSeen;             /* aFrom: the middle of the cloud's underside, and a number of its own */
void main() {
  gl_Position = vec4(2., 2., 2., 1.); if (uCalm > .5) return;
  int n = gl_InstanceID % ${ALL}, drop = n < ${DROPS} ? n : (n - ${DROPS}) / ${CROWN}; float part = float((n - ${DROPS}) % ${CROWN}); bool falls = n < ${DROPS};
  vec4 own = hash4(vec2(float(drop), aFrom.w * 57. + 3.)); float much = aSeen * smoothstep(0., .5, arrived(aFrom.xyz, own.w)); if (much <= 0.) return;
  float speed = mix(7.5, 11.5, own.x), deep = aFrom.y - landAt(aFrom.xz), turn = uTime / (deep / speed + ${float(LEAPS + WAITS)}) + own.y, t = fract(turn) * (deep / speed + ${float(LEAPS + WAITS)});
  vec4 r = hash4(vec3(float(drop), mod(floor(turn), 499.), aFrom.w * 91.));

  /* where it leaves the cloud, and where it meets the street */
  const vec3 DOWN = normalize(${vec(...FALL)}); const vec2 AXIS = ${vec(+Math.cos(CLOUD.turn * Math.PI / 180).toFixed(4), +-Math.sin(CLOUD.turn * Math.PI / 180).toFixed(4))};
  float out_ = sqrt(r.x), a = r.y * 6.2832; vec2 across = AXIS * cos(a) * out_ * ${float(CLOUD.long)} + vec2(-AXIS.y, AXIS.x) * sin(a) * out_ * ${float(CLOUD.wide)};
  vec3 top = aFrom.xyz + vec3(across.x, .25 * (1. - r.x), across.y); vec2 foot = top.xz + DOWN.xz / -DOWN.y * deep; float low = landAt(foot) + .05, way = (top.y - low) / -DOWN.y, land = way / speed;
  vec3 P, D; float len, wid, brush; vec4 q = hash4(vec3(float(n), mod(floor(turn), 499.), 7.));
  if (falls) {
    float head = min(t * speed, way), tail = clamp(t * speed - mix(.7, 1.5, r.z * r.z), 0., way); len = head - tail; if (len < .04) return;
    P = top + DOWN * (head + tail) * .5; D = -DOWN; wid = mix(.030, .058, own.z); brush = ${float(BRUSH.long)};
    much *= smoothstep(0., .9, head) * (.72 + .28 * r.w);
  } else {
    float u = (t - land) / ${float(LEAPS)}; if (u <= 0. || u >= 1.) return;
    float round_ = 6.2832 * (r.w + part / ${float(CROWN)} + .12 * q.x), reach = mix(.10, .24, q.y); vec3 side = vec3(cos(round_), 0., sin(round_));
    P = vec3(top.x, 0., top.z) + vec3(DOWN.x, 0., DOWN.z) * way + side * reach * u; P.y = low + mix(.10, .26, q.z) * 4. * u * (1. - u); D = normalize(side * reach + vec3(0., (1. - 2. * u) * .5, 0.));
    len = .11; wid = .055; brush = ${float(BRUSH.dab)}; much *= (1. - u * u) * .85;
  }
  float dist = distance(P, cameraPosition); if (dot(P - cameraPosition, uAhead) < 0.) return;
  much *= smoothstep(1.5, 5., dist); if (much <= .01) return;                               /* a drop right before the lens would be a gray bar across the picture */
  wid = max(wid, 2.1 * uPixel * dist / uPx); len = max(len, wid * 1.2);

  /* the light of the sky on water, always a little lighter than what is behind it */
  vec3 c = caught(P); c = mix(c, lum(c) * vec3(.80, .95, 1.24), .62) * 1.22 + .03; vC = tone(fogged(c, P)); vC2 = vC * vec3(.86, .93, 1.02);
  dab(P, D, len, wid, brush + floor(q.w * 4.), 1., .05); look(much, .92, 0., falls ? .8 : 0.);
}`;

export function makeRain(kit) {
  const near = makeNear(kit, { name: 'rain', numbers: ['aFrom'], strokes: ALL, most: 1, reach: [55, 80, 120, 150], order: 13, vertex: VERTEX });
  return {
    group: near.mesh, quality: near.quality,
    dress({ spots }) { for (const { id, p } of spots) if (id.startsWith('rain')) near.add(p, [[0, 0, 0, .37]], { own: true }); },
    update({ camera, calm }) { near.update(camera, !calm); },
  };
}
