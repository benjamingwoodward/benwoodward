// Everything quick: what the car throws up and knocks down (see trails.js), paint and confetti when a ring is reached, and whatever the places ask for.
// It is one list that goes around: the oldest stroke becomes the newest. The shader works out where each one is from its birth alone.
import * as T from 'three';
import { BRUSH } from '../materials.js';
import { float, makeDabs } from './dabs.js';

const COUNTS = [200, 260, 480, 600];                   // how many strokes can be in the air, by quality
export const DENSE = [.33, .5, .85, 1];                 // and which share of what is asked for is thrown

/**
 * life: seconds. fall: how it is pulled down, in m/s2, or up if negative. drag: how soon the air stops it, per second. from, to: width at the beginning and
 * at the end, in meters. long: length by width. fast: what speed adds to the length, in seconds. spin: turns per second. much, cover, blur: see dabs.js.
 * flat: 1 for bits of paper that turn over and over. light: 1 for what shines by itself. thin: how much sun shines through it. Dust is brighter than the road it comes from.
 * most: how long it may be on the screen, in thousandths of the picture's height. The camera drives through all this, and right in front of it a leaf would be a block.
 * veil, foliage and needle come down from a tree and have the time to land, see shaken.js.
 * party, fountain, billow (smoke) and firework are confetti, water, smoke and sparks that are seen from afar. bird: how it beats its wings is the same as how paper turns.
 */
export const KINDS = {
  powder: { life: 1.3, fall: 2.0, drag: 2.3, from: .10, to: .50, long: 1.6, fast: .06, spin: 0, much: .66, cover: 1, blur: .50, brush: BRUSH.dab, most: 130 },
  dust: { life: 1.6, fall: -.12, drag: 2.7, from: .14, to: .80, long: 1.7, fast: .04, spin: 0, much: .50, cover: .95, blur: .55, brush: BRUSH.dab, thin: 1.4, most: 150 },
  sand: { life: .95, fall: 6, drag: 1.2, from: .045, to: .15, long: 1.6, fast: .035, spin: 0, much: .85, cover: 1, blur: .10, brush: BRUSH.dab, most: 90 },
  grass: { life: 1.05, fall: 7.5, drag: .9, from: .04, to: .035, long: 4, fast: 0, spin: 1.4, much: 1, cover: 1, blur: 0, brush: BRUSH.flick, most: 80 },
  water: { life: 1.0, fall: 9, drag: .5, from: .11, to: .07, long: 1.4, fast: .17, spin: 0, much: .95, cover: .9, blur: 0, brush: BRUSH.flick, most: 120 },
  leaf: { life: 2.3, fall: 1.9, drag: 2.1, from: .14, to: .12, long: 1.6, fast: 0, spin: .8, much: 1, cover: 1, blur: 0, brush: BRUSH.dab, thin: 1, most: 32 },
  veil: { life: 2.0, fall: 4.2, drag: 1.9, from: .06, to: .30, long: 1.7, fast: .09, spin: 0, much: .62, cover: 1, blur: .60, brush: BRUSH.dab, most: 110 },
  foliage: { life: 3.4, fall: 3.1, drag: 2.1, from: .15, to: .13, long: 1.6, fast: 0, spin: .6, much: 1, cover: 1, blur: 0, brush: BRUSH.dab, thin: 1, most: 32 },
  needle: { life: 2.2, fall: 5.5, drag: 1.7, from: .06, to: .055, long: 4, fast: 0, spin: .9, much: 1, cover: 1, blur: 0, brush: BRUSH.flick, thin: 3, most: 60 },
  paint: { life: 1.8, fall: 5.2, drag: .8, from: .14, to: .10, long: 2.6, fast: .06, spin: .15, much: 1, cover: 1, blur: 0, brush: BRUSH.loaded, most: 90 },
  breath: { life: 2.8, fall: -.40, drag: 2.2, from: .07, to: .52, long: 1.3, fast: .02, spin: 0, much: .30, cover: .9, blur: .60, brush: BRUSH.soft, most: 90 },
  confetti: { life: 4.8, fall: 2.6, drag: 1.9, from: .13, to: .13, long: 1.6, fast: 0, spin: .5, much: 1, cover: 1, blur: 0, brush: BRUSH.dab, flat: 1, thin: 1, most: 36 },
  party: { life: 4.4, fall: 2.6, drag: 1.7, from: .52, to: .52, long: 1.5, fast: 0, spin: .5, much: 1, cover: 1, blur: 0, brush: BRUSH.dab, flat: 1, thin: 1, most: 36 },
  fountain: { life: 1.9, fall: 9.5, drag: .30, from: .26, to: .14, long: 1.5, fast: .13, spin: 0, much: .95, cover: .9, blur: 0, brush: BRUSH.flick, light: .5, most: 60 },
  bird: { life: 7, fall: -.30, drag: .15, from: .62, to: .62, long: 2.2, fast: 0, spin: .10, much: 1, cover: 1, blur: 0, brush: BRUSH.flick, flat: 1, most: 22 },
  spark: { life: .72, fall: 9, drag: .4, from: .085, to: .035, long: 2, fast: .10, spin: 0, much: 1, cover: .85, blur: .10, brush: BRUSH.drop, light: 1, most: 120 },
  firework: { life: 1.9, fall: 2.4, drag: 1.6, from: .80, to: .26, long: 2.4, fast: .13, spin: 0, much: 1, cover: .95, blur: .05, brush: BRUSH.drop, light: .8, most: 120 },
  billow: { life: 5.2, fall: -.20, drag: 1.5, from: 1.2, to: 4.6, long: 1.25, fast: .02, spin: 0, much: .74, cover: 1, blur: .45, brush: BRUSH.dab, thin: 1.2, most: 260 },
  glare: { life: .55, fall: 0, drag: 1, from: 5, to: 13, long: 1, fast: 0, spin: 0, much: .55, cover: 0, blur: 1, brush: BRUSH.soft, light: 1, most: 900 },
  flash: { life: .20, fall: 0, drag: 1, from: .50, to: .95, long: 1, fast: 0, spin: 0, much: .62, cover: 0, blur: 1, brush: BRUSH.soft, light: 1, most: 900 },
};
const NAMES = Object.keys(KINDS), LONGEST = Math.max(...Object.values(KINDS).map(({ life }) => life)) * 1.3;            // seconds until the last stroke is surely gone

