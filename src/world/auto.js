// "Drive for me": the car drives itself along the road, for visitors who would rather look out of the window.
// It is a calm driver: on the right side of the road, slower in bends, and it waits at every milestone. Any touch of the controls ends it.
import { CAR } from './drive.js';

const CRUISE = 8;                                      // m/s
const CURVE = 2.6, BRAKE = 2.2;                        // how hard passengers are pressed sideways in bends, and forward before them, in m/s2
const PASSES = 2;                                      // meters after which it forgets what has tempted it
const FAR = 8;                                         // more than this many meters from the road it does not find back by itself

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/** drive: from makeDrive. stops: [{ s, wait }], where to wait along the road and for how many seconds, in order. */
export function makeAuto({ road, drive, stops = [] }) {
  const { car } = drive, listeners = {}, nothing = { steer: 0, gas: 0, brake: 0, hop: false, horn: false };
  let active = false, patient = false, s = 0, waiting = 0, passed = 0, lure = null;             // patient: at every stop it waits for goOn()

  const tell = (event, ...facts) => listeners[event]?.forEach(fn => fn(...facts));

  /** stays: the car has just come down at a stop, and waits there first. asks: at the stops it waits until somebody says that it goes on. */
  function start(stays = false, asks = false) {
    const spot = road.nearest(car.x, car.z), ahead = Math.cos(car.yaw - road.at(spot.s).yaw);
    active = true; patient = asks; s = spot.s;
    passed = stops.filter(stop => stop.s < s + 1).length;
    waiting = stays && stops[passed - 1]?.s > s - 1 ? patience(stops[passed - 1]) : 0;
    if (spot.distance > FAR || ahead < 0) drive.rescue();
    tell('start');
  }

  const patience = ({ wait = 6 }) => (patient ? Infinity : wait);

  function stop() {
    if (!active) return;
    active = false;
    lure = null;
    tell('stop');
  }

  /** The fastest comfortable speed here, looking ahead: every bend and every stop allows a certain speed, and the way there is for braking. */
  function pace(end) {
    let v = lure ? Math.min(CRUISE, Math.sqrt(lure.slow ** 2 + 2 * BRAKE * .8 * Math.max(lure.s - s, 0))) : CRUISE;
    for (let d = 0; d < 24; d += 1.5) v = Math.min(v, Math.sqrt(CURVE / Math.max(Math.abs(road.bend(s + d)), .001) + 2 * BRAKE * d));
    return Math.min(v, Math.sqrt(2 * BRAKE * .8 * Math.max(end - s, 0)) + .25);
  }

  function steerAndGo(dt, horn) {
    if (car.carried) return nothing;
    s = road.nearest(car.x, car.z, s).s;
    const next = stops[passed], end = next?.s ?? road.length - 5;
    if (waiting > 0) { waiting -= dt; return { ...nothing, horn }; }
    if (s > end - .4) {
      if (!next) { stop(); tell('end'); return { ...nothing, horn }; }
      passed++; waiting = patience(next);
      tell('wait', next);
      return { ...nothing, horn };
    }

    // Aim at a point on the right side of the road, further away the faster it goes. The arc that leads there gives the angle of the wheels.
    if (s > lure?.s + PASSES) lure = null;
    const reach = 3.6 + .65 * Math.abs(car.speed), half = road.width(s + reach) / 2;
    const aim = road.at(s + reach, lure ? lure.side : Math.min(half / 2, half - CAR.width / 2 - .35)), dx = aim.x - car.x, dz = aim.z - car.z;
    const aside = dx * Math.cos(car.yaw) - dz * Math.sin(car.yaw), angle = Math.atan(2 * CAR.base * aside / (dx * dx + dz * dz));
    const wanted = pace(end), more = wanted - car.speed;
    return {
      steer: clamp(angle / car.lock, -1, 1),
      gas: more > -.4 ? clamp(wanted * .065 + more * .5, 0, 1) : 0,
      brake: more < -.5 ? clamp(-more * .16, 0, 1) : 0,
      exact: true, hop: false, horn,
    };
  }

  return {
    start, stop,
    get active() { return active; },
    /** It stands at a stop, and drives on by itself when the time has come. */
    get waits() { return active && waiting > 0; },
    /** It does not have to wait any longer. */
    goOn() { waiting = 0; },
    /** Something beside the road looks interesting: until it is past road meter s, the car keeps `side` meters to the right of the middle, and there it only goes `slow` m/s. Null: not any more. */
    tempt(spot) { lure = spot; },
    /** Call it every frame with what the visitor does. Returns what the car should do: the same, or its own idea while it drives. */
    read(dt, hands) {
      if (active && (Math.abs(hands.steer) > .1 || hands.gas > .1 || hands.brake > .1 || hands.hop)) stop();
      return active ? steerAndGo(dt, hands.horn) : hands;
    },
    /** Calls fn when it starts or stops driving, waits at a stop (with that stop) or reaches the end. Returns a function that ends it. */
    on(event, fn) { (listeners[event] ??= new Set()).add(fn); return () => listeners[event].delete(fn); },
  };
}
