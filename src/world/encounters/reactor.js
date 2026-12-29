// The project as Ben pictured it. A seaside power station, on the scale
// of a whole district, below the last bend of the workshop road.
import { block, lit, metal, pair, plaster, SKYLINE, stone, vary } from '../streets/kit.js';
import { nameplate } from '../streets/houses.js';
import { brass, iron, paper, steel } from '../streets/goods.js';
import { reactor } from '../glances.js';
import { steam } from './steam.js';

const tau = Math.PI * 2;
const enamel = 0x426175,
  deep = 0x1c2b3a,
  chalk = 0xd9d7ca,
  oxide = 0xb44730;
const copper = metal(0x956247),
  safety = 0xe5a334,
  rust = 0x8a4736;
const amber = lit(0xffc575, 0.6);

// Repeated bays around a drum, with local +z facing out.
function radial(k, count, radius, draw) {
  for (let i = 0; i < count; i++) {
    const a = (i * tau) / count;
    k.at(radius * Math.sin(a), 0, radius * Math.cos(a), a, () => draw(i));
  }
}

function quay(k) {
  const { box, beam, pole } = k;
  // Stepped breakwater, with a lower course of salt-darkened blocks.
  box(0, -4.45, -3, 55, 8.7, 32, stone(0x685b59));
  box(0, -0.26, -3, 55.5, 0.52, 32.45, stone(0x797d80));
  for (const side of pair) {
    box(side * 26.9, -4.81, -3, 4.3, 8.65, 27.4, stone(0x6e6760));
    box(side * 26.9, -0.455, -3, 4.48, 0.26, 27.66, 0xb5a080);
    for (let j = 0; j < 17; j++) {
      const x = (j - 8) * 3.24;
      box(x, -1.98, -3 + 16.22 * side, 3.14, 3.34, 0.59, stone(j % 3 ? 0x826d5a : 0x957b64));
      box(x, -0.37, -3 + 16.35 * side, 3.22, 0.44, 0.75, 0xcbb599);
      if (side > 0 && (x < -5 || x > 1)) {
        box(x, 0.18, 13.05, 3.23, 0.39, 0.35, deep);
        pole(x, 0.63, 13.05, 0.075, 1.18, iron);
        if (!(j % 3)) pole(x, 1.31, 13.05, 0.129, 0.26, amber);
      }
    }
    for (let j = 0; j < 24; j++) {
      const x = (j - 11.5) * 2.55;
      const r = 1.5 + k.random();
      k.ball(x, -4, -3 + side * (16.7 + k.random()), r, r * 0.75, 1.69, vary(0x655d60, 0.7 + k.random() * 0.6), 0.6, j);
    }
  }
  // Tarred timber fenders, a dark tidemark and two ladders down to the rocks.
  box(0, -3.63, 13.27, 55, 1.28, 0.54, 0x394a4b);
  for (const x of [-25.92, -16.2, -6.48, 3.24, 12.96, 22.68]) {
    box(x, -1.94, 13.73, 0.56, 3.79, 0.51, 0x483936);
    for (const y of [-0.84, -2.24]) box(x, y, 13.73, 0.62, 0.17, 0.58, iron);
    box(x, -0.09, 13.73, 0.61, 0.24, 0.57, 0xe5bb71);
  }
  for (const x of [-11.34, 17.82]) {
    for (const s of pair) pole(x + s * 0.35, -1.27, 13.89, 0.064, 3.73, safety);
    for (let i = 0; i < 9; i++) box(x, 0.21 - i * 0.36, 13.89, 0.7, 0.08, 0.08, brass);
  }
  for (const [a, b] of [
    [-27, -4.8],
    [1.6, 27],
  ]) {
    for (const h of [0.75, 1.1]) box((a + b) / 2, h, 13.05, b - a, 0.065, 0.065, brass);
    for (const x of [a, b]) pole(x, 0.62, 13.05, 0.071, 1.24, enamel);
  }
  // Painted life rings on the seaward face of the rail.
  for (const x of [-20.2, 6.48]) {
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      box(
        x + 0.397 * Math.sin(a),
        0.77 - 0.397 * Math.cos(a),
        13.22,
        0.234,
        0.155,
        0.16,
        i % 3 ? 0xec5125 : paper,
        0,
        0,
        a,
      );
    }
  }

  // A short viaduct runs into the hillside, below the verge of the road.
  const edge = (z) => (z - 12) * 0.12;
  for (const side of pair) {
    const x = -1.65 + side * 1.88;
    beam([x, -0.35, 12], [x, edge(29) - 0.35, 29], 0.42, enamel, 0.62);
    for (const h of [-0.59, -0.07]) beam([x, h, 12], [x, edge(29) + h, 29], 0.53, iron, 0.11);
    for (let i = 0; i < 4; i++) {
      const z = 13 + i * 4;
      box(x, edge(z) / 2 - 2.4, z, 0.58, 4.86 + edge(z), 0.81, stone(0xb8a487));
      box(x, edge(z) - 0.76, z, 0.82, 0.32, 1.23, stone(0xc2ae8f));
      if (i % 2 === 0) {
        pole(x, edge(z) + 0.62, z, 0.096, 1.24, deep);
        pole(x, edge(z) + 1.32, z, 0.14, 0.29, amber);
        pole(x, edge(z) + 1.48, z, 0.16, 0.06, iron);
      }
      for (const d of pair) beam([x, edge(z) - 2.2, z], [x, edge(z) - 0.42, z + 1.64 * d], 0.19, rust);
    }
    for (let z = 13; z < 29; z += 1.5) pole(x, edge(z) + 0.44, z, 0.052, 0.95, enamel);
    beam([x, 0.45, 12], [x, edge(29) + 0.45, 29], 0.059, steel);
    beam([x, 0.88, 12], [x, edge(29) + 0.88, 29], 0.092, rust);
    box(x - 0.31 * side, edge(20.5) + 0.009, 20.5, 0.103, 0.019, 17, 0xf2cc73, -0.119);
  }
  box(-1.65, edge(20.5) - 0.15, 20.5, 3.78, 0.28, 17.18, stone(0x938e86), -0.119);
}

