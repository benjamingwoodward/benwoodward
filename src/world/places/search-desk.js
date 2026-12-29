// Inside the house above the parcel slide. Both film edits and the drive
// share one desk, with the same clock as the captions, including on seek.
import * as T from 'three';
import { firstSearch } from '../../data/chapters.ts';
import { location } from '../route.js';
import { clamp, fullSearch, shortSearch } from '../voyage/storyboard.js';
import { clay, lit, steel, wood } from './clay.js';

export const atDesk = (x, y, z) => location(246, [53.5 + x, 7 + y, -119.65 + z]);

function room(root, part) {
  root.position.set(...atDesk(0, 0, 0));
  const b = part(),
    ink = '#29273b',
    oak = wood('#965137'),
    brass = steel('#db9953');
  b.box([0, 0.55, -0.64], [3.6, 2.4, 0.08], '#34425b');
  b.box([0, 0.05, -0.57], [3.6, 0.1, 0.12], oak);
  for (let j = 0; j < 9; j++)
    b.box([0, -0.035, -0.49 + j * 0.156], [2.9, 0.07, 0.155], wood(j % 3 ? '#b66a42' : '#a55c3a'), 0.003);

  // The same drawing as the workshop, pinned above the graph paper.
  for (const [x, y] of [
    [-0.58, 0.39],
    [-0.26, 0.48],
    [0.56, 0.42],
  ]) {
    b.box([x, y, -0.59], [0.29, 0.38, 0.006], '#e0c7a2');
    b.ball([x, y + 0.17, -0.58], 0.012, '#bb4d35');
    for (let i = -4; i <= 4; i++) {
      b.box([x, y + 0.031 * i, -0.586], [0.255, 0.002, 0.001], '#b4ab96');
      b.box([x + 0.029 * i, y, -0.586], [0.002, 0.284, 0.001], '#b4ab96');
    }
    const elbow = [x + 0.018, y + 0.103, -0.581],
      wrist = [x - 0.079, y + 0.036, -0.581];
    b.shaft([x + 0.088, y - 0.106, -0.581], elbow, 0.008, '#495a7d');
    b.shaft(elbow, wrist, 0.008, '#495a7d');
    for (const point of [elbow, wrist]) b.hoop(point, 0.015, 0.004, ink);
    for (const dx of [-0.022, 0.022]) b.box([x - 0.079 + dx, y, -0.581], [0.006, 0.05, 0.003], ink);
    b.box([x - 0.079, y - 0.08, -0.58], [0.044, 0.044, 0.002], '#b35737');
  }

  // Brass reading lamp with an enamel shade.
  b.shaft([-0.49, 0, -0.14], [-0.49, 0.033, -0.14], 0.103, ink, 0.09, 20);
  const hinge = [-0.57, 0.29, -0.23],
    top = [-0.425, 0.52, -0.09];
  for (const p of [[-0.49, 0.03, -0.14], top]) {
    b.shaft(hinge, p, 0.011, brass);
    b.ball(p, 0.022, ink);
  }
  b.ball(hinge, 0.024, brass);
  b.shaft([-0.411, 0.388, -0.06], top, 0.112, '#c04a30', 0.036, 24);
  b.shaft([-0.411, 0.38, -0.06], [-0.411, 0.39, -0.06], 0.109, brass, 0.113, 24);
  b.ball([-0.41, 0.38, -0.06], [0.081, 0.03, 0.08], lit('#ffdf8f'));

  // A stack of worn books and a little terracotta plant.
  const books = ['#376272', '#b24b32', '#d09c52'];
  books.forEach((cover, i) => {
    const x = 0.475 + 0.014 * Math.sin(4 * i),
      y = 0.025 + i * 0.05;
    b.box([x, y, -0.09], [0.26, 0.043, 0.3], '#e6c99d');
    for (const side of [-1, 1]) b.box([x, y + side * 0.022, -0.09], [0.27, 0.006, 0.31], cover);
    b.box([x, y, 0.063], [0.27, 0.048, 0.016], cover, 0.006);
    for (const dx of [-0.112, -0.102, 0.102, 0.112]) b.box([x + dx, y, 0.072], [0.004, 0.044, 0.002], brass);
  });
  b.shaft([0.445, 0.15, -0.08], [0.445, 0.265, -0.08], 0.06, '#bc533b', 0.082, 14);
  b.shaft([0.445, 0.25, -0.08], [0.445, 0.27, -0.08], 0.09, '#db764b', 0.09, 14);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      r = 0.065 - i * 0.005;
    b.ball(
      [0.445 + r * Math.sin(a), 0.291 + i * 0.007, -0.08 + r * Math.cos(a)],
      [0.029, 0.081, 0.019],
      i % 2 ? '#609d77' : '#99b071',
      [1.18 - 0.09 * i, a, 0],
      6,
    );
  }

  // Laptop. The glass itself belongs to the island's panel renderer.
  b.box([0, 0.014, 0.17], [0.596, 0.024, 0.376], steel('#9690a0'), 0.009);
  b.box([0, 0.21, 0], [0.596, 0.381, 0.018], ink, 0.009);
  b.ball([0, 0.387, 0.01], 0.004, '#76738c');
  b.box([0, 0.026, 0.279], [0.185, 0.002, 0.104], '#726c7b', 0.001);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 14; col++) {
      if (row === 4 && col >= 4 && col < 10) continue;
      const x = (col - 6.5) * 0.038 + (row % 2 ? 0.005 : -0.005),
        z = 0.057 + row * 0.034;
      b.box([x, 0.03, z], [0.034, 0.009, 0.029], ink);
      b.box([x, 0.035, z], [0.006, 0.001, 0.003], '#9e98a7');
    }
  }
  b.box([-0.005, 0.03, 0.193], [0.224, 0.009, 0.029], ink);
  b.wire(
    [
      [-0.296, 0.014, 0.064],
      [-0.374, 0.009, 0.064],
      [-0.391, 0.011, -0.106],
      [-0.26, 0.011, -0.25],
    ],
    0.004,
    ink,
  );

  b.box([0.473, 0.008, 0.266], [0.268, 0.016, 0.3], '#f6deac');
  for (let j = 0; j < 13; j++) {
    b.box([0.474, 0.017, 0.151 + 0.019 * j], [0.226, 0.001, 0.001], '#949591');
    b.box([0.36 + 0.019 * j, 0.017, 0.266], [0.001, 0.001, 0.238], '#949591');
  }
  b.shaft([0.384, 0.024, 0.347], [0.53, 0.024, 0.198], 0.006, '#e28c21');
  b.shaft([0.53, 0.024, 0.198], [0.544, 0.024, 0.184], 0.006, '#7d513f', 0);
}

