// The stamp of a place off the road, in white. When somebody has found one it comes down at the right end of the line of time, stays for a moment, and goes. The one in ink is in the passport.
const STAYS = 2500;                                    // milliseconds

/** Returns { press(find), shows }. find: see data/finds.ts. */
export function makeMark(hud) {
  const mark = hud.querySelector('.mark'), told = hud.querySelector('[data-found]');
  let timer = 0, shows = false;
  return {
    /** It stands in the picture right now, so the light behind it goes down a little, see shade.js. */
    get shows() { return shows; },
    press({ id, name, frame, sign, turn }) {
      clearTimeout(timer);
      for (const line of mark.querySelectorAll('.around')) line.setAttribute('d', frame ?? '');
      for (const line of mark.querySelectorAll('.shows-it')) line.setAttribute('d', sign);
      mark.dataset.find = id;
      mark.style.setProperty('--turn', `${turn}deg`);
      told.textContent = `You found the ${name.toLowerCase()}.`;
      mark.classList.remove('on');
      void mark.offsetWidth;                           // so it begins again if there was one just before
      mark.classList.add('on');
      shows = true;
      timer = setTimeout(() => { shows = false; mark.classList.remove('on'); }, STAYS);
    },
    stop() { clearTimeout(timer); },
  };
}
