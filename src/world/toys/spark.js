// "Could cause severe damage … if high enough voltage, prob not." That stands beside the machine on Ben's drawing from his childhood, and here the car can find out. Whoever passes
// the machine for the first time is struck by its spark, and after that whoever honks near it, touches it or drives under it. In a cartoon one would see the skeleton now. Here one
// sees the plan: the car and the ground lose their paint, and the hamster in the car (see rub.js) runs for its life. Then the pad behind the machine turns to its second page.
// Each time more of the island is a drawing. A car that drives by itself is struck as well, once in every visit, and nothing slows it down.
import * as T from 'three';
import { breeze, smooth } from '../places/motion.js';
import { mix } from './moves.js';
import { cutaway } from './rub.js';

const HEARS = 10, REACHES = 16;                        // meters between the car and the coils: so close it hears the horn, and so far the spark reaches at the view of the ring
const UNDER = 4.9, LEFT = 6.5;                         // here the car drives under them, and here it has left again
const LEANS = 17, NEAREST = 6;                         // meters: from here on the sparks lean toward the car, and from here on they lean as far as they can
const TIRED = 7;                                       // seconds until it strikes again. Until then no spark hangs in front of the words, and then the first page of the pad is back
const PASSES = 56, LATE = 6, BESIDE = 5;               // the road meter where whoever passes is struck, how much later it may still happen, and how far beside the road that counts
const RIDERS = [47, 51];                               // the road meters where it begins for a car that drives by itself, so that it is over before the next ring
const LEAVES = 10.5;                                   // meters: whoever is so far away again has seen the second page, and takes the camera along

const ROOF = [0, 1.9, .1], EXHAUST = [.5, .6, 2.5];    // meters from the middle of the car
const LIFTS = .8, SLIDES = .22;                        // meters that the car hangs above the ground in the spark, and in how many seconds it stops there
const CIRCLE = 4.6, PLACE = { x: 43.6, z: 28.6, r: 14 }, FAR = 30;                             // meters without paint: around the car, then the whole place, then everything
const PATCH = 3.4, APART = 4.6, SPREADS = 15;          // large circles are made of small ones, this large and this far apart, so that the paint can come back from the car outward: this fast, in m/s

const CRACKS = .7;                                     // seconds that the sparks reach for the car until one strikes
// From then on, in seconds: when the spark lets go, how long the hamster runs for its life, when the paint begins to come back, when the page is turned, when the car coughs, and when it is over.
// Between the fall and the page one has time to look at the hamster, and the hamster at whoever did this to it.
const DRIVEN = { drops: 1.6, runs: 1.6, heals: 2.3, turns: 2.7, coughs: 4.6, over: 5.6 }, RIDDEN = { drops: .9, runs: 1.5, heals: .6, turns: .8, coughs: 1.7, over: 2.2 };

const PAD = { s: 64, side: -5.2 }, READER = { s: 54.5, side: 4 };                              // where the pad stands, and from where it is read
const TOP = 3.576, HIGH = 2.904, CUTS = [1.176, 1.152];                                        // meters: the upper edge of its pages, how high they are, and where the first one bends. See art/places/toys_drawing.py
const TAKES = .8, FOLLOWS = .08;                       // seconds in which a page is turned, and how much later than its upper part the lower one comes

const BOLTS = 6, NODES = 8;                            // how many sparks there are at most, and into how many pieces each is broken
const FLICKERS = .07;                                  // seconds until a spark takes another way

export const finds = { spark: 'Then you met your engine' };

