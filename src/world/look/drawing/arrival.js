// Where has the paint arrived? One small map of the island answers that for everything that is painted or drawn.
//
// The paint spreads from the car over the land. It does not jump across the river: the town on the other side stays a drawing until the
// car is on the bridge. Every square meter remembers for how long the paint has been there. That time tells each line when to light up
// and each stroke when to fly in, so nothing hangs in the air when the car stops.

const CELLS = 160, HALF = CELLS / 2;                   // the map: one cell per meter
const COMES = 25, LEAVES = 70;                         // meters per second
const LAST = 2.625;                                    // seconds until the last drop at a place has landed
const WADE = 60;                                       // the way out of the water counts as this many meters more
const JUMP = 12;                                       // meters: a car that moves further than this between two frames was put somewhere else
const LOW = -4, HIGH = 24;                             // heights of the ground that the map can hold

/**
 * For all shaders, vertex and fragment.
 *   arrived(P, rnd)     for a stroke that flies in. 0: it is not here yet, 1: it has landed. rnd (0 to 1) spreads the strokes of one spot in time.
 *   skyArrived(d, rnd)  the same for the sky in direction d. Its paint comes once, from the horizon upward, and stays.
 *   inkAt(P)            x: how much of the drawing is still to be seen, y: how brightly it lights up because the paint is about to come.
 */
export const ARRIVED = /* glsl */`
uniform sampler2D uArrival; uniform float uHeaven;
float arrived(vec3 P, float rnd) {
  /* every stroke asks a slightly different spot, so the edge of the paint is made of single strokes */
  vec2 at = P.xz + ${HALF}. + vec2(sin(rnd * 9.), cos(rnd * 7.)) * 1.3;
  vec4 here = texelFetch(uArrival, ivec2(clamp(at, 0., ${CELLS - 1}.)), 0); if (here.r >= 1.) return 1.; if (here.r <= 0.) return 0.;
  float up = clamp(P.y - mix(${LOW}., ${HIGH}., here.g), 0., 14.);                                  /* it climbs up the walls */
  return clamp((here.r * ${LAST} - .60 - up * .04 - rnd * rnd * .75) / .70, 0., 1.);
}
float skyArrived(vec3 d, float rnd) { return clamp((uHeaven * 1.7 - max(d.y, 0.) - rnd * .35) / .35, 0., 1.); }
vec2 inkAt(vec3 P) { return texture2D(uArrival, clamp(P.xz / ${CELLS}. + .5, .004, .996)).ab; }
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
  vec4 here = texture2D(uArrival, clamp(C.xz / ${CELLS}. + .5, .004, .996)); if (here.r >= .999) return 1.; if (here.r <= 0.) return 0.;
  float up = clamp(C.y - mix(${LOW}., ${HIGH}., here.g), 0., 14.);
  return smoothstep(-edge, edge, (here.r * ${LAST} - .15 - up * .04 - rnd * .60) / .45 * 2.7 - 1.2 - x);
}
float flooded(vec3 P) {
  float row = floor(P.z / .5), shift = hash4(vec3(row, 3., 7.)).x, i = floor(P.x / 3.4 + shift), small = fwidth(P.z / .5);
  float near = coated(vec3((i + .5 - shift) * 3.4, 0., (row + .5) * .5), hash4(vec3(row, i, 1.)).x, vec2(fract(P.x / 3.4 + shift), fract(P.z / .5)) * 2. - 1.);
  return mix(near, coated(P, .5, vec2(0.)), smoothstep(.3, .6, small));             /* too far away to see single strokes */
}
`;

const smooth = (from, to, x) => { const t = Math.min(Math.max((x - from) / (to - from), 0), 1); return t * t * (3 - 2 * t); };

