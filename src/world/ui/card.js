// The cards. One is laid beside the road when the car reaches a place, and taken away when it drives on.
// On a wide screen it lies on the right, on an upright phone at the bottom. Every card arranges itself so that all of it can be seen, and only if
// there is still more to read than fits, the text scrolls inside.
import { fresh, paint } from './brush.js';
import { figure } from './figures.js';
import { colorOf, paintEdge, paintView, pigments } from './paints.js';

/** Here the card and the map are sheets at the bottom: the same words as in hud.css. */
export const UPRIGHT = '(orientation: portrait) and (max-width: 62rem)';
const SMALL = `${UPRIGHT}, (orientation: landscape) and (max-height: 30rem)`;
// Ways to arrange a card, from roomy to dense: see hud.css. On small screens the photos stand beside the age from the beginning.
const SMALL_WAYS = ['beside', 'dense beside', 'dense beside densest', 'dense beside densest short'], WAYS = ['', 'dense', ...SMALL_WAYS.slice(1)];
const LEAST = 88;                                      // pixels: below the text no photo is less high than this
const LINGER = 4000;                                   // milliseconds: this long after the last touch somebody is still busy with a card
const TAIL = 5;                                        // pixels: the empty edge below a text, nothing to read there

export function makeCards(hud, { reduced, tell, say, moved }) {
  const originals = hud.querySelector('template').content, copies = new Map(), upright = matchMedia(UPRIGHT), small = matchMedia(SMALL);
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
    copy.querySelector('.body').addEventListener('scroll', () => { if (slot === copy) { touched = performance.now(); mark(); } }, { passive: true });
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
  const heightOf = text => parseFloat(getComputedStyle(text).lineHeight);          // of one line
  /** Finds the roomiest way in which all of the card can be seen. If there is none, the text comes first, and it scrolls. */
  function arrange() {
    const card = slot.firstElementChild, [body] = card.children, text = body.querySelector('.text'), prints = body.querySelector('.prints');
    const over = () => body.scrollHeight - body.clientHeight - TAIL, end = () => text.offsetTop + text.offsetHeight;
    const put = way => {
      card.className = `card ${way}`;
      prints?.style.removeProperty('--row');
      if (way !== 'dense' || !prints || over() <= 0) return;
      const row = prints.querySelector('.print').offsetHeight - over() - 1;          // the photos may become a little smaller
      if (row >= LEAST) prints.style.setProperty('--row', `${row}px`);
    };
    delete card.dataset.long;
    body.removeAttribute('style');
    if (!(small.matches ? SMALL_WAYS : WAYS).some(way => { put(way); return over() <= 0; })) {
      SMALL_WAYS.some(way => { put(way); return end() <= body.clientHeight; });
      // The card ends below a whole line, and when all has been read, it begins with a whole line too.
      const line = heightOf(text), lines = Math.max(Math.floor((body.clientHeight - text.offsetTop) / line), 1);
      body.style.maxHeight = `${Math.ceil(Math.min(text.offsetTop + lines * line, end())) + 2}px`;
      const last = body.scrollHeight - body.clientHeight, above = last - text.offsetTop;
      if (last > body.querySelector('h2').offsetTop) body.style.paddingBottom = `calc(.3em + ${above < 0 ? -above : (line - above % line) % line}px)`;
    }
    mark();
  }
  /** Is there more to read below? Then the foot of the card says so. */
  function mark() {
    const card = slot.firstElementChild, [body] = card.children, more = body.scrollHeight - body.clientHeight;
    if (more > TAIL) card.dataset.long = more - body.scrollTop > TAIL ? 'more' : 'read'; else delete card.dataset.long;
  }
  /** Reads on: the last line that could be seen comes to the top. */
  function turn() {
    const [body] = slot.firstElementChild.children, text = body.querySelector('.text'), line = heightOf(text), top = body.scrollTop + body.clientHeight - line - text.offsetTop;
    body.scrollTo({ top: text.offsetTop + Math.round(top / line) * line, behavior: reduced ? 'instant' : 'smooth' });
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
    hud.dataset.card = id;
    slot.getAnimations({ subtree: true }).forEach(animation => animation.cancel());          // it may still have been on its way out
    slot.querySelector('.body').scrollTop = 0;
    arrange();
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
    leaving.finished.then(() => {
      old.remove();
      leaving.cancel();
      if (!slot) delete hud.dataset.card;
    }, () => {});                                      // not finished: the card is needed again
    moved();
  }

  /** The visitor puts the card away, although the car is still here. */
  function dismiss() { if (slot) { close(); tell('card', null); } }

  /** All photos of the card that this one lies on, and its number there. A photo that is on no card is alone. photo: as in data/story.ts. */
  function printsWith({ src, srcset, width, height, alt, caption = '' }) {
    const same = `img[src="${src}"]`, id = originals.querySelector(`.print ${same}`)?.closest('.slot').dataset.id;
    if (id) {
      const prints = [...prepare(id).querySelectorAll('.print')];
      return [prints, prints.findIndex(print => print.querySelector(same))];
    }
    const alone = document.createElement('div');
    alone.dataset.caption = caption;
    alone.append(Object.assign(new Image(), { loading: 'lazy', width, height, alt, srcset, src }));          // lazy: only the large copy of it is loaded
    return [[alone], 0];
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
      arrange();
      paintAge(0);
      paintPrints();
    },
  };
}
