// The two screens of the eighth chapter that say something: the big one above the stage, and the laptop that is the last light in the hall. panels.js hangs them up and draws them again whenever `show` returns
// something new. What is on them right now stands in SCREENS, and places/hackathon.js decides that.
const INK = '#2c3350', CREAM = '#fff1d3', PAPER = '#fdf7ea', NIGHT = '#12131b', AMBER = '#ffb45a', TEAL = '#2b8f84', MINT = '#c4e6d9', DAY = '#dfd3bd', PALE = '#ede4d3', CLAY = '#d9693f';
const DISPLAY = '"National Park", "Trebuchet MS", sans-serif', TAU = 2 * Math.PI;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = t => t * t * (3 - 2 * t);

/**
 * hall: 'clock', 'off' or 'medbook'. left: seconds until the deadline. talks: how loud the call is, 0 to 1. booked: how far the day is filled in, 0 to 1. day: which one, and next: how many of those that follow, one a month
 * laptop: 'works', 'stuck', 'again', 'runs' or 'done'. press: how far down the button is, 0 to 1
 */
export const SCREENS = { hall: 'clock', left: 540, talks: 0, booked: 0, day: 13, next: 0, laptop: 'works', press: 0 };

const fill = (pen, color, x, y, w, h, r = 0) => { pen.fillStyle = color; pen.beginPath(); if (r && pen.roundRect) pen.roundRect(x, y, w, h, r); else pen.rect(x, y, w, h); pen.fill(); };
const ring = (pen, color, x, y, r, wide, from = 0, to = TAU) => { pen.strokeStyle = color; pen.lineWidth = wide; pen.lineCap = 'round'; pen.beginPath(); pen.arc(x, y, r, from, to); pen.stroke(); };
const line = (pen, color, wide, ...points) => { pen.strokeStyle = color; pen.lineWidth = wide; pen.lineCap = pen.lineJoin = 'round'; pen.beginPath(); points.forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](x, y)); pen.stroke(); };
/** One line of words. size: as in CSS, y: the middle of the capitals. */
function write(pen, words, x, y, size, color, align = 'center') { pen.font = `700 ${size}px ${DISPLAY}`; pen.fillStyle = color; pen.textAlign = align; pen.textBaseline = 'alphabetic'; pen.fillText(words, x, y + size * .35); }
const tick = (pen, color, x, y, size, wide) => line(pen, color, wide, [x - size * .5, y + size * .02], [x - size * .13, y + size * .38], [x + size * .5, y - size * .36]);

