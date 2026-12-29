// Printed locally. Only the visitor's own route, last two stamps and, if supplied, their signature.
import { chapters } from '../../data/chapters.ts';
import { inkOf, SHEET } from './signature.js';
import { seal } from './stamps.js';

const [W, H, EDGE] = [1080, 1350, 86], NAME = 'ben-woodward-island-passport.png', FOOT = 'benwoodward.bio';
const PAPER = '#fbf9f4', INK = '#183554', HERE = '#b54730', SERIF = 'Literata, Georgia, serif';

async function load(src) { const image = new Image(); image.src = src; await image.decode(); return image; }
const sheet = (w, h) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; return [canvas, canvas.getContext('2d')]; };

/** A stamp in worn ink, as in the passport. */
async function pressed({ box: [x, y, w, h], svg }, wide, ink, n) {
  const high = wide * h / w, [canvas, pen] = sheet(Math.round(wide), Math.round(high)), text = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${wide}" height="${high}" fill="none" stroke="${INK}" color="${INK}" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`;
  pen.drawImage(await load(`data:image/svg+xml,${encodeURIComponent(text)}`), 0, 0, wide, high);
  if (!ink) return canvas;
  pen.globalCompositeOperation = 'destination-in';
  pen.translate(-120 * n - 40, -90 * n);
  pen.fillStyle = pen.createPattern(ink, 'repeat');
  pen.fillRect(0, 0, W, H);
  return canvas;
}

/** The engraved rings in the plate are places on the main road, even on a blank passport. */
function rings(road) {
  const pins = new Path2D();
  let i = 0, s = 0;
  for (let j = 2; j < road.length && i < chapters.length; j += 2) {
    const x = road[j - 2], y = road[j - 1], dx = road[j] - x, dy = road[j + 1] - y;
    const d = Math.hypot(dx, dy) / 2;
    // Rounding the survey to half-metres can leave the last ring just past the line.
    if (d && (s + d >= chapters[i].s || j === road.length - 2)) {
      const t = Math.min(1, (chapters[i++].s - s) / d);
      pins.moveTo(x + t * dx + 8, y + t * dy);
      pins.arc(x + t * dx, y + t * dy, 8, 0, 2 * Math.PI);
    }
    s += d;
  }
  return pins;
}

function compass(pen, x, y) {
  pen.save();
  pen.translate(x, y);
  pen.lineWidth = 1.3;
  for (const r of [33, 38]) {
    pen.beginPath();
    pen.arc(0, 0, r, 0, 2 * Math.PI);
    pen.stroke();
  }
  pen.textAlign = 'center';
  pen.font = `400 23px ${SERIF}`;
  pen.fillText('N', 0, -67);
  for (let i = 0; i < 32; i++) {
    if (i % 8 === 4) pen.fill(new Path2D('M-4 -5L0 -32 4 -5 0 0Z'));
    else if (i % 8) pen.stroke(new Path2D('M0 -37V-34'));
    else {
      pen.fillStyle = i ? INK : HERE;
      pen.fill(new Path2D('M0 0L-7 -7 0 -57Z'));
      pen.fillStyle = INK;
      pen.stroke(new Path2D('M0 0L7 -7 0 -57Z'));
    }
    pen.rotate(Math.PI / 16);
  }
  pen.restore();
}

// A little cut of the last ferry off the northwest point, down to the
// seven saloon windows, striped stack and the pennant over the stern.
function ferry(pen) {
  pen.save();
  pen.translate(-523, -443);
  pen.fillStyle = INK;
  pen.fill(new Path2D('M-51 -5Q0 0 51 -5L39 6H-38ZM-38 -27H38V-23H-38ZM2 -39H11V-27H2Z'));
  pen.lineWidth = 2.6;
  pen.stroke(new Path2D('M-34 -6V-25H34V-6M-17 -27V-34H-5V-27M30 -27V-44M-43 -12V-6M43 -12V-6'));
  for (let i = -3; i <= 3; i++) pen.fillRect(i * 9 - 3, -20, 6, 8);
  pen.fillStyle = HERE;
  pen.fill(new Path2D('M31 -44L49 -40 31 -36ZM-49 -9Q0 -4 49 -9V-5Q0 0 -49 -5ZM2 -36H11V-32H2Z'));
  pen.globalAlpha = .65;
  pen.stroke(new Path2D('M-61 6H-44M45 6H69M-27 12H14M21 12H55M-9 18H24'));
  pen.restore();
}

