// The road line under the picture: two thin lines, like a road on a plan. Behind the car they fill with paint, in the color of each chapter.
import { fits, fresh, paint, pull } from './brush.js';
import { colorOf, paintView, pigments } from './paints.js';

const JUMP = 6;                                        // meters: whoever gets farther than that at once has not driven

/** story: see ../story.js. Returns the line and what it knows about the road: { where, reach, finish, repaint, driven() }. */
export function makeLine(hud, { story, reduced }) {
  const track = hud.querySelector('.track'), canvas = track.querySelector('canvas'), length = +track.dataset.length;
  const stops = id => hud.querySelectorAll(`[data-stop="${id}"]`), painted = new Uint8Array(Math.ceil(length));        // one mark for every meter of road with paint on it
  let at = -1, ctx = null, chapters = [], finished = false, waiting = [];

  const stretches = story.map(({ id, from, to }) => ({ id, from, to: Math.min(to, length) })), even = length / (story.length - 1);
  /** While somebody drives, the line is a scale of the road. On the ending it is a list, with every place equally far from the next (the same words as in hud.css). */
  const isList = () => hud.matches('[data-page]:not([data-state="fly"], [data-state="drive"])');
  /** Which part of the line belongs to a chapter, from 0 to 1. */
  const partOf = ({ from, to }, i) => (isList() ? [Math.max(i - .5, 0) * even, Math.min((i + .5) * even, length)] : [from, to]).map(s => s / length);
  /** The small drawing of a place, which only the list shows. */
  function paintPlace(stop, time) {
    const view = stop.querySelector('canvas');
    if (view.clientWidth) paintView(view, stop.dataset.stop, time);
  }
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
    /** At the end the rest of the road is painted, and every place on it. The first time somebody may look on. */
    finish() {
      const time = reduced || finished ? 0 : 1600;
      finished = true;
      painted.fill(1);
      if (ctx) paint(ctx, chapters, time);
      waiting = [...track.querySelectorAll('li')].map((stop, i, all) => setTimeout(paintPlace, time * i / all.length, stop, time && 500));
    },
    /** If the line has another size than before, all of its paint is there at once. */
    repaint() {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || fits(canvas)) return;
      waiting.forEach(clearTimeout);
      ctx = fresh(canvas);
      chapters = stretches.map((stretch, i) => {
        const [from, to] = partOf(stretch, i);
        return pull(`M${from * width} ${height / 2}H${to * width}`, height * .58, pigments[colorOf[stretch.id]], { seed: i + 3, dry: 0 });
      });
      for (const [a, b] of driven()) cover(a, b);
      if (finished) track.querySelectorAll('li').forEach(stop => paintPlace(stop));
    },
    driven,
  };
}
