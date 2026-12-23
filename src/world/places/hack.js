// The hackathon on the meadow. A small robot looks after the car, a drone hovers in its cage, and when the car passes the stage, there is confetti.
import { makeDrone } from './drone.js';
import { awake, headingOf, isFar, makeJump, makePassing, makeSpring, makeSwing, smooth, within, wrap } from './motion.js';

const SEES = 17;                                       // meters: from here on the robot turns to the car
const NECK = 1.2;                                      // radians. Its head turns so far without the body
const STAGE = 12.5;                                    // meters between the car and the cup when the cannons go off
const DANCE = 1.7;                                     // seconds for one turn on the spot
const CAGE = [[-.1, 1, .34], [.22, .75, .1], [.02, 1.15, -.36], [-.24, .8, -.12]];             // the drone's round, in meters from its floor

export function create({ place, part, parts, car, play, look, calm }) {
  const robot = part('robot'), head = part('robot_head'), cup = part('trophy'), pad = part('drone');
  if (!robot || !head || !cup || !pad) return {};
  const at = robot.object.position, front = headingOf(robot), body = makeSpring({ period: 1.7, calm: .7 }), neck = makeSpring({ period: .9, calm: .6 });
  const cannons = place.spots.filter(({ id }) => id === 'confetti'), passes = makePassing(car, cup.object.position, STAGE);
  const hop = makeSpring({ period: .7, calm: .3 }), sway = makeSwing({ period: .9, calm: 1.2 }), jump = makeJump();
  const drone = makeDrone({ drone: pad, rotors: parts('rotor'), points: CAGE, seconds: 9, rises: .8 });
  let time = 0, dances = Infinity, party = Infinity;   // the last two: seconds since the last dance and the last confetti

  const dance = () => { dances = 0; play('chirp', { at }); play('servo', { at, pitch: 2, volume: .6 }); };

  /** Both cannons, one a moment after the other, and the cup jumps for joy. */
  function celebrate() {
    if (party < 4) return;
    party = 0;
    hop.push(2.4);
    sway.push(1.6);
  }

  function shoot({ p, f }) {
    play('pop', { at: p });
    look.burst?.('confetti', 60, p, { out: 1.4, up: 5.5 * f[1], vx: 5.5 * f[0], vz: 5.5 * f[2] });
  }

  return {
    honk(distance) {
      if (distance > 30) return;
      if (dances > DANCE) dance();
      if (Math.hypot(car.x - cup.object.position.x, car.z - cup.object.position.z) < STAGE * 1.6) celebrate();
    },
    touch: {
      robot() { if (dances > DANCE) dance(); jump.go(); },
      trophy(name, at) { celebrate(); hop.push(4); sway.push(2); play('ding', { at }); },
    },
    tick(dt, near) {
      if (isFar(near)) { if (time) drone.reset(); time = 0; return; }
      const lively = awake(near), dx = car.x - at.x, dz = car.z - at.z, before = party;
      time += dt;
      dances += dt;
      party += dt;
      if (passes()) celebrate();
      cannons.forEach((cannon, i) => { if (before <= i * .16 && party > i * .16) shoot(cannon); });

      // The head turns to the car, the body follows, and for the horn it dances once around.
      const sees = Math.hypot(dx, dz) < SEES, goal = sees ? wrap(Math.atan2(-dx, -dz) - front) : 0, turned = body.step(dt, goal);
      robot.move(0, jump.step(dt), 0);
      robot.turn('z', turned + 2 * Math.PI * smooth(0, DANCE, dances));
      head.turn('z', within(neck.step(dt, sees ? wrap(goal - turned) * 1.5 : lively * .5 * Math.sin(time * .7)), NECK));
      cup.move(0, Math.max(hop.step(dt, 0), 0) * .6, 0);
      cup.turn('y', sway.step(dt));
      if (!calm) drone.step(dt, lively > .4);
    },
  };
}
