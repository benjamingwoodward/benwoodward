import { distance as roadMeter } from '../route.js';
// The bridge behind the last bend, see art/chapters/places/observatory.py: a few meters of wood, a few of bare boards, and from there on only lines, because the next island is not built yet. Whoever
// drives out sees the pencil draw them ahead of the wheels, as far as it has got. And nobody falls off its end: a folded sheet of the same paper takes the car, and brings it back to the road.
import * as T from 'three';
import { wrap } from './motion.js';

const AHEAD = 9, DRAWS = 15, RUBS = 40, LEAVES = 34;   // meters that the pencil keeps ahead of the car, m/s at which it draws and at which the lines go away again, and how far somebody has to be for that
const WIDE = 2.2, STROKE = 1.9;                        // meters: how far the tip goes to both sides, and how many meters it gets on meanwhile
const YIELDS = 5.4;                                    // meters: so far to the side it goes when it can not get on and the car still comes
const FELL = .9, LOW = 14;                             // meters below the end where the paper takes the car, and how far below it is too late
const LANDS = roadMeter(1317), SIDE = 1;                          // the road meter where it lands, and how far to the right of the middle
const PACE = 15.5, SETS = .75, GOES = 1.7;             // m/s, how evenly it flies (1 begins and ends softly), and seconds until the empty plane is gone
/** The way over the sea and back: how far beyond the end of the bridge, how far to its left, and how much higher. */
const ROUND = [[15, 1, -2.6], [28, 12, -1], [29, 29, 2.5], [14, 41, 6], [-12, 41, 8.5], [-38, 28, 9]];
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);

