// The map: a line drawing of the island. Where the car has been, it is painted: the places, and the road between them.
import { fresh, paint, pull } from './brush.js';
import { colorOf, paintView, pigments } from './paints.js';

const ROAD = 3.4;                                      // meters: how broad the brush for the road is

/** story: see ../story.js. driven(): the painted parts of the road, as [from, to] in meters. */
export function makeMap(hud, { story, driven, reduced }) {
  const chart = hud.querySelector('.chart'), island = chart.querySelector('.island'), canvas = chart.querySelector('.island > canvas'), marker = chart.querySelector('.marker');
  const [x, y, width] = island.dataset.box.split(' ').map(Number), road = hud.ownerDocument.getElementById('island-road');
  const known = new Set();                             // places that have their paint on the map already
  let spot = [0, 0, 0], size = 0;

  /** Turns the small car to where the big one is: meters east and south of the middle, and its direction. */
  function car(...place) {
    spot = place;
    if (chart.hidden) return;
    const [east, south, yaw] = place, height = width * island.clientHeight / island.clientWidth;
    marker.style.setProperty('--east', ((east - x) / width * 100).toFixed(2));
    marker.style.setProperty('--south', ((south - y) / height * 100).toFixed(2));
    marker.style.setProperty('--yaw', `${(-yaw * 180 / Math.PI).toFixed(1)}deg`);
  }

  /** Places that are new get their paint while the visitor looks on. If the map has another size than last time, everything is painted again. */
  function repaint() {
    if (chart.hidden) return;
    const ctx = fresh(canvas), all = size !== canvas.clientWidth, scale = canvas.clientWidth / width, length = +road.getAttribute('pathLength');
    size = canvas.clientWidth;
    paint(ctx, driven().flatMap(([a, b]) => story.filter(({ from, to }) => b > from && a < to).map(({ id, from, to }) => pull(
      road.getAttribute('d'), ROAD, pigments[colorOf[id]], { seed: from + 1, dry: .1, scale, shift: [-x * scale, -y * scale], part: [Math.max(a, from) / length, Math.min(b, to, length) / length] },
    ))));
    chart.querySelectorAll('.reached').forEach(({ dataset: { stop } }, i, places) => {
      if (known.has(stop) && !all) return;
      paintView(places[i].querySelector('.view canvas'), stop, known.has(stop) || reduced ? 0 : 500);
      known.add(stop);
    });
  }

  return {
    car, repaint,
    get isOpen() { return !chart.hidden; },
    show(open) { chart.hidden = !open; if (open) { car(...spot); repaint(); } },
    /** The corner of the sheet, for the camera. */
    box: () => ({ x: chart.offsetLeft, y: chart.offsetTop }),
    holds: element => chart.contains(element),
  };
}
