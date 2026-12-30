// The sky and time of day stay the same on both sides of the brush.
// Only the four places visible from the driveway need priority at launch.
const HOME = ['ch_harbor', 'ch_shanghai', 'ch_vancouver', 'ch_london'];
export const TOUR = [HOME];
export const OPENING_SECONDS = 5.7;
const MAP_SECONDS = .68;
const LAND_SECONDS = 1.85;
const GLIDE_SECONDS = OPENING_SECONDS - MAP_SECONDS;

const mix = (a, b, t) => a + (b - a) * t;
const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const smooth = t => t * t * (3 - 2 * t);

// Move towards the starting headland while the title fades. Leave the
// other towns in ink so the driver sees them for the first time on the road.
function mapView(from, car, t) {
  const ease = smooth(t);
  const centre = [car.x, car.y, car.z];
  return {
    at: between(from.at, from.look, .13 * ease),
    look: between(from.look, centre, .28 * ease),
    lens: from.lens,
    roll: (from.roll ?? 0) * (1 - ease),
  };
}

// Approach from the sea, bank over the trees, and level out over the road.
// The last two control points coincide with the live driver camera, so
// the extra velocity falls to zero even when the phone turns mid-flight.
function flyover(car, aspect, t, view) {
  const portrait = smooth(Math.max(0, Math.min(1, (1.3 - aspect) / .85)));
  const s = Math.sin(car.yaw), c = Math.cos(car.yaw);
  const by = (back, right, up) => [car.x + s * back + c * right, car.y + up, car.z + c * back - s * right];
  const u = 1 - t, start = u * u * u, bend = 3 * t * u * u;
  const arc = (a, b, end) => end.map((v, i) => v + (a[i] - v) * start + (b[i] - v) * bend);
  const at = arc(by(64, 164, 66), by(72, 53, 36), view.at);

  // Give the skyline room above the clock face. Blend directions at
  // equal range so the short viewing distance at the car cannot whip the lens.
  const delta = view.look.map((v, i) => v - view.at[i]);
  const reach = Math.hypot(...delta);
  const aim = (right, drop) => {
    const length = Math.hypot(1, right, drop);
    return [c * right - s, -drop, -c - s * right].map(v => v * reach / length);
  };
  const direction = arc(aim(-2.23 + .44 * portrait, .82), aim(-.91 + .06 * portrait, .36), delta);
  return {
    at,
    look: at.map((v, i) => v + direction[i]),
    lens: mix(48 + 23 * portrait, view.lens, smooth(t)),
    roll: (view.roll ?? 0) * smooth(t) - .078 * Math.sin(Math.PI * t) ** 2,
  };
}

export function makeFilm({ stage, car, reveal }) {
  const { tour, camera } = stage;
  if (!tour) return null;
  const map = { id: 'map' }, coast = { id: 'coast' }, home = { id: 'home' };
  let scene = null;
  return {
    get ready() { return tour.seen(HOME); },
    complete: new Promise(done => {
      const check = () => { if (tour.painted(HOME)) done(); };
      stage.on('painted', check);
      check();
    }),
    get scene() { return scene; },
    flight(from) {
      scene = map;
      return {
        seconds: OPENING_SECONDS,
        pose(t, driving) {
          if (t < MAP_SECONDS) {
            return { ...mapView(from, car, t / MAP_SECONDS), key: map, scene: 0 };
          }
          if (scene === map) reveal(true);
          scene = t < OPENING_SECONDS - LAND_SECONDS ? coast : home;
          if (t >= OPENING_SECONDS) return { ...driving, key: home, scene: 1 };
          const progress = (t - MAP_SECONDS) / GLIDE_SECONDS;
          return { ...flyover(car, camera.aspect, progress, driving), key: scene, scene: 1 };
        },
      };
    },
    end() {
      // A skip on the map needs the same coat of paint as a normal landing.
      if (scene === map) reveal(false);
      scene = null;
    },
  };
}
