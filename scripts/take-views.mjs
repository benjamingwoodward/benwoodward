// Takes the painted views of the written story, and the card for shared links, from the finished island itself:
//   npm run build && npm run views                    all of them, in every size that the page needs
//   npm run views -- city card                        only these
//   npm run views -- --try <folder> harbor city       small, into a folder, to look at them first
// Whenever a place on the island has changed, run it again. Names, sizes and descriptions are in src/data/poster.ts, the average colors go to src/data/tones.json. See island.mjs for what it needs.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { districts, distance, location } from "../src/world/route.js";
import { chapters } from "../src/data/chapters.ts";
import { card, viewOf } from "../src/data/poster.ts";
import { AWAY, eyeOf, VIEWS } from "../src/world/ui/air.js";
import { openSite } from "./island.mjs";

/**
 * Where each picture is taken: `at` so many seconds after the car has come to the ring of the chapter, through the eyes of somebody who drives there, or from `eye` to `look`, with a lens so many degrees high.
 * Points are [x, height, z] in meters on the island. car: [meter of the road, meters to the right] puts it somewhere else in the picture. `from` so many meters before the ring it sets off.
 */
const TAKEN = {
  harbor: { at: 5, eye: [-21, 11, -130], look: [-54, 14, -134], lens: 56, car: [41, 1.1] },
  workshop: { at: 17 },
  market: { at: 5.6 },
  arctic: { at: 10.5, eye: [-4, 8.6, 41], look: [20, 7.6, 17], lens: 46, car: [463, 0] },
  mountains: { at: 7.8, eye: [78.4, 20.2, 4.4], look: [66.4, 13, 16.2], lens: 46 },
  crossroads: { at: 9.8 },
  desert: { at: 10.2 },
  hackathon: { at: 9.8, eye: [102.2, 32.56, -71.35], look: [92.4, 29.8, -43], lens: 41.4 },
  city: { at: 8.6 },
  observatory: { at: 5 },
  morning: { ends: 16 },
};
/** The card is half a drawing and half a painting, and the car crosses from one to the other. */
const CARD = { eye: [13, 11.2, -130.5], look: [-12, 9.6, -134], lens: 40, car: [9, 1.1], border: .48 };
for (const [id, shot] of Object.entries({ ...TAKEN, harborCard: CARD })) {
  if (!shot.eye) continue;
  const s = id === "harborCard" ? 0 : districts.find(([name]) => name === id)[2];
  shot.eye = location(s, shot.eye);
  shot.look = location(s, shot.look);
  if (shot.car) shot.car[0] = distance(shot.car[0]);
}
/** The whole island as it is seen on the first screen, and in the last picture a little closer than there. */
const fromTheAir = ({ width, height }) => {
  const { look, ahead } = eyeOf(VIEWS.wide), high = Math.max(VIEWS.wide.wide * height / width, VIEWS.wide.high) * .96;
  return { eye: look.map((v, k) => v - ahead[k] * AWAY), look, lens: Math.atan(high / 2 / AWAY) * 360 / Math.PI };
};

const words = process.argv.slice(2), tries = words[0] === "--try" ? words.splice(0, 2)[1] : null, wanted = words.length ? words : [...Object.keys(TAKEN), "card"];
const wrong = wanted.filter(id => id !== "card" && !TAKEN[id]);
if (wrong.length) throw new Error(`There is no view "${wrong[0]}", only ${Object.keys(TAKEN).join(", ")} and card`);
const began = Date.now(), say = (...what) => console.log(`${String(Math.round((Date.now() - began) / 1000)).padStart(4)} s`, ...what);

const site = await openSite(), tones = JSON.parse(await readFile("src/data/tones.json", "utf8"));
/** An island that is painted everywhere, without the words over it. Its paint comes and goes only when paint() says so. */
async function open() {
  const island = await site.open({ viewport: { width: 1280, height: 672 }, deviceScaleFactor: 1 });
  await island.page.addStyleTag({ content: ".hud, .hud * { opacity: 0 !important; transition: none !important }" });
  // Photograph the actual ring actions, independently of the reading clock.
  await island.ask(({ visit }) => visit.movie.leave());
  await island.ask(hand => { const { look } = hand.island; look.shade({}, true); look.shade = () => {}; hand.paint = look.arrive; look.arrive = () => {}; hand.paint("all"); });
  return island;
}
/** How large the picture is, and how fine the strokes are. While time passes nobody looks, so it is small then. */
const size = (island, width, height, level) => island.ask(({ island: { view } }, [width, height, level]) => { view.quality(level); view.resize({ width, height, above: 0, below: 0 }, 1); }, [width, height, level]);
const put = (island, [s, side]) => island.ask(({ island }, [s, side]) => { island.chase.skip(); island.auto.stop(); island.drive.place(s, side, island.road.at(s).yaw); island.hold(null); island.cut(); }, [s, side]);
const look = (island, { eye, look, lens }) => island.ask(({ island }, pose) => { island.chase.fly({ pose: () => pose, seconds: 900 }); island.cut(); }, { at: eye, look, lens, roll: 0 });

async function shoot(island, width, height) {
  await size(island, width, height, 3);
  const png = await island.ask(async ({ island: { stage: { renderer } }, pass }) => { await pass(.1); return renderer.domElement.toDataURL("image/png"); });
  await size(island, 480, 252, 1);
  return Buffer.from(png.split(",")[1], "base64");
}

