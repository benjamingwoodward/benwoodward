// A chapter occupies its stretch of the road. The same buttons remain
// usable on narrow screens, where each is given an equal share instead.
import { makeWords } from './words.js';

// Both book icons use the article's own anchors so opening a chapter in
// another tab and returning with the browser's Back button work as usual.
export function linkChapter(book, { id, title }) {
  book.setAttribute('href', '#' + id);
  book.title = 'Read chapter “' + title + '”';
  book.setAttribute('aria-label', book.title);
}

export function makeLine(hud, { story }) {
  const track = hud.querySelector('.track');
  const road = track.querySelector('.road');
  const steps = [...road.querySelectorAll('.milestone')];
  const age = road.querySelector('.age');
  const number = age.querySelector('b');
  const count = track.querySelector('.chapter-count b');
  const title = track.querySelector('.who');
  const book = track.querySelector('[data-chapter-link]');
  const next = track.querySelector('.up-next');
  const told = track.querySelector('[data-line]');
  const words = makeWords(hud);
  const reached = new Set();
  const end = story.at(-1).s;
  let at = -1, here = -1, ring, bounds, limit, last;

  function say() {
    if (here < 0) return;
    const sentence = `Age ${number.textContent}, ${story[here].title}, ${reached.size} of ${story.length} places`;
    if (told.textContent !== sentence) told.textContent = sentence;
  }

  // Measure only when the layout changes. Moving the playhead and its
  // age tag requires no layout reads while the car is travelling.
  function measure() {
    ring = hud.hasAttribute('data-ring');
    const half = age.offsetWidth / 2;
    limit = road.clientWidth - 2 * half;
    bounds = steps.map(el => ({ start: el.offsetLeft - half, width: el.querySelector('.rail').offsetWidth }));
    last = null;
    ride();
  }

  function chapter(index) {
    here = index;
    steps.forEach((step, i) => {
      step.tabIndex = i === here ? 0 : -1;
      if (i === here) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
      step.classList.toggle('past', i < here);
      step.style.removeProperty('--progress');
    });
    count.textContent = String(here + 1).padStart(2, '0');
    title.textContent = story[here].title;
    linkChapter(book, story[here]);
    const upcoming = story[here + 1];
    next.hidden = !upcoming;
    if (upcoming) {
      next.dataset.jump = upcoming.id;
      next.lastElementChild.textContent = upcoming.title;
    }
    say();
  }

  function ride() {
    if (at < 0 || !bounds || at === last) return;
    last = at;
    if (here < 0 || at < story[here].from || at >= story[here].to) {
      chapter(story.findIndex(part => at < part.to));
    }
    const { from, to } = story[here];
    const progress = Math.min(1, (at - from) / (Math.min(to, end) - from));
    steps[here].style.setProperty('--progress', progress);
    const { start, width } = bounds[here];
    const x = Math.min(limit, Math.max(0, start + width * progress));
    age.style.setProperty('--pin', x.toFixed(2) + 'px');
  }

  // One Tab stop for the whole rail. Steering belongs to the canvas,
  // so only intercept arrow keys while a chapter has keyboard focus.
  road.addEventListener('keydown', event => {
    const i = steps.indexOf(event.target);
    if (i < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const destination = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: steps.length - 1 }[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    steps[Math.max(0, Math.min(steps.length - 1, destination))].focus({ preventScroll: true });
  });

  // A finger can slide across stops before committing. Lift well above or
  // below the rail to cancel. A simple tap still uses the native button.
  let drag, dragged = false;
  function preview(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { clientX: x, clientY: y } = event;
    const { left, right, top, bottom } = drag.rect;
    const inside = y >= top - 30 && y <= bottom + 30;
    const index = drag.ends.findIndex(edge => x < edge);
    const candidate = inside && x >= left - 12 && x <= right + 12 ? steps[index < 0 ? steps.length - 1 : index] : null;
    if (candidate === drag.target) return;
    drag.target?.removeAttribute('data-preview');
    drag.target = candidate;
    candidate?.setAttribute('data-preview', '');
  }
  road.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || !steps.includes(event.target)) return;
    dragged = false;
    drag = { id: event.pointerId, from: event.target, rect: road.getBoundingClientRect(), ends: steps.map(s => s.getBoundingClientRect().right) };
    event.target.setPointerCapture(event.pointerId);
    preview(event);
  });
  road.addEventListener('pointermove', preview);
  road.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    preview(event);
    const { target, from } = drag;
    target?.removeAttribute('data-preview');
    drag = null;
    dragged = target !== from;
    if (dragged) target?.click();
  });
  road.addEventListener('lostpointercapture', event => {
    if (drag?.id !== event.pointerId) return;
    drag.target?.removeAttribute('data-preview');
    drag = null;
  });
  road.addEventListener('click', event => {
    if (dragged && event.detail) event.stopPropagation();
  });

  return {
    where(s) {
      words(s);
      // A landing interpolated along the road can be a fraction of a
      // millimetre short of its chapter boundary.
      at = Math.max(0, Math.min(end, Math.round(s * 1000) / 1000));
      if (ring !== hud.hasAttribute('data-ring')) measure();
      else ride();
    },
    get at() { return Math.max(at, 0); },
    age(years) { number.textContent = years; say(); },
    reach(id) {
      reached.add(id);
      hud.querySelectorAll(`[data-stop="${id}"]`).forEach(stop => stop.classList.add('reached'));
      say();
    },
    measure,
  };
}
