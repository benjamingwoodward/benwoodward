// What the signs of the island show: Ben's photos, words, and small screens that move. The models leave flat faces free for them (k.panel in
// art/kit.py), and panels.js hangs them up. The words and photos come from data/story.ts.
import { photos, story } from '../data/story.ts';

const INK = '#2c3350', PAPER = '#fbf6e9', CREAM = '#f7ecd2', BOARD = '#15161b', RED = '#c8372c', BLUE = '#1c3f8f', GREEN = '#8dffc4', AMBER = '#ffb347';
const DISPLAY = '"National Park", "Trebuchet MS", sans-serif', TEXT = '"Letter Serif", Georgia, serif';
/** Has to be loaded before anything is written. */
export const FONTS = [`700 40px ${DISPLAY}`, `400 40px ${TEXT}`];

const photoOf = id => photos.find(photo => photo.id === id);
const figure = (id, i) => story.find(chapter => chapter.id === id).numbers[i].value;
const two = n => String(n).padStart(2, '0');

function background(pen, w, h, color) { pen.fillStyle = color; pen.fillRect(0, 0, w, h); }

/** One line around the point x, y, as large as `size` but never wider than `room`. */
function write(pen, words, x, y, size, room, color, font = DISPLAY, weight = 700) {
  const set = size => { pen.font = `${weight} ${size}px ${font}`; };
  set(size);
  set(size * Math.min(room / pen.measureText(words).width, 1));
  pen.fillStyle = color; pen.textAlign = 'center'; pen.textBaseline = 'alphabetic';
  pen.fillText(words, x, y + size * .35);
}

const words = (lines, { ink = INK, paper = PAPER, size = .8, font, weight } = {}) => ({
  show: () => 'words',
  draw(pen, w, h) {
    background(pen, w, h, paper);
    lines.forEach((line, i) => write(pen, line, w / 2, h * (i + .5) / lines.length, h / lines.length * size, w * .9, ink, font, weight));
  },
});

const ROLL = '0528M194$36K7';
/** A board of falling letters, as in old railway stations. When the car arrives, they roll until each has found its place. text(now): what it says then. */
const flaps = (cells, text) => ({
  glow: .16,
  show(now) {
    const goal = text(now).padStart(cells);
    return [...goal].map((letter, i) => now.since > .5 + i * .17 ? letter : ROLL[(Math.floor(now.since * 13) + i * 5) % ROLL.length]).join('');
  },
  draw(pen, w, h, shown) {
    const step = w * .96 / cells, wide = step * .9, tall = h * .80, top = (h - tall) / 2;
    background(pen, w, h, BOARD);
    [...shown].forEach((letter, i) => {
      const x = w * .02 + step * i + (step - wide) / 2;
      pen.fillStyle = '#2b2d35';
      pen.beginPath(); pen.roundRect(x, top, wide, tall, wide * .1); pen.fill();
      write(pen, letter, x + wide / 2, h / 2, tall * .88, wide * .92, CREAM);
      pen.fillStyle = BOARD;
      pen.fillRect(x, h / 2 - h * .012, wide, h * .024);
    });
  },
});

