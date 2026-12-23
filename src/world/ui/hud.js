// The interface over the island. The world says what happens (show, card, where ...), and what the visitor wants goes back as events.
// The markup is in components/world/Hud.astro, the words come from data/story.ts.
import { makeEvents } from '../events.js';
import { fits, fresh, mix } from './brush.js';
import { makeCards, UPRIGHT } from './card.js';
import { makeLine } from './line.js';
import { makeMap } from './map.js';
import { makeNames } from './names.js';
import { makeOpening } from './opening.js';
import { paintButton, paintEdge } from './paints.js';
import { makePhotos } from './photos.js';
import { wash } from './wash.js';

const DRIVING = ['fly', 'drive'];                      // the picture fills the screen, and only the road line stays of the sheet
const MEMORY = 'island-hints';
const FLICK = 45;                                      // pixels that a finger goes down to put a sheet away
const PULL = 12;                                       // pixels after which a finger on a card shows what it wants
const letters = { KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' };

/**
 * section: <section id="world">. story and reached: see ../story.js.
 * touch: the visitor drives with a finger. reduced: the visitor asked for less motion.
 *
 * Events: clear when the drawing on the sheet has given way to the island, drive, auto, skip, read, jump(id), map(open), sound(on),
 * card(null) when the visitor puts a card away, photo(open) while somebody looks at a photo, free(rect),
 * grab({ pointerId, x, y, on }) when a finger that went down on a card (on) at x, y wants to drive.
 * Keys that drive are only watched here, never taken away.
 */
export function makeHud(section, { story, reached = [], touch, reduced }) {
  const hud = section.querySelector('.hud'), find = selector => hud.querySelector(selector), all = selector => [...hud.querySelectorAll(selector)];
  const sheet = find('.sheet'), track = find('.track'), tip = find('.tip'), [wheel, soundButton, mapButton] = ['wheel', 'sound', 'map'].map(name => find(`[data-tell="${name}"]`));
  const { on, tell } = makeEvents();
  let state = 'loading';

  const say = text => { find('[data-said]').textContent = text; };
  const opening = makeOpening(section, hud, { reduced, clear: () => tell('clear') }), photos = makePhotos(hud, { reduced, tell });
  const cards = makeCards(hud, { reduced, tell, say, moved }), line = makeLine(hud, { story, reduced }), names = makeNames(hud), chart = makeMap(hud, { story, reduced, driven: line.driven });

  // ---------------------------------------------------------------- the picture between the paper

  const isOpen = () => DRIVING.includes(state);
  /** The part of the picture that no paper covers, in CSS pixels. The car or the island belongs in the middle of it. */
  function free() {
    const { clientWidth: width, clientHeight: height } = hud, open = isOpen(), edge = open ? 0 : find('.margin.left').offsetWidth;
    const rect = { x: edge, y: edge, w: width - edge * 2, h: (open ? height - track.offsetHeight : sheet.offsetTop) - edge };
    const paper = open && (chart.isOpen ? chart.box() : cards.box());
    if (paper) paper.x > width * .3 ? rect.w = paper.x : rect.h = paper.y;
    return rect;
  }
  function moved() {
    const rect = free();
    hud.style.setProperty('--middle', `${rect.x + rect.w / 2}px`);
    hud.style.setProperty('--floor', `${rect.y + rect.h}px`);
    tell('free', rect);
  }

  /** The button that somebody pressed while the island was still loading comes up again. */
  const release = () => find('[data-chosen]')?.removeAttribute('data-chosen');

  function show(next) {
    if (next === state) return;
    const before = state;
    state = hud.dataset.state = next;
    document.documentElement.classList.toggle('driving', isOpen());
    if (next === 'drive' && before !== 'fly') say(touch ? 'Drag to drive.' : 'Arrow keys to drive. M opens the map.');
    if (!isOpen()) { cards.close(); map(false); hint(null); label(null); }
    const { wish } = hud.dataset;                      // somebody wanted to drive, or go to a place, while the island was still loading
    if (next === 'island' && before === 'loading') { opening.begin(); if (!wish) say(`The island is ready.${touch ? '' : ' Press Enter to drive.'}`); }
    if (next === 'island' && before !== 'loading') delete hud.dataset.new;
    if (before === 'island' && isOpen()) leave();
    if (next === 'end') hud.dataset.page = 'ending';
    if (hud.dataset.page) line.repaint();              // on the ending the road line is larger
    if (next === 'end') { line.finish(); paintButton(find('.ending .drive canvas'), reduced ? 0 : 450); }
    if (next === 'still') { delete hud.dataset.page; note(null); }             // the island is gone for good, and what belongs to it goes as well
    if (next === 'drive') release();
    if (next === 'island' && wish) {
      delete hud.dataset.wish;
      if (hud.getBoundingClientRect().bottom > innerHeight / 2) go(...wish.split(' ')); else release();          // else they have gone on to the article
    }
    moved();
  }

  let origin = null;                                   // where the drive begins in the picture, in pixels: at the car, or at the place that was chosen
  /** The drive begins. Paint runs from there over the page. Under it the page goes, and when the paint is gone too, only the road line is left. */
  function leave() {
    opening.finish();
    if (reduced || hud.dataset.page) return;
    hud.dataset.leaving = 'now';
    wash(find('.wash'), origin ?? [hud.clientWidth * .6, hud.clientHeight / 2], sheet.offsetTop - 20, () => { hud.dataset.leaving = 'covered'; }, () => { delete hud.dataset.leaving; });
  }
  /** Where the car is in the picture as long as the island is seen from the air, and from which side that is (undefined: the camera is still rising). */
  function spot(x, y, angle) {
    origin = [x, y];
    if (state !== 'end') names.sway(angle);            // no names are shown there
  }
  /** What the visitor wants: 'drive', or 'jump' and a place. */
  function go(want, id) {
    if (id && state === 'island') origin = names.footOf(id) ?? origin;
    tell(want, id);
  }

  const [deep, blue] = ['--blue-deep', '--blue'].map(name => getComputedStyle(hud).getPropertyValue(name).trim());
  /** The color of the sheet at a height, from 0 at the top to 1 at the bottom, as in hud.css. */
  const paper = height => mix(deep, blue, Math.min(height / .6, 1));

  /** Everything on canvas is painted for the size that it has now, and all of it at once: no new window makes anything move again. */
  function repaint() {
    opening.measure();
    names.repaint(paper);
    all('.margin canvas, .rim').forEach((canvas, i) => paintEdge(fresh(canvas), ['top', 'left', 'right', 'bottom'][i], canvas.clientWidth, canvas.clientHeight, [() => paper(0), paper, paper, () => paper(1)][i], i + 1));
    all('[data-painted] canvas').forEach(canvas => { if (canvas.clientWidth && !fits(canvas)) paintButton(canvas); });
    line.repaint();
    chart.repaint();
    cards.repaint();
  }

  // ---------------------------------------------------------------- the way

  let here = null;
  function where(s) {
    line.where(s);
    const now = story.findIndex(({ to }) => s < to);
    if (now === here || !isOpen()) return;             // behind the drawing the island itself comes first
    here = now;
    if (story[now + 1]) cards.prepare(story[now + 1].id);          // its photos start loading one place ahead
  }
  const stamp = id => { line.reach(id); cards.first(id); };

  // ---------------------------------------------------------------- the map

  function map(open) {
    if (open === chart.isOpen || (open && !isOpen())) return;
    const inside = chart.holds(document.activeElement);
    chart.show(open);
    hud.toggleAttribute('data-map', open);
    if (inside && !open) mapButton.focus();
    mapButton.setAttribute('aria-expanded', open);
    tell('map', open);
    moved();
  }

  // ---------------------------------------------------------------- the wheel, sound, hints, messages

  const auto = alone => wheel.setAttribute('aria-pressed', alone);
  const sound = playing => soundButton.setAttribute('aria-pressed', playing);

  const known = new Set(recall());
  let shown = null;
  /** 'drive': how to drive. 'auto': how to take the wheel back. null: it goes. understood: it never comes again. */
  function hint(kind, understood = true) {
    if (kind === shown || known.has(kind)) return;
    if (!kind && understood) remember(known.add(shown));
    shown = kind;
    const slip = kind && `${kind}-${touch ? 'touch' : 'keys'}`;
    all('[data-hint]').forEach(hint => { hint.hidden = hint.dataset.hint !== slip; });
  }
  const press = (code, down) => find(`.hint:not([hidden]) [data-key="${letters[code] ?? code}"]`)?.toggleAttribute('data-down', down);

  let noteTimer;
  /** Quiet messages when something could not load: 'place', 'sound', 'lost' (the picture stopped). 'back' takes them away. */
  function note(kind) {
    clearTimeout(noteTimer);
    all('[data-note]').forEach(slip => { slip.hidden = slip.dataset.note !== kind; });
    hud.toggleAttribute('data-told', !!find('[data-note]:not([hidden])'));
    if (kind && kind !== 'lost') noteTimer = setTimeout(note, 7000);
  }

  /** A small label beside the mouse, for what can be clicked on the island. Without text it goes. x, y: the mouse, in CSS pixels. */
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
  hud.addEventListener('click', ({ target }) => {
    const button = target.closest('button, a');
    if (!button || button.closest('dialog') || state === 'loading') return;
    const { tell: want, jump, photo, close, more } = button.dataset;
    if (want) wants[want] ? wants[want]() : go(want);
    if (jump && touch && button.offsetWidth < 24) map(true);          // two stops this close: the finger may mean the other one, so the map asks
    else if (jump) { map(false); go('jump', jump); }
    if (photo) photos.open([...button.closest('.card').querySelectorAll('.print')], +photo);
    if (more !== undefined) cards.turn();
    if (close === 'card') cards.dismiss();
    if (close === 'map') map(false);
  });
  // A click must not take the focus away from the road, or the space bar would press the button again.
  hud.addEventListener('mousedown', event => { if (event.target.closest('button, a') && !event.target.closest('dialog')) event.preventDefault(); });
  // On an upright phone the card and the map are sheets at the bottom, and a finger that goes down puts them away.
  // Somebody has to listen here in any case: only then Safari shows what a finger is pressing (:active).
  let grip = null;                                     // where the finger took the sheet
  hud.addEventListener('touchstart', ({ target, changedTouches }) => {
    const held = matchMedia(UPRIGHT).matches && target.closest('.card, .chart');
    grip = held && !held.querySelector('.body')?.scrollTop ? changedTouches[0].clientY : null;          // a text that has moved goes back first
  }, { passive: true });
  hud.addEventListener('touchend', ({ target, changedTouches }) => {
    if (grip === null || changedTouches[0].clientY - grip < FLICK) return;
    if (chart.holds(target)) map(false); else cards.dismiss();
  });
  // The card lies where a thumb wants to be. A pull up or to the side that begins on it means the road: the card goes, and the same finger drives on.
  // A text that can scroll keeps up and down for itself.
  let finger = null;                                   // where it went down on the card
  hud.addEventListener('pointerdown', ({ target, pointerType, pointerId, clientX: x, clientY: y }) => {
    finger = pointerType !== 'mouse' && target.closest('.card') && !target.closest('a, button') ? { pointerId, x, y, on: target.closest('.card'), scrolls: !!target.closest('[data-long] .body') } : null;
  });
  hud.addEventListener('pointermove', ({ pointerId, clientX, clientY }) => {
    if (pointerId !== finger?.pointerId) return;
    const { x, y, on, scrolls } = finger, across = Math.abs(clientX - x), down = clientY - y;
    if (Math.hypot(across, down) < PULL) return;
    finger = null;
    if (across < (scrolls ? Math.abs(down) : down)) return;
    grip = null;
    cards.dismiss();
    tell('grab', { pointerId, x, y, on });
  });
  // The name of a stop stands above the finger for as long as it is on the dot.
  for (const type of ['pointerdown', 'pointerup', 'pointercancel']) track.addEventListener(type, ({ target, pointerType }) => {
    if (pointerType !== 'mouse') target.closest('button')?.toggleAttribute('data-down', type === 'pointerdown');
  });
  // The brush goes over a button once more when somebody is about to press it.
  hud.addEventListener('pointerover', ({ target, relatedTarget, pointerType }) => {
    const button = target.closest('[data-painted]');
    if (button && !button.contains(relatedTarget) && pointerType === 'mouse' && !reduced) paintButton(button.querySelector('canvas'), 280);
  });

  function keydown({ code, key, ctrlKey, metaKey, altKey, repeat }) {
    press(code, true);
    if (ctrlKey || metaKey || altKey || repeat || photos.isOpen() || !isOpen()) return;
    if (code === 'KeyM') map(!chart.isOpen);
    if (key !== 'Escape') return;
    if (state === 'fly') tell('skip'); else if (chart.isOpen) map(false); else cards.dismiss();
  }
  const keyup = ({ code }) => press(code, false);
  addEventListener('keydown', keydown);
  addEventListener('keyup', keyup);
  /** The style sheet counts in em, so in another window its transitions would run. What moves is there at once instead. */
  const settle = () => hud.getAnimations({ subtree: true }).forEach(move => { if (move instanceof CSSTransition) move.finish(); });
  addEventListener('resize', settle);
  let resizing = 0;
  const watcher = new ResizeObserver(() => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => { repaint(); moved(); }); });
  for (const each of [hud, track]) watcher.observe(each);          // the line also changes when somebody only enlarges the text

  hud.dataset.state = state;
  sound(false);
  repaint();
  for (const id of reached) line.reach(id);
  if (reached.length) delete hud.dataset.new;          // who has been on the road before knows where it starts
  return {
    on, show, where, stamp, sound, hint, note, label, free, spot, loading: opening.loading, car: chart.car,
    /** Does the car drive by itself? Then the switch for it is on. */
    auto,
    /** Opens a photo that hangs on the island, with the others of its place beside it. photo: as in data/story.ts. from: where it is in the window, { x, y, width } in CSS pixels. */
    photo(photo, from = null) { photos.open(...cards.printsWith(photo), from); },
    /** Somebody reads or points at the card right now, so it should not go away by itself. */
    get busy() { return cards.busy(); },
    /** How old Ben is on this part of the road. While a card says it, this one is behind the name, see hud.css. */
    age(n) { find('.age').hidden = false; find('.age b').textContent = n; },
    /** The car has reached a place, or left it (null). */
    card(id) { if (id && isOpen()) cards.open(id); else cards.close(); },
    /** The world opens or closes the map. When it closes it, the visitor drives, so the keys belong to the car again. */
    map(open) {
      if (!open && hud.contains(document.activeElement)) document.activeElement.blur();
      map(open);
    },
    stop() {
      opening.stop();
      watcher.disconnect();
      clearTimeout(noteTimer);
      removeEventListener('keydown', keydown);
      removeEventListener('keyup', keyup);
      removeEventListener('resize', settle);
      document.documentElement.classList.remove('driving');
    },
  };
}

/** Which hints were understood. The browser may forbid to remember that, then they come again next time. */
function recall() { try { return JSON.parse(localStorage.getItem(MEMORY)) ?? []; } catch { return []; } }
function remember(hints) { try { localStorage.setItem(MEMORY, JSON.stringify([...hints])); } catch { /* then not */ } }
