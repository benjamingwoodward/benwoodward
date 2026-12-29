// Each chapter has a faint impression on the page. The first visit inks it and adds the date.
// Off-road stamps stay hidden until the stop is found. On upright screens each page stands alone.
import { chapters } from '../../data/chapters.ts';
import { finds } from '../../data/finds.ts';
import { HABITS, NOTES } from '../../data/notes.ts';
import { leaves } from '../../data/passport.ts';
import data from '../../data/stamps.json';
import { holder } from '../holder.js';
import { passport } from '../passport.js';
import { journeyOf } from './journey.js';
import { onLine, widthOf } from './lettering.js';
import { UPRIGHT } from './shade.js';
import { makePad, SHEET } from './signature.js';
import { impression, inWords, large, medal, seal, small } from './stamps.js';
import { makeTurning } from './turning.js';

const COVER = 620, FIRST = 300, NEXT = 240;            // milliseconds: how long the cover can be seen, until the first new stamp comes down, and from one to the next
const LATER = 4000;                                    // milliseconds in which somebody can still think again before the pages are torn out
const MANY = 4;                                        // notes on the last page
const RAN = 300, HORNS = 2;                            // meters that the car has driven by itself, and how often somebody honked, until that is worth a note

const places = new Map(chapters.map(({ id, place, title }) => [id, { ...data.stamps[id], place, title }])), byRoad = new Map(finds.map(find => [find.id, find]));
const road = data.road.reduce((points, v, i) => { if (i % 2) points.at(-1).push(v / 2); else points.push([v / 2]); return points; }, []);
const make = html => { const box = document.createElement('div'); box.innerHTML = html; return box.firstElementChild; };
const picture = ({ box, svg }, also = '') => `<svg viewBox="${box.join(' ')}" aria-hidden="true" ${also}>${svg}</svg>`;
const ISLE = '-640 -640 1280 1280';                      // half meters: the island from above