export function makePencil({ car, drive, road, place, play, look, calm, hand, spot }) {
  const { nodes } = place, from = spot('line0'), to = spot('line1'), long = Math.hypot(to.x - from.x, to.z - from.z), out = new T.Vector3((to.x - from.x) / long, 0, (to.z - from.z) / long);
  const bow = spot('line_m').y - (from.y + to.y) / 2, lines = hand('lines'), pen = hand('pen'), plane = hand('plane'), stands = nodes.pen.position.clone(), waits = nodes.plane.position.clone();
  const p = new T.Vector3(), q = new T.Vector3(), burst = calm ? () => {} : (...how) => look.burst?.(...how);
  /** A point of the bridge: meters from where the lines begin, and to the left. */
  const deck = (m, left = 0) => p.set(from.x + out.x * m + out.z * left, mix(from.y, to.y, m / long) + 4 * bow * (m / long) * (1 - m / long), from.z + out.z * m - out.x * left);
  let drawn = 0, time = 0, scratches = 0, aside = 0, flies = null;                                       // aside: 0 to 1, how far it has stepped to the side
  plane.size = 0; lines.ink = 0;

  function takes() {
    const start = new T.Vector3(car.x, car.y - .6, car.z), land = road.at(LANDS, SIDE), nose = new T.Vector3(-Math.sin(land.yaw), 0, -Math.cos(land.yaw)), down = new T.Vector3(land.x, land.y + .12, land.z), yaw = car.yaw;
    const points = [start, ...ROUND.map(([m, left, high]) => { const at = deck(long + m, left).clone(); at.y = to.y + high; return at; }), ...[[25, 6.4], [10, 1.7]].map(([back, up]) => down.clone().addScaledVector(nose, -back).setY(down.y + up)), down];
    const way = new T.CatmullRomCurve3(points, false, 'centripetal'), seconds = way.getLength() / PACE, along = t => mix(t, smooth(t), SETS);
    const fly = flies = { t: 0, x: start.x, y: start.y, z: start.z, yaw, pitch: 0, roll: 0, tall: 1, empty: -1 }; let before = null;
    const held = drive.hold((t, dt) => {
      if (t > seconds) return null;
      const u = along(clamp(t / seconds)); way.getPointAt(u, p); way.getTangentAt(u, q);
      const heads = Math.atan2(-q.x, -q.z), turned = yaw + wrap(heads - yaw) * smooth(clamp(t / 1.1)), quick = before === null ? 0 : wrap(turned - before) / dt; before = turned;
      const flat = 1 - smooth(clamp((t - seconds + 1.6) / 1.4));                                        // for landing it straightens up, and its fold gets flat
      fly.roll = mix(fly.roll, clamp(quick * .62, -.5, .5) * flat, Math.min(1, dt * 3)); fly.pitch = mix(fly.pitch, Math.asin(clamp(q.y, -1, 1)) * .55 * flat, Math.min(1, dt * 4));
      Object.assign(fly, { x: p.x, y: p.y, z: p.z, yaw: turned, tall: Math.max(flat, .06) });
      return { x: p.x, y: p.y + .06, z: p.z, yaw: turned, pitch: fly.pitch, roll: fly.roll };
    }, { loose: 0, stands: true, keeps: t => (t > seconds - 2 ? .3 : Infinity), ends: () => { fly.empty = 0; play('rustle', { at: car, volume: .9 }); } });
    if (!held) { flies = null; return; }
    play('whoosh', { at: car, volume: 1 }); play('fold', { at: car, volume: 1 });
  }

  return {
    /** The car is on the bridge, or in the air above the sea. */
    get on() { return !!flies; },
    tick(dt) {
      time += dt;
      const dx = car.x - from.x, dz = car.z - from.z, m = dx * out.x + dz * out.z, left = dx * out.z - dz * out.x, beside = Math.abs(left), here = m > -24 && m < long + 2 && beside < 3.2 && car.y > from.y - 3;
      const goal = here ? clamp(m + AHEAD, 0, long) : Math.hypot(dx, dz) > LEAVES + long && !flies ? 0 : drawn, before = drawn;
      drawn += calm && here ? goal - drawn : clamp(goal - drawn, -RUBS * dt, DRAWS * dt);
      lines.ink = drawn / long;

      const draws = drawn > before + 1e-4, sways = draws ? drawn / STROKE * Math.PI : 0;
      deck(drawn, WIDE * Math.sin(drawn / STROKE * Math.PI));
      pen.by.subVectors(p, stands).setY(p.y - from.y + (draws || calm ? 0 : .12 + .10 * Math.sin(time * 1.3)));                                 // while nobody comes it waits a little above the paper
      const comes = beside < 9 && m > 0 && m < long + 16 ? clamp((m + AHEAD - long) / 5) : 0;                                                                    // nobody shall drive through it, and it comes back only when they are gone
      aside += clamp(comes - aside, -.6 * dt, 5 * dt);
      const yields = smooth(aside); pen.by.x += out.z * YIELDS * yields; pen.by.z -= out.x * YIELDS * yields; pen.by.y += 1.6 * yields;
      const heads = Math.atan2(-out.x, -out.z); pen.turn.set(.16 * Math.cos(sways) * (draws ? 1 : 0), 0, (draws ? .22 * Math.cos(drawn / STROKE * Math.PI) : .05 * Math.sin(time * .9)) * Math.cos(heads));
      if (draws && (scratches -= dt) < 0) { scratches = .42; play('pencil', { at: deck(drawn).clone(), volume: 1, pitch: .8 + .25 * Math.random() }); burst('dust', 2, p, { wide: .5, out: .5, up: .4, colors: ['#e9eef8', '#b9c6e4'] }); }

      // Nobody has to swim
      if (!flies && !car.carried && car.air && m > -13 && m < long + 14 && beside < 16) {
        const under = (m > long ? to.y : deck(clamp(m, -13, long)).y) - car.y;
        if (under > FELL && under < LOW) { if (calm) drive.place(LANDS, SIDE); else takes(); }
      }
      if (!flies) return;
      const { x, y, z, yaw, pitch, roll, tall } = flies;
      flies.t += dt;
      if (flies.empty >= 0) {                          // lighter now, it goes on alone
        const u = (flies.empty += dt) / GOES, d = 9 * u * u + 3 * u;
        plane.by.set(x - Math.sin(yaw) * d, y + 7 * u * u, z - Math.cos(yaw) * d).sub(waits); plane.turn.set(.35 * u, yaw, .5 * u); plane.tall = Math.min(1, tall + u); plane.size = 1 - smooth(clamp((u - .6) / .4));
        if (u >= 1) { plane.size = 0; plane.tall = 1; flies = null; }
        return;
      }
      plane.by.set(x, y, z).sub(waits); plane.turn.set(pitch, yaw, roll); plane.size = smooth(clamp(flies.t / .3)); plane.tall = tall;
    },
  };
}
