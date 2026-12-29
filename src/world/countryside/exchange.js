// The fronts of the two shops and the reading room share a single layer
// of fine ironwork. The glass, brickwork and stairs belong to the buildings.
import { glow, sides } from './studio.js';

const iron = 0x1c323b, green = 0x174643, wine = 0x772f32, brass = 0xc99149,
  gilt = glow(0xe9b665, 0.082), paper = glow(0xffdea1, 0.23), walnut = 0x653b30;

// A milk-glass globe on a short bracket. The bracket enters the pilaster,
// leaving the globe just outside the face of the display case.
function globe({ at, b }, x, y) {
  b.rod(at(x, y - 0.194, 0.107), at(x, y - 0.194, 0.635), 0.048, iron, 5);
  b.rod(at(x, y - 0.474, 0.14), at(x, y - 0.194, 0.518), 0.028, brass, 4);
  b.profile(at(x, y, 0.61), [[-0.24, 0.058], [-0.125, 0.112]], brass, 6);
  b.profile(at(x, y, 0.61), [[-0.133, 0.085], [-0.027, 0.174], [0.079, 0.15], [0.161, 0.064]], glow(0xffe7ab, 0.62), 8);
  b.profile(at(x, y, 0.61), [[0.131, 0.13], [0.217, 0.034]], iron, 6);
}

// The end walls come into view before the street-facing windows do.
// Roller shades stop at different heights, above the meeting rails.
function shades({ pane }, x, side, sill, first = -1.346) {
  for (let i = 0; i < 3; i++) {
    const z = first - 2.27 * i, top = sill + 1.666, h = [0.28, 0.147, 0.417][i];
    pane(side, x + side * 0.123, top - h, z, 1.062, h, 0xd8b585);
    pane(side, x + side * 0.137, top - h, z, 1.081, 0.055, brass);
  }
}

// Seen square on from the campus. The little balcony sits just below the
// middle sash, clear of the stair at the end of the row.
function balcony({ at, b, box }, wall) {
  const y = 4.043, z = -3.616;
  box(wall + 0.331, y, z, 0.861, 0.129, 2.206, iron);
  box(wall + 0.745, y + 0.74, z, 0.069, 0.079, 2.231, green);
  for (const side of sides) {
    const end = z + side * 1.059;
    box(wall + 0.373, y + 0.735, end, 0.759, 0.072, 0.076, iron);
    b.rod(at(wall, y - 0.531, end), at(wall + 0.694, y, end), 0.051, iron, 4);
    for (let i = 1; i < 4; i++)
      b.rod(at(wall + i * 0.188, y, end), at(wall + i * 0.188, y + 0.742, end), 0.027, iron, 4);
    b.profile(at(wall + 0.745, y + 0.779, end), [[-0.023, 0.058], [0.064, 0.095], [0.135, 0]], brass, 6);
  }
  for (let i = -5; i <= 5; i++) {
    const v = z + i * 0.212;
    b.rod(at(wall + 0.745, y, v), at(wall + 0.745, y + 0.741, v), 0.033, iron, 4);
  }
  box(wall + 0.682, y + 0.647, z, 0.307, 0.257, 1.592, 0xa55539);
  box(wall + 0.682, y + 0.759, z, 0.359, 0.064, 1.64, 0xd08b4c);
  for (let i = -3; i <= 3; i++) {
    const v = z + i * 0.216, top = y + 0.868 + (i % 2) * 0.062;
    b.profile(at(wall + 0.693, top, v), [[-0.127, 0.145], [0.076, 0.191], [0.201, 0.046]], i % 2 ? 0x395747 : 0x687640, 5);
    if (i % 3) b.profile(at(wall + 0.81, top, v), [[0, 0.074], [0.128, 0.104], [0.184, 0]], i % 2 ? 0xcf4e32 : 0xee9b40, 5);
  }
}

