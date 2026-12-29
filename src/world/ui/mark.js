// A new stamp, in white: that of a place off the road when somebody has found one, and that of a place on the road when the car stands there for the first time. It comes down at the right end of the
// line of time, stays for a moment, and goes. Whoever presses it sees the one in ink, in the passport.
const STAYS = 2500;                                    // milliseconds

/** Returns { press(find), shows }. find: see data/finds.ts. */
export function makeMark(hud) {
  const mark = hud.querySelector('button.mark'), told = hud.querySelector('[data-found]');
  let timer = 0, shows = false;
  /** Until it has gone, the line that tells how to drive makes room for it: both stand in the same corner. */
  const stands = yes => { shows = yes; hud.toggleAttribute('data-marked', yes); };
  return {
    /** It stands in the picture right now, so the light behind it goes down a little, see shade.js. */
    get shows() { return shows; },
    /** says: what a screen reader says about it. */
    press({ id, name, frame, sign, turn }, says = `You found the ${name.toLowerCase()}.`) {
      clearTimeout(timer);
      for (const line of mark.querySelectorAll('.around')) line.setAttribute('d', frame ?? '');
      for (const line of mark.querySelectorAll('.shows-it')) line.setAttribute('d', sign);
      mark.dataset.find = id;
      mark.style.setProperty('--turn', `${turn}deg`);
      told.textContent = says;
      mark.classList.remove('on');
      void mark.offsetWidth;                           // so it begins again if there was one just before
      mark.classList.add('on');
      stands(true);
      timer = setTimeout(() => { stands(false); mark.classList.remove('on'); }, STAYS);
    },
    stop() { clearTimeout(timer); stands(false); mark.classList.remove('on'); },
  };
}
