// The opening, drawn by a worker of its own, so that it goes on while the page is busy with the island. The drawing that the visitor sees first was made by a child. Here it comes
// alive: it is drawn, stands up from the paper, and when the last wire touches it, it works. Its bolt runs over the sheet to the next one and leaves the road of the island there.
// The last picture is the plan of the page, line for line. components/world/Lead.astro starts this and has another opening for browsers that cannot do it.
import { paper, ctx, soft, part } from './pen.js';
import { read } from './read.js';
import { makeBolt } from './bolt.js';
import { makeIsland } from './island.js';
import { makeMachine, CHALK } from './machine.js';
import { ripple, squares } from './sheet.js';
import { ENDS, FIRES, LANDS, flight, lowOf } from './times.js';

let canvas, context, scene, began = 0, held = null, told = false;
const later = self.requestAnimationFrame ? f => requestAnimationFrame(f) : f => setTimeout(f, 16);

/** The page tells where everything is. That happens again when the window gets another size. */
function build({ size, ratio, middle, wide, high, plan, pen, white, strike }) {
  canvas.width = Math.round(size[0] * ratio); canvas.height = Math.round(size[1] * ratio);
  const lens = 1.05 * Math.sqrt(wide * high), foot = [strike[0] - wide * .6 - 900, white[0][1]];
  paper(context, middle, lens);
  scene = {
    size, ratio, white, strike, unit: Math.min(1, wide / 900 + .35),
    fly: flight({ wide, high, middle, foot, strike }),
    machine: makeMachine(ink.sketch, foot),
    island: makeIsland(ink, { plan, pen, white, strike }),
    bolt: makeBolt(white, strike),
  };
}

function draw(t) {
  const { size, ratio, white, strike, fly, machine, island, bolt, unit } = scene;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.globalCompositeOperation = 'source-over'; context.globalAlpha = 1; context.lineCap = 'butt'; context.lineJoin = 'round';
  context.clearRect(0, 0, ...size);
  const { large, down } = fly(t), low = lowOf(down), fast = t > FIRES && t < LANDS + .2 ? 1.6 * Math.sin(Math.PI * part(t, FIRES, LANDS + .2)) : 0;
  ripple(t, strike, unit);
  squares(size, soft(t / .25) * (.07 + .13 * low), fast);
  if (t < LANDS + .1) machine.draw(t, { wide: 1.15 });
  island.draw(t, { large, low });
  bolt(t, t < LANDS ? machine.muzzle() : null, { large, low, unit });
}

function next() {
  const t = held ?? (performance.timeOrigin + performance.now() - began) / 1000;
  draw(Math.min(t, ENDS));
  if (!told) { told = true; postMessage({ began }); }
  if (held !== null) postMessage({ held });
  else if (t < ENDS) later(next); else postMessage({ ended: true });
}

const linesOf = (list, names) => list.flatMap(one => read(one[one.length - 1]).map(points => [one[0], ...one.slice(1, -1).map(Number), points]));
let ink = {};
onmessage = ({ data }) => {
  if (data.canvas) { canvas = data.canvas; context = canvas.getContext('2d'); }
  if (data.sketch) ink.sketch = linesOf(data.sketch);
  if (data.lines) Object.assign(ink, { lines: linesOf(data.lines), land: read(data.land), way: read(data.way).flat() });
  if (data.size) build(data);
  if (data.held !== undefined) held = data.held;
  if (!began) { began = performance.timeOrigin + performance.now(); next(); } else if (held !== null) next();
};
