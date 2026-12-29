// Across the wet cinders, between the empty stand and the cups. From the
// bend the way home is visible as a little strip of light through a gate.
import { location } from '../route.js';
import { pair, lit, metal, vary, block, siding, blockwork, PI } from './kit.js';
import { bench, brass, iron, paper, wood, rack, dark, red } from './goods.js';
import { fence } from './lane.js';
import { hedge, verge } from './edges.js';

// Both roadside signs are lit from the front. From the finish line the
// runner sees wet timber, two cross rails and a folded drip cap.
function backing({ box }, center, w, h, post, back) {
  box(0, center, back - 0.043, w + 0.05, h + 0.043, 0.091, siding(0x785444));
  box(0, center + h / 2 + 0.035, 0, w + 0.17, 0.078, 0.352, metal(0x39474c));
  for (const side of pair) {
    const y = center + side * h * 0.35;
    box(0, y, -0.172, w - 0.32, 0.121, 0.094, siding(0x5c4038));
    for (const s of pair) box(s * post, y, -0.224, 0.083, 0.083, 0.022, iron);
  }
}

export function track(ctx) {
  block(ctx, 'The lit exit', (k) => {
    const { at, box, ball, pole, hinge, shade, solid } = k;
    at(...location(571, [79.8, 13.349, 21.5]), (170 * PI) / 180, () => backing(k, 1.875, 4.3, 1.75, 1.7, 0.018));
    at(...location(571, [73.294, 11.662, -5.098]), (-138 * PI) / 180, () => backing(k, 1.71, 1.9, 1.02, 0.72, -0.045));
    const base = location(571, [55.8, 13.25, 30.1]);
    const wet = metal(0x69493e),
      frame = 0xeee1bd,
      clad = 0x854031;
    at(...base, 2.516, () => {
      refuge(k);
      solid(0, -0.55, -1.65, 4.94, 3.172, 3.66);
      box(0, -0.615, -1.612, 4.999, 1.234, 3.646, 0x635357);
      box(0, 1.24, -3.132, 4.906, 2.563, 0.131, clad);
      for (const s of pair) {
        box(s * 2.411, 1.24, -1.505, 0.137, 2.537, 3.24, clad);
        box(s * 1.576, 1.222, -0.093, 1.682, 2.43, 0.142, siding(clad));
        for (let i = 0; i < 9; i++) box(s * (0.799 + i * 0.194), 1.254, -0.013, 0.041, 2.498, 0.045, vary(clad, 1.121));
        box(s * 2.387, 1.219, 0.046, 0.158, 2.551, 0.151, frame);
        box(s * 0.756, 1.156, 0.035, 0.141, 2.311, 0.168, frame);
        box(s * 1.223, 2.841, -1.443, 2.875, 0.133, 4.249, metal(0x434555), 0, 0, -0.373 * s);
        box(s * 1.22, 2.843, 0.671, 2.886, 0.149, 0.142, frame, 0, 0, -0.373 * s);
        for (let i = 0; i < 9; i++) box(s * 1.234, 2.929, 0.429 - i * 0.452, 2.724, 0.032, 0.046, iron, 0, 0, -0.373 * s);
        box(s * 1.526, 1.517, 0.084, 0.996, 0.838, 0.068, frame);
        box(s * 1.526, 1.517, 0.122, 0.911, 0.752, 0.037, lit(0xffa650, 0.42));
        box(s * 1.526, 1.517, 0.151, 0.039, 0.754, 0.041, dark);
        box(s * 1.526, 1.673, 0.151, 0.971, 0.041, 0.043, dark);
        pole(s * 2.571, 1.249, 0.199, 0.056, 2.577, iron);
        for (let j = 0; j < 3; j++) pole(s * 2.571, 0.338 + 0.874 * j, 0.199, 0.066, 0.057, brass);
      }
      box(0, 2.336, 0.017, 4.84, 0.213, 0.242, clad);
      box(0, 2.217, 0.091, 1.68, 0.153, 0.231, frame);
      k.ridge(0, 2.408, -1.556, 4.961, 0.951, 3.297, clad);
      box(0, 3.391, -1.421, 0.153, 0.092, 4.23, iron);
      box(0, 2.391, 0.112, 4.961, 0.081, 0.151, frame);
      box(0, 1.089, -2.862, 1.879, 2.2, 0.126, lit(0xffc860, 0.71));
      box(0, 2.376, -1.531, 4.781, 0.102, 3.163, 0xffbf70);
      box(0, 0.011, -1.519, 4.827, 0.082, 3.394, lit(0xeeb66e, 0.38));
      shade(0.54, 1.068, () => {
        for (let i = 0; i < 5; i++) {
          const u = (i - 2) * 0.391;
          box(u, 1.061, -2.724, 0.364, 1.921, 0.166, i % 2 ? 0xcf733e : 0xc96332);
          for (let j = 0; j < 3; j++) box(u, 1.754 + j * 0.056, -2.633, 0.185, 0.014, 0.019, dark);
          box(u - 0.119, 1.014, -2.606, 0.031, 0.162, 0.05, brass);
        }
        bench(k, 0.402, 0.053, -1.906, 0, wood);
        box(-0.429, 1.071, -0.407, 1.051, 2.126, 0.091, 0xab5c32, 0, -1.022);
        ball(-0.148, 1.026, -0.023, 0.061, 0.058, 0.061, brass);
        pole(0, 2.105, -1.433, 0.014, 0.34, iron);
        ball(0, 1.966, -1.433, 0.171, 0.128, 0.171, lit(0xffedab, 1));
        box(0, 2.383, 0.276, 0.569, 0.073, 0.21, lit(0xffd985, 1));
      });
      // An apron of damp boards. Each gets a little less light than the last.
      for (let i = 0; i < 14; i++) {
        const z = 0.214 + i * 0.228,
          fall = 1 - i / 15;
        shade(0.72, 1.23 * fall, () =>
          box(0, -0.073, z, 1.489 + 0.033 * i, 0.136, 0.22, lit(vary(0xd59d55, 0.64 + 0.36 * fall), 0.341 * fall)),
        );
      }
      bench(k, 1.714, 0, 0.948, 0, wet);
      for (let i = 0; i < 6; i++) box(1.826, 0.414, 0.817 + 0.077 * i, 0.372, 0.043, 0.101, 0x8eabb6);
      // A towel lies over the back, then folds down over the slats.
      for (let j = 0; j < 9; j++) {
        const u = 1.922 + j * 0.048;
        box(u, 0.896, 0.752, 0.052, 0.059, 0.205, paper);
        box(u, 0.751, 0.824, 0.052, 0.331, 0.051, j === 1 || j === 7 ? red : paper, -0.148);
        box(u, 0.689, 0.654, 0.052, 0.416 + 0.036 * Math.sin(j), 0.046, paper, 0.163);
      }
      rack(k, -1.936, -0.027, 1.104, 0xedaa38);
      for (const s of pair) {
        const x = 0.962 * s;
        box(x, 0.631, 3.105, 0.129, 1.375, 0.134, dark);
        ball(x, 1.366, 3.105, 0.1, 0.103, 0.1, brass);
        box(x, 1.16, 3.105, 0.184, 0.205, 0.183, lit(0xffad46, 0.74));
        fence(k, 2.28 * s, 0, 3.069, 2.45, 0x463738, 0.974);
        for (let i = 0; i < 13; i++) box((1.093 + i * 0.184) * s, 0.424, 3.115, 0.131, 1.017, 0.068, wet);
      }
      at(-0.968, 0, 3.09, 1.237, () => fence(k, 0.647, 0, 0, 1.264, 0x603a2c, 0.96));
      for (let i = 0; i < 16; i++) {
        const x = (k.random() - 0.5) * 4.833;
        const top = 3.139 - 0.352 * Math.abs(x),
          f = k.random();
        hinge(
          x,
          top,
          0.677,
          0,
          (o, t) => {
            const u = (f + t.time * (1.44 + 0.283 * f)) % 1;
            o.position.y = top * (1 - u * u);
          },
          () => {
            pole(0, 0, 0, 0.009, 0.121, metal(0xddf5f7));
          },
        );
      }
    });
  });
}

