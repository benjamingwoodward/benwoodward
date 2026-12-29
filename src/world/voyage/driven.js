// The film lends its reading clock to the physical car. It never writes to
// the car's position. The visitor can turn off, back up or stop for a view.
import { clamp, full, moments, mix } from './storyboard.js';

const end = full.parts.at(-1);
const LEAD = 4; // permissible lag in metres before the reader waits

// The film misses a turn at the billboard. A driver may take it the first
// time, so the pace on the main road is monotone through that manoeuvre.
export function progress(t) {
  const { s, part } = full.sample(t);
  if (!part.exit || t < part.exit[0] || t >= part.ring) return s;
  const from = part.exit[0], at = full.sample(from).s;
  return mix(at, part.to > at ? full.sample(part.ring).s : at, (t - from) / (part.ring - from));
}

export function timeAt(s) {
  let lo = 0, hi = end.ring;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    if (progress(mid) < s) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function guidedDrive() {
  const shown = new Set();
  let current = null, touched = false;
  function interrupt() {
    if (!current) return false;
    current = null;
    return true;
  }
  return {
    get current() { return current; },
    interrupt,
    reset(t = 0) {
      shown.clear();
      current = null;
      touched = false;
      for (const m of moments) if (t >= m.from) shown.add(m.id);
    },
    // Called ahead of the physics update. Only a forward speed limit is
    // returned. There is no throttle or steering command from the camera.
    step(t, dt, { s, on, velocity, detour, brake, steer, waiting, calm }) {
      const sample = full.sample(t);
      const needed = progress(t);
      const here = on && s >= needed - LEAD;
      const summit = s >= end.to - 2 && on;
      const rolling = here && (velocity > 0.08 || t < 1.6);
      const reading = rolling || summit || detour;
      const next = Math.min(full.duration, t + dt);
      const blocking = waiting(next);
      let to = t;
      if (!blocking) {
        // Finish a thought while parked, then leave space for the place.
        // A cue left behind is never popped from a queue or shortened.
        if (reading) to = next;
        else if (sample.cue) to = Math.max(t, Math.min(next, sample.cue.end - 0.00001));
      }
      const touching = Math.abs(steer) > 0.12 || brake > 0.05;
      for (const m of moments) {
        if (t < m.from && to >= m.from && (!on || s < m.s - LEAD)) {
          to = Math.max(t, m.from - 0.00001);
          break;
        }
        if (to < m.from || to >= m.end || shown.has(m.id) || !on || s < m.s - LEAD) continue;
        shown.add(m.id);
        if (!touching && !calm && s < m.s + 16) current = m;
      }
      if (current && (to >= current.end || touching && !touched || !on || velocity < -0.1)) interrupt();
      touched = touching;
      const look = Math.min(full.duration, to + 0.8);
      const desired = progress(to), ahead = progress(look);
      // Ease a little ahead of changes of speed. When rejoining from far
      // behind, let the regular road and tyre limits decide the speed.
      const limit = !on || detour ? null : clamp(
        (blocking ? 0 : (ahead - desired) / 0.8) + (desired - s) * 0.78,
        0, 12,
      );
      return { time: to, limit, shot: current };
    },
  };
}