/** The picture of a view, as large as the page may ever show it. */
async function take(island, id) {
  const { at, ends, car, eye, from = 14 } = TAKEN[id], { width, height } = viewOf(id), k = tries ? 1280 / width : 1, chapter = chapters.find(chapter => chapter.id === (ends ? "observatory" : id));
  await size(island, 480, 252, 1);
  await put(island, [chapter.s - from, 1.1]);
  await island.pass(.5, { dt: .1 });
  await island.page.keyboard.down("ArrowUp");
  const time = await island.page.evaluate(id => window.hand.pass(30, { blind: true, each: () => { const { time } = window.hand.clock.ring(id) ?? {}; return time >= 0 && time; } }), chapter.id);
  await island.page.keyboard.up("ArrowUp");
  if (time === undefined) throw new Error(`The car does not come to the ring of ${chapter.title}`);
  if (ends) {
    await island.page.evaluate(() => window.hand.pass(60, { blind: true, dt: .1, each: () => window.hand.visit.state === "end" }));
    await island.ask(({ island: { camera, overview } }, { eye, look, lens }) => {
      overview.update = () => { camera.fov = lens; camera.position.fromArray(eye); camera.lookAt(...look); camera.updateProjectionMatrix(); };
    }, fromTheAir(viewOf(id)));
    await island.pass(ends, { dt: .1 });
  } else {
    if (car) await put(island, car);
    if (eye) await look(island, TAKEN[id]);
    await island.pass(Math.max(at - time, .3));
  }
  return shoot(island, Math.round(width * k), Math.round(height * k));
}

/** The drawing on the left, the painting on the right, and between them the first strokes of a broad brush. */
async function cardOf(island) {
  const { width, height } = card, k = 2, [w, h] = [width * k, height * k], halves = [];
  await put(island, CARD.car);
  await look(island, CARD);
  for (const orders of [["none"], ["all", "done"]]) {
    await island.ask(({ paint }, orders) => orders.forEach(order => paint(order)), orders);
    await island.pass(3, { dt: .1 });
    halves.push(await shoot(island, w, h));
  }
  // A row of broad strokes from the right. Each has nine hairs, and none of them ends where the next one does. Always the same ones, so that the card only changes when the island does.
  const any = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }, ROWS = 21, HAIRS = 9, high = h / ROWS;
  const hairs = Array.from({ length: ROWS * HAIRS }, (_, i) => {
    const row = Math.floor(i / HAIRS), hair = i % HAIRS, middle = Math.abs(hair / (HAIRS - 1) - .5) * 2, y = (row + hair / HAIRS) * high + (any(row + 50) - .5) * high * .3;
    const from = CARD.border * w + (any(row) - .6) * w * .13 + (middle ** 3 * .012 + any(i + 900) ** 3 * .035) * w, turn = (any(row + 200) - .5) * 5;
    return `<path d="M${from} ${y}H${w}" transform="rotate(${turn} ${CARD.border * w} ${(row + .5) * high})"/>`;
  });
  const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g stroke="#fff" stroke-width="${high / HAIRS * 1.7}" stroke-linecap="round">${hairs.join("")}</g><path fill="#fff" d="M${(CARD.border + .09) * w} 0H${w}V${h}H${(CARD.border + .09) * w}z"/></svg>`)).extractChannel("alpha").toBuffer();
  const plain = await sharp(halves[1]).removeAlpha().png().toBuffer(), paint = await sharp(plain).joinChannel(mask).png().toBuffer();          // in two steps, or sharp takes away the mask as well
  return sharp(halves[0]).composite([{ input: paint }]).png().toBuffer();
}

await mkdir(tries ?? "public/island", { recursive: true });
const island = await open();
say("the island is there");
if (wanted.includes("card")) {
  await sharp(await cardOf(island)).resize(card.width, card.height).jpeg({ quality: 88, mozjpeg: true }).toFile(tries ? `${tries}/card.jpg` : `public${card.src}`);
  say(card.src);
}
for (const id of Object.keys(TAKEN).filter(id => wanted.includes(id))) {          // in the order of the road: after the last ring its light is on everywhere
  const taken = await take(island, id), view = viewOf(id);
  if (tries) { await sharp(taken).jpeg({ quality: 88 }).toFile(`${tries}/${id}.jpg`); say(id); continue; }
  for (const width of [...view.smaller, view.width]) {
    const address = width === view.width ? view.src : view.src.replace(".webp", `-${width}.webp`);
    await sharp(taken).resize(width, Math.round(width / view.width * view.height), { fit: "cover" }).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(`public${address}`);
  }
  if (id === "arctic") await sharp(taken).resize(card.width, card.height, { fit: "cover" }).jpeg({ quality: 86, mozjpeg: true }).toFile(`public${view.src.replace(".webp", ".jpg")}`);          // the card of before, whose address old links still know
  const [r, g, b] = await sharp(taken).resize(1, 1, { fit: "fill" }).removeAlpha().raw().toBuffer();
  tones[id] = `#${[r, g, b].map(value => value.toString(16).padStart(2, "0")).join("")}`;
  await writeFile("src/data/tones.json", `${JSON.stringify(tones, null, 2)}\n`);
  say(view.src);
}
if (island.problems.length) console.log([...new Set(island.problems)].join("\n"));
await site.close();