/** A spark is a ribbon that always faces the eye, and from far away it is no thinner than from ten meters. position: the number of its corner, the side of the ribbon, and which spark it is. uFrom, uTo: where it runs, and how wide it is there. */
const VERTEX = /* glsl */`
uniform vec4 uFrom[${BOLTS}], uTo[${BOLTS}]; uniform float uBeat; varying float vSide;
float wild(float n) { return fract(sin(n * 12.9898) * 437.585) * 2. - 1.; }
vec3 corner(int i, float n) {                                                                     // it breaks out only across its way as the eye sees it. Otherwise it would be a knot where it comes toward the eye
  vec3 a = uFrom[i].xyz, b = uTo[i].xyz; float t = clamp(n / ${(NODES - 1).toFixed(1)}, 0., 1.);
  return mix(a, b, t) + cross(b - a, normalize(cameraPosition - mix(a, b, .5))) * wild(n + float(i) * 17. + uBeat * 5.3) * .16 * smoothstep(0., .2, t) * smoothstep(1., .85, t);
}
void main() {
  int i = int(position.z); float n = position.x, wide = mix(uFrom[i].w, uTo[i].w, n / ${(NODES - 1).toFixed(1)});
  vec3 P = corner(i, n), along = corner(i, n + 1.) - corner(i, n - 1.), aside = normalize(cross(along, cameraPosition - P) + 1e-5);
  vSide = position.y; gl_Position = wide > 0. ? projectionMatrix * viewMatrix * vec4(P + aside * position.y * wide * max(distance(P, cameraPosition) / 10., 1.), 1.) : vec4(2., 2., 2., 1.);
}`;
const FRAGMENT = /* glsl */`
varying float vSide;
void main() {
  float d = abs(vSide); vec3 c = mix(vec3(1.7, 1.8, 1.7), mix(vec3(.30, .95, 1.6), vec3(.06, .16, .62), smoothstep(.55, .8, d)), smoothstep(.22, .42, d));
  put(c, smoothstep(1., .82, d));
}`;

/** All sparks as one mesh. set(i, from, to, wide) shows one of them, hide(i) puts it out, without i all. */
function makeSparks({ look, stage, put, calm }) {
  const corners = [], index = [], some = () => Array.from({ length: BOLTS }, () => new T.Vector4()), uniforms = { uFrom: { value: some() }, uTo: { value: some() }, uBeat: { value: 0 } };
  for (let i = 0; i < BOLTS; i++) for (let n = 0; n < NODES; n++) {
    const first = corners.length / 3;
    corners.push(n, -1, i, n, 1, i);
    if (n) index.push(first - 2, first - 1, first, first, first - 1, first + 1);
  }
  const shape = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(corners, 3)).setIndex(index);
  const mesh = new T.Mesh(shape, look.material(VERTEX, FRAGMENT, { uniforms, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true })), { uFrom, uTo, uBeat } = uniforms;
  mesh.frustumCulled = mesh.visible = mesh.userData.shadow = false;
  mesh.renderOrder = 18;
  put(mesh);
  stage.renderer.compileAsync(mesh, stage.camera, look.scene).catch(() => {});                   // the first picture with a spark should not have to wait for it
  let beat = 0;
  return {
    set(i, a, b, wide) { uFrom.value[i].set(a.x, a.y, a.z, wide); uTo.value[i].set(b.x, b.y, b.z, wide * .6); mesh.visible = true; },
    hide(i) { uFrom.value.forEach((from, n) => { if (i === undefined || n === i) from.w = uTo.value[n].w = 0; }); mesh.visible = uFrom.value.some(({ w }) => w > 0); },
    step(dt) { beat += dt / FLICKERS / (calm ? 3 : 1); uBeat.value = Math.floor(beat) % 97; },
  };
}

