// Photos, large: prints side by side on the dark sheet. A finger, the wheel, the arrow keys or the two buttons move the strip.

const NERVOUS = 400;                                   // milliseconds: a second tap this soon still means the one that opened the photo

export function makePhotos(hud, { reduced, tell }) {
  const table = hud.querySelector('.photos'), strip = table.querySelector('.strip'), count = table.querySelector('.place'), arrows = [...table.querySelectorAll('[data-turn]')];
  const ease = getComputedStyle(hud).getPropertyValue('--ease'), glide = reduced ? 'instant' : 'smooth';
  let since = 0;

  const center = print => print.offsetLeft + print.offsetWidth / 2 - strip.clientWidth / 2;
  const away = print => Math.abs(center(print) - strip.scrollLeft);
  const current = () => [...strip.children].reduce((best, print) => away(print) < away(best) ? print : best);
  const show = (print, behavior) => strip.scrollTo({ left: center(print), behavior });
  function turn(step) {
    const next = current()[step < 0 ? 'previousElementSibling' : 'nextElementSibling'];
    if (next) show(next, glide);
  }
  function mark() {
    const { length } = strip.children;
    if (!length) return;
    const now = [...strip.children].indexOf(current()), text = `${now + 1} of ${length}`;
    if (text !== count.textContent) count.textContent = text;          // a screen reader says it with every change
    arrows.forEach((arrow, i) => arrow.setAttribute('aria-disabled', now === [0, length - 1][i]));
  }

  function enlarge(small) {
    const print = document.createElement('figure'), image = small.querySelector('img').cloneNode(), words = document.createElement('figcaption'), { currentSrc } = small.querySelector('img');
    if (currentSrc) image.style.backgroundImage = `url("${currentSrc}")`;                      // the small one, until the large one is here
    image.sizes = '(orientation: landscape) 75vh, 92vw';
    words.textContent = small.dataset.caption;
    print.append(image, words);
    return print;
  }

  /** Shows the photos of a card, beginning with number `first`. from: where that one is in the window now, or null. */
  function open(small, first, from = small[first].getBoundingClientRect()) {
    strip.replaceChildren(...small.map(enlarge));
    table.toggleAttribute('data-single', small.length === 1);
    table.showModal();
    since = performance.now();
    const print = strip.children[first];
    show(print, 'instant');
    mark();
    if (from && !reduced) {
      const { x, y, width } = print.getBoundingClientRect();
      print.animate([{ transform: `translate(${from.x - x}px, ${from.y - y}px) scale(${from.width / width})` }, { transform: 'none' }], { duration: 280, easing: ease });
    }
    tell('photo', true);
  }

  strip.addEventListener('scroll', mark, { passive: true });
  table.addEventListener('click', ({ target }) => {
    if (performance.now() - since < NERVOUS) return;
    const button = target.closest('button'), print = target.closest('figure');
    if (button?.dataset.turn) turn(+button.dataset.turn);
    else if (print) show(print, glide);                // one at the side comes forward
    else if (target !== count) table.close();          // beside "1 of 5" are the arrows: nobody wants to leave there
  });
  table.addEventListener('keydown', event => {
    const step = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[event.code];
    if (step) { event.preventDefault(); turn(step); }
    if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(event.code)) table.close();          // they want to drive on
  });
  table.addEventListener('close', () => {
    strip.replaceChildren();
    if (!document.activeElement?.matches(':focus-visible')) document.activeElement?.blur();    // the keys belong to the car again
    tell('photo', false);
  });
  return { open, isOpen: () => table.open };
}
