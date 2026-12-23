// The still pictures of the island: one of them takes its place where it cannot run. They are the drawing of the page, line by line, on the
// same paper. Their sizes and names are in src/data/poster.ts. For draw-island.mjs.
import sharp from 'sharp';
import { poster } from '../../src/data/poster.ts';
import { range } from './paper.mjs';

const PAPER = ['#0f2352', '#14306f'], CHALK = '#cfe3ff', LAND = '#2a62c8', LIGHT = '#ffc766';       // as in src/styles/base.css and src/world/ui/hud.css
/** meters: how much of the island fits into the width. middle: how far down the point is that the eye looks at. screen: how wide the page usually is there, in pixels. Lines and squares are as large as on that page. */
const CUTS = { wide: { meters: 184, middle: .443, screen: 1440 }, tall: { meters: 170, middle: .36, screen: 390 } };
const PEN = 1.1, THINNEST = .85, SQUARE = 22;          // a full line in decimeters of the island, but at least so many pixels of the page, and the squares of the paper in the same pixels

/** Draws one picture in all its sizes. drawing: { ground, lines }, one sheet as it is stored for the page. Returns the files by their names on the site. */
export async function drawPoster(name, { ground, lines }) {
  const { width, height, srcset } = poster[name], { meters, middle, screen } = CUTS[name], w = meters * 10, h = w * height / width, left = -w / 2, top = -h * middle;
  const pixel = w / screen, pen = Math.max(PEN, THINNEST * pixel), square = SQUARE * pixel, sheet = `M${left} ${top}h${w}v${h}h${-w}z`;
  const squares = [...range(top + pixel / 2, top + h, square).map(y => `M${left} ${y}h${w}`), ...range(left + pixel / 2, left + w, square).map(x => `M${x} ${top}v${h}`)].join('');
  const draw = ([part, weight, strong, path]) => part === 'windows' ? `<path d="${path}" fill="${LIGHT}" stroke="none"/>` : `<path d="${path}" stroke-width="${weight * pen}" stroke-opacity="${strong}"/>`;
  const picture = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} ${top} ${w} ${h}">
    <linearGradient id="paper" x2="0" y2=".6"><stop stop-color="${PAPER[0]}"/><stop offset="1" stop-color="${PAPER[1]}"/></linearGradient>
    <path d="${sheet}" fill="url(#paper)"/>
    <path d="${squares}" stroke="${CHALK}" stroke-width="${pixel}" stroke-opacity=".07"/>
    <path d="${ground}" fill="${LAND}" fill-opacity=".24"/>
    <g fill="none" stroke="${CHALK}" stroke-linecap="round" stroke-linejoin="round">${lines.map(draw).join('')}</g>
  </svg>`)), files = {};
  for (const [file, size] of srcset.split(', ').map(entry => entry.split(' '))) files[file] = await picture.clone().resize(parseInt(size)).webp({ quality: 74, effort: 6, smartSubsample: true }).toBuffer();
  return files;
}
