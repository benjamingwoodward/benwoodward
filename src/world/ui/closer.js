// A closer look at the place where the car stands: its photos, or a drawing of it, and beside each one a few sentences of the story. The words turn the pages, the arrow keys, and a finger.
// Which picture and which sentences belong together: data/closer.ts.
import { closer, plates } from '../../data/closer.ts';
import { story } from '../../data/story.ts';
import { onLine, widthOf } from './lettering.js';
import { UPRIGHT } from './shade.js';
import { makeTurning } from './turning.js';

const HAND = { wide: { width: 600, size: 18 }, small: { width: 400, size: 20 }, apart: .34, step: 66, from: 44 };          // pixels: how wide a list is and how high its letters, from one line to the next, three squares of the paper, and where the letters begin behind its numbers
const ROOMY = 1000;                                    // pixels: in a window this wide a list has long lines
const LEAST = .6;                                      // of the width of an upright window: when a picture would become smaller than this, its words get a page of their own
const CORNER = '<svg class="corner" viewBox="0 0 34 34" aria-hidden="true"><path d="M1 1H33L1 33Z"/><path d="M1 26.5 26.5 1"/></svg>';

const make = (tag, className = '', html = '') => Object.assign(document.createElement(tag), { className, innerHTML: html });
const write = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });

const hasPicture = ({ photo, plate, list }) => !!(photo || plate || list);

/** The words of a text in lines that are no wider than that. */
function wrap(text, size, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (widthOf(longer, size, HAND.apart) <= width) lines[lines.length - 1] = longer; else lines.push(word);
  }
  return lines;
}
/** A list as somebody writes it on graph paper. Later one line of it was crossed out in pencil. */
function handwritten({ lines, crossed, word }, { width, size }) {
  const { apart, step, from } = HAND, room = width - from - 4;
  let y = size + 4, ink = '', pencil = '';
  lines.forEach((line, i) => {
    ink += onLine(`${i + 1}.`, { x: 2, y, size, align: 0, apart });
    wrap(line.toUpperCase(), size, room).forEach((text, k, { length }) => {
      const wide = widthOf(text, size, apart), end = k === length - 1;
      ink += onLine(text, { x: from, y, size, align: 0, apart });
      if (i === crossed) {
        const note = word.toUpperCase(), beside = from + wide + 20 + widthOf(note, size * .92, apart) < width;
        pencil += `M${from - 7} ${y - size * .3}Q${from + wide * .4} ${y - size * .72} ${from + wide + 8} ${y - size * .56}`;
        if (end) pencil += onLine(note, beside ? { x: from + wide + 20, y: y - 5, size: size * .92, align: 0, apart, turn: -3 } : { x: width - 30, y: y + step * .53, size: size * .92, align: 1, apart, turn: -3 });
      }
      y += end ? step : step / 2;
    });
  });
  return `<svg class="plate by-hand" viewBox="0 0 ${width} ${Math.round(y - step * .5)}" role="img" aria-label="${lines.join(' ')} The second line is crossed out, and beside it stands: ${word}"><path class="letters" d="${ink}"/><path class="crossed" d="${pencil}"/></svg>`;
}

