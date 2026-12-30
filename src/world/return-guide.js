// The physical car can cross the road again on a different bend. Until it
// returns to this stretch, the reader, chapter rail and bookmark stay here.
const SHOULDER = 1.2, BACK = .25;                      // clear the verge before leaving, cross it again before returning
const NEAR = 14.5;                                     // includes the space the rescue hand may need to set the car down
const WAIT = .48, IN = .34, OUT = 1.15;                // skip brief swerves and let the last stroke run ahead as the wheels rejoin

export function makeReturnGuide({ road, car, finish, pathfinder, line, calm }) {
  let last = null, target = null, away = 0, arrived = false;
  let path = [], opacity = 0;

  function hide() {
    if (opacity > 0) line.hide();
    opacity = 0;
    if (path.length) path = [];
  }

  function reset() {
    hide();
    pathfinder.reset();
    last = target = null;
    away = 0;
    arrived = false;
  }

  return {
    get target() { return target; },
    get visible() { return opacity > 0; },
    get opacity() { return opacity; },
    get path() { return path; },
    reset, hide,
    dispose() { reset(); line.dispose(); },
    track(dt, at, enabled, obscured) {
      if (!enabled) {
        if (last !== null || target !== null) reset();
        return at;
      }
      if (arrived) return at;
      // at.on includes the height check at bridges. A side road can run
      // alongside the main one without actually joining it.
      const verge = at.on && car.line === road ? at.distance - road.width(at.s) / 2 : Infinity;
      const here = target ?? last;
      const sameStretch = here === null || Math.abs(at.s - here) <= NEAR;
      if (!car.carried && sameStretch && verge <= (target === null ? SHOULDER : BACK)) {
        last = at.s;
        arrived = last >= finish - 2;
        if (target !== null) {
          target = null;
          away = 0;
          pathfinder.reset();
        }
        if (path.length) {
          if (arrived || calm || obscured || !dt || opacity <= dt / OUT + 1e-6) hide();
          else {
            opacity -= dt / OUT;
            line.update(path, opacity, dt, target);
          }
        }
        return at;
      }
      if (target === null) {
        hide();
        target = last ?? at.s;
      }
      if (car.carried || obscured || !dt) hide();
      else {
        away += dt;
        path = pathfinder.update(target, dt);
        if (path.length < 2) hide();
        else if (away > WAIT) {
          opacity = calm ? 1 : Math.min(1, opacity + dt / IN);
          line.update(path, opacity, dt, target);
        }
      }
      return { ...at, s: target, on: false };
    },
  };
}
