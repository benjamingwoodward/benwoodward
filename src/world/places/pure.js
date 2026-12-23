// The lab by the spring. When the car arrives, the arm takes a sample, the glass tubes fill up one after the other, and the report comes out of the printer.
import { awake, breeze, makeSpring, smooth } from './motion.js';

const BEGINS = 13;                                     // meters between the car and the spring
const WATER = .22, RISEN = 2.3;                        // seconds after the beginning: the probe touches the water, and it is up again
const FILLS = 2.5, EVERY = .75, TAKES = 1.15;          // the first tube starts to fill, then one after the other, and how long one takes
const PRINTS = FILLS + 4 * EVERY + TAKES + .25, LINE = .1875, LINES = 10;       // when the printer starts, seconds per line, and how many lines there are
const LOW = .5;                                        // how full the tubes are before that. 1 is as they rest
const DEEP = .3, REACH = .15;                          // the arm goes down by this angle, and its tip slides out by so many meters
const ASIDE = -.5;                                     // the angle from the spring to the tubes
const PAPER = .36;                                     // meters of paper that come out
const TUNE = [.749, 1, 1.122, 1.26, 1.498];            // every tube has its own tone
const BOTTLES = 7, STEP = 2.6;                         // bottles on the carousel, and seconds until it moves on to the next one

export function create({ part, parts, spot, car, calm, play, look, apart }) {
  const base = part('probe_base'), arm = part('probe_arm'), tip = part('probe_tip'), paper = part('paper'), carousel = part('carousel'), wind = part('wind'), levels = parts('level');
  const dip = spot('dip');
  if (!base || !dip) return {};
  const water = levels.map(() => makeSpring({ period: 1.7, calm: .85, at: 1 })), index = makeSpring({ period: .9, calm: .7 });
  let time = 0, t = -1, done = true, out = 1;          // t: seconds since the beginning, or -1. done: everything has been shown, and is as at rest. out: how much of the paper

  /** Calls out once, when t passes this moment. */
  const at = (moment, was) => was < moment && t >= moment;
  return {
    honk() { if (done) for (const level of water) level.push(.35); },
    touch: { level(name, at) { const i = name.at(-1) - 1; water[i].push(-2.6); play('fill', { at, pitch: TUNE[i] }); } },
    tick(dt, near) {
      const away = Math.hypot(car.x - dip.x, car.z - dip.z), alive = calm ? 0 : awake(near);
      time += dt;
      if (done && t < 0 && away > BEGINS + 6 && away < BEGINS + 22 && apart()) done = false;                  // somebody is coming: empty the tubes, pull in the paper
      if (!done && t < 0 && !apart()) done = true;
      if (!done && t < 0 && away < BEGINS) t = 0;
      if (done && t >= 0 && away > 40) t = -1;         // ready for the next visit

      const was = t;
      if (t >= 0 && !done) {
        t += dt;
        if (at(WATER, was)) { play('drip', { at: dip }); look.burst?.('water', 7, dip, { wide: .1, out: .5, up: 1.4 }); }
        levels.forEach((level, i) => { if (at(FILLS + i * EVERY, was)) play('fill', { at: level.object.position, pitch: TUNE[i] }); });
        if (at(PRINTS, was)) play('printer', { at: paper.object.position });
        if (t > PRINTS + LINES * LINE + 1.5) done = true;
      }

      // down into the water, up again, over to the tubes, and back
      const down = done || t < 0 ? 0 : smooth(0, .75, t) * smooth(RISEN, 1.4, t), over = done || t < 0 ? 0 : smooth(1.9, 2.8, t) * smooth(PRINTS + 1.2, PRINTS, t);
      base.turn('z', ASIDE * over + alive * .04 * breeze(time * .5) * (1 - down));
      arm.turn('x', -DEEP * down);
      tip.turn('x', DEEP * down);
      tip.move(0, -.97 * REACH * down, .24 * REACH * down);

      levels.forEach((level, i) => { level.object.scale.y = Math.max(water[i].step(dt, done || t > FILLS + i * EVERY ? 1 : LOW), .4); });
      out += ((done ? 1 : t < PRINTS ? 0 : Math.min(Math.ceil((t - PRINTS) / LINE) / LINES, 1)) - out) * Math.min(dt * 16, 1);           // line by line, with a little jerk
      paper?.move(0, PAPER * (1 - out), 0);
      if (!calm) { carousel?.turn('z', index.step(dt, Math.floor(time / STEP)) * 2 * Math.PI / BOTTLES); wind?.turn('z', time * 2.4); }
    },
  };
}
