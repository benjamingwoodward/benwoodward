// The map: the drawing of the first screen once more, with a pole and a name for every place. Where the car has been, it is painted:
// the road behind it, and the houses beside it. Paint lies on the ground and under the lines.
import { onPaper, VIEWS } from './air.js';
import { dice, fresh, paint, pull, within } from './brush.js';
import { colorOf, colorsOf, pigments } from './paints.js';

const STEP = 3;                                        // meters of road between two points of its middle line, as in scripts/draw-island.mjs
const ROAD = 6, WALL = [2.6, 9];                       // meters: how broad the brush is for the road, and for houses, and how long it is pulled down there

/** story: see ../story.js. driven(): the painted parts of the road, as [from, to] in meters. */
export function makeMap(hud, { story, driven, reduced }) {
  const chart = hud.querySelector('.chart'), island = chart.querySelector('.island'), canvas = island.querySelector('canvas'), marker = island.querySelector('.marker'), stops = [...island.querySelectorAll('li')];
  const known = new Set();                             // places that have their paint on the map already
  let spot = null, sheet = null;

  /** The drawing for this shape of window (the same rule is in ../overview.js), and how to get from its decimeters to pixels. */
  function read() {
    const view = hud.clientHeight >= hud.clientWidth ? 'tall' : 'wide', drawing = island.querySelector(`svg.${view}`), { x, y, width } = drawing.viewBox.baseVal, scale = drawing.getBoundingClientRect().width / width;
    const numbers = drawing.dataset.way.split(' ').map(Number), at = (a, b) => [(a - x) * scale, (b - y) * scale];
    sheet = {
      view, scale, at, way: Array.from({ length: numbers.length / 2 }, (_, i) => at(numbers[i * 2], numbers[i * 2 + 1])),
      /** Where paint may lie: on the 'road', or on the houses of a place, if it has any. */
      area(id) {
        const shape = drawing.querySelector(`[data-area="${id}"]`), path = new Path2D();
        if (shape) path.addPath(new Path2D(shape.getAttribute('d')), new DOMMatrix([scale, 0, 0, scale, -x * scale, -y * scale]));
        return shape && { path, box: shape.dataset.box.split(' ').map(Number) };
      },
    };
    island.style.setProperty('--pen', (.85 / scale).toFixed(3));
  }
  /** Where the road is at s, in pixels of the map. */
  function onRoad(s) {
    const i = Math.min(s / STEP, sheet.way.length - 1.001), k = Math.floor(i), [a, b] = [sheet.way[k], sheet.way[k + 1]];
    return a.map((v, axis) => v + (b[axis] - v) * (i - k));
  }

  /** Every name hangs on a pole over its ring, so high that no pole runs through another name. */
  function raise() {
    const placed = [];
    for (const { stop, x, y, wide } of stops.map(stop => {
      const [x, y] = onRoad(story.find(({ id }) => id === stop.dataset.stop).s);
      return { stop, x, y, wide: stop.querySelector('button').offsetWidth };
    }).sort((a, b) => a.x - b.x)) {
      const side = x < wide ? 1 : -1, from = side < 0 ? x - wide : x, to = from + wide, holds = (p, x) => x > p.from - 3 && x < p.to + 3;
      let row = 1;
      while (row < 9 && placed.some(p => p.row === row ? p.to > from - 8 && p.from < to + 8 : p.row > row ? holds({ from, to }, p.x) : holds(p, x))) row++;
      placed.push({ x, from, to, row });
      stop.toggleAttribute('data-right', side > 0);
      for (const [name, value] of [['--x', `${x.toFixed(1)}px`], ['--y', `${y.toFixed(1)}px`], ['--row', row]]) stop.style.setProperty(name, value);
    }
    island.style.setProperty('--rows', Math.max(...placed.map(({ row }) => row)));
  }

  /** Puts the small car to where the big one is: x, y, z in meters, and its direction. */
  function car(x, z, yaw, y = 2) {
    spot = [x, z, yaw, y];
    if (chart.hidden) return;
    const view = VIEWS[sheet.view], place = p => { const [a, b] = onPaper(p, view); return sheet.at(a * 10, b * 10); }, here = place([x, y, z]), ahead = place([x - Math.sin(yaw), y, z - Math.cos(yaw)]);
    marker.style.transform = `translate(${here.map(v => `${v.toFixed(1)}px`)}) scaleX(${ahead[0] < here[0] ? -1 : 1})`;
  }

  // ---------------------------------------------------------------- the paint

  /** The road from meter a to meter b, in the color of each chapter. */
  function roadStrokes({ path }, a, b) {
    return story.filter(({ from, to }) => b > from && a < to).map(({ id, from, to }) => {
      const begin = Math.max(a, from), end = Math.min(b, to, (sheet.way.length - 1) * STEP), points = [];
      for (let s = begin; s < end; s += STEP / 2) points.push(onRoad(s));
      points.push(onRoad(end));
      return within(path, pull(`M${points.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}`, ROAD * 10 * sheet.scale, pigments[colorOf[id]], { seed: from + 1, dry: 0 }));
    });
  }
  /** The houses of a place: many short pulls downward, each in one of its colors, and no paint beside the walls. */
  function houseStrokes(id) {
    const { path, box } = sheet.area(id) ?? {}, roll = dice(id.length * 11), strokes = [];
    if (!path) return strokes;
    const [[x0, y0], [x1, y1]] = [sheet.at(box[0], box[1]), sheet.at(box[2], box[3])], [broad, long] = WALL.map(v => v * 10 * sheet.scale), colors = colorsOf(id);
    for (let y = y0; y < y1; y += long * .8) for (let x = x0; x < x1 + broad; x += broad * .85) {
      const top = y - roll(0, .35) * long;
      strokes.push(within(path, pull(`M${x} ${top}L${x + roll(-.1, .1) * broad} ${top + long * 1.2}`, broad * 1.15, pigments[colors[Math.floor(roll(0, colors.length))]], { seed: strokes.length + 1, dry: .1 })));
    }
    return strokes;
  }

  /** Places that are new get their paint while the visitor looks on. */
  function repaint() {
    if (chart.hidden) return;
    read();
    raise();
    island.toggleAttribute('data-long', island.scrollHeight > island.clientHeight + 1);          // more than there is room for: then it scrolls
    if (spot) car(...spot);
    const ctx = fresh(canvas), road = sheet.area('road'), reached = stops.filter(stop => stop.classList.contains('reached')).map(({ dataset }) => dataset.stop), fresher = reached.filter(id => !known.has(id));
    paint(ctx, [...driven().flatMap(([a, b]) => roadStrokes(road, a, b)), ...reached.filter(id => known.has(id)).flatMap(houseStrokes)]);
    paint(ctx, fresher.flatMap(houseStrokes), reduced ? 0 : 700);
    fresher.forEach(id => known.add(id));
  }

  return {
    car, repaint,
    get isOpen() { return !chart.hidden; },
    show(open) { chart.hidden = !open; repaint(); },
    /** The corner of the sheet, for the camera. */
    box: () => ({ x: chart.offsetLeft, y: chart.offsetTop }),
    holds: element => chart.contains(element),
  };
}
