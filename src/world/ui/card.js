// The cards. One is laid beside the road when the car reaches a place, and taken away when it drives on.
// On a wide screen it lies on the right. On an upright phone it is a sheet that the browser's own scrolling pulls up or flicks away.
import { flip } from './flaps.js';

const UPRIGHT = '(orientation: portrait) and (max-width: 62rem)';      // the same words as in hud.css
const EASE = 'cubic-bezier(.2, .9, .3, 1)';

export function makeCards(hud, { reduced, tell, say, moved }) {
  const originals = hud.querySelector('template').content, copies = new Map(), upright = matchMedia(UPRIGHT);
  const fresh = new Set();                             // reached, but the stamp has not landed yet
  let slot = null, pulled = false;

  /** The card of a place. From the moment it is copied, its photos are loading. */
  function prepare(id) {
    if (copies.has(id)) return copies.get(id);
    const copy = document.importNode(originals.querySelector(`[data-id="${id}"]`), true);
    copy.querySelectorAll('.flaps').forEach(board => flip(board, board.dataset.text, { still: true }));
    copy.addEventListener('scroll', () => { if (slot === copy && upright.matches) follow(); }, { passive: true });
    copies.set(id, copy);
    return copy;
  }

  /** How much of the sheet shows when it comes in. */
  const peek = of => Math.min(of.clientHeight * .47, of.firstElementChild.offsetHeight);

  /** The visitor pulls the sheet up to read, or all the way down to put it away. */
  function follow() {
    const up = slot.scrollTop > peek(slot) + 40;
    if (up !== pulled) { pulled = up; tell('photo', up); }
    if (slot.scrollTop < 4) dismiss();
  }

  function open(id) {
    if (slot?.dataset.id === id) return;
    close();
    slot = prepare(id);
    slot.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    hud.prepend(slot);                                 // first in the page, so that the first Tab leads into it
    const card = slot.firstElementChild;
    slot.scrollTop = upright.matches ? peek(slot) : 0;
    const from = reduced ? { opacity: 0 } : upright.matches ? { transform: `translateY(${peek(slot)}px)` } : { opacity: 0, transform: 'translate(2.5rem, .5rem) rotate(1.4deg)' };
    card.animate([from, { opacity: 1, transform: 'none' }], { duration: 230, easing: EASE });
    slot.querySelectorAll('.flaps').forEach((board, i) => flip(board, board.dataset.text, { still: reduced, wait: 260 + i * 160 }));
    say(card.getAttribute('aria-label'));
    if (fresh.has(id)) land();
    moved();
  }

  function close() {
    if (!slot) return;
    const old = slot;
    slot = null;
    if (pulled) { pulled = false; tell('photo', false); }
    const to = reduced ? { opacity: 0 } : upright.matches ? { transform: `translateY(${old.scrollTop}px)` } : { opacity: 0, transform: 'translate(1.5rem, 0) rotate(.6deg)' };
    old.firstElementChild.animate([{ opacity: 1, transform: 'none' }, to], { duration: 150, easing: 'ease-in', fill: 'forwards' }).finished.then(() => { if (slot !== old) old.remove(); }, () => {});
    moved();
  }

  /** The visitor puts the card away, although the car is still here. */
  function dismiss() { if (slot) { close(); tell('card', null); } }

  /** The stamp comes down on the card, and the card gives a little. Only on the first visit. */
  function land() {
    fresh.delete(slot.dataset.id);
    if (reduced) return;
    slot.querySelectorAll('.stamp').forEach((stamp, i) => {
      const delay = 250 + i * 170;
      stamp.animate([{ opacity: 0, scale: 2.1 }, { opacity: .9, scale: 1, offset: .8 }, { opacity: 1, scale: 1 }], { duration: 170, delay, easing: 'ease-in', fill: 'backwards' });
      stamp.closest('.card').animate([{ translate: '0 0', rotate: '0deg' }, { translate: '0 3px', rotate: '.35deg' }, { translate: '0 0', rotate: '0deg' }], { duration: 190, delay: delay + 135, easing: 'ease-out' });
    });
  }
  function stamp(id) { fresh.add(id); if (slot?.dataset.id === id) land(); }

  /** The corner of the card, for the camera. */
  function box() {
    if (!slot) return null;
    const card = slot.firstElementChild;
    return upright.matches ? { x: 0, y: slot.offsetTop + slot.clientHeight - peek(slot) } : { x: slot.offsetLeft + card.offsetLeft, y: slot.offsetTop + card.offsetTop };
  }
  return { open, close, dismiss, prepare, stamp, box };
}
