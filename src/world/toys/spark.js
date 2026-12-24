// "Could cause severe damage … if high enough voltage, prob not." That stands beside the machine on Ben's drawing from his childhood, and here the car can find out. Whoever honks near
// the machine, touches it or drives under it is struck by its spark. In a cartoon one would see the skeleton now. Here one sees the plan: the car and the ground lose their paint and are
// their own construction drawing for a moment. Then the pad behind the machine turns to its second page, and somebody keeps count.
// Each time more of the island is a drawing. A car that drives by itself is struck as well, once in every visit, and nothing slows it down.
import * as T from 'three';
import { breeze, makeSpring, smooth, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { clamp, mix } from './moves.js';
import { makeBare } from './rub.js';

const HEARS = 14, UNDER = 4.9, LEFT = 6.5;             // meters between the car and the coils: honking counts from here on, and driving under them. From here on it has left again
const LEANS = 17, NEAREST = 6;                         // meters: from here on the sparks lean toward the car, and from here on they lean as far as they can
const TIRED = 7;                                       // seconds until it strikes again. Until then no spark hangs in front of the words, and then the first page of the pad is back
const PASSES = { from: 49.5, to: 54, takes: .5 };      // the road meters where a car that drives by itself is struck, and the seconds that the spark follows it

const ROOF = [0, 1.9, .1], EXHAUST = [1.4, .8, 2.3];   // meters from the middle of the car. The cloud comes out beside it, because nobody would see it in front of its back, see spray.js
const LIFTS = .34, SLIDES = .22;                       // meters that the car hangs above the ground in the spark, and in how many seconds it stops there
const CIRCLE = 4.6, PLACE = { x: 43.6, z: 28.6, r: 14 }, FAR = 30;                             // meters without paint: around the car, then the whole place, then everything
const PATCH = 3.4, APART = 4.6, SPREADS = 15;          // large circles are made of small ones, this large and this far apart, so that the paint can come back from the car outward: this fast, in m/s

// What happens when, in seconds after the honk.
const CRACKS = .42, PULSES = [[0, .5], [.95, 1.42]];   // the spark strikes. From then on: when the paint is off
const DROPS = CRACKS + 1.55, HOPS = DROPS + .4, SHAKES = HOPS + .62, BLINKS = [HOPS + .6, HOPS + .9], COUGHS = HOPS + 1.35, TURNS = COUGHS + 1.1, COUNTS = TURNS + 1.25, OVER = COUNTS + 1;
const CLOSER = COUGHS + .1;                            // the camera comes closer to the pad
const WIGGLES = [1.5, -2.7, 2.6, -2.2, 1.1];           // radians per second, one every tenth of a second: it shakes itself like a dog

const PAD = { s: 62.4, side: -5 }, READER = { s: 49, side: 1.5 };                              // where the pad stands, and from where it is read
const TOP = 3.576, HIGH = 2.904, CUTS = [1.176, 1.152];                                        // meters: the upper edge of its pages, how high they are, and where the first one bends. See art/places/toys_drawing.py
const TAKES = 1, FOLLOWS = .1;                        // seconds in which a page is turned, and how much later than its upper part the lower one comes
const TRIES = 10;                                      // so many can be counted

const BOLTS = 6, NODES = 9;                            // how many sparks there are at most, and into how many pieces each is broken
const FLICKERS = .07;                                  // seconds until a spark takes another way

export const finds = { spark: 'Then your car turned into a drawing' };

/** A spark is a ribbon that always faces the eye. position: the number of its corner, the side of the ribbon, and which spark it is. uFrom, uTo: where it runs, and how wide it is there. */
const VERTEX = /* glsl */`
uniform vec4 uFrom[${BOLTS}], uTo[${BOLTS}]; uniform float uBeat; varying float vSide;
vec3 wild(float n) { return fract(sin(vec3(n, n + 3.1, n + 7.7) * 12.9898) * 437.585) * 2. - 1.; }
vec3 corner(int i, float n) {
  vec3 a = uFrom[i].xyz, b = uTo[i].xyz; float t = clamp(n / ${(NODES - 1).toFixed(1)}, 0., 1.);
  return mix(a, b, t) + wild(n + float(i) * 17. + uBeat * 5.3) * distance(a, b) * .11 * smoothstep(0., .2, t) * smoothstep(1., .85, t);
}
void main() {
  int i = int(position.z); float n = position.x, wide = mix(uFrom[i].w, uTo[i].w, n / ${(NODES - 1).toFixed(1)});
  vec3 P = corner(i, n), along = corner(i, n + 1.) - corner(i, n - 1.), aside = normalize(cross(along, cameraPosition - P) + 1e-5);
  vSide = position.y; gl_Position = wide > 0. ? projectionMatrix * viewMatrix * vec4(P + aside * position.y * wide, 1.) : vec4(2., 2., 2., 1.);
}`;
const FRAGMENT = /* glsl */`
varying float vSide;
void main() {
  float d = abs(vSide); vec3 c = mix(vec3(1.7, 1.8, 1.7), mix(vec3(.30, .95, 1.6), vec3(.06, .16, .62), smoothstep(.55, .8, d)), smoothstep(.22, .42, d));
  put(c, smoothstep(1., .82, d));
}`;

/** All sparks as one mesh. set(i, from, to, wide) shows one of them, hide(i) puts it out, without i all. */
function makeSparks({ look, put, calm }) {
  const corners = [], index = [], some = () => Array.from({ length: BOLTS }, () => new T.Vector4()), uniforms = { uFrom: { value: some() }, uTo: { value: some() }, uBeat: { value: 0 } };
  for (let i = 0; i < BOLTS; i++) for (let n = 0; n < NODES; n++) {
    const first = corners.length / 3;
    corners.push(n, -1, i, n, 1, i);
    if (n) index.push(first - 2, first - 1, first, first, first - 1, first + 1);
  }
  const shape = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(corners, 3)).setIndex(index);
  const mesh = new T.Mesh(shape, look.material(VERTEX, FRAGMENT, { uniforms, transparent: true, depthWrite: false, side: T.DoubleSide })), { uFrom, uTo, uBeat } = uniforms;
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 18;
  put(mesh);
  let beat = 0;
  return {
    set(i, a, b, wide) { uFrom.value[i].set(a.x, a.y, a.z, wide); uTo.value[i].set(b.x, b.y, b.z, wide * .6); mesh.visible = true; },
    hide(i) { uFrom.value.forEach((from, n) => { if (i === undefined || n === i) from.w = uTo.value[n].w = 0; }); mesh.visible = uFrom.value.some(({ w }) => w > 0); },
    step(dt) { beat += dt / FLICKERS / (calm ? 3 : 1); uBeat.value = Math.floor(beat) % 97; },
  };
}

