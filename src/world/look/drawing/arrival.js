// Where has the paint arrived? One small map of the island answers that for everything that is painted or drawn.
//
// The paint spreads from the car over the land and runs ahead of it along the road. What the road comes to later stays a drawing, even if it
// is quite near: the town across the river until the car is on the bridge, and the hill until it climbs up there. Every spot remembers for how long the paint has been there. That time tells each line when to light up and each
// stroke when to fly in, so nothing hangs in the air when the car stops.

const CELLS = 160, STEP = 1.25, HALF = CELLS * STEP / 2;      // the map: so many cells to each side, each so many meters wide. It ends 100 meters from the middle of the island
const COMES = 25, LEAVES = 70;                         // meters per second
const LAST = 2.625;                                    // seconds until the last drop at a spot has landed
const WAVE = 1.05, TIDE = 2.4;                         // seconds that the wave at the end needs to the edge of the map, and from there until all of the open sea is dry. After half of those it is at the horizon
const ROUND = 60, SQUARE = 95;                         // meters from the middle of the island: up to here the wave is a circle, and from here on it has the shape of the map
const LAND = 0, SEA = 1, BRIDGE = 2;
const WATER = 1.5, WADE = 60, BOARD = 16;              // a meter of water counts as so many meters of land, the way out of it as so many more, and the way onto a bridge
const EVERYWHERE = HALF * 4, FARTHEST = 170;           // meters: further than anything on the map, and than anything on land from any other place on it
const SPACING = .5;                                    // meters between two points of the road
const JUMP = 12;                                       // meters: a car that moves further than this between two frames was put somewhere else
const PATCH = 20;                                      // meters: a smaller circle is only a patch on the drawing. Then sky and open sea stay paper
const BESIDE = 20;                                     // meters around the car that are painted in any case, whenever the road comes there
const LOW = -4, HIGH = 24;                             // heights of the ground that the map can hold

/**
 * For all shaders, vertex and fragment.
 *   arrived(P, rnd)     for a stroke that flies in. 0: it is not here yet, 1: it has landed. rnd (0 to 1) spreads the strokes of one spot in time.
 *   skyArrived(d, rnd)  the same for the sky in direction d. Its paint comes from the horizon upward.
 *   inkAt(P)            x: how much of the drawing is still to be seen, y: how brightly it lights up because the paint is about to come.
 */
export const ARRIVED = /* glsl */`
uniform sampler2D uArrival; uniform float uHeaven, uBeyond;
/* Every stroke asks a slightly different spot, so that the paint ends in single loose strokes. */
vec2 asked(vec3 P, float rnd) { return P.xz + vec2(sin(rnd * 9.), cos(rnd * 7.)) * 1.3; }
/* The open sea outside the map gets its paint when the whole island has it. here: what the map says, 0 to 1. */
float beyond(vec3 P, float here) { float d = length(max(abs(P.xz) - ${HALF - 2}., 0.)); return d > 0. ? clamp(uBeyond * 2. - d / (d + 200.), 0., 1.) : here; }
/* It climbs up the walls: seconds later for a point above the ground. */
float climbing(vec3 P, float ground) { return clamp(P.y - mix(${LOW}., ${HIGH}., ground), 0., 14.) * .04; }
float arrived(vec3 P, float rnd) {
  vec2 here = texelFetch(uArrival, ivec2(clamp(asked(P, rnd) / ${STEP} + ${CELLS / 2}., 0., ${CELLS - 1}.)), 0).rg; here.r = beyond(P, here.r); if (here.r >= 1.) return 1.; if (here.r <= 0.) return 0.;
  return clamp((here.r * ${LAST} - .60 - climbing(P, here.g) - rnd * rnd * .75) / .70, 0., 1.);
}
float skyArrived(vec3 d, float rnd) { return clamp((uHeaven * 1.7 - max(d.y, 0.) - rnd * .35) / .35, 0., 1.); }
vec2 inkAt(vec3 P) {
  float t = beyond(P, texture2D(uArrival, clamp(P.xz / ${HALF * 2}. + .5, .004, .996)).r) * ${LAST};
  return vec2(1. - smoothstep(.9, 1.7, t), smoothstep(0., .25, t) * (1. - smoothstep(.7, 1.5, t)));
}
`;

