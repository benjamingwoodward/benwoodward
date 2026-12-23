// Makes every size of a painted view, from one large screenshot of the running island without its buttons: npm run view -- <view> <picture>
// The views stand in the story, and the one of the town at night (finland) is also the card that is shown when a link is shared.
// Names, sizes and descriptions are in src/data/poster.ts.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { share, viewOf, views } from "../src/data/poster.ts";

const [, , id, picture] = process.argv, view = viewOf(id);
if (!view || !picture) throw new Error(`Which view, and which picture? npm run view -- <${views.map(({ id }) => id).join(" or ")}> <picture>`);
const cut = (width, height) => sharp(picture).resize(width, height, { fit: "cover", position: "centre" });

await mkdir("public/island", { recursive: true });
for (const width of [...view.smaller, view.width]) {
  const address = width === view.width ? view.src : view.src.replace(".webp", `-${width}.webp`);
  await cut(width, Math.round(width / view.width * view.height)).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(`public${address}`);
  console.log(address);
}
if (id === "finland") {
  await cut(share.width, share.height).jpeg({ quality: 90, mozjpeg: true }).toFile(`public${share.src}`);
  console.log(share.src);
}
const [r, g, b] = await sharp(picture).resize(1, 1, { fit: "fill" }).removeAlpha().raw().toBuffer();
console.log(`its average color, for src/data/poster.ts: #${[r, g, b].map(value => value.toString(16).padStart(2, "0")).join("")}`);
