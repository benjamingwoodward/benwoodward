// Photos, large, one page for each. A finger, the wheel, the arrow keys or the two buttons turn them.
import { UPRIGHT } from './shade.js';

const NERVOUS = 400;                                   // milliseconds: a second tap this soon still means the one that opened the photo
const COMES = 250, NEXT = 200;                         // milliseconds

/** groundOf(id): the color around the photos of a place. ignore(): for a moment no press counts, see hud.js. */
export function makePhotos(hud, { reduced, tell, groundOf, ignore }) {
  const album = hud.querySelector('.photos'), strip = album.querySelector('.strip'), spoken = album.querySelector('[role="status"]'), arrows = [...album.querySelectorAll('[data-turn]')], upright = matchMedia(UPRIGHT);
  let since = 0, now = -1;

  /** Shows a page. With a finger they slide, on a wide screen the next photo comes in the place of the last one. */
  function show(number, turned) {
    const page = strip.children[number];
    if (!page) return;
    const slides = turned && !reduced && upright.matches;
    strip.scrollTo({ left: page.offsetLeft, behavior: slides ? 'smooth' : 'instant' });
    if (turned && !reduced && !slides) page.animate({ opacity: [0, 1] }, NEXT);
  }
  function mark() {
    const { length } = strip.children, next = length && Math.round(strip.scrollLeft / strip.clientWidth);
    if (!length || next === now) return;
    now = next;
    dispatchEvent(new CustomEvent('photo', { detail: strip.children[now].firstElementChild.getAttribute('src') }));          // for VisitCounter.astro
    spoken.textContent = strip.children[now].querySelector('figcaption').textContent;          // a screen reader says it with every page
    arrows.forEach((arrow, i) => arrow.setAttribute('aria-disabled', now === [0, length - 1][i]));
  }

  /** One page: the photo with its words. small: the photo as it stands at the place. */
  function pageFor(small, i, { length }) {
    const page = document.createElement('figure'), words = document.createElement('figcaption'), original = small.querySelector('img:last-of-type'), image = original.cloneNode(), { currentSrc } = original;
    if (currentSrc) image.style.backgroundImage = `url("${currentSrc}")`;                      // the small one, until the large one is here
    image.style.setProperty('--shape', image.width / image.height);
    page.toggleAttribute('data-high', image.width / image.height < .8);
    image.sizes = '(orientation: landscape) 75vh, 100vw';
    if (length > 1) words.append(Object.assign(document.createElement('small'), { textContent: `${i + 1} of ${length}` }), ' ');
    words.append(Object.assign(document.createElement('p'), { textContent: small.dataset.caption }));
    page.append(image, words);
    return page;
  }

  /** Shows the photos of a place, beginning with number `first`. */
  function open(small, first) {
    strip.replaceChildren(...small.map(pageFor));
    album.style.setProperty('--ground', groundOf(small[first].closest('.prints')?.dataset.id));
    album.toggleAttribute('data-single', small.length === 1);
    album.showModal();
    since = performance.now();
    now = -1;
    show(first);
    mark();
    if (!reduced) album.animate({ opacity: [0, 1] }, COMES);
    tell('photo', true);
  }

  strip.addEventListener('scroll', mark, { passive: true });
  album.addEventListener('click', ({ target }) => {
    if (performance.now() - since < NERVOUS) return;
    const button = target.closest('button');
    if (button?.dataset.turn) show(now + +button.dataset.turn, true);
    else if (button || target.matches('figure')) {     // not on the photo or its words: nobody wants to leave there
      album.close();
      ignore();                                        // the browser tells of the end only with the next picture, and a quick second press comes before that
    }
  });
  album.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[event.code];
    if (step) { event.preventDefault(); show(now + step, true); }
    if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(event.code)) album.close();          // they want to drive on
  });
  album.addEventListener('close', () => {
    if (album.open) return;                            // the browser tells it a frame later, and on a slow phone the next photo can already be there
    strip.replaceChildren();
    if (!document.activeElement?.matches(':focus-visible')) document.activeElement?.blur();    // the keys belong to the car again
    tell('photo', false);
  });
  return { open, close: () => album.close(), isOpen: () => album.open, /** Another size of the window: the same page. */ measure() { if (album.open) show(now); } };
}