/**
 * For fragment shaders, after ARRIVED: the coat of paint under the strokes. 0 is paper, 1 is paint.
 *   coated(C, rnd, q)   every stroke of the coat grows from its start (q.x = -1) to its end (q.x = 1), with a round tip (q.y: -1 to 1 across it).
 *                       C: the middle of the stroke, rnd: its number. Both have to be the same everywhere on it.
 *   flooded(P)          the same for water, which has no coat: long level strokes
 */
export const COATED = /* glsl */`
float coated(vec3 C, float rnd, vec2 q) {
  float x = q.x + .35 * q.y * q.y, edge = clamp(fwidth(x), .02, .3);
  vec2 here = texture2D(uArrival, clamp(asked(C, rnd) / ${HALF * 2}. + .5, .004, .996)).rg; here.r = beyond(C, here.r); if (here.r >= .999) return 1.; if (here.r <= 0.) return 0.;
  return smoothstep(-edge, edge, (here.r * ${LAST} - .15 - climbing(C, here.g) - rnd * .60) / .45 * 2.7 - 1.2 - x);
}
float flooded(vec3 P) {
  float row = floor(P.z / .5), shift = hash4(vec3(row, 3., 7.)).x, i = floor(P.x / 3.4 + shift), small = fwidth(P.z / .5);
  float near = coated(vec3((i + .5 - shift) * 3.4, 0., (row + .5) * .5), hash4(vec3(row, i, 1.)).x, vec2(fract(P.x / 3.4 + shift), fract(P.z / .5)) * 2. - 1.);
  return mix(near, coated(P, .5, vec2(0.)), smoothstep(.3, .6, small));             /* too far away to see single strokes */
}
`;

