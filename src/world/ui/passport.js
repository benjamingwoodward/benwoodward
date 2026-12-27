// The passport: whose it is, three questions with the stamps of the places where somebody has been, and at the end the way they went. An empty page is just paper: nothing here counts anything, and
// nothing says what is missing. Two pages lie side by side, on upright phones one. The words turn them, the arrow keys, and a finger.
import { chapters } from '../../data/chapters.ts';
import { finds } from '../../data/finds.ts';
import { leaves, notes } from '../../data/passport.ts';
import data from '../../data/stamps.json';
import { holder } from '../holder.js';
import { passport } from '../passport.js';
import { journeyOf } from './journey.js';
import { onLine, widthOf } from './lettering.js';
import { UPRIGHT } from './shade.js';
import { makePad, SHEET } from './signature.js';
import { inWords, large, medal, small } from './stamps.js';

const SHIFT = 24, GOES = 100, COMES = 160;             // pixels and milliseconds: how a page is turned
const COVER = 620, FIRST = 300, NEXT = 240;            // milliseconds: how long the cover can be seen, until the first new stamp comes down, and from one to the next
const FOLLOWS = .45, TURNS = 48, QUICK = .45;          // how far a page goes with the finger, and after how many pixels, or pixels in a millisecond, it is turned
const LATER = 4000;                                    // milliseconds in which somebody can still think again before the pages are torn out
const MANY = 4;                                        // notes on the last page
const RAN = 300, HORNS = 2;                            // meters that the car has driven by itself, and how often somebody honked, until that is worth a note

const places = new Map(chapters.map(({ id, place, title }) => [id, { ...data.stamps[id], place, title }])), byRoad = new Map(finds.map(find => [find.id, find]));
const road = data.road.reduce((points, v, i) => { if (i % 2) points.at(-1).push(v / 2); else points.push([v / 2]); return points; }, []);
const make = html => { const box = document.createElement('div'); box.innerHTML = html; return box.firstElementChild; };
const picture = ({ box, svg }, also = '') => `<svg viewBox="${box.join(' ')}" aria-hidden="true" ${also}>${svg}</svg>`;
const ISLE = '-340 -340 680 680';                      // half meters: the island from above

