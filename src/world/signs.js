// What the signs of the island show: Ben's photos, words, and small screens that move. The models leave flat faces free for them (k.panel in
// art/kit.py), and panels.js hangs them up. The words and photos come from data/story.ts.
import { links, photos, portraits, story } from '../data/story.ts';
import { orders, tremor } from './places/motion.js';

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

/** The name on a letter box. A click opens the page behind it, see touch.js. */
const link = (label, size) => ({ ...words([label], { size }), label, href: links.find(one => one.label === label).href });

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

/** Where the road begins: who lives here, and how to drive. The model has the same words for keys carved into it. */
const welcome = {
  glow: .15,                                           // the sun comes up behind it
  show: ({ touch }) => (touch ? 'finger' : 'keys'),
  draw(pen, w, h, shown) {
    const step = h * .229, key = h * .203, x0 = w * .296, y0 = h * .772, left = w * (shown === 'keys' ? .5635 : .505);
    background(pen, w, h, PAPER);
    write(pen, 'Ben Woodward', w / 2, h * .17, h * .25, w * .84, INK);
    pen.fillStyle = RED; pen.fillRect(w * .08, h * .29, w * .84, h * .024);
    pen.fillStyle = INK;
    if (shown === 'keys') for (const [i, j, turn] of [[0, -1, 0], [-1, 0, -90], [0, 0, 180], [1, 0, 90]]) {
      pen.save();
      pen.translate(x0 + i * step, y0 + j * step); pen.rotate(turn * Math.PI / 180);
      pen.fillStyle = INK; pen.fillRect(-key / 2, -key / 2, key, key);
      pen.fillStyle = PAPER; pen.beginPath(); pen.moveTo(-key * .3, key * .2); pen.lineTo(key * .3, key * .2); pen.lineTo(0, -key * .3); pen.fill();
      pen.restore();
    } else {                                           // where the finger comes down, and where it goes
      pen.strokeStyle = INK; pen.lineWidth = h * .025; pen.lineCap = pen.lineJoin = 'round';
      pen.beginPath(); pen.arc(x0, y0 - step * .4, step * 1.05, 0, Math.PI * 2); pen.stroke();
      pen.beginPath(); pen.arc(x0 + step * .4, y0 - step * .75, step * .4, 0, Math.PI * 2); pen.fill();
      pen.beginPath(); pen.moveTo(x0, y0 - step * .4); pen.lineTo(x0 + step * .4, y0 - step * .75); pen.stroke();
    }
    pen.fillStyle = INK; pen.textAlign = 'left'; pen.textBaseline = 'alphabetic';
    pen.font = `700 ${h * .188}px ${DISPLAY}`;
    (shown === 'keys' ? ['Arrow', 'keys', 'drive.'] : ['Drag', 'to', 'drive.']).forEach((line, i) => pen.fillText(line, left, h * (.534 + i * .188), w * .92 - left));
  },
};

/** The small board after the gate: what else the car can do. */
const hints = {
  glow: .15, honks: true,
  show: ({ touch }) => (touch ? 'finger' : 'keys'),
  draw(pen, w, h, shown) {
    pen.font = `700 100px ${DISPLAY}`;
    const long = words => pen.measureText(words).width / 100, lines = shown === 'keys' ? [['H', 'honks.'], ['Space', 'hops.']] : [['', 'Tap: honk.'], ['', 'Tap tap: hop.']];
    const keys = lines.map(([key]) => (key ? Math.max(long(key) * .84 + .4, 1.1) : 0)), starts = keys.map(key => key && key + .28);                   // all in heights of a letter
    const wide = Math.max(...lines.map(([, words], i) => starts[i] + long(words))), size = Math.min(w * .9 / wide, h * .36), left = (w - wide * size) / 2;
    background(pen, w, h, PAPER);
    lines.forEach(([key, words], i) => {
      const y = h * (.29 + i * .42);
      pen.fillStyle = INK; pen.fillRect(left, y - size * .55, keys[i] * size, size * 1.1);
      if (key) write(pen, key, left + keys[i] * size / 2, y, size * .84, w, PAPER);
      pen.font = `700 ${size}px ${DISPLAY}`; pen.fillStyle = INK; pen.textAlign = 'left';
      pen.fillText(words, left + starts[i] * size, y + size * .35);
    });
  },
};

const ROLL = '0528M194$36K7';
/** A board of falling letters, as in old railway stations. When the car arrives, they roll until each has found its place. text(now): what it says then. */
const flaps = (cells, text) => ({
  glow: .16, reach: 36,                                // soon enough that they stand still when a car at full speed can read them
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
      pen.beginPath(); (pen.roundRect ?? pen.rect).call(pen, x, top, wide, tall, wide * .1); pen.fill();
      write(pen, letter, x + wide / 2, h / 2, tall * .88, wide * .92, CREAM);
      pen.fillStyle = BOARD;
      pen.fillRect(x, h / 2 - h * .012, wide, h * .024);
    });
  },
});

