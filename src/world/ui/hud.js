// The interface over the island. The world says what happens (show, card, where ...), and what the visitor wants goes back as events.
// The markup is in components/world/Hud.astro, the words come from data/story.ts.
import { closeWithBack } from '../../lib/back.ts';
import { makeEvents } from '../events.js';
import { makeCards } from './card.js';
import { makeLine } from './line.js';
import { makeMap } from './map.js';
import { makeOpening } from './opening.js';
import { makePhotos } from './photos.js';
import { groundOf, makeShade } from './shade.js';
import { makeYours } from './yours.js';

const DRIVING = ['fly', 'drive'];                      // somebody is on the road
const MEMORY = 'island-hints';
const RINGS = 1.25;                                    // at a place the ring on the road may not lie behind the line of time, so there the free part ends this much higher
const PULL = 12;                                       // pixels after which a finger shows that it does not want to press
const BESIDE = .05;                                    // of the width of an upright window stays free on both sides of the island from the air, as in ui/drawing.css

/**
 * section: <section id="world">. story and reached: see ../story.js.
 * touch: the visitor drives with a finger. reduced: the visitor asked for less motion.
 *
 * Events: clear when the drawing has given way to the island, drive, auto, skip, read, jump(id), map(open), sound(on),
 * card(null) when the visitor sends the words of a place away, photo(open) while somebody looks at a photo,
 * free(rect): the part of the picture where no words stand, shade(…): where it has to be darker, see shade.js, writes with every word that is written at the ending,
 * grab({ pointerId, x, y, on, mouse }) when a finger, or the mouse, that went down on something here (on) at x, y wants to drive.
 * Keys that drive are only watched here, never taken away.
 */
