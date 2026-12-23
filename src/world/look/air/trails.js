// What the car throws up: snow, dust, sand, grass and water from its wheels, leaves that dance behind it, its breath in the cold, and what comes down when it bumps into something.
import { COLORS, DENSE } from './spray.js';

/** For each surface. from: the speed at which it begins, in m/s. rate: strokes for every meter a wheel rolls. slide: for every meter it slides. */
const SURFACES = {
  snow: { kind: 'powder', from: 1.5, rate: 1.5, slide: 5 }, deepsnow: { kind: 'powder', from: .8, rate: 3, slide: 6 }, ice: { kind: 'powder', from: 3, rate: .4, slide: 3 },
  sand: { kind: 'sand', from: 1.5, rate: 2.4, slide: 5 }, grass: { kind: 'grass', from: 3, rate: .7, slide: 4 }, water: { kind: 'water', from: .8, rate: 4, slide: 4 },
  dirt: { kind: 'dust', from: 3, rate: .9, slide: 3 }, rock: { kind: 'dust', from: 4, rate: .3, slide: 1.5 }, wood: { kind: 'dust', from: 99, rate: 0, slide: .5 },
  asphalt: { kind: 'dust', from: 99, rate: 0, slide: 2.4, colors: COLORS.rubber }, cobble: { kind: 'dust', from: 99, rate: 0, slide: 1.8, colors: COLORS.rubber },
};
const PIPE = [.47, .42, 2.19], COLD = [196, 384];      // where the exhaust is on the car (right, up, back), and between which road meters breath can be seen
const WET = .05;                                       // from here on the car is in the water, see drive.js
const FOAM = { kind: 'powder', colors: COLORS.water };
const WINTER = -14;                                    // west of here lies snow on trees and roofs, see trees/planting.js
const ROOF = 2.2, EAVES = 3.4, REST = 2;               // what is higher than this is a house, and its snow slides off this high above the car, both in meters. Seconds until more can come down

const { random, cos, sin, abs, hypot, max, min } = Math, any = list => list[random() * list.length | 0];

/** Where the car touches a solid: the point of it that is closest to the middle of the car, [x, z]. */
function touch(car, { x, z, ux, uz, half, radius }) {
  const dx = car.x - x, dz = car.z - z, l = hypot(dx, dz) || 1;
  if (radius) return [x + dx / l * radius, z + dz / l * radius];
  const a = max(min(dx * ux + dz * uz, half[0]), -half[0]), b = max(min(dz * ux - dx * uz, half[1]), -half[1]);
  return [x + a * ux - b * uz, z + a * uz + b * ux];
}

