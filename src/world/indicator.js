// The indicator of the car. It blinks by itself as soon as somebody has chosen a side road, see forks.js, and stops when the car is on it. Signs that point the way can blink along with it:
// car.signal is 1 while a lamp on the right is on, -1 for the left, and 0 while it is dark.
const BEAT = .36;                                      // seconds that the lamps are on, and then off
const ENDS = .8;                                       // seconds that it goes on after the car has left the road
const LOUD = .3;

export function makeIndicator({ car, model, play }) {
  let side = 0, time = 0, rests = 0;
  car.signal = 0;
  return {
    /** Which way it blinks: 1, -1 or 0. */
    get side() { return side; },
    tick(dt) {
      const wish = car.fork && !car.fork.joins ? car.fork.side : 0, before = car.signal;
      if (wish && wish !== side) { side = wish; time = 0; }
      if (!side) return;
      rests = wish ? 0 : rests + dt;
      const lit = Math.floor(time / BEAT) % 2 === 0;
      time += dt;
      if (rests > ENDS && !lit) side = 0;              // it does not go out in the middle of a blink
      car.signal = lit ? side : 0;
      if (!side) model.signal(0, false);
      if (!side || car.signal === before) return;
      model.signal(side, !!car.signal);
      play('tick', { at: car, volume: car.signal ? LOUD : LOUD * .7, pitch: car.signal ? 1.05 : .82 });
    },
  };
}