/** ground: from the stage. roads: lists of [x, z, height, half width], the first one is the road that the visitor follows. Where they cross water there is a bridge. calm: no waves of paint, every change is there at once. */
export function makeArrival(T, ground, roads, calm = false) {
  const count = CELLS * CELLS, since = new Float32Array(count), painted = new Uint8Array(count), kept = new Uint8Array(count), kind = new Uint8Array(count).fill(SEA);
  const wobble = new Float32Array(count), way = new Float32Array(count), meters = new Float32Array(count), data = new Uint8Array(count * 2), texture = new T.DataTexture(data, CELLS, CELLS, T.RGFormat);
  const uniforms = { uArrival: { value: texture }, uHeaven: { value: 0 }, uBeyond: { value: 0 } };
  texture.minFilter = texture.magFilter = T.LinearFilter;

  const cell = v => Math.min(Math.max(Math.floor((v + HALF) / STEP), 0), CELLS - 1), cellAt = (x, z) => cell(z) * CELLS + cell(x);
  const xOf = i => (i % CELLS + .5) * STEP - HALF, zOf = i => (Math.floor(i / CELLS) + .5) * STEP - HALF;
  /** The meter of the road that is closest to (x, z). */
  const meterAt = (x, z) => {
    let best = 0, least = Infinity;
    for (let i = 0; i < roads[0].length; i += 4) { const [a, b] = roads[0][i], d = (a - x) ** 2 + (b - z) ** 2; if (d < least) { least = d; best = i; } }
    return best * SPACING;
  };
  const around = (x, z, r, visit) => { for (let j = cell(z - r); j <= cell(z + r); j++) for (let i = cell(x - r); i <= cell(x + r); i++) visit(j * CELLS + i); };

  for (let i = 0; i < count; i++) {
    const x = xOf(i), z = zOf(i), height = ground.height(x, z);
    data[i * 2 + 1] = Math.min(Math.max((height - LOW) / (HIGH - LOW), 0), 1) * 255;
    wobble[i] = (Math.sin(x * .31 + Math.sin(z * .23) * 1.7) + Math.sin(z * .37 + Math.sin(x * .19 + 2) * 1.9)) * 1.6;      // the front is not a circle
    meters[i] = meterAt(x + wobble[i], z + wobble[(i + count / 2) % count]);
    if (height > .05) around(x, z, 2, k => { kind[k] = LAND; });                                                          // houses stand with their feet in the river
  }
  for (const road of roads) for (const [x, z, , half] of road) around(x, z, half, k => { if (kind[k] === SEA) kind[k] = BRIDGE; });

  /** Fills `way`: how far the paint has to run from (x, z) to each cell, up to `far` meters. The map is swept there and back until nothing gets shorter. */
  const measure = (x, z, far) => {
    const west = cell(x - far), east = cell(x + far), north = cell(z - far), south = cell(z + far);
    way.fill(Infinity);
    way[cellAt(x, z)] = 0;
    for (let quiet = 0, side = 1; quiet < 2; side = -side) {
      let shorter = false;
      for (let b = side > 0 ? north : south; b >= north && b <= south; b += side) for (let a = side > 0 ? west : east; a >= west && a <= east; a += side) {
        const to = b * CELLS + a, before = way[to], slow = STEP * (kind[to] === SEA ? WATER : 1);
        let best = before;
        for (let k = 0; k < 4; k++) {                  // the four neighbors that this sweep has just passed
          const p = a + (k ? k - 2 : -1) * side, q = b - (k ? side : 0), from = q * CELLS + p;
          if (p < west || p > east || q < north || q > south) continue;
          const toll = kind[from] === kind[to] || kind[to] === SEA ? 0 : kind[from] === SEA ? WADE : kind[to] === BRIDGE ? BOARD : 0;
          best = Math.min(best, way[from] + (k & 1 ? 1.414 : 1) * slow + toll);
        }
        if (best < before - .01) { way[to] = best; shorter = true; }
      }
      quiet = shorter ? 0 : quiet + 1;
    }
  };

  /** The same for the wave, which nothing holds up. It gets to the edge of the map everywhere at the same time, because there the open sea takes over, see beyond(). */
  const spread = (x, z) => {
    for (let i = 0; i < count; i++) {
      const a = xOf(i), b = zOf(i), side = Math.max(Math.abs(a), Math.abs(b));
      way[i] = T.MathUtils.lerp(Math.hypot(a - x, b - z), side, T.MathUtils.smoothstep(side, ROUND, SQUARE));
    }
  };

  measure(0, 0, EVERYWHERE);                             // the first time is slow, and nobody should see that when the paint comes

  // The front: where it started, how far it has come (edge) and how far it will go (goal). It either comes or leaves.
  let front = null, measured = null, leaving = false, busy = true, first = true;
  const reach = () => {
    const { edge, goal, meter, wide } = front, rough = Math.min(goal / 30, 1), most = leaving ? goal : edge;
    for (let i = 0; i < count; i++) {
      const far = way[i] - wobble[i] * rough;
      if (most > 0 && far <= most && (wide || far < BESIDE || meters[i] <= meter + most) || leaving && kept[i]) painted[i] = 1;
      else if (leaving && (far > edge || edge <= goal)) painted[i] = 0;
    }
  };
  const all = () => {
    if (front?.wide) return;
    const { x, z, edge, goal } = front ?? { x: 0, z: 0, edge: 0, goal: 0 }, from = Math.min(Math.max(leaving ? goal : edge, BESIDE), HALF);
    front = { x, z, from, edge: from, goal: EVERYWHERE, wide: true, time: 0 };
    leaving = false;
    spread(x, z);
    measured = { ...front };
  };
  const none = () => { front = null; painted.fill(0); since.fill(0); uniforms.uHeaven.value = uniforms.uBeyond.value = 0; busy = true; };
  const here = (x, z, radius = 38) => {
    measure(x, z, EVERYWHERE);
    front = { x, z, meter: meterAt(x, z), edge: Math.min(way.reduce((most, d) => Math.max(most, d)), FARTHEST), goal: radius, wide: false };
    leaving = first = true;
    kept.fill(0);
    measured = { ...front };
  };
  const follow = (x, z, radius) => {
    if (first && leaving) {                            // told right after `here`: this place keeps its paint too
      const last = meterAt(x, z) + radius;
      if (Math.hypot(x - front.x, z - front.z) > 1) around(x, z, radius, i => { if (Math.hypot(xOf(i) - x, zOf(i) - z) < radius + wobble[i] && meters[i] <= last) kept[i] = 1; });
      return;
    }
    if (leaving && front.edge > front.goal) { front.x = x; front.z = z; return; }
    if (!front || Math.hypot(front.x - x, front.z - z) > JUMP || front.wide) front = { edge: 0 };
    Object.assign(front, { x, z, meter: meterAt(x, z), goal: radius, wide: false });
    leaving = false;
  };
  const orders = { all, none, here };
  /** How many meters the wave has come. For somebody who stands on the hill it moves evenly: that is slowly through the town, and then faster and faster over the water. */
  const waveAt = ({ time, from, goal }) => (time < WAVE ? from * HALF / T.MathUtils.lerp(HALF, from, time / WAVE) : goal);

  return {
    uniforms,
    /**
     * arrive(x, z, radius)   the car is here: paint what is around it. Call it in every frame while somebody drives.
     * arrive('all')          a wave that paints the whole island
     * arrive('here', x, z, radius)   exactly this circle is painted from now on, and those that arrive(x, z, radius) adds before the next frame.
     *                        Elsewhere the paint leaves, and what is still a drawing stays one
     * arrive('none')         an empty sheet with nothing but the drawing, at once. That is also how it begins
     */
    arrive(what, ...rest) { if (orders[what]) orders[what](...rest); else follow(what, ...rest); },
    /** 0: nothing within r meters is painted yet. 1: at least one spot is finished. */
    reached(x, z, r) { let most = 0; around(x, z, r, i => { if (since[i] > most) most = since[i]; }); return most / LAST; },
    /** Is everything within r meters painted? */
    finished(x, z, r) {
      if (Math.max(Math.abs(x), Math.abs(z)) + r > HALF && uniforms.uBeyond.value < 1) return false;
      let least = LAST;
      around(x, z, r, i => { if (since[i] < least) least = since[i]; });
      return least >= LAST;
    },
    /** Call once per frame. */
    update(dt) {
      if (calm) dt = 1e3;
      const { uHeaven, uBeyond } = uniforms, wants = front && front.goal > PATCH, wide = front?.wide;
      first = false;
      if (wide) front.time += dt;
      uBeyond.value = Math.max(uBeyond.value - dt, wide ? Math.min((front.time - WAVE) / TIDE, 1) : 0, 0);
      uHeaven.value = Math.min(Math.max(uHeaven.value + (wants ? dt : -dt) / 3.5, 0), 1);
      if (front) {
        const before = front.edge;
        front.edge = wide ? waveAt(front) : leaving ? Math.max(front.edge - LEAVES * dt, front.goal) : Math.min(front.edge + COMES * dt, front.goal);
        const moved = !measured || Math.hypot(measured.x - front.x, measured.z - front.z) > 1 || measured.wide !== front.wide || measured.goal !== front.goal;
        if (moved && !(leaving && front.edge > front.goal)) { measure(front.x, front.z, front.goal + 6); measured = { ...front }; }
        if (moved || front.edge !== before) { reach(); busy = true; }
        if (leaving && front.edge <= front.goal) leaving = false;
      }
      if (!busy) return;
      busy = false;
      const dries = dt * (wide ? 2 * LAST / TIDE : 1);       // in the wave as fast as on the open sea, so that there is no seam between them
      for (let i = 0; i < count; i++) {
        const t = since[i] = painted[i] ? Math.min(since[i] + dries, LAST) : Math.max(since[i] - dt * 1.6, 0);
        if (t !== (painted[i] ? LAST : 0)) busy = true;
        data[i * 2] = t / LAST * 255;
      }
      texture.needsUpdate = true;
    },
    dispose() { texture.dispose(); },
  };
}
