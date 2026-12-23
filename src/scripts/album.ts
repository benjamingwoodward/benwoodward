// Shows the photos of the article large, side by side: a finger, the arrow keys or two buttons move them.
// Without this script the link around each photo simply opens the picture.
const album = document.querySelector<HTMLDialogElement>("#album")!;
const strip = album.querySelector("ol")!;
const links = [...document.querySelectorAll<HTMLAnchorElement>("#story a[data-photo]")];
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const prints = () => [...strip.children] as HTMLElement[];
const middle = (print: HTMLElement) => print.offsetLeft + print.offsetWidth / 2 - strip.clientWidth / 2;
const show = (print: HTMLElement | undefined, behavior: ScrollBehavior) => print && strip.scrollTo({ left: middle(print), behavior });
const current = () => {
  const away = prints().map(print => Math.abs(middle(print) - strip.scrollLeft));
  return away.indexOf(Math.min(...away));
};
const turn = (step: number) => show(prints()[current() + step], calm.matches ? "instant" : "smooth");

function enlarge(link: HTMLAnchorElement) {
  const print = document.createElement("li");
  const image = link.querySelector("img")!.cloneNode() as HTMLImageElement;
  const caption = document.createElement("p");
  image.sizes = "(orientation: landscape) 78vh, 92vw";
  caption.textContent = link.parentElement!.querySelector("figcaption")!.textContent;
  print.append(image, caption);
  return print;
}

links.forEach((link, index) => link.addEventListener("click", event => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (!strip.children.length) strip.append(...links.map(enlarge));
  album.showModal();
  show(prints()[index], "instant");
}));

album.addEventListener("click", ({ target }) => {
  const button = (target as Element).closest("button");
  if (button?.dataset.turn) turn(Number(button.dataset.turn));
  else if (button || !(target as Element).closest("li")) album.close();
});
album.addEventListener("keydown", event => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  turn(step);
});
// Up and down would scroll the article behind the photos.
album.addEventListener("wheel", event => {
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.preventDefault();
}, { passive: false });