function tower(k, r, h, base) {
  const { round, box, beam, pole } = k;
  round('drum', 0, 1.1, 0, r * 0.945, 2.2, deep);
  round('drum', 0, 0.14, 0, r + 0.78, 0.28, stone(0x686b69));
  // Let the sun through the concrete lattice below the flared shells.
  radial(k, 16, r, (i) => {
    for (const side of pair) beam([side * r * 0.141, 0.02, 0.48], [0, 3.28, -0.21], 0.32, chalk, 0.38);
    box(0, 2.64, 0.03, 0.83, 0.37, 0.52, 0x9b9b90);
    if (i % 2) {
      box(0, 2.5, 0.34, 0.63, 0.27, 0.2, iron);
      box(0, 2.45, 0.46, 0.47, 0.13, 0.09, amber);
      k.gleam(0, 2.45, 0.53, 0.82);
    }
  });
  round('cooling', 0, 2.8, 0, r, h, plaster(base));
  round('drum', 0, 2.82, 0, r * 1.014, 0.45, enamel);
  round('drum', 0, 3.1, 0, r * 1.001, 0.17, rust);
  const top = h + 2.8;
  // Follow the flat faces between the 24 meridians of the cooling lathe.
  // Both the rain marks and the ladder turn in with the waist of the shell.
  const half = tau / 48;
  const skin = [
    [0, 1],
    [0.15, 0.835],
    [0.3, 0.704],
    [0.48, 0.609],
    [0.64, 0.551],
    [0.74, 0.542],
    [0.84, 0.552],
    [0.94, 0.59],
    [1, 0.626],
  ];
  k.at(0, 0, 0, half, () =>
    radial(k, 24, 0, (i) => {
      const run = 0.5 + 0.5 * Math.sin(i * 17.1 + h);
      const ladder = i === (r > 7 ? 20 : 1);
      for (let j = 1; j < skin.length; j++) {
        const [a, ra] = skin[j - 1],
          [b, rb] = skin[j];
        const face = (t) => r * Math.cos(half) * (ra + ((rb - ra) * (t - a)) / (b - a));
        const height = (t) => 2.8 + t * h;
        // Broken trails of lime and soot under the painted lip, with a
        // second, paler tide of salt creeping up from the exposed feet.
        const mark = (x, low, high, width, tint) => {
          const u = Math.max(a, low),
            v = Math.min(b, high);
          if (v <= u) return;
          const color = vary(base, tint * (0.923 + 0.09 * (u + v)));
          beam([x, height(u), face(u) + 0.009], [x, height(v), face(v) + 0.009], width, color, 0.019);
        };
        const lip = 1 - 2.68 / h;
        mark(-0.15, lip - 0.055 - run * 0.29, lip, 0.11 + 0.22 * run, 0.89);
        mark(0.08, lip - 0.025 - run * 0.14, lip, 0.075, 0.79);
        mark(0.19, 0.014, 0.05 + (1 - run) * 0.31, 0.13 + run * 0.19, i % 3 ? 1.08 : 0.88);
        if (!(i % 2)) mark(-0.34, 0.014, lip, 0.047, 0.8);
        if (!ladder) continue;
        for (const side of pair) {
          const x = side * 0.25;
          beam([x, height(a), face(a) + 0.36], [x, height(b), face(b) + 0.36], 0.072, iron);
        }
        const steps = Math.round(((b - a) * h) / 0.37);
        for (let n = 0; n < steps; n++) {
          const t = a + ((n + 0.5) * (b - a)) / steps;
          box(0, height(t), face(t) + 0.36, 0.51, 0.049, 0.055, steel);
        }
        if (j % 2 === 0) {
          const y = height(b),
            z = face(b);
          box(0, y, z + 0.45, 1.38, 0.12, 0.96, deep);
          for (const side of pair) box(side * 0.63, y + 0.38, z + 0.89, 0.055, 0.76, 0.055, iron);
          box(0, y + 0.76, z + 0.89, 1.32, 0.062, 0.062, safety);
          box(0, y - 0.08, z + 0.93, 0.36, 0.098, 0.066, amber);
        }
      }
    }),
  );
  for (const [offset, width, radius, color] of [
    [-2.34, 0.69, 0.593, oxide],
    [-1.45, 1.15, 0.61, chalk],
    [-0.61, 1.06, 0.636, oxide],
    [0.06, 0.27, 0.655, deep],
  ])
    round('drum', 0, top + offset, 0, r * radius, width, color);
  radial(k, 24, r * 0.64, (i) => {
    const reach = r * 0.64 * Math.tan(half);
    box(0, top + 0.56, 0, 2 * reach + 0.02, 0.052, 0.052, brass);
    box(reach, top + 0.37, 0, 0.048, 0.41, 0.048, iron);
    if (!(i % 6)) {
      pole(0, top + 0.34, 0, 0.078, 0.54, iron);
      pole(0, top + 0.705, 0, 0.14, 0.24, lit(0xff4b26, 0.96));
    }
  });
  return { rim: k.point(0, top, 0), radius: r };
}

