// Portraits are drawn in millimetres from the chin, facing +z. Each colour
// below is paint in the island's sRGB palette. The mesh stores the washes at
// its vertices; the same skylight and lanterns fall on hair, skin and cloth.
import * as T from 'three';

const tau = 2 * Math.PI;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hue = (a, b, t) => a.map((v, i) => mix(v, b[i], clamp(t)));
const ink = rgb('#332034'),
  honey = rgb('#ffcf89');

function washes() {
  const positions = [],
    paint = [],
    indices = [];
  function point(p, c) {
    positions.push(p[0] / 1000, p[1] / 1000, p[2] / 1000);
    paint.push(Math.round(c[0]), Math.round(c[1]), Math.round(c[2]));
    return positions.length / 3 - 1;
  }
  function grid(across, rows, loop, vertex) {
    const n = loop ? across : across + 1,
      start = positions.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < n; i++) {
        vertex(i / across, j / rows, i, j);
        if (j && i < across) {
          const a = start + (j - 1) * n + i,
            b = start + (j - 1) * n + ((i + 1) % n);
          indices.push(a, b, a + n, b, b + n, a + n);
        }
      }
  }
  function draw(f) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('wash', new T.Uint8BufferAttribute(paint, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return f.add(g, '#ffffff');
  }
  return { point, grid, draw };
}

// A lock of hair, lapel-like planes emerging from the roots and narrowing
// to a point. The outside of each sweep catches a streak of warmer colour.
function lock(mesh, rows, colour, out = [0, 0, 1], n = 7, shine = 0.19) {
  const points = rows.map((row) => new T.Vector3(...row));
  const guide = new T.Vector3(...out),
    across = new T.Vector3(),
    normal = new T.Vector3(),
    along = new T.Vector3();
  const dark = hue(colour, ink, 0.37),
    light = hue(colour, honey, shine);
  mesh.grid(n, rows.length - 1, true, (u, v, i, j) => {
    if (!i) {
      along.subVectors(points[Math.min(j + 1, rows.length - 1)], points[Math.max(0, j - 1)]).normalize();
      across.crossVectors(along, guide);
      if (across.lengthSq() < 0.001) across.set(1, 0, 0);
      across.normalize();
      normal.crossVectors(across, along).normalize();
    }
    const c = Math.cos(u * tau),
      s = Math.sin(u * tau);
    const p = points[j]
      .clone()
      .addScaledVector(across, rows[j][3] * s)
      .addScaledVector(normal, rows[j][4] * c);
    const tint = hue(dark, colour, 0.54 + 0.44 * c);
    const flash = (i === 1 ? 1 : i === 0 ? 0.48 : 0.03) * Math.sin(Math.PI * v);
    mesh.point(p.toArray(), hue(tint, light, flash));
  });
}

export { tau, mix, clamp, rgb, hue, ink, honey, washes, lock };