/** ground: from the stage. roads: lists of [x, z, height, half width]. Where they cross water they count as land. calm: no waves of paint. */
export function makeArrival(T, ground, roads, calm = false) {
  const count = CELLS * CELLS, since = new Float32Array(count), painted = new Uint8Array(count), kept = new Uint8Array(count), wet = new Uint8Array(count).fill(1);
  const wobble = new Float32Array(count), way = new Float32Array(count), data = new Uint8Array(count * 4), texture = new T.DataTexture(data, CELLS, CELLS);
  const uniforms = { uArrival: { value: texture }, uHeaven: { value: 0 } };
  texture.minFilter = texture.magFilter = T.LinearFilter;

  const cell = v => Math.min(Math.max(Math.floor(v + HALF), 0), CELLS - 1);
  const around = (x, z, r, visit) => { for (let j = cell(z - r); j <= cell(z + r); j++) for (let i = cell(x - r); i <= cell(x + r); i++) visit(j * CELLS + i); };

  for (let i = 0; i < count; i++) {
    const x = i % CELLS - HALF + .5, z = Math.floor(i / CELLS) - HALF + .5, height = ground.height(x, z);
    data[i * 4 + 1] = Math.min(Math.max((height - LOW) / (HIGH - LOW), 0), 1) * 255;
    wobble[i] = (Math.sin(x * .31 + Math.sin(z * .23) * 1.7) + Math.sin(z * .37 + Math.sin(x * .19 + 2) * 1.9)) * 1.6;      // the front is not a circle
    if (height > .05) around(x, z, 2, k => { wet[k] = 0; });                                                              // houses stand with their feet in the river
  }
  for (const road of roads) for (const [x, z, , half] of road) around(x, z, half, k => { wet[k] = 0; });

  /** Fills `way`: how far the paint has to run from (x, z) to each cell, up to `far` meters. Cells wait in one list per half meter. */
  const measure = (x, z, far, wade) => {
    const lists = [], put = (i, d) => { if (d < way[i] && d <= far) { way[i] = d; (lists[d * 2 | 0] ??= []).push(i); } };
    way.fill(Infinity);
    put(cell(z) * CELLS + cell(x), 0);
    for (let n = 0; n < lists.length; n++) for (const i of lists[n] ?? []) {
      const d = way[i], a = i % CELLS, b = Math.floor(i / CELLS);
      if ((d * 2 | 0) !== n) continue;                 // a shorter way was found in the meantime
      for (let q = Math.max(b - 1, 0); q <= Math.min(b + 1, CELLS - 1); q++) for (let p = Math.max(a - 1, 0); p <= Math.min(a + 1, CELLS - 1); p++) {
        const next = q * CELLS + p;
        put(next, d + (p !== a && q !== b ? 1.414 : 1) + (wet[i] && !wet[next] ? wade : 0));
      }
    }
  };

  // The front: where it started, how far it has come (edge) and how far it will go (goal). It either comes or leaves.
  let front = null, measured = null, leaving = false, busy = true, first = true, still = false;
  const reach = () => { for (let i = 0; i < count; i++) if (front.edge > 0 && way[i] <= front.edge + wobble[i]) painted[i] = 1; else if (leaving && !kept[i]) painted[i] = 0; };
  const all = () => {
    front = { x: 0, z: 0, edge: 0, ...front, goal: CELLS * 1.5, wade: 0 };
    leaving = false; measured = null;
    if (calm) { painted.fill(1); since.fill(LAST); front.edge = front.goal; }
  };
  const here = (x, z, radius = 38) => {
    front = { x, z, edge: CELLS, goal: radius, wade: WADE };
    leaving = first = true;
    kept.fill(0);
    measure(x, z, Infinity, WADE);
    measured = { ...front };
  };
  const follow = (x, z, radius) => {
    if (first && leaving) {                            // told right after `here`: this place keeps its paint too
      if (Math.hypot(x - front.x, z - front.z) > 1) around(x, z, radius, i => { if (Math.hypot(i % CELLS - HALF + .5 - x, Math.floor(i / CELLS) - HALF + .5 - z) < radius + wobble[i]) kept[i] = 1; });
      return;
    }
    if (leaving && front.edge > front.goal) { front.x = x; front.z = z; return; }
    if (!front || Math.hypot(front.x - x, front.z - z) > JUMP || front.goal > CELLS) front = { edge: 0 };
    Object.assign(front, { x, z, goal: radius, wade: WADE });
    leaving = false;
  };

  return {
    uniforms,
    /**
     * arrive(x, z, radius)   the car is here: paint what is around it. Call it in every frame while somebody drives.
     * arrive('all')          a wave that paints the whole island
     * arrive('here', x, z)   the paint leaves, except around this point and where arrive(x, z, radius) says so before the next frame
     */
    arrive(what, ...rest) { still = false; if (what === 'all') all(); else if (what === 'here') here(...rest); else follow(what, ...rest); },
    /** 0: nothing within r meters is painted yet. 1: at least one spot is finished. */
    reached(x, z, r) { let most = 0; around(x, z, r, i => { if (since[i] > most) most = since[i]; }); return most / LAST; },
    /** Is everything within r meters painted? */
    finished(x, z, r) { let least = LAST; around(x, z, r, i => { if (since[i] < least) least = since[i]; }); return least >= LAST; },
    /** Call once per frame. */
    update(dt) {
      first = false;
      if (front) {
        uniforms.uHeaven.value = Math.min(uniforms.uHeaven.value + (calm ? 1 : dt / 3.5), 1);
        const before = front.edge;
        front.edge = leaving ? Math.max(front.edge - LEAVES * dt, front.goal) : Math.min(front.edge + COMES * dt, front.goal);
        const moved = !measured || Math.hypot(measured.x - front.x, measured.z - front.z) > 1 || measured.wade !== front.wade || measured.goal !== front.goal;
        if (moved && !(leaving && front.edge > front.goal)) { measure(front.x, front.z, front.goal + 6, front.wade); measured = { ...front }; }
        if (moved || front.edge !== before) { reach(); busy = true; }
        if (leaving && front.edge <= front.goal) leaving = false;
      }
      if (!busy) return;
      busy = false;
      for (let i = 0; i < count; i++) {
        const t = since[i] = painted[i] ? Math.min(since[i] + dt, LAST) : Math.max(since[i] - dt * 1.6, 0);
        if (t !== (painted[i] ? LAST : 0)) busy = true;
        data[i * 4] = t / LAST * 255;
        data[i * 4 + 2] = smooth(0, .25, t) * (1 - smooth(.7, 1.5, t)) * 255;
        data[i * 4 + 3] = (1 - smooth(.9, 1.7, t)) * 255;
      }
      texture.needsUpdate = true;
    },
    dispose() { texture.dispose(); },
  };
}