/** hud: the interface. trip(): what trip.js knows. tell('press') when a stamp comes down, tell('turn') when a page is turned. */
export function makeBook(hud, { reduced, trip, tell }) {
  const book = hud.querySelector('.passport'), sheets = book.querySelector('.sheets'), said = book.querySelector('[role="status"]'), cover = book.querySelector('.cover'), arrows = [...book.querySelectorAll('[data-turn]')], upright = matchMedia(UPRIGHT);
  const pressed = new Map(), timers = new Set();       // the stamps that are on the pages, and what is still to come
  let now = 'holder', isOpen = false, tears = 0;       // the first page that lies open

  // ---------------------------------------------------------------- the pages

  const leaf = (id, title, line, inside) => make(`<article class="leaf" data-leaf="${id}" hidden><header${line ? '' : ' class="blank"'}><p>${title}</p>${line ? `<h2>${line}</h2>` : ''}</header>${inside}</article>`);
  sheets.append(
    leaf('holder', 'Island passport', 'This passport belongs to', `<div class="pad"><svg viewBox="0 0 ${SHEET.join(' ')}" aria-hidden="true"><path/></svg></div><div class="below"><p class="small"><span>Optional signature · </span>Saved on this device.</p><button type="button" class="word" data-wipe hidden><span>Clear signature</span></button></div>
      <p class="issue-note">Each chapter leaves a stamp in your passport. Follow the side roads to find the smaller ones.</p>
      <div class="crest">${seal(data.coast)}<p class="small"></p></div>`),
    ...leaves.map(({ id, title, name }) => leaf(id, title, name, '<ul class="stage"></ul>')),
    leaf('medal', '52 laps', '', '<div class="stage"></div>'),
    leaf('laps', '52 laps', 'I found a half-mile loop and ran around it 52 times.', '<p class="said-so"></p><div class="stage"></div>'),
    leaf('way', 'This visit', ' ', `<svg class="trace" viewBox="${ISLE}" aria-hidden="true"><image href="/island/heights.svg" x="-640" y="-640" width="1280" height="1280"/><path d="${data.coast}" stroke-width="1.5"/><path class="road" stroke-width="1" stroke-dasharray="3 5" opacity=".45"/><path class="own" stroke-width="2.2"/><circle class="here" r="8"/></svg><div class="keepsake"><button type="button" class="word" data-keep><span>Keep this page</span></button><button type="button" data-include aria-pressed="false" hidden>Include signature</button></div>`),
    leaf('remarks', 'Remarks', 'Valid for one island. The next one is still being drawn.', `<ul class="remarks"></ul><div class="next-one" aria-hidden="true">${picture({ box: [0, 0, data.next.w, data.next.h], svg: `<rect x="1.5" y="1.5" width="301" height="185" stroke-width="1.6" stroke-dasharray="7 6"/><path transform="scale(.5)" d="${data.next.lines}" stroke-width="2.2"/><path d="${onLine('THE NEXT ISLAND', { x: 152, y: 168, size: 11, apart: .42 })}" stroke-width="1.3"/>` })}</div><button type="button" class="word foot" data-tear><span>Tear out the pages</span></button>`),
  );
  const [holds, laps, medals, way, remarks] = ['holder', 'laps', 'medal', 'way', 'remarks'].map(id => sheets.querySelector(`[data-leaf="${id}"]`)), find = (page, selector) => page.querySelector(selector);
  find(way, '.road').setAttribute('d', `M${road.map(p => p.map(v => v * 2).join(' ')).join('L')}`);
  cover.innerHTML = `${seal(data.coast)}Passport`;
  const include = find(way, '[data-include]'), wipe = find(holds, '[data-wipe]'), pad = makePad(find(holds, '.pad'), {
    draw: d => { find(holds, '.pad path').setAttribute('d', d); },
    signed(text) { holder.sign(text); signs(); },
  });

  /** Whoever has signed needs no hint any more, but may want to begin again. */
  function signs() {
    const { signature } = holder;
    wipe.hidden = include.hidden = !signature;
    include.setAttribute('aria-pressed', 'false');
    find(holds, '.below span').hidden = !!signature;
  }
  include.addEventListener('click', () => include.setAttribute('aria-pressed', String(include.getAttribute('aria-pressed') !== 'true')));
  /** A pale, undated outline in the position of a future stamp. */
  const stock = new Map();
  function mount(id, stamp, date) {
    const page = leaves.find(({ stamps }) => id in stamps);
    const { wide, tall } = page.stamps[id], off = byRoad.get(id);
    const scale = off?.frame ? stamp.box[2] / 96 : 1; // a name below its frame can be wider
    const [x, y, size] = wide, [a, b, width] = tall;
    const turn = (places.get(id) ?? off).turn;
    const item = make(`<li class="${date ? 'stamp' : 'impression'}" style="--wide-x:${x};--wide-y:${y};--wide-w:${size * scale};--tall-x:${a};--tall-y:${b};--tall-w:${width * scale};--turn:${turn}deg;--worn:${-(x * 7 % 383)}px ${-(y * 5 % 379)}px">${picture(stamp)}</li>`);
    if (date) {
      const label = make('<span class="sr-only"></span>');
      label.textContent = `${off?.name ?? places.get(id).place}, ${inWords(date)}`;
      item.append(label);
    } else item.setAttribute('aria-hidden', 'true');
    sheets.querySelector(`[data-leaf="${page.id}"] .stage`).append(item);
    return item;
  }
  for (const [id, place] of places) stock.set(id, mount(id, impression(place)));

  /** Only a genuinely visited place receives a date and the sound of the press. */
  function fill() {
    const got = passport.all();
    for (const { id, day } of got) {
      if (pressed.has(id)) continue;
      const place = places.get(id), off = byRoad.get(id);
      if (!place && !off) continue;
      const item = mount(id, place ? large(place, place.place, day) : small(off, day), day);
      item.toggleAttribute('data-dry', !holder.knows(id));
      pressed.set(id, item);
    }
    for (const [id, item] of stock) item.hidden = pressed.has(id) && !pressed.get(id).hasAttribute('data-dry');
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
    title.textContent = words ?? 'Your route so far';
    find(way, '.own').setAttribute('d', lines.map(line => `M${line.map(p => p.map(v => (v * 2).toFixed(1)).join(' ')).join('L')}`).join(''));
    here.toggleAttribute('hidden', !last);
    if (last) { here.setAttribute('cx', last[0] * 2); here.setAttribute('cy', last[1] * 2); }
    holder.note([facts.splashes && 'swim', facts.hops && 'hop', facts.horns >= HORNS && 'horn', facts.self > RAN && facts.driven > RAN && 'passenger', ...passport.notes()].filter(Boolean));
    find(remarks, '.remarks').replaceChildren(...holder.notes.slice(0, MANY).map(id => {
      const words = NOTES[id] ?? HABITS[id], text = words.toUpperCase(), size = 13, wide = widthOf(text, size, .38);
      return make(`<li>${picture({ box: [-2, -4, wide + 4, 24], svg: `<path d="${onLine(text, { x: 0, y: 16, size, align: 0, apart: .38 })}" stroke-width="1.25"/>` })}<span class="sr-only">${words}</span></li>`);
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
      if (stock.has(id)) stock.get(id).hidden = true;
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
    // An early page turn cancels the cover timer. Dismiss the cover as well.
    if (wait === FIRST) cover.hidden = true;
    [now] = view;
    find(book, '[data-folio]').textContent = `${at + 1} / ${all.length}`;
    for (const page of sheets.children) { page.hidden = !view.includes(page.dataset.leaf); page.classList.toggle('right', page.dataset.leaf === view[1]); page.scrollTop = 0; }
    arrows.forEach((arrow, i) => arrow.setAttribute('aria-disabled', at === [0, all.length - 1][i]));
    said.textContent = [...sheets.children].filter(({ hidden }) => !hidden).map(page => [...page.querySelectorAll('header:not(.blank) > *, .stamp .sr-only')].map(({ textContent }) => textContent.replace(/\.?$/, '.')).join(' ')).join(' ');
    land(view, wait);
  }
  const { turn, stop } = makeTurning(sheets, { reduced, lay, tell, isOpen: () => isOpen, leaves: '.pad, button', next(way) { const all = views(); return all[all.findIndex(([id]) => id === now) + way]; } });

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
    await keep({ data, lines, words, signature: include.getAttribute('aria-pressed') === 'true' ? holder.signature : '', stamps: last.map(({ id, day }) => ({ ...large(places.get(id), places.get(id).place, day), turn: places.get(id).turn })) });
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
    close() { isOpen = false; stop(); hush(); cover.hidden = true; calm(); },
    turn,
  };
}

/** 461 → '7 minutes, 41 seconds' */
function spoken(seconds) { return [[Math.floor(seconds / 60), 'minute'], [Math.round(seconds % 60), 'second']].filter(([n]) => n).map(([n, word]) => `${n} ${word}${n > 1 ? 's' : ''}`).join(', '); }
