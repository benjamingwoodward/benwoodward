// The names of the places on the first screen. They stand on open water around the island, and a thin line leads from each to its place.
// When the view sways, the names stay where they are, and only the lines move.
import { onPaper, VIEWS } from './air.js';

const LEAST = 4e-4;                                    // radians: a smaller step of the view could not be seen

export function makeNames(hud) {
  const views = Object.fromEntries(Object.keys(VIEWS).map(view => {
    const list = hud.querySelector(`.names.${view}`), number = (item, name) => +item.style.getPropertyValue(name);
    return [view, { view: VIEWS[view], list, names: [...list.children].map(item => ({ id: item.dataset.stop, item, x: number(item, '--x'), y: number(item, '--y'), foot: item.dataset.foot.split(' ').map(Number) })) }];
  }));
  /** The list for this shape of window, by the same rule as in ../overview.js. */
  const shown = () => views[hud.clientHeight >= hud.clientWidth ? 'tall' : 'wide'];
  let last = null, before = null;                      // from which side the lines are drawn now, and for which list

  return {
    /** From which side the island is seen, as in eyeOf. Undefined as long as the camera is on its way: then there are no names. */
    sway(angle) {
      const now = shown(), away = angle === undefined;
      now.list.toggleAttribute('data-away', away);
      if (away || (now === before && Math.abs(angle - last) < LEAST)) return;
      [last, before] = [angle, now];
      for (const { item, x, y, foot } of now.names) {
        const [a, b] = onPaper(foot, now.view, angle);
        item.style.setProperty('--dx', (a * 10 - x).toFixed(1));
        item.style.setProperty('--dy', (b * 10 - y).toFixed(1));
      }
    },
    /** Where a place is in the picture, in CSS pixels. */
    footOf(id) {
      const { view: { wide, high }, list, names } = shown(), name = names.find(name => name.id === id);
      if (!name) return null;
      const scale = Math.min(list.clientWidth / wide, list.clientHeight / high) / 10, along = axis => +name.item.style.getPropertyValue(`--d${axis}`) + name[axis];
      return [list.offsetLeft + list.clientWidth / 2 + along('x') * scale, list.offsetTop + list.clientHeight / 2 + along('y') * scale];
    },
  };
}