/** Glowing digits on black. */
const digits = (text, color = AMBER) => ({
  glow: .9, show: text,
  draw(pen, w, h, shown) { background(pen, w, h, BOARD); write(pen, shown, w / 2, h / 2, h * .82, w * .9, color); },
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
/** The seismometer draws how the road shakes under the car. Its newest point is on the right, where the needle is. */
const trace = {
  line: Array(LONG).fill(0), last: 0,
  show({ time, shaking }) {
    const tick = Math.floor(time * 12);
    if (tick !== this.last) { this.last = tick; this.line.push((tick % 2 ? 1 : -1) * shaking * (.5 + .5 * Math.sin(tick * 2.4))); this.line.shift(); }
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

/** What Pureflow made of a sample of water: one bar for each thing that was measured. */
const report = {
  show: () => 'report',
  draw(pen, w, h) {
    background(pen, w, h, PAPER);
    write(pen, 'Your water', w / 2, h * .13, h * .11, w * .8, BLUE);
    ['Hardness', 'Chlorine', 'Nitrate', 'Iron', 'Lead'].forEach((what, i) => {
      const y = h * (.30 + i * .125), share = [.62, .34, .48, .22, .10][i];
      pen.fillStyle = '#d9e4ef'; pen.fillRect(w * .44, y - h * .022, w * .46, h * .044);
      pen.fillStyle = BLUE; pen.fillRect(w * .44, y - h * .022, w * .46 * share, h * .044);
      write(pen, what, w * .25, y, h * .058, w * .34, INK, TEXT, 400);
    });
    write(pen, 'Good to drink', w / 2, h * .93, h * .07, w * .8, '#2f7a4d');
  },
};

/** 3:30:00 exactly when the car crosses the line. */
const FINISH = 344, SECONDS = 3.5 * 3600;
const raceTime = ({ s }) => { const t = Math.round(SECONDS - Math.max(FINISH - s, 0) * 2); return `${Math.floor(t / 3600)}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`; };
/** The clock of a hackathon runs backwards, and there is never enough on it. */
const timeLeft = ({ time }) => { const t = 9999 - Math.floor(time) % 9999; return `${two(Math.floor(t / 3600))}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`; };

/**
 * place: { name of the face: what it shows }. A face that has the same name as a photo needs no entry here.
 *   photo   with corners: only the part between these four points of it (upper left, upper right, lower right, lower left, from 0 to 1)
 *           with ink: only its dark lines, on whatever is behind it
 *   show(now), draw(pen, w, h, shown)   everything else. It is drawn again whenever show returns something new.
 *           now: { time, since (seconds since the car is here), s (road meter), age, shaking (0 to 1) }
 *   glow    0 to 1, for screens
 */
const SIGNS = {
  child: {
    sketch: { photo: photoOf('drawing') }, car: { photo: photoOf('wooden-car') }, weld: { photo: photoOf('welding') },
    note: { photo: photoOf('drawing'), corners: [[.1405, .2297], [.388, .2297], [.388, .4117], [.1405, .4117]], ink: true },
    warn: words(['could cause severe damage', 'to your nervous system if the', 'voltage is high enough'], { font: TEXT, weight: 400, size: .92 }),
  },
  shed: { arm: { photo: photoOf('robot-arm') }, seis: { photo: photoOf('seismometer') }, ecar: { photo: photoOf('electric-car') }, scope, trace, lcd: digits(({ shaking }) => `SHAKING ${(shaking * 9.9).toFixed(1)}`, '#e8f0ff') },
  shop: { counter: flaps(5, ({ since }) => String(Math.floor(Math.max(since - 1.4, 0) / 2.6)).padStart(5, '0')), screen: words(['New order!'], { ink: '#ffffff', paper: BLUE, size: .4 }) },
  hack: {
    win: { photo: photoOf('first-place') }, count: digits(timeLeft),
    board: { photo: photoOf('billboard'), corners: [[.0935, .1985], [.9605, .1950], [.9770, .3850], [.1060, .4080]] },
  },
  forest: { deer: { photo: photoOf('reindeer') }, sun: words([`${figure('finland', 0)} of sun in June`, `${figure('finland', 1)} in December`], { size: .62 }) },
  town: { roll: { photo: photoOf('rollerblades') } },
  finish: { run: { photo: photoOf('marathon') }, clock: digits(raceTime), finish: words(['FINISH'], { ink: PAPER, paper: BLUE }) },
  pure: { pure: { photo: photoOf('pureflow') }, sold: words(['SOLD'], { ink: RED }), report },
  redo: { n1: flaps(6, () => figure('redo', 0)), n2: flaps(6, () => figure('redo', 1)), n3: flaps(6, () => figure('redo', 2)) },
  defender: { plate: { show: ({ age }) => `BEN ${age}`, draw(pen, w, h, shown) { background(pen, w, h, PAPER); write(pen, shown, w / 2, h / 2, h * .95, w * .86, INK); } } },
};

/** What this face of a place shows, or null if nobody has thought of anything. */
export const signFor = (place, id) => SIGNS[place]?.[id] ?? (photoOf(id) ? { photo: photoOf(id) } : null);