function chart(pen, data, lines, heights, top, bottom) {
  // The stamp plate and the contours both span 1,280 half-metres. The
  // centre of the shoreline falls just to the east of the world origin.
  const k = (bottom - top) / 1184;
  pen.save();
  pen.translate(W / 2 - 47 * k, (top + bottom) / 2 - 5 * k);
  pen.scale(k, k);
  const coast = new Path2D(data.coast);
  const stroke = (path, width, alpha = 1, ink = INK) => {
    pen.lineWidth = width;
    pen.strokeStyle = ink;
    pen.globalAlpha = alpha;
    pen.stroke(path);
  };
  // Three fine tidal lines run along the seaward side of the engraving.
  for (const [width, alpha] of [[68, .21], [38, .36], [17, .63]]) {
    stroke(coast, width, alpha);
    stroke(coast, width - 3, 1, PAPER);
  }
  pen.fillStyle = PAPER;
  pen.fill(coast);
  if (heights) pen.drawImage(heights, -640, -640, 1280, 1280);
  stroke(coast, 4);
  ferry(pen);
  pen.setLineDash([7, 8]);
  stroke(new Path2D('M' + data.road.join(' ')), 3, .77);
  pen.setLineDash([]);

  const way = new Path2D();
  for (const line of lines) line.forEach(([x, z], i) => i ? way.lineTo(x * 2, z * 2) : way.moveTo(x * 2, z * 2));
  stroke(way, 10, 1, PAPER);
  stroke(way, 6.5, 1, HERE);
  const marks = rings(data.road);
  pen.fill(marks);
  stroke(marks, 3.2);
  const last = lines.at(-1)?.at(-1);
  if (last) {
    const end = new Path2D();
    end.arc(last[0] * 2, last[1] * 2, 16, 0, 2 * Math.PI);
    pen.fillStyle = HERE;
    pen.fill(end);
    stroke(end, 4, 1, PAPER);
  }
  pen.restore();

  compass(pen, W - EDGE - 62, top + 72);
  pen.save();
  const step = 50 * k;
  pen.translate(EDGE + 4, bottom - 32);
  pen.font = `400 24px ${SERIF}`;
  pen.textAlign = 'center';
  pen.fillText('100 m', 2 * step, -15);
  pen.lineWidth = 1.6;
  pen.stroke(new Path2D(`M0 -4V10H${step * 4}V-4M0 2H${step * 4}`));
  for (const i of [0, 2]) pen.fillRect(step * i, 2, step, 8);
  pen.restore();
}

/** data: data/stamps.json. lines, words: see journey.js. stamps: the last ones, [{ box, svg, turn }], see stamps.js. */
async function draw({ data, lines, words, signature, stamps }) {
  const [canvas, pen] = sheet(W, H), [ink, heights] = await Promise.all(['ink.png', 'heights.svg'].map(name => load(`/island/${name}`).catch(() => null)));
  await Promise.all([300, 400].map(weight => document.fonts?.load(`${weight} 60px Literata`).catch(() => {})));
  pen.fillStyle = PAPER;
  pen.fillRect(0, 0, W, H);
  pen.lineCap = pen.lineJoin = 'round';
  pen.fillStyle = pen.strokeStyle = INK;

  const mark = await pressed({ box: [0, 0, 320, 320], svg: `<style>.shape { fill: ${PAPER} }</style>${seal(data.coast)}` }, 174, ink, 2);
  pen.save();
  pen.translate(W - EDGE - 87, 147);
  pen.rotate(-.17);
  pen.drawImage(mark, -87, -87);
  pen.restore();
  pen.font = `300 29px ${SERIF}`;
  // Long journeys break after the duration, keeping the distance and time together.
  const story = words && pen.measureText(words).width > 701 ? words.replace(', ', ',\n').split('\n') : words ? [words] : [];
  const title = 181 - story.length * 26;
  story.forEach((row, i) => pen.fillText(row, EDGE + 2, title + 56 + i * 38, 701));
  pen.font = `300 84px ${SERIF}`;
  pen.fillText('Island passport', EDGE, title, 697);
  const visits = stamps.slice(-2);
  const count = visits.length + (signature ? 1 : 0);
  chart(pen, data, lines, heights, 297, visits.length ? 908 : signature ? 997 : 1144);

  // One centred row. Reserve a slot for the signature only when the visitor included it.
  const step = count === 3 ? 311 : signature ? 395 : 352;
  const x = i => W / 2 + step * (i - (count - 1) / 2);
  for (const [i, stamp] of visits.entries()) {
    const [, , w, h] = stamp.box;
    const wide = Math.min(count === 3 ? 276 : 313, w * 232 / h);
    const image = await pressed(stamp, wide, ink, i);
    pen.save();
    pen.translate(x(i + (signature ? 1 : 0)), 1072 + (i % 2 ? -6 : 6));
    pen.rotate(stamp.turn * Math.PI / 180);
    pen.globalAlpha = .93;
    pen.drawImage(image, -image.width / 2, -image.height / 2);
    pen.restore();
  }
  if (signature) {
    const wide = count === 3 ? 292 : count === 2 ? 384 : 470;
    pen.save();
    pen.translate(x(0) - wide / 2, (visits.length ? 1060 : 1110) - wide * SHEET[1] / SHEET[0] / 2);
    pen.scale(wide / SHEET[0], wide / SHEET[0]);
    pen.fill(new Path2D(inkOf(signature)));
    pen.restore();
  }
  pen.textAlign = 'center';
  pen.lineWidth = 1.3;
  pen.font = `400 31px ${SERIF}`;
  pen.fillText(FOOT, W / 2, H - EDGE);
  pen.stroke(new Path2D(`M${EDGE} 1254H340M740 1254H${W - EDGE}`));
  for (const x of [350, W - 350]) pen.fill(new Path2D(`M${x} 1243l2 9 9 2-9 2-2 9-2-9-9-2 9-2z`));
  return canvas;
}

export async function keep(page) {
  const canvas = await draw(page), blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
  if (!blob) return;
  const file = new File([blob], NAME, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (error) { if (error.name === 'AbortError') return; }          // they have thought again
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: NAME });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
