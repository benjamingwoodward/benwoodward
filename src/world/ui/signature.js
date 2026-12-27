// A signature, by finger or with the mouse. The faster the hand, the thinner the line, as with a fountain pen. It is kept as a short text: "x,y,width x,y,width ...; ..." on a sheet of 1000 x 300.
export const SHEET = [1000, 300];
const LEAST = 6, MOST = 3900;                          // units between two points, and characters of the whole signature
const THICK = 9, THIN = 3, QUICK = 2.6, SOFT = .35;    // units: how wide the line is, how much each unit in a millisecond takes away from it, and how fast it changes

const strokesOf = text => text.split(';').map(stroke => stroke.trim().split(' ').map(point => point.split(',').map(Number)).filter(point => point.length === 3 && point.every(Number.isFinite))).filter(({ length }) => length);

/** One stroke as a shape: along its left side and back along its right one. */
function shape(points) {
  if (points.length === 1) { const [[x, y, w]] = points, r = w * .7; return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0${-2 * r} 0z`; }
  const sides = points.map(([x, y, w], i) => {
    const [ax, ay] = points[Math.max(i - 1, 0)], [bx, by] = points[Math.min(i + 1, points.length - 1)], long = Math.hypot(bx - ax, by - ay) || 1, half = w / 2 * (i && i < points.length - 1 ? 1 : .55), nx = -(by - ay) / long * half, ny = (bx - ax) / long * half;
    return [[x + nx, y + ny], [x - nx, y - ny]];
  });
  const along = line => line.slice(1, -1).map(([x, y], i) => { const [u, v] = line[i + 2]; return `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + u) / 2).toFixed(1)} ${((y + v) / 2).toFixed(1)}`; }).join('') + `L${line.at(-1).map(v => v.toFixed(1)).join(' ')}`;
  const left = sides.map(([a]) => a), right = sides.map(([, b]) => b).reverse(), r = (points.at(-1)[2] * .28).toFixed(1), q = (points[0][2] * .28).toFixed(1);
  return `M${left[0].map(v => v.toFixed(1)).join(' ')}${along(left)}A${r} ${r} 0 0 1 ${right[0].map(v => v.toFixed(1)).join(' ')}${along(right)}A${q} ${q} 0 0 1 ${left[0].map(v => v.toFixed(1)).join(' ')}z`;
}
/** The signature as path data, to be filled. */
export const inkOf = text => strokesOf(text).map(shape).join('');

/** Makes an element take a signature. draw(d): shows what is there now. signed(text): a stroke is done. Returns { set(text) }. */
export function makePad(pad, { draw, signed }) {
  let text = '', stroke = null, last = null;
  const show = () => draw(inkOf(stroke ? `${text};${stroke.map(point => point.join(',')).join(' ')}` : text));
  function add({ clientX, clientY, timeStamp }) {
    const { left, top, width } = pad.getBoundingClientRect(), k = SHEET[0] / width, x = Math.round((clientX - left) * k), y = Math.round((clientY - top) * k), far = last ? Math.hypot(x - last.x, y - last.y) : 0;
    if (last && far < LEAST) return;
    const wide = last ? Math.min(Math.max(THICK - far / Math.max(timeStamp - last.time, 1) * QUICK, THIN), THICK) : THICK * .7, w = last ? last.w + (wide - last.w) * SOFT : wide;
    last = { x, y, w, time: timeStamp };
    stroke.push([x, y, Math.round(w)]);
    show();
  }
  pad.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button || text.length > MOST) return;
    pad.setPointerCapture(event.pointerId);
    stroke = []; last = null;
    add(event);
  });
  pad.addEventListener('pointermove', event => { if (stroke && event.isPrimary) add(event); });
  const end = () => {
    if (!stroke) return;
    const next = [text, stroke.map(point => point.join(',')).join(' ')].filter(Boolean).join(';');
    if (next.length <= MOST) text = next;
    stroke = null;
    show();
    signed(text);
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, end);
  return { set(next) { text = next; show(); } };
}
