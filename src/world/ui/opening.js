// The opening. While the island loads, a line drawing of it is made on the sheet. Then the island itself takes its place and looks just the
// same, so nobody sees it happen. At last the name gets its paint, and the button.
import { fresh, paint, pull } from './brush.js';
import { paintButton, pigments } from './paints.js';

const SLOWEST = 1 / 1.8, HURRY = 1 / .9;               // shares of the drawing per second at most: so long as the island loads, and once it waits
const FADE = 600;                                      // milliseconds in which the drawing gives way, as in hud.css
const PEN = 1.1, THINNEST = .85;                       // how wide a line is: in decimeters of the island, and in pixels at least, as in ../look/drawing/sheet.js

/** reduced: the visitor asked for less motion. clear(): called when nothing covers the island any more. Returns { loading(share), begin(), finish(), measure(), stop() }. */
export function makeOpening(section, hud, { reduced, clear }) {
  const drawing = hud.querySelector('.drawing'), name = hud.querySelector('h1'), steps = [...hud.querySelectorAll('.soon span')], places = [...hud.querySelectorAll('.names li')];
  let coat = null;                                     // the paint inside the name: the size it was made for, and the address of its image
  let drawn = reduced ? 1 : +getComputedStyle(drawing).getPropertyValue('--drawn'), aim = Math.max(drawn, .3), last = performance.now(), frame = 0, timer = 0, ready = false, over = false;

  // The name can change its size: with the window, on the ending, or when its font arrives late. Its paint grows with it, and is then made again as sharp as before.
  const watcher = new ResizeObserver(() => { if (name.offsetWidth && (name.offsetWidth !== coat.width || name.offsetHeight !== coat.height)) paintName(0); });

  /** Draws on, a little with every frame, until the island is there and the drawing is complete. */
  function draw(now) {
    const live = ready && section.dataset.state === 'live';
    drawn = Math.min(drawn + (now - last) / 1000 * (live ? HURRY : SLOWEST), live ? 1 : aim);
    last = now;
    drawing.style.setProperty('--drawn', drawn.toFixed(4));
    const far = reduced && !live ? Math.min(aim, .99) : drawn, step = steps.findLast(({ dataset }) => far >= +dataset.from);          // with less motion the drawing is complete at once
    for (const each of steps) each.hidden = each !== step;
    write(drawn);
    if (!live || drawn < 1) { frame = requestAnimationFrame(draw); return; }
    hud.dataset.live = '';
    timer = setTimeout(finish, reduced ? 0 : FADE);
  }
  /** The names of the places are written one after the other, along the road. */
  function write(share) { for (const place of places) if (share >= +place.dataset.from) place.dataset.written = ''; }
  drawing.style.animation = 'none';                    // the style sheet began to draw before this script was here
  draw(last);

  /** The drawing has given way, or the visitor drives already: nothing is left to wait for. */
  function finish() {
    if (over) return;
    over = true;
    stop();
    write(1);
    hud.dataset.live = hud.dataset.ready = '';
    clear();
    paintName(reduced ? 0 : 900);
    watcher.observe(name);
    hud.querySelectorAll('.opening .drive canvas').forEach(canvas => canvas.clientWidth && paintButton(canvas, reduced ? 0 : 450));
  }
  function stop() { cancelAnimationFrame(frame); clearTimeout(timer); watcher.disconnect(); }

  /** The paint inside the letters: three broad pulls in cream, as an image that is slid in from the left. time: how many milliseconds that takes, 0 for at once. */
  function paintName(time) {
    const { offsetWidth: width, offsetHeight: height } = name, broad = height * .42, reach = width + broad * 3, canvas = document.createElement('canvas'), ctx = fresh(canvas, reach, height);
    const rows = [.2, .5, .8].map((y, i) => pull(`M${-broad} ${height * y}L${reach - broad * [.4, 0, .9][i]} ${height * (y - .02)}`, broad, pigments.cream, { seed: 5 + i, dry: .3 }));
    paint(ctx, rows);
    const next = coat = { width, height, address: coat?.address };
    canvas.toBlob(image => {
      if (!image || coat !== next) return;             // the name has changed once more
      URL.revokeObjectURL(next.address);
      next.address = URL.createObjectURL(image);
      name.style.setProperty('--coat', `url("${next.address}")`);
      name.style.setProperty('--reach', `${reach / height}em`);
      name.dataset.coat = '';
      name.getAnimations().forEach(slide => slide.cancel());
      if (time) name.animate([{ backgroundPositionX: `${-reach}px` }, { backgroundPositionX: '0px' }], { duration: time, easing: 'cubic-bezier(.4, 0, .4, 1)' });
    });
  }

  return {
    /** How much of the island has arrived, from 0 to 1. */
    loading(share) { aim = Math.max(aim, share); },
    /** The island is there. It may take the place of the drawing as soon as that is complete. */
    begin() { ready = true; },
    finish, stop,
    /** The window has another size. The lines stay as wide as those of the island. */
    measure() {
      for (const svg of drawing.children) {
        const { width, height } = svg.getBoundingClientRect(), box = svg.viewBox.baseVal;
        if (width) drawing.style.setProperty('--pen', Math.max(PEN, THINNEST / Math.min(width / box.width, height / box.height)).toFixed(3));
      }
    },
  };
}
