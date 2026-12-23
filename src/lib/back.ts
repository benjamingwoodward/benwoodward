// The browser's "back" closes what lies over the page, a large photo or the map, and does not leave the page. On an iPhone it is a swipe from the left edge,
// which is easily made while turning photos.

const STEP = "over the page";

/**
 * Gives it a step of its own in the history. isOpen(): does it lie there now? close(): takes it away. What this returns has to be called after each opening
 * and closing. That may be late, as the "close" of a dialog is: only what is open then counts.
 */
export function closeWithBack(isOpen: () => boolean, close: () => void) {
  let here = false, own = 0, focused: HTMLElement | null = null;          // is the step there, and how many of them the page itself is taking back
  const add = () => history.pushState(STEP, "");

  addEventListener("popstate", () => {
    if (own) own--; else if (here) { here = false; close(); }
    if (here && history.state !== STEP) add();                             // the next one has opened so soon that its step went along with the last one
    setTimeout(() => {
      focused?.focus({ preventScroll: true });                             // Firefox takes the focus away on the way to an address with a #
      focused = null;
    });
  });

  return () => {
    if (isOpen() === here) return;
    here = !here;
    if (here) return add();
    own++;
    queueMicrotask(() => { focused = document.activeElement as HTMLElement | null; });          // only then what had it before has it again
    history.back();
  };
}
