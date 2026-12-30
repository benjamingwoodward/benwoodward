// Where has the paint arrived? One small map of the island answers that for everything that is painted or drawn.
//
// The paint spreads from the car over the land (see spread.js) and runs ahead of it along the road. What the road comes to later stays a drawing,
// even if it is quite near: the town across the river until the car is on the bridge, and the hill until it climbs up there. Every spot remembers
// for how long the paint has been there. That time tells each line when to light up and each stroke when to fly in, so nothing hangs in the air
// when the car stops.
import { HIGH, LOW, MAPPED } from './rise.js';
import { setSize, MARGIN, around, cell, CELLS, COUNT, HALF, kindsOf, makeSpread, SEA, STEP, xOf, zOf } from './spread.js';

const COMES = 25, LEAVES = 70;                         // meters per second
const LAST = 2.625;                                    // seconds until the last drop at a spot has landed
const DRIES = 1.6, PEELS = 4;                         // how much faster the paint goes than it comes: when the car is far away, and where somebody rubs it out
const WAVE = 1.05;                                     // seconds that the wave at the end needs to the edge of the map
const TIDE = 2.6, HALFWAY = 160, QUAY = [-177.75, -246];  // seconds in which the water gets its paint, from the quay of the first cities out to the horizon. So many meters from there it begins after a quarter of them, and at the horizon after half. QUAY: x and z of the harbor
const FARTHEST = 700;                                  // meters: further than anything on the map, and than anything on land from any other place on it
const SPACING = .5;                                    // meters between two points of the road
const JUMP = 12;                                       // meters: a car that moves further than this between two frames was put somewhere else
const BESIDE = 20;                                     // meters around the car that are painted in any case, whenever the road comes there
const BEHIND = 2.5, STRETCH = 45;                      // meters around a house that belong to it, and meters of road from which on two places are not neighbors any more
const STEEP = 1.1, RISES = 2.5, SEEN = 36, ABOVE = 4;  // a wall: so many meters up for each meter, so far above the road below it, and at most so far away from there. ABOVE: so far below a road the ground does not belong to it
const SIDE = 4;                                        // meters: so much wider than its picture is the strip of land that a view looks over
const SQUARE = 9;                                      // cells along each side of the square around a spot in which a stroke of the coat may look, see `settled`

/**
 * For all shaders, vertex and fragment.
 *   arrived(P, rnd)     for a stroke that flies in. 0: it is not here yet, 1: it has landed. rnd (0 to 1) spreads the strokes of one spot in time.
 *   skyArrived(d, rnd)  the same for the sky in direction d. Its paint comes from the horizon upward.
 *   keeps(P)            is P on something that keeps its paint where somebody rubs it out? Only for what moves
 *   inkAt(P)            x: how much of the drawing is still to be seen, y: how brightly it lights up because the paint is about to come.
 */
