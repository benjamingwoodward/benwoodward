// The part of the page that shows the island: how large it is, and whether anybody can see it.
//
// The interface fills the window. On most devices the picture is as large. Behind the bars of an iPhone it goes on, see components/world/Hud.astro: everything is
// composed for the window, and only the picture knows that there is more.

/**
 * picture, hud: the elements. changed() is called whenever something is different. Returns
 *   width, height   of the window on the island, in pixels of the page
 *   above, below    so much of the picture lies above the window and below it
 *   inView          false when the page is scrolled away from it
 *   visible         false also when the browser shows another tab
 *   stop()
 */
export function watchScreen(picture, hud, changed) {
  const measure = () => { const { offsetTop: above, clientWidth: width, clientHeight: height } = hud; return { width, height, above, below: Math.max(picture.clientHeight - above - height, 0) }; };
  const screen = {
    ...measure(), inView: true, visible: !document.hidden,
    stop() { size.disconnect(); view.disconnect(); document.removeEventListener('visibilitychange', look); },
  };
  const look = () => {
    const visible = screen.inView && !document.hidden;
    if (visible !== screen.visible) { screen.visible = visible; changed(); }
  };
  const size = new ResizeObserver(() => {
    const now = measure();
    if (!now.width || !now.height || Object.keys(now).every(key => now[key] === screen[key])) return;
    Object.assign(screen, now);
    changed();
  });
  const view = new IntersectionObserver(entries => { screen.inView = entries.at(-1).isIntersecting; look(); });
  for (const element of [picture, hud]) size.observe(element);
  view.observe(picture);
  document.addEventListener('visibilitychange', look);
  return screen;
}
