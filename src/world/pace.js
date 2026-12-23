// How often a new picture is worth it. While the visitor moves through the island, as often as the device can. While they stand and read a
// card, only water, smoke and leaves go on, and half as many pictures are enough. Behind an open photo hardly any are. So a phone stays cool.

const REST = 3, GONE = 600;                            // seconds without a sign of life: from here on fewer pictures are enough where nothing moves, and from here on nobody seems to be there
const HALF = .026, FEW = .095, COVERED = .24;          // seconds between two pictures at least, for 30, 10 and 4 per second
const SIGNS = ['pointerdown', 'pointermove', 'touchmove', 'keydown', 'wheel', 'scroll'];

export function makePace() {
  const ears = new AbortController();
  let silent = 0, quiet = 0;                           // seconds without a sign of life, and those of them in which nothing moved
  for (const sign of SIGNS) addEventListener(sign, () => { silent = quiet = 0; }, { passive: true, capture: true, signal: ears.signal });
  return {
    /** Call with every picture, dt seconds after the one before. stands: the car and the camera do not move, or so slowly that nobody sees it. acts: hands are on the car. A gamepad gives no other sign. */
    watch(dt, stands, acts) {
      silent = acts ? 0 : silent + dt;
      quiet = stands ? quiet + dt : 0;
    },
    /** Something changes although nothing moves, such as a shade that fades in: as many pictures as the device can, for so many seconds. */
    stir(seconds = 1) { quiet = Math.min(quiet, -seconds); },
    /** Seconds from the last picture to the next at least, 0 if there is no reason to wait. hidden: hardly anything can be seen of the island. */
    gap: hidden => (hidden ? COVERED : silent > GONE ? FEW : quiet > REST ? HALF : 0),
    stop() { ears.abort(); },
  };
}