export const ARRIVED = /* glsl */`${MAPPED}
uniform float uHeaven, uBeyond; uniform vec4 uKeeps[2];
bool keeps(vec3 P) { return distance(P, uKeeps[0].xyz) < uKeeps[0].w || distance(P, uKeeps[1].xyz) < uKeeps[1].w; }
/* Every stroke asks a slightly different spot, so that the paint ends in single loose strokes. */
vec2 asked(vec3 P, float rnd) { return P.xz + vec2(sin(rnd * 9.), cos(rnd * 7.)) * 1.3; }
/* When the paint comes to this water: 0 at once, 1 last. Its front is not a circle, but as uneven as one that a hand would paint. The same as washes() below. */
float washes(vec2 p) { float d = distance(p, vec2(${QUAY.map(v => v.toFixed(1))})) * (1. + .07 * (sin(p.x * .045 + sin(p.y * .031) * 1.7) + sin(p.y * .053 + sin(p.x * .027 + 2.) * 1.9))); return d / (d + ${HALFWAY}.); }
/* The open sea outside the map. here: what the map says, 0 to 1. */
float beyond(vec3 P, float here) { float d = length(max(abs(P.xz) - MAP + 2., 0.)); return d > 0. ? clamp(uBeyond * 2. - washes(P.xz), 0., 1.) : here; }
/* It climbs up the walls: seconds later for a point above the ground. */
float climbing(vec3 P, float ground) { return clamp(P.y - mix(${LOW}., ${HIGH}., ground), 0., 14.) * .04; }
float arrived(vec3 P, float rnd) {
  vec2 here = texelFetch(uArrival, ivec2(clamp((asked(P, rnd) + MAP) / ${STEP}, 0., MAP * 2. / ${STEP} - 1.)), 0).rg; here.r = beyond(P, here.r); if (here.r >= .995) return 1.; if (here.r <= 0.) return 0.;
  return clamp((here.r * ${LAST} - .60 - climbing(P, here.g) - rnd * rnd * .75) / .70, 0., 1.);
}
/* Is all paint around P dry? Then no stroke there has to look for itself. */
bool settled(vec3 P) { return max(abs(P.x), abs(P.z)) < MAP - 7. ? textureLod(uArrival, P.xz / (MAP * 2.) + .5, 0.).r > .9985 : uBeyond >= 1.; }
float skyArrived(vec3 d, float rnd) { return clamp((uHeaven * 1.7 - max(d.y, 0.) - rnd * .35) / .35, 0., 1.); }
vec2 inkAt(vec3 P) {
  float t = beyond(P, texture2D(uArrival, clamp(P.xz / (MAP * 2.) + .5, .004, .996)).r) * ${LAST};
  return vec2(1. - smoothstep(.9, 1.7, t), smoothstep(0., .25, t) * (1. - smoothstep(.7, 1.5, t)));
}
`;

/**
 * For fragment shaders, after ARRIVED: the coat of paint under the strokes. 0 is paper, 1 is paint.
 *   coated(dry, C, rnd, q)   every stroke of the coat grows from its start (q.x = -1) to its end (q.x = 1), with a round tip (q.y: -1 to 1 across it).
 *                       dry: is this spot settled? C: the middle of the stroke, rnd: its number. Both have to be the same everywhere on it.
 *   flooded(P)          the same for water, which has no coat: long level strokes
 */
export const COATED = /* glsl */`
float grown(vec3 C, float rnd, float x, float edge) {
  vec2 here = textureLod(uArrival, clamp(asked(C, rnd) / (MAP * 2.) + .5, .004, .996), 0.).rg; here.r = beyond(C, here.r); if (here.r >= .995) return 1.; if (here.r <= 0.) return 0.;
  return smoothstep(-edge, edge, (here.r * ${LAST} - .15 - climbing(C, here.g) - rnd * .60) / .45 * 2.7 - 1.2 - x);
}
float coated(bool dry, vec3 C, float rnd, vec2 q) {
  float x = q.x + .35 * q.y * q.y, edge = clamp(fwidth(x), .02, .3);
  return dry ? 1. : grown(C, rnd, x, edge);
}
float flooded(vec3 P) {
  float row = floor(P.z / .5), shift = hash4(vec3(row, 3., 7.)).x, i = floor(P.x / 3.4 + shift), small = fwidth(P.z / .5);
  vec2 q = vec2(fract(P.x / 3.4 + shift), fract(P.z / .5)) * 2. - 1.; float x = q.x + .35 * q.y * q.y, edge = clamp(fwidth(x), .02, .3);
  if (settled(P)) return 1.;
  float near = grown(vec3((i + .5 - shift) * 3.4, 0., (row + .5) * .5), hash4(vec3(row, i, 1.)).x, x, edge);
  return mix(near, grown(P, .5, 0., .02), smoothstep(.3, .6, small));             /* too far away to see single strokes */
}
`;