/** One of a list, by chance. */
export const any = list => list[Math.random() * list.length | 0];
const rgb = (...colors) => colors.map(color => (typeof color === 'string' ? [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)) : color));
const SNOW = rgb('#ffffff', '#eef2ff', '#fff3ea', '#dfe6fb'), WATER = rgb('#e6f2fa', '#bcd8ec', '#ffffff'), PAPER = rgb('#e2563c', '#f0b03e', '#3f86c8', '#5c9a47', '#fff3ea', '#e8889c');
/** The colors of each kind, if nobody asks for others. Foliage and needles have those of their tree, or of the grass. */
export const COLORS = {
  powder: SNOW, veil: SNOW, dust: rgb('#efcda6', '#dfb893', '#f6e0c2', '#cbaaa0'), sand: rgb('#dcc49c', '#c9ae9a', '#ecd6a4'),
  grass: rgb('#7f9a45', '#b7ad4c', '#4f7f55'), water: WATER, fountain: WATER, leaf: rgb('#e3a02f', '#d9702e', '#b8402e', '#efc24a'), breath: rgb('#e9ebf4', '#d5daec'),
  paint: rgb('#e2563c', '#f0b03e', '#3f86c8', '#fff3ea'), confetti: PAPER, party: PAPER, bird: rgb('#2a2340', '#3b2f4f', '#241d33'), spark: rgb('#fff1cc', '#ffd98a', '#ffc060'),
  flash: rgb('#fff1cc'), glare: rgb('#fff1cc'), firework: rgb('#ffd98a', '#ff6a5e', '#fff3d6'), billow: rgb('#fff4ea', '#f6ded0', '#e8d2da', '#ffe4c0'), petal: rgb('#ffe3ea', '#f7c3d0', '#fff6f2'), rubber: rgb('#a9a3b4', '#8d8aa2', '#beb6bc'),
};