export function makeHud(section, { story, reached = [], touch, reduced }) {
  const hud = section.querySelector('.hud'), find = selector => hud.querySelector(selector), all = selector => [...hud.querySelectorAll(selector)];
  const page = find('.page'), track = find('.track'), tip = find('.tip'), slips = all('.said'), [wheel, soundButton, mapButton] = ['wheel', 'sound', 'map'].map(name => find(`.word[data-tell="${name}"]`));
  const { on, tell } = makeEvents();
  let state = 'loading', shown = null;                 // the state, and the hint that stands there now

  const say = text => { find('[data-said]').textContent = text; };
  /** What has the focus is about to go. The island itself takes it, so the next Tab leads to the first thing that can be seen, and not on into the article. */
  function rest() {
    if (!hud.contains(document.activeElement)) return;
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
  /** Something else lies under the finger now, so for a moment no press counts, see Hud.astro. A finger can still pull. */
  const ignore = () => section.ignore?.(), early = ({ timeStamp }) => timeStamp < section.deaf;
  const opening = makeOpening(section, hud, { reduced, clear: () => tell('clear') }), photos = makePhotos(hud, { reduced, tell, groundOf, ignore });
  const cards = makeCards(hud, { reduced, tell, say, moved, rest }), line = makeLine(hud, { story }), chart = makeMap(hud, { line, rest, early });
  const yours = makeYours(hud, { reduced, writes: () => tell('writes') });
  const shade = makeShade(hud, { page, words: cards.box, hinted: () => !!shown, noted: () => !!hud.dataset.told, tell });

  // ---------------------------------------------------------------- where the words stand

  const isOpen = () => DRIVING.includes(state), seen = () => hud.clientWidth > 0;           // it is out of sight while the story is read, see Hud.astro
  /** The part of the picture without words, in CSS pixels. The car or the island belongs in the middle of it. From the air it is what lies above the page, as for the drawing. */
  function free() {
    const { clientWidth: w, clientHeight: height } = hud, words = isOpen() && cards.box();
    const beside = height < w ? 0 : BESIDE * w;
    if (!isOpen()) return { x: beside, y: 0, w: w - 2 * beside, h: page.offsetTop };
    if (!words) return { x: 0, y: 0, w, h: height - track.offsetHeight };
    // as far from the words as they are from the side of the window
    return cards.upright ? { x: 0, y: 0, w, h: words.y - words.x } : { x: 0, y: 0, w: 2 * words.x + words.w - w, h: height - track.offsetHeight * RINGS };
  }
  /** Tells the world, and the hints, where the words stand now. atOnce: nobody may see the change. */
  function moved(atOnce) {
    const rect = free();
    for (const { style } of slips) {                   // only on these: with the whole interface the browser would go through every line of the drawing again
      style.setProperty('--middle', `${rect.x + rect.w / 2}px`);
      style.setProperty('--room', `${rect.w}px`);
      style.setProperty('--floor', `${rect.y + rect.h}px`);
    }
    tell('free', rect);
    shade.update(state, line.at, atOnce || reduced);
  }

  /** The button that somebody pressed while the island was still loading comes up again. */
  const release = () => find('[data-chosen]')?.removeAttribute('data-chosen');

  function show(next) {
    if (next === state) return;
    const before = state;
    state = hud.dataset.state = next;
    delete hud.dataset.lands;
    if (before !== 'loading') { rest(); if (next !== 'fly') ignore(); }
    if (!isOpen()) { cards.close(); map(false); hint(null); label(null); }
    const { wish } = hud.dataset;                      // somebody wanted to drive, or go to a place, while the island was still loading
    if (next === 'island' && before === 'loading') { opening.begin(); if (!wish) say(`The island is ready.${touch ? '' : ' Press Enter to start.'}`); }
    if (before === 'island' && isOpen()) opening.finish();
    if (next === 'end') hud.dataset.page = 'ending'; else yours.finish();
    if (next === 'still') { delete hud.dataset.page; note(null); }             // the island is gone for good, and what belongs to it goes as well
    if (next === 'drive') release();
    if (next === 'island' && wish) {
      delete hud.dataset.wish;
      if (seen()) tell(...wish.split(' ')); else release();                    // else they have turned to the story meanwhile
    }
    moved(before === 'loading');
  }

  /** Everything that is measured in pixels is measured again, and all of it at once: no new window makes anything move again. */
  function measure() {
    opening.measure();
    line.measure();
    chart.measure();
    cards.measure();
    photos.measure();
  }

  // ---------------------------------------------------------------- the way

  let here = null;
  function where(s) {
    line.where(s);
    const now = story.findIndex(({ to }) => s < to);
    if (now === here || !isOpen()) return;             // behind the drawing the island itself comes first
    here = now;
    if (story[now + 1]) cards.prepare(story[now + 1].id);          // its photos start loading one place ahead
    shade.update(state, s, reduced);
  }

  // ---------------------------------------------------------------- the map

  function map(open) {
    if (open === chart.isOpen || (open && !isOpen())) return;
    chart.show(open, line.at);
    hud.toggleAttribute('data-map', open);
    mapButton.setAttribute('aria-expanded', open);
    tell('map', open);
  }
  const changed = closeWithBack(() => chart.isOpen || photos.isOpen(), () => { map(false); photos.close(); });
  for (const over of ['map', 'photo']) on(over, () => { changed(); ignore(); });

  // ---------------------------------------------------------------- the wheel, sound, hints, messages

  const auto = alone => wheel.setAttribute('aria-pressed', alone);
  const sound = playing => soundButton.setAttribute('aria-pressed', playing);

  const known = new Set(recall());
  /** 'drive': how to drive. 'auto': how to take the wheel back. null: it goes. understood: the one of them that never comes again. */
  function hint(kind, understood) {
    if (understood && !known.has(understood)) remember(known.add(understood));
    if (known.has(kind)) kind = null;                  // nobody needs it twice, but the one that stands there goes
    if (kind === shown) return;
    shown = kind;
    const slip = kind && `${kind}-${touch ? 'touch' : 'keys'}`;
    for (const words of all('[data-hint]')) {
      words.hidden = words.dataset.hint !== slip;
      if (!words.hidden) say(words.textContent);
    }
    shade.update(state, line.at, reduced);
  }

  let noteTimer;
  /** Quiet messages: 'place' and 'sound' did not load, 'lost' (the picture stopped), 'slow' (this device draws only a few pictures per second). 'back' takes them away. */
  function note(kind) {
    clearTimeout(noteTimer);
    all('[data-note]').forEach(slip => { slip.hidden = slip.dataset.note !== kind; });
    if (find('[data-note]:not([hidden])')) hud.dataset.told = kind; else delete hud.dataset.told;
    if (kind && kind !== 'lost') noteTimer = setTimeout(note, 4000);
    shade.update(state, line.at, reduced);
  }
  /** One line of words from the island itself. null: it goes. */
  function remark(words) {
    const { told } = hud.dataset;
    if (told === 'lost') return;
    if (!words) {
      if (told === 'remark') note(null);
      return;
    }
    find('[data-note="remark"]').textContent = words;
    note('remark');
    say(words);
  }

  /** A small label beside the mouse: where a click on a letter box leads. Without text it goes. x, y: the mouse, in CSS pixels. */
  function label(text, x, y) {
    tip.hidden = !text;
    if (!text) return;
    if (tip.textContent !== text) tip.textContent = text;
    const { offsetWidth: width, offsetHeight: height } = tip, { h } = free();
    tip.style.transform = `translate(${x + 14 + width < hud.clientWidth ? x + 14 : x - 10 - width}px, ${Math.min(y + 18, h - height)}px)`;
  }

  // ---------------------------------------------------------------- what the visitor does

  const wants = {
    wheel: () => tell(wheel.getAttribute('aria-pressed') === 'true' ? 'drive' : 'auto'),
    map: () => map(!chart.isOpen),
    sound: () => { const playing = soundButton.getAttribute('aria-pressed') !== 'true'; sound(playing); tell('sound', playing); },
  };
  const enlarge = photo => photos.open([...photo.closest('.slot').querySelectorAll('.print')], +photo.dataset.photo);
  hud.addEventListener('click', ({ target }) => {
    const button = target.closest('button, a');
    if (!button || button.closest('dialog') || state === 'loading') return;
    const { tell: want, jump, photo, close, more } = button.dataset;
    if (want) wants[want] ? wants[want]() : tell(want);
    if (jump) { map(false); tell('jump', jump); }
    if (photo) enlarge(button);
    if (more !== undefined) cards.turn();
    if (close === 'card') { cards.dismiss(); tell('onward'); }
    if (close === 'map') map(false);
  });
  // A click must not take the focus away from the road, or the space bar would press the button again.
  hud.addEventListener('mousedown', event => { if (event.target.closest('button, a') && !event.target.closest('dialog')) event.preventDefault(); });
  // Everything here stands in the picture, just where a thumb wants to be. So a pull that begins on a word, a photo or a button means the road: the same finger
  // drives on, nothing gets pressed, and the words of the place go. A text that can scroll keeps up and down for itself. A finger that goes to the side over a photo
  // opens it, because people swipe there to see the others. The mouse can also select a text, so with it only buttons and links count.
  let finger = null, pulled = false;                   // where it went down
  hud.addEventListener('pointerdown', ({ target, pointerType, pointerId, buttons, clientX: x, clientY: y }) => {
    const words = target.closest('.slot'), button = target.closest('button, a'), mouse = pointerType === 'mouse';
    pulled = false;
    finger = buttons === 1 && (button || !mouse) && isOpen() && !chart.isOpen && !target.closest('dialog') ? { pointerId, x, y, on: target, mouse, words, scrolls: !!target.closest('[data-long] .card') } : null;
    if (finger && mouse) button.setPointerCapture(pointerId);          // as the browser does it for a finger, else a quick pull is over the picture before it is noticed
  });
  for (const end of ['pointerup', 'pointercancel']) hud.addEventListener(end, () => { finger = null; });          // the mouse goes on moving after that
  hud.addEventListener('pointermove', ({ pointerId, buttons, clientX, clientY }) => {
    if (pointerId !== finger?.pointerId) return;
    const { x, y, on, mouse, words, scrolls } = finger, across = Math.abs(clientX - x), along = Math.abs(clientY - y);
    if (mouse && buttons !== 1) finger = null;          // it went up over the browser's own menu, where nobody could see it
    if (!finger || Math.hypot(across, along) < PULL) return;
    finger = null;
    if (scrolls && across < along) return;
    pulled = true;
    const photo = on.closest('[data-photo]');
    if (photo && !mouse && across > along) { enlarge(photo); return; }
    if (words) cards.dismiss();
    tell('grab', { pointerId, x, y, on, mouse });
  });
  hud.addEventListener('click', event => {
    if (!pulled || !event.detail) return;              // a key, which counts no clicks, always presses
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  hud.addEventListener('touchstart', () => {}, { passive: true });          // only then Safari shows what a finger is pressing (:active)

  function keydown({ code, key, ctrlKey, metaKey, altKey, repeat }) {
    pulled = false;                                    // Firefox counts Enter on a link as a click
    if (ctrlKey || metaKey || altKey || repeat || photos.isOpen() || !isOpen() || !seen()) return;
    if (code === 'KeyM') map(!chart.isOpen);
    if (key !== 'Escape') return;
    if (state === 'fly') tell('skip'); else if (chart.isOpen) map(false); else cards.dismiss();
  }
  addEventListener('keydown', keydown);
  /** In a window of another size the style sheets start much of what moves again. It is there at once instead. Only the loading goes on, and what has no end. */
  const settle = () => hud.getAnimations({ subtree: true }).forEach(move => {
    if (move instanceof CSSTransition || !move.effect.target.closest('.page, .drawing') && move.effect.getComputedTiming().endTime < Infinity) move.finish();
  });
  let resizing = 0, resized = -Infinity, anew = false;
  const resize = () => { resized = performance.now(); settle(); };
  addEventListener('resize', resize);
  const watcher = new ResizeObserver(entries => {
    if (!seen()) return;
    anew ||= state !== 'end' || entries.some(({ target }) => target !== page);          // when the ending comes, only the page changes, because it has other words. The light still goes down softly for them
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(() => {
      measure();
      moved(anew);
      anew = false;
      if (performance.now() - resized < 500) settle();
    });
  });
  for (const each of [hud, track, page]) watcher.observe(each);          // the line and the page also change when somebody only enlarges the text

  hud.dataset.state = state;
  sound(false);
  measure();
  for (const id of reached) line.reach(id);
  if (reached.length) delete hud.dataset.new;          // who has been on the road before knows where it starts
  return {
    on, show, where, sound, hint, note, remark, label, free, loading: opening.loading, car: chart.car,
    /** What the visitor has found stands in the ending, see yours.js. */
    yours: yours.tell,
    /** Something waits behind the end of the road: the ending says how to get there. */
    invite(yes) { find('.beyond').hidden = !yes; },
    /** The car was at this place, now or on an earlier visit. */
    stamp: line.reach,
    /** Does the car drive by itself? Then the switch for it is on. */
    auto,
    /** Opens a photo that hangs on the island, with the others of its place beside it. photo: as in data/story.ts. */
    photo(photo) { photos.open(...cards.printsWith(photo)); },
    /** Something else lies under the finger only now, so nobody can mean yet what they press. */
    get deaf() { return performance.now() < section.deaf; },
    /** Somebody taps on the picture in the flight: the word that ends it answers. */
    urge() { find('.skip > span').animate([1, .2, 1, .2, 1].map(opacity => ({ opacity })), 900); },
    /** Somebody reads or points at the words right now, so they should not go away by themselves. */
    get busy() { return cards.busy(); },
    /** How old Ben is on this part of the road. */
    age: line.age,
    /** The car has reached a place, or left it (null). */
    card(id) { if (id && isOpen()) cards.open(id); else cards.close(); },
    /** The first flight ends in a few seconds. From here on nothing stands in the picture any more. */
    lands() {
      if ('lands' in hud.dataset) return;
      hud.dataset.lands = '';
      shade.update(state, line.at, reduced);
    },
    /** The world opens or closes the map. When it closes it, the visitor drives, so the keys belong to the car again. */
    map(open) {
      if (!open) rest();
      map(open);
    },
    stop() {
      opening.stop();
      watcher.disconnect();
      clearTimeout(noteTimer);
      removeEventListener('keydown', keydown);
      removeEventListener('resize', resize);
    },
  };
}

/** Which hints were understood. The browser may forbid to remember that, then they come again next time. */
function recall() { try { return JSON.parse(localStorage.getItem(MEMORY)) ?? []; } catch { return []; } }
function remember(hints) { try { localStorage.setItem(MEMORY, JSON.stringify([...hints])); } catch { /* then not */ } }
