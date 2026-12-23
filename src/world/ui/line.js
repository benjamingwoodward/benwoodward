// The line of time: ten ticks at the places, and Ben's age rides on it where the car is. What lies behind the car is white, what is ahead is faint.
// Everything that moves is one piece: the number, with a white line to its left and a faint one to its right, each as long as the whole line. What reaches over the ends is cut off.
import { makeWords } from './words.js';

const DIGIT = .3, AIR = .625, DOT = .75, HALF = .35;   // half as wide as a digit is, in em of the number. How far the line keeps away from the number, and from the middle of the dot, and half as wide as the dot is, in em of the interface
const NEAR = 6, SHORT = 24;                            // pixels: a tick closer than that to the end of a line is left out, and so is a line shorter than that. After the dot half of that is enough: on a phone it says that the story goes on

/** story: see ../story.js. Returns { where, at, age, reach, measure }. */
export function makeLine(hud, { story }) {
  const track = hud.querySelector('.track'), road = track.querySelector('.road'), scale = track.querySelector('.scale'), ticks = [...scale.querySelectorAll('.tick')], rider = scale.querySelector('.rider'), number = rider.querySelector('.age span'), told = track.querySelector('[data-line]');
  const end = story.at(-1).s, reached = new Set(), looks = ticks.map(() => ''), words = makeWords(hud);
  let at = -1, here = -1, digits = 1;                  // where the car is, in meters from the start, and at which place
  let wide = 0, digit = 0, em = 0, step = 1;           // how many pixels the line has, half a digit and the interface's em. The number only moves by whole pixels of the screen
  let x = NaN, gap = NaN, back = NaN;                  // where the number stands, and how far from there the line goes on, and ends behind it
  let label = rider.querySelector('.label'), lead = 0; // "Age", until the first place has spoken, and how far before the middle of the number it begins
  let ends = 0, place, stale = false;                  // how much of the line can be seen: at a place the disc stands at its end. place: the one in the last picture. stale: something has another width now

  /** What the page has laid out by now. */
  function read() {
    ends = road.clientWidth;
    if (!label) return;
    const letters = document.createRange(), { left, width } = number.getBoundingClientRect();
    letters.selectNodeContents(label);
    lead = left + width / 2 - letters.getBoundingClientRect().left;
  }
  /** Puts the number where the car is. This happens with every picture, so it only writes what is different, and reads nothing from the page. */
  function ride() {
    const stands = 'card' in hud.dataset, named = label && !stands;          // at a place the age is in the title, and a dot stands here
    const half = stands ? HALF * em : digits * digit, ahead = stands ? DOT * em : half + AIR * em, behind = named ? lead + em : ahead;
    const now = Math.round(Math.min(Math.max(at / end * wide, named ? lead : half), (stands ? ends : wide) - half) / step) * step;          // in a narrow window the last places would lie under the disc: there the dot is the end of the line
    if (now === x && ahead === gap && behind === back) return;
    if (ahead !== gap) rider.style.setProperty('--gap', `${gap = ahead}px`);
    if (behind !== back) rider.style.setProperty('--back', `${back = behind}px`);
    if (now !== x) rider.style.transform = `translateX(${x = now}px)`;
    const early = x - back < SHORT, late = ends - x - gap < (stands ? SHORT / 2 : SHORT);
    rider.classList.toggle('early', early);
    rider.classList.toggle('late', late);
    ticks.forEach((tick, i) => {
      const away = story[i].s / end * wide - x, look = Math.abs(away) < (away < 0 ? back : gap) + NEAR || (early && away < 0) || (late && away > 0) ? 'tick under' : away < 0 ? 'tick past' : 'tick';
      if (look !== looks[i]) tick.className = looks[i] = look;
    });
  }

  /** From now on everybody knows what the number is. */
  const drop = () => { label?.remove(); label = null; };

  /** The same as one sentence, for those who hear the page. */
  function say() {
    if (here < 0) return;
    const sentence = `Age ${number.textContent}, ${ticks[here].dataset.place}, ${reached.size} of ${story.length - 1} places`;
    if (told.textContent !== sentence) told.textContent = sentence;
  }

  return {
    /** The car is s meters from the start. Call it with every picture. */
    where(s) {
      words(s);
      at = s;
      if (place !== hud.dataset.card) { if (place) drop(); place = hud.dataset.card; stale = true; }          // when the car drives on, because until then the number is still on its way out
      else if (stale) { stale = false; read(); x = NaN; }          // one picture later, because then the page is laid out already
      ride();
      if (here >= 0 && s >= story[here].from && s < story[here].to) return;
      here = story.findIndex(({ to }) => s < to);
      say();
    },
    /** How many meters from the start the car is. */
    get at() { return Math.max(at, 0); },
    /** How old Ben is on this part of the road. */
    age(years) { number.textContent = years; digits = `${years}`.length; if (label) stale = true; ride(); say(); },
    /** The car was at this place, now or on an earlier visit. */
    reach(id) {
      if (id !== story[0].id) reached.add(id);
      if (at < 0 && reached.size) drop();              // somebody who was here before
      hud.querySelectorAll(`[data-stop="${id}"]`).forEach(stop => stop.classList.add('reached'));
      say();
    },
    /** The window or the letters have another size. */
    measure() {
      wide = scale.clientWidth; em = parseFloat(getComputedStyle(hud).fontSize); digit = DIGIT * parseFloat(getComputedStyle(number).fontSize);
      step = Math.ceil(devicePixelRatio / 2) / devicePixelRatio;
      read();
      x = NaN;
      ride();
    },
  };
}
