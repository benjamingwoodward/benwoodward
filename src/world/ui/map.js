// The map: the drawing of the island, which part of the road was driven, which places were reached, and where the car is. Whoever points at a place sees its part of the sentence, and the other
// way round. A press on either of them drives there.
import { onPaper, VIEWS } from './air.js';
import { chapterAt, story } from '../story.js';

const STEP = 3;                                        // meters of road between two points of its middle line, as in scripts/draw-island.mjs
const NEAR = 44;                                       // pixels around a point in which it is meant. Some lie closer to each other than that, and then the next one counts
const CLOSE = 1.2;                                     // a point closer to the car than that lies under its mark, in hundredths of the width of the plan
const LONG = 9;                                        // letters of a long name, see ui/map.css
const GOES = 300;                                      // milliseconds until the map is gone, as in ui/map.css
const FADE = 40;                                       // pixels in which the sentence fades where it goes on

/** line: how far the car is, see line.js. rest() takes the focus away from what is about to go, and early(event) says that a press does not count yet, see hud.js. */
export function makeMap(hud, { line, rest, early } = {}) {
  const chart = hud.querySelector('.chart'), island = chart.querySelector('.island'), tale = chart.querySelector('.tale'), title = chart.querySelector('.name'), mark = chart.querySelector('.mark');
  const parts = [...tale.querySelectorAll('[data-jump]')], names = {};
  const plans = [...chart.querySelectorAll('.view')].map(sheet => {
    const numbers = sheet.dataset.way.split(' ').map(Number), points = [...sheet.querySelectorAll('.point')];
    for (const { dataset } of points) names[dataset.jump] = dataset.place;
    return { sheet, points, view: VIEWS[sheet.classList.contains('tall') ? 'tall' : 'wide'], box: sheet.querySelector('svg').viewBox.baseVal, driven: sheet.querySelector('.driven'), here: sheet.querySelector('.here'), way: Array.from({ length: numbers.length / 2 }, (_, i) => numbers.slice(i * 2, i * 2 + 2)) };
  });
  const shown = () => plans.find(({ sheet }) => sheet.clientHeight) ?? plans[0];
  /** The drawing is a file of its own, because nobody needs it before the drive. Without it the map still has the road and the places. */
  async function fetchLines(plan) {
    if (plan.asked) return;
    plan.asked = true;
    try {
      const answer = await fetch(`/island/lines-${plan.view === VIEWS.tall ? 'tall' : 'wide'}.svg`);
      if (!answer.ok) throw new Error(answer.status);
      const drawing = new DOMParser().parseFromString(await answer.text(), 'image/svg+xml').documentElement;
      plan.sheet.querySelector('.sheet').replaceChildren(...drawing.childNodes);
    } catch { plan.asked = false; }                    // the next time that the map is opened there is another try
  }
  let isOpen = false, leaves = 0, before = null;       // before: what had the focus when the map was opened
  let car = [0, 2, 0], at = 0, drawn = 0;              // where the car is, in meters: on the island, along the road, and up to where the road is white already
  let here = '', lit = null;                           // the place that the car is at, and the one that somebody points at

  // ---------------------------------------------------------------- the plan

  /** The road from the start to the car. */
  function fill() {
    drawn = at;
    for (const { driven, way } of plans) {
      const i = Math.min(at / STEP, way.length - 1.001), k = Math.floor(i), tip = way[k].map((v, axis) => +(v + (way[k + 1][axis] - v) * (i - k)).toFixed(1));
      driven.setAttribute('d', `M${[...way.slice(0, k + 1), tip].map(spot => spot.join(' ')).join('L')}`);
    }
  }
  /** The mark is where the car is, or exactly on the point of its place. A point that would lie under it gives way. */
  function point(place) {
    for (const { here: dot, points, view, box } of plans) {
      const [a, b] = onPaper(car, view), at = points.find(({ dataset }) => dataset.jump === place)?.style, x = at ? parseFloat(at.left) : (a * 10 - box.x) / box.width * 100, y = at ? parseFloat(at.top) : (b * 10 - box.y) / box.height * 100;
      dot.style.left = `${x.toFixed(2)}%`;
      dot.style.top = `${y.toFixed(2)}%`;
      for (const { classList, style } of points) classList.toggle('taken', Math.hypot(parseFloat(style.left) - x, (parseFloat(style.top) - y) * box.height / box.width) < CLOSE);
    }
  }
  /** The name of a place, in large letters. The longest ones are set a little smaller, or they would touch the disc. */
  function name(id) {
    title.textContent = names[id];
    title.toggleAttribute('data-long', names[id].length > LONG);
  }
  /** The part of the sentence that belongs to this stretch of the road. On the first one it has not begun yet. */
  function stand() {
    const { id } = chapterAt(at);
    if (id === here) return;
    here = id;
    for (const part of parts) if (part.dataset.jump === id) { part.setAttribute('aria-current', 'location'); part.append(mark); } else part.removeAttribute('aria-current');
    mark.hidden = !parts.some(part => part.contains(mark) && part.dataset.jump === id);
    if (!lit) name(id);
  }

  /** s: the car is so many meters from the start. While it stands at a place it is right there, so that mark, point and road meet. */
  function follow(s) {
    const place = 'ring' in hud.dataset ? chapterAt(s).id : undefined;
    at = story.find(({ id }) => id === place)?.s ?? s;
    point(place);
    stand();
    if (Math.abs(at - drawn) > 1) fill();
  }

  // ---------------------------------------------------------------- pointing at a place

  /** Somebody points at this place, or at none (null). */
  function light(id) {
    if (id === lit) return;
    lit = id;
    for (const each of chart.querySelectorAll('[data-jump]')) each.toggleAttribute('data-lit', each.dataset.jump === id);
    name(id ?? here);
  }
  /** The place that is meant by this spot of the window, or null. */
  function nearest({ clientX, clientY }) {
    const { sheet, points } = shown(), { left, top, width, height } = sheet.getBoundingClientRect();
    const [best] = points.map(({ dataset, style }) => ({ id: dataset.jump, away: Math.hypot(left + parseFloat(style.left) / 100 * width - clientX, top + parseFloat(style.top) / 100 * height - clientY) })).sort((a, b) => a.away - b.away);
    return best.away < NEAR ? best.id : null;
  }
  // The points are far smaller than a fingertip. So a finger that lies on the plan shows which place it means, may slide on to another one, and drives there when it lifts.
  let pressed = false;
  const aim = event => { const id = nearest(event); light(id); island.toggleAttribute('data-near', !!id); };
  island.addEventListener('pointerdown', event => { pressed = event.isPrimary && event.button === 0 && !early(event); if (pressed) aim(event); });
  island.addEventListener('pointermove', event => { if (event.isPrimary) aim(event); });
  island.addEventListener('pointerup', event => {
    const id = pressed && nearest(event);
    pressed = false;
    if (event.pointerType !== 'mouse') light(null);
    if (id) shown().points.find(({ dataset }) => dataset.jump === id).click();
  });
  island.addEventListener('touchend', event => { if (event.cancelable) event.preventDefault(); });          // or the same tap would also press what lies under the map. After a slide nothing is pressed anyway
  for (const type of ['pointerleave', 'pointercancel']) island.addEventListener(type, () => { pressed = false; light(null); });
  const placeOf = ({ target }) => target.closest('[data-jump]')?.dataset.jump ?? null;
  for (const type of ['pointerover', 'focusin']) tale.addEventListener(type, event => light(placeOf(event)));
  for (const type of ['pointerleave', 'focusout']) tale.addEventListener(type, () => light(null));
  tale.addEventListener('click', event => event.preventDefault());          // the same links lead to the written story where nobody can drive

  /** Where the sentence has not enough room it scrolls, and fades on the side where there is more. */
  const more = () => {
    const above = tale.scrollTop, below = tale.scrollHeight - tale.clientHeight - above;
    tale.toggleAttribute('data-scrolls', above + below > 4);
    tale.style.setProperty('--above', `${Math.min(above, FADE)}px`);
    tale.style.setProperty('--below', `${Math.min(below, FADE)}px`);
  };
  tale.addEventListener('scroll', more, { passive: true });

  /** The lines are as wide as on the first screen, and the road is 3 pixels wide. */
  function measure() {
    if (chart.hidden) return;
    const { sheet, box } = shown(), pixel = box.height / sheet.clientHeight;          // how much of the island is one pixel, in decimeters
    sheet.style.setProperty('--pen', Math.max(1.1, .85 * pixel).toFixed(3));
    sheet.style.setProperty('--pixel', pixel.toFixed(3));
    sheet.toggleAttribute('data-sized', true);
    more();
  }

  return {
    /** Where the car is: x, y, z in meters. It is only told while the map is open. */
    car(x, z, yaw, y = 2) {
      if (Math.hypot(x - car[0], z - car[2]) < .1) return;
      car = [x, y, z];
      if (!isOpen) return;
      follow(line?.at ?? at);
    },
    get isOpen() { return isOpen; },
    /** s: the car is so many meters from the start. */
    show(open, s) {
      clearTimeout(leaves);
      isOpen = open;
      chart.toggleAttribute('data-leaves', !open);
      if (!open) {
        const inside = chart.contains(document.activeElement);
        leaves = setTimeout(() => { chart.hidden = true; }, GOES);
        light(null);
        if (inside) { rest(); queueMicrotask(() => { if (hud.dataset.state === 'drive') before?.focus({ preventScroll: true }); }); }          // the word "Map" can only take it when it can be seen again, and that comes right after this. After a jump it is about to go
        return;
      }
      before = document.activeElement;
      here = '';
      drawn = -9;
      chart.hidden = false;
      fetchLines(shown());
      follow(s);
      measure();
      tale.scrollTop = (parts.find(part => part.dataset.jump === here)?.offsetTop ?? 0) - tale.clientHeight / 2;
      chart.focus({ preventScroll: true });
    },
    measure() { measure(); if (isOpen) fetchLines(shown()); },
    /** Somebody drives, so the map will be wanted soon. */
    prepare() { fetchLines(plans.find(({ view }) => (view === VIEWS.tall) === matchMedia('(orientation: portrait)').matches)); },
  };
}
