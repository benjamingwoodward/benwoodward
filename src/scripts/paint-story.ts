// Paints the small drawings beside the story when they come into view, the road so far on their maps, and the button at the end,
// with the same brush as on the island. Without this script they stay line drawings, and the button is flat.
import { fresh, paint, pull } from "../world/ui/brush.js";
import { paintButton, pigments, view } from "../world/ui/paints.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const road = document.querySelector("#island-road")!.getAttribute("d")!;

/** Every canvas lies on or under a drawing. It may be larger, because a brush does not stop at the lines. */
function strokes(canvas: HTMLCanvasElement) {
  const drawing = canvas.parentElement!.querySelector("svg")!;
  const { x, y, width } = drawing.viewBox.baseVal;
  const size = drawing.getBoundingClientRect().width;
  const scale = size / width;
  const shift = [-canvas.offsetLeft - x * scale, -canvas.offsetTop - y * scale];
  const { place, traveled } = canvas.dataset;
  if (place) return view(place, size, shift);
  if (traveled) return [pull(road, 6.5, pigments.ember, { part: [0, Number(traveled)], dry: 0.25, scale, shift })];
  // The large map holds the drawings of all places. They are painted in the order of the road.
  return [...drawing.querySelectorAll<SVGSVGElement>("[data-place]")].flatMap(({ dataset, x, y, width }) =>
    view(dataset.place, width.baseVal.value * scale, [shift[0] + x.baseVal.value * scale, shift[1] + y.baseVal.value * scale]));
}

const hand = new IntersectionObserver(entries => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    hand.unobserve(target);
    const canvas = target as HTMLCanvasElement;
    if (canvas.closest(".write")) paintButton(canvas, calm.matches ? 0 : 450);
    else {
      const all = strokes(canvas);
      canvas.parentElement!.classList.add("painted");
      paint(fresh(canvas), all, calm.matches ? 0 : 900 + all.length * 40);
    }
  }
}, { threshold: 0.6 });
for (const canvas of document.querySelectorAll("#story canvas, .write canvas")) hand.observe(canvas);
