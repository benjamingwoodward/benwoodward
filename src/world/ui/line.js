// The road line under the picture: two thin lines, like a road on a plan. Behind the car they fill with paint, in the color of each chapter.
import { fresh, paint, pull } from './brush.js';
import { colorOf, paintView, pigments } from './paints.js';

const JUMP = 6;                                        // meters: whoever gets farther than that at once has not driven

/** story: see ../story.js. Returns the line and what it knows about the road: { where, reach, finish, repaint, driven() }. */
export function makeLine(hud, { story, reduced }) {
  const track = hud.querySelector('.track'), canvas = track.querySelector('canvas'), length = +track.dataset.length;
  const stops = id => hud.querySelectorAll(`[data-stop="${id}"]`), painted = new Uint8Array(Math.ceil(length));        // one mark for every meter of road with paint on it
  let at = -1, ctx = null, chapters = [], stopPainting = () => {};

  const stretches = story.map(({ id, from, to }) => ({ id, from, to: Math.min(to, length) }));
  /** Paints the road from meter a to meter b. */
  function cover(a, b) {
    if (!ctx) return;
    stretches.forEach(({ from, to }, i) => { if (b > from && a < to) chapters[i].paint(ctx, Math.max((a - from) / (to - from), 0), Math.min((b - from) / (to - from), 1)); });
  }
  /** The painted parts of the road, as [from, to] in meters. */
  function driven() {
    const parts = [];
    painted.forEach((yes, m) => { if (yes) if (parts.at(-1)?.[1] === m) parts.at(-1)[1]++; else parts.push([m, m + 1]); });
    return parts;
  }
  function mark(a, b) {
    for (let m = Math.max(Math.floor(a), 0); m < Math.min(b, painted.length); m++) if (!painted[m]) { painted[m] = 1; cover(m, m + 1); }
  }

  return {
    /** The car is s meters from the start. Call it with every picture. */
    where(s) {
      if (Math.abs(s - at) < .15) return;
      if (Math.abs(s - at) > .4) track.style.setProperty('--face', s < at ? -1 : 1);
      track.style.setProperty('--at', Math.min(s / length, 1).toFixed(4));
      if (Math.abs(s - at) < JUMP) mark(Math.min(s, at), Math.max(s, at));
      at = s;
    },
    /** The car was at this place, now or on an earlier visit. */
    reach(id) {
      stops(id).forEach(stop => stop.classList.add('reached'));
      const i = story.findIndex(chapter => chapter.id === id), before = story[i - 1];
      mark(before && stops(before.id)[0].classList.contains('reached') ? before.s : story[i].from, story[i].s);
    },
    /** At the end the rest of the road is painted, and every place on it. */
    finish() {
      const time = reduced ? 0 : 1600;
      stopPainting = paint(ctx, chapters, time);
      painted.fill(1);
      track.querySelectorAll('li').forEach((stop, i, all) => setTimeout(() => {
        const view = stop.querySelector('canvas');
        if (view.clientWidth) paintView(view, stop.dataset.stop, reduced ? 0 : 500);
      }, time * i / all.length));
    },
    /** The window has another size. */
    repaint() {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width) return;
      stopPainting();
      ctx = fresh(canvas);
      chapters = stretches.map(({ id, from, to }, i) => pull(`M${from / length * width} ${height / 2}H${to / length * width}`, height * .58, pigments[colorOf[id]], { seed: i + 3, dry: 0 }));
      for (const [a, b] of driven()) cover(a, b);
      track.querySelectorAll('.reached .view canvas').forEach(view => { if (view.clientWidth) paintView(view, view.closest('li').dataset.stop); });
    },
    driven,
  };
}
