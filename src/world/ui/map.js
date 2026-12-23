// The map: the drawing of the first screen once more, with a pole and a name for every place. Where the car has been, the brush was too:
// there the painted picture of the island shows, the same that stands on the first screen where the island cannot run.
import { onPaper, VIEWS } from './air.js';
import { dice, fresh, paint, pull } from './brush.js';

const STEP = 3;                                        // meters of road between two points of its middle line, as in scripts/draw-island.mjs
const ROAD = 15, PLACE = 9, ISLAND = 18;               // meters: how broad the brush is along the road, at a place, and at the end for all of the island
const WET = ['#2a62c8'];                               // what the strokes look like until the picture has arrived

/** story: see ../story.js. driven(): the painted parts of the road, as [from, to] in meters. */
export function makeMap(hud, { story, driven, reduced }) {
  const chart = hud.querySelector('.chart'), island = chart.querySelector('.island'), canvas = island.querySelector('canvas'), marker = island.querySelector('.marker'), stops = [...island.querySelectorAll('li')];
  const strokes = document.createElement('canvas'), known = new Set();          // where the brush was; places that have their paint on the map already
  let spot = null, sheet = null, stopPainting = () => {};

  /** The drawing for this shape of window (the same rule is in ../overview.js), and how to get from its decimeters to pixels. */
  function read() {
    const view = hud.clientHeight >= hud.clientWidth ? 'tall' : 'wide', drawing = island.querySelector(`svg.${view}`), { x, y, width } = drawing.viewBox.baseVal, scale = drawing.getBoundingClientRect().width / width;
    const numbers = drawing.dataset.way.split(' ').map(Number), at = (a, b) => [(a - x) * scale, (b - y) * scale];
    sheet = { view, scale, at, way: Array.from({ length: numbers.length / 2 }, (_, i) => at(numbers[i * 2], numbers[i * 2 + 1])), picture: island.querySelector(`img.${view}`) };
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
    marker.style.translate = here.map(v => `${v.toFixed(1)}px`).join(' ');
    marker.style.scale = `${ahead[0] < here[0] ? -1 : 1} 1`;
  }

  // ---------------------------------------------------------------- the paint

  /** Along the road from meter a to meter b. */
  function alongRoad([a, b]) {
    const points = [];
    for (let s = a; s < b; s += STEP) points.push(onRoad(s));
    points.push(onRoad(b));
    return pull(`M${points.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}`, ROAD * 10 * sheet.scale, WET, { seed: a + 1, dry: .1 });
  }
  /** From one side to the other and back, row by row. half(y): how far a row reaches from the middle, for y from -1 to 1. */
  function hatch([x0, y0, x1, y1], meters, seed, half = () => 1) {
    const roll = dice(seed), broad = meters * 10 * sheet.scale, [left, top] = sheet.at(x0, y0), [right, bottom] = sheet.at(x1, y1), rows = Math.max(Math.round((bottom - top) / broad / .75), 2);
    return Array.from({ length: rows }, (_, i) => {
      const t = (i + .5) / rows, y = top + (bottom - top) * t, reach = (right - left) / 2 * half(t * 2 - 1) + broad * roll(.3, 1), middle = (left + right) / 2, lean = reach * roll(-.05, .05), way = i % 2 ? -1 : 1;
      return pull(`M${middle - reach * way} ${y - lean}L${middle + reach * way} ${y + lean}`, broad, WET, { seed: seed + i, dry: .3 });
    });
  }
  /** A place, or at the summit the whole island. */
  const atPlace = (id, i) => {
    const box = stops.find(({ dataset }) => dataset.stop === id).dataset[sheet.view];
    return box ? hatch(box.split(' ').map(Number), id === 'top' ? ISLAND : PLACE, i * 20 + 5, id === 'top' ? y => Math.sqrt(1 - y * y) : undefined) : [];
  };

  /** Shows the picture wherever the brush was. */
  function show() {
    const ctx = canvas.getContext('2d'), { picture, scale, at } = sheet, { clientWidth, clientHeight } = canvas, { meters, middle } = picture.dataset;
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(strokes, 0, 0, clientWidth, clientHeight);
    if (!picture.naturalWidth) return;
    const width = meters * 10 * scale, height = width * picture.naturalHeight / picture.naturalWidth, [a, b] = middle.split(' '), [x, y] = at(0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(picture, x - width * a / 100, y - height * b / 100, width, height);
  }
  island.addEventListener('load', () => { if (sheet) show(); }, true);

  /** Places that are new get their paint while the visitor looks on. */
  function repaint() {
    if (chart.hidden) return;
    stopPainting();
    read();
    raise();
    if (spot) car(...spot);
    const { clientWidth: width, clientHeight: height } = canvas, ctx = fresh(strokes, width, height), time = reduced ? 0 : 900;
    const reached = stops.filter(stop => stop.classList.contains('reached')).map(({ dataset }) => dataset.stop), all = ids => ids.flatMap(atPlace), last = performance.now() + time;
    fresh(canvas);
    paint(ctx, [...driven().map(alongRoad), ...all(reached.filter(id => known.has(id)))]);
    const stop = paint(ctx, all(reached.filter(id => !known.has(id))), time);
    reached.forEach(id => known.add(id));
    let frame = 0;
    (function look(now) {
      show();
      if (now < last) frame = requestAnimationFrame(look);
    })(performance.now());
    stopPainting = () => { stop(); cancelAnimationFrame(frame); };
  }

  return {
    car, repaint,
    get isOpen() { return !chart.hidden; },
    show(open) { chart.hidden = !open; if (open) repaint(); else stopPainting(); },
    /** The corner of the sheet, for the camera. */
    box: () => ({ x: chart.offsetLeft, y: chart.offsetTop }),
    holds: element => chart.contains(element),
  };
}