/** hud: the interface. tell('turn') when a page is turned. */
export function makeCloser(hud, { reduced, tell }) {
  const sheet = hud.querySelector('.closer'), spread = sheet.querySelector('.spread'), said = sheet.querySelector('[role="status"]'), arrows = [...sheet.querySelectorAll('[data-turn]')], upright = matchMedia(UPRIGHT), [when, title] = sheet.querySelectorAll('header > *'), drawn = new Map();
  let all = [], pages = [], now = 0, isOpen = false;          // the pages of the place, and how they lie in a window of this size

  /** Fetches the drawing of a place, once. */
  function fetched(plate) {
    if (!drawn.has(plate)) drawn.set(plate, fetch(`/island/plates/${plate}.svg`).then(answer => answer.ok ? answer.text() : Promise.reject(answer.status)).catch(() => { drawn.delete(plate); return ''; }));
    return drawn.get(plate);
  }
  const imageOf = ({ alt = '', srcset, src, width, height }) => Object.assign(new Image(), { alt, sizes: upright.matches ? '92vw' : '40vw', srcset, src, width, height, draggable: false });
  /** What lies on this page will be wanted soon. */
  function fetchFor(page) { if (page?.plate) fetched(page.plate); else if (page?.photo) imageOf(page.photo); }

  /** The picture of a page: a photo, held by four corners of paper, or a drawing. */
  function pictureOf({ photo, plate, list, caption }, empty) {
    const figure = make('figure', 'shown');
    let shape = 1;
    if (photo) {
      const image = empty ? new Image() : imageOf(photo), print = make('div', 'glued', CORNER.repeat(4));
      image.style.background = photo.tone;
      image.addEventListener('error', () => { figure.hidden = true; measure(); });          // then the words stand alone
      image.addEventListener('load', () => { for (const step of [1, -1]) fetchFor(pages[now + step]); }, { once: true });
      print.prepend(image);
      figure.append(print);
      shape = photo.width / photo.height;
    } else if (plate) {
      const { w, h, alt } = plates[plate], box = make('div', 'drawn');
      shape = w / h;
      figure.dataset.plate = plate;
      figure.style.setProperty('--wide', w);
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', alt);
      if (!empty) fetched(plate).then(svg => { box.innerHTML = svg; for (const step of [1, -1]) fetchFor(pages[now + step]); });
      figure.append(box);
    } else if (list) {
      const wide = !upright.matches && hud.clientWidth > ROOMY, how = wide ? HAND.wide : HAND.small, box = make('div', 'drawn', handwritten(list, how)), [, , w, h] = box.firstElementChild.getAttribute('viewBox').split(' ').map(Number);
      shape = w / h;
      figure.style.setProperty('--wide', how.width);
      figure.append(box);
      if (!empty) fetchFor(pages[now + 1]);
    }
    figure.style.setProperty('--shape', shape.toFixed(4));
    if (caption) figure.append(write('figcaption', '', caption));
    return figure;
  }
  /** The words beside it. */
  function wordsOf({ says, numbers, links }) {
    const words = make('div', 'telling');
    if (says) words.append(write('p', '', says));
    if (numbers.length) {
      const facts = make('dl');
      for (const { value, label } of numbers) { const fact = make('div'); fact.append(write('dt', '', value), write('dd', '', label)); facts.append(fact); }
      words.append(facts);
    }
    for (const { label, href } of links) { const link = make('a', 'word'); Object.assign(link, { href, target: '_blank', rel: 'noopener noreferrer' }); link.append(write('span', '', label)); words.append(link); }
    return words;
  }

  /** On upright phones the picture takes the room that its words leave free. */
  function measure(where = spread) {
    const [words, caption] = ['.telling', 'figcaption'].map(part => where.querySelector(part)?.offsetHeight ?? 0);
    where.style.setProperty('--told', `${words + caption}px`);
  }
  /** On low phones a picture and its words may need two pages. This is tried out on a spread that nobody gets to see. */
  function fit() {
    const trial = spread.cloneNode(false);
    trial.removeAttribute('data-alone');
    spread.before(trial);
    pages = all.flatMap(page => {
      const { says, numbers, links } = page;
      if (!upright.matches || !hasPicture(page) || !says && !numbers.length) return [page];
      const figure = pictureOf(page, true);
      trial.replaceChildren(figure, wordsOf(page));
      measure(trial);
      return figure.firstElementChild.offsetWidth >= LEAST * figure.offsetWidth ? [page] : [{ ...page, says: '', numbers: [], links: [], of: page }, { says, numbers, links, of: page }];
    });
    trial.remove();
    sheet.toggleAttribute('data-single', pages.length === 1);
  }
  /** Page number i lies there now. */
  function lay(i) {
    const page = pages[now = i];
    spread.replaceChildren(...hasPicture(page) ? [pictureOf(page)] : [], ...page.says || page.numbers.length ? [wordsOf(page)] : []);
    spread.toggleAttribute('data-alone', !hasPicture(page));
    measure();
    arrows.forEach((arrow, k) => arrow.setAttribute('aria-disabled', i === [0, pages.length - 1][k]));
    said.textContent = [page.caption, page.says, ...page.numbers.map(({ value, label }) => `${value} ${label}.`)].filter(Boolean).join(' ');
    if (page.photo) dispatchEvent(new CustomEvent('photo', { detail: page.photo.src }));          // for VisitCounter.astro
  }
  const { turn, stop } = makeTurning(spread, { reduced, tell, isOpen: () => isOpen, lay, next: way => pages[now + way] ? now + way : null });
  for (const arrow of arrows) arrow.addEventListener('click', () => { if (arrow.getAttribute('aria-disabled') !== 'true') turn(+arrow.dataset.turn); });
  /** The window has another size: the same page, but it may lie differently now. turned: from upright to its side, or back. */
  function anew(turned) {
    if (!isOpen) return;
    const { length } = pages, page = pages[now].of ?? pages[now];
    fit();
    if (turned || page.list || pages.length !== length) lay(pages.findIndex(one => (one.of ?? one) === page)); else measure();
  }
  upright.addEventListener('change', () => anew(true));

  return {
    /** at: the id of a place, or a photo that somebody touched on the island, as in data/story.ts. */
    open(at) {
      const photo = typeof at === 'object' ? at : null, chapter = photo ? story.find(({ photos }) => photos.some(({ src }) => src === photo.src)) : null, look = closer(chapter?.id ?? at);
      isOpen = true;
      all = look?.pages ?? [{ photo, says: photo.caption ?? '', numbers: [], links: [] }];          // a picture that belongs to no chapter is alone
      when.textContent = look ? `${look.chapter.place} · ${look.chapter.stamp}` : '';
      title.textContent = look?.chapter.title ?? '';
      fit();
      lay(photo ? Math.max(pages.findIndex(page => page.photo?.src === photo.src), 0) : 0);
    },
    close() { isOpen = false; stop(); },
    turn, measure: () => anew(),
    /** Somebody stands at this place, so its first picture may be wanted soon. */
    prepare(id) { fetchFor(closer(id)?.pages[0]); },
  };
}
