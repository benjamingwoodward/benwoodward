// A hen. It pecks, and when a car comes too close or honks, it runs a few steps out of the way and walks back when the air is clear.
import * as T from 'three';
import { headingOf, makeSpring, pose, wrap } from './motion.js';

const SHY = 7.5, RUNS = 2.6;                           // meters: the car may come this close, and so far it runs
const FEAR = 5;                                        // seconds until it dares to come back
const FAST = 2.6, SLOW = .55;                          // meters per second
const PECK = .95;                                      // radians
const STRIDE = 6.5;                                    // radians per meter: how often it hops and sways from side to side

export function makeHen({ hen, head, car, ground, play, calm }) {
  const at = hen.object.position, home = at.clone(), goal = at.clone(), front = headingOf(hen), lifted = home.y - ground.height(home.x, home.z);
  const neck = makeSpring({ period: .45, calm: .7 });
  let yaw = front, fear = 0, time = Math.random() * 9, ran = 0, stirs = 0;                       // the last one: 0 while it stands, 1 when it runs

  function flee() {
    if (fear > FEAR - 1.5) return;
    const dx = home.x - car.x, dz = home.z - car.z, away = Math.hypot(dx, dz) || 1, aside = Math.random() - .5;
    goal.set(home.x + (dx - dz * aside) / away * RUNS, 0, home.z + (dz + dx * aside) / away * RUNS);
    if (!fear) play('cluck', { at });
    fear = FEAR;
  }

  return {
    flee,
    step(dt) {
      time += dt;
      fear = Math.max(fear - dt, 0);
      if (Math.hypot(car.x - at.x, car.z - at.z) < SHY) flee();
      if (!fear) goal.copy(home);
      const dx = goal.x - at.x, dz = goal.z - at.z, left = Math.hypot(dx, dz), step = Math.min(fear ? FAST : SLOW, left * 3) * dt, walks = left > .03;
      if (walks) { at.x += dx / left * step; at.z += dz / left * step; ran += step; }
      yaw += wrap((walks ? Math.atan2(-dx, -dz) : front) - yaw) * (1 - Math.exp(-7 * dt));
      stirs += (Math.min(left / .3, 1) * (fear ? 1 : .5) - stirs) * (1 - Math.exp(-12 * dt));
      const sways = stirs * Math.sin(ran * STRIDE);
      pose(hen, at.x, ground.height(at.x, at.z) + lifted + Math.abs(sways) * stirs * .08, at.z, yaw, 0, sways * .12);
      const pecks = !calm && !walks && time % 4.2 < 1.5 && time % .5 < .22;                      // three times, then it looks up
      head.turn('x', neck.step(dt, pecks ? PECK : 0));
    },
    reset() {
      fear = 0;
      yaw = front;
      neck.set(0);
      head.turn('x', 0);
      pose(hen, home.x, home.y, home.z, front);
    },
  };
}
