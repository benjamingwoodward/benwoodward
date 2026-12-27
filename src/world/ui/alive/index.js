// The opening, drawn by a worker of its own, so that it goes on while the page is busy with the island. The drawing that the visitor sees first was made by a child. Here it comes
// alive: it is drawn, stands up from the paper, and when the last wire touches it, it works. Its bolt runs over the sheet to the next one and leaves the road of the island there.
// The last picture is the plan of the page, line for line. components/world/Lead.astro starts this and has another opening for browsers that cannot do it.
import { grain, paper, part, soft } from './pen.js';
import { read } from './read.js';
import { makeBolt } from './bolt.js';
import { makeIsland } from './island.js';
import { makeMachine } from './machine.js';
import { ripple, squares, streaks } from './sheet.js';
import { ENDS, FIRES, FLOWS, LANDS, flight, lowOf } from './times.js';

let canvas, context, scene, began = 0, held = null, share = 1, last = 0, slow = 0, speed = 1;
const ink = {}, later = self.requestAnimationFrame ? f => requestAnimationFrame(f) : f => setTimeout(f, 16), now = () => performance.timeOrigin + performance.now();

/** So many seconds of the film have passed. */
const clock = () => (now() - began) / 1000 * speed;

/** The page tells where everything is. That happens again when the window gets another size. */
function build({ size, ratio, middle, wide, high, plan, pen, bend, strike }) {
  const foot = [strike[0] - wide * .6 - 900, bend[0][1]];
  paper(context, middle, 1.05 * Math.sqrt(wide * high));
  scene = {
    size, ratio, strike, unit: Math.min(1, wide / 900 + .35),
    fly: flight({ wide, high, middle, foot, strike }),
    machine: makeMachine(ink.sketch, foot),
    island: makeIsland(ink, { plan, pen, strike }),
    bolt: makeBolt(bend, strike, foot),
  };
}

function draw(t) {
  const { size, strike, fly, machine, island, bolt, unit } = scene, ratio = scene.ratio * share, [w, h] = size.map(v => Math.round(v * ratio));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.globalCompositeOperation = 'source-over'; context.globalAlpha = 1; context.lineCap = 'butt'; context.lineJoin = 'round';
  context.clearRect(0, 0, ...size);
  const { x, large, down } = fly(t), low = lowOf(down), fast = t > FIRES && t < LANDS + .15 ? Math.sin(Math.PI * part(t, FIRES, LANDS + .15)) : 0;
  // around the light it becomes darker for a while
  const dusk = .5 * soft(part(t, FLOWS[0], FIRES)) * (1 - soft(part(t, LANDS + .1, 3.7)));
  if (dusk > 0) { context.globalAlpha = dusk; context.fillStyle = '#050d2c'; context.fillRect(0, 0, ...size); }
  ripple(t, strike, unit);
  squares(size, soft(t / .25) * (.07 + .15 * low), 1.6 * fast);
  streaks(x, strike[1], 60 * fast, .5 * fast);
  const lights = [t < LANDS + .1 && machine.draw(t, 1.15), island(t, large), bolt(t, t < LANDS ? machine.muzzle() : null, unit)];
  grain(t, size, .5 * (1 - soft(part(t, 3.5, ENDS - .15))));          // chalk has it, light has not
  for (const light of lights) if (light) light();
}

/** Where pictures take too long they get fewer pixels. The last ones have all of them again. */
function pace(t) {
  const takes = now() - last; last = now();
  if (takes < 500) slow = slow * .85 + takes * .15;
  if (slow > 27 && share > .5 && t > .3) { share = Math.max(share * .75, .5); slow = 17; }
  if (t > ENDS - .2) share = 1;
}
function next() {
  const t = held ?? clock();
  if (held === null) pace(t);
  draw(Math.min(t, ENDS));
  if (held !== null) postMessage({ held }); else if (t < ENDS) later(next);
}

const linesOf = list => list.flatMap(one => read(one[one.length - 1]).map(points => [one[0], ...one.slice(1, -1).map(Number), points]));
/** The first message brings everything, those after it only what is different. speed, at: from this moment on the film runs faster. held: seconds. Then only this one picture is drawn, for the tests. */
onmessage = ({ data }) => {
  if (data.speed) { began = data.at - (data.at - began) * speed / data.speed; speed = data.speed; return; }
  if (data.canvas) { canvas = data.canvas; context = canvas.getContext('2d'); }
  if (data.sketch) ink.sketch = linesOf(data.sketch);
  if (data.lines) Object.assign(ink, { lines: linesOf(data.lines), land: read(data.land), way: read(data.way).flat(), relief: data.relief, box: data.box });
  if (data.size) build(data);
  if (data.held !== undefined) held = data.held;
  if (!began) { began = last = now(); next(); postMessage({ began }); } else if (held !== null) next(); else draw(Math.min(clock(), ENDS));
};
