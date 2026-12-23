// The opening. While the island loads, a line drawing of it is made on the sheet. When both are ready, the drawing gives way to the island.
// Then the name is painted, and at last the button.
import { fresh, paint, pull } from './brush.js';
import { paintButton, pigments } from './paints.js';

const SLOWEST = 1 / 1.8, HURRY = 1 / .9;               // shares of the drawing per second at most: so long as the island loads, and once it waits

/** reduced: the visitor asked for less motion. Returns { loading(share), begin(), stop() }. */
export function makeOpening(section, hud, { reduced }) {
  const name = hud.querySelector('h1'), steps = [...hud.querySelectorAll('.soon span')];
  let drawn = reduced ? 1 : +getComputedStyle(hud).getPropertyValue('--drawn'), aim = Math.max(drawn, .3), last = performance.now(), frame = 0;

  /** Draws on, a little with every frame, until the island is there and the drawing is complete. */
  function draw(now) {
    const live = section.dataset.state === 'live';
    drawn = Math.min(drawn + (now - last) / 1000 * (live ? HURRY : SLOWEST), live ? 1 : aim);
    last = now;
    hud.style.setProperty('--drawn', drawn.toFixed(4));
    const step = steps.findLast(({ dataset }) => drawn >= +dataset.from);
    for (const each of steps) each.hidden = each !== step;
    if (live && drawn === 1) hud.toggleAttribute('data-live', true); else frame = requestAnimationFrame(draw);
  }
  hud.style.animation = 'none';                        // the style sheet began to draw before this script was here
  draw(last);

  /** The paint inside the letters: three broad pulls in cream, as an image that is slid in from the left. */
  function paintName(time) {
    const { offsetWidth: width, offsetHeight: height } = name, broad = height * .42, reach = width + broad * 3, canvas = document.createElement('canvas'), ctx = fresh(canvas, reach, height);
    const rows = [.2, .5, .8].map((y, i) => pull(`M${-broad} ${height * y}L${reach - broad * [.4, 0, .9][i]} ${height * (y - .02)}`, broad, pigments.cream, { seed: 5 + i, dry: .3 }));
    paint(ctx, rows);
    canvas.toBlob(image => {
      const address = URL.createObjectURL(image);
      name.style.setProperty('--coat', `url("${address}")`);
      name.style.setProperty('--reach', `${reach}px`);
      name.dataset.coat = '';
      if (time) name.animate([{ backgroundPositionX: `${-reach}px` }, { backgroundPositionX: '0px' }], { duration: time, easing: 'cubic-bezier(.4, 0, .4, 1)' });
    });
  }

  return {
    /** How much of the island has arrived, from 0 to 1. */
    loading(share) { aim = Math.max(aim, share); },
    /** The island is painted. Now the sheet gets its paint, too. */
    begin() {
      paintName(reduced ? 0 : 900);
      hud.querySelectorAll('.drive canvas').forEach(canvas => canvas.clientWidth && paintButton(canvas, reduced ? 0 : 450));
    },
    stop() { cancelAnimationFrame(frame); },
  };
}
