// Building pieces of the page. Words are always set as text, never as HTML: many of them come from visitors.
type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown> | null;
const SVG = "http://www.w3.org/2000/svg";
const SHAPES = new Set(["svg", "g", "path", "clipPath", "circle", "line", "rect", "text", "tspan", "title", "use"]);

/** el("p.caption", { title: "…" }, "words", el("b", null, "more")) */
export function el<T extends Element = HTMLElement>(what: string, props?: Props, ...children: Child[]): T {
  const [name, ...classes] = what.split("."), made = SHAPES.has(name) ? document.createElementNS(SVG, name) : document.createElement(name);
  if (classes.length) made.setAttribute("class", classes.join(" "));
  for (const [key, value] of Object.entries(props ?? {})) {
    const said = key.startsWith("aria-"); // there "false" is a word as well
    if (value == null || value === false && !said) continue;
    if (key.startsWith("on")) made.addEventListener(key.slice(2), value as EventListener);
    else made.setAttribute(key, value === true && !said ? "" : String(value));
  }
  made.append(...children.filter((child): child is Node | string => child != null && child !== false));
  return made as unknown as T;
}
/** Letters that the thin font does not have. See "Literata accents" in visitors.css. */
const SELDOM = /(?![ÄÅÖÜäåéöü])[\u00c0-\u017e]/;
/** The name of a place, and behind it the mark while somebody from there is here. */
export const nameOf = (name: string, here = false) => el(`span${here ? ".is-here" : ""}${SELDOM.test(name) ? ".accents" : ""}`, null, name);
/** A button in the middle of a sentence. A real one could not go on in the next line. key: finds it again when the words have changed, see fill. */
export function phrase(words: string, press: () => void, key = words) {
  return el("span.phrase", { role: "button", tabindex: 0, "data-key": key, onclick: press, onkeydown: (event: KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); press(); } } }, words);
}
export const find = <T extends Element = HTMLElement>(what: string, inside: ParentNode = document) => inside.querySelector<T>(what)!;

/** Fills a part of the page only when something in it has changed, so that a refresh takes neither the focus nor the place of a finger. */
const signatures = new WeakMap<Element, string>();
export function fill(part: Element, signature: unknown, make: () => Child[]) {
  const now = JSON.stringify(signature);
  if (signatures.get(part) === now) return false;
  signatures.set(part, now);
  const focused = part.contains(document.activeElement) ? document.activeElement?.getAttribute("data-key") : null;
  part.replaceChildren(...make().filter((child): child is Node | string => child != null && child !== false));
  if (focused) part.querySelector<HTMLElement>(`[data-key="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  return true;
}
/** How large the letters are, compared to what a browser comes with: 2 with letters twice as large. For everything that counts in pixels and has words beside it. */
export const letters = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
