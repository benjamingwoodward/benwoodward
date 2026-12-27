// What several things along a street need: light that runs along a wire, things that a car can knock over, and a tumbleweed.
import * as T from 'three';
import { makeSpring } from './motion.js';

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

/** A wire from post to post. points: where it hangs. sag: how far each piece of it hangs through in the middle, in meters. Returns { length, at(d, out) }, the point after d meters. */
export function makeWire(points, sag) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + points[i].distanceTo(points[i - 1]));
  return {
    length: far.at(-1),
    at(d, out) {
      let i = 1;
      while (i < points.length - 1 && far[i] < d) i++;
      const u = clamp((d - far[i - 1]) / (far[i] - far[i - 1] || 1));
      out.lerpVectors(points[i - 1], points[i], u).y -= 4 * (Array.isArray(sag) ? sag[i - 1] : sag) * u * (1 - u);
      return out;
    },
  };
}

const HALF = 1.15, LONG = 2.55, LIES = 4, FREE = 3.4;          // meters: half the car, with a hand's width around it. Seconds until something stands up again, and how far away the car has to be by then
/**
 * Light things that stand in the ground: a mailbox, a sign. If the car drives into one, it tips over, and a while later it gets up again, as if nothing had happened.
 * thing: a three.js object that stands at its own origin. most: how far it tips, in radians. falls(thing): it has been hit
 */
export function makeTippers({ car, calm, falls }) {
  const all = [], axis = new T.Vector3(), turn = new T.Quaternion();
  return {
    add(thing, { most = 1.2, wide = .3 } = {}) { all.push({ thing, most, wide, rest: thing.quaternion.clone(), spring: makeSpring({ period: .55, calm: .34 }), down: 0, away: 0 }); },
    tick(dt) {
      const ahead = { x: -Math.sin(car.yaw), z: -Math.cos(car.yaw) };
      for (const one of all) {
        const { thing: { position: p, visible, quaternion }, spring } = one, x = p.x - car.x, z = p.z - car.z, along = x * ahead.x + z * ahead.z, side = -x * ahead.z + z * ahead.x, hits = visible && Math.abs(side) < HALF + one.wide && Math.abs(along) < LONG + one.wide && Math.abs(car.y - p.y) < 2;
        if (hits && !one.down) {                       // it falls away from the car: forward if that comes with its nose, else to its side
          const nose = Math.abs(along) > LONG - .6, way = (car.speed ?? 0) < 0 ? -1 : 1, dx = nose ? ahead.x * way : -ahead.z * Math.sign(side || 1), dz = nose ? ahead.z * way : ahead.x * Math.sign(side || 1);
          one.away = Math.atan2(dz, dx);
          falls?.(one.thing, Math.abs(car.speed ?? 0));
        }
        if (hits) one.down = LIES; else if (one.down) one.down = Math.max(one.down - dt, Math.hypot(x, z) < FREE ? .01 : 0);
        const tilt = calm ? (one.down ? one.most : 0) : spring.step(dt, one.down ? one.most : 0);
        if (!one.down && Math.abs(tilt) < 1e-3 && Math.abs(spring.speed) < 1e-2) { if (one.moved) { quaternion.copy(one.rest); one.moved = false; } continue; }
        one.moved = true;
        axis.set(Math.sin(one.away), 0, -Math.cos(one.away));                                        // around this axis the top goes toward `away`
        quaternion.copy(turn.setFromAxisAngle(axis, Math.min(tilt, 1.45))).multiply(one.rest);
      }
    },
  };
}

const HEAVY = 6.5, DRAG = .5, R = .5;                   // meters per second squared, how soon it comes to rest, and its radius
/**
 * A tumbleweed. thing: a copy of the model. field: { x: [from, to], z: [from, to] }, the open ground where it may roll. The wind blows toward positive x, in gusts. Whoever drives into it takes it along.
 * bounces(p, speed): it has come down on the ground
 */
export function makeWeed({ thing, car, ground, field, calm, bounces }) {
  const at = new T.Vector3(field.x[0] + .42 * (field.x[1] - field.x[0]), 0, (field.z[0] + field.z[1]) / 2 - 1), v = new T.Vector3(), axis = new T.Vector3(), step = new T.Quaternion();
  let time = 0, gust = 0;
  const floor = () => ground.height(at.x, at.z) + R * .86;
  at.y = floor(); thing.visible = true; thing.position.copy(at);
  return {
    at,
    /** A gust of wind, so many meters per second. */
    blow(fast) { gust = Math.max(gust, fast); },
    tick(dt) {
      if (calm) return;
      time += dt; gust = Math.max(0, gust - 1.3 * dt);
      const wind = gust + 1.7 * Math.max(0, Math.sin(time * .31) + .35 * Math.sin(time * .83)), low = at.y <= floor() + .02;
      v.x += (wind - v.x) * .9 * dt; v.z += (.35 * Math.sin(time * .57) - v.z) * .5 * dt;
      if (low) { const slows = Math.exp(-DRAG * dt); v.x *= slows; v.z *= slows; }
      const x = at.x - car.x, z = at.z - car.z, ax = -Math.sin(car.yaw), az = -Math.cos(car.yaw), along = x * ax + z * az, side = -x * az + z * ax;
      if (Math.abs(along) < LONG + R && Math.abs(side) < HALF + R && at.y < car.y + 2.2) {               // the car pushes it out of the way, and it flies a little
        const push = Math.max(Math.abs(car.speed ?? 0) * 1.15, 1.2), nose = Math.abs(along) / LONG > Math.abs(side) / HALF, sign = Math.sign(nose ? along : side) || 1, nx = nose ? ax * sign : -az * sign, nz = nose ? az * sign : ax * sign, out = nose ? LONG + R - Math.abs(along) : HALF + R - Math.abs(side);
        at.x += nx * out; at.z += nz * out; v.x = nx * push + ax * (car.speed ?? 0) * .3; v.z = nz * push + az * (car.speed ?? 0) * .3; v.y = Math.min(1.2 + push * .28, 4.5);
      }
      v.y -= HEAVY * dt;
      at.addScaledVector(v, dt);
      if (at.z < field.z[0]) { at.z = field.z[0]; v.z = Math.abs(v.z) * .4; } else if (at.z > field.z[1]) { at.z = field.z[1]; v.z = -Math.abs(v.z) * .4; }
      if (at.x > field.x[1]) { at.x = field.x[0]; v.set(0, 0, 0); } else if (at.x < field.x[0]) { at.x = field.x[0]; v.x = Math.abs(v.x) * .4; }
      const ends = clamp(Math.min(at.x - field.x[0], field.x[1] - at.x) / 2.5);                       // it comes out of the dust at one end, and goes into it at the other
      const rests = floor();
      if (at.y < rests) { const fast = -v.y; at.y = rests; v.y = fast > .7 ? fast * .52 : Math.hypot(v.x, v.z) > 1.6 ? .9 : 0; if (fast > 1) bounces?.(at, fast); }
      const fast = Math.hypot(v.x, v.z);
      if (fast > .02) thing.quaternion.premultiply(step.setFromAxisAngle(axis.set(v.z / fast, 0, -v.x / fast), Math.min(fast * dt / R, 1)));
      thing.position.copy(at); thing.scale.setScalar(.15 + .85 * ends); thing.visible = ends > .02;
    },
  };
}
