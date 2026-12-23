// Cuts the two pictures of the island that the site needs from one large view of it:
// the poster, which takes the island's place where it cannot run, and the card that is shown when a link is shared.
//   npm run view -- <wide picture> [<tall picture, for phones>] [--share <another picture for the card>]
// The wide picture should be 2400 x 1500 or larger, the tall one 1200 x 2400. Without a tall one the middle of the wide one is used.
// Addresses and descriptions are in src/data/poster.ts.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const folder = "public/island";
const name = `${folder}/ben-woodward-island`;
const files = process.argv.slice(2);
const flag = files.indexOf("--share");
const [, card] = flag < 0 ? [] : files.splice(flag, 2);
const [wide, tall = wide] = files;
if (!wide) throw new Error("Which picture? npm run view -- <wide picture> [<tall picture>] [--share <picture>]");

const cut = (file, width, height) => sharp(file).rotate().resize(width, height, { fit: "cover", position: "centre" });
const webp = image => image.webp({ quality: 80, effort: 6, smartSubsample: true });

await mkdir(folder, { recursive: true });
for (const [suffix, width, height] of [["", 2400, 1500], ["-1600", 1600, 1000], ["-1000", 1000, 625]]) await webp(cut(wide, width, height)).toFile(`${name}${suffix}.webp`);
for (const [suffix, width, height] of [["-tall", 1200, 2400], ["-tall-720", 720, 1440]]) await webp(cut(tall, width, height)).toFile(`${name}${suffix}.webp`);
await cut(card ?? wide, 1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile(`${name}-share.jpg`);
console.log(`Poster and share picture written to ${folder}`);
