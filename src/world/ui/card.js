// The cards. One is laid beside the road when the car reaches a place, and taken away when it drives on.
// On a wide screen it lies on the right. On an upright phone it is a sheet that the browser's own scrolling pulls up or flicks away.
import { fresh, paint } from './brush.js';
import { figure } from './figures.js';
import { colorOf, paintEdge, paintView, pigments } from './paints.js';

const UPRIGHT = '(orientation: portrait) and (max-width: 62rem)';      // the same words as in hud.css
const PEEK = .45;                                      // how much of the picture the sheet may cover when it comes in

export function makeCards(hud, { reduced, tell, say, moved }) {
  const originals = hud.querySelector('template').content, copies = new Map(), upright = matchMedia(UPRIGHT);
  const look = getComputedStyle(hud), style = name => look.getPropertyValue(name).trim(), ease = style('--ease'), pace = +style('--pace');
  const fresher = new Set();                           // reached for the first time: their age is still to be painted
  let slot = null, pulled = false, painting = [];

  /** The card of a place. From the moment it is copied, its photos are loading. */
  function prepare(id) {
    if (copies.has(id)) return copies.get(id);
    const copy = document.importNode(originals.querySelector(`[data-id="${id}"]`), true), age = copy.querySelector('.figure'), { width, lines } = figure(age.dataset.text);
    age.style.setProperty('--wide', width);
    age.firstElementChild.setAttribute('viewBox', `0 0 ${width} 100`);
    age.firstElementChild.innerHTML = lines;
    copy.addEventListener('scroll', () => { if (slot === copy && upright.matches) follow(); }, { passive: true });
    copies.set(id, copy);
    return copy;
  }

  // ---------------------------------------------------------------- paint on the card

  /** The age, stroke by stroke, and the drawing beside it. */
  function paintAge(time) {
    const { id } = slot.dataset, age = slot.querySelector('.figure'), canvas = age.lastElementChild;
    painting.push(paint(fresh(canvas), figure(age.dataset.text).strokes(age.clientHeight, pigments[colorOf[id]]), time), paintView(slot.querySelector('.view canvas'), id, time));
  }
  /** The edges of the photos, as if the paper around them were painted. */
  function paintPrints() {
    const deep = 9;                                    // pixels
    slot.querySelectorAll('.print canvas').forEach((canvas, i) => {
      const { clientWidth: width, clientHeight: height } = canvas, ctx = width && fresh(canvas);
      if (!ctx) return;
      for (const [side, dx, dy, w, h] of [['top', 0, 0, width, deep], ['bottom', 0, height - deep, width, deep], ['left', 0, 0, deep, height], ['right', width - deep, 0, deep, height]]) {
        ctx.save();
        ctx.translate(dx, dy);
        paintEdge(ctx, side, w, h, style('--paper'), i * 4 + dx + dy + 1);
        ctx.restore();
      }
    });
  }
  function dry() { painting.forEach(stop => stop()); painting = []; }

  /** Numbers on a measure count up while the measure is drawn. */
  function measure() {
    slot.querySelectorAll('.facts p').forEach((fact, i) => {
      const number = fact.querySelector('.number'), text = number.textContent, whole = parseInt(text), rest = text.slice(String(whole).length), start = performance.now() + 250 + i * 150;
      fact.querySelector('.measure').animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 700 * pace, delay: 250 + i * 150, easing: ease, fill: 'backwards' });
      const step = now => {
        const t = Math.min(Math.max((now - start) / 500 / pace, 0), 1);
        number.textContent = t < 1 ? Math.floor(whole * t) + rest.replace('½', '') : text;
        if (t < 1) frame = requestAnimationFrame(step);
      };
      let frame = requestAnimationFrame(step);
      painting.push(() => { cancelAnimationFrame(frame); number.textContent = text; });
    });
  }

  // ---------------------------------------------------------------- coming and going

  /** How much of the sheet shows when it comes in. */
  const peek = of => Math.min(hud.clientHeight * PEEK, of.firstElementChild.offsetHeight);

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
    const from = reduced ? { opacity: 0 } : upright.matches ? { transform: `translateY(${peek(slot)}px)` } : { opacity: 0, transform: 'translateX(2.5rem)' };
    card.animate([from, { opacity: 1, transform: 'none' }], { duration: 230 * pace, easing: ease });
    say(card.getAttribute('aria-label'));
    requestAnimationFrame(() => {                      // by then the world has said whether this is the first visit
      if (slot?.dataset.id !== id) return;
      paintPrints();
      paintAge(fresher.delete(id) && !reduced ? 550 * pace : 0);
      if (!reduced) measure();
    });
    moved();
  }

  function close() {
    if (!slot) return;
    const old = slot;
    slot = null;
    dry();
    if (pulled) { pulled = false; tell('photo', false); }
    const to = reduced ? { opacity: 0 } : upright.matches ? { transform: `translateY(${old.scrollTop}px)` } : { opacity: 0, transform: 'translateX(1.5rem)' };
    old.firstElementChild.animate([{ opacity: 1, transform: 'none' }, to], { duration: 150 * pace, easing: 'ease-in', fill: 'forwards' }).finished.then(() => { if (slot !== old) old.remove(); }, () => {});
    moved();
  }

  /** The visitor puts the card away, although the car is still here. */
  function dismiss() { if (slot) { close(); tell('card', null); } }

  /** The corner of the card, for the camera. */
  function box() {
    if (!slot) return null;
    const card = slot.firstElementChild;
    return upright.matches ? { x: 0, y: slot.offsetTop + slot.clientHeight - peek(slot) } : { x: slot.offsetLeft + card.offsetLeft, y: slot.offsetTop + card.offsetTop };
  }
  return {
    open, close, dismiss, prepare, box,
    /** The car is at this place for the first time, so its age is painted while the visitor looks on. */
    first: id => fresher.add(id),
    repaint() { if (slot) { dry(); paintAge(0); paintPrints(); } },
  };
}