/** spray: see spray.js */
export function makeTrails({ U }, spray) {
  const owed = [0, 0, 0, 0], colorsOf = ({ kind, colors = COLORS[kind] }) => colors;                  // owed: parts of strokes that each wheel still has to throw
  let dense = 1, leaves = 0, breath = 0, rest = 0, still = false;            // rest: seconds until something can come down again. still: for visitors who prefer less motion
  let nx = 0, nz = -1;                                 // where the car looks

  /** One stroke from a wheel. aside: how fast it flies to the right, back: and how fast to the rear, in m/s. */
  const kick = (car, wheel, how, aside, back, up) => spray.put(how.kind, wheel.x + (random() - .5) * .24, wheel.ground + .09, wheel.z + (random() - .5) * .24,
    car.vx * .25 - nz * aside - nx * back, up, car.vz * .25 + nx * aside - nz * back, any(colorsOf(how)));
  /** All wheels throw something outward at once, so the car comes down between two fans. */
  const fan = (car, how, count, out, up) => car.wheels.forEach((wheel, i) => {
    for (let k = 0; k < count * dense; k++) kick(car, wheel, how, (i & 1 ? 1 : -1) * out * (.4 + .8 * random()), out * (random() - .4) * .6, up * (.35 + .9 * random()));
  });

  const fromWheels = (car, dt) => {
    const speed = abs(car.speed), locked = car.brake > .9 && speed > 5 ? speed * .35 : 0, slip = max(abs(car.slip) - .6, 0) + locked;
    for (let i = 0; i < 4; i++) {
      const wheel = car.wheels[i], how = car.wet > WET ? SURFACES.water : SURFACES[wheel.surface];
      if (!how || wheel.load < .05) continue;
      owed[i] += (max(speed - how.from, 0) * how.rate + (i > 1 ? slip : slip * .4) * how.slide) * dt * dense * (i > 1 ? 1 : .5);
      for (; owed[i] >= 1; owed[i]--) {
        kick(car, wheel, how, (i & 1 ? 1 : -1) * (.25 + random() * .9) + car.slip * .35, speed * (.05 + .22 * random()), (.35 + random()) * (.5 + min(speed * .16 + slip * .12, 2)));
      }
    }
  };
  /** What lies on the ground dances behind the car. */
  const stir = (car, dt) => {
    const petals = U.uPetals.value > U.uLeaves.value, loose = max(U.uLeaves.value, U.uPetals.value);
    leaves += loose > .15 && car.speed > 2.5 ? car.speed * loose * 1.6 * dt * dense : 0;
    for (; leaves >= 1; leaves--) {
      const aside = (random() - .5) * 2.6, push = aside * .8;
      spray.put('leaf', car.x - nx * 2.3 - nz * aside, car.y + .1, car.z - nz * 2.3 + nx * aside, car.vx * .45 - nz * push, .8 + random() * 1.6, car.vz * .45 + nx * push, any(petals ? COLORS.petal : COLORS.leaf));
    }
  };
  const breathe = (car, dt) => {
    const [right, up, back] = PIPE;
    breath += (7 + 5 * car.throttle) * dt * dense;
    for (; breath >= 1; breath--) {
      const v = .5 + 1.2 * car.throttle + random() * .3;
      spray.put('breath', car.x - nz * right - nx * back, car.y + up, car.z + nx * right - nz * back, car.vx * .5 - nx * v, .12 + random() * .2, car.vz * .5 - nz * v, any(COLORS.breath));
    }
  };

  /** A tree lets go of what it carries: snow in winter, else some leaves or petals. */
  const shaken = ({ at: [x, y, z], h }, winter) => {
    const petals = U.uPetals.value > U.uLeaves.value, colors = winter ? COLORS.powder : petals ? COLORS.petal : COLORS.leaf;
    for (const share of [.35, .5, .65]) spray.burst(winter ? 'powder' : 'leaf', winter ? 12 : 7, { x, y: y + h * share, z }, { wide: 1.9 - 1.6 * share, out: .5, up: winter ? -.3 : .4, colors });
  };

  return {
    follow({ drive }) {
      const { car } = drive;
      drive.on('land', speed => {
        if (!still) fan(car, SURFACES[car.wet > WET ? 'water' : car.surface] ?? SURFACES.dirt, 2 + speed * 1.6, 1 + speed * .3, .4 + speed * .16);
      });
      drive.on('splash', hard => {
        if (still) return;
        fan(car, FOAM, 3 + 6 * hard, 1.2 + 2 * hard, .3 + .7 * hard);
        fan(car, SURFACES.water, 6 + 14 * hard, 1.6 + 2.8 * hard, 1.8 + 2.8 * hard);
      });
      drive.on('prop', ({ kind, cx, cy, cz }, speed) => {
        if (kind !== 'snowball' || speed < .8) return;
        spray.burst('powder', 8 + 3 * speed, { x: cx, y: cy, z: cz }, { wide: .3, out: .8 + .3 * speed, up: 1 + .3 * speed, vx: car.vx * .3, vz: car.vz * .3 });
      });
      drive.on('hit', (speed, solid) => {
        const winter = car.x < WINTER, hard = min(speed / 8, 1), [x, z] = solid.at ? touch(car, solid) : [car.x - sin(car.yaw) * 2.2, car.z - cos(car.yaw) * 2.2];
        spray.burst(winter ? 'powder' : 'dust', 3 + 9 * hard, { x, y: car.y + .6, z }, { wide: .3, out: .8 + 1.2 * hard, up: .7 + hard });
        if (rest > 0 || speed < 1.2) return;
        if (solid.crown) shaken(solid, winter); else if (winter && solid.top > car.y + ROOF) {
          spray.burst('powder', 34, { x, y: min(solid.top, car.y + EAVES), z }, { wide: 1.5, out: .6, up: -.4 });
        } else return;
        rest = REST;
      });
    },
    quality(level) { dense = DENSE[level]; },
    update({ car, calm, s, dt }) {
      rest -= dt;
      still = calm;
      if (!car || calm || car.carried) return;
      nx = -sin(car.yaw);
      nz = -cos(car.yaw);
      if (car.air < .1) { fromWheels(car, dt); stir(car, dt); }
      if (s > COLD[0] && s < COLD[1]) breathe(car, dt);
    },
  };
}
