// Somebody asks, and small answers stand above the words: for whoever talks with the machine in Texas, see ../places/texas.js. The question stands where all sentences stand, until it is answered or the car
// has driven away. Style: replies.css.
export function makeReplies(hud, { beats, rest }) {
  const slot = hud.querySelector('.replies');
  let now = null, shown = null;                        // the question: { text, answers, choose, gone, begins, open }. And the one whose answers stand there

  function close() {
    if (!now) return;
    now.open = false; now = shown = null;
    if (slot.contains(document.activeElement)) rest();
    slot.classList.remove('on');
  }
  slot.addEventListener('click', ({ target }) => {
    const i = [...slot.children].indexOf(target.closest('button'));
    if (i < 0 || !now || shown !== now) return;
    const { choose } = now;
    close(); choose(i);
  });

  return {
    /** answers: what one can say. choose(i): somebody has said it. gone(): nobody stands there any more. begins(): the question stands there now. It waits until the story has nothing to say. */
    ask(text, answers, choose, { gone = () => false, begins } = {}) {
      close();
      const own = now = { text, answers, choose, gone, begins, open: true };
      beats.say(text, { hold: () => (own.open ? Infinity : 0) });
    },
    close,
    get open() { return !!now; },
    /** Call once per frame, after the words. */
    update() {
      if (now?.gone()) close();
      if (!now || shown === now || beats.now?.text !== now.text) return;
      shown = now;
      slot.replaceChildren(...now.answers.map(text => Object.assign(document.createElement('button'), { type: 'button', textContent: text })));
      slot.style.setProperty('--over', `${beats.height}px`);
      slot.classList.add('on');
      now.begins?.();
    },
  };
}
