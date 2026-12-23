// The age as a passport stamp: a double frame, a small view of the place, the age and the name of the place.
// Every place has its own frame, like stamps from different countries. Runs while the site is built, not in the browser.
import { drawings } from './drawings.js';

const frames = {
  circle: 'M50 3a47 47 0 0 1 0 94 47 47 0 0 1 0-94z',
  crest: 'M50 3l41 13v42q0 24-41 39Q9 82 9 58V16z',
  hexagon: 'M50 2l42 24v48L50 98 8 74V26z',
  octagon: 'M31 4h38l27 27v38L69 96H31L4 69V31z',
  ticket: 'M16 5h68a9 9 0 0 0 9 9v72a9 9 0 0 0-9 9H16a9 9 0 0 0-9-9V14a9 9 0 0 0 9-9z',
  square: 'M12 6h76q6 0 6 6v76q0 6-6 6H12q-6 0-6-6V12q0-6 6-6z',
};
const lift = { crest: 5, hexagon: 4 };                 // these get narrow at the bottom, so everything inside stands a little higher
const frameOf = { start: 'circle', child: 'ticket', shed: 'hexagon', shop: 'octagon', hack: 'hexagon', finland: 'square', run: 'circle', pure: 'crest', redo: 'ticket', top: 'octagon' };
// a stamp is never set down perfectly straight
const turnOf = { start: -7, child: 6, shed: -8, shop: 9, hack: -9, finland: -6, run: 10, pure: -5, redo: 7, top: -4 };

/** The stamps of one chapter, one for each age it names: "15, 19, 22" gives three small ones with nothing but the age. */
export function stamps({ id, place, stamp }) {
  const ages = stamp.split(', '), shape = frameOf[id], frame = frames[shape], up = lift[shape] ?? 0, alone = ages.length === 1;
  return ages.map((age, i) => `<svg class="stamp" viewBox="0 0 100 100" aria-hidden="true" style="--turn:${turnOf[id] + i * 9}deg">
    <path class="frame" d="${frame}"/><path d="${frame}" transform="translate(50 50) scale(.88) translate(-50 -50)"/>
    ${alone ? `<g class="view" transform="translate(33.5 ${11 - up}) scale(.52)">${drawings[id]}</g>` : ''}
    <text class="age" x="50" y="${alone ? 69 - up : 63}" font-size="${alone ? (age.length > 3 ? 24 : 29) : 38}">${age}</text>
    ${alone ? `<text class="place" x="50" y="${80.5 - up}" font-size="8.4">${place.toUpperCase()}</text>` : ''}
  </svg>`).join('');
}
