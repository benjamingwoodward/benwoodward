// "Could cause severe damage … if high enough voltage, prob not." That stands on the child's drawing beside version two, the one with the coils. Now and then a small spark jumps between them,
// right on the paper. Whoever honks in front of the page, or touches the coils, finds out about the voltage: the ink strikes across to the copper ring, every lamp of the workshop goes down
// and comes back, and the horn of the car has a frog in its throat for a moment. Nothing else happens. Prob not.
import * as T from 'three';
import { smooth } from '../places/motion.js';

const HEARS = 3.9, SEEN = 34;                          // meters: so close to the road in front of the page the horn is heard, and from here on one sees a spark now and then
const TIRED = 3.5;                                     // seconds until it strikes again
const CRACKS = .75, HOLDS = .5, OVER = 2.6;            // seconds in which small sparks gather, for which the big one stands, and until all is quiet
const DIPS = [[.72, .12], [.98, 1.25], [1.12, .3], [1.45, 1.1], [1.7, 1]];                    // seconds, and how bright the lamps are then. Never faster than three times a second, for the sake of those who cannot look at flashing lights
const BOLTS = 5, NODES = 9, FLICKERS = .08;            // how many sparks there are at most, into how many pieces each is broken, and seconds until one takes another way

/** A spark is a ribbon that always faces the eye, and from far away it is no thinner than from ten meters. position: the number of its corner, the side of the ribbon, and which spark it is. uBoltFrom, uBoltTo: where it runs, and how wide it is there. */
const VERTEX = /* glsl */`
uniform vec4 uBoltFrom[${BOLTS}], uBoltTo[${BOLTS}]; uniform float uBoltBeat; varying float vSide;
float wild(float n) { return fract(sin(n * 12.9898) * 437.585) * 2. - 1.; }
vec3 corner(int i, float n) {                                                                     // it breaks out only across its way as the eye sees it
  vec3 a = uBoltFrom[i].xyz, b = uBoltTo[i].xyz; float t = clamp(n / ${(NODES - 1).toFixed(1)}, 0., 1.);
  return mix(a, b, t) + cross(b - a, normalize(cameraPosition - mix(a, b, .5))) * wild(n + float(i) * 17. + uBoltBeat * 5.3) * .15 * smoothstep(0., .2, t) * smoothstep(1., .85, t);
}
void main() {
  int i = int(position.z); float n = position.x, wide = mix(uBoltFrom[i].w, uBoltTo[i].w, n / ${(NODES - 1).toFixed(1)});
  vec3 P = corner(i, n), along = corner(i, n + 1.) - corner(i, n - 1.), aside = normalize(cross(along, cameraPosition - P) + 1e-5);
  vSide = position.y; gl_Position = wide > 0. ? projectionMatrix * viewMatrix * vec4(P + aside * position.y * wide * max(distance(P, cameraPosition) / 10., 1.), 1.) : vec4(2., 2., 2., 1.);
}`;
const FRAGMENT = /* glsl */`
varying float vSide;
void main() {
  float d = abs(vSide); vec3 c = mix(vec3(1.7, 1.8, 1.7), mix(vec3(.22, .80, 1.7), vec3(.02, .07, .55), smoothstep(.45, .62, d)), smoothstep(.16, .34, d));                    // it strikes over white paper, so it needs a dark rim, like the ink around it
  put(c, smoothstep(1., .82, d));
}`;

/** All sparks as one mesh. set(i, from, to, wide) shows one of them. */
function makeBolts({ look, put, calm }) {
  const corners = [], index = [], some = () => Array.from({ length: BOLTS }, () => new T.Vector4()), uniforms = { uBoltFrom: { value: some() }, uBoltTo: { value: some() }, uBoltBeat: { value: 0 } };
  for (let i = 0; i < BOLTS; i++) for (let n = 0; n < NODES; n++) {
    const first = corners.length / 3;
    corners.push(n, -1, i, n, 1, i);
    if (n) index.push(first - 2, first - 1, first, first, first - 1, first + 1);
  }
  const shape = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(corners, 3)).setIndex(index);
  const mesh = new T.Mesh(shape, look.material(VERTEX, FRAGMENT, { uniforms, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true })), { uBoltFrom, uBoltTo, uBoltBeat } = uniforms;
  mesh.frustumCulled = mesh.visible = mesh.userData.shadow = false;
  mesh.renderOrder = 18;
  put(mesh);
  let beat = 0;
  return {
    begin() { for (const one of uBoltFrom.value) one.w = 0; for (const one of uBoltTo.value) one.w = 0; mesh.visible = false; },
    set(i, from, to, wide, thin = wide) { uBoltFrom.value[i].set(from.x, from.y, from.z, wide); uBoltTo.value[i].set(to.x, to.y, to.z, thin); mesh.visible ||= wide > 0; },
    tick(dt) { if (!calm && (beat += dt) > FLICKERS) { beat = 0; uBoltBeat.value = (uBoltBeat.value + 1) % 97; } },
  };
}

