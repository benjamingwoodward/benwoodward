// How a page is turned: it goes a little to the side and gives way to the next one. A finger pulls it, and it comes along. For the passport and for the photos of a place.
const SHIFT = 24, GOES = 100, COMES = 160;             // pixels and milliseconds
const FOLLOWS = .45, TURNS = 48, QUICK = .45;          // how far a page goes with the finger, and after how many pixels, or pixels in a millisecond, it is turned
const SOFT = 'cubic-bezier(.2, .6, .2, 1)';

/**
 * sheet: what moves. next(way): what lies there after a turn, or nothing: way is 1 to the next page, -1 back. lay(next) puts it there. tell('turn') when that begins.
 * leaves: what a finger does on this has another meaning, as a selector. isOpen(): does somebody still look at it?
 */
export function makeTurning(sheet, { reduced, next, lay, tell, isOpen, leaves = 'button, a' }) {
  let moving = null, finger = null;

  /** from: pixels that a finger has already moved the page. */
  function turn(way, from = 0) {
    moving?.finish();
    const page = next(way);
    if (page == null) return back(from);
    tell('turn');
    if (reduced) return lay(page);
    const goes = sheet.animate([{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: `translateX(${from - way * SHIFT}px)`, opacity: 0 }], { duration: GOES, easing: 'ease-in' });
    let done = false;
    const swap = () => {
      if (done) return;
      done = true;
      moving = null;
      if (!isOpen()) return;
      lay(page);
      sheet.animate([{ transform: `translateX(${way * SHIFT}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: COMES, easing: SOFT });
    };
    goes.onfinish = swap;
    moving = { finish() { goes.cancel(); swap(); } };
  }
  /** The page falls back to where it was. */
  function back(from) { if (from && !reduced) sheet.animate([{ transform: `translateX(${from}px)` }, { transform: 'none' }], { duration: COMES, easing: SOFT }); }

  sheet.addEventListener('pointerdown', ({ target, isPrimary, pointerType, pointerId, clientX: x, clientY: y, timeStamp }) => { finger = isPrimary && pointerType !== 'mouse' && !target.closest(leaves) ? { id: pointerId, x, y, time: timeStamp, far: 0, pulls: false } : null; });
  sheet.addEventListener('pointermove', ({ pointerId, clientX, clientY }) => {
    if (pointerId !== finger?.id) return;
    const dx = clientX - finger.x;
    if (!finger.pulls && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(clientY - finger.y)) finger.pulls = true;
    if (!finger.pulls) return;
    finger.dx = dx;
    finger.far = dx * FOLLOWS * (next(-Math.sign(dx)) == null ? .3 : 1);
    if (!reduced) sheet.style.transform = `translateX(${finger.far.toFixed(1)}px)`;
  });
  const lifts = ({ pointerId, timeStamp, type }) => {
    if (pointerId !== finger?.id) return;
    const { dx = 0, far, time, pulls } = finger;
    finger = null;
    sheet.style.transform = '';
    if (!pulls) return;
    if (type === 'pointerup' && (Math.abs(dx) > TURNS || Math.abs(dx) / Math.max(timeStamp - time, 1) > QUICK)) turn(-Math.sign(dx), far); else back(far);
  };
  for (const type of ['pointerup', 'pointercancel']) sheet.addEventListener(type, lifts);

  return { turn, /** Nobody looks at it any more. */ stop() { moving = null; } };
}
