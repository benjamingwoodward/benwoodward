// A circling harbor flock, a solitary red-tailed hawk and the city pigeons.
// Each bird has its own body, two shoulders and two wrists. The hand of the
// wing trails the shoulder on a downstroke and folds back on the return.
import { rig, tau, amber, shine } from './currents-rig.js';
const { cos, sin, atan2, hypot } = Math;

const kinds = {
  gull: {
    back: 0xb4c6d9,
    chin: 0xfffefa,
    neck: 0xfffefa,
    wing: 0xcedbe1,
    tips: 0x283248,
    tail: 0xf6faf8,
    span: 1.56,
    breadth: 1,
    rate: 2.7,
    glide: 0.71,
    count: 5,
  },
  hawk: {
    back: 0x6e422c,
    chin: 0xf2c588,
    neck: 0x7e4d31,
    wing: 0x854531,
    tips: 0x352639,
    tail: 0xb34d2b,
    span: 2.23,
    breadth: 1.49,
    rate: 2.28,
    glide: 0.95,
    count: 1,
  },
  pigeon: {
    back: 0x5b6388,
    chin: shine(0xafa5c8, 0.08),
    neck: 0x197779,
    wing: shine(0xb1acc6, 0.1),
    tips: 0x302b56,
    tail: 0x564976,
    span: 0.86,
    breadth: 1.33,
    rate: 4.3,
    glide: 0.32,
    count: 6,
  },
};

function bird(b, kind, index) {
  const p = kinds[kind],
    hawk = kind === 'hawk';
  const shoulders = [],
    wrists = [];
  const body = b.hinge([0, 0, 0], () => {
    const rings = [
      [-0.183, 0.041, 0.039],
      [-0.13, 0.016, 0.067],
      [-0.048, 0, 0.083],
      [0.075, 0.001, 0.071],
      [0.209, 0.021, 0.032],
    ];
    b.skin(
      rings.map(([z, y, r]) => Array.from({ length: 9 }, (_, j) => [cos((j * tau) / 9) * r, y + sin((j * tau) / 9) * r, z])),
      (i, j) => (i === 0 ? p.neck : j < 4 ? p.back : p.chin),
    );
    b.oval([0, 0.054, -0.181], [0.051, 0.055, 0.067], p.neck, 8, 4);
    b.rod([0, 0.047, -0.223], [0, 0.029, -0.293], 0.022, amber, 6, 0.005);
    for (const side of [-1, 1]) {
      b.oval([0.042 * side, 0.063, -0.206], [0.011, 0.011, 0.011], 0x23172b, 5, 3);
      for (let i = 0; i < 4; i++) {
        const x = i * side * 0.021;
        b.face(
          i === 3 ? p.tips : p.tail,
          [0, 0.011, 0.124],
          [x, 0.023, 0.178],
          [x * 1.62, 0.01, 0.322 - 0.002 * i],
          [x * 1.43 - side * 0.032, 0.006, 0.332],
        );
      }
      const wing = (x) => side * x * p.span * 0.5;
      const feather = (x, y, z) => [wing(x), y, p.breadth * z];
      const section = (x, y, start, end) => [feather(x, y, start), feather(x, y + 0.023, start * 0.5 + end * 0.5), feather(x, y, end)];
      shoulders.push(
        b.hinge([side * 0.045, 0.034, -0.014], () => {
          b.skin(
            [section(0.039, 0.035, -0.114, 0.12), section(0.27, 0.079, -0.106, 0.124), section(0.51, 0.083, -0.127, 0.064)],
            p.wing,
            false,
          );
          for (let j = 0; j < 7; j++) {
            const x = 0.085 + j * 0.061;
            const edge = 0.16 - 0.13 * x;
            b.face(
              j % 4 === 0 ? p.back : p.wing,
              feather(x, 0.045 + x * 0.056, 0.012),
              feather(x + 0.075, 0.055 + x * 0.056, 0.02),
              feather(x + 0.035, 0.036 + x * 0.052, edge),
              feather(x - 0.037, 0.033 + x * 0.055, edge),
            );
          }
          wrists.push(
            b.hinge([wing(0.51), 0.083, -0.035], () => {
              b.skin(
                [section(0.51, 0.083, -0.127, 0.064), section(0.73, 0.036, -0.077, 0.088), section(0.88, 0.016, -0.016, 0.08)],
                (j) => (j === 0 ? p.wing : p.tips),
                false,
              );
              for (let i = 0; i < 7; i++) {
                const q = i / 6;
                const x = 0.53 + 0.297 * q,
                  y = 0.077 - q * 0.063;
                const length = 0.69 + 0.31 * q;
                const tip = 0.15 - 0.097 * q + (hawk ? 0.029 * sin(i * 3) : 0);
                b.face(
                  i > 2 || hawk ? p.tips : p.wing,
                  feather(x, y, 0.012),
                  feather(x + 0.048, y, -0.024),
                  feather(length, y * 0.29 - q * 0.042, tip - 0.017),
                  feather(length - 0.035, y * 0.29 - q * 0.042, tip + 0.013),
                );
              }
            }),
          );
        }),
      );
    }
  });
  return (t, x, y, z, heading, pitch, bank) => {
    const phase = t * p.rate * tau * (1 + 0.014 * sin(index * 45)) + index * 4.31;
    const effort = Math.min(1, Math.max(0, (cos(t * 1.06 + index * 0.81) + 0.98 - 2 * p.glide) * 4.5));
    const flap = sin(phase) * effort;
    const size = hawk ? 1.31 : 1.05 + 0.15 * cos(index * 3.53);
    body(heading, pitch, bank, x, y - 0.034 * flap, z, size);
    for (let j = 0; j < 2; j++) {
      const sign = j === 0 ? -1 : 1;
      shoulders[j](0, 0, sign * (0.036 + 0.59 * flap + 0.066 * sin(t * 1.47 + index)) + bank * 0.05);
      wrists[j](-sign * effort * (0.14 - 0.09 * sin(phase)), 0, sign * (0.055 + effort * (0.55 * sin(phase - 0.81) - 0.14)));
    }
  };
}

