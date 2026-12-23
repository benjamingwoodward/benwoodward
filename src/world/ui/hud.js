// The interface over the island. The world says what happens (show, card, where ...), and what the visitor wants goes back as events.
// The markup is in components/world/Hud.astro, the words come from data/story.ts.
import { makeEvents } from '../events.js';
import { makeCards } from './card.js';
import { flip } from './flaps.js';
import { makePhotos } from './photos.js';

const DRIVING = ['fly', 'drive'];                      // the paper is open and the picture fills the screen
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
  const track = find('.track'), sheet = find('.sheet'), chart = find('.chart'), mapButton = find('[data-tell="map"]'), soundButton = find('[data-tell="sound"]');
  const length = +track.dataset.length, { on, tell } = makeEvents();
  let state = 'loading';

  const say = text => { find('[data-said]').textContent = text; };
  const photos = makePhotos(hud, { reduced, tell });
  const cards = makeCards(hud, { reduced, tell, say, moved });

  // ---------------------------------------------------------------- the picture between the paper

  const isOpen = () => DRIVING.includes(state);
  /** The part of the picture that no paper covers, in CSS pixels. The car or the island belongs in the middle of it. */
  function free() {
    const { clientWidth: width, clientHeight: height } = hud, open = isOpen(), edge = open ? 0 : find('.margin.left').offsetWidth;
    const rect = { x: edge, y: edge, w: width - edge * 2, h: (open ? height - track.offsetHeight : sheet.offsetTop) - edge };
    const paper = !open ? null : chart.hidden ? cards.box() : { x: chart.offsetLeft, y: chart.offsetTop };
    if (paper) paper.x > width * .3 ? rect.w = paper.x : rect.h = paper.y;
    return rect;
  }
  function moved() { tell('free', free()); }

  function show(next) {
    if (next === state) return;
    const before = state;
    state = hud.dataset.state = next;
    document.documentElement.classList.toggle('driving', isOpen());
    if (next === 'drive' && before !== 'fly') say(touch ? 'Pull with a finger to drive.' : 'The arrow keys drive. M opens the map.');
    if (!isOpen()) { cards.close(); map(false); hint(null); }
    if (next === 'end') {
      hud.dataset.page = 'ending';
      all('.ending .flaps').forEach((board, i) => flip(board, board.dataset.text, { still: reduced, wait: 500 + i * 200 }));
    }
    const { wish } = hud.dataset;                      // somebody pressed Drive while the island was still loading
    if (next === 'island' && wish) { delete hud.dataset.wish; tell(wish); }
    moved();
  }

  // ---------------------------------------------------------------- the road line

  /** It is drawn from left to right while the island loads. */
  const loading = share => track.style.setProperty('--drawn', share.toFixed(3));

  let at = -1, here = null;
  function where(s) {
    if (Math.abs(s - at) < .15) return;
    if (Math.abs(s - at) > .4) track.style.setProperty('--face', s < at ? -1 : 1);
    track.style.setProperty('--at', Math.min(s / length, 1).toFixed(4));
    at = s;
    const now = story.findIndex(({ to }) => s < to);
    if (now === here) return;
    here = now;
    all('[data-stop]').forEach(stop => stop.toggleAttribute('data-here', stop.dataset.stop === story[now].id));
    if (story[now + 1]) cards.prepare(story[now + 1].id);          // its photos start loading one place ahead
  }

  const mark = id => all(`[data-stop="${id}"]`).forEach(stop => stop.classList.add('reached'));
  const stamp = id => { mark(id); cards.stamp(id); };
  for (const id of reached) mark(id);

  function age(n) {
    find('.age').hidden = false;
    flip(find('.age .flaps'), String(n), { still: reduced });
  }

  // ---------------------------------------------------------------- the map

  let spot = null;
  function car(x, z, yaw) {
    spot = [x, z, yaw];
    if (!chart.hidden) find('.marker').setAttribute('transform', `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${(-yaw * 180 / Math.PI).toFixed(1)})`);
  }
  function map(open) {
    if (open === !chart.hidden || (open && !isOpen())) return;
    if (!open && chart.contains(document.activeElement)) mapButton.focus();
    chart.hidden = !open;
    hud.toggleAttribute('data-map', open);
    mapButton.setAttribute('aria-expanded', open);
    if (open && spot) car(...spot);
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
    map: () => map(chart.hidden),
    sound: () => { const playing = soundButton.getAttribute('aria-pressed') !== 'true'; sound(playing); tell('sound', playing); },
  };
  hud.addEventListener('click', ({ target }) => {
    const button = target.closest('button, a');
    if (!button || button.closest('dialog')) return;
    const { tell: want, jump, photo, close } = button.dataset;
    if (want) wants[want] ? wants[want]() : tell(want);
    if (jump) { map(false); tell('jump', jump); }
    if (photo) photos.open(button.closest('.card'), +photo);
    if (close === 'card') cards.dismiss();
    if (close === 'map') map(false);
  });
  // A click must not take the focus away from the road, or the space bar would press the button again.
  hud.addEventListener('mousedown', event => { if (event.target.closest('button, a') && !event.target.closest('dialog')) event.preventDefault(); });

  function keydown({ code, key, ctrlKey, metaKey, altKey, repeat }) {
    press(code, true);
    if (ctrlKey || metaKey || altKey || repeat || photos.isOpen() || !isOpen()) return;
    if (code === 'KeyM') map(chart.hidden);
    if (key !== 'Escape') return;
    if (state === 'fly') tell('skip'); else if (chart.hidden) cards.dismiss(); else map(false);
  }
  const keyup = ({ code }) => press(code, false);
  addEventListener('keydown', keydown);
  addEventListener('keyup', keyup);
  const watcher = new ResizeObserver(moved);
  watcher.observe(hud);

  hud.dataset.state = state;
  sound(false);
  return {
    on, show, loading, where, stamp, age, car, map, sound, hint, note, free,
    card: id => { if (id && isOpen()) cards.open(id); else cards.close(); },
    stop() {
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
