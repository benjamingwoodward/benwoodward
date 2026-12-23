// The interface over the island. The world says what happens (show, card, where ...), and what the visitor wants goes back as events.
// The markup is in components/world/Hud.astro, the words come from data/story.ts.
import { makeEvents } from '../events.js';
import { fresh } from './brush.js';
import { makeCards } from './card.js';
import { makeLine } from './line.js';
import { makeMap } from './map.js';
import { makeOpening } from './opening.js';
import { paintButton, paintEdge } from './paints.js';
import { makePhotos } from './photos.js';

const DRIVING = ['fly', 'drive'];                      // the picture fills the screen, and only the road line stays of the sheet
const MEMORY = 'island-hints';
const letters = { KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' };

/**
 * section: <section id="world">. story and reached: see ../story.js.
 * touch: the visitor drives with a finger. reduced: the visitor asked for less motion.
 *
 * Events: drive, auto, skip, read, jump(id), map(open), sound(on), card(null) when the visitor puts a card away,
 * photo(open) while somebody looks at a photo or reads a sheet that is pulled up, free(rect).
 * Keys that drive are only watched here, never taken away.
 */
export function makeHud(section, { story, reached = [], touch, reduced }) {
  const hud = section.querySelector('.hud'), find = selector => hud.querySelector(selector), all = selector => [...hud.querySelectorAll(selector)];
  const sheet = find('.sheet'), track = find('.track'), mapButton = find('[data-tell="map"]'), soundButton = find('[data-tell="sound"]');
  const { on, tell } = makeEvents();
  let state = 'loading';

  const say = text => { find('[data-said]').textContent = text; };
  const opening = makeOpening(section, hud, { reduced }), photos = makePhotos(hud, { reduced, tell });
  const cards = makeCards(hud, { reduced, tell, say, moved }), line = makeLine(hud, { story, reduced }), chart = makeMap(hud, { story, reduced, driven: line.driven });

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

  function show(next) {
    if (next === state) return;
    const before = state;
    state = hud.dataset.state = next;
    document.documentElement.classList.toggle('driving', isOpen());
    if (next === 'drive' && before !== 'fly') say(touch ? 'Pull with a finger to drive.' : 'The arrow keys drive. M opens the map.');
    if (!isOpen()) { cards.close(); map(false); hint(null); }
    if (next === 'island' && before === 'loading') { opening.begin(); say('The island is ready. Press Enter to drive.'); }
    if (next === 'end') hud.dataset.page = 'ending';
    if (hud.dataset.page) line.repaint();              // on the ending the road line is larger
    if (next === 'end') { line.finish(); paintButton(find('.ending .drive canvas'), reduced ? 0 : 450); }
    const { wish } = hud.dataset;                      // somebody wanted to drive while the island was still loading
    if (next === 'island' && wish) { delete hud.dataset.wish; tell(wish); }
    moved();
  }

  /** Everything on canvas is painted for the size that it has now. */
  function repaint() {
    all('.margin canvas, .rim').forEach((canvas, i) => paintEdge(fresh(canvas), ['top', 'left', 'right', 'bottom'][i], canvas.clientWidth, canvas.clientHeight, getComputedStyle(hud).getPropertyValue('--blue').trim(), i + 1));
    all('[data-painted] canvas').forEach(canvas => { if (canvas.clientWidth) paintButton(canvas); });
    line.repaint();
    chart.repaint();
    cards.repaint();
  }

  // ---------------------------------------------------------------- the way

  let here = null;
  function where(s) {
    line.where(s);
    const now = story.findIndex(({ to }) => s < to);
    if (now === here) return;
    here = now;
    if (story[now + 1]) cards.prepare(story[now + 1].id);          // its photos start loading one place ahead
  }
  const stamp = id => { line.reach(id); cards.first(id); };

  function age(n) {
    find('.age').hidden = false;
    find('.age b').textContent = n;
  }

  // ---------------------------------------------------------------- the map

  function map(open) {
    if (open === chart.isOpen || (open && !isOpen())) return;
    const inside = chart.holds(document.activeElement);
    chart.show(open);
    if (inside && !open) mapButton.focus();
    hud.toggleAttribute('data-map', open);
    mapButton.setAttribute('aria-expanded', open);
    tell('map', open);
    moved();
  }

  // ---------------------------------------------------------------- sound, hints, messages

  const sound = playing => soundButton.setAttribute('aria-pressed', playing);

  const known = new Set(recall());
  let shown = null;
  /** 'drive': how to drive. 'auto': how to take the wheel back. null: the visitor has understood, so it never comes again. */
  function hint(kind) {
    if (kind === shown || known.has(kind)) return;
    if (!kind) remember(known.add(shown));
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
    if (kind !== 'lost') noteTimer = setTimeout(note, 7000);
  }

  // ---------------------------------------------------------------- what the visitor does

  const wants = {
    map: () => map(!chart.isOpen),
    sound: () => { const playing = soundButton.getAttribute('aria-pressed') !== 'true'; sound(playing); tell('sound', playing); },
  };
  hud.addEventListener('click', ({ target }) => {
    const button = target.closest('button, a');
    if (!button || button.closest('dialog')) return;
    const { tell: want, jump, photo, close } = button.dataset;
    if (want && state !== 'loading') wants[want] ? wants[want]() : tell(want);
    if (jump) { map(false); tell('jump', jump); }
    if (photo) photos.open(button.closest('.card'), +photo);
    if (close === 'card') cards.dismiss();
    if (close === 'map') map(false);
  });
  // A click must not take the focus away from the road, or the space bar would press the button again.
  hud.addEventListener('mousedown', event => { if (event.target.closest('button, a') && !event.target.closest('dialog')) event.preventDefault(); });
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
  let resizing = 0;
  const watcher = new ResizeObserver(() => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => { repaint(); moved(); }); });
  watcher.observe(hud);

  hud.dataset.state = state;
  sound(false);
  repaint();
  for (const id of reached) line.reach(id);
  return {
    on, show, where, stamp, age, sound, hint, note, free, loading: opening.loading, car: chart.car,
    card: id => { if (id && isOpen()) cards.open(id); else cards.close(); },
    /** The world opens or closes the map. When it closes it, the visitor drives, so the keys belong to the car again. */
    map(open) {
      if (!open && hud.contains(document.activeElement)) document.activeElement.blur();
      map(open);
    },
    stop() {
      opening.stop();
      watcher.disconnect();
      removeEventListener('keydown', keydown);
      removeEventListener('keyup', keyup);
      document.documentElement.classList.remove('driving');
    },
  };
}

/** Which hints were understood. The browser may forbid to remember that, then they come again next time. */
function recall() { try { return JSON.parse(localStorage.getItem(MEMORY)) ?? []; } catch { return []; } }
function remember(hints) { try { localStorage.setItem(MEMORY, JSON.stringify([...hints])); } catch { /* then not */ } }
