// The part of the page that shows the island: how large it is, and whether anybody can see it.

/**
 * changed() is called whenever something is different. Returns
 *   width, height   in pixels of the page
 *   inView          false when the page is scrolled away from it
 *   visible         false also when the browser shows another tab
 *   stop()
 */
export function watchScreen(element, changed) {
  const screen = {
    width: element.clientWidth, height: element.clientHeight, inView: true, visible: !document.hidden,
    stop() { size.disconnect(); view.disconnect(); document.removeEventListener('visibilitychange', look); },
  };
  const look = () => {
    const visible = screen.inView && !document.hidden;
    if (visible !== screen.visible) { screen.visible = visible; changed(); }
  };
  const size = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = element;
    if (!width || !height || (width === screen.width && height === screen.height)) return;
    Object.assign(screen, { width, height });
    changed();
  });
  const view = new IntersectionObserver(entries => { screen.inView = entries.at(-1).isIntersecting; look(); });
  size.observe(element);
  view.observe(element);
  document.addEventListener('visibilitychange', look);
  return screen;
}
