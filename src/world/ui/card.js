// The cards. One is laid beside the road when the car reaches a place, and taken away when it drives on.
// On a wide screen it lies on the right, on an upright phone at the bottom. If there is more to read than fits, the text scrolls inside.
import { fresh, paint } from './brush.js';
import { figure } from './figures.js';
import { colorOf, paintEdge, paintView, pigments } from './paints.js';

/** Here the card and the map are sheets at the bottom: the same words as in hud.css. */
export const UPRIGHT = '(orientation: portrait) and (max-width: 62rem)';
const LINGER = 4000;                                   // milliseconds: this long after the last touch somebody is still busy with a card

export function makeCards(hud, { reduced, tell, say, moved }) {
  const originals = hud.querySelector('template').content, copies = new Map(), upright = matchMedia(UPRIGHT);
  const look = getComputedStyle(hud), style = name => look.getPropertyValue(name).trim(), ease = style('--ease'), pace = +style('--pace');
  const fresher = new Set();                           // reached for the first time: their age is still to be painted
  let slot = null, painting = [], touched = -Infinity;

  /** The card of a place, if it has one: the start and the summit do not. From the moment it is copied, its photos are loading. */
  function prepare(id) {
    const original = originals.querySelector(`[data-id="${id}"]`);
    if (copies.has(id) || !original) return copies.get(id);
    const copy = document.importNode(original, true), age = copy.querySelector('.figure'), { width, lines } = figure(age.dataset.text);
    copy.style.setProperty('--wide', width);
    age.firstElementChild.setAttribute('viewBox', `0 0 ${width} 100`);
    age.firstElementChild.innerHTML = lines;
    copy.querySelector('.body').addEventListener('scroll', () => { if (slot === copy) { touched = performance.now(); fit(); } }, { passive: true });
    for (const type of ['pointerdown', 'pointermove']) copy.addEventListener(type, ({ movementX, movementY }) => { if (type === 'pointerdown' || movementX || movementY) touched = performance.now(); });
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
    slot.querySelectorAll('.print canvas').forEach((canvas, i) => {
      const { clientWidth: width, clientHeight: height } = canvas, deep = Math.min(9, height * .08), ctx = width && fresh(canvas);
      if (!ctx) return;
      for (const [side, dx, dy, w, h] of [['top', 0, 0, width, deep], ['bottom', 0, height - deep, width, deep], ['left', 0, 0, deep, height], ['right', width - deep, 0, deep, height]]) {
        ctx.save();
        ctx.translate(dx, dy);
        paintEdge(ctx, side, w, h, () => style('--paper'), i * 4 + dx + dy + 1);
        ctx.restore();
      }
    });
  }
  /** Is there more to read than the card can show? Then its foot says so. */
  function fit() {
    const card = slot.firstElementChild, [body] = card.children, more = body.scrollHeight - body.clientHeight;
    if (more > 2) card.dataset.long = more - body.scrollTop > 8 ? 'more' : 'read'; else delete card.dataset.long;
  }
  /** Reads on: the text moves up by not quite the height of the card. */
  function turn() {
    const [body] = slot.firstElementChild.children;
    body.scrollBy({ top: body.clientHeight - 40, behavior: reduced ? 'instant' : 'smooth' });
  }
  function dry() { painting.forEach(stop => stop()); painting = []; }

  /** Numbers on a measure count up while the measure is drawn. One that is cut off by the edge of the card stands still, or somebody would read a wrong number. */
  function measure() {
    const edge = slot.querySelector('.body').getBoundingClientRect().bottom;
    slot.querySelectorAll('.facts p').forEach((fact, i) => {
      if (fact.getBoundingClientRect().bottom > edge) return;
      const number = fact.querySelector('.number'), text = number.textContent, start = performance.now() + 250 + i * 150;
      fact.querySelector('.measure').animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 700 * pace, delay: 250 + i * 150, easing: ease, fill: 'backwards' });
      let frame = 0;
      const step = now => {
        const t = Math.min(Math.max((now - start) / 500 / pace, 0), 1);
        number.textContent = t < 1 ? text.replace(/\d+/, whole => Math.floor(whole * t)).replace('½', '') : text;
        if (t < 1) frame = requestAnimationFrame(step);
      };
      step(start);
      painting.push(() => { cancelAnimationFrame(frame); number.textContent = text; });
    });
  }

  // ---------------------------------------------------------------- coming and going

  /** Where a card comes from, and where it goes. */
  const beside = (of, far) => reduced ? { opacity: 0 } : upright.matches ? { transform: `translateY(${of.firstElementChild.offsetHeight}px)` } : { opacity: 0, transform: `translateX(${far})` };

  function open(id) {
    if (slot?.dataset.id === id || !prepare(id)) return;
    close();
    slot = prepare(id);
    hud.prepend(slot);                                 // first in the page, so that the first Tab leads into it
    slot.getAnimations({ subtree: true }).forEach(animation => animation.cancel());          // it may still have been on its way out
    slot.querySelector('.body').scrollTop = 0;
    fit();
    if (!reduced) measure();
    slot.animate([beside(slot, '2.5rem'), { opacity: 1, transform: 'none' }], { duration: 230 * pace, easing: ease });
    say(slot.firstElementChild.getAttribute('aria-label'));
    requestAnimationFrame(() => {                      // by then the world has said whether this is the first visit
      if (slot?.dataset.id !== id) return;
      paintPrints();
      paintAge(fresher.delete(id) && !reduced ? 550 * pace : 0);
    });
    moved();
  }

  function close() {
    if (!slot) return;
    const old = slot;
    slot = null;
    dry();
    const leaving = old.animate([{ opacity: 1, transform: 'none' }, beside(old, '1.5rem')], { duration: 150 * pace, easing: 'ease-in', fill: 'forwards' });
    leaving.finished.then(() => { old.remove(); leaving.cancel(); }, () => {});          // not finished: the card is needed again
    moved();
  }

  /** The visitor puts the card away, although the car is still here. */
  function dismiss() { if (slot) { close(); tell('card', null); } }

  /** All photos of the card that this one lies on, and its number there. A photo that is on no card is alone. photo: as in data/story.ts. */
  function printsWith({ src, srcset, alt, caption = '' }) {
    const same = `.print img[src="${src}"]`, id = originals.querySelector(same)?.closest('.slot').dataset.id, prints = id ? [...prepare(id).querySelectorAll('.print')] : [document.createElement('div')];
    if (!id) { prints[0].dataset.caption = caption; prints[0].append(Object.assign(new Image(), { srcset, src, alt })); }
    return [prints, id ? prints.findIndex(print => print.querySelector(`img[src="${src}"]`)) : 0];
  }
  /** The corner of the card, for the camera. */
  function box() {
    if (!slot) return null;
    const card = slot.firstElementChild;
    return { x: upright.matches ? 0 : slot.offsetLeft + card.offsetLeft, y: slot.offsetTop + card.offsetTop };
  }
  return {
    open, close, dismiss, prepare, box, turn, printsWith,
    /** Is somebody busy with the card? The focus is in it, or a finger or the mouse was just there. A mouse that only lies there does not count. */
    busy: () => !!slot && (slot.matches(':focus-within') || performance.now() - touched < LINGER),
    /** The car is at this place for the first time, so its age is painted while the visitor looks on. */
    first: id => fresher.add(id),
    /** The window has another size. */
    repaint() {
      if (!slot) return;
      dry();
      fit();
      paintAge(0);
      paintPrints();
    },
  };
}