// A painted trefoil and a small unit marking on the curved concrete face.
function emblem(k, x, y, z) {
  const black = 0x101921;
  const disc = (depth, r, color) => k.pole(x, y, z + depth, r, 0.086, color, Math.PI / 2);
  disc(0, 1.71, black);
  disc(0.061, 1.59, lit(0xffbe2b, 0.17));
  for (let i = 0; i < 3; i++) {
    for (let j = -4; j <= 4; j++) {
      const a = (i * tau) / 3 + j * 0.112;
      k.box(x + 0.81 * Math.sin(a), y - 0.81 * Math.cos(a), z + 0.113 + j * 0.003, 0.15, 0.88, 0.046, black, 0, 0, a);
    }
  }
  disc(0.117, 0.245, black);
}

function railing(k, a, b, y, z) {
  const count = Math.ceil((b - a) / 1.62);
  for (let i = 0; i <= count; i++) k.box(a + (i * (b - a)) / count, y + 0.47, z, 0.049, 0.95, 0.049, iron);
  for (const h of [0.44, 0.91]) k.box((a + b) / 2, y + h, z, b - a, 0.056, 0.053, safety);
}

function containment(k) {
  const { round, box, pole, beam } = k;
  const band = (y, radius, h, color) => round('drum', 0, y, 0, radius, h, color);
  // Cast concrete lifts, a steel skirt and a pale, continuous domed roof.
  const lifts = [0x777b7d, 0x919798, 0xc6c6ba, 0xd2d2c6, 0xdad7c9, 0xd6d3c6, 0xe1ded0, 0xeee7d3];
  lifts.forEach((color, i) => band(1 + i * 2, 7.9, 1.963, plaster(color)));
  band(8, 7.87, 16, 0x716e69);
  band(0.45, 8.26, 0.89, stone(0x565963));
  band(0.94, 8.27, 0.13, steel);
  band(3.83, 7.995, 0.21, rust);
  band(4.02, 8.01, 0.13, chalk);
  band(12.89, 7.943, 0.45, deep);
  band(13.45, 7.949, 0.69, oxide);
  band(14.09, 7.95, 0.21, oxide);
  band(15.85, 8.12, 0.34, steel);
  round('dome', 0, 16, 0, 7.9, 7.12, plaster(0xebe7d9));
  // The folded seams follow the roof's nine latitude strips, stopping at the cap.
  const fold = (a) => [0, 16 + 7.15 * Math.sin(a), 7.93 * Math.cos(a)];
  k.at(0, 0, 0, tau / 24, () =>
    radial(k, 12, 0, () => {
      for (let j = 0; j < 8; j++) beam(fold((j * tau) / 36), fold(((j + 1) * tau) / 36), 0.075, 0xbcbeb9);
    }),
  );
  band(16.12, 8.06, 0.15, chalk);
  band(17.22, 7.865, 0.105, 0xb7b9b4);
  // Narrow seams, rain streaks and the ring walk under the dome.
  radial(k, 24, 7.9, (i) => {
    box(0, 6.79, 0, 0.048, 11.48, 0.055, 0xb3b1a7);
    k.at(0, 0, 0, tau / 48, () => {
      const d = 0.34 + k.random() * 1.48;
      box(0.16 + k.random() * 0.67, 12.66 - d / 2, 0.032, 0.09 + k.random() * 0.146, d, 0.034, 0xb7b5ac);
    });
    box(0, 14.49, 0.41, 2.32, i % 2 ? 0.138 : 0.164, 0.98, iron);
    box(0, 14.97, 0.87, 0.065, 0.94, 0.065, deep);
    for (const y of [14.94, 15.41]) box(0, y, 0.87, 2.315, 0.056, 0.052, safety);
    beam([0, 13.56, 0.03], [0, 14.43, 0.82], 0.084, iron);
    if (i % 4 === 2) {
      box(0, 14.35, 0.75, 0.58, 0.17, 0.42, deep);
      box(0, 14.24, 0.77, 0.42, 0.095, 0.29, amber);
    }
  });
  // An enamel unit marker mounted clear of the curved wall.
  box(0, 9.13, 7.85, 3.96, 6.19, 0.43, enamel);
  box(0, 9.13, 8.083, 3.77, 6.01, 0.068, 0x233849);
  for (const side of pair) {
    for (const y of [6.29, 11.97]) box(1.72 * side, y, 8.133, 0.115, 0.115, 0.06, steel);
    box(1.49 * side, 7.35, 8.14, 0.39, 0.112, 0.067, safety);
  }
  emblem(k, 0, 10.17, 8.15);
  nameplate(k, '01', 0, 7.35, 8.152, 1.24, paper, false);
  band(23.08, 1.57, 0.28, steel);
  band(23.23, 1.24, 0.12, oxide);
  band(23.46, 0.89, 0.51, iron);
  pole(0, 24.03, 0, 0.092, 1.55, iron);
  pole(0, 24.79, 0, 0.184, 0.33, lit(0xff5120));
  for (const side of pair) {
    k.at(0, 0, 0, side * 0.79, () => {
      for (let j = 0; j < 3; j++) {
        const x = 0.53 * (j - 1);
        pole(x, 6.29, 8.01, 0.147, 12.36, j === 1 ? oxide : steel);
        for (const h of [3.21, 7.81, 10.8]) pole(x, h, 8.01, 0.202, 0.12, iron);
      }
      for (const y of [4.33, 8.86, 12.27]) {
        box(0, y, 8.18, 2.22, 0.133, 1.35, deep);
        railing(k, -1.1, 1.1, y, 8.78);
        for (const s of pair) beam([s * 0.92, y - 0.79, 7.82], [s * 0.92, y - 0.065, 8.73], 0.089, iron);
      }
    });
  }
  // Low shipping entrance and its weather hood.
  box(-0.4, 2.28, 7.78, 7.58, 4.56, 2.48, 0x526e78);
  box(-0.4, 4.57, 8.05, 7.93, 0.28, 3.05, deep);
  box(-0.4, 4.77, 8.05, 7.99, 0.129, 3.16, steel);
  box(-0.4, 4.56, 9.595, 7.89, 0.11, 0.055, oxide);
  box(-0.4, 1.81, 9.06, 4.46, 3.66, 0.22, deep);
  for (let i = 0; i < 11; i++) box(-0.4, 0.17 + 0.309 * i, 9.182, 4.02, 0.286, 0.039, i === 8 ? amber : steel);
  for (let i = -2; i <= 2; i++) box(-0.4 + i * 0.68, 2.65, 9.212, 0.083, 0.32, 0.041, iron);
  for (const s of pair) {
    box(-0.4 + s * 3.56, 2.19, 9.05, 0.31, 4.39, 0.38, 0x96a5aa);
    const x = -0.4 + s * 2.46;
    pole(x, 0.84, 9.51, 0.142, 1.68, safety);
    for (const y of [0.84, 1.32]) pole(x, y, 9.51, 0.149, 0.22, deep);
    for (let j = 0; j < 6; j++) box(-0.4 + s * 2.83, 2.19 + j * 0.19, 9.09, 0.76, 0.115, 0.16, iron, 0.36);
  }
  for (const x of [-3, -0.4, 2.2]) box(x, 4.37, 9.29, 0.868, 0.124, 0.31, amber);
}

