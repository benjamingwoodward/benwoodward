// Words in the draftsman's alphabet of the island (look/drawing/letters.js), as path data: along a line, or around something round. For the stamps of the passport and the names on the map.
import { letter } from '../look/drawing/letters.js';

const APART = .25, SPACE = .43;                        // between two letters, and between two words, in heights of a letter
const round = v => +v.toFixed(1);

/** Where a text stands: { arc: [x, y, rx, ry] } around an ellipse, or { line: [x, y] } with its middle there, and size and apart of its letters. */
export const written = (text, { arc, line, ...how }) => arc ? onArc(text, { x: arc[0], y: arc[1], rx: arc[2], ry: arc[3], ...how }) : onLine(text, { x: line[0], y: line[1], ...how });

/** Every line of a text, for letters of height 1: [[x, y], ...], y up. Returns { width, lines }. */
function lay(text, apart = APART) {
  const lines = [];
  let x = 0;
  for (const sign of text) {
    if (sign === ' ') { x += SPACE; continue; }
    const { width, lines: strokes } = letter(sign);
    for (const stroke of strokes) lines.push(Array.from({ length: stroke.length / 2 }, (_, i) => [x + stroke[i * 2], stroke[i * 2 + 1]]));
    x += width + apart;
  }
  return { width: Math.max(x - apart, 0), lines };
}
const write = (lines, put) => lines.map(line => `M${line.map(p => put(p).map(round).join(' ')).join('L')}`).join('');

/** How wide a text is, for letters of this size. */
export const widthOf = (text, size, apart) => lay(text, apart).width * size;

/** On a line. x, y: where it stands. size: the height of the letters. align: 0 begins at x, .5 has its middle there, 1 ends there. turn: degrees. */
export function onLine(text, { x, y, size, align = .5, turn = 0, apart }) {
  const { width, lines } = lay(text, apart), c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
  return write(lines, ([u, v]) => { const a = (u - align * width) * size, b = -v * size; return [x + a * c - b * s, y + a * s + b * c]; });
}

/** Around an ellipse with the middle x, y and the radii rx, ry, on which the letters stand: over its top, or below its foot, where they can be read as well. */
export function onArc(text, { x, y, rx, ry = rx, size, below = false, apart }) {
  const { width, lines } = lay(text, apart), COUNT = 720, side = below ? 1 : -1, at = t => [Math.sin(t) * rx, side * Math.cos(t) * ry];
  const long = [0];                                    // from the middle of the text to one side
  for (let i = 1; i <= COUNT; i++) { const [ax, ay] = at((i - 1) / COUNT * Math.PI), [bx, by] = at(i / COUNT * Math.PI); long.push(long[i - 1] + Math.hypot(bx - ax, by - ay)); }
  return write(lines, ([u, v]) => {
    const way = (u - width / 2) * size, far = Math.abs(way), i = Math.max(long.findIndex(l => l >= far), 1), t = (i - 1 + (far - long[i - 1]) / (long[i] - long[i - 1])) / COUNT * Math.PI * Math.sign(way), [px, py] = at(t);
    const nx = Math.sin(t) / rx, ny = side * Math.cos(t) / ry, n = Math.hypot(nx, ny), up = below ? -v * size : v * size;
    return [x + px + nx / n * up, y + py + ny / n * up];
  });
}
