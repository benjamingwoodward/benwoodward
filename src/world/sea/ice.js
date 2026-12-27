// The fjord behind the snow is as cold as ice. Whoever drives into it freezes in within a second: a clear block with a car in it, that swims, turns slowly like a curling stone, and is washed ashore
// where the road is not far. The visitor can help it along and make it spin. On the snow it glides on, stands still, cracks, and lets the car go.
import * as T from 'three';
import { makeSpring, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { between, clamp, DEGREE, makeFolds, mix, posed, SIDES } from './paper.js';
import { smooth } from './shore.js';

const FROST = ['#ffffff', '#e3f3ff', '#b9def5'], FOAM = ['#e6f2fa', '#bcd8ec', '#ffffff'];
const CUBE = { wide: 1.35, low: -.16, high: 2.25, long: 2.7, edge: .2 };                                 // meters around the car: half its width, its lower and upper side, half its length, and how wide its edges are
const FREEZES = 1.15, DRAFT = .55;                     // seconds until it is frozen, and meters of it that are under water when it swims
/** Where it can come ashore: [x, z] at the edge of the water, and which way it glides on from there. */
const ASHORE = [[-12, 31, .966, -.259], [-9, 40, .5, -.866], [16, -12, .966, -.259], [21, 53, -.259, -.966]];
const FAST = 4.6, GLIDES = 5.2, STOPS = 2.1;           // m/s that the stream moves it, and with which it comes ashore, and how fast the snow slows it down
const PATIENT = 22;                                    // seconds: wherever it is then, it breaks
const SEAT = { away: 9.6, over: 3.3 }, UPRIGHT = 1.3;  // meters from the camera to the block, and how much higher it is. Upright pictures need more room
const RESTS = .4, WARNS = 1.0, SILENCE = .16, MELTS = 1.6;                                               // seconds that it stands still, between the first crack and the last, from there to the burst, and until all splinters are gone

/** What is not paper lies far beside the sheet, see paper.js: the clear and the bright parts of the ice, and the sides of the splinters. */
const CLEAR = -200, BRIGHT = -300, SHARDS = -500;

/** Painted like glass: next to nothing face-on, bright edges, and a few long strokes across. Splinters have sides of one color each. uIceFrost: how white it is, 0 to 1. */
const ICE = /* glsl */`
uniform vec3 uLampHere; uniform float uIceFrost; varying vec3 vP, vN; varying vec2 vSheet;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); N *= dot(N, V) < 0. ? -1. : 1.;
  float near = smoothstep(2., 5.5, distance(cameraPosition, vP));                                         /* nothing hides the view right in front of the eye */
  if (vSheet.x < -450.) {
    float tone = hash(vec2(floor(vSheet.x + .5), 3.)), brush = noise(vP.xy * vec2(3., 7.) + vP.z);
    put(lit(toLinear(mix(vec3(.46, .70, .95), vec3(1.), tone + .25 * (brush - .5))), vP, N, vec3(.95), uLampHere, .16 * tone), mix(.30, .94, tone) * near);
    return;
  }
  bool bright = vSheet.x < -250.; vec2 at = vSheet - vec2(bright ? ${BRIGHT}. : ${CLEAR}., 0.);
  float across = at.x * .7 + at.y, along = at.x - at.y * .7, brush = noise(at * vec2(2.3, 7.) + 3.), slant = 1. - dot(N, V);
  float stroke = smoothstep(.66, .70, noise(vec2(across * 3.4, along * .35)) * .75 + noise(vec2(across * 13., along * 1.4)) * .25);
  float white = clamp(uIceFrost * 1.9 - .9 * noise(at * 5.), 0., 1.), much = bright ? .62 + .3 * brush : .10 + .55 * slant * slant * slant + .42 * stroke;
  vec3 c = mix(vec3(.97, .99, 1.), vec3(.62, .84, .96), bright ? brush * .7 : 1. - .8 * stroke - .2 * slant);
  float needles = noise(vec2(across * 21., along * 1.7)) * .5 + noise(vec2(along * 19., across * 1.4)) * .5;
  c = mix(c, mix(vec3(1.), vec3(.76, .87, .98), smoothstep(.30, .75, needles)), white);                    /* frost */
  put(lit(toLinear(c), vP, normalize(N + vec3(0., 1.2 * white, 0.)), vec3(.95), uLampHere, 0.), mix(much, .95, white) * near);
}`;

// ---------------------------------------------------------------- the block and its splinters

/** The block with its rounded edges. grown: 0 to 1, how high it is already. */
function cubeOf(grown) {
  const { wide, low, high, long, edge } = CUBE, half = [wide, (high - low) / 2, long], faces = [];
  /** One of the three points at the corner with these signs, the one on the side that looks along this axis. */
  const corner = (axis, signs) => { const [x, y, z] = signs.map((sign, k) => sign * (half[k] - (k === axis ? 0 : edge))); return [x, low + (y + half[1]) * grown, z]; };
  const signs = (axis, way, i, j) => { const all = [way, way, way]; all[(axis + 1) % 3] = i; all[(axis + 2) % 3] = j; return all; };
  const square = ([a, b, c, d]) => faces.push([a, b, c], [a, c, d]);
  for (let axis = 0; axis < 3; axis++) for (const way of SIDES) {
    const next = (axis + 1) % 3, along = (axis + 2) % 3, own = axis * 3 + way * 9;                          // own: every side has other strokes
    square([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = corner(axis, signs(axis, way, i, j)); return [...p, CLEAR + own + p[axis === 2 ? 0 : 2], p[axis === 1 ? 0 : 1]]; }));
    for (const other of SIDES) {
      square([[axis, -1], [next, -1], [next, 1], [axis, 1]].map(([side, end]) => [...corner(side, signs(axis, way, other, end)), BRIGHT + own + other + (side === next ? edge : 0), end * half[along]]));
      if (axis === 0) for (const end of SIDES) faces.push([0, 1, 2].map(side => [...corner(side, [way, other, end]), BRIGHT + (side === 1 ? edge : 0), side === 2 ? edge : 0]));
    }
  }
  return faces;
}

