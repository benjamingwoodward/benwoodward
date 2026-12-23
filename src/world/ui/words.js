// The four words below the line of time. They stay for ten seconds, then they go. They come back as soon as somebody may want them: when the mouse moves, after a tap,
// and when the car stands. While a finger or the mouse steers they stay away. The keyboard always finds them, see driving.css.
const STAY = 10000;                                    // milliseconds that they stay after the last sign of that
const STANDS = 1000, STEP = .3;                        // a car stands if it has moved less than so many meters for so many milliseconds
const SOON = 400;                                      // when they come back they cannot be pressed for so many milliseconds: the tap that brought them may be the first one of two. And so long they are gone while they change places
const PULL = 12, LONG = 300;                           // a finger that moves more pixels than that steers, and one that lies longer than that does not tap

/** Returns update(s), for every picture. s: where the car is on the road, in meters. */
export function makeWords(hud) {
  const track = hud.querySelector('.track'), words = track.querySelector('.tools'), world = hud.parentNode, down = new Map();
  let until = performance.now() + STAY, first = until, came = 0, moves = 0, there = false, shown = '', place;          // place: the one that the car is at. There the disc needs their corner
  let steers = false, over = false, x = -1, y = -1, spot = 0, since = 0;                    // x, y: the mouse. spot, since: where and when the car has moved for the last time
  const stay = () => { if (!steers) until = performance.now() + STAY; };

  world.addEventListener('pointerdown', ({ pointerId, isPrimary, clientX, clientY }) => {
    if (isPrimary) down.clear();                       // if another one were still here, nobody has told us that it went up
    down.set(pointerId, { x: clientX, y: clientY, since: performance.now() });
  }, { passive: true });
  world.addEventListener('pointermove', ({ pointerId, pointerType, buttons, clientX, clientY }) => {
    if (pointerType === 'mouse' && !buttons && down.delete(pointerId)) steers = false;          // it went up where nobody could see it, for example over the browser's own menu
    const finger = down.get(pointerId);
    if (!finger && pointerType === 'mouse' && (clientX !== x || clientY !== y)) stay();          // browsers also tell of a mouse that rests, when something below it has changed
    x = clientX; y = clientY;
    if (!finger || steers || Math.hypot(x - finger.x, y - finger.y) < PULL) return;
    steers = true;
    until = Math.min(until, first);
  }, { passive: true });
  for (const type of ['pointerup', 'pointercancel']) world.addEventListener(type, ({ pointerId }) => {
    const finger = down.get(pointerId);
    down.delete(pointerId);
    if (finger && type === 'pointerup' && performance.now() - finger.since < LONG) stay();
    if (!down.size) steers = false;
  }, { passive: true });
  words.addEventListener('pointerenter', ({ pointerType }) => { over = pointerType === 'mouse'; });
  words.addEventListener('pointerleave', () => { over = false; });
  new MutationObserver(stay).observe(words.querySelector('[data-tell="sound"]'), { attributeFilter: ['aria-pressed'] });          // whoever presses N wants to see what it did

  return s => {
    const now = performance.now(), { state, card } = hud.dataset;
    if (state !== 'drive') until = first = now + STAY;
    if (card !== place) { place = card; moves = now; if (card) until = first = 0; }
    if (Math.abs(s - spot) > STEP) { spot = s; since = now; }
    if (over || (!card && now - since > STANDS)) stay();          // at a place everybody stands, and reads
    const moving = now - moves < SOON;
    if (!moving && track.hasAttribute('data-aside') !== !!card) track.toggleAttribute('data-aside', !!card);
    if (there !== (there = !moving && now < until) && there) came = now;
    const next = moving ? 'moving' : !there ? 'gone' : now - came < SOON ? 'coming' : '';
    if (next === shown) return;
    shown = next;
    if (next) track.dataset.words = next; else delete track.dataset.words;
  };
}