export function create(world) {
  const { car, road, ground, solids, stage, place, drive, play, look, shake, begin, found, bare, calm } = world, cut = cutaway(world), { engine, seat } = cut;
  const home = road.at(57, -5), from = new T.Vector3(), to = new T.Vector3(), sparks = makeSparks(world);
  let coils = null, moments = null, next = 0, time = 0, tired = 0, count = 0, over = null;        // moments: the show that goes on, and `next` the first one of them that is still to come
  let strikes = 0, rides = false, views = false, passed = false, struck = false;                  // strikes: seconds that the spark still stands. views: a finger has asked for it at the view of the ring. struck: whoever only stands there afterwards is left alone
  let patches = [], heals = null, healed = 0, idle = 0, leaning = false;                          // patches: circles without paint. heals: how many seconds ago the paint began to come back
  let pad = null, pages = [], turned = false, since = 0, stir = 0, wind = 0;                      // since: how many seconds ago a page was turned. stir: how much the pages flap

  // ---------------------------------------------------------------- the pad
  world.bring('toys_drawing', { pad: 1, page1: 1, page2: 1, page3: 1 }).then(({ pad: [one], page1, page2, page3 }) => {
    const { x, z } = road.at(PAD.s, PAD.side), reader = road.at(READER.s, READER.side), y = ground.height(x, z), yaw = Math.atan2(reader.x - x, reader.z - z);
    pad = one;
    pages = [...page1, ...page2, ...page3];
    pad.position.set(x, y, z);
    pad.rotation.y = yaw;
    pad.add(pages[0]);
    pages[0].add(pages[1]);
    pages[1].add(pages[2]);
    pages.forEach((part, i) => { part.visible = true; if (i) part.position.y = -CUTS[i - 1]; });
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

  /** The camera looks at the pad as well, 0 to 1. An upright picture is so narrow that the car would leave it. */
  const show = (much, upright) => { if (pad) seat.turn({ x: pad.position.x, y: pad.position.y + TOP - HIGH / 2, z: pad.position.z }, stage.camera.aspect > 1 ? much : upright); };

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

  /** The paint goes, each time as far as it goes this time. A car that drives on is a drawing until it has passed. */
  function strip() {
    const { s, side } = world.here, here = { x: car.x, z: car.z, r: CIRCLE }, wide = !rides && !world.weak && !calm ? [null, null, PLACE, { ...here, r: FAR }][Math.min(count, 3)] : null;
    const way = rides ? [.3, .6, .9, 1.2, 1.5].map(t => ({ ...road.at(s + car.speed * t, side), r: PATCH })) : [];
    patches = [here, ...way, ...wide ? cover(wide) : []].map(one => ({ ...one, far: Math.hypot(one.x - here.x, one.z - here.z) }));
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
  function gather() {
    play('crackle', { at: coils, pitch: 1.5 });
    if (views) return;                                                                            // there the camera stays where it is
    seat.sit();
    show(.3, .1);
  }

  function crack() {
    const { x, z, yaw, vx, vz, pitch, roll } = car, up = Math.max(car.y - ground.height(x, z), 0), { drops, runs } = rides ? RIDDEN : DRIVEN, p = drive.point(ROOF);
    count++;
    strikes = drops;
    stir = 1;
    strip();
    engine.scare(runs);
    play('crackle', { at: p, pitch: .7 });
    play('crackle', { at: p });
    look.burst?.('spark', 20, p, { wide: .5, out: 3, up: 2.6, ...rides && { vx, vz } });
    if (rides || calm) return;
    shake(.4);
    drive.hold(t => {
      if (strikes <= 0) return null;
      const slides = SLIDES * (1 - Math.exp(-t / SLIDES)), a = x + vx * slides, b = z + vz * slides, wild = smooth(0, .12, t) * smooth(0, .2, strikes);                // it has to hang still when it is let go, or it would fly off as it trembles
      return {
        x: a, y: ground.height(a, b) + up + LIFTS * smooth(0, .2, t) + .02 * wild * Math.sin(t * 71), z: b,
        yaw: yaw + .03 * wild * Math.sin(t * 57), pitch: pitch + .03 * wild * Math.sin(t * 83 + 1), roll: roll + .05 * wild * Math.sin(t * 64),
      };
    }, { loose: 0, keeps: Infinity, ends: how => { if (how === 'taken') end(); } });
  }

  /** The car has swallowed it, and what is left of it leaves the exhaust. */
  function cough() {
    const p = drive.point(EXHAUST);
    if (!rides && !calm) drive.push({ y: 1.6, pitch: .5 });
    play('horn', { at: car });
    play('sneeze', { at: p });
    look.burst?.('dust', 34, p, { wide: .22, out: .6, up: 3.2, colors: ['#5b5470', '#857e9b', '#c9c4d6'] });
  }

  /** What happens when. */
  const story = ({ heals, turns, coughs, over }) => [
    [0, gather], [CRACKS, crack], [CRACKS + heals, paint], [CRACKS + turns, () => { show(.75, .5); turn(true); }],
    [CRACKS + coughs - .6, () => { if (!rides) show(.2, 0); }], [CRACKS + coughs, cough], [CRACKS + over, () => { found('spark'); end(); }],
  ];

  /** The spark reaches for the car. */
  function strike() {
    if (moments || tired) return;
    rides = world.rides;
    views = !rides && !world.free;
    if (views && Math.abs(car.speed) > .1) return;                                                // it is not at a view, something else has just been going on
    over = begin(end, rides);
    if (!over) return;
    passed ||= !views;
    struck = true;
    moments = story(rides ? RIDDEN : DRIVEN);
    next = time = 0;
  }

  const apart = () => Math.hypot(car.x - coils.x, car.z - coils.z);

  /** It is over, or has to stop. */
  function end() {
    moments = null;
    strikes = 0;
    seat.leave();
    over?.();
    over = null;
    if (patches.length && heals === null) paint();
    sparks.hide();
    tired = TIRED;
  }

  /** Is the car about to pass the machine for the first time? For whoever drives, the spark waits until the car is beside it. */
  function passes() {
    const { s, side } = world.here, { yaw } = road.at(s), fast = -Math.sin(yaw) * car.vx - Math.cos(yaw) * car.vz, late = (s + fast * CRACKS - PASSES) * Math.sign(fast);
    return !passed && !tired && (world.rides ? s > RIDERS[0] && s < RIDERS[1] : Math.abs(side) < BESIDE && Math.abs(fast) > 1 && late > 0 && late < LATE);
  }

  /** The sparks between the machine and the car, and those from its wheels to the ground. */
  function shine() {
    const p = drive.point(ROOF), blinks = Math.floor(time / .11);
    for (let i = 0; i < 3; i++) {
      from.set(coils.x, coils.y + (i - 1) * .55, coils.z);
      to.set(p.x + (i - 1) * .45, p.y - (i - 1 ? .1 : 0), p.z + (i - 1) * .3);
      if (i === 1 || blinks % 3 === i / 2) sparks.set(i, from, to, i === 1 ? .2 : .07); else sparks.hide(i);
    }
    if (!rides) for (let i = 3; i < BOLTS; i++) {
      const a = blinks * 2.4 + i * 2.1, q = drive.point([Math.sin(a) > 0 ? .8 : -.8, .35, Math.cos(a) * 1.7]), x = q.x + Math.sin(a) * .5, z = q.z + Math.cos(a) * .5;
      sparks.set(i, from.set(q.x, q.y, q.z), to.set(x, ground.height(x, z), z), .06);
    }
  }

  /** They lean toward the car, the closer it is the farther. */
  function lean(dt, far) {
    idle -= dt;
    if (idle > 0) return;
    const near = moments ? 1 : smooth(LEANS, NEAREST, far);
    leaning = !leaning && Math.random() < .4 + .6 * near;
    idle = leaning ? .10 + .08 * Math.random() : .06 + (.5 - .4 * near) * Math.random();
    sparks.hide();
    if (!leaning) return;
    const p = drive.point(ROOF), some = wide => (Math.random() - .5) * wide;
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
      const far = apart();
      time += dt;
      wind += dt;
      tired = Math.max(tired - dt, 0);
      strikes = Math.max(strikes - dt, 0);
      stir = Math.max(stir - dt / 2.5, 0);
      sparks.step(dt);
      if (since && (since += dt) > TAKES + pages.length * FOLLOWS) since = 0;
      lay();
      if (heals !== null) heal(dt);
      cut.wants = passes();
      while (moments && next < moments.length && time >= moments[next][0]) moments[next++][1]();
      if (moments) {
        if (strikes) shine(); else if (time < CRACKS) lean(dt, far); else sparks.hide();
        if (!rides && !views && turned && !since && far > LEAVES) { found('spark'); end(); }
        return;
      }
      if (far > LEFT) struck = false;
      if (tired) return;
      if (far < LEANS) lean(dt, far); else if (leaning) { leaning = false; sparks.hide(); }
      if (turned && !since) turn(false);
      if (cut.wants || world.free && far < UNDER && !struck) strike();
    },
    leave: () => sparks.hide(),
    honk() { if (coils && apart() < HEARS) strike(); },
    /** A finger on the coils does what the horn does. When they cannot reach the car, they crackle as they always do. */
    get things() {
      if (!coils) return [];
      const far = apart();
      return [{ at: coils, r: 1.2, stays: true, first: far < REACHES, touch() {
        if (far < (world.free || world.rides ? HEARS : REACHES)) strike();
        if (!moments) place('child').life.touch.arc();
      } }];
    },
    rest() {
      if (moments) end();
      patches = [];
      bare(patches);
      heals = null;
      tired = since = stir = 0;
      turned = leaning = struck = passed = cut.wants = false;
      sparks.hide();
      lay();
    },
  };
}