/** The meter of a road that is closest to (x, z), as a function. */
function meterOn(road) {
  const points = road.filter((_, i) => i % 4 === 0), sections = [];
  // Each group covers at most 32 m along the road. Rule out whole groups
  // before comparing samples, preserving the first match at a crossing.
  for (let start = 0; start < points.length; start += 16) {
    const chunk = points.slice(start, start + 16), xs = chunk.map(p => p[0]), zs = chunk.map(p => p[1]);
    sections.push({ start, end: start + chunk.length, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...zs), bottom: Math.max(...zs) });
  }
  let last = 0;
  return (x, z, high = Infinity, radius = Infinity, fallback = 0) => {
    let best = -1, least = radius * radius;
    if (high === Infinity) {
      // Neighbouring cells usually share the same few road samples.
      const p = points[last];
      least = (p[0] - x) ** 2 + (p[1] - z) ** 2;
      best = last;
    }
    for (const group of sections) {
      const u = Math.max(0, group.left - x, x - group.right), v = Math.max(0, group.top - z, z - group.bottom);
      if (u * u + v * v > least) continue;
      for (let i = group.start; i < group.end; i++) {
        const p = points[i], d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
        if ((d < least || d === least && i < best) && p[2] < high) { least = d; best = i; }
      }
    }
    if (best < 0) return fallback;
    last = best;
    return best * 4 * SPACING;
  };
}

/**
 * What has to be known about the cells of the map before any paint can run. It never changes, so a helper works it out, see ../survey.js.
 * roads: lists of [x, z, height, half width], the first one is the road that the visitor follows.
 * houses: { at, ax, w, d }, the middle and the first side of each, and how long its sides are. All of a house belongs to the stretch of the road that passes it first.
 * kind: see spread.js. low: the height of the ground, as the shaders get it. wobble: so many meters the front is ahead there, or it would be a circle.
 * meters: the meter of the road that each cell belongs to, usually the nearest. But a wall and its foot belong to the road below, where everybody sees them, and not to the one on top.
 */
export function cellsOf(height, roads, houses = [], size = 160) {
  setSize(size);
  const kind = kindsOf(height, roads), low = new Uint8Array(COUNT), wobble = new Float32Array(COUNT), meters = new Float32Array(COUNT), meterAt = meterOn(roads[0]);
  const heights = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const x = xOf(i), z = zOf(i);
    heights[i] = height(x, z);
    low[i] = Math.min(Math.max((heights[i] - LOW) / (HIGH - LOW), 0), 1) * 255;
    wobble[i] = (Math.sin(x * .31 + Math.sin(z * .23) * 1.7) + Math.sin(z * .37 + Math.sin(x * .19 + 2) * 1.9)) * 1.6;
    meters[i] = meterAt(x + wobble[i], z + wobble[(i + COUNT / 2) % COUNT]);
  }
  const points = roads[0].filter((_, i) => i % 4 === 0), ofPoint = 4 * SPACING;
  for (let i = 0; i < COUNT; i++) {
    if (kind[i] === SEA || points[Math.min(Math.round(meters[i] / ofPoint), points.length - 1)][2] < heights[i] + ABOVE) continue;
    const x = xOf(i), z = zOf(i), most = heights[i] + RISES;
    meters[i] = meterAt(x, z, most, SEEN, meters[i]);
  }
  for (let i = CELLS; i < COUNT - CELLS; i++) {
    if (Math.max(Math.abs(heights[i + 1] - heights[i - 1]), Math.abs(heights[i + CELLS] - heights[i - CELLS])) < STEEP * 2 * STEP) continue;
    const x = xOf(i), z = zOf(i);
    let top = 0;
    around(x, z, 3 * STEP, k => { top = Math.max(top, heights[k]); });
    const first = points.findIndex(([a, b, up]) => up < top - RISES && (a - x) ** 2 + (b - z) ** 2 < SEEN * SEEN);
    if (first >= 0) around(x, z, STEP, k => { meters[k] = Math.min(meters[k], first * ofPoint); });
  }
  const owned = houses.map(({ at: [x, , z], ax: [a, , b], w, d }) => {
    let first = Infinity;
    const own = [], reach = Math.hypot(w, d) / 2 + BEHIND;
    around(x, z, reach, i => {
      const p = xOf(i) - x, q = zOf(i) - z, out = Math.max(Math.abs(p * a + q * b) - w / 2, Math.abs(q * a - p * b) - d / 2);
      if (out < BEHIND) own.push(i);
      if (out < STEP / 2) first = Math.min(first, meters[i]);
    });
    return { own, first };
  });
  for (const { own, first } of owned) for (const i of own) if (meters[i] > first + STRETCH) meters[i] = first;
  return { kind, low, wobble, meters };
}

