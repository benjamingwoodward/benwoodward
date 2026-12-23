// The desk lamp in the meadow, as tall as a house. It reads the drawing at its foot, line by line. When the car comes by, it looks up, watches it pass,
// and nods if it stops.
import { awake, isFar, makeSpring, wrap } from './motion.js';

const DEGREE = Math.PI / 180;
const SEES = 30, LOSES = 34;                           // meters from its foot: it notices the car, and goes back to its drawing
const WAITS = .4;                                      // seconds. The head looks up first, then the arm follows
const HANGS = 34 * DEGREE;                             // at rest the shade looks this far away from straight down
const ARM = [-130, -4], FORE = [-12, 12], SHADE = [-45, 30];                  // how many degrees each joint can turn, seen from where it rests
const READS = -25;                                     // and how many the arm keeps aside to read, so that the shade clears the paper
const LINE = 4.5;                                      // seconds to read one line

const between = (angle, [from, to]) => Math.min(Math.max(angle, from * DEGREE), to * DEGREE);

export function makeLamp({ part, place, car, calm }) {
  const arm = part('lamp_arm'), fore = part('lamp_fore'), shade = part('lamp_head');
  if (!arm || !fore || !shade) return null;
  const { position: foot, quaternion: { y, w } } = arm.object, rest = 2 * Math.atan2(y, w), light = place.lamps.find(({ node }) => node === 'lamp_head');
  const height = foot.y + fore.object.position.y + shade.object.position.y, reach = fore.object.position.x + shade.object.position.x;
  const turn = makeSpring({ period: 1.9, calm: .72 }), lift = makeSpring({ period: 1.5, calm: .55 }), look = makeSpring({ period: 1.1, calm: .55 });
  let time = 0, seen = 0, stands = 0, greeted = false;

  /** Where the eyes are on the page: slowly along the line, quickly back. From -1 to 1. */
  const reading = () => { const t = time / LINE % 1; return t < .8 ? t / .4 - 1 : 1 - (t - .8) * 10; };

  return {
    /** It jumps up a little, and then it nods. much: 1 for a horn far away. */
    honk(much = 1) { lift.push(-much); look.push((seen ? 1.8 : -2) * much); },
    tick(dt, near) {
      if (isFar(near)) time = 0;
      else if (!calm) time += dt;
      const dx = car.x - foot.x, dz = car.z - foot.z, away = Math.hypot(dx, dz), lively = awake(near);
      seen = away < (seen ? LOSES : SEES) ? seen + dt : 0;
      stands = seen > 1 && Math.abs(car.speed) < .3 ? stands + dt : 0;
      if (Math.abs(car.speed) > 1) greeted = false;
      if (stands > .6 && !greeted) { greeted = true; look.push(2.4); }

      // up: how far it has to look down, all joints together. eager: it leans forward to the car. side: where the car is, or the word it reads.
      const up = seen ? HANGS - Math.atan2(away - reach, height - car.y - 1) : 3 * DEGREE * lively * reading();
      const eager = seen ? -7 * DEGREE : 2 * DEGREE * lively * Math.sin(time * .9);
      const side = seen > WAITS ? between(wrap(Math.atan2(-dz, dx) - rest), ARM) : seen ? turn.value : lively * (READS - 7 * reading()) * DEGREE;
      arm.turn('z', turn.step(dt, side));
      const raised = between(lift.step(dt, eager), FORE);
      fore.turn('y', raised);
      shade.turn('y', between(look.step(dt, up - raised), SHADE));
      if (!light) return;
      shade.object.updateWorldMatrix(true, false);
      light.p.fromArray(light.at).applyMatrix4(shade.object.matrixWorld);                         // the glow goes with the bulb
    },
  };
}
