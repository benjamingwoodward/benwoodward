// The words of a place. They come when the car reaches it, and go when it drives on. On wide screens they stand in the right part of the picture, on upright
// ones over its lower part. They arrange themselves so that all of them can be seen, and only if there is still more to read than fits, they scroll.

/** Here the words stand over the lower part of the picture: the same as in the style sheets. */
export const UPRIGHT = '(orientation: portrait) and (max-width: 62rem)';
/** The sizes, see card.css. "bare": the photos are only a word there. Upright windows know two, and below LOW only the smaller one. */
const WIDE = ['roomy', 'dense', 'low', 'least', 'bare'], TALL = ['roomy', 'low'], LOW = 44;          // em
const PHOTOS = [4, 7.25];                              // em: how high photos are in the smallest size, from ... to
const LINGER = 4000;                                   // milliseconds: this long after the last touch somebody is still busy with the words
const LEAVES = 300;                                    // milliseconds
const TAIL = 5;                                        // pixels below the end of a text, where there is nothing to read

export function makeCards(hud, { reduced, tell, say, moved, rest }) {
  const originals = hud.querySelector('template').content, copies = new Map(), boxes = new Map(), upright = matchMedia(UPRIGHT), look = getComputedStyle(hud);
  let slot = null, touched = -Infinity;

  /** The words of a place, if it has any: the start and the summit do not. From the moment they are copied, its photos are loading. */
  function copyOf(id) {
    const original = originals.querySelector(`[data-id="${id}"]`);
    if (copies.has(id) || !original) return copies.get(id);
    const copy = document.importNode(original, true);
    copy.querySelector('.card').addEventListener('scroll', () => { if (slot === copy) { touched = performance.now(); mark(copy); } }, { passive: true });
    for (const type of ['pointerdown', 'pointermove']) copy.addEventListener(type, ({ movementX, movementY }) => { if (type === 'pointerdown' || movementX || movementY) touched = performance.now(); });
    copies.set(id, copy);
    return copy;
  }

  /** Lays the words out where they will stand, but nobody sees them yet. */
  function layOut(copy) {
    if (copy.isConnected) return;
    delete copy.dataset.gone;
    copy.dataset.ahead = '';
    hud.prepend(copy);                                 // first in the page, so that the first Tab leads into it
    arrange(copy);
  }
  /** The car comes near a place. Its words are laid out now, so that nothing has to be measured in the moment in which they come. */
  function prepare(id) {
    const copy = copyOf(id);
    for (const other of hud.querySelectorAll('[data-ahead]')) if (other !== copy) other.remove();
    if (!copy) return;
    layOut(copy);
    for (const image of copy.querySelectorAll('.print img')) if (image.offsetWidth) image.decode().catch(() => {});
  }

  // ---------------------------------------------------------------- the size

  /** Finds the largest size in which all of the words can be seen. If there is none, they scroll. */
  function arrange(copy) {
    const card = copy.firstElementChild, em = parseFloat(look.fontSize), steps = !upright.matches ? WIDE : hud.clientHeight < LOW * em ? ['low'] : TALL;
    const spare = () => card.getBoundingClientRect().bottom - lastOf(card).getBoundingClientRect().bottom;
    delete copy.dataset.long;
    for (const name of ['--photos', '--cut', '--tail']) copy.style.removeProperty(name);
    if (steps.some(step => { copy.dataset.step = step; return spare() > -1; })) {
      if (copy.dataset.step === 'least') copy.style.setProperty('--photos', `${Math.min(PHOTOS[0] + spare() / em, PHOTOS[1])}em`);
    } else cut(copy, card);
    boxes.set(copy, boxOf(card));
  }
  /** The last thing in the words. Upright a link stands below them, beside the disc. */
  const lastOf = card => [...card.children].filter(part => getComputedStyle(part).position !== 'absolute').at(-1);

  /** They scroll. At the beginning and at the end no line is cut in two. */
  function cut(copy, card) {
    copy.dataset.long = 'more';
    card.scrollTop = 0;
    const from = card.getBoundingClientRect().top, high = card.clientHeight, lines = [...card.querySelectorAll('h2, .line, .word')].flatMap(part => {
      const { top, height } = part.getBoundingClientRect(), count = part.matches('.word') ? 1 : Math.max(Math.round(height / parseFloat(getComputedStyle(part).lineHeight)), 1);
      return Array.from({ length: count }, (_, i) => [i, i + 1].map(i => top - from + i * height / count));
    });
    const whole = Math.max(...lines.map(([, end]) => end).filter(end => end < high + 1)), [, end] = lines.at(-1), [first] = lines.find(([top]) => top > end - whole - 1);
    copy.style.setProperty('--cut', `${high - whole}px`);
    copy.style.setProperty('--tail', `${first + whole - end}px`);
    mark(copy);
  }
  /** Is there more to read below? Then a button says so. */
  function mark(copy) {
    const card = copy.firstElementChild, next = card.scrollHeight - card.clientHeight - card.scrollTop > TAIL ? 'more' : 'read';
    if (copy.dataset.long === undefined || copy.dataset.long === next) return;
    const chosen = document.activeElement?.matches('.more');
    copy.dataset.long = next;
    if (chosen && next === 'read') copy.querySelector('.disc').focus();          // the button is gone, so the same key leads on
  }
  /** Reads on: the last line that could be seen comes to the top. */
  function turn() {
    const card = slot.firstElementChild, line = parseFloat(getComputedStyle(card.querySelector('.text')).lineHeight);
    card.scrollBy({ top: Math.max(card.clientHeight - line, line), behavior: reduced ? 'instant' : 'smooth' });
  }

  // ---------------------------------------------------------------- they come and go

  function open(id) {
    if (slot?.dataset.id === id || !copyOf(id)) return;
    close();
    slot = copyOf(id);
    layOut(slot);
    delete slot.dataset.ahead;
    delete slot.dataset.gone;                          // it may still have been on its way out
    if (slot.dataset.long) { slot.firstElementChild.scrollTop = 0; mark(slot); }
    hud.dataset.card = id;
    say(slot.getAttribute('aria-label'));
    moved();
  }

  function close() {
    if (!slot) return;
    const old = slot;
    if (old.contains(document.activeElement)) rest();
    slot = null;
    delete hud.dataset.card;
    old.dataset.gone = '';
    setTimeout(() => { if ('gone' in old.dataset) old.remove(); }, reduced ? 0 : LEAVES);          // else the words were needed again
    moved();
  }

  /** The visitor sends the words away, although the car is still here. */
  function dismiss() { if (slot) { close(); tell('card', null); } }

  /** All photos of the place that this one belongs to, and its number there. A photo that belongs to none is alone. photo: as in data/story.ts. */
  function printsWith({ src, srcset, width, height, alt, caption = '' }) {
    const same = `img[src="${src}"]`, id = originals.querySelector(`.print ${same}`)?.closest('.slot').dataset.id;
    if (id) {
      const prints = [...copyOf(id).querySelectorAll('.print')];
      return [prints, prints.findIndex(print => print.querySelector(same))];
    }
    const alone = document.createElement('div');
    alone.dataset.caption = caption;
    alone.append(Object.assign(new Image(), { loading: 'lazy', width, height, alt, srcset, src }));          // lazy: only the large copy of it is loaded
    return [[alone], 0];
  }

  /** Where the words stand, without the photos: { x, y, w, h } in pixels of the window. left: where the longest number beside them begins. */
  function boxOf(card) {
    const from = hud.getBoundingClientRect(), { x, y, width: w } = card.querySelector('h2').getBoundingClientRect(), end = Math.min(lastOf(card).getBoundingClientRect().bottom, card.getBoundingClientRect().bottom);
    const left = Math.min(x, ...[...card.querySelectorAll('.years, .figure')].filter(part => part.offsetWidth).map(part => part.getBoundingClientRect().x));
    return { x: x - from.x, y: y - from.y, w, h: end - y, left: left - from.x };
  }
  return {
    open, close, dismiss, prepare, turn, printsWith,
    /** Where the words stand now, see above, or null. */
    box: () => slot && boxes.get(slot),
    get upright() { return upright.matches; },
    /** Is somebody busy with the words? The focus is in them, or a finger or the mouse was just there. A mouse that only lies there does not count. */
    busy: () => !!slot && (slot.matches(':focus-within') || performance.now() - touched < LINGER),
    /** The window has another size. */
    measure() { for (const copy of hud.querySelectorAll('.slot')) arrange(copy); },
  };
}
