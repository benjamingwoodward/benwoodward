// A page of the passport as a picture, to keep or to show to somebody: the way over the island, the sentence about it, the last stamps and the signature. It is drawn here, in the browser of the
// visitor. A phone asks what to do with it, all others save it.
import { inkOf, SHEET } from './signature.js';

const [W, H, EDGE] = [1080, 1350, 84], NAME = 'ben-woodward-island-passport.png', FOOT = 'benwoodward.bio';
const PAPER = '#f9f6f7', INK = '#1d1f3a', DIM = '#63657e', BLUE = '#14306f', HERE = '#ff4f1f';                                      // as in styles/base.css
const SERIF = 'Literata, Georgia, serif';

async function load(src) { const image = new Image(); image.src = src; await image.decode(); return image; }
/** The words in as many lines as they need. */
function rows(pen, words, wide) {
  const lines = [''];
  for (const word of words.split(' ')) { const next = `${lines.at(-1)} ${word}`.trim(); if (pen.measureText(next).width > wide && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; }
  return lines;
}
const sheet = (w, h) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; return [canvas, canvas.getContext('2d')]; };

/** A stamp in worn ink, as in the passport. */
async function pressed({ box: [x, y, w, h], svg }, wide, ink, n) {
  const high = wide * h / w, [canvas, pen] = sheet(Math.round(wide), Math.round(high)), text = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${wide}" height="${high}" fill="none" stroke="${BLUE}" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`;
  pen.drawImage(await load(`data:image/svg+xml,${encodeURIComponent(text)}`), 0, 0, wide, high);
  if (!ink) return canvas;
  pen.globalCompositeOperation = 'destination-in';
  pen.translate(-120 * n - 40, -90 * n);
  pen.fillStyle = pen.createPattern(ink, 'repeat');
  pen.fillRect(0, 0, W, H);
  return canvas;
}

/** data: data/stamps.json. lines, words: see journey.js. stamps: the last ones, [{ box, svg, turn }], see stamps.js. */
async function draw({ data, lines, words, signature, stamps }) {
  const [canvas, pen] = sheet(W, H), [ink, heights] = await Promise.all(['ink.png', 'heights.svg'].map(name => load(`/island/${name}`).catch(() => null)));
  await document.fonts?.load(`300 60px Literata`).catch(() => { /* then Georgia */ });
  pen.fillStyle = PAPER;
  pen.fillRect(0, 0, W, H);
  if (heights) { pen.globalAlpha = .6; pen.drawImage(heights, -420, -160, 1900, 1900); pen.globalAlpha = 1; }
  pen.lineCap = pen.lineJoin = 'round';

  pen.textBaseline = 'alphabetic';
  pen.fillStyle = DIM;
  pen.font = `400 32px ${SERIF}`;
  pen.fillText('Passport', EDGE, EDGE + 26);
  pen.fillStyle = INK;
  pen.font = `300 58px ${SERIF}`;
  if (words) rows(pen, words, W - 2 * EDGE).forEach((line, i) => pen.fillText(line, EDGE, EDGE + 108 + i * 68));

  // the island: one half meter is so many pixels
  const k = 1.1, at = path => { pen.save(); pen.translate(W / 2 - 24, 690); pen.scale(k, k); path(); pen.restore(); }, polyline = points => { pen.beginPath(); points.forEach(([x, z], i) => pen[i ? 'lineTo' : 'moveTo'](x * 2, z * 2)); pen.stroke(); };
  at(() => {
    pen.strokeStyle = BLUE;
    pen.lineWidth = 3 / k;
    pen.stroke(new Path2D(data.coast));
    pen.globalAlpha = .5; pen.lineWidth = 1.6 / k; pen.setLineDash([5, 8]);
    polyline(Array.from({ length: data.road.length / 2 }, (_, i) => [data.road[i * 2] / 2, data.road[i * 2 + 1] / 2]));
    pen.globalAlpha = .86; pen.setLineDash([]); pen.strokeStyle = INK; pen.lineWidth = 3 / k;
    lines.forEach(polyline);
    const last = lines.at(-1)?.at(-1);
    if (last) { pen.globalAlpha = 1; pen.fillStyle = HERE; pen.beginPath(); pen.arc(last[0] * 2, last[1] * 2, 10 / k, 0, 7); pen.fill(); }
  });

  for (const [i, stamp] of stamps.entries()) {
    const wide = stamp.box[2] * 1.02, image = await pressed(stamp, wide, ink, i);
    pen.save();
    pen.translate(W - EDGE - 118 - (stamps.length - 1 - i) * 292, H - 236 + (i % 2 ? 0 : 14));
    pen.rotate(stamp.turn * Math.PI / 180);
    pen.globalAlpha = .93;
    pen.drawImage(image, -image.width / 2, -image.height / 2);
    pen.restore();
  }
  if (signature) {
    const wide = 380;
    pen.save();
    pen.translate(EDGE - 20, H - 330);
    pen.scale(wide / SHEET[0], wide / SHEET[0]);
    pen.fillStyle = INK;
    pen.fill(new Path2D(inkOf(signature)));
    pen.restore();
  }
  pen.fillStyle = INK;
  pen.font = `400 32px ${SERIF}`;
  pen.fillText(FOOT, EDGE, H - EDGE);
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
