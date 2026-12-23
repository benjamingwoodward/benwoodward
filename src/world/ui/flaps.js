// A number as on a departure board: every letter has its own flap, and the flaps fall until the right one shows.

const DIGITS = '0123456789';
/** What a flap shows on its way to a letter. Digits count up to it, everything else comes at once. */
const wayTo = letter => DIGITS.includes(letter) ? [3, 2, 1, 0].map(back => DIGITS[(+letter - back + 10) % 10]) : [letter];
const pause = time => new Promise(done => setTimeout(done, time));

/** Puts `text` on the board. still: at once, without movement. wait: milliseconds before the first flap falls. */
export function flip(board, text, { still = false, wait = 0 } = {}) {
  const run = board.run = {};                          // a newer call stops the older one
  const old = board.dataset.shows ?? '';
  board.dataset.shows = text;
  // Screen readers get the words in one piece, the single letters are for the eye.
  board.innerHTML = `<span class="sr-only">${text}</span>` + [...text].map(letter => `<i class="flap" data-letter="${letter}" aria-hidden="true">${letter}</i>`).join('');
  if (still) return;
  board.querySelectorAll('.flap').forEach(async (flap, i) => {
    let from = text === old ? '' : old[i] ?? '';       // the same number again starts from an empty board
    if (from === text[i]) return;
    flap.textContent = from;
    await pause(wait + i * 45);
    for (const letter of wayTo(text[i])) {
      if (board.run !== run) return;
      if (letter !== from) await fall(flap, from, letter);
      from = letter;
    }
  });
}

/** One flap falls: its front carries the upper half of the old letter, its back the lower half of the new one. */
async function fall(flap, from, to) {
  flap.innerHTML = `<b class="upper">${to}</b><b class="lower">${from}</b><b class="leaf"><b class="upper">${from}</b><b class="lower">${to}</b></b>`;
  await flap.lastChild.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-180deg)' }], { duration: 85, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
  flap.textContent = to;
}