// An evening in the Andes, in miniature, behind an unbranded search field.
function draw(pen, w, h, count) {
  pen.save();
  pen.scale(w / 800, h / 460);
  const sky = pen.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, '#31416a');
  sky.addColorStop(0.56, '#c27780');
  sky.addColorStop(1, '#ffb059');
  pen.fillStyle = sky;
  pen.fillRect(0, 0, 800, 460);
  pen.fillStyle = '#ffe5a2';
  pen.beginPath();
  pen.arc(409, 208, 88, 0, Math.PI * 2);
  pen.fill();
  for (let i = 0; i < 42; i++) pen.fillRect((i * 257) % 800, 47 + ((i * 71) % 108), 2, 2);
  function ridge(color, heights) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.moveTo(0, 460);
    heights.forEach((y, i) => pen.lineTo((i * 800) / (heights.length - 1), y));
    pen.lineTo(800, 460);
    pen.fill();
  }
  ridge('#944e64', [205, 171, 225, 192, 252, 249, 275, 234, 176, 202, 142, 199, 214]);
  ridge('#503e63', [225, 282, 258, 311, 345, 280, 300, 241, 197]);
  ridge('#293451', [280, 301, 392, 369, 348, 302, 263]);
  for (let i = 0; i < 50; i++) {
    pen.fillStyle = i % 3 ? '#efac66' : '#fbda9e';
    pen.fillRect((i * 157) % 800, 402 + 12 * Math.sin(i) - Math.abs(i - 25), 4, 3);
  }
  pen.fillStyle = '#252e49';
  pen.fillRect(0, 0, 800, 32);
  ['#ef8269', '#ebc365', '#89bd94'].forEach((color, i) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(18 + 20 * i, 16, 5, 0, Math.PI * 2);
    pen.fill();
  });
  pen.fillStyle = '#fff6e3';
  pen.beginPath();
  pen.roundRect(43, 184, 714, 92, 46);
  pen.fill();
  pen.strokeStyle = '#716277';
  pen.lineWidth = 5;
  pen.beginPath();
  pen.arc(86, 226, 13, 0, Math.PI * 2);
  pen.moveTo(96, 236);
  pen.lineTo(108, 248);
  pen.stroke();
  pen.fillStyle = '#20263e';
  pen.font = '700 43px "National Park", sans-serif';
  const scale = Math.min(1, 598 / pen.measureText(firstSearch).width);
  pen.translate(124, 245);
  pen.scale(scale, 1);
  const text = firstSearch.slice(0, count);
  pen.fillText(text, 0, 0);
  pen.fillRect(pen.measureText(text).width + 4, -36, 3, 44);
  pen.restore();
}

export function makeSearchDesk(world) {
  const { place, panels, clock } = world;
  clay(world, 'The first search', room, {
    range: 5,
    sky: 0.78,
    warmth: (p) => 0.35 + 1.8 / (1 + 16 * ((p.x + 0.41) ** 2 + (p.y - 0.38) ** 2 + (p.z + 0.06) ** 2)),
  });
  const p = new T.Vector3(...atDesk(0, 0.21, 0.011));
  const sign = {
    screen: true,
    closeUp: true,
    glow: 0.38,
    reach: 60,
    draw,
    show() {
      const { from, end } = clock.cinema === 'short' ? shortSearch : fullSearch;
      const progress = clamp((clock.elapsed - from) / (end - from));
      return Math.floor(firstSearch.length * clamp((progress - 0.04) / 0.62));
    },
  };
  panels.add({
    place,
    panels: [
      {
        id: 'search',
        node: 'static',
        w: 0.56,
        h: 0.322,
        p,
        sign,
        matrix: new T.Matrix4().setPosition(p),
      },
    ],
  });
}