export function create(world) {
  const { car, road, ground, solids, stage, place, drive, watch, play, look, shake, begin, found, headlights, calm } = world, bare = makeBare(world);
  const home = road.at(57, -5), from = new T.Vector3(), to = new T.Vector3(), sparks = makeSparks(world), tall = makeSpring({ period: .34, calm: .22, at: 1 });
  let coils = null, moments = null, next = 0, time = 0, strikes = 0, tired = 0, count = 0, over = null, back = null, passed = false, struck = false;     // strikes: seconds that the spark still stands. struck: whoever only stands there afterwards is left alone
  let patches = [], heals = null, healed = 0, idle = 0, leaning = false;                         // patches: circles without paint. heals: how many seconds ago the paint began to come back
  let pad = null, pages = [], marks = [], turned = false, since = 0, stir = 0, wind = 0;         // since: how many seconds ago a page was turned. stir: how much the pages flap
  const closer = makeSoft();                           // where the camera is between its two seats

  // ---------------------------------------------------------------- the pad
  world.bring('toys_drawing', { pad: 1, page1: 1, page2: 1, page3: 1, mark: TRIES }).then(({ pad: [one], page1, page2, page3, mark }) => {
    const { x, z } = road.at(PAD.s, PAD.side), reader = road.at(READER.s, READER.side), y = ground.height(x, z), yaw = Math.atan2(reader.x - x, reader.z - z);
    pad = one;
    pages = [...page1, ...page2, ...page3];
    marks = mark;
    pad.position.set(x, y, z);
    pad.rotation.y = yaw;
    pad.add(pages[0], ...marks);
    pages[0].add(pages[1]);
    pages[1].add(pages[2]);
    pages.forEach((part, i) => { part.visible = true; if (i) part.position.y = -CUTS[i - 1]; });
    marks.forEach((stroke, i) => {                     // four beside each other, and the fifth across them
      const five = Math.floor(i / 5), n = i % 5;
      stroke.position.set(-1.22 + five * 1.3 + (n < 4 ? n * .2 : .66), TOP - HIGH + (n < 4 ? .60 : .52), .014);
      if (n === 4) stroke.rotation.z = -1.05;
    });
    solids.add({ at: [x, y, z], ax: [Math.cos(yaw), 0, -Math.sin(yaw)], w: 3.5, d: .3, h: 3.4 });
    pad.visible = true;
    lay();
  });

  /** The first page hangs there, or it has been turned over the top and hangs behind the board. Its lower parts come a little later than the upper ones, as paper does. */
  function lay() {
    if (!pad) return;
    const angles = pages.map((_, i) => { const t = since ? smooth(0, TAKES, since - i * FOLLOWS) : 1; return 2 * Math.PI * (turned ? t : 1 - t); });
    pages[0].position.set(0, TOP + .17 * Math.sin(angles[0] / 2), mix(.05, -.26, angles[0] / 2 / Math.PI));
    pages.forEach((part, i) => { part.rotation.x = (i ? angles[i - 1] : 0) - angles[i] + (i ? (.012 + .1 * stir) * breeze(wind * 2.4 + i, i) : 0); });
  }

  function turn(yes) {
    if (!pad || turned === yes) return;
    turned = yes;
    since = 1e-3;
    play('fold', { at: pad.position, pitch: yes ? 1 : .8, volume: yes ? 1 : .6 });
  }

  /** One more try, and nothing has happened. */
  function tally() {
    const stroke = marks[Math.min(count, TRIES) - 1];
    if (!stroke || stroke.visible) return;
    stroke.scale.y = .02;
    stroke.visible = true;
    play('pencil', { at: pad.position });
  }

  // ---------------------------------------------------------------- the paint
  /** Small circles that cover a large one. */
  function cover({ x, z, r }) {
    const all = [];
    for (let row = -Math.ceil(r / APART); row <= r / APART; row++) for (let i = -Math.ceil(r / APART) - 1; i <= r / APART + 1; i++) {
      const a = (i + (row % 2 ? .5 : 0)) * APART, b = row * APART * .87;
      if (Math.hypot(a, b) < r) all.push({ x: x + a, z: z + b, r: PATCH });
    }
    return all;
  }

  /** The paint goes. all: not only around the car, but as far as it goes this time. */
  function strip(all) {
    const here = { x: car.x, z: car.z, r: CIRCLE }, wide = all && !world.weak && !calm ? [null, null, PLACE, { ...here, r: FAR }][Math.min(count, 3)] : null;
    patches = [here, ...wide ? cover(wide) : []].map(one => ({ ...one, far: Math.hypot(one.x - here.x, one.z - here.z) }));
    heals = null;
    bare(patches);
  }

  /** It comes back, from the car outward. */
  function heal(dt) {
    heals += dt;
    const left = patches.filter(({ far }) => far > heals * SPREADS);
    if (left.length === patches.length || left.length && heals < healed + .1) return;            // each time the whole map is filled again
    patches = left;
    healed = heals;
    bare(patches);
    if (!left.length) heals = null;
  }

  const paint = () => { heals = healed = 0; heal(1e-3); };

  // ---------------------------------------------------------------- the show
  /** Where the camera stands and what it looks at: first it sees the car and the machine, and then over the car to the second page. comes: the seconds that it takes to get there. */
  function film(comes) {
    const soon = CRACKS + SLIDES, x = car.x + car.vx * soon, z = car.z + car.vz * soon, { s } = road.nearest(x, z, world.here.s);                       // where the spark will hold the car
    const a = road.at(clamp(s - 6.6, 36, 53), 4.2), p = pad?.position ?? home, yaw = pad?.rotation.y ?? 0;
    const first = { at: [a.x, a.y + 2.6, a.z], look: [mix(coils.x, x, .55), mix(coils.y - 1.4, car.y + 1.2, .45), mix(coils.z, z, .55)] };
    const far = Math.hypot(x - p.x, z - p.z), aside = wrap(Math.atan2(x - p.x, z - p.z) - yaw), before = Math.abs(aside) < .9 && far > 3.4;
    const way = before ? aside + yaw : yaw, u = Math.sin(way), w = Math.cos(way);                // from the pad to the camera
    const away = before ? Math.min(far + 2.6, 10.5) : 9.4, left = before ? 2 * smooth(14, 10.5, far) : 0;                    // if the car is far away it goes past it, or the coils would hang in front of the words
    const second = { at: [p.x + u * away - w * left, 0, p.z + w * away + u * left], look: [mix(p.x, x, before ? .06 : 0), p.y + 1.9, mix(p.z, z, before ? .06 : 0)] };
    second.at[1] = Math.max(ground.height(second.at[0], second.at[2]), car.y) + (before ? 2.7 : 2);
    const go = what => () => first[what].map((v, i) => mix(v, second[what][i], closer.value));
    closer.set(0);
    back = watch({ at: go('at'), look: go('look'), lens: 39, comes, goes: 1.1, seconds: OVER + 1 });
  }

  /** The camera returns to its place behind the car. */
  function leave() { back?.(); back = null; }

  function gather() {
    play('crackle', { at: coils, pitch: 1.5 });
    if (Math.cos(car.yaw - road.at(world.here.s).yaw) > 0) film(.9);
  }

  function crack() {
    const { x, z, yaw, vx, vz, pitch, roll } = car, up = Math.max(car.y - ground.height(x, z), 0);
    count++;
    strikes = DROPS - CRACKS;
    stir = 1;
    if (!back) film(.01);                              // whoever comes down the road sees the machine from behind. To the other side it would be a long way through the trees, so with the spark there is a cut
    const p = drive.point(ROOF);
    play('crackle', { at: p, pitch: .7 });
    play('crackle', { at: p });
    look.burst?.('spark', 20, p, { wide: .5, out: 3, up: 2.6 });
    shake(.4);
    if (calm) return;
    drive.hold(t => {
      if (strikes <= 0) return null;
      const slides = SLIDES * (1 - Math.exp(-t / SLIDES)), a = x + vx * slides, b = z + vz * slides, wild = Math.min(t * 8, 1);
      return {
        x: a, y: ground.height(a, b) + up + LIFTS * smooth(0, .16, t) + .02 * wild * Math.sin(t * 71), z: b,
        yaw: yaw + .03 * wild * Math.sin(t * 57), pitch: pitch + .03 * wild * Math.sin(t * 83 + 1), roll: roll + .05 * wild * Math.sin(t * 64),
      };
    }, { loose: 0, keeps: Infinity, ends: how => { if (how === 'taken') end(); } });
  }

  /** The car is so shocked that it honks, a little late. */
  function startle() {
    if (!calm) drive.push({ y: 2.3 });
    play('horn', { at: car });
  }

  /** A small cloud leaves the exhaust. */
  function cough() {
    const p = drive.point(EXHAUST);
    if (!calm) drive.push({ pitch: .7 });
    play('sneeze', { at: p });
    look.burst?.('dust', 34, p, { wide: .22, out: .5, up: 3.2, colors: ['#ffffff', '#e4dfe8', '#bdb7c8'] });
  }

  const SHOW = [
    [0, gather], [CRACKS, crack], [CRACKS + PULSES[0][0], () => strip(false)], ...calm ? [] : [[CRACKS + PULSES[0][1], paint], [CRACKS + PULSES[1][0], () => strip(true)]], [CRACKS + PULSES[1][1], paint],
    [HOPS, startle], ...calm ? [] : WIGGLES.map((roll, i) => [SHAKES + i * .1, () => drive.push({ roll })]), ...BLINKS.flatMap(t => [[t, () => headlights(2)], [t + .16, () => headlights(0)]]), [COUGHS, cough], [TURNS, () => { headlights(null); turn(true); }],
    [COUNTS, tally], [COUNTS + .5, () => found('spark')], [OVER, () => end()],
  ];

  /** A car that drives by itself gets a short one on its way, and the ground ahead of it is a drawing until it has passed. */
  const PASS = [
    [0, () => {
      count++;
      strikes = PASSES.takes;
      stir = 1;
      const p = drive.point(ROOF);
      play('crackle', { at: p, pitch: .8 });
      look.burst?.('spark', 14, p, { wide: .5, out: 3, up: 2.6, vx: car.vx, vz: car.vz });
      heals = null;
      patches = [.25, .55, .85, 1.15].map(t => ({ x: car.x + car.vx * t, z: car.z + car.vz * t, r: 3.6, far: 0 }));
      bare(patches);
    }],
    [.75, () => turn(true)], [.95, paint], [1.6, tally], [2.2, () => { found('spark'); end(); }],
  ];

  function run(list) { moments = list; next = 0; time = 0; }

  /** The spark reaches for the car. */
  function strike() {
    if (moments || tired) return;
    over = begin(end);
    if (!over) return;
    struck = true;
    run(calm && Math.abs(car.speed) > 3 ? PASS : SHOW);
  }

  /** Somebody provokes the machine. */
  function provoke() {
    if (!coils || Math.hypot(car.x - coils.x, car.z - coils.z) > HEARS) return;
    if (world.free) strike(); else if (world.rides && !moments && !tired) run(PASS);
  }

  /** Whoever drives on right away gets the answer sooner, while the pad is still in the picture. What has happened already is not repeated. */
  function hurry() {
    const shocked = time >= HOPS, coughed = time >= COUGHS;
    if (turned) leave();
    headlights(null);
    run([...shocked ? [] : [[0, startle]], [.1, () => turn(true)], ...coughed ? [] : [[.5, cough]], [1.3, leave], [1.5, tally], [2, () => { found('spark'); end(); }]]);
  }

  /** It is over, or has to stop. */
  function end() {
    moments = null;
    strikes = 0;
    leave();
    over?.();
    over = null;
    if (patches.length && heals === null) paint();
    sparks.hide();
    headlights(null);
    tall.set(1);
    stage.carModel.shape();
    tired = TIRED;
  }

  /** The sparks between the machine and the car, and those from its wheels to the ground. */
  function shine(all) {
    const p = drive.point(ROOF), blinks = Math.floor(time / .11);
    for (let i = 0; i < 3; i++) {
      from.set(coils.x, coils.y + (i - 1) * .55, coils.z);
      to.set(p.x + (i - 1) * .45, p.y - (i - 1 ? .1 : 0), p.z + (i - 1) * .3);
      if (i === 1 || (blinks + i) % 3) sparks.set(i, from, to, i === 1 ? .19 : .075); else sparks.hide(i);
    }
    if (all) for (let i = 3; i < BOLTS; i++) {
      const a = blinks * 2.4 + i * 2.1, q = drive.point([Math.sin(a) > 0 ? .8 : -.8, .35, Math.cos(a) * 1.7]), x = q.x + Math.sin(a) * .5, z = q.z + Math.cos(a) * .5;
      sparks.set(i, from.set(q.x, q.y, q.z), to.set(x, ground.height(x, z), z), .06);
    }
  }

  /** They lean toward the car, the closer it is the farther. */
  function lean(dt, apart) {
    idle -= dt;
    if (idle > 0) return;
    const near = smooth(LEANS, NEAREST, apart);
    leaning = !leaning && Math.random() < .4 + .6 * near;
    idle = leaning ? .10 + .08 * Math.random() : .06 + (.5 - .4 * near) * Math.random();
    sparks.hide();
    if (!leaning) return;
    const p = drive.point(ROOF), some = far => (Math.random() - .5) * far;
    for (let i = 0; i < 2; i++) {
      from.set(coils.x + some(.5), coils.y + some(.8), coils.z + some(.4));
      to.set(p.x, p.y, p.z).sub(from).setLength(.5 + (1.2 + 1.6 * Math.random()) * near).add(from);
      to.x += some(.6); to.y += some(.6); to.z += some(.6);
      sparks.set(i, from, to, .045 + .04 * near);
    }
  }

  return {
    at: { x: home.x, z: home.z }, r: 34,
    tick(dt) {
      coils ??= place('child')?.spot('arc');
      if (!coils) return;
      const { free, rides, here } = world, apart = Math.hypot(car.x - coils.x, car.z - coils.z);
      time += dt;
      wind += dt;
      tired = Math.max(tired - dt, 0);
      strikes = Math.max(strikes - dt, 0);
      stir = Math.max(stir - dt / 2.5, 0);
      sparks.step(dt);
      if (since && (since += dt) > TAKES + pages.length * FOLLOWS) since = 0;
      lay();
      for (const stroke of marks) if (stroke.visible && stroke.scale.y < 1) stroke.scale.y = Math.min(stroke.scale.y + dt / .16, 1);
      if (heals !== null) heal(dt);
      while (moments && next < moments.length && time >= moments[next][0]) moments[next++][1]();
      if (moments) {
        if (strikes) shine(moments === SHOW); else sparks.hide();
        if (moments !== PASS && !calm) { const high = tall.step(dt, strikes ? 1.1 : 1); stage.carModel.shape(1.5 - high / 2, high, 1.5 - high / 2); }
        if (moments !== SHOW) return;
        closer.follow(time > CLOSER ? 1 : 0, 1.1, dt);
        if (time > DROPS && (world.hands.gas || world.hands.brake) && Math.abs(car.speed) > 2.5) hurry();
        return;
      }
      if (apart > LEFT) struck = false;
      if (tired) return;
      if (apart < LEANS) lean(dt, apart); else if (leaning) { leaning = false; sparks.hide(); }
      if (turned && !since) turn(false);
      if (free && apart < UNDER && !struck) strike();
      if (rides && !passed && here.s > PASSES.from && here.s < PASSES.to) { passed = true; run(PASS); }
    },
    honk: provoke,
    /** A finger on the coils does what the horn does. When they cannot reach the car, they crackle as they always do. */
    get things() { return coils ? [{ at: coils, r: 1.2, stays: true, touch() { provoke(); if (!moments) place('child').life.touch.arc(); } }] : []; },
    rest() {
      if (moments) end();
      patches = [];
      bare(patches);
      heals = null;
      tired = since = stir = 0;
      turned = leaning = struck = false;
      sparks.hide();
      lay();
    },
  };
}
