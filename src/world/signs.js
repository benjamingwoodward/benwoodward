// What the signs of the island show: Ben's photos, words, and small screens that move. The models leave flat faces free for them (k.panel in
// art/kit.py), and panels.js hangs them up. The words and photos come from data/story.ts.
import { photos } from '../data/story.ts';
import { screens } from './screens.js';

const INK = '#2c3350', PAPER = '#fbf6e9', CREAM = '#f7ecd2', BOARD = '#15161b', RED = '#c8372c', GREEN = '#8dffc4', AMBER = '#ffb347';
const DISPLAY = '"National Park", "Trebuchet MS", sans-serif', TEXT = '"Letter Serif", Georgia, serif';
/** Has to be loaded before anything is written. */
export const FONTS = [`700 40px ${DISPLAY}`, `400 40px ${TEXT}`];

export const photoOf = id => photos.find(photo => photo.id === id);

function background(pen, w, h, color) { pen.fillStyle = color; pen.fillRect(0, 0, w, h); }

/** One line around the point x, y, as large as `size` but never wider than `room`. */
function write(pen, words, x, y, size, room, color, font = DISPLAY, weight = 700) {
  const set = size => { pen.font = `${weight} ${size}px ${font}`; };
  set(size);
  set(size * Math.min(room / pen.measureText(words).width, 1));
  pen.fillStyle = color; pen.textAlign = 'center'; pen.textBaseline = 'alphabetic';
  pen.fillText(words, x, y + size * .35);
}

/** A signpost. The arrow belongs to the word: a line with two short strokes, as high as a small letter. */
const way = (name, right = true) => ({
  show: () => name,
  draw(pen, w, h) {
    pen.font = `700 100px ${DISPLAY}`;
    const long = pen.measureText(name).width / 100, all = long + 1.1, size = Math.min(w * .9 / all, h * .8);
    const left = (w - all * size) / 2, end = right ? left + all * size : left, back = right ? -size : size, y = h / 2;
    background(pen, w, h, CREAM);
    write(pen, name, left + (right ? long / 2 : all - long / 2) * size, y, size, w, INK);
    pen.strokeStyle = INK; pen.lineWidth = size * .12; pen.lineCap = pen.lineJoin = 'round';
    pen.beginPath();
    pen.moveTo(end + back * .85, y); pen.lineTo(end, y);
    pen.moveTo(end + back * .28, y - size * .25); pen.lineTo(end, y); pen.lineTo(end + back * .28, y + size * .25);
    pen.stroke();
  },
});

/** Glowing digits on black. Each has a place of its own, so nothing wobbles while the time runs. A blank is as wide as a colon. */
const digits = (text, color = AMBER) => ({
  glow: .9, show: text,
  draw(pen, w, h, shown) {
    const widths = [...shown].map(sign => ': .'.includes(sign) ? .5 : 1), all = widths.reduce((sum, width) => sum + width, 0), cell = Math.min(w * .92 / all, h * .5);
    let x = (w - all * cell) / 2;
    background(pen, w, h, BOARD);
    [...shown].forEach((sign, i) => { write(pen, sign, x + widths[i] * cell / 2, h / 2, cell * 1.65, cell, color); x += widths[i] * cell; });
  },
});

/** The screen of the oscilloscope: a wave that wanders. */
const scope = {
  glow: .9, show: ({ time }) => Math.floor(time * 12),
  draw(pen, w, h, tick) {
    background(pen, w, h, '#0b2a24');
    pen.strokeStyle = 'rgb(141 255 196 / .22)'; pen.lineWidth = w * .006;
    pen.beginPath();
    for (let i = 1; i < 8; i++) { pen.moveTo(w * i / 8, 0); pen.lineTo(w * i / 8, h); }
    for (let i = 1; i < 6; i++) { pen.moveTo(0, h * i / 6); pen.lineTo(w, h * i / 6); }
    pen.stroke();
    pen.strokeStyle = GREEN; pen.lineWidth = w * .024; pen.lineJoin = 'round';
    pen.beginPath();
    for (let i = 0; i <= 60; i++) { const t = i / 60 * 12 + tick * .3; pen.lineTo(w * i / 60, h * (.5 + .27 * Math.sin(t) * (.7 + .3 * Math.sin(t * .23)) + .06 * Math.sin(t * 3))); }
    pen.stroke();
  },
};