export function libraryTrim(f) {
  const { box, pane } = f;
  // A projecting brass rail catches the light above the fanlights.
  box(0, 3.701, 0.119, 10.196, 0.168, 0.254, green);
  box(0, 3.789, 0.215, 10.229, 0.059, 0.151, gilt);
  for (const e of sides) {
    shades(f, e * 5.44, e, 1.12, -1.38);
    for (const z of [-1.38, -3.65, -5.92]) {
      box(e * 5.542, 3.13, z, 0.312, 0.154, 1.611, 0xe4c9a2);
      box(e * 5.57, 3.211, z, 0.384, 0.066, 1.712, 0xc49970);
      for (const side of sides) box(e * 5.527, 2.967, z + side * 0.581, 0.184, 0.248, 0.17, 0xcdaf86);
    }
    globe(f, e * 1.028, 2.114);
    box(e * 1.028, 1.288, 0.125, 0.19, 2.458, 0.128, green);
    for (const y of [0.284, 2.435]) box(e * 1.028, y, 0.175, 0.302, 0.143, 0.176, brass);
    pane(false, e * 0.378, 0.154, 0.229, 0.531, 0.703, brass);
    pane(false, e * 0.378, 0.209, 0.246, 0.452, 0.596, green);
    box(e * 0.112, 1.134, 0.182, 0.086, 0.516, 0.069, gilt);
    box(e * 0.112, 1.138, 0.253, 0.038, 0.317, 0.091, brass);
    // A narrow lamp lights each shelf from above.
    for (const j of [1, 2]) {
      const u = e * j * 2.067;
      box(u, 2.327, 0.14, 1.298, 0.091, 0.092, brass);
      pane(false, u, 2.221, 0.133, 1.097, 0.064, paper);
      for (let row = 0; row < 4; row++) {
        pane(false, u, 0.304 + row * 0.5, 0.202, 1.483, 0.033, gilt);
      }
    }
  }
}

// An emerald reading lamp, the wedge of light beneath it and a set of
// account books. The piles rise toward the two ends of the shop.
function desk({ b, at, box, pane }, x, bay) {
  const e = bay % 2 ? 1 : -1, lamp = x + e * 0.284, books = x - e * 0.274;
  const desk = 0.819 + (Math.abs(bay) === 1 ? 0.072 : 0);
  box(x, desk - 0.08, 0.241, 1.173, 0.157, 0.123, walnut);
  pane(false, x, desk - 0.058, 0.318, 1.157, 0.036, gilt);
  const point = (dx, y) => at(lamp + dx, desk + y, 0.215);
  b.face(glow(0xffcc76, 0.32), point(-0.275, 0), point(0.275, 0), point(0.163, 0.426), point(-0.163, 0.426));
  box(lamp, desk + 0.031, 0.257, 0.276, 0.059, 0.12, brass);
  box(lamp, desk + 0.252, 0.251, 0.039, 0.422, 0.038, gilt);
  // A curved glass shade with an illuminated lip, set behind the brass mullion.
  const arch = i => {
    const t = i * Math.PI / 6;
    return at(lamp + 0.221 * Math.cos(t), desk + 0.459 + 0.138 * Math.sin(t), 0.308);
  };
  const base = at(lamp, desk + 0.448, 0.308);
  for (let i = 0; i < 6; i++) b.face(0x17715b, base, arch(i), arch(i + 1));
  pane(false, lamp, desk + 0.414, 0.321, 0.447, 0.049, glow(0xffe6a0, 0.66));
  for (let i = 0; i < 2 + Math.abs(bay); i++) {
    const u = books + (i % 2 ? 0.03 : -0.014), y = desk + i * 0.074;
    pane(false, u, y, 0.239, 0.363, 0.074, [wine, green, walnut][i % 3]);
    pane(false, u + 0.018, y + 0.014, 0.264, 0.294, 0.043, 0xe9ca99);
  }
}

// The property office has a model of the financial district in the window.
// Its setbacks and two spires echo the skyline at the end of the street.
function skyline({ box, pane }, x, bay) {
  const heights = [
    [0.31, 0.62, 0.46, 0.368], [0.513, 0.771, 0.44, 0.558], [0.27, 0.459, 0.654, 0.42],
    [0.408, 0.613, 0.476, 0.312], [0.46, 0.491, 0.803, 0.51], [0.337, 0.549, 0.489, 0.339],
  ][bay < 0 ? bay + 3 : bay + 2];
  box(x, 0.717, 0.239, 1.268, 0.143, 0.125, wine);
  pane(false, x, 0.743, 0.318, 1.233, 0.046, gilt);
  for (let i = 0; i < 4; i++) {
    const u = x + (i - 1.5) * 0.292, h = heights[i], z = i % 2 ? 0.239 : 0.267;
    const color = i % 2 ? green : iron;
    box(u, 0.784 + h / 2, z, 0.254, h, 0.072, color);
    if (h > 0.5) box(u, 0.832 + h, z, 0.175, 0.113, 0.061, color);
    if (h > 0.7) box(u, 0.96 + h, z, 0.038, 0.153, 0.042, brass);
    for (let j = 0.101; j < h - 0.046; j += 0.134) {
      for (const e of sides) pane(false, u + e * 0.058, 0.784 + j, z + 0.051, 0.052, 0.065, paper);
    }
  }
}