/** When the paint comes to the water there, see ARRIVED. */
const washes = (x, z) => { const d = Math.hypot(x - QUAY[0], z - QUAY[1]) * (1 + .07 * (Math.sin(x * .045 + Math.sin(z * .031) * 1.7) + Math.sin(z * .053 + Math.sin(x * .027 + 2) * 1.9))); return d / (d + HALFWAY); };

/** cells: from cellsOf. road: the one that the visitor follows. calm: no waves of paint, every change is there at once. */
export function makeArrival(T, { kind, low, wobble, meters }, road, calm = false, size = 160) {
  setSize(size); const EVERYWHERE = HALF * 4;
  const { way, measure, wave } = makeSpread(kind), meterAt = meterOn(road), since = new Float32Array(COUNT), painted = new Uint8Array(COUNT), kept = new Uint8Array(COUNT), bared = new Uint8Array(COUNT);
  const data = new Uint8Array(COUNT * 2), texture = new T.DataTexture(data, CELLS, CELLS, T.RGFormat), uniforms = { uArrival: { value: texture }, uHeaven: { value: 0 }, uBeyond: { value: 0 }, uKeeps: { value: [new T.Vector4(), new T.Vector4()] } };
  texture.minFilter = texture.magFilter = T.LinearFilter;
  for (let i = 0; i < COUNT; i++) data[i * 2 + 1] = low[i];

  // The front moves along a small part of the island. Keep independent
  // running counts per row so a new stroke doesn't invalidate the whole
  // map below it. Test boxes only until the first wet cell or dry gap.
  const stride = CELLS + 1, wet = new Uint16Array(stride * CELLS), dry = new Uint16Array(stride * CELLS);
  const active = new Uint8Array(CELLS).fill(1), edges = new Uint8Array(CELLS);
  const pad = (SQUARE - 1) / 2;
  const inBox = (sums, west, north, east, south) => {
    const all = sums === dry, width = east - west + 1;
    for (let row = north; row <= south; row++) {
      const start = row * stride, count = sums[start + east + 1] - sums[start + west];
      if (all ? count < width : count > 0) return !all;
    }
    return all;
  };

  // shore: from which share of the tide on this water gets its paint. 2 is never
  // On the opening tide, revisit only rows where water is changing.
  // Already-wet strokes keep their rows active until the paint is dry.
  const shore = new Float32Array(COUNT).fill(2);
  const firstWater = new Float32Array(CELLS).fill(2), lastWater = new Float32Array(CELLS);
  for (let i = 0; i < COUNT; i++) {
    if (kind[i] !== SEA) continue;
    const row = Math.floor(i / CELLS);
    shore[i] = washes(xOf(i), zOf(i)) / 2;
    firstWater[row] = Math.min(firstWater[row], shore[i]);
    lastWater[row] = Math.max(lastWater[row], shore[i]);
  }

  measure(0, 0, EVERYWHERE);                           // the first time is slow, and nobody should see that when the paint comes

  // The front: where it started, how far it has come (edge) and how far it will go (goal). It either comes or leaves.
  // second: a circle somewhere else that gets painted meanwhile.
  // washed: the water has its paint, or is getting it.
  let front = null, measured = null, leaving = false, first = true, second = null, washed = false, watching = false;
  const mark = (i, value) => {
    if (painted[i] === value) return;
    painted[i] = value;
    active[Math.floor(i / CELLS)] = 1;
  };
  const reach = () => {
    const { edge, goal, meter, wide } = front, rough = Math.min(goal / 30, 1), most = leaving ? goal : edge;
    const visit = i => {
      const far = way[i] - wobble[i] * rough;
      if (most > 0 && far <= most && (wide || far < BESIDE || meters[i] <= meter + most) || leaving && kept[i]) mark(i, 1);
      else if (leaving && (far > edge || edge <= goal)) mark(i, 0);
    };
    if (leaving || wide) { for (let i = 0; i < COUNT; i++) visit(i); }
    else around(front.x, front.z, most + 6, visit);
  };
  const all = () => {
    if (front?.wide) return;
    const { x, z, edge, goal } = front ?? { x: 0, z: 0, edge: 0, goal: 0 }, from = Math.min(Math.max(leaving ? goal : edge, BESIDE), HALF);
    front = { x, z, from, edge: from, goal: EVERYWHERE, wide: true, time: 0 };
    leaving = false;
    wave(x, z);
    measured = { ...front };
  };
  const none = () => { front = second = null; washed = false; for (const list of [painted, since, wet, dry]) list.fill(0); uniforms.uHeaven.value = uniforms.uBeyond.value = 0; active.fill(1); };
  const here = (x, z, radius = 38) => {
    // A skipped descent can finish the road handover before the last
    // raised stroke. Its late starting circle mustn't unpaint the island.
    if (front?.wide) return;
    measure(x, z, EVERYWHERE);
    front = { x, z, meter: meterAt(x, z), edge: Math.min(way.reduce((most, d) => Math.max(most, d)), FARTHEST), goal: radius, wide: false };
    leaving = first = true;
    second = null;
    kept.fill(0);
    measured = { ...front };
  };
  const follow = (x, z, radius) => {
    // A road update mustn't cancel the island-wide wash on the very next
    // frame. Only a new drawing ('none') resets it.
    if (front?.wide) return;
    if (first && leaving) {                            // told right after `here`: this place keeps its paint too
      const last = meterAt(x, z) + radius;
      if (Math.hypot(x - front.x, z - front.z) > 1) around(x, z, radius, i => { if (Math.hypot(xOf(i) - x, zOf(i) - z) < radius + wobble[i] && meters[i] <= last) kept[i] = 1; });
      return;
    }
    if (leaving && front.edge > front.goal) { front.x = x; front.z = z; return; }
    if (!front || Math.hypot(front.x - x, front.z - z) > JUMP) front = { edge: 0 };
    Object.assign(front, { x, z, meter: meterAt(x, z), goal: radius, wide: false });
    leaving = false;
  };
  const also = (x, z, radius, looks = []) => {
    if (front?.wide) return;
    if (second?.x === x && second.z === z && second.looks === looks) return;
    let goal = radius;
    const over = new Uint8Array(COUNT);
    for (const { from: [a, b], to, wide } of looks) {  // what a view looks over on its way to the place. Its roofs and meadows fill the lower half of the picture, whatever road they belong to
      const p = to[0] - a, q = to[1] - b, far = Math.hypot(p, q);
      around(a + p / 2, b + q / 2, far / 2 + SIDE, i => {
        const u = xOf(i) - a, v = zOf(i) - b, ahead = (u * p + v * q) / far;
        if (ahead < -SIDE || ahead > far || Math.abs(u * q - v * p) / far > Math.max(ahead, 0) * wide + SIDE) return;
        over[i] = 1;
        goal = Math.max(goal, Math.hypot(xOf(i) - x, zOf(i) - z) + 4);
      });
    }
    // A distant skyline can sit well beyond the paint around the car. Start on the side
    // facing the driver so the buildings in front take colour before the towers behind.
    const dx = (front?.x ?? x) - x, dz = (front?.z ?? z) - z, distance = Math.hypot(dx, dz);
    const gap = distance - (front?.goal ?? 0) - BESIDE;
    const lead = Math.min(BESIDE, radius / 2, Math.max(0, gap)) / Math.max(distance, 1);
    second = { x, z, looks, over, radius, last: meterAt(x, z) + radius, edge: 0, goal, leadX: dx * lead, leadZ: dz * lead };
  };
  /** The paint runs over this whole circle, whatever road its parts belong to. */
  const over = (x, z, radius) => {
    second = { x, z, looks: null, over: new Uint8Array(COUNT), radius, last: Infinity, edge: 0, goal: radius };
  };
  const spread = dt => {
    const { x, z, goal, radius, last, over, leadX = 0, leadZ = 0 } = second, edge = second.edge = Math.min(second.edge + COMES * dt, goal);
    // Drift back to the original centre by the last frame. Limiting the offset to half
    // the radius keeps the trailing edge moving forward, too. The footprint stays fixed.
    const offset = goal ? 1 - (edge / goal) ** 2 : 0, u = x + leadX * offset, v = z + leadZ * offset;
    around(u, v, edge + 4, i => {
      const a = xOf(i), b = zOf(i), limit = radius + wobble[i];
      if (Math.hypot(a - u, b - v) - wobble[i] >= edge) return;
      if (over[i] || meters[i] <= last && limit > 0 && (a - x) ** 2 + (b - z) ** 2 < limit * limit) { mark(i, 1); kept[i] = 1; }
    });
  };
  /** How many meters the wave has come. For somebody who stands on the hill it moves evenly: that is slowly through the town, and then faster and faster over the water. */
  const waveAt = ({ time, from, goal }) => (time < WAVE ? from * HALF / T.MathUtils.lerp(HALF, from, time / WAVE) : goal);

  const bare = circles => {
    bared.fill(0);
    for (const { x, z, r } of circles) around(x, z, r, i => { if (Math.hypot(xOf(i) - x, zOf(i) - z) < r) bared[i] = 1; });
    active.fill(1);
  };

  /** What moves about in there: the car, and what it pushes. */
  const keep = balls => uniforms.uKeeps.value.forEach((ball, i) => { const { x, y, z, r } = balls[i] ?? { x: 0, y: 0, z: 0, r: 0 }; ball.set(x, y, z, r); });

  const update = dt => {
    if (calm) dt = 1e3;
    const { uHeaven, uBeyond } = uniforms, beforeTide = uBeyond.value, wants = beforeTide > .4, wide = front?.wide;
    first = false;
    if (wide) front.time += dt;
    const tide = uBeyond.value = Math.max(washed ? Math.min(uBeyond.value + dt / TIDE, 1) : 0, wide ? Math.min(Math.max(front.time - WAVE, 0) / TIDE, 1) : 0);
    if (tide !== beforeTide) {
      const low = Math.min(tide, beforeTide), high = Math.max(tide, beforeTide);
      for (let row = 0; row < CELLS; row++) {
        if (high > firstWater[row] && low <= lastWater[row]) active[row] = 1;
      }
    }
    if (wants || !washed) uHeaven.value = Math.min(Math.max(uHeaven.value + (wants ? dt : -dt) / 3.5, 0), 1);
    if (front) {
      const before = front.edge;
      front.edge = wide ? waveAt(front) : leaving ? Math.max(front.edge - LEAVES * dt, front.goal) : Math.min(front.edge + COMES * dt, front.goal);
      const moved = !measured || Math.hypot(measured.x - front.x, measured.z - front.z) > 1 || measured.wide !== front.wide || measured.goal !== front.goal;
      if (moved && !(leaving && front.edge > front.goal)) { measure(front.x, front.z, front.goal + 6); measured = { ...front }; }
      if (moved || front.edge !== before) reach();
      if (leaving && front.edge <= front.goal) leaving = false;
    }
    if (second && second.edge < second.goal) spread(dt);
    if (!active.includes(1)) return;
    const fast = dt * 2 * LAST / TIDE, dries = wide ? fast : dt;                          // in the wave and on the water as fast as on the open sea, so that there is no seam between them
    edges.fill(0);
    for (let row = 0; row < CELLS; row++) {
      if (!active[row]) continue;
      active[row] = 0;
      let corner = row * stride, wetHere = 0, dryHere = 0, changed = false;
      for (let i = row * CELLS, end = i + CELLS; i < end; i++) {
        const water = tide > shore[i], wants = watching || (!bared[i] && (painted[i] || water));
        const old = since[i], t = since[i] = wants ? Math.min(old + (water ? fast : dries), LAST) : Math.max(old - dt * (bared[i] ? PEELS : DRIES), 0);
        if (t !== (wants ? LAST : 0)) active[row] = 1;
        if (old !== LAST || t !== LAST) data[i * 2] = t < LAST ? t / LAST * 255 : 254;
        if ((old === LAST) !== (since[i] === LAST)) changed = true;
        if (since[i] > 0) wetHere++;
        if (since[i] >= LAST) dryHere++;
        corner++;
        wet[corner] = wetHere;
        dry[corner] = dryHere;
      }
      if (changed) edges.fill(1, Math.max(0, row - pad), row + pad + 1);
    }
    // 254 is dry. 255 also guarantees every neighbour in the square is dry.
    for (let row = pad; row < CELLS - pad; row++) {
      if (!edges[row]) continue;
      for (let x = pad, i = row * CELLS + pad; x < CELLS - pad; x++, i++) {
        if (since[i] === LAST) data[i * 2] = inBox(dry, x - pad, row - pad, x + pad, row + pad) ? 255 : 254;
      }
    }
    texture.needsUpdate = true;
  };
  const sea = () => { washed = true; };
  const done = () => update(LAST + 1);
  // Settle only the driveway behind the brush. Let the tide paint the sea
  // during the glide instead of clearing and repainting the island in one frame.
  const driveway = (x, z, radius) => {
    over(x, z, radius);
    done();
    uniforms.uHeaven.value = 1;
    sea();
  };
  // A film cut may look far beyond the wheels. Temporarily show all the
  // paint, keeping the driver's exploration in `painted` intact. On handover
  // the new stretch of road is already dry, with ink waiting just beyond it.
  const film = (on, x, z, radius, fade) => {
    if (watching === on) return;
    watching = on;
    if (!on && !front?.wide) over(x, z, radius);
    active.fill(1);
    // Ease the coast back into ink under the descending camera.
    if (!fade) done();
  };
  const orders = { all, none, here, also, sea, bare, keep, done, over, film, driveway };

  return {
    uniforms, meterAt,
    /**
     * arrive(x, z, radius)   the car is here: paint what is around it. Call it in every frame while somebody drives.
     * arrive('all')          a wave that paints the whole island
     * arrive('here', x, z, radius)   exactly this circle is painted from now on, and those that arrive(x, z, radius) adds before the next frame.
     *                        Elsewhere the paint leaves, and what is still a drawing stays one
     * arrive('also', x, z, radius, looks)   paints this circle too, wherever the car is, and all that lies in front of it in the pictures of a view, see `looksOf` in ../../views.js
     * arrive('over', x, z, radius)   paints all of this circle, whatever road its parts belong to.
     * arrive('driveway', x, z, radius)   reveal the car and sunrise, then let the water fill in
     * arrive('sea')          from now on all of the water has paint, and so has the sky
     * arrive('bare', circles)   in these circles, a list of { x, z, r }, the paint peels off until somebody gives another list, whatever else is wanted there
     * arrive('keep', balls)     what moves inside of these balls, at most two { x, y, z, r }, keeps its paint in the bare circles. Call it in every frame while there are any
     * arrive('done')         what is still on its way is there at once, or gone. For a moment when nobody sees the island
     * arrive('film', on, x, z, radius, fade)   show the full scene in colour, optionally fading back to ink on landing
     * arrive('none')         an empty sheet with nothing but the drawing, at once. That is also how it begins
     */
    arrive(what, ...rest) { if (orders[what]) orders[what](...rest); else follow(what, ...rest); },
    /** Is there any paint in a square that reaches r meters to all sides? */
    reached: (x, z, r) => inBox(wet, cell(x - r), cell(z - r), cell(x + r), cell(z + r)),
    /** Is everything in this box painted? It asks half a cell farther to all sides, because in between the shaders mix two cells. */
    finished({ min, max }) {
      if (Math.max(-min.x, -min.z, max.x, max.z) > HALF && uniforms.uBeyond.value < 1) return false;
      const west = cell(min.x - STEP / 2), north = cell(min.z - STEP / 2), east = cell(max.x + STEP / 2), south = cell(max.z + STEP / 2);
      return inBox(dry, west, north, east, south);
    },
    /** Call once per frame. */
    update,
    dispose() { texture.dispose(); },
  };
}