/** hud: the interface. trip(): what trip.js knows. tell('press') when a stamp comes down, tell('turn') when a page is turned. */
export function makeBook(hud, { reduced, trip, tell }) {
  const book = hud.querySelector('.passport'), sheets = book.querySelector('.sheets'), said = book.querySelector('[role="status"]'), cover = book.querySelector('.cover'), arrows = [...book.querySelectorAll('[data-turn]')], upright = matchMedia(UPRIGHT);
  const pressed = new Map(), timers = new Set();       // the stamps that are on the pages, and what is still to come
  let now = 'holder', isOpen = false, tears = 0;       // the first page that lies open

  // ---------------------------------------------------------------- the pages

  const leaf = (id, title, line, inside) => make(`<article class="leaf" data-leaf="${id}" hidden><header${line ? '' : ' class="blank"'}><p>${title}</p>${line ? `<h2>${line}</h2>` : ''}</header>${inside}</article>`);
  sheets.append(
    leaf('holder', 'Passport', 'This passport belongs to', `<div class="pad"><svg viewBox="0 0 ${SHEET.join(' ')}" aria-hidden="true"><path/></svg></div><div class="below"><p class="small"><span>Sign here, if you like. </span>It stays on this device.</p><button type="button" class="word" data-wipe hidden><span>Wipe it off</span></button></div>
      <div class="crest"><svg viewBox="${ISLE}" aria-hidden="true"><path d="${data.coast}" stroke-width="4.5"/><image href="/island/heights.svg" x="-340" y="-340" width="680" height="680"/></svg><p class="small"></p></div>`),
    ...leaves.map(({ id, title, question }) => leaf(id, title, question, '<ul class="stage"></ul>')),
    leaf('medal', '52 laps', '', '<div class="stage"></div>'),
    leaf('laps', '52 laps', 'It also changed my understanding of what I was capable of.', '<p class="said-so"></p><div class="stage"></div>'),
    leaf('way', 'This visit', ' ', `<svg class="trace" viewBox="${ISLE}" aria-hidden="true"><image href="/island/heights.svg" x="-340" y="-340" width="680" height="680"/><path d="${data.coast}" stroke-width="1.5"/><path class="road" stroke-width="1" stroke-dasharray="3 5" opacity=".45"/><path class="own" stroke-width="2.2"/><circle class="here" r="8"/></svg><button type="button" class="word foot" data-keep><span>Keep this page</span></button>`),
    leaf('remarks', 'Remarks', 'Valid for one island. The next one is still being drawn.', `<ul class="remarks"></ul><div class="next-one" aria-hidden="true">${picture({ box: [0, 0, data.next.w, data.next.h], svg: `<rect x="1.5" y="1.5" width="301" height="185" stroke-width="1.6" stroke-dasharray="7 6"/><path transform="scale(.5)" d="${data.next.lines}" stroke-width="2.2"/><path d="${onLine('THE NEXT ISLAND', { x: 152, y: 168, size: 11, apart: .42 })}" stroke-width="1.3"/>` })}</div><button type="button" class="word foot" data-tear><span>Tear out the pages</span></button>`),
  );
  const [holds, laps, medals, way, remarks] = ['holder', 'laps', 'medal', 'way', 'remarks'].map(id => sheets.querySelector(`[data-leaf="${id}"]`)), find = (page, selector) => page.querySelector(selector);
  find(way, '.road').setAttribute('d', `M${road.map(p => p.map(v => v * 2).join(' ')).join('L')}`);
  cover.innerHTML = `<svg viewBox="${ISLE}"><path d="${data.coast}" stroke-width="1.6"/></svg>Passport`;

  const wipe = find(holds, '[data-wipe]'), pad = makePad(find(holds, '.pad'), {
    draw: d => { find(holds, '.pad path').setAttribute('d', d); },
    signed(text) { holder.sign(text); signs(); },
  });

  /** Whoever has signed needs no hint any more, but may want to begin again. */
  function signs() { const { signature } = holder; wipe.hidden = !signature; find(holds, '.below span').hidden = !!signature; }
  /** Everything that somebody has got, on its page. What nobody has seen there yet is still dry. */
  function fill() {
    const got = passport.all();
    for (const { id, day } of got) {
      if (pressed.has(id)) continue;
      const on = leaves.find(({ stamps }) => id in stamps), { wide, tall } = on.stamps[id], place = places.get(id), off = byRoad.get(id), turn = (place ?? off).turn;
      const share = (stamp, wideness) => +(wideness * (off?.frame ? stamp.box[2] / 96 : 1)).toFixed(1), stamp = place ? large(place, place.place, day) : small(off, day);          // the name below a small one may be wider than its frame
      const item = make(`<li class="stamp" style="--wide-x:${wide[0]};--wide-y:${wide[1]};--wide-w:${share(stamp, wide[2])};--tall-x:${tall[0]};--tall-y:${tall[1]};--tall-w:${share(stamp, tall[2])};--turn:${turn}deg;--worn:${-(wide[0] * 7 % 383)}px ${-(wide[1] * 5 % 379)}px">${picture(stamp)}<span class="sr-only">${place ? place.place : off.name}, ${inWords(day)}</span></li>`);
      item.toggleAttribute('data-dry', !holder.knows(id));
      sheets.querySelector(`[data-leaf="${on.id}"] .stage`).append(item);
      pressed.set(id, item);
    }
    const { laps: ran } = holder;
    if (ran && !find(medals, '.stamp')) {
      for (const page of [medals, laps]) find(page, '.stage').append(make(`<div class="stamp" style="--wide-x:300;--wide-y:210;--wide-w:380;--tall-x:171;--tall-y:262;--tall-w:290;--turn:-5deg;--worn:-120px -60px">${picture(medal(ran))}</div>`));
      find(laps, '.said-so').textContent = `Your 52 laps took ${spoken(ran.seconds)}. Mine took a little longer.`;
    }
    pad.set(holder.signature);
    signs();
    find(holds, '.crest p').innerHTML = `Issued at the Harbor<br>${inWords(holder.issue())}`;
  }
  /** The last pages are written anew each time: they tell what has happened up to now. */
  function write() {
    const facts = trip() ?? {}, { lines, words } = journeyOf(facts, road), last = lines.at(-1)?.at(-1), title = find(way, 'h2'), here = find(way, '.here');
    title.textContent = words ?? '';
    find(way, '.own').setAttribute('d', lines.map(line => `M${line.map(p => p.map(v => (v * 2).toFixed(1)).join(' ')).join('L')}`).join(''));
    here.toggleAttribute('hidden', !last);
    if (last) { here.setAttribute('cx', last[0] * 2); here.setAttribute('cy', last[1] * 2); }
    holder.note([facts.splashes && 'swim', facts.hops && 'hop', facts.horns >= HORNS && 'horn', facts.self > RAN && facts.driven > RAN && 'passenger', ...passport.notes()].filter(Boolean));
    find(remarks, '.remarks').replaceChildren(...holder.notes.slice(0, MANY).map(id => {
      const text = notes[id].toUpperCase(), size = 13, wide = widthOf(text, size, .38);
      return make(`<li>${picture({ box: [-2, -4, wide + 4, 24], svg: `<path d="${onLine(text, { x: 0, y: 16, size, align: 0, apart: .38 })}" stroke-width="1.25"/>` })}<span class="sr-only">${notes[id]}</span></li>`);
    }));
  }

  // ---------------------------------------------------------------- turning them

  const full = id => leaves.find(leaf => leaf.id === id).stamps, has = id => Object.keys(full(id)).some(stamp => pressed.has(stamp));
  /** What can lie open, in order. On phones a second page of an act is only there when there is something on it. */
  const views = () => {
    const ran = !!holder.laps;
    return upright.matches ? ['holder', 'one', 'two', has('three') && 'three', 'four', has('five') && 'five', ran && 'laps', 'way', 'remarks'].filter(Boolean).map(id => [id])
      : [['holder', 'one'], ['two', 'three'], ['four', 'five'], ran && ['medal', 'laps'], ['way', 'remarks']].filter(Boolean);
  };
  const viewOf = id => views().find(view => view.includes(id)) ?? views()[0];

  const later = (run, time) => { const timer = setTimeout(() => { timers.delete(timer); run(); }, time); timers.add(timer); };
  function hush() { for (const timer of timers) clearTimeout(timer); timers.clear(); }
  /** What is new on the open pages comes down, one after the other. */
  function land(view, wait) {
    const fresh = [...pressed].filter(([, item]) => item.hasAttribute('data-dry') && view.includes(item.closest('.leaf').dataset.leaf));
    fresh.forEach(([id, item], i) => later(() => {
      item.removeAttribute('data-dry');
      if (!reduced) item.classList.add('lands');
      holder.saw(id);
      tell('press');
    }, wait + i * NEXT));
  }
  /** These pages lie open now. */
  function lay(view, wait = FIRST) {
    const all = views(), at = all.findIndex(([id]) => id === view[0]);
    hush();
    [now] = view;
    for (const page of sheets.children) { page.hidden = !view.includes(page.dataset.leaf); page.classList.toggle('right', page.dataset.leaf === view[1]); page.scrollTop = 0; }
    arrows.forEach((arrow, i) => arrow.setAttribute('aria-disabled', at === [0, all.length - 1][i]));
    said.textContent = [...sheets.children].filter(({ hidden }) => !hidden).map(page => [...page.querySelectorAll('header:not(.blank) > *, .stamp .sr-only')].map(({ textContent }) => textContent.replace(/\.?$/, '.')).join(' ')).join(' ');
    land(view, wait);
  }
  let moving = null;
  /** way: 1 to the next pages, -1 back. from: pixels that a finger has already moved them. */
  function turn(way, from = 0) {
    moving?.finish();
    const all = views(), next = all[all.findIndex(([id]) => id === now) + way];
    if (!next) return back(from);
    tell('turn');
    if (reduced) return lay(next);
    const goes = sheets.animate([{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: `translateX(${from - way * SHIFT}px)`, opacity: 0 }], { duration: GOES, easing: 'ease-in' });
    let done = false;
    const swap = () => {
      if (done) return;
      done = true;
      moving = null;
      if (!isOpen) return;
      lay(next);
      sheets.animate([{ transform: `translateX(${way * SHIFT}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: COMES, easing: 'cubic-bezier(.2, .6, .2, 1)' });
    };
    goes.onfinish = swap;
    moving = { finish() { goes.cancel(); swap(); } };
  }
  /** The page falls back to where it was. */
  function back(from) { if (from && !reduced) sheets.animate([{ transform: `translateX(${from}px)` }, { transform: 'none' }], { duration: COMES, easing: 'cubic-bezier(.2, .6, .2, 1)' }); }

  // a finger pulls the page, and it comes along a little
  let finger = null;
  sheets.addEventListener('pointerdown', ({ target, isPrimary, pointerType, pointerId, clientX: x, clientY: y, timeStamp }) => { finger = isPrimary && pointerType !== 'mouse' && !target.closest('.pad, button') ? { id: pointerId, x, y, time: timeStamp, far: 0, pulls: false } : null; });
  sheets.addEventListener('pointermove', ({ pointerId, clientX, clientY }) => {
    if (pointerId !== finger?.id) return;
    const dx = clientX - finger.x;
    if (!finger.pulls && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(clientY - finger.y)) finger.pulls = true;
    if (!finger.pulls) return;
    const all = views(), ends = !all[all.findIndex(([id]) => id === now) - Math.sign(dx)];
    finger.dx = dx;
    finger.far = dx * FOLLOWS * (ends ? .3 : 1);
    if (!reduced) sheets.style.transform = `translateX(${finger.far.toFixed(1)}px)`;
  });
  const lifts = ({ pointerId, timeStamp, type }) => {
    if (pointerId !== finger?.id) return;
    const { dx = 0, far, time, pulls } = finger;
    finger = null;
    sheets.style.transform = '';
    if (!pulls) return;
    if (type === 'pointerup' && (Math.abs(dx) > TURNS || Math.abs(dx) / Math.max(timeStamp - time, 1) > QUICK)) turn(-Math.sign(dx), far); else back(far);
  };
  for (const type of ['pointerup', 'pointercancel']) sheets.addEventListener(type, lifts);

  // ---------------------------------------------------------------- the words on the pages

  /** The second press within a moment tears them out. */
  const tear = find(remarks, '[data-tear]');
  function calm() { clearTimeout(tears); tears = 0; tear.firstElementChild.textContent = 'Tear out the pages'; }
  tear.addEventListener('click', () => {
    if (!tears) { tear.firstElementChild.textContent = 'Really tear them out'; tears = setTimeout(calm, LATER); return; }
    calm();
    passport.empty();
    holder.forget();
    for (const item of pressed.values()) item.remove();
    pressed.clear();
    for (const item of sheets.querySelectorAll('.stamp')) item.remove();
    fill();
    write();
    tell('turn');
    lay(viewOf('holder'));
  });
  wipe.addEventListener('click', () => { holder.sign(''); pad.set(''); signs(); });
  find(way, '[data-keep]').addEventListener('click', async () => {
    const { keep } = await import('./keepsake.js'), { lines, words } = journeyOf(trip(), road), last = passport.all().filter(({ kind }) => kind === 'place').slice(-2);
    await keep({ data, lines, words, signature: holder.signature, stamps: last.map(({ id, day }) => ({ ...large(places.get(id), places.get(id).place, day), turn: places.get(id).turn })) });
  });
  for (const arrow of arrows) arrow.addEventListener('click', () => { if (arrow.getAttribute('aria-disabled') !== 'true') turn(+arrow.dataset.turn); });
  upright.addEventListener('change', () => { if (isOpen) lay(viewOf(now)); });

  return {
    /** at: the id of a stamp whose page shall lie open. */
    open(at) {
      const first = !holder.issued;
      isOpen = true;
      fill();
      write();
      calm();
      const newest = [...pressed].filter(([, item]) => item.hasAttribute('data-dry')).at(-1)?.[0], stamp = at ?? newest, page = at === 'laps' ? 'laps' : stamp && leaves.find(({ stamps }) => stamp in stamps)?.id;
      if (!first || at) return lay(viewOf(page ?? now));
      if (reduced) return lay(viewOf('holder'));
      cover.hidden = false;
      cover.classList.remove('opens');
      lay(viewOf('holder'), COVER + FIRST + 200);
      later(() => { cover.classList.add('opens'); later(() => { cover.hidden = true; }, 300); }, COVER);
    },
    close() { isOpen = false; moving = null; hush(); cover.hidden = true; calm(); },
    turn,
  };
}

/** 461 → '7 minutes, 41 seconds' */
function spoken(seconds) { return [[Math.floor(seconds / 60), 'minute'], [Math.round(seconds % 60), 'second']].filter(([n]) => n).map(([n, word]) => `${n} ${word}${n > 1 ? 's' : ''}`).join(', '); }