const row = (name, keys, type = `vec${keys.length}`) => `const ${type} ${name}[${NAMES.length}] = ${type}[](${NAMES.map(kind => `${type}(${keys.map(key => float(KINDS[kind][key] ?? 0)).join(', ')})`).join(', ')});`;
const VERTEX = /* glsl */`
attribute vec4 aBorn, aFling, aTint;                     /* aBorn: where and when. aFling: how fast, and the kind with a random number behind the point */
${row('MOVE', ['life', 'fall', 'drag', 'spin'])} ${row('SIZE', ['from', 'to', 'long', 'fast'])}
${row('LOOK', ['much', 'cover', 'blur', 'brush'])} ${row('SORT', ['flat', 'light', 'thin', 'most'])}
/* A cloud in front of the back of the car is hardly there, so that the driver always sees its lamps. */
float besideCar(vec3 P) {
  vec3 eye = (uCarM * vec4(cameraPosition, 1.)).xyz, q = (uCarM * vec4(P, 1.)).xyz; if (eye.z < 3. || q.z < 1.8) return 1.;
  vec3 seen = mix(eye, q, (2.2 - eye.z) / min(q.z - eye.z, -.01));     /* here the line of sight meets the back of the car */
  return 1. - .88 * smoothstep(1.7, 1.2, abs(seen.x)) * smoothstep(.30, .60, seen.y) * smoothstep(2.5, 2., seen.y);
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.); int kind = int(aFling.w); float own = fract(aFling.w) * 1.01, t = uTime - aBorn.w;
  vec4 move = MOVE[kind], size = SIZE[kind], see = LOOK[kind]; float age = t / (move.x * (.65 + .6 * own)); if (age < 0. || age >= 1.) return;

  /* the air slows it down */
  float eased = (1. - exp(-move.z * t)) / move.z; vec3 w = aFling.xyz * exp(-move.z * t) - vec3(0., move.y * eased, 0.);
  vec3 P = aBorn.xyz + aFling.xyz * eased + uWind * (t - eased) * .6 - vec3(0., move.y / move.z * (t - eased), 0.);
  float floor_ = max(landAt(P.xz), -.02) + .05, lies = max(floor_ - P.y, 0.) * move.z / max(move.y, .1);        /* for how long it has been lying there: in P it sinks on and on */
  if (lies > 0.) { P.y = floor_; w = vec3(0.); }
  vec3 E = P - cameraPosition; float dist = length(E); if (dot(E, uAhead) < .3) return;

  vec3 V = E / dist, D = w - V * dot(w, V), idle = onScreen(own * 40. + (t - lies) * move.w * 6.28); float speed = length(D), clear_ = 1. - see.z;
  float wid = max(mix(size.x, size.y, pow(age, .6)) * (.7 + .6 * own) * mix(1., smoothstep(1., .72, age), clear_), (2.2 + 1.6 * SORT[kind].y) * dist / uPx), len = wid * size.z + speed * size.w;
  float fit = min(SORT[kind].w * dist / uPx / len, 1.); wid *= fit; len *= fit;
  D = speed > .4 && move.w < .5 ? normalize(D + idle * speed * .15) : idle;
  vec3 c = tone(fogged(toLinear(aTint.rgb) * (caught(P) * 1.1 + uSunC * .35 * SORT[kind].z), P));
  if (SORT[kind].x > 0.) { float turned = sin((t - lies) * (6. + 7. * own) + own * 60.); wid *= .18 + .82 * abs(turned); c *= turned > 0. ? 1.12 : .72; }      /* paper shows its bright side, its edge, its dark side */
  if (SORT[kind].y > .9) c = toLinear(aTint.rgb) * mix(vec3(1.5, 1.35, .9), vec3(1.4, .40, .07), smoothstep(.05, .75, age));             /* it cools down from white over gold to orange */
  else if (SORT[kind].y > .7) c = toLinear(aTint.rgb) * mix(2.4, 1.2, age);      /* and this one keeps the color it was made for */
  else if (SORT[kind].y > 0.) c = max(c, toLinear(aTint.rgb) * vec3(.62, 1.05, 1.2));       /* the water of the warm pool is lit from below */
  if (see.z == 1.) widest = 1e3;                         /* a glow has no edges, so it may be wide */
  vC = c; vC2 = turnHue(c, (own - .5) * .5, 1.1) * (.80 + .3 * own);
  dab(P, D, len, wid, see.w + floor(own * 3.99), own < .5 ? 1. : -1., .06);
  look(see.x * smoothstep(0., .05, age) * smoothstep(.6, 2., dist) * mix(1. - smoothstep(.35, 1., age), 1., clear_ * clear_) * (see.z > .2 ? besideCar(P) : 1.), see.y, see.z, 0.);
}`;

