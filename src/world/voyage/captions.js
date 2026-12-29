// One history for both ways of travelling. Only the displayed passage and
// one departing copy ever enter the DOM, even on the longest drive.
export function captionCarousel({ root, hud, on, calm, reviewChanged }) {
  const drive = root.querySelector('.hud .caption-stack');
  const film = root.querySelector('.projection .caption-stack');
  let stack, cues, live = -1, shown = -1;
  let entering, leaving;
  const reviewing = () => shown !== live;

  function clearMotion() {
    entering?.cancel();
    if (leaving) {
      leaving.onfinish = null;
      leaving.cancel();
      stack.querySelector('.caption-past').textContent = '';
      leaving = null;
    }
  }

  function reset() {
    clearMotion();
    if (stack) {
      stack.querySelector('.caption-nav').hidden = true;
      stack.querySelector('[data-caption=current]').hidden = true;
    }
    const held = reviewing();
    stack = null;
    live = shown = -1;
    if (held) reviewChanged();
  }

  function display(index, animate, advancing = false) {
    const previous = cues[shown];
    const adjacent = index === shown + 1;
    const next = cues[index];
    const before = reviewing();
    const backwards = index < shown;
    clearMotion();
    if (advancing) live = index;
    shown = index;
    if (before !== reviewing()) reviewChanged();

    const driving = stack === drive;
    const active = stack.querySelector(driving ? '.line' : '.subtitle');
    if (driving) hud.beats.caption(next);
    else active.textContent = next?.text ?? '';
    stack.querySelector('.caption-nav').hidden = !next || live < 1;
    stack.querySelector('[data-caption=previous]').disabled = shown <= 0;
    stack.querySelector('[data-caption=next]').disabled = !reviewing();
    stack.querySelector('[data-caption=current]').hidden = !reviewing();
    if (!next || !animate) return;

    const ease = 'cubic-bezier(.25,.76,.25,1)';
    const advance = previous && adjacent && !reviewing();
    const duration = 3400, travel = 540;
    // Both passages travel together. Reveal the arriving lines at the
    // baseline so they never cross the age marker or playback controls.
    if (calm || !previous) {
      entering = active.animate({ opacity: [0, 1] }, 230);
    } else if (advance) {
      entering = active.animate({
        transform: ['translateY(100%)', 'none'],
        clipPath: ['inset(-.5em -1em 100%)', 'inset(-.5em -1em -.5em)'],
        opacity: [0, 1],
      }, { duration: travel, easing: ease });
    } else {
      entering = active.animate({
        opacity: [0, 1],
        transform: [backwards ? 'translateY(-.75em)' : 'translateY(.75em)', 'none'],
      }, { duration: 320, easing: ease });
    }
    if (!advance) return;
    const past = stack.querySelector('.caption-past');
    past.textContent = previous.text;
    const rest = 'translateY(-.55em) scale(.88)';
    const faded = .6;
    leaving = past.animate(
      [
        { offset: 0, opacity: calm ? faded : 1, transform: calm ? rest : 'translateY(' + active.offsetHeight + 'px)', easing: ease },
        { offset: travel / duration, opacity: faded, transform: rest },
        { offset: .78, opacity: faded, transform: rest, easing: 'ease-in' },
        { opacity: 0, transform: calm ? rest : 'translateY(-1.15em) scale(.87)' },
      ],
      { duration },
    );
    leaving.onfinish = () => {
      past.textContent = '';
      leaving = null;
    };
  }

  function step(direction) {
    if (!stack || shown + direction < 0 || shown + direction > live) return;
    display(shown + direction, true);
  }
  function resume() {
    if (reviewing()) display(live, true);
  }

  for (const el of [drive, film]) {
    on(el.querySelector('[data-caption=previous]'), 'click', () => step(-1));
    on(el.querySelector('[data-caption=next]'), 'click', () => step(1));
    on(el.querySelector('[data-caption=current]'), 'click', resume);
    on(el.querySelector('.caption-past'), 'click', () => step(-1));
  }
  return {
    reset, step, resume, reviewing,
    show(list, cue, driving, animate) {
      // A gap between chapters, a seek or a change of seats breaks the slide.
      const next = driving ? drive : film;
      if (next !== stack || !cue) reset();
      stack = next;
      cues = list;
      display(cue ? cues.indexOf(cue) : -1, animate, true);
    },
  };
}
