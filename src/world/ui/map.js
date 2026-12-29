// The map: the island as a drawing on paper. It begins in pencil. The road is inked where somebody has driven, and a place with everything that stands there as soon as it has a stamp in the passport.
// What is new since the last look is drawn in front of one's eyes. Each numbered point and its chapter in the index light up together.
// Places off the road are only on the map when somebody has found them. After the end of the road a small pencil cross stands at the others.
import { finds } from '../../data/finds.ts';
import { chapters } from '../../data/chapters.ts';
import { passport } from '../passport.js';
import { chapterAt, story } from '../story.js';
import { onPaper, VIEWS } from './air.js';
import { onLine, widthOf } from './lettering.js';

const STEP = 3;                                        // meters of road between two points of its middle line, as in scripts/draw-island.mjs
const LEAP = 12;                                       // meters between two pictures: more than that nobody drives, so the car was put there
const NEAR = 44;                                       // pixels around a point in which it is meant. Some lie closer to each other than that, and then the next one counts
const CLOSE = 16;                                      // in pixels, merge the position marker with a nearby pin
const FADE = 12;                                       // pixels in which the chapter list fades where it scrolls
const DRAWS = 900;                                     // milliseconds until the new part of the road is drawn, as in ui/map.css
const LETTER = { place: 8.6, find: 6.6, years: 6.4 }, LINE = 5.5, EM = 16;                       // how high the letters are, and how much air is between two lines, in pixels of a usual window
const USUAL = 5.8;                                     // decimeters of the island in one pixel of a usual window
/** On which side of its point a name stands, and how many pixels farther to the right and down, on the wide sheet. On the tall one a name only comes when somebody points at it, and stands above. */
const SIDES = {
  harbor: ['below', 6, 2], workshop: ['right'], market: ['right'], arctic: ['right', 26, 17], mountains: ['above'], crossroads: ['right'], desert: ['above'], hackathon: ['above'], city: ['right'], observatory: ['below', -26, 31],
  telescope: ['left', 0, -2], notebook: ['left'],
};
const known = new Map([...chapters.map(({ id, place, years }) => [id, { id, name: place, years }]), ...finds.map(({ id, name, at, chapter }) => [id, { id, name, at, chapter }])]);

/** A name in the letters of the draftsman, on a little paper of its own, so that no line of the drawing runs through it. */
function lettered({ name, years }, [side, x = 0, y = 0], size) {
  const align = { left: 1, right: 0 }[side] ?? .5, words = [[name.toUpperCase(), size, ''], ...(years ? [[years.toUpperCase(), LETTER.years, 'years']] : [])], wide = Math.max(...words.map(([text, size]) => widthOf(text, size)));
  let foot = 0;
  const lines = words.map(([text, size, kind]) => { foot += size; const d = onLine(text, { x: align * wide, y: foot, size, align }); foot += LINE; return `<g class="${kind}"><path class="under" d="${d}"/><path d="${d}"/></g>`; });
  return `<svg class="label" data-side="${side}" viewBox="0 0 ${wide.toFixed(1)} ${size}" style="--name:${(wide / EM).toFixed(3)}em;height:${size / EM}em;--x:${x / EM}em;--y:${y / EM}em">${lines.join('')}</svg>`;
}