// The hut has the winged shoe on its gable, the stove still going and
// little ridges of melting snow along the top of the gate.
function refuge(k) {
  const { box, beam, pole, ball, gleam } = k;
  const gutter = metal(0x394251),
    salt = 0xb9d0d5;
  box(-1.723, 3.042, -2.143, 0.581, 1.413, 0.572, blockwork(0x7e4337));
  box(-1.723, 3.748, -2.143, 0.686, 0.182, 0.687, 0x997a6c);
  box(-1.723, 3.838, -2.143, 0.734, 0.047, 0.742, salt);
  for (const s of pair) {
    pole(-1.723 + 0.158 * s, 3.974, -2.143, 0.125, 0.298, gutter);
    pole(-1.723 + 0.158 * s, 4.059, -2.143, 0.138, 0.091, brass);
    box(2.584 * s, 2.352, -1.439, 0.144, 0.121, 4.255, gutter);
    box(2.584 * s, 2.431, -1.439, 0.132, 0.044, 4.248, salt);
    beam([2.585 * s, 2.238, 0.581], [2.572 * s, 1.991, 0.192], 0.089, gutter);
    box(1.526 * s, 1.099, 0.145, 1.159, 0.081, 0.182, 0xc69f80);
    box(1.526 * s, 1.138, 0.162, 1.115, 0.039, 0.158, salt);
    box(1.526 * s, 1.411, 0.172, 0.969, 0.028, 0.045, dark);
    const x = s * 0.962;
    gleam(x, 1.156, 3.19, 0.553);
    box(x, 1.279, 3.105, 0.252, 0.038, 0.249, gutter);
    box(x, 1.044, 3.105, 0.218, 0.049, 0.216, gutter);
    for (const t of pair) box(x + t * 0.077, 1.171, 3.21, 0.018, 0.214, 0.017, gutter);
    const end = 3.191 * s;
    hedge(k, end, 0.026, 2.633, 0.803, 0.673, 0x385248);
    verge(k, end, 0.07, 3.353, 0.943, 0x746a4c, 0, 0.309);
    for (let j = 0; j < 13; j++) {
      const u = (1.093 + j * 0.184) * s;
      if (!(j % 3)) ball(u, 0.946, 3.119, 0.131, 0.041, 0.085, salt);
      box(u, 0.47, 3.159, 0.087, 0.647, 0.01, metal(0x785046));
      ball(u, 0.785, 3.158, 0.019, 0.019, 0.017, brass);
    }
  }
  gleam(0, 2.37, 0.359, 0.776);
  for (let n = 0; n < 14; n++) {
    const z = 0.17 + n * 0.209;
    box(
      0.36 * Math.cos(1.831 * n),
      0.003,
      z,
      0.739 - 0.03 * n,
      0.013,
      0.043 + 0.055 * Math.sin(n) ** 2,
      lit(0xf5b470, 0.061 + (0.197 * (14 - n)) / 14),
    );
  }
  pole(0, 2.869, 0.112, 0.361, 0.109, brass, PI / 2);
  pole(0, 2.869, 0.171, 0.312, 0.074, 0x204341, PI / 2);
  box(0.053, 2.798, 0.229, 0.383, 0.068, 0.061, paper, 0, 0, -0.14);
  for (let j = 0; j < 3; j++) box(-0.052 - j * 0.043, 2.845 + j * 0.049, 0.221, 0.232 + j * 0.034, 0.047, 0.042, 0xffd485, 0, 0, -0.379);
  beam([-0.052, 2.818, 0.238], [0.019, 2.996, 0.238], 0.082, paper);
  ball(0.149, 2.801, 0.224, 0.081, 0.057, 0.052, paper);
}
