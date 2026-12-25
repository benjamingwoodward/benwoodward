// The visitor's own chapter. At the summit the story has another sentence for what they have found on the way, see ../toys/finds.js: "Then you came too close."
// The red mark writes it while they look. Then it goes back to where the story ends: behind the last sentence, which says what Ben does today.
const BEGINS = 2200, LETTER = 48, WORD = 70, BREATH = 650;                 // milliseconds: until the first letter, for each one, more before a word, and after a sentence
const TICK = 40;                                       // milliseconds from one look at the clock to the next
const MOST = { upright: 2, wide: 3 };                  // sentences: a phone has one line for each

/** The last two words stay together. */
const keep = words => words.replace(/ (?=\S+$)/, '\u00a0');

/** When every letter of the text comes, in milliseconds. */
function score(text) {
  let time = BEGINS;
  return [...text].map((letter, i) => time += LETTER + (/\s/.test(letter) ? WORD : 0) + (text[i - 1] === '.' ? BREATH : 0));
}

/** reduced: nothing may move. writes(): called with every word. Returns { tell(told), finish() }. */
export function makeYours(hud, { reduced, writes }) {
  const place = hud.querySelector('.yours'), [done, coming] = ['done', 'coming'].map(name => Object.assign(document.createElement('span'), { className: name }));
  let written = '', text = '', times = [], letters = 0, began = 0, timer = 0;

  /** All of the text is there from the beginning, so no line changes while it is written, and a screen reader finds all of it. */
  function show(count) {
    if (/\s/.test(text.slice(letters, count)) || !letters && count) writes();
    letters = count;
    done.textContent = text.slice(0, count);
    coming.textContent = text.slice(count);
  }

  function finish() {
    clearInterval(timer);
    delete hud.dataset.writes;
    done.textContent = text;
    coming.textContent = '';
  }

  function write() {
    const time = performance.now() - began, count = times.findIndex(at => at > time);
    if (count !== letters && count > 0) show(count); else if (count < 0) { if (letters < text.length) show(text.length); if (time > times.at(-1) + BREATH) finish(); }
  }

  return {
    /** Call before the ending comes, because it makes room for the text. told(most): what the visitor has found, in at most so many sentences. */
    tell(told) {
      text = told(innerHeight > innerWidth ? MOST.upright : MOST.wide).map(line => `${keep(line)}.`).join(' ');
      place.hidden = !text;
      place.replaceChildren(done, coming);
      finish();
      if (!text || text === written || reduced) return;          // it stands there already
      written = text;
      times = score(text);
      began = performance.now();
      hud.dataset.writes = '';
      letters = 0;
      show(0);
      timer = setInterval(write, TICK);
    },
    finish,
  };
}
