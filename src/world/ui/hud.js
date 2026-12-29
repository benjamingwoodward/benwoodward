// The interface over the island. The world says what happens (show, rests, where ...), and what the visitor wants goes back as events.
// The markup is in components/world/Hud.astro, the words come from data/story.ts.
import { closeWithBack } from '../../lib/back.ts';
import { makeEvents } from '../events.js';
import { makeBeats } from './beats.js';
import { makeReplies } from './replies.js';
import { makeLine } from './line.js';
import { makeMap } from './map.js';
import { makeMark } from './mark.js';
import { makeOpening } from './opening.js';
import { makePapers } from './papers.js';
import { makeShade, UPRIGHT } from './shade.js';

const DRIVING = ['fly', 'drive'];                      // somebody is on the road
const MEMORY = 'island-hints';
const TALL = 15.875;                                   // em: so high the words of the story reach on upright windows
const DRIVES = ['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'];
const PREPARES = 6000;                                 // milliseconds after the landing until the map and the passport are fetched, so that they are there when somebody opens them
const PULL = 12;                                       // pixels after which a finger shows that it does not want to press
const BESIDE = .05;                                    // of the width of an upright window stays free on both sides of the island from the air, as in ui/drawing.css

/**
 * section: <section id="world">. story and reached: see ../story.js. chapters: ../../data/chapters.ts. clock: see ../clock.js.
 * touch: the visitor drives with a finger. reduced: the visitor asked for less motion.
 *
 * Events: clear when the drawing has given way to the island, drive, auto, skip, read, jump(id), map(open), sound(on),
 * onward when somebody has seen enough of a ring, photo(open) while somebody looks closer at a place,
 * free(rect): the part of the picture where no words stand, shade(…): where it has to be darker, see shade.js,
 * grab({ pointerId, x, y, on, mouse }) when a finger, or the mouse, that went down on something here (on) at x, y wants to drive.
 * Keys that drive are only watched here, never taken away.
 */