function annex(k) {
  const { box, pole } = k;
  // Ribbed metal sheds with clerestory windows and a lower service wing.
  box(0, 6.11, 0, 13.54, 12.22, 14.2, 0x557785);
  box(0, 2, 0, 13.73, 4.01, 14.51, stone(0xa59986));
  const dusk = lit(0x93b0b4, 0.074);
  const honey = lit(0xffb761, 0.34);
  for (const s of pair) {
    for (let j = -6; j <= 6; j++) {
      box(j, 7.93, s * 7.14, 0.102, 7.83, 0.102, 0x8da4aa);
      box(s * 6.81, 7.93, j, 0.102, 7.83, 0.102, 0x8da4aa);
      for (const h of [5.55, 10.44]) {
        const pane = h > 6 ? (j % 3 ? amber : honey) : j === -5 || j === 2 ? honey : dusk;
        box(j, h, s * 7.232, 0.914, 1.45, 0.105, j % 4 ? pane : deep);
        box(s * 6.93, h, j, 0.107, 1.45, 0.916, j % 4 ? dusk : honey);
      }
    }
    for (const h of [5.77, 10.67]) {
      box(0, h, s * 7.303, 13.41, 0.069, 0.092, iron);
      box(s * 6.996, h, 0, 0.098, 0.069, 13.88, iron);
    }
    for (const end of pair) box(s * 6.67, 8, end * 7.034, 0.34, 8.12, 0.52, steel);
    for (const z of [-5, 0, 5]) {
      if (s < 0 && z === 0) continue;
      box(6.97 * s, 7.97, z, 0.36, 8, 0.24, enamel);
      box(7.16 * s, 7.97, z, 0.08, 8, 0.29, steel);
    }
  }
  for (const y of [4.65, 6.39, 9.58, 11.27, 12.21]) box(0, y, 0, 13.99, 0.232, 14.74, deep);
  box(0, 11.84, 0, 13.91, 0.42, 14.61, oxide);
  box(0, 11.52, 0, 13.94, 0.13, 14.67, chalk);
  box(0, 12.43, 0, 13.96, 0.23, 14.56, steel);
  box(0, 12.93, 0, 4.06, 1.02, 13.43, 0x486270);
  box(0, 13.41, 0, 4.32, 0.17, 13.59, chalk);
  for (let j = 0; j < 5; j++) {
    const z = 5.18 - 2.6 * j;
    pole(0, 13.81, z, 0.932, 0.88, iron);
    pole(0, 14.31, z, 1.05, 0.27, steel);
    pole(0, 14.47, z, 0.83, 0.09, deep);
  }
  railing(k, -6.9, 6.9, 12.49, 7.22);
  // A porcelain sign with a folded lip and the two bands of the roof fascia.
  box(0, 8.01, 7.34, 12.12, 2.85, 0.33, deep);
  box(0, 8.01, 7.53, 11.89, 2.63, 0.124, lit(0xfff3d9, 0.115));
  box(-5.44, 8.01, 7.611, 0.64, 2.6, 0.065, oxide);
  box(-4.91, 8.01, 7.611, 0.19, 2.6, 0.065, rust);
  nameplate(k, 'THORIUM', 0.53, 8.01, 7.633, 1.36, 0x142433, false);
  for (const x of [-4.45, 0, 4.45]) {
    box(x, 9.51, 7.64, 1.2, 0.16, 0.75, enamel);
    box(x, 9.398, 7.85, 0.96, 0.089, 0.22, amber);
  }
  box(1, 2.12, 8, 11.9, 4.23, 2.92, plaster(0xc1bfaf));
  box(1, 4.2, 8, 12.14, 0.23, 3.34, iron);
  box(1, 4.37, 8, 12.23, 0.135, 3.46, steel);
  box(1, 3.95, 9.478, 11.89, 0.24, 0.12, oxide);
  for (const x of [-4.72, -1.1, 2.7, 6.67]) {
    box(x, 1.99, 9.5, 0.29, 3.97, 0.31, enamel);
    box(x, 0.56, 9.51, 0.36, 1.11, 0.42, safety);
    for (const y of [0.34, 0.84]) box(x, y, 9.736, 0.351, 0.18, 0.05, iron);
  }
  for (const x of [-3, 0.8, 4.6]) {
    box(x, 1.64, 9.5, 2.91, 3.31, 0.136, deep);
    for (let i = 0; i < 7; i++) box(x, 0.25 + 0.408 * i, 9.62, 2.6, 0.386, 0.12, x === 0.8 ? oxide : 0x4a5a66);
    for (const dx of [-0.81, 0, 0.81]) box(x + dx, 2.29, 9.696, 0.63, 0.23, 0.05, dusk);
    box(x, 3.67, 9.72, 1.27, 0.16, 0.56, deep);
    box(x, 3.55, 9.77, 0.986, 0.113, 0.44, amber);
  }
  // Alternating faded paint and small steel decks on the high stack.
  pole(-2.41, 14, -9.2, 1.17, 28, 0xbab5a8);
  for (let j = 0; j < 4; j++) {
    const y = 26.66 - 4.4 * j;
    pole(-2.41, y, -9.2, 1.187, 2.22, oxide);
    pole(-2.41, y + 1.06, -9.2, 1.53, 0.147, deep);
  }
  pole(-2.41, 28.22, -9.2, 0.153, 0.49, lit(0xff562d));
  for (const x of [1.23, 3.24]) {
    pole(x, 8.65, -8.69, 0.576, 17.3, steel);
    pole(x, 17.26, -8.69, 0.667, 0.24, deep);
  }
}

