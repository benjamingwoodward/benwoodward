// Shows the photos of the story in full size, in one row: a finger, the arrow keys or two words turn from one to the next.
// Without this script, or in a browser that has no dialogs, the link around each photo simply opens the picture.
import { closeWithBack } from "../lib/back";

const album = document.querySelector<HTMLDialogElement>("#album")!;
const row = album.querySelector("ol")!, says = album.querySelector("[role=status]")!, turns = album.querySelectorAll<HTMLElement>("[data-turn]");
const links = [...document.querySelectorAll<HTMLAnchorElement>("#story a[data-photo]")];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let now = 0;                                                               // the photo that is seen
let pressed: HTMLElement | null = null;                                    // the one in the page that opened it
const changed = closeWithBack(() => album.open, () => album.close());      // the browser's "back" closes the photo

const prints = () => [...row.children] as HTMLElement[];
const picture = (print: HTMLElement | undefined) => print?.querySelector("img");

function enlarge(link: HTMLAnchorElement, index: number) {
  const print = document.createElement("li"), told = document.createElement("div"), count = document.createElement("small"), caption = document.createElement("p");
  const image = link.querySelector("img")!.cloneNode() as HTMLImageElement;
  const [width, height] = [image.getAttribute("width"), image.getAttribute("height")].map(Number);
  image.style.setProperty("--file", `${width}px`);
  image.style.setProperty("--shape", String(width / height));
  const high = `${Math.round(width / height * 91)}vh`;                      // as wide as it gets when the window is lower than the photo
  image.sizes = `(orientation: portrait) min(100vw, ${high}), min(60vw, ${high})`;
  count.textContent = `${index + 1} of ${links.length}`;
  caption.textContent = link.closest("figure")!.querySelector(".caption")!.textContent;
  told.className = "told";
  print.classList.toggle("tall", width / height < 4 / 5);
  told.append(count, caption);
  print.append(image, told);
  return print;
}

/** Remembers which photo is seen, says it, and has the ones beside it ready. */
function tell(index: number) {
  const all = prints();
  now = index;
  dispatchEvent(new CustomEvent("photo", { detail: picture(all[index])!.getAttribute("src") }));       // for VisitCounter.astro
  says.textContent = [...all[index].querySelectorAll("small, p")].map(part => part.textContent).join(". ");
  for (const button of turns) button.setAttribute("aria-disabled", String(!all[index + Number(button.dataset.turn)]));
  for (const image of [picture(all[index + 1]), picture(all[index - 1])]) if (image) image.loading = "eager";
}

/** Goes to another photo. The old one lies over it and fades away while the new one appears. */
function show(index: number) {
  const all = prints(), old = all[now], print = all[index];
  if (!print) return;
  row.scrollLeft = print.offsetLeft;
  tell(index);
  if (calm.matches) return;
  // Only what is in the old print comes along. With the print itself, the row would snap to it and go back.
  const here = `translateX(${print.offsetLeft - old.offsetLeft}px)`;
  for (const part of old.children) part.animate({ transform: [here, here], opacity: [1, 0] }, 200);
  print.animate({ opacity: [0, 1] }, 200);
}

function open(index: number) {
  if (!row.children.length) row.append(...links.map(enlarge));
  pressed = links[index];
  album.showModal();
  changed();
  row.scrollLeft = prints()[index].offsetLeft;
  tell(index);
  const small = links[index].querySelector("img")!;                        // stands in until the large file has arrived
  if (small.complete) picture(prints()[index])!.style.backgroundImage = `url("${small.currentSrc}")`;
}

links.forEach((link, index) => link.addEventListener("click", event => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!("showModal" in album) || !CSS.supports("inset", "0")) return;
  event.preventDefault();
  open(index);
}));

album.addEventListener("click", ({ target }) => {
  const button = (target as Element).closest("button");
  if (button?.dataset.turn) show(now + Number(button.dataset.turn));
  else if (button || !(target as Element).closest("img, .told, .turns")) album.close();
});
// The native close event may arrive a frame after Escape. Return the
// keyboard to the original thumbnail before another keystroke can land.
album.addEventListener("cancel", event => {
  event.preventDefault();
  album.close();
  pressed?.focus({ preventScroll: true });
});
album.addEventListener("close", () => {
  if (!album.open && document.activeElement === document.body) pressed?.focus({ preventScroll: true });
  changed();
});
album.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;              // with these, the browser goes back a page
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  show(now + step);
});
// A finger moves the row by itself.
row.addEventListener("scroll", () => {
  const index = Math.round(row.scrollLeft / row.clientWidth);
  if (album.open && index !== now) tell(index);
}, { passive: true });
addEventListener("resize", () => { if (album.open) row.scrollLeft = prints()[now].offsetLeft; });
// After closing, the browser goes to where the page was. When a phone was turned meanwhile, something else is there now.
addEventListener("popstate", () => setTimeout(() => {
  if (!pressed || album.open) return;
  const { top, bottom } = pressed.getBoundingClientRect();
  if (bottom < 0 || top > innerHeight) pressed.scrollIntoView({ block: "center" });
  pressed = null;
}));
// Up and down would scroll the page behind the photos. With Ctrl, or two fingers on a trackpad, the wheel enlarges.
album.addEventListener("wheel", event => {
  if (!event.ctrlKey && Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.preventDefault();
}, { passive: false });