export function makeHud(section, { story, chapters, clock, reached = [], touch, reduced }) {
  const hud = section.querySelector('.hud'), find = selector => hud.querySelector(selector), all = selector => [...hud.querySelectorAll(selector)];
  const page = find('.page'), track = find('.track'), tip = find('.tip'), last = find('.last'), slips = all('.said'), [wheel, soundButton, mapButton] = ['wheel', 'sound', 'map'].map(name => find(`.word[data-tell="${name}"]`));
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
  const opening = makeOpening(section, hud, { reduced, clear() { tell('clear'); grant(); } });
  const line = makeLine(hud, { story }), mark = makeMark(hud), chart = makeMap(hud, { line, early }), upright = matchMedia(UPRIGHT);
  // Portrait story stamps have their own shade at the top of the screen.
  const shade = makeShade(hud, { page, noted: () => !!shown || !!hud.dataset.told || (mark.shows && !(clock.reading && upright.matches)), tell });
  const beats = makeBeats(hud, { chapters, clock, aloud: say, changed: () => darken() }), replies = makeReplies(hud, { beats, rest }), looks = new Set(find('.closer').dataset.looks.split(' '));
  /** Where words stand the picture gets darker. */
  function darken(atOnce = reduced) {
    const { height } = beats;
    shade.update(state, line.at, height, atOnce);
    for (const { style } of slips) style.setProperty('--speaks', `${height}px`);              // on phones held sideways a hint stands above the sentence
  }

  // ---------------------------------------------------------------- where the words stand

  const isOpen = () => DRIVING.includes(state), seen = () => hud.clientWidth > 0;           // it is out of sight while the story is read, see Hud.astro
  /** The part of the picture without words, in CSS pixels. The car or the island belongs in the middle of it. From the air it is what lies above the page, as for the drawing. */
  function free() {
    const { clientWidth: w, clientHeight: height } = hud, beside = height < w ? 0 : BESIDE * w;
    if (state === 'end') return { x: 0, y: 0, w, h: height };
    if (!isOpen()) return { x: beside, y: 0, w: w - 2 * beside, h: page.offsetTop };
    return { x: 0, y: 0, w, h: height - (upright.matches ? TALL * parseFloat(getComputedStyle(hud).fontSize) : track.offsetHeight) };          // the car always has the same place, whether something is said or not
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
    darken(atOnce || reduced);
  }

  /** The button that somebody pressed while the island was still loading comes up again. */
  const release = () => find('[data-chosen]')?.removeAttribute('data-chosen');

  /** Somebody wants to drive, or go to a place, and the plan still lies over the island. what: an event and its details, as one text. */
  function wish(what) {
    hud.dataset.wish = what;
    find('.opening .disc').dataset.chosen = '';
    say(find('.answer').textContent);
  }
  /** Now the plan is complete, and it goes. */
  function grant() {
    const { wish } = hud.dataset;
    if (state !== 'island' || !wish) return;
    delete hud.dataset.wish;
    if (seen()) tell(...wish.split(' ')); else release();                      // else they have turned to the story meanwhile
  }

  function show(next) {
    if (next === state) return;
    const before = state;
    state = hud.dataset.state = next;
    delete hud.dataset.lands;
    if (before !== 'loading') { rest(); if (next !== 'fly') ignore(); }
    if (next !== 'drive') rests(false);
    if (!isOpen()) { paper(null); hint(null); label(null); }
    if (next === 'island' && before === 'loading') { opening.begin(); if (!hud.dataset.wish) say(`The island is ready.${touch ? '' : ' Press Enter to start.'}`); }
    if (before === 'island' && isOpen()) opening.finish();
    if (next === 'end') { hud.dataset.page = 'ending'; delete last.dataset.seen; }
    if (next === 'still') { delete hud.dataset.page; note(null); }             // the island is gone for good, and what belongs to it goes as well
    if (next === 'drive') { release(); setTimeout(papers.prepare, PREPARES); }
    moved(before === 'loading');
  }

  /** Everything that is measured in pixels is measured again, and all of it at once: no new window makes anything move again. */
  function measure() {
    opening.measure();
    line.measure();
    chart.measure();
    papers.measure();
  }

  // ---------------------------------------------------------------- the way

  let here = null, beside = null;
  /** s: meters along the road. on: the car is on it. at: the place where it stands, on the road or off it. */
  function where(s, on, at) {
    look(at);
    line.where(s);
    chart.ride(s, on);
    papers.where(s);
    const now = story.findIndex(({ to }) => s < to);
    if (now === here || !isOpen()) return;             // behind the drawing the island itself comes first
    here = now;
    darken();
  }

  /** The car is held at a ring, and there was a moment to look around. Now a disc says how it goes on. */
  function rests(yes) {
    if (yes === 'ring' in hud.dataset) return;
    if (!yes && find('.onward').contains(document.activeElement)) rest();
    hud.toggleAttribute('data-ring', yes);
  }

  /** Is there something to look closer at, here where the car stands? */
  function look(at) {
    const seen = looks.has(at) ? at : null;
    if (seen === beside || papers.on === 'closer') return;
    beside = seen;
    if (!seen && document.activeElement?.matches('.chapter > .word')) rest();
    hud.toggleAttribute('data-look', !!seen);
    if (seen) papers.beside(seen);
  }

  // ---------------------------------------------------------------- the sheets of paper

  const papers = makePapers(hud, { chart, line, mark, clock, trip: () => section.trip?.(), isOpen, rest, tell, reduced });
  /** which: 'map', 'passport', 'closer' or null. at: the id of a stamp, or what somebody wants to look at. */
  function paper(which, at) {
    papers.lay(which, which === 'closer' ? at ?? beside : at);
    mapButton.setAttribute('aria-expanded', papers.on === 'map');
  }
  /** Whoever presses a key that drives has seen enough. The paper goes, and the car gets the key, which belonged to the paper until now. */
  function driveOn(code, key) {
    papers.lay(null, null, false);
    section.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true }));
  }
  const changed = closeWithBack(() => !!papers.on, () => paper(null));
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
    darken();
  }

  let noteTimer;
  /** Quiet messages: 'place' and 'sound' did not load, 'lost' (the picture stopped), 'slow' (this device draws only a few pictures per second). 'back' takes them away. */
  function note(kind) {
    clearTimeout(noteTimer);
    all('[data-note]').forEach(slip => { slip.hidden = slip.dataset.note !== kind; });
    if (find('[data-note]:not([hidden])')) hud.dataset.told = kind; else delete hud.dataset.told;
    if (kind && kind !== 'lost') noteTimer = setTimeout(note, 4000);
    darken();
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
    map: () => paper(papers.on ? null : 'map'),
    passport: button => paper('passport', button.dataset.find),
    sound: () => { const playing = soundButton.getAttribute('aria-pressed') !== 'true'; sound(playing); tell('sound', playing); },
  };
  hud.addEventListener('click', ({ target }) => {
    const button = target.closest('button, a');
    if (!button || state === 'loading') return;
    const { tell: want, jump, close, paper: which } = button.dataset;
    if (want) wants[want] ? wants[want](button) : tell(want);
    if (which) paper(which);
    if (jump) { paper(null); tell('jump', jump); }
    if (close === 'map') paper(null);
  });
  // A click must not take the focus away from the road, or the space bar would press the button again.
  hud.addEventListener('mousedown', event => { if (event.target.closest('button, a')) event.preventDefault(); });
  // Everything here stands in the picture, just where a thumb wants to be. So a pull that begins on a word or a button means the road: the same finger drives on, and
  // nothing gets pressed. With the mouse only buttons and links count.
  let finger = null, pulled = false;                   // where it went down
  hud.addEventListener('pointerdown', ({ target, pointerType, pointerId, buttons, clientX: x, clientY: y }) => {
    const button = target.closest('button, a'), mouse = pointerType === 'mouse';
    pulled = false;
    if (target.closest('.track .road')) return;         // sliding along the chapters belongs to the timeline
    finger = buttons === 1 && (button || !mouse) && isOpen() && !papers.on ? { pointerId, x, y, on: target, mouse } : null;
    if (finger && mouse) button.setPointerCapture(pointerId);          // as the browser does it for a finger, else a quick pull is over the picture before it is noticed
  });
  for (const end of ['pointerup', 'pointercancel']) hud.addEventListener(end, () => { finger = null; });          // the mouse goes on moving after that
  hud.addEventListener('pointermove', ({ pointerId, buttons, clientX, clientY }) => {
    if (pointerId !== finger?.pointerId) return;
    const { x, y, on, mouse } = finger;
    if (mouse && buttons !== 1) finger = null;          // it went up over the browser's own menu, where nobody could see it
    if (!finger || Math.hypot(clientX - x, clientY - y) < PULL) return;
    finger = null;
    pulled = true;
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
    if (ctrlKey || metaKey || altKey || repeat || !isOpen() || !seen()) return;
    if (papers.on && DRIVES.includes(code)) return driveOn(code, key);
    if (code === 'KeyM') paper(papers.on === 'map' ? null : 'map');
    if (code === 'KeyP') paper(papers.on === 'passport' ? null : 'passport');
    if (code === 'KeyL' && (beside || papers.on === 'closer')) paper(papers.on === 'closer' ? null : 'closer');
    if (key !== 'Escape') return;
    if (state === 'fly') tell('skip'); else if (papers.on) paper(null); else if ('ring' in hud.dataset) tell('onward');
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
    on, show, where, sound, hint, note, remark, label, free, beats, replies, rests, wish, loading: opening.loading, car: chart.car,
    /** The car was at this place, now or on an earlier visit. */
    stamp: line.reach,
    /** Somebody has found a place off the road, see data/finds.ts: its stamp shows for a moment. */
    found: mark.press,
    /** Does the car drive by itself? Then the switch for it is on. */
    auto,
    /** Somebody touched a photo that hangs on the island: it opens, with the others of its place. photo: as in data/story.ts. */
    photo(photo) { paper('closer', photo); },
    /** Something else lies under the finger only now, so nobody can mean yet what they press. */
    get deaf() { return performance.now() < section.deaf; },
    /** Somebody taps on the picture in the flight: the word that ends it answers. */
    urge() { find('.skip > span').animate([1, .2, 1, .2, 1].map(opacity => ({ opacity })), 900); },
    /** How old Ben is on this part of the road. */
    age: line.age,
    /** The first flight ends in a few seconds. From here on nothing stands in the picture any more. */
    lands() {
      if ('lands' in hud.dataset) return;
      hud.dataset.lands = '';
      darken();
    },
    /** The last words stand beside the next island. x, y: shares of the picture. */
    beside([x, y]) { last.dataset.seen = ''; last.style.setProperty('--x', x.toFixed(4)); last.style.setProperty('--y', y.toFixed(4)); },
    /** The world opens or closes the map. When it closes it, the visitor drives, so the keys belong to the car again, and the passport goes as well. */
    map(open) {
      if (!open) rest();
      paper(open ? 'map' : null);
    },
    stop() {
      opening.stop();
      mark.stop();
      papers.stop();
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
