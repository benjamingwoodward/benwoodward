// Work off the main thread so the camera keeps moving as the painted island loads.
import { LEAD as ENDS } from '../telling.js';
import { chart, survey } from './survey.js';
import { read } from './read.js';

let canvas, context, scene, began = 0, held = null, share = 1, last = -Infinity, slow = 0, busy = 0, every = 1, speed = 1;
let ink;
const later = self.requestAnimationFrame ? f => requestAnimationFrame(f) : f => setTimeout(f, 16), now = () => performance.timeOrigin + performance.now();

/** So many seconds of the film have passed. */
const clock = () => (now() - began) / 1000 * speed;

function draw(t) {
  const { size: [width, height], ratio, paint } = scene, scale = ratio * (t > ENDS - .2 ? 1 : share);
  const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  context.setTransform(w / width, 0, 0, h / height, 0, 0);
  context.lineCap = 'round'; context.lineJoin = 'round';
  context.clearRect(0, 0, width, height);
  paint(t);
}

/** Says whether it is time for the next picture. at: milliseconds. There are 60 of them in a second, and never more. Where they come too late, or keep the worker busy for too long, there are 30, evenly. Then the
    computer has more time for the island. Where even that is too much they get fewer pixels. The last ones have all of them again. */
function due(t, at) {
  const takes = at - last;
  if (takes < (every > 1 ? 26 : 10)) return false;
  last = at;
  if (takes < 500) slow = slow * .85 + takes * .15;
  if (t > .3 && (slow > (every > 1 ? 45 : 22) || busy > (every > 1 ? 18 : 10))) { if (every > 1) share = Math.max(share * .75, .5); every = 2; slow = 33; busy = 8; }
  return true;
}
/** Hears of a picture when it has been painted, because some browsers only do that after draw(). */
const done = new MessageChannel();
done.port1.onmessage = ({ data }) => { busy = busy * .8 + (performance.now() - data) * .2; };
function next(at = performance.now()) {
  const t = held ?? clock();
  if (held !== null || t >= ENDS || due(t, at)) { const since = performance.now(); draw(Math.min(t, ENDS)); done.port2.postMessage(since); }
  if (held !== null) postMessage({ held }); else if (t < ENDS) later(next);
}

const linesOf = list => list.flatMap(one => read(one[one.length - 1]).map(points => [one[0], ...one.slice(1, -1).map(Number), points]));
/** The first message brings everything, those after it only what is different. speed, at: from this moment on the film runs faster. held: seconds. Then only this one picture is drawn, for the tests. */
onmessage = ({ data }) => {
  if (data.speed) { began = data.at - (data.at - began) * speed / data.speed; speed = data.speed; return; }
  if (data.canvas) { canvas = data.canvas; context = canvas.getContext('2d'); }
  if (data.lines) ink = chart({ lines: linesOf(data.lines), land: read(data.land), way: read(data.way).flat(), relief: data.relief, box: data.box });
  if (data.size) scene = { size: data.size, ratio: data.ratio, paint: survey(context, data, ink) };
  if (data.held !== undefined) held = data.held;
  if (!began) { began = now(); next(); postMessage({ began }); } else if (held !== null) next(); else draw(Math.min(clock(), ENDS));
};
