// A way back to the exact point where the story paused. The trail runs
// outward from that point, the guide runs inward from the car.
import { outline } from './solids.js';

const STEP = .72, REACH = 60;                          // sample the ground in metres, only as far as the ribbon can show
const TURN = 3.9;                                      // a little wider than the car's minimum turning radius
const GAP = 1.45;                                      // distance between footprints off the road
const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const between = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u });

export function makeReturnPath({ drive: { floor, solids }, car, road }) {
  const spot = {}, trail = [];
  let anchor, previous, yaw, side = 0, age = 0, retry = 0, size, path = [];

  function reset() {
    anchor = previous = undefined;
    trail.length = 0;
    side = age = retry = 0;
    path = [];
  }

  // Follow the floor from the preceding sample. Asking for the highest
  // surface would take the line onto the bridge from the road beneath it.
  function step(from, x, z) {
    const y = floor.height(x, z, from.y + .16);
    if (Math.abs(y - from.y) > .09 + .91 * Math.hypot(x - from.x, z - from.z) || floor.water(x, z, y) > .12) return null;
    for (const solid of solids.near(x, z)) {
      if (solid.off || solid.m === 'cloth' || solid.top <= y + .22 * size || solid.bottom > y + 1.86 * size) continue;
      if (outline(solid, x, z, spot).gap < 1.08 * size) return null;
    }
    return { x, y, z };
  }

  // A straight run, optionally retaining each sample. Check both ends
  // agree on height, especially where a side lane runs under a viaduct.
  function line(a, b, out) {
    const count = Math.ceil(distance(a, b) / STEP);
    let p = a;
    for (let i = 1; i <= count; i++) {
      const { x, z } = between(a, b, i / count);
      p = step(p, x, z);
      if (!p) return false;
      if (out) out.push(p);
    }
    return b.y === undefined || Math.abs(p.y - b.y) < .58;
  }

  // Turn out from the car and, in open ground, merge along the direction
  // of the story. A common tangent joins the two steering circles.
  function approach(from, to, merge) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const dx = to.x - from.x, dz = to.z - from.z;
    const right = dz * fx - dx * fz, radius = TURN * size;
    const preferred = side && Math.abs(right) < 1.5 * size ? side : right < 0 ? -1 : 1;
    const ex = merge ? -Math.sin(to.yaw) : 0, ez = merge ? -Math.cos(to.yaw) : 0;
    const bearing = Math.atan2(Math.abs(right), dx * fx + dz * fz);
    const arrival = merge ? (dx * ez - dz * ex < 0 ? -1 : 1) : 0;
    for (const sign of [preferred, -preferred]) {
      const x = dx + radius * (sign * fz - arrival * ez);
      const z = dz + radius * (arrival * ex - sign * fx);
      const offset = (arrival - sign) * radius;
      const square = x * x + z * z, run = Math.sqrt(square - offset * offset);
      if (!Number.isFinite(run) || square < .001) continue;
      const tx = (x * run + z * offset) / square, tz = (z * run - x * offset) / square;
      const first = sweep(fx, fz, tx, tz, sign);
      const last = merge ? sweep(tx, tz, ex, ez, arrival) : 0;
      if (first > Math.PI * 1.51 || last > Math.PI * .7) continue;
      // Don't swing round the long way just to line up with the road.
      if (merge && first > bearing + Math.PI * .38) continue;
      const out = [from];
      if (!arc(out, fx, fz, sign, radius, first)) continue;
      const meet = merge ? { x: to.x + arrival * radius * (tz - ez), z: to.z + arrival * radius * (ex - tx) } : to;
      if (!line(out.at(-1), meet, out)) continue;
      if (merge && (!arc(out, tx, tz, arrival, radius, last) || Math.abs(out.at(-1).y - to.y) > .58)) continue;
      side = sign;
      return out;
    }
    return null;
  }

  function sweep(ax, az, bx, bz, sign) {
    const angle = Math.atan2(sign * (ax * bz - az * bx), ax * bx + az * bz);
    return angle < -1e-6 ? angle + 2 * Math.PI : angle;
  }

  function arc(out, fx, fz, sign, radius, angle) {
    const from = out.at(-1), count = Math.ceil(angle * radius / STEP);
    for (let i = 1; i <= count; i++) {
      const turn = angle * i / count, along = radius * Math.sin(turn), across = sign * radius * (1 - Math.cos(turn));
      const p = step(out.at(-1), from.x + fx * along - fz * across, from.z + fz * along + fx * across);
      if (!p) return false;
      out.push(p);
    }
    return true;
  }

  // A restored visit, a jump, or a changed obstacle can leave a gap in
  // the trail. Only then search a small patch, with a fixed work limit.
  function detour(from, to) {
    const start = { ...from, i: 0, j: 0, cost: 0, rank: 0 }, open = [start], seen = new Set();
    const span = 1.4;
    for (let budget = 300; budget && open.length; budget--) {
      let best = 0;
      for (let k = 1; k < open.length; k++) if (open[k].rank < open[best].rank) best = k;
      const at = open[best], last = open.pop();
      if (best < open.length) open[best] = last;
      if (distance(at, to) < 2 * span && line(at, to)) {
        const route = [];
        for (let p = at; p !== start; p = p.before) route.push({ x: p.x, y: p.y, z: p.z });
        return route;
      }
      for (let i = at.i - 1; i <= at.i + 1; i++) for (let j = at.j - 1; j <= at.j + 1; j++) {
        const key = (i + 256) * 512 + j;
        if (seen.has(key) || (!i && !j)) continue;
        const x = from.x + i * span, z = from.z + j * span;
        const samples = [];
        if (!line(at, { x, z }, samples)) continue;
        const p = samples.at(-1);
        seen.add(key);
        const cost = at.cost + distance(at, p) + .5 * Math.abs(p.y - at.y);
        open.push({ ...p, i, j, cost, rank: cost + 1.22 * distance(p, to), before: at });
      }
    }
    return null;
  }

  // A car below a raised crossing can join via its approach, then follow
  // the deck to the original departure. Never change the story target.
  function byRoad(from) {
    const sides = [[], []];
    for (let d = 2; d <= 48; d += 2) for (let i = 0; i < 2; i++) {
      const via = sides[i], s = anchor + (i ? d : -d);
      if (!via || s < 0 || s > road.length) continue;
      const p = road.at(s);
      if (!line(p, via.at(-1) ?? trail[0])) { sides[i] = null; continue; }
      via.push(p);
      if (!(d % 4) && distance(from, p) < REACH && line(from, p)) return via;
    }
    return null;
  }

  function plot(from) {
    // Pull the trail taut across clear ground, retaining the bends around
    // buildings. A bridge and its underpass are different shortcuts.
    let end = trail.length - 1;
    while (end && distance(from, trail[end]) < .15 && Math.abs(from.y - trail[end].y) < 1.5) end--;
    const way = [from];
    let length = 0;
    while (end >= 0 && length < REACH) {
      const a = way.at(-1);
      let next;
      const first = Math.max(0, end - 46);
      // A long wander can end right next to the original departure.
      if (first > 0 && distance(a, trail[0]) <= REACH && line(a, trail[0])) {
        way.push(trail[0]);
        break;
      }
      for (let k = first; k <= end; k++) {
        const b = trail[k], d = distance(a, b);
        const p = d > REACH ? between(a, b, REACH / d) : b;
        if (line(a, p)) {
          next = p;
          end = d > REACH ? -1 : k - 1;
          break;
        }
      }
      if (!next) {
        if (retry <= 0) {
          retry = .5;
          const bypass = detour(a, trail[end]) ?? (end === 0 && Number.isFinite(road.length) ? byRoad(a) : null);
          if (bypass?.length) {
            trail.splice(end + 1, 0, ...bypass);
            return plot(from);
          }
        }
        break;
      }
      length += distance(a, next);
      way.push(next);
    }
    if (way.length === 1) return [];

    // Round a corner only if both the curve and the adjoining lines fit.
    // In a narrow alley there may be no room even to turn the car around.
    const merge = way[1] === trail[0] && Number.isFinite(way[1].yaw);
    const out = (merge ? approach(from, way[1], true) : null) ?? approach(from, way[1], false) ?? [from];
    if (out.length === 1) line(from, way[1], out);
    for (let i = 2; i < way.length; i++) {
      const a = way[i - 1], b = way[i], cut = Math.min(3, .42 * distance(way[i - 2], a), .42 * distance(a, b));
      if (cut > STEP * 1.5) {
        let k = out.length - 1;
        while (k > 1 && distance(out[k], a) < cut) k--;
        const left = out[k], right = between(a, b, cut / distance(a, b));
        const curved = [], count = Math.ceil((cut + distance(left, a)) / STEP);
        let p = left;
        for (let j = 1; j <= count; j++) {
          const t = j / count;
          const q = between(between(left, a, t), between(a, right, t), t);
          p = step(p, q.x, q.z);
          if (!p) break;
          curved.push(p);
        }
        if (p && line(p, b, curved)) {
          out.length = k + 1;
          out.push(...curved);
          continue;
        }
      }
      if (!line(a, b, out)) break;
    }
    let total = 0;
    for (let i = 1; i < out.length; i++) {
      total += distance(out[i - 1], out[i]);
      if (total > REACH) { out.length = i; break; }
    }
    if (distance(out.at(-1), trail[0]) > .1 || Math.abs(out.at(-1).y - trail[0].y) > .6) out.partial = true;
    return out;
  }

  function update(s, dt = 0) {
    if (anchor !== s) {
      reset();
      anchor = s;
      trail.push(road.at(s));
    }
    age += dt;
    retry -= dt;
    const scale = car.size || 1;
    if (previous && age < .3 && size === scale && distance(previous, car) < .08 && Math.abs(car.yaw - yaw) < .018) return path;
    size = scale;
    yaw = car.yaw;
    age = 0;
    const kind = floor.kind;
    const from = { x: car.x, y: floor.height(car.x, car.z, car.y + .16), z: car.z };
    path = plot(from);
    floor.kind = kind;
    if (!previous || distance(from, trail.at(-1)) > GAP) {
      // Returning through a previous footprint removes the loop behind us.
      for (let k = trail.length - 2; k > 0; k--) {
        if (Math.abs(from.y - trail[k].y) < 1 && distance(from, trail[k]) < GAP) { trail.length = k; break; }
      }
      trail.push(from);
    }
    previous = from;
    return path;
  }

  return { update, reset };
}