export function shopTrim(f, x, w, end) {
  const { box, pane } = f, pitch = w / 7, color = end > 0 ? green : wine;
  const wall = x + end * w / 2;
  shades(f, wall, end, 1.016);
  shades(f, wall, end, 4.237);
  if (end > 0) balcony(f, wall);
  box(wall, 3.045, -3.62, 0.41, 0.294, 7.232, color);
  box(wall, 3.168, -3.62, 0.501, 0.061, 7.251, brass);
  for (const z of [-0.285, -2.48, -4.75, -6.959]) {
    box(wall, 1.51, z, 0.254, 2.924, 0.244, color);
    box(wall, 2.844, z, 0.364, 0.127, 0.355, brass);
  }
  // Six cast-iron columns divide the display cases. A sunken face and a
  // gilded fillet carry the same rhythm through the base and cornice.
  box(x, 3.128, 0.256, w - 0.831, 0.189, 0.294, color);
  box(x, 3.236, 0.393, w - 0.794, 0.055, 0.083, gilt);
  for (let j = -2.5; j < 3; j++) {
    const u = x + pitch * j;
    box(u, 1.505, 0.264, 0.165, 2.815, 0.334, color);
    pane(false, u, 0.687, 0.445, 0.051, 1.832, gilt);
    box(u, 0.362, 0.306, 0.247, 0.524, 0.356, color);
    for (const y of [0.594, 2.612, 2.857]) box(u, y, 0.313, 0.281, 0.082, 0.383, brass);
    if (Math.abs(j) === 0.5) globe(f, u, 2.062);
  }
  for (let k = -3; k <= 3; k++) {
    const u = x + pitch * k;
    if (k) {
      pane(false, u, 0.62, 0.193, pitch - 0.193, 1.274, end > 0 ? glow(0x99613a, 0.127) : glow(0xf9c688, 0.26));
      pane(false, u, 0.168, 0.182, pitch - 0.291, 0.317, brass);
      pane(false, u, 0.204, 0.208, pitch - 0.369, 0.245, color);
      if (end > 0) desk(f, u, k);
      else skyline(f, u, k);
    } else {
      for (const e of sides) {
        box(x + e * pitch * 0.234, 0.327, 0.239, pitch * 0.441, 0.437, 0.231, color);
        box(x + e * 0.138, 1.023, 0.273, 0.109, 0.493, 0.211, brass);
      }
    }
  }
}

export function ironwork({ at, b, box }, x, w, floors) {
  // Return rails and staircase balusters across the three storeys.
  const link = (a, d, radius, color) => b.rod(at(...a), at(...d), radius, color, 4);
  for (let j = 0; j < floors; j++) {
    const y = 3.914 + 2.659 * j, sign = j % 2 ? -1 : 1;
    for (const e of sides) {
      const u = x + e * 2.63;
      for (const z of [0.284, 0.555, 0.826, 1.097]) link([u, y, z], [u, y + 0.934, z], 0.027, iron);
      link([u, y - 0.519, 0.041], [u, y, 1.245], 0.042, iron);
      box(u, y + 1.012, 1.358, 0.158, 0.129, 0.134, brass);
    }
    if (j + 1 === floors) continue;
    const rail = (t, h) => [x + sign * (t - 0.5) * 3.47, y + t * 2.659 + h, 1.214 + sign * 0.012];
    link(rail(0, 0.893), rail(1, 0.893), 0.049, 0x426162);
    for (let k = 1; k <= 6; k++) link(rail(k / 7, 0), rail(k / 7, 0.897), 0.032, iron);
  }

  // The pressed-metal cornice turns out over the two brokerage boards.
  box(x, 3.108, 0.277, w - 0.809, 0.229, 0.478, green);
  box(x, 3.226, 0.478, w - 0.762, 0.079, 0.177, brass);
  for (let i = -8; i <= 8; i++) box(x + i * 0.534, 2.938, 0.345, 0.166, 0.191, 0.273, green);
}