// A crane, a work truck and freight give the facade a human scale.
function dock(k) {
  const { box, pole, beam } = k;
  const orange = 0xf5742b;
  k.at(-23.54, 0, 7.27, 0.33, () => {
    pole(0, 0.36, 0, 1.67, 0.71, deep);
    pole(0, 3.16, 0, 0.79, 5.1, safety);
    for (const y of [0.89, 4.95]) pole(0, y, 0, 0.97, 0.34, rust);
    pole(0, 5.28, 0, 1.19, 0.28, deep);
    box(0, 5.71, 0, 2.69, 0.66, 2.2, iron);
    box(0, 6.79, 0, 2.34, 1.75, 1.87, safety);
    box(0, 7.04, 0, 2.39, 0.88, 1.9, 0x274759);
    for (const x of [-1.12, -0.36, 0.4, 1.12]) box(x, 7.04, 0, 0.093, 0.91, 1.97, safety);
    box(0.02, 7.71, 0, 2.6, 0.17, 2.18, safety);
    box(1.52, 6.58, 0, 0.73, 1.14, 2.02, oxide);
    box(1.52, 6.57, 0, 0.75, 0.25, 2.04, chalk);
    box(0.36, 9.33, 0, 0.23, 0.23, 1.05, iron);
    pole(0.36, 9.58, 0, 0.116, 0.28, lit(0xff562d));
    for (const side of pair) {
      const z = 0.43 * side;
      beam([-0.61, 7.61, z], [-7.26, 12.51, z], 0.209, safety);
      beam([-0.89, 6.64, z], [-7.26, 12.51, z], 0.171, safety);
      beam([-7.26, 12.51, z], [0.36, 9.33, z], 0.04, deep);
      beam([0.36, 9.33, z], [1.44, 7.39, z], 0.105, safety);
      for (let j = 0; j < 7; j++) {
        const v = j / 8,
          u = v + 0.0625;
        beam([-0.89 - 6.37 * v, 6.64 + 5.87 * v, z], [-0.61 - 6.65 * u, 7.61 + 4.9 * u, z], 0.09, safety);
      }
    }
    pole(-7.26, 12.51, 0, 0.22, 1.08, oxide, Math.PI / 2);
    // A slung pallet swings gently over the water, clear of the quay.
    k.hinge(
      -7.26,
      12.51,
      0,
      0,
      (o, { time }) => {
        o.rotation.z = 0.047 * Math.sin(time * 1.24);
      },
      () => {
        pole(0, -2.16, 0, 0.041, 4.32, iron);
        box(0, -4.37, 0, 0.38, 0.54, 0.43, safety);
        box(0, -4.37, 0, 0.39, 0.16, 0.45, deep);
        for (const s of pair) {
          beam([0, -4.55, 0], [s * 0.71, -5.72, 0], 0.052, iron);
          box(s * 0.71, -6.31, 0, 0.114, 1.22, 1.37, enamel);
        }
        box(0, -6.26, 0, 1.87, 1.09, 1.34, 0xd39557);
        box(0, -6.89, 0, 2.03, 0.18, 1.46, 0x955638);
      },
    );
  });
  for (const [x, z, c] of [
    [-18.43, 9.94, 0xc65437],
    [-13.55, 9.94, 0x30777b],
    [-23, -11.5, oxide],
  ]) {
    box(x, 0.98, z, 4.43, 1.92, 1.76, c);
    for (let i = -5; i < 6; i++) box(x + i * 0.39, 1, z + 0.89, 0.091, 1.78, 0.093, vary(c, 1.17));
    for (const s of pair) {
      box(x + s * 2.16, 0.98, z, 0.128, 1.97, 1.92, vary(c, 0.69));
      box(x, 0.98 + s * 0.897, z, 4.42, 0.122, 1.94, vary(c, 0.8));
      box(x - 2.24, 1, z + s * 0.31, 0.08, 1.69, 0.07, steel);
    }
    box(x - 1.46, 1.47, z + 0.956, 0.78, 0.32, 0.048, chalk);
  }
  k.at(12.1, 0.01, 11.3, -0.08, () => {
    box(0, 0.57, 0, 3.83, 0.39, 1.42, iron);
    box(-0.66, 1.35, 0, 2.47, 1.36, 1.52, paper);
    box(-0.66, 1.04, 0, 2.5, 0.23, 1.54, enamel);
    box(-0.66, 0.73, 0, 2.53, 0.12, 1.57, steel);
    box(-0.66, 2.06, 0, 2.53, 0.084, 1.56, chalk);
    box(1.23, 0.98, 0, 1.29, 0.77, 1.49, safety);
    box(1.19, 1.54, 0, 1.12, 0.58, 1.41, 0x254659);
    box(1.19, 1.87, 0, 1.24, 0.143, 1.52, safety);
    for (const x of [0.72, 1.68]) box(x, 1.55, 0, 0.092, 0.56, 1.47, safety);
    box(1.91, 0.64, 0, 0.21, 0.19, 1.6, steel);
    box(1.89, 0.98, 0, 0.075, 0.32, 0.69, deep);
    pole(1.19, 2.05, 0, 0.127, 0.23, lit(0xff9622));
    for (const s of pair) {
      box(1.89, 1.05, 0.55 * s, 0.11, 0.19, 0.25, amber);
      box(1.58, 1.49, 0.83 * s, 0.13, 0.24, 0.25, deep);
      box(0.89, 1.18, 0.75 * s, 0.19, 0.069, 0.061, iron);
      box(-1.94, 1.38, 0.16 * s, 0.078, 1.2, 0.06, iron);
      for (const x of [-1.22, 1.21]) {
        pole(x, 0.34, s * 0.71, 0.349, 0.239, 0x232936, Math.PI / 2);
        pole(x, 0.34, s * 0.843, 0.174, 0.042, steel, Math.PI / 2);
      }
    }
  });
  // A pair checking a manifest, and a third hand at the tail of the van.
  for (const [x, z, yaw, sheet] of [
    [-8.05, 10.22, 1.18, true],
    [-6.73, 10.4, -1.44, false],
    [9.54, 11.42, 1.97, false],
  ]) {
    k.at(x, 0, z, yaw, () => {
      for (const s of pair) {
        const foot = s * 0.12;
        beam([s * 0.09, 0.85, 0], [foot, 0.1, foot], 0.16, enamel);
        box(foot, 0.079, foot + 0.038, 0.18, 0.158, 0.29, deep);
        const hand = sheet ? [0.19 * s, 1.19, 0.38] : [0.29 * s, 0.81, 0.13];
        beam([s * 0.205, 1.31, 0], [s * 0.28, 1.04, 0.02], 0.141, enamel);
        beam([s * 0.28, 1.04, 0.02], hand, 0.13, enamel);
        k.ball(...hand, 0.087, 0.09, 0.086, brass);
      }
      if (sheet) box(0, 1.19, 0.38, 0.41, 0.043, 0.29, paper, 0.56);
      pole(0, 1.087, 0, 0.239, 0.576, sheet ? safety : orange);
      pole(0, 1.007, 0, 0.247, 0.094, paper);
      k.ball(0, 1.516, 0.034, 0.173, 0.211, 0.171, 0xbb7753);
      pole(0, 1.63, 0.042, 0.214, 0.066, sheet ? paper : safety);
      k.ball(0, 1.656, 0.015, 0.202, 0.163, 0.21, sheet ? paper : safety);
    });
  }
  for (const x of [-22, -9, 9, 24]) {
    pole(x, 2.61, 12.72, 0.064, 5.2, iron);
    box(x, 5.17, 12.48, 0.55, 0.17, 0.77, deep);
    box(x, 5.05, 12.45, 0.46, 0.13, 0.46, amber);
  }
  for (let j = 0; j < 15; j++) box(j * 3 - 21, 0.025, 11.15, 1.44, 0.025, 0.11, 0xd6c78e);
}

