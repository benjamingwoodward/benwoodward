// The low washes and pen marks beneath the map. Everything is drawn once,
// with the sheets, so opening the map costs no work on the 3D scene.
import { groves } from '../../src/world/countryside/groves.js';
import { makeRoad } from '../../src/world/road.js';
import { onPaper } from '../../src/world/ui/air.js';
import { deci, outline, simplify, write } from './paper.mjs';

const path = (name, d) => `<path class="${name}" d="${d}"/>`;
const rng = () => {
  let value = 10475;
  return () => ((value = Math.imul(1664525, value) + 1013904223 >>> 0) / 4294967296);
};

// The same rock faces as in the perspective drawing. A hand would simplify
// them, gathering the shadow sides into a wash, with flecks on the steeps.
export function relief({ ground, view, eye, water, depth, W, H, fine, left, top }) {
  const w = W / fine, h = H / fine, project = p => onPaper(p, view).slice(0, 2);
  const high = new Float32Array(w * h), shade = new Float32Array(w * h);
  const at = ([x, y]) => [x + left, y + top];
  const area = (is, slack, size) => write(outline(is, w, h, slack, size).map(ring => ring.map(at)));
  for (let y = 0; y < h; y++) {
    const row = y * fine, sea = water[row];
    for (let x = 0; x < w; x++) {
      // Both depths are along the same ray from the eye to the water.
      high[y * w + x] = (1 - depth[row * W + x * fine] / sea) * eye[1];
    }
  }
  const cuts = [], r = rng();
  for (let y = 5; y < h - 5; y++) for (let x = 5; x < w - 5; x++) {
    const i = y * w + x;
    if (high[i] < .3) continue;
    const dx = (high[i - 4] - high[i + 4]) / 8, dy = (high[i - 4*w] - high[i + 4*w]) / 8;
    const slope = Math.hypot(dx, dy);
    shade[i] = (.76 * dx + .65 * dy + .32 * slope) / Math.sqrt(1 + slope * slope);
    if (shade[i] < .32 || (x + 2*y) % 4 || r() > .14) continue;
    const length = Math.min(3.6, 1.9 + slope) * (.6 + r() * .8) / slope;
    cuts.push([at([x - dx * length, y - dy * length]), at([x + dx * length * .32, y + dy * length * .32])]);
  }
  const passes = [
    path('slope', area(i => shade[i] > .105, 1.65, 106)),
    path('rock', area(i => shade[i] > .38, 1.15, 62)),
    path('etch', write(cuts)),
  ];

  // Keep the index legible at pocket size. Each little tree stands for a
  // cluster on the same side of the road, with a narrower crown in the north.
  const road = makeRoad(ground.info), pen = [], woods = new Uint8Array(w * h);
  for (const [from, to, side, step, verge, spread, size, kind] of groves) {
    for (const sign of side ? [side] : [-1, 1]) {
      for (let s = from; s <= to; s += Math.max(step * 1.65, 6) * (.73 + .54 * r())) {
        const { x, z } = road.at(s, sign * (verge + spread * r())), y = ground.height(x, z);
        if (y < .5) continue;
        const [a, b] = project([x, y, z]), l = size * (.45 + .33 * r());
        const radius = 4.6 + l * .53;
        for (let v = -9; v < 10; v++) for (let u = -10; u <= 10; u++) {
          if (u*u + (v*1.22)**2 < radius**2) woods[Math.round(b - top + v) * w + Math.round(a - left + u)] = 1;
        }
        const pine = kind === 'spruce' || s > 900 && s < 1700 || s > 2800 && r() < .64;
        const draw = points => pen.push(points.map(([i, j]) => [a + l * i, b - l * j]));
        draw([[0, 0], [.02, .51]]);
        if (pine) draw([[-.29, .17], [0, 1], [.31, .16]]);
        else draw([[-.29,.26],[-.46,.63],[-.2,.99],[.18,1.04],[.4,.8],[.39,.42],[.18,.24]]);
      }
    }
  }
  passes.push(path('groves', area(i => woods[i] && high[i] > .2, 1.45, 60)), path('copse', write(pen)));

  // The tracks between the road and the hidden stops, without giving away
  // what lies at their ends. The lakes and coves share the sea's wash.
  const tracks = Object.values(ground.info.lanes).map(({ line }) =>
    simplify(line.map(([x, z, y]) => project([x, y, z])), .54));
  passes.push(path('branch', write(tracks)));
  for (const { at: [x, z], h: level, rx, ry, turn } of ground.info.lakes) {
    const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const edge = Array.from({ length: 20 }, (_, j) => {
      const v = j * Math.PI / 10, u = rx * Math.cos(v), w = ry * Math.sin(v);
      return project([x + u*c - w*s, level, z + u*s + w*c]);
    });
    passes.push(path('pond', write([edge]) + 'z'));
  }

  // Two bearings from the water. The ship is drawn a little inshore on
  // the tall sheet so the end of her bowsprit stays inside the margin.
  const mast = deci(project([238, 1, view.tilt > .7 ? -251 : -278]));
  const { x, y, z } = road.at(3539, 8.8), light = deci(project([x, y, z]));
  const plate = (place, lines) => `<g class="engraving" transform="translate(${place.join(' ')})">${lines}</g>`;
  passes.push(plate(mast,
    '<path d="M-139 -28Q-6 -14 131 -34L95 -1 32 4 -96 2ZM-48 -33L-50 -199M37 -32L36 -162M-142 -29L-175 -44M-160 -39L-52 -171M-45 -177L37 -137 122 -33"/>' +
    '<path d="M-60 -165Q-84 -91 -145 -48L-58 -42ZM-40 -171L18 -62Q-14 -59 -41 -46ZM47 -142Q70 -85 104 -56L45 -44Z"/>' +
    '<path d="M-50 -199l51 6 -21 12 -30 -3M37 -161l42 9 -42 6M-189 7l51 4m17 6 83 2m30 -3 120 -5m27 -14 32 -4M-71 32l93 1"/>'));
  passes.push(plate(light,
    '<path d="M-35 3L-19 -108H19L36 3ZM-31 -108V-123H32V-108ZM-14 -124V-151H15V-124M-24 -151L0 -171 24 -151ZM-22 -83L21 -98 24 -75 -26 -60ZM-29 -39L26 -55 30 -31 -32 -15Z"/>' +
    '<path d="M-31 -144L-85 -154M-31 -136L-99 -125M31 -144L90 -154M31 -136L96 -123"/>'));
  return passes.join('');
}
