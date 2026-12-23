// Photos, large: prints side by side on the dark sheet. A finger, the wheel, the arrow keys or the two buttons move the strip.

export function makePhotos(hud, { reduced, tell }) {
  const table = hud.querySelector('.photos'), strip = table.querySelector('.strip'), count = table.querySelector('.place'), ease = getComputedStyle(hud).getPropertyValue('--ease');
  let from = null;

  const center = print => print.offsetLeft + print.offsetWidth / 2 - strip.clientWidth / 2;
  const away = print => Math.abs(center(print) - strip.scrollLeft);
  const current = () => [...strip.children].reduce((best, print) => away(print) < away(best) ? print : best);
  const show = (print, behavior) => strip.scrollTo({ left: center(print), behavior });
  function turn(step) {
    const next = current()[step < 0 ? 'previousElementSibling' : 'nextElementSibling'];
    if (next) show(next, reduced ? 'instant' : 'smooth');
  }
  function mark() { if (strip.children.length) count.textContent = `${[...strip.children].indexOf(current()) + 1} of ${strip.children.length}`; }

  function enlarge(small) {
    const print = document.createElement('figure'), image = small.querySelector('img').cloneNode(), words = document.createElement('figcaption');
    image.style.backgroundImage = `url("${small.querySelector('img').currentSrc}")`;           // the small one, until the large one is here
    image.sizes = '(orientation: landscape) 75vh, 92vw';
    words.textContent = small.dataset.caption;
    print.append(image, words);
    return print;
  }

  /** Shows the photos of a card, beginning with number `first`. */
  function open(card, first) {
    const small = [...card.querySelectorAll('.print')];
    from = small[first];
    strip.replaceChildren(...small.map(enlarge));
    table.toggleAttribute('data-single', small.length === 1);
    table.showModal();
    const print = strip.children[first];
    show(print, 'instant');
    mark();
    if (!reduced) {
      const a = from.getBoundingClientRect(), b = print.getBoundingClientRect();
      print.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: 280, easing: ease });
    }
    tell('photo', true);
  }

  strip.addEventListener('scroll', mark, { passive: true });
  table.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (button?.dataset.turn) turn(+button.dataset.turn);
    else if (button || !target.closest('figure')) table.close();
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