export function makeSpray(kit) {
  const most = COUNTS[3], born = new Float32Array(most * 4).fill(-99), fling = new Float32Array(most * 4), tint = new Uint8Array(most * 4);
  const attributes = { aBorn: new T.InstancedBufferAttribute(born, 4), aFling: new T.InstancedBufferAttribute(fling, 4), aTint: new T.InstancedBufferAttribute(tint, 4, true) }, lists = Object.values(attributes);
  for (const list of lists) list.setUsage(T.DynamicDrawUsage);
  const mesh = makeDabs(kit, { name: 'spray', count: most, attributes, order: 17, vertex: VERTEX });
  let room = most, next = 0, now = 0, changed = false, last = -99, quiet = false, dense = 1;

  /** How many there may be of so many strokes: fewer on weak devices, none for visitors who prefer less motion. */
  const share = count => (quiet ? 0 : Math.ceil(count * dense));
  /** Throws one stroke. kind: a name from KINDS. vx, vy, vz: meters per second. color: three numbers from 0 to 255. later: seconds until it starts. */
  const put = (kind, x, y, z, vx, vy, vz, color, later = 0) => {
    const i = next * 4;
    born[i] = x; born[i + 1] = y; born[i + 2] = z; born[i + 3] = now + later;
    fling[i] = vx; fling[i + 1] = vy; fling[i + 2] = vz; fling[i + 3] = NAMES.indexOf(kind) + Math.random() * .98;
    tint[i] = color[0]; tint[i + 1] = color[1]; tint[i + 2] = color[2];
    next = (next + 1) % room;
    changed = true;
    last = now;
  };

  return {
    group: mesh, put, share,
    /**
     * Throws many at once, in all directions. Everything in the last part can be left out. wide: how far around the point they start, in meters. out, up: how fast
     * they leave it. vx, vz: how fast all of them move already. round: they fly apart like a ball. colors: each is '#e2563c' or [226, 86, 60]. Nothing happens for visitors who prefer less motion.
     */
    burst(kind, count, { x, y, z }, { wide = .2, out = 1.5, up = 2, vx = 0, vz = 0, round = false, colors } = {}) {
      const list = colors ? rgb(...colors) : COLORS[kind] ?? COLORS.grass, many = share(count);
      if (many && kind === 'spark') put('flash', x, y, z, vx, 0, vz, COLORS.flash[0]);                           // from afar one sees the light more than the sparks
      if (many && kind === 'firework') put('glare', x, y, z, vx, 0, vz, list[0]);
      for (let i = 0; i < many; i++) {
        const a = Math.random() * 2 * Math.PI, r = wide * (.4 + .6 * Math.random()), v = out * (round ? .8 + .3 * Math.random() : .4 + .8 * Math.random()), rise = 2 * Math.random() - 1, side = v * Math.sqrt(1 - rise * rise);
        if (round) { put(kind, x, y, z, vx + Math.cos(a) * side, up + rise * v, vz + Math.sin(a) * side, any(list)); continue; }
        put(kind, x + Math.cos(a) * r, y, z + Math.sin(a) * r, vx + Math.cos(a) * v, up * (.35 + .9 * Math.random()), vz + Math.sin(a) * v, any(list));
      }
    },
    quality(level) { room = COUNTS[level]; next %= room; dense = DENSE[level]; mesh.geometry.instanceCount = room; },
    update({ time, calm }) {
      now = time;
      quiet = calm;
      mesh.visible = now - last < LONGEST;
      if (changed) for (const list of lists) list.needsUpdate = true;
      changed = false;
    },
  };
}