/** Of these faces around a middle, those that look away from the eye come first, or they would be painted over the others. All of it is seen from the car. */
function farFirst(faces, eye) {
  const middle = [0, (CUBE.low + CUBE.high) / 2, 0], from = (a, b) => a.slice(0, 3).map((value, k) => value - b[k]);
  const looksHere = ([a, b, c]) => {
    const [px, py, pz] = from(b, a), [qx, qy, qz] = from(c, a), out = [py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx], dot = way => out[0] * way[0] + out[1] * way[1] + out[2] * way[2];
    return dot(from(a, middle)) * dot(from(eye, a)) > 0;
  };
  const near = faces.filter(looksHere);
  return [faces.filter(face => !near.includes(face)), near];
}

/** The sides of the block in eight panes. Each has its corners, a point `hub` where it will break, and the ends of the cracks around it. Nobody sees its lower side. */
function panesOf() {
  const { wide, low, high, long } = CUBE, panes = [];
  for (const [axis, way] of [[0, -1], [0, 1], [1, 1], [2, -1], [2, 1]]) for (const [from, to] of axis === 2 ? [[-1, 1]] : [[-1, 0], [0, 1]]) {
    /** A point on this side. u: along it, v: across, both from -1 to 1. */
    const on = (u, v) => { const [x, y, z] = [[way, v, u], [v, way, u], [u, v, way]][axis]; return [x * wide, (low + high) / 2 + y * (high - low) / 2, z * long]; };
    const corners = [on(from, -1), on(to, -1), on(to, 1), on(from, 1)], hub = on(mix(from, to, .3 + Math.random() * .4), Math.random() * .8 - .4);
    const short = corners.map((corner, i) => between(hub, between(corner, corners[(i + 1) % 4], .3 + Math.random() * .4), .35 + Math.random() * .3));
    panes.push({ axis, way, corners, hub, cracks: [...corners, ...short] });
  }
  return panes;
}

/** The cracks of a pane, thin splinters of white. far: 0 to 1, how far they reach. */
const cracksOf = ({ axis, way, hub, cracks }, far) => cracks.map(end => {
  const along = end.map((value, k) => value - hub[k]), thin = .035 / Math.hypot(...along), across = [0, 0, 0], one = (axis + 1) % 3, two = (axis + 2) % 3;
  across[one] = -along[two] * thin; across[two] = along[one] * thin; across[axis] = way * .012;
  return [[...hub.map((value, k) => value + across[k]), BRIGHT, 0], [...hub.map((value, k) => value - (k === axis ? -across[k] : across[k])), BRIGHT + .07, 0], [...hub.map((value, k) => value + along[k] * far), BRIGHT, 1]];
});