const COLUMNS = 6, ROWS = 4, taken = i => (i * 7 + 3) % 5 < 2;
/** The day of the n-th visit after the first one: about as far from it as one row, and never one that is taken. */
function visit(day, n) { let i = day + n * 5; while (taken(i % (COLUMNS * ROWS))) i++; return i % (COLUMNS * ROWS); }
/** The call on the left, the calendar on the right. */
function medbook(pen, w, h, tock) {
  const { talks, booked, day, next } = SCREENS, u = h / 100, left = 9 * u, wide = 88 * u;
  fill(pen, PAPER, 0, 0, w, h);
  write(pen, 'MedBook', left, 19 * u, 21 * u, INK, 'left');
  fill(pen, MINT, left, 37 * u, wide, 50 * u, 8 * u);
  fill(pen, TEAL, left + 6 * u, 52 * u, 20 * u, 20 * u, 10 * u);                                             // somebody is on the phone, and it is a machine
  pen.save(); pen.translate(left + 16 * u, 62 * u); pen.rotate(-.75); fill(pen, PAPER, -6 * u, -1.8 * u, 12 * u, 3 * u, 1.5 * u); fill(pen, PAPER, -6.4 * u, -1.8 * u, 4 * u, 5.4 * u, 1.4 * u); fill(pen, PAPER, 2.4 * u, -1.8 * u, 4 * u, 5.4 * u, 1.4 * u); pen.restore();
  for (let i = 0; i < 13; i++) {
    const far = Math.abs(i - 6) / 7, own = .5 + .5 * Math.sin(tock * (1.1 + i * .13) + i * 2.1), tall = (4 + (30 * talks * own + 3) * (1 - far * far)) * u;
    fill(pen, i % 4 === 3 ? CLAY : TEAL, left + (33 + i * 4) * u, 62 * u - tall / 2, 2.2 * u, tall, 1.1 * u);
  }
  const x0 = left + wide + 14 * u, room = w - 9 * u - x0, gap = 2.6 * u, cell = (room - gap * (COLUMNS - 1)) / COLUMNS, high = (h - 9 * u - 20 * u - gap * (ROWS - 1)) / ROWS;
  for (let i = 0; i < COLUMNS; i++) fill(pen, '#8c8576', x0 + i * (cell + gap) + cell * .3, 11.5 * u, cell * .4, 2.6 * u, 1.3 * u);
  for (let i = 0; i < COLUMNS * ROWS; i++) {
    const x = x0 + (i % COLUMNS) * (cell + gap), y = 20 * u + Math.floor(i / COLUMNS) * (high + gap);
    fill(pen, i < 3 ? PALE : DAY, x, y, cell, high, 2.4 * u);
    if (taken(i)) { fill(pen, '#ab9c83', x + cell * .16, y + high * .56, cell * .5, 2 * u, u); if (i % 3) fill(pen, '#ab9c83', x + cell * .16, y + high * .74, cell * .34, 2 * u, u); }
  }
  const mark = (i, grow, color) => {
    if (grow <= 0) return;
    const k = grow < .6 ? 1.12 * smooth(grow / .6) : 1.12 - .12 * smooth((grow - .6) / .4), x = x0 + (i % COLUMNS) * (cell + gap) + cell / 2, y = 20 * u + Math.floor(i / COLUMNS) * (high + gap) + high / 2;
    fill(pen, color, x - cell * k / 2, y - high * k / 2, cell * k, high * k, 2.6 * u); tick(pen, PAPER, x, y, high * .52 * k, 2.6 * u);
  };
  mark(day, booked, TEAL);
  for (let i = 1; i <= Math.ceil(next); i++) mark(visit(day, i), clamp(next - i + 1), '#6fb7a8');
}
/** How much time is left. Each digit has a place of its own, so that nothing wobbles. */
function countdown(pen, w, h, left) {
  const words = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(Math.floor(left % 60)).padStart(2, '0')}`, cell = h * .47; let x = w / 2 - cell * 2.24;
  fill(pen, NIGHT, 0, 0, w, h);
  for (const sign of words) { const wide = sign === ':' ? cell * .48 : cell; write(pen, sign, x + wide / 2, h * .47, cell * 1.62, CREAM); x += wide; }
  fill(pen, '#34333f', w * .21, h * .885, w * .58, h * .022, h * .011); fill(pen, AMBER, w * .21, h * .885, w * .58 * clamp(1 - left / 3600), h * .022, h * .011);
}
const hall = {
  glow: .15, screen: true, reach: 80, pixels: 1280,
  show: ({ time }) => { const { hall: what, left, talks, booked, next } = SCREENS; return what === 'clock' ? Math.ceil(left) : what === 'off' ? 'off' : `medbook ${talks > .01 ? Math.floor(time * 12) : ''} ${talks.toFixed(1)} ${booked.toFixed(2)} ${next.toFixed(2)}`; },
  draw(pen, w, h, shown) {
    if (SCREENS.hall === 'clock') countdown(pen, w, h, Math.ceil(SCREENS.left)); else if (SCREENS.hall === 'off') fill(pen, '#070818', 0, 0, w, h); else medbook(pen, w, h, SCREENS.talks > .01 ? parseInt(String(shown).slice(8)) || 0 : 0);
  },
};

const CODE = [[.06, .40, INK], [.12, .62, CLAY], [.12, .46, INK], [.18, .70, TEAL], [.18, .38, INK], [.12, .30, CLAY], [.06, .54, INK], [.12, .66, TEAL], [.18, .52, INK], [.06, .22, CLAY], [.12, .48, INK]];
/** Lines of code that wander up, as long as somebody works on it. */
function code(pen, w, h, far, faint = 1) {
  const high = h / 8.4, first = Math.floor(far), rest = far - first;
  pen.globalAlpha = faint;
  for (let i = -1; i < 9; i++) { const [a, b, color] = CODE[((first + i) % CODE.length + CODE.length) % CODE.length]; fill(pen, color, w * a, (i - rest + .7) * high, w * (b - a) * 1.15, high * .36, high * .18); }
  pen.globalAlpha = 1;
}
const laptop = {
  glow: .19, screen: true, reach: 40, pixels: 640,
  show: ({ time }) => { const { laptop: what, press } = SCREENS; return what === 'stuck' || what === 'done' ? what : `${what} ${Math.floor(time * (what === 'works' ? 6 : 12))} ${press.toFixed(1)}`; },
  draw(pen, w, h, shown) {
    const { laptop: what, press } = SCREENS, tock = parseInt(String(shown).split(' ')[1]) || 0, x = w / 2, y = h / 2;
    fill(pen, CREAM, 0, 0, w, h);
    if (what === 'works') { code(pen, w, h, tock / 18); return; }
    if (what === 'stuck') { code(pen, w, h, 4, .22); ring(pen, CLAY, x, y, h * .24, h * .05); line(pen, CLAY, h * .055, [x, y - h * .11], [x, y + h * .03]); fill(pen, CLAY, x - h * .031, y + h * .09, h * .062, h * .062, h * .031); return; }
    if (what === 'done') { fill(pen, TEAL, x - h * .28, y - h * .28, h * .56, h * .56, h * .28); tick(pen, PAPER, x, y, h * .30, h * .065); return; }
    if (what === 'runs') { ring(pen, '#ecd7af', x, y, h * .24, h * .06); ring(pen, TEAL, x, y, h * .24, h * .06, tock * .55, tock * .55 + 1.9); return; }
    const calls = .5 + .5 * Math.sin(tock * .42), k = 1 - .06 * press, wide = w * .86 * k, high = h * .46 * k, low = h * .035 * (1 - press);                                       // the button: it waits, and it breathes
    pen.globalAlpha = (.10 + .30 * calls) * (1 - press); fill(pen, AMBER, x - wide / 2 - h * .06, y - high / 2 - h * .06, wide + h * .12, high + h * .14, h * .17); pen.globalAlpha = 1;
    fill(pen, '#1c2136', x - wide / 2, y - high / 2 + low, wide, high, h * .12); fill(pen, press > .5 ? TEAL : INK, x - wide / 2, y - high / 2 - low * .3, wide, high, h * .12);
    write(pen, 'Try again.', x, y - low * .3, h * .27 * k, CREAM);
  },
};
export const screens = { hall, try: laptop };
