// The names of the places on the first screen. They stand on open water around the island, and a thin line leads from each to its place.
// When the view sways, the names stay where they are, and only the lines move.
import { onPaper, VIEWS } from './air.js';

const LEAST = 4e-4;                                    // radians: a smaller step of the view could not be seen

/** The line from a name to its place, for the style sheet: how long it is, in decimeters, and which way it leads. x, y: where the name stands, in decimeters. foot: the place, in meters. */
export function leader(x, y, foot, view, angle) {
  const [a, b] = onPaper(foot, view, angle), dx = a * 10 - x, dy = b * 10 - y;
  return [['--far', Math.hypot(dx, dy).toFixed(1)], ['--turn', `${(Math.atan2(dy, dx) - Math.PI / 2).toFixed(4)}rad`]];
}

export function makeNames(hud) {
  const views = Object.fromEntries(Object.keys(VIEWS).map(view => {
    const list = hud.querySelector(`.names.${view}`), number = (item, name) => +item.style.getPropertyValue(name);
    return [view, { view: VIEWS[view], list, names: [...list.children].map(item => ({ id: item.dataset.stop, item, x: number(item, '--x'), y: number(item, '--y'), foot: item.dataset.foot.split(' ').map(Number) })) }];
  }));
  // Older browsers have no unit for the size of a container, so there the style sheet gets it from here, in hundredths.
  if (!CSS.supports('width', '1cqw')) {
    const sizes = new ResizeObserver(entries => entries.forEach(({ target: { style }, contentRect: { width, height } }) => { style.setProperty('--cqw', `${width / 100}px`); style.setProperty('--cqh', `${height / 100}px`); }));
    for (const each of hud.querySelectorAll('.names, .track')) sizes.observe(each);
  }
  /** The list for this shape of window, by the same rule as in ../overview.js. */
  const shown = () => views[hud.clientHeight >= hud.clientWidth ? 'tall' : 'wide'];
  let last, before = null;                             // from which side the lines are drawn now, and for which list

  return {
    /** From which side the island is seen, as in eyeOf. Undefined as long as the camera is on its way: then there are no names. */
    sway(angle) {
      const now = shown(), away = angle === undefined;
      now.list.toggleAttribute('data-away', away);
      if (away || (now === before && Math.abs(angle - last) < LEAST)) return;
      [last, before] = [angle, now];
      for (const { item, x, y, foot } of now.names) for (const [property, value] of leader(x, y, foot, now.view, angle)) item.style.setProperty(property, value);
    },
    /** Behind the letters the paper is calm. It has the color of the sheet at this height. */
    repaint(paper) {
      const { list, names } = shown();
      for (const { item } of names) item.style.setProperty('--calm', paper((list.offsetTop + item.offsetTop) / hud.clientHeight));
    },
    /** Where a place is in the picture, in CSS pixels. */
    footOf(id) {
      const { view, list, names } = shown(), name = names.find(name => name.id === id);
      if (!name) return null;
      const meter = Math.min(list.clientWidth / view.wide, list.clientHeight / view.high), [a, b] = onPaper(name.foot, view, last);
      return [list.offsetLeft + list.clientWidth / 2 + a * meter, list.offsetTop + list.clientHeight / 2 + b * meter];
    },
  };
}