/** What is left of a pane when it breaks: four splinters, { x, y, z, faces }. Their points are counted from there. */
const splintersOf = ({ axis, way, corners, hub }) => corners.map((corner, i) => {
  const all = [corner, corners[(i + 1) % 4], hub], [x, y, z] = [0, 1, 2].map(k => (all[0][k] + all[1][k] + all[2][k]) / 3 - (k === axis ? way * .3 : 0));
  const [a, b, c] = all.map(([px, py, pz]) => [px - x, py - y, pz - z]), tip = [0, 0, 0];
  return { x, y, z, faces: [[a, b, c], [a, b, tip], [b, c, tip], [c, a, tip]].map(face => { const tone = SHARDS + Math.floor(Math.random() * 40); return face.map(point => [...point, tone, 0]); }) };
});


// ----------------------------------------------------------------

/** world: see index.js. */
export function makeIce(world) {
  const { car, drive, road, ground, look, stage, play, chase, shore, calm } = world, spot = new T.Vector3(), next = {};
  const ice = makeFolds(world, { name: 'ice', most: 120, fragment: ICE, uniforms: { uIceFrost: { value: 0 } }, transparent: true, depthWrite: false });
  const grown = makeSpring({ period: .9, calm: calm ? 1 : .5 }), swims = makeSpring({ period: .7, calm: calm ? 1 : .3 }), tips = makeSpring({ period: 1.1, calm: .5 });
  const stone = { x: 0, z: 0, vx: 0, vz: 0, y: 0, yaw: 0, spin: 0, turned: 0, dry: 0 };                  // where the block is, how fast, how it is turned, how fast it turns, how far it has turned, and how high above the water it lies
  const eye = [0, 0, 0], gaze = [0, 0, 0], stands = eye.map(() => makeSoft()), way = makeSoft();
  let act = null, t = 0, now = 0, holds = false, back = null;                                              // the same as for the boat
  let level = 0, goal = null, frost = 0, cracked = 0, hit = 0, reach = 0, still = 0, stays = 0, sings = 0; // how high the water is, where the block goes, how white it is, how often it has cracked, when that was, how far the cracks have come, and seconds
  let panes = [], splinters = [];

  const go = next => { act = next; t = now = 0; };
  function free() { back?.(); back = null; }
  function end() { free(); act = null; holds = false; ice.mesh.visible = false; }

  /** The water freezes around the car. */
  function begins() {
    if (act) end();
    if (!drive.hold((_, dt) => { now += dt; return moves[act]?.(dt) ?? null; }, { loose: .2, keeps: Infinity, ends: how => { holds = false; if (how === 'dropped') lets(); else end(); } })) return false;
    holds = true;
    level = car.wet + car.y;
    go('freezes');
    Object.assign(stone, { x: car.x, z: car.z, vx: car.vx * .3, vz: car.vz * .3, yaw: car.yaw, spin: 0, turned: 0, dry: 0, y: car.y });
    goal = ASHORE.map(([x, z, ax, az]) => ({ x: x + ax * 3, z: z + az * 3, ax, az })).map(one => ({ ...one, far: shore.wind(car.x, car.z, one).far })).sort((a, b) => a.far - b.far)[0];
    frost = 1; cracked = reach = still = 0; sings = 2;
    grown.set(0); swims.set(car.y - level); tips.set(0);
    panes = panesOf();
    way.set(Math.atan2(stage.camera.position.x - car.x, stage.camera.position.z - car.z));
    film(0);
    back = chase.watch({ at: () => eye, look: () => gaze, lens: 40, comes: .7, goes: 1.1, seconds: Infinity });
    play('ice', { at: car });
    look.burst('powder', 18, { x: car.x, y: level + .2, z: car.z }, { wide: 2.4, out: 1.4, up: 1.6, colors: FROST });
    return true;
  }

  // ---------- the camera

  /** It follows the way of the block, not how that turns. */
  function film(dt) {
    const k = stage.camera.aspect < 1 ? UPRIGHT : 1, fast = Math.hypot(stone.vx, stone.vz), moves = act !== 'freezes' && fast > .8;
    if (moves) way.follow(way.value + clamp(wrap(Math.atan2(-stone.vx, -stone.vz) + .35 - way.value), -1.2, 1.2), 1.3, dt);
    const { x, y, z } = car, angle = way.value, from = [x + Math.sin(angle) * SEAT.away * k, 0, z + Math.cos(angle) * SEAT.away * k];
    from[1] = Math.max(y + SEAT.over * k, Math.min(shore.lookout([x, y + 1, z], [from[0], from[2]]), y + 8));
    from.forEach((value, i) => { if (dt) eye[i] = stands[i].follow(value, .35, dt); else stands[i].set(eye[i] = value); });
    [x, y + 1, z].forEach((value, i) => { gaze[i] = value; });
  }

  // ---------- the block

  const frozen = () => ({ x: stone.x, y: stone.y, z: stone.z, yaw: stone.yaw + stone.turned, pitch: tips.value * Math.cos(stone.turned), roll: tips.value * Math.sin(stone.turned) });

  /** What the car does, in steps of 1/120 s. */
  const moves = {
    /** Ice is lighter than water. */
    freezes(dt) { stone.y = level + swims.step(dt, now > .4 ? -DRAFT : -1.1); return frozen(); },
    /** The stream has it, and then the snow. */
    drifts(dt) {
      const { steer, gas } = world.hands, there = goal.far < 1e3 ? shore.wind(stone.x, stone.z, goal, next) : stone, dx = there.x - stone.x, dz = there.z - stone.z, long = Math.hypot(dx, dz) || 1;
      const high = Math.max(...[2, 0, -2].map(d => ground.height(stone.x + goal.ax * d, stone.z + goal.az * d))) - CUBE.low, ashore = high > level - DRAFT + .12;
      stone.spin += ((ashore ? 0 : .3 * Math.cos(now * .55)) - steer * 1.5 - stone.spin) * (1 - Math.exp(-1.1 * dt));
      if (Math.abs(stone.turned) > 2.6 && stone.spin * stone.turned > 0) stone.spin *= Math.exp(-6 * dt);
      stone.turned += stone.spin * dt;
      stone.dry = Math.max(high - level, 0);
      const fast = Math.hypot(stone.vx, stone.vz), blocked = shore.tallest(stone.x + stone.vx * .3, stone.z + stone.vz * .3, 2) > stone.y + .3;
      if (stone.dry < .55) {
        const wants = (ashore ? GLIDES : FAST + 1.4 * gas) * smooth(0, 1.6, now), soon = 1 - Math.exp(-(ashore ? 2.4 : 1.2) * dt);
        stone.vx += ((ashore ? goal.ax : dx / long) * wants - stone.vx) * soon; stone.vz += ((ashore ? goal.az : dz / long) * wants - stone.vz) * soon;
      } else { const k = Math.max(1 - STOPS * dt / Math.max(fast, .01), 0); stone.vx *= k; stone.vz *= k; }
      if (blocked) { stone.vx *= Math.exp(-7 * dt); stone.vz *= Math.exp(-7 * dt); }
      stone.x += stone.vx * dt; stone.z += stone.vz * dt;
      swims.step(dt, Math.max(high - level, -DRAFT + .05 * Math.sin(now * 1.6)));
      stone.y = Math.max(level + swims.value, high);
      tips.step(dt, clamp((ground.height(stone.x + goal.ax * 2, stone.z + goal.az * 2) - ground.height(stone.x - goal.ax * 2, stone.z - goal.az * 2)) / 4, 0, .4) * (ashore ? 1 : 0) + (ashore ? 0 : .03 * Math.sin(now * 1.3)));
      return frozen();
    },
    /** The car hops out of the ice and stands straight on the snow, looking to where the road is. */
    bursts() {
      const part = clamp(now / .7), over = smooth(0, 1, part), to = Math.atan2(-goal.ax, -goal.az), from = stone.yaw + stone.turned, y = Math.max(ground.height(stone.x, stone.z), level - 1.6);
      return part < 1 ? { x: stone.x, y: mix(stone.y, y, over) + .75 * Math.sin(part * Math.PI), z: stone.z, yaw: from + wrap(to - from) * over, pitch: 0, roll: 0 } : null;
    },
  };

  /** A star of cracks in every side. The second one is too much for the ice. */
  function cracks() {
    cracked++;
    hit = t;
    chase.shake(.15);
    play('ice', { at: car, pitch: .9 + cracked * .35 });
    play('clack', { at: car, pitch: .7, volume: .6 });
    look.burst('powder', 8, { x: car.x, y: car.y + CUBE.high, z: car.z }, { wide: 1.2, out: 1, up: 1.4, colors: FROST });
  }

  /** The block breaks. */
  function breaks() {
    const matrix = posed(car).clone(), cos = Math.cos(car.yaw), sin = Math.sin(car.yaw);
    go('bursts');
    splinters = panes.flatMap(pane => {
      const { axis, way } = pane, out = [0, 0, 0];
      out[axis] = way;
      return splintersOf(pane).map(({ x, y, z, faces }) => {
        const fast = calm ? .3 : 1.6 + Math.random() * 2.6, aside = out[0] * fast + x * .5, behind = out[2] * fast + z * .3;
        spot.set(x, y, z).applyMatrix4(matrix);
        return {
          faces, x: spot.x, y: spot.y, z: spot.z, yaw: car.yaw, pitch: 0, roll: 0, spins: [0, 1, 2].map(() => (calm ? 0 : Math.random() * 9 - 4.5)),
          vx: cos * aside + sin * behind, vy: calm ? 0 : 1 + out[1] * 2 + Math.random() * 2, vz: -sin * aside + cos * behind,
        };
      });
    });
    for (const { hub } of panes) look.burst('powder', 7, spot.set(...hub).applyMatrix4(matrix), { wide: .5, out: 2.4, up: 2, colors: FROST });
    play('crunch', { at: car });
    play('ice', { at: car, pitch: 1.7 });
    chase.shake(.4);
  }

  /** The car drives on. */
  function lets() { stays = t + .5; world.found('ice'); }

  // ---------- act by act

  const ticks = {
    freezes(dt) {
      grown.step(dt, 1);
      frost = 1 - smooth(.45, FREEZES, t);
      if (calm && t > 1.6) returns(); else if (t > FREEZES) go('drifts');
    },
    drifts(dt) {
      const fast = Math.hypot(stone.vx, stone.vz);
      grown.step(dt, 1);
      still = stone.dry > .2 && fast < .5 ? still + dt : 0;
      if ((sings -= dt) < 0 && fast > 1.5) { sings = 1.8; play('ice', { at: car, pitch: .55, volume: .35 }); }
      if (fast > 1.5 && Math.random() < dt * 24) look.burst(stone.dry > .2 ? 'powder' : 'water', 2, { x: car.x, y: Math.max(car.y + .1, level), z: car.z }, { wide: 1.8, out: .7, up: .7, colors: stone.dry > .2 ? FROST : FOAM });
      if (!cracked && (still > RESTS || t > PATIENT) || cracked === 1 && t > hit + WARNS) cracks();
      if (cracked > 1 && t > hit + SILENCE) breaks();
    },
    bursts(dt) {
      for (const one of splinters) {
        one.vy -= 9.8 * dt;
        one.x += one.vx * dt; one.y += one.vy * dt; one.z += one.vz * dt;
        one.yaw += one.spins[0] * dt; one.pitch += one.spins[1] * dt; one.roll += one.spins[2] * dt;
        const floor = Math.max(ground.height(one.x, one.z), level) + .1;
        if (one.y < floor && one.vy < 0) { one.y = floor; one.vy *= -.25; one.vx *= .5; one.vz *= .5; one.spins = one.spins.map(spin => spin * .4); }
      }
      if (back && !holds && t > stays) free();
      if (t > MELTS && !back) end();
    },
  };

  /** Whoever prefers less motion is back on the road in the next picture. */
  function returns() { end(); drive.rescue(); world.found('ice'); }

  function draw(dt) {
    ice.begin();
    ice.uniforms.uIceFrost.value = frost;
    reach += (Math.min(cracked * .55, 1) - reach) * (1 - Math.exp(-22 * dt));
    if (act === 'bursts') for (const one of splinters) ice.add(one.faces, posed(one, 1 - smooth(.5, MELTS, t)));
    else {
      const matrix = posed(car).clone(), { x, y, z } = spot.copy(stage.camera.position).applyMatrix4(matrix.clone().invert()), [far, near] = farFirst(cubeOf(Math.max(grown.value, .02)), [x, y, z]);
      ice.add(far, matrix);
      ice.add(near, matrix);
      if (reach > .02) for (const pane of panes) ice.add(cracksOf(pane, reach), matrix);
    }
    ice.end(car);
  }

  return {
    begins, end,
    get busy() { return holds; },
    /** For tests: what goes on. */
    get act() { return act; },
    tick(dt) {
      if (!act) return;
      t += dt;
      ticks[act](dt);
      if (!act) return;
      if (back) film(dt);
      draw(dt);
    },
  };
}