export function powerStation(ctx) {
  const { s, side, yaw, deck } = reactor;
  const coast = ctx.road.at(s, side);
  const towers = [];
  block(
    ctx,
    'The thorium project',
    (k) => {
      k.at(coast.x, deck, coast.z, coast.yaw + Math.PI / 2 + yaw, () =>
        k.grade(2, () => {
          quay(k);
          k.grade(SKYLINE, () => {
            k.at(-16.3, 0, -2.15, 0, () => towers.push(tower(k, 7.68, 26.2, 0xbebbb5)));
            k.at(-5.8, 0, -12.72, 0, () => towers.push(tower(k, 6.15, 32.3, 0xaaa9a3)));
          });
          k.at(3.2, 0, 1.48, 0, () => containment(k));
          k.at(18, 0, 0.59, 0, () => annex(k));
          k.grade(SKYLINE, () => dock(k));
          // Enclosed walkways and copper pipework tie the silhouettes together.
          for (const x of [-6, 12]) {
            k.box(x, 6.21, 0, 9, 2, 2.46, enamel);
            for (let j = -3; j <= 3; j++) k.box(x + j, 6.28, 1.28, 0.74, 1.17, 0.13, amber);
            k.box(x, 7.29, 0, 9.26, 0.22, 2.77, chalk);
          }
          for (const y of [1.43, 2.45]) {
            k.line(
              [
                [-19, y, 4],
                [-19, y, 6.8],
                [-18, y, 7.8],
                [-7, y, 7.8],
                [-6, y, 6.8],
                [-6, y, 0],
              ],
              0.338,
              copper,
            );
            for (let j = -17; j < -6; j += 2.5) k.pole(j, y, 7.8, 0.411, 0.189, brass, 0, 0, Math.PI / 2);
          }
          for (const x of [-17, -12, -7]) k.box(x, 0.56, 7.8, 0.71, 1.124, 1.08, deep);
        }),
      );
    },
    12,
  );
  steam(ctx, towers);
}
