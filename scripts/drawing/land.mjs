// The land of the earth as dots, for the globe on the page with the visitors: rows of points that are equally far apart, and one bit for each of them that lies on land.
//   node scripts/drawing/land.mjs <geojson of all land> > src/data/land-dots.json
import { readFile } from 'node:fs/promises';

const STEP = 1.7;                                      // degrees between two dots, and between two rows
const shapes = JSON.parse(await readFile(process.argv[2], 'utf8')).features.flatMap(({ geometry: { type, coordinates } }) => type === 'Polygon' ? [coordinates] : coordinates)
  .map(rings => ({ rings, box: [0, 1].flatMap(k => [Math.min(...rings[0].map(p => p[k])), Math.max(...rings[0].map(p => p[k]))]) }));
const crosses = (ring, x, y) => ring.reduce((odd, [ax, ay], i) => { const [bx, by] = ring[i ? i - 1 : ring.length - 1]; return ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !odd : odd; }, false);
const isLand = (x, y) => shapes.some(({ rings, box: [w, e, s, n] }) => x >= w && x <= e && y >= s && y <= n && rings.reduce((odd, ring) => crosses(ring, x, y) !== odd, false));

const bits = [];
for (let lat = -90 + STEP / 2; lat < 90; lat += STEP) {
  const count = Math.max(Math.round(360 * Math.cos(lat * Math.PI / 180) / STEP), 1);
  for (let i = 0; i < count; i++) bits.push(isLand((i + .5) / count * 360 - 180, lat) ? 1 : 0);
}
const bytes = Uint8Array.from({ length: Math.ceil(bits.length / 8) }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((byte, bit, k) => byte | bit << k, 0));
console.log(JSON.stringify({ step: STEP, bits: Buffer.from(bytes).toString('base64') }));
console.error(`${bits.length} dots, ${bits.filter(Boolean).length} on land, ${bytes.length} bytes`);