const LONG = 70;
/** Where the needle of the seismometer is. shaking: 0 when everything is still, 1 when a car drives by. */
export const swing = (time, shaking) => shaking * (.65 * Math.sin(time * 10) + .35 * Math.sin(time * 17));
/** The seismometer draws how the ground shakes under the car. Its newest point is on the right, where the needle is. */
const trace = {
  line: Array(LONG).fill(0), last: 0,
  show({ time, shaking }) {
    const tick = Math.floor(time * 12);
    if (tick !== this.last) { this.last = tick; this.line.push(Math.min(Math.max(swing(time, shaking), -1.12), 1.12)); this.line.shift(); }
    return tick;
  },
  draw(pen, w, h) {
    background(pen, w, h, '#fdf5e0');
    pen.strokeStyle = 'rgb(143 180 220 / .6)'; pen.lineWidth = h * .012;
    pen.beginPath();
    for (let i = 1; i < 5; i++) { pen.moveTo(0, h * i / 5); pen.lineTo(w, h * i / 5); }
    pen.stroke();
    pen.strokeStyle = RED; pen.lineWidth = h * .035; pen.lineJoin = 'round';
    pen.beginPath();
    this.line.forEach((v, i) => pen.lineTo(w * .906 * i / (LONG - 1), h * (.5 - .42 * v)));
    pen.stroke();
  },
};

/**
 * place: { name of the face: what it shows }. A face that has the same name as a photo needs no entry here.
 *   photo   with corners: only the part between these four points of it (upper left, upper right, lower right, lower left, from 0 to 1)
 *           with ink: only its dark lines, on whatever is behind it
 *   show(now), draw(pen, w, h, shown)   everything else. It is drawn again whenever show returns something new.
 *           now: { time, since (seconds since the car is here), s (road meter), age, shaking (0 to 1, more after a hop), touch (the visitor drives with a finger) }
 *   glow    0 to 1, for screens
 *   screen  true for one that is lit from behind: its edges are straight, and it goes on in a power cut, see look/power.js
 *   pixels  how wide it is drawn at most, for large boards that change often
 *   href, label   where a click leads, and what the mouse says to that
 */
const SIGNS = {
  way: { way3: way('Sauna'), way4: way('River', false), way5: way('River', false) },
  ch_workshop: { arm: { photo: photoOf('robot-arm') }, scope, trace, lcd: digits(({ shaking }) => `SHAKING ${(shaking * 9.9).toFixed(1)}`, '#e8f0ff') },
  ch_hackathon: screens,
  defender: { plate: { show: ({ age }) => `BEN ${age}`, draw(pen, w, h, shown) { background(pen, w, h, PAPER); write(pen, shown, w / 2, h / 2, h * .95, w * .86, INK); } } },
};

/** What the counters of the chapters say right now, see acts.js. */
export const COUNTS = {};
/** The ground under the seismometer. shock: how much something has just shaken it, besides the car that rolls by. swing: where its needle is now, -1 to 1 or a little more. */
export const GROUND = { shock: 0, swing: 0 };
/** A sheet of graph paper with a pencil sketch, for photos that do not exist yet. */
const sheet = {
  show: () => 'paper',
  draw(pen, w, h) {
    const s = Math.min(w, h) / 12, line = (points, wide) => { pen.lineWidth = wide; pen.beginPath(); points.forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](w * x, h * y)); pen.stroke(); };
    background(pen, w, h, PAPER); pen.strokeStyle = 'rgb(28 63 143 / .28)'; pen.lineWidth = Math.max(s * .05, 1);
    for (let x = s / 2; x < w; x += s) { pen.beginPath(); pen.moveTo(x, 0); pen.lineTo(x, h); pen.stroke(); }
    for (let y = s / 2; y < h; y += s) { pen.beginPath(); pen.moveTo(0, y); pen.lineTo(w, y); pen.stroke(); }
    pen.strokeStyle = 'rgb(44 51 80 / .8)'; pen.lineJoin = pen.lineCap = 'round';
    line([[.1, .74], [.26, .46], [.34, .58], [.52, .26], [.7, .60], [.77, .50], [.9, .74]], s * .16); line([[.08, .75], [.92, .745]], s * .12); line([[.45, .39], [.5, .43], [.54, .37], [.585, .42]], s * .09);
    pen.lineWidth = s * .12; pen.beginPath(); pen.arc(w * .78, h * .25, s * .8, 0, 7); pen.stroke();
  },
};
/** What this face of a place shows, or null if nobody has thought of anything. Chapters write `photo:marathon`, `num:laps`, and `ask:shanghai` for a photo that Ben may add. */
export const signFor = (place, id) => {
  const [kind, name] = id.includes(':') ? id.split(':') : ['', id];
  if (kind === 'num') return { ...digits(() => COUNTS[name] ?? '0', CREAM), glow: .6, reach: 1e6 };
  if (kind === 'ask') return sheet;
  return SIGNS[place]?.[name] ?? (photoOf(name) ? { photo: photoOf(name) } : kind ? sheet : null);
};