/** The counter of the shop: one more with every ring of the bell. Only the flaps that change roll. */
const counter = {
  ...flaps(5),
  show() {
    const [last, now] = [orders.count - 1, orders.count].map(n => String(Math.max(n, 0)).padStart(5, '0')), { since } = orders;
    return [...now].map((letter, i) => (letter === last[i] || since > .35 + i * .12 ? letter : ROLL[(Math.floor(since * 13) + i * 5) % ROLL.length])).join('');
  },
};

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
/** The seismometer draws how the road shakes under the car. Its newest point is on the right, where the needle is (see places/shed.js). */
const trace = {
  line: Array(LONG).fill(0), last: 0,
  show({ time }) {
    const tick = Math.floor(time * 12);
    if (tick !== this.last) { this.last = tick; this.line.push(tremor.now); this.line.shift(); }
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

/** The clock at the finish: three and a half hours when the car crosses the line. Two meters of road count as a minute. */
const FINISH = 344, MINUTES = 210;
const raceTime = ({ s, time }) => { const t = Math.round(MINUTES - Math.max(FINISH - s, 0) / 2); return `${Math.floor(t / 60)}${time * 2 % 2 < 1 ? ':' : ' '}${two(t % 60)}`; };
/** The clock of a hackathon runs backwards, and there is never enough on it. */
const timeLeft = ({ time }) => { const t = 9999 - Math.floor(time) % 9999; return `${two(Math.floor(t / 3600))}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`; };

/**
 * place: { name of the face: what it shows }. A face that has the same name as a photo needs no entry here.
 *   photo   with corners: only the part between these four points of it (upper left, upper right, lower right, lower left, from 0 to 1)
 *           with ink: only its dark lines, on whatever is behind it
 *   show(now), draw(pen, w, h, shown)   everything else. It is drawn again whenever show returns something new.
 *           now: { time, since (seconds since the car is here), s (road meter), age, shaking (0 to 1), touch (the visitor drives with a finger) }
 *   glow    0 to 1, for screens
 *   href, label   where a click leads, and what the mouse says to that
 *   honks   a click on it honks
 */
const SIGNS = {
  start: { sign: welcome, hints },
  way: { way1: way('Workshop', false), way2: way('Town', false), way3: way('Sauna'), way4: way('River', false), way5: way('River', false) },
  child: {
    sketch: { photo: photoOf('drawing') }, car: { photo: photoOf('wooden-car') }, weld: { photo: photoOf('welding') },
    note: { photo: photoOf('drawing'), corners: [[.1405, .2297], [.388, .2297], [.388, .4117], [.1405, .4117]], ink: true },
    warn: words(['could cause severe damage', 'to your nervous system if the', 'voltage is high enough'], { font: TEXT, weight: 400, size: .92 }),
  },
  shed: { arm: { photo: photoOf('robot-arm') }, seis: { photo: photoOf('seismometer') }, ecar: { photo: photoOf('electric-car') }, scope, trace, lcd: digits(({ shaking }) => `SHAKING ${(shaking * 9.9).toFixed(1)}`, '#e8f0ff') },
  shop: { counter },
  hack: {
    win: { photo: photoOf('first-place') }, count: digits(timeLeft),
    board: { photo: photoOf('billboard'), corners: [[.0935, .1985], [.9605, .1950], [.9770, .3850], [.1060, .4080]] },
  },
  west: { river: { photo: photoOf('tampere') } },
  forest: { deer: { photo: photoOf('reindeer') }, sun: words([`${figure('finland', 0)} of sun in June`, `${figure('finland', 1)} in December`], { size: .62 }) },
  town: { roll: { photo: photoOf('rollerblades') } },
  finish: { run: { photo: photoOf('marathon') }, clock: digits(raceTime), finish: words(['FINISH'], { ink: PAPER, paper: BLUE }) },
  pure: { pure: { photo: photoOf('pureflow') }, sold: words(['SOLD'], { ink: RED }), report },
  redo: { n1: flaps(6, () => figure('redo', 0)), n2: flaps(6, () => figure('redo', 1)), n3: flaps(6, () => figure('redo', 2)) },
  top: {
    me: { photo: portraits[0], glow: .12 },              // it hangs in the shade, and the face should be seen
    next: words(['To be continued'], { size: .62 }),          // the storefront stands beside it, so nothing here may sound unfinished
    link1: link('LinkedIn', .7), link2: link('X', .8), link3: link('GitHub', .7),
  },
  defender: { plate: { show: ({ age }) => `BEN ${age}`, draw(pen, w, h, shown) { background(pen, w, h, PAPER); write(pen, shown, w / 2, h / 2, h * .95, w * .86, INK); } } },
};

/** What this face of a place shows, or null if nobody has thought of anything. */
export const signFor = (place, id) => SIGNS[place]?.[id] ?? (photoOf(id) ? { photo: photoOf(id) } : null);