export function flock(kit, kind, [x, y, z], rx, rz, rate, up = 1.56) {
  const b = rig(kit, kind + ' in flight', true);
  const birds = Array.from({ length: kinds[kind].count }, (_, i) => bird(b, kind, i));
  const gap = kind === 'pigeon' ? 0.61 : 1;
  const journey = (t, n) => {
    const i = n ? Math.ceil(n / 2) * (n % 2 ? 1 : -1) : 0;
    const a = t * rate - Math.abs(i) * 0.151;
    const q = 1 + 0.041 * sin(2 * a + i);
    return [
      (rx + i * gap * 1.45) * cos(a) * q,
      up * sin(a * 2 - 0.6) + i * 0.56 + 0.27 * sin(t * 1.62 + i),
      (rz + i * gap * 1.17) * sin(a) * q,
    ];
  };
  return b.finish(Math.max(rx, rz) + 8, kind === 'pigeon' ? 76 : 104, (t) => {
    b.place(x, y, z);
    for (let i = 0; i < birds.length; i++) {
      const [u, v, w] = journey(t, i),
        [a, h, c] = journey(t + 0.05, i),
        [m, k, n] = journey(t - 0.05, i);
      const dx = a - m,
        dz = c - n;
      const pitch = atan2(h - k, hypot(dx, dz));
      // Transverse acceleration is balanced by the lift on the banked wings.
      const lateral = ((a - 2 * u + m) * -dz + (c - 2 * w + n) * dx) / hypot(dx, dz) / 0.0025;
      // The flock lifts over the top of the mast before the glide to shore.
      const rise = kind === 'gull' ? 3.8 * Math.max(0, 1 - hypot(x + u + 48, z + w + 157) / 8.5) : 0;
      birds[i](t, u, v + rise, w, atan2(-dx, -dz), 0.8 * pitch, -0.87 * Math.atan(lateral / 9.81));
    }
  });
}