/** line: how far the car is, see line.js. early(event) says that a press does not count yet, see hud.js. */
export function makeMap(hud, { line, early } = {}) {
  const chart = hud.querySelector('.chart'), island = chart.querySelector('.island'), tale = chart.querySelector('.tale'), beside = chart.querySelector('.beside');
  const parts = [...tale.querySelectorAll('[data-jump]')];
  const plans = [...chart.querySelectorAll('.view')].map(sheet => {
    const numbers = sheet.dataset.way.split(' ').map(Number), of = name => sheet.querySelector(name), tall = sheet.classList.contains('tall');
    return { sheet, tall, view: VIEWS[tall ? 'tall' : 'wide'], points: [...sheet.querySelectorAll('.point')], box: of('svg').viewBox.baseVal, planned: of('.planned'), bed: of('.bed'), driven: of('.driven'), fresh: of('.fresh'), here: of('.here'), way: Array.from({ length: numbers.length / 2 }, (_, i) => numbers.slice(i * 2, i * 2 + 2)) };
  });
  const [{ way: { length } }] = plans, been = new Uint8Array(length), seen = new Uint8Array(length), inked = new Set();          // the road in steps: where somebody has driven, and what the map has shown of that. And the places that it has shown in ink
  const shown = () => plans.find(({ sheet }) => sheet.clientHeight) ?? plans[0];
  /** The drawing is a file of its own, because nobody needs it before the drive. Without it the map still has the road and the places. */
  async function fetchLines(plan) {
    if (plan.asked) return;
    plan.asked = true;
    try {
      const answer = await fetch(`/island/map-${plan.tall ? 'tall' : 'wide'}.svg`);
      if (!answer.ok) throw new Error(answer.status);
      const drawing = new DOMParser().parseFromString(await answer.text(), 'image/svg+xml').documentElement;
      plan.sheet.querySelector('.sheet').replaceChildren(...drawing.childNodes);
      if (isOpen) ink();
    } catch { plan.asked = false; }                    // the next time that the map is opened there is another try
  }
  let isOpen = false, last = -1;                       // last: the step of the road where the car was in the last picture
  let car = [0, 2, 0], at = 0;                         // where the car is, in meters: on the island, and along the road
  let here = '', lit = null;                           // the place that the car is at, and the one that somebody points at

  // ---------------------------------------------------------------- the plan

  /** The parts of the road for which is(step) is true, as path data. */
  const roadOf = (way, is) => { let d = '', on = false; way.forEach((spot, i) => { const now = is(i); if (now) d += `${on ? 'L' : 'M'}${spot.join(' ')}`; on = now; }); return d; };
  /** The road that was driven. What nobody has seen on the map yet is drawn now. */
  function fill() {
    for (const { sheet, planned, bed, driven, fresh, way } of plans) {
      const old = i => !!seen[i], is = i => !!been[i], next = i => is(i) && (!old(i) || !old(i - 1) && is(i - 1) || !old(i + 1) && is(i + 1));
      if (!planned.hasAttribute('d')) {
        const path = roadOf(way, () => true);
        planned.setAttribute('d', path);
        sheet.querySelector('.trail').setAttribute('d', path);
      }
      bed.setAttribute('d', roadOf(way, is));
      driven.setAttribute('d', roadOf(way, old));
      fresh.setAttribute('d', roadOf(way, next));
    }
  }
  /** Everything that stands at a place is inked when it has its stamp, and the places that have been found come onto the map. */
  function ink() {
    const stamped = new Set(passport.all().map(stamp => stamp.id));
    const lastPage = stamped.has(story.at(-1).id);
    const list = finds.filter(({ id }) => stamped.has(id) || lastPage);
    // If the visitor starts a fresh passport, also clear the map and its
    // keyboard shortcuts. The route actually driven stays on the paper.
    for (const id of inked) if (!stamped.has(id)) inked.delete(id);
    for (const button of [...beside.children]) if (!stamped.has(button.dataset.jump)) button.remove();
    for (const { sheet, points, view, box, tall } of plans) {
      for (const marker of sheet.querySelectorAll('[data-find]')) {
        if (lastPage || stamped.has(marker.dataset.find)) continue;
        const index = points.indexOf(marker);
        if (index >= 0) points.splice(index, 1);
        marker.remove();
      }
      for (const point of points) {
        const { jump: id } = point.dataset, place = known.get(id);
        if (!point.firstChild) point.innerHTML = lettered(place, tall ? ['above'] : SIDES[id] ?? ['right'], place.at ? LETTER.find : LETTER.place);
        point.classList.toggle('reached', stamped.has(id));
      }
      for (const { id, at: [x, y, z] } of list) {
        if (sheet.querySelector(`[data-find="${id}"]`)?.hasAttribute('data-jump') === stamped.has(id)) continue;
        sheet.querySelector(`[data-find="${id}"]`)?.remove();
        const point = document.createElement(stamped.has(id) ? 'button' : 'i'), [a, b] = onPaper([x, y, z], view);
        point.className = stamped.has(id) ? 'point reached find' : 'cross';
        point.dataset.find = id;
        point.dataset.at = `${(a * 10 - box.x) / box.width} ${(b * 10 - box.y) / box.height}`;
        if (stamped.has(id)) { Object.assign(point, { type: 'button', tabIndex: -1, innerHTML: lettered(known.get(id), tall ? ['above'] : SIDES[id] ?? ['right'], LETTER.find) }); point.dataset.jump = id; points.push(point); }
        sheet.querySelector('.here').before(point);
      }
      for (const place of sheet.querySelectorAll('[data-place]')) {
        const id = place.dataset.place, has = stamped.has(id);
        place.toggleAttribute('data-inked', has);
        place.toggleAttribute('data-fresh', has && !inked.has(id));
      }
    }
    // for everybody who hears the map, or goes through it with the keys
    for (const { id, name } of finds) if (stamped.has(id) && !beside.querySelector(`[data-jump="${id}"]`)) beside.insertAdjacentHTML('beforeend', `<button type="button" data-jump="${id}">${name}</button> `);
  }
  /** Where a point is on its sheet, in hundredths. */
  const spotOf = ({ style }) => [parseFloat(style.left), parseFloat(style.top)];
  // Keep every number on the road. On small sheets a discovery can land on
  // top of it. Move just the small dot to the nearest free spot on the page.
  // Both hit testing and the car use the same positions as the printed pins.
  function spaceFinds({ sheet, points, width, box }) {
    const height = width * box.height / box.width;
    const occupied = points.filter(p => !p.dataset.find).map(pin => {
      const [a, b] = spotOf(pin);
      return [a * width / 100, b * height / 100, width < 330 ? 19 : 24];
    });
    for (const mark of sheet.querySelectorAll('[data-find]')) {
      const [a, b] = mark.dataset.at.split(' ').map(Number);
      let x = a * width, y = b * height;
      // Search an expanding spiral around the actual point, in screen pixels.
      for (let i = 1; i < 300 && occupied.some(([px, py, r]) => (px-x)**2 + (py-y)**2 < r*r); i++) {
        const r = 3 * Math.sqrt(i);
        x = a * width + r * Math.cos(2.4 * i);
        y = b * height + r * Math.sin(2.4 * i);
      }
      occupied.push([x, y, width < 330 ? 15 : 18]);
      mark.style.left = `${x / width * 100}%`;
      mark.style.top = `${y / height * 100}%`;
    }
  }
  /** The mark is where the car is, or exactly on the point of its place. A point that would lie under it gives way. */
  function point(place) {
    for (const { here: dot, points, view, box, width = 0 } of plans) {
      const [a, b] = onPaper(car, view), stands = points.find(({ dataset }) => dataset.jump === place), [x, y] = stands ? spotOf(stands) : [(a * 10 - box.x) / box.width * 100, (b * 10 - box.y) / box.height * 100];
      dot.style.left = `${x.toFixed(2)}%`;
      dot.style.top = `${y.toFixed(2)}%`;
      let closest = stands, reach = CLOSE;
      if (!stands && width) for (const each of points) {
        const [px, py] = spotOf(each), pixels = Math.hypot(px - x, (py - y) * box.height / box.width) * width / 100;
        if (pixels < reach) { closest = each; reach = pixels; }
      }
      for (const each of points) each.classList.toggle('taken', each === closest);
      dot.hidden = !!closest;
    }
  }
  /** The current chapter stays marked when the car leaves a pin. */
  function stand() {
    const { id } = chapterAt(at);
    if (id === here) return;
    here = id;
    for (const part of parts) if (part.dataset.jump === id) part.setAttribute('aria-current', 'location'); else part.removeAttribute('aria-current');
    for (const plan of plans) for (const pin of plan.points) pin.toggleAttribute('data-current', pin.dataset.jump === id);
  }

  /** s: the car is so many meters from the start. While it stands at a place it is right there, so that mark, point and road meet. */
  function follow(s) {
    const place = 'ring' in hud.dataset ? chapterAt(s).id : undefined;
    at = story.find(({ id }) => id === place)?.s ?? s;
    point(place);
    stand();
  }

  // ---------------------------------------------------------------- pointing at a place

  /** Somebody points at this place, or at none (null). */
  function light(id) {
    if (id === lit) return;
    lit = id;
    for (const each of chart.querySelectorAll('[data-jump]')) each.toggleAttribute('data-lit', each.dataset.jump === id);
  }
  /** The place that is meant by this spot of the window, or null. */
  function nearest({ clientX, clientY }) {
    const { sheet, points } = shown(), { left, top, width, height } = sheet.getBoundingClientRect();
    const [best] = points.map(point => { const [x, y] = spotOf(point); return { id: point.dataset.jump, away: Math.hypot(left + x / 100 * width - clientX, top + y / 100 * height - clientY) }; }).sort((a, b) => a.away - b.away);
    return best.away < NEAR ? best.id : null;
  }
  // The points are far smaller than a fingertip. So a finger that lies on the plan shows which place it means, may slide on to another one, and drives there when it lifts.
  let pressed = false;
  const aim = event => { const id = nearest(event); light(id); island.toggleAttribute('data-near', !!id); };
  island.addEventListener('pointerdown', event => { pressed = event.isPrimary && event.button === 0 && !early(event); if (pressed) aim(event); });
  island.addEventListener('pointermove', event => { if (event.isPrimary && (event.movementX !== 0 || event.movementY !== 0)) aim(event); });          // a mouse that lies still while the map comes points at nothing
  island.addEventListener('pointerup', event => {
    const id = pressed && nearest(event);
    pressed = false;
    if (event.pointerType !== 'mouse') light(null);
    if (id) shown().points.find(({ dataset }) => dataset.jump === id).click();
  });
  island.addEventListener('touchend', event => { if (event.cancelable) event.preventDefault(); });          // or the same tap would also press what lies under the map. After a slide nothing is pressed anyway
  for (const type of ['pointerleave', 'pointercancel']) island.addEventListener(type, () => { pressed = false; light(null); });
  const placeOf = ({ target }) => target.closest('[data-jump]')?.dataset.jump ?? null;
  for (const list of [tale, beside]) {
    for (const type of ['pointerover', 'pointermove', 'focusin']) list.addEventListener(type, event => { if (event.pointerType !== 'mouse' || event.movementX || event.movementY) light(placeOf(event)); });          // here too
    for (const type of ['pointerleave', 'focusout']) list.addEventListener(type, () => light(null));
    list.addEventListener('click', event => event.preventDefault());          // the same links lead to the written story where nobody can drive
  }

  /** The list fades on the side where there is more. */
  const more = () => {
    const above = tale.scrollTop, below = tale.scrollHeight - tale.clientHeight - above;
    tale.toggleAttribute('data-scrolls', above + below > 4);
    tale.style.setProperty('--above', `${Math.min(Math.max(above, 0), FADE)}px`);
    tale.style.setProperty('--below', `${Math.min(Math.max(below, 0), FADE)}px`);
  };
  tale.addEventListener('scroll', more, { passive: true });
  tale.addEventListener('focusin', ({ target }) => {
    if (target.matches('[data-jump]')) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });

  /** The lines have the same width on every sheet, however large it is. */
  function measure() {
    if (chart.hidden) return;
    const plan = shown(), { sheet, box } = plan, pixel = box.height / sheet.clientHeight;          // how much of the island is one pixel, in decimeters
    plan.width = sheet.clientWidth;
    if (!plan.width || !sheet.clientHeight) return;
    spaceFinds(plan);
    // Keep a long name like MARKETPLACE inside both edges when the phone turns.
    sheet.style.setProperty('--width', `${plan.width}px`);
    for (const pin of plan.points) pin.style.setProperty('--pin', `${spotOf(pin)[0] * plan.width / 100}px`);
    sheet.style.setProperty('--pixel', pixel.toFixed(3));
    sheet.style.setProperty('--fine', Math.min(Math.max((USUAL / pixel) ** .36, .6), 1).toFixed(3));          // on a small sheet everything is a little finer, or the houses would be blots
    sheet.toggleAttribute('data-sized', true);
    if (isOpen) point('ring' in hud.dataset ? here : undefined);
    more();
  }
  /** What the map has shown once is not new any more. */
  let shows = 0;
  function show() {
    seen.set(been);
    for (const id of known.keys()) if (passport.has(id)) inked.add(id);
  }

  return {
    /** Call it with every picture. s: meters along the road. on: is the car on it? Else it has not been driven. */
    ride(s, on = true) {
      const step = on ? Math.min(Math.round(s / STEP), length - 1) : -1;
      if (step === last) return;
      if (step >= 0) for (let i = last < 0 || Math.abs(step - last) * STEP > LEAP ? step : last; ; i += Math.sign(step - i)) { been[i] = 1; if (i === step) break; }
      last = step;
      if (isOpen) fill();
    },
    /** Where the car is: x, y, z in meters. It is only told while the map is open. */
    car(x, z, yaw, y = 2) {
      if (Math.hypot(x - car[0], z - car[2]) < .1) return;
      car = [x, y, z];
      if (!isOpen) return;
      follow(line?.at ?? at);
    },
    /** It lies there now, see papers.js. s: the car is so many meters from the start. */
    open(s) {
      isOpen = true;
      here = '';
      fetchLines(shown());
      fill();
      ink();
      follow(s);
      measure();
      const selected = parts.find(part => part.dataset.jump === here);
      if (selected) tale.scrollTop = selected.offsetTop + (selected.offsetHeight - tale.clientHeight) / 2;
      clearTimeout(shows);
      shows = setTimeout(show, DRAWS);
    },
    close() { isOpen = false; light(null); },
    /** To the next or the last place along the road, with the keys. Enter drives there. */
    step(by) {
      const all = [...parts, ...beside.children], now = all.findIndex(({ dataset }) => dataset.jump === (lit ?? here));
      all[Math.min(Math.max(now + by, 0), all.length - 1)].focus({ preventScroll: true });
    },
    measure() { measure(); if (isOpen) fetchLines(shown()); },
    /** Somebody drives, so the map will be wanted soon. */
    prepare() { fetchLines(plans.find(({ tall }) => tall === matchMedia('(orientation: portrait)').matches)); },
  };
}