/** world: see yard.js. */
export function makeSpark(world) {
  const { car, road, play, spot, sees, calm, note, look, place } = world, [coils, ring, flat, stack] = [1, 2, 3, 4].map(i => spot(`volt${i}`)), bolts = makeBolts(world);
  const middle = coils.clone().lerp(ring, .5), front = road.at(road.nearest(middle.x, middle.z).s), top = middle.clone().add({ x: 0, y: .75, z: .35 }), glint = new T.Vector3(), over = new T.Vector3();
  let time = Infinity, rest = 2, little = 0, which = 0, levels = null, heard = 0;

  const between = (a, b, t, out) => out.copy(a).lerp(b, t);
  function strike() {
    if (time < TIRED) return false;
    time = 0;
    heard = 0;
    little = 0;
    levels = place.lamps.map(lamp => [lamp, lamp.level ?? 1]);
    note('lightning');
    return true;
  }
  /** The lamps go down, come back too bright, and calm down again. */
  function dims() {
    if (!levels) return;
    let i = DIPS.findIndex(([at]) => at > time);
    if (i < 0) { for (const [lamp, level] of levels) lamp.level = level; levels = null; return; }
    const [to, high] = DIPS[i], [from, low] = i ? DIPS[i - 1] : [to - .06, 1], now = low + (high - low) * smooth(from, to, time);
    for (const [lamp, level] of levels) lamp.level = level * (calm ? 1 : now);
  }

  return {
    /** Where the horn is heard by it: { at, HEARS, strike }. */
    at: front, HEARS, strike,
    things: [{ at: middle, r: .85, stays: true, touch: strike }],
    tick(dt) {
      const near = Math.hypot(car.x - middle.x, car.z - middle.z);
      time += dt;
      bolts.begin();
      if (time < OVER) {
        const gathers = smooth(0, CRACKS, time), big = time > CRACKS && time < CRACKS + HOLDS, fades = 1 - smooth(CRACKS + HOLDS * .6, CRACKS + HOLDS, time);
        if (time < CRACKS) {
          bolts.set(0, flat, stack, .05 + .05 * gathers, .03);
          bolts.set(1, coils, between(coils, ring, .25 + .6 * gathers, glint), .05 + .05 * gathers, .015);
          if (time > .3) bolts.set(2, ring, between(ring, coils, .1 + .4 * gathers, over), .05, .012);
        } else if (big) {
          bolts.set(0, coils, top, .22 * fades, .30 * fades);                                  // up from the paper and down again
          bolts.set(1, top, ring, .30 * fades, .20 * fades);
          bolts.set(2, coils, ring, .12 * fades, .08 * fades);
          bolts.set(3, top, between(coils, ring, .8, glint).setY(top.y + .55), .12 * fades, .01);
          bolts.set(4, flat, stack, .10 * fades, .08 * fades);
        }
        const cues = [[0, 'crackle', middle, .9, .9], [.4, 'crackle', middle, 1, 1.15], [CRACKS, 'clack', middle, 1, .6], [CRACKS + .02, 'crackle', ring, 1.3, .7], [CRACKS + .1, 'powerdown', middle, .5, 1.3], [1.55, 'toot', car, .5, .72], [1.62, 'latch', middle, .5, 1.4]];
        while (heard < cues.length && time >= cues[heard][0]) { const [, name, at, volume, pitch] = cues[heard++]; play(name, { at, volume, pitch }); }
        if (time - dt < CRACKS && time >= CRACKS && !calm) look.burst?.('spark', 14, ring, { wide: .3, out: 2, up: 1.5, colors: ['#eaf6ff', '#9fdcff', '#fff1cc'] });
      } else if (!calm && near < SEEN) {               // left alone, it plays with itself
        if (little > 0) { little -= dt; const [a, b] = which ? [flat, stack] : [coils, ring]; bolts.set(0, a, between(a, b, which ? 1 : .55, glint), .06, .02); }
        else if ((rest -= dt) < 0) {
          rest = 2.5 + 4 * Math.random();
          if (sees(middle, 1, SEEN)) { little = .16 + .2 * Math.random(); which = +(Math.random() < .6); play('crackle', { at: middle, volume: .45, pitch: 1.4 }); }
        }
      }
      bolts.tick(dt);
      dims();
    },
    leave() { bolts.begin(); time = Infinity; dims(); },
  };
}
