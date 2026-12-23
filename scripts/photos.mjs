// Makes every size of every photo on the site from the originals in src/assets/photos.
// Run it again after adding or replacing a photo: npm run photos
// To add one: put the original in that folder, add a line below, then describe it in src/data/story.ts.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import sharp from "sharp";

const originals = "src/assets/photos";
const served = "public/photos";

// The name is the public address, so it stays the same forever. `cut` removes stray borders, in pixels.
// `from` names the original when it is not the photo's own: the warning is a detail of the drawing.
const photos = {
  drawing: { name: "ben-woodward-childhood-engineering-drawing", cut: { left: 18, bottom: 14 } },          // on the left are the holes of the pad, and the bottom keeps the shape
  warning: { name: "ben-woodward-childhood-drawing-warning", from: "ben-woodward-childhood-engineering-drawing", cut: { left: 232, right: 1042, top: 206, bottom: 1032 } },
  "wooden-car": { name: "ben-woodward-wooden-car" },
  welding: { name: "ben-woodward-welding", cut: { top: 4 } },
  "robot-arm": { name: "ben-woodward-robot-arm", cut: { left: 4 } },
  seismometer: { name: "ben-woodward-homemade-seismometer", cut: { left: 4 } },
  "electric-car": { name: "ben-woodward-electric-car-prototype", cut: { left: 4 } },
  "first-place": { name: "ben-woodward-hackathon-first-place" },
  billboard: { name: "ben-woodward-redo-hackathon-billboard" },
  reindeer: { name: "ben-woodward-reindeer-finland" },
  snow: { name: "ben-woodward-snow-finland" },
  tampere: { name: "ben-woodward-tampere-finland" },
  temple: { name: "ben-woodward-helsinki-finland-temple" },
  rollerblades: { name: "ben-woodward-rollerblading-finland", cut: { right: 12 } },
  marathon: { name: "ben-woodward-helsinki-marathon" },
  pureflow: { name: "ben-woodward-pureflow", cut: { left: 18, right: 22, top: 88, bottom: 90 } },
};
const longSide = 2000;
const smaller = [400, 800, 1200];

// The portrait is cut from the photo in Tampere. Search engines ask for these three shapes.
const portrait = { from: "ben-woodward-tampere-finland", name: "ben-woodward" };
const crops = [
  { suffix: "", left: 40, top: 366, width: 1000, height: 1000, smaller: [160, 320, 640] },
  { suffix: "-4x3", left: 0, top: 440, width: 1200, height: 900, smaller: [400, 800] },
  { suffix: "-16x9", left: 0, top: 516, width: 1200, height: 675 },
];

// The same laptop without the white around it, for the words of its place on the island. Its original is a PNG that has been cut out already.
const cutouts = { pureflow: { name: "ben-woodward-pureflow-laptop", smaller: [480] } };

/**
 * Removes camera data (time, place, phone) from a JPEG without touching a pixel, because the repository is public too.
 * Color profiles stay: they are needed to convert the colors correctly.
 */
function withoutCameraData(jpeg) {
  const keep = [jpeg.subarray(0, 2)];
  let at = 2;
  while (at < jpeg.length) {
    const marker = jpeg[at + 1];
    if (jpeg[at] !== 0xff) throw new Error("Not a readable JPEG");
    if (marker === 0xd9) { keep.push(jpeg.subarray(at, at + 2)); break; }
    let end = at + 2 + jpeg.readUInt16BE(at + 2);
    const start = jpeg.toString("latin1", at + 4, at + 15);
    if (marker === 0xda) while (!(jpeg[end] === 0xff && jpeg[end + 1] !== 0 && (jpeg[end + 1] < 0xd0 || jpeg[end + 1] > 0xd7))) end++;
    const note = marker === 0xfe || (marker >= 0xe1 && marker <= 0xef && marker !== 0xee && start !== "ICC_PROFILE");
    if (!note) keep.push(jpeg.subarray(at, end));
    at = end;
  }
  return Buffer.concat(keep);
}

async function original(name) {
  const file = `${originals}/${name}.jpg`;
  const before = await readFile(file);
  const after = withoutCameraData(before);
  if (after.length !== before.length) {
    await writeFile(file, after);
    console.log(`Removed ${before.length - after.length} bytes of camera data from ${file}`);
  }
  return after;
}

const webp = image => image.webp({ quality: 82, effort: 6, smartSubsample: true });
const jpeg = image => image.jpeg({ quality: 88, mozjpeg: true });

await mkdir(served, { recursive: true });
for (const file of await readdir(served)) await rm(`${served}/${file}`);

const manifest = {};
for (const [id, { name, from = name, cut = {} }] of Object.entries(photos)) {
  const source = sharp(await original(from));
  const { width: w, height: h } = await source.metadata();
  const { left = 0, right = 0, top = 0, bottom = 0 } = cut;
  // sharp drops all metadata and converts to sRGB when it writes.
  const clean = await source.extract({ left, top, width: w - left - right, height: h - top - bottom }).png().toBuffer();
  const large = await webp(sharp(clean).resize(longSide, longSide, { fit: "inside", withoutEnlargement: true })).toFile(`${served}/${name}.webp`);
  const widths = smaller.filter(width => width < large.width * 0.9);
  for (const width of widths) await webp(sharp(clean).resize(width)).toFile(`${served}/${name}-${width}.webp`);
  const [r, g, b] = await sharp(clean).resize(1, 1, { fit: "fill" }).removeAlpha().raw().toBuffer();
  const tone = `#${[r, g, b].map(value => value.toString(16).padStart(2, "0")).join("")}`;
  manifest[id] = { name, width: large.width, height: large.height, widths, tone };
}

const portraits = [];
for (const { suffix, smaller: widths = [], ...area } of crops) {
  const crop = await sharp(await original(portrait.from)).extract(area).png().toBuffer();
  const name = `${portrait.name}${suffix}`;
  await jpeg(sharp(crop)).toFile(`${served}/${name}.jpg`);
  for (const width of widths) await jpeg(sharp(crop).resize(width)).toFile(`${served}/${name}-${width}.jpg`);
  portraits.push({ name, width: area.width, height: area.height, widths });
}

const cut = {};
for (const [id, { name, smaller: widths }] of Object.entries(cutouts)) {
  const file = `${originals}/${name}.png`;
  const { width, height } = await webp(sharp(file)).toFile(`${served}/${name}.webp`);
  for (const width of widths) await webp(sharp(file).resize(width)).toFile(`${served}/${name}-${width}.webp`);
  cut[id] = { name, width, height, widths };
}

await writeFile("src/data/photos.json", `${JSON.stringify({ photos: manifest, portraits, cutouts: cut }, null, 2)}\n`);
console.log(`${Object.keys(manifest).length} photos and ${portraits.length} portraits written to ${served}`);
