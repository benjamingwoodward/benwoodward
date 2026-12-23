// Makes every size of the view into the town that the site needs, from one large screenshot of the running island: npm run view -- <picture>
// It shows the town as the driver sees it from the bridge, 2000 x 1050 pixels or larger. It closes the story, and the same view is the card
// that is shown when a link is shared. Names, sizes and descriptions are in src/data/poster.ts.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { share, town } from "../src/data/poster.ts";

const [, , picture] = process.argv;
if (!picture) throw new Error("Which picture? npm run view -- <picture>");
const cut = (width, height) => sharp(picture).resize(width, height, { fit: "cover", position: "centre" });

await mkdir("public/island", { recursive: true });
for (const width of [...town.smaller, town.width]) {
  const address = width === town.width ? town.src : town.src.replace(".webp", `-${width}.webp`);
  await cut(width, Math.round(width / town.width * town.height)).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(`public${address}`);
  console.log(address);
}
await cut(share.width, share.height).jpeg({ quality: 90, mozjpeg: true }).toFile(`public${share.src}`);
console.log(share.src);
