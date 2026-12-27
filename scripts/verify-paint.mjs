// Checks on the finished site that every brushstroke of the island has its color, whatever graphics card it meets. A stroke takes its color from one corner of a triangle. Most real cards
// ask the first corner for it, the browser of this test the last one. So the test imitates the others: otherwise it would see a fine picture where visitors see black strokes.
//   npm run build && npm run test:paint
// CHROMIUM_PATH selects an installed Chromium. QA_OUTPUT is where the pictures go, if set.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { leadsNowhere, makeChecks, openWindow, serveSite } from "./testing.mjs";

const { address: base, stop } = await serveSite(async (request, response, pathname) => {
  if (pathname === "/api/hit" || pathname.startsWith("/_vercel/")) return response.writeHead(200, { "Content-Type": "text/javascript" }).end();
  await leadsNowhere(response);
});
const { check, finish } = makeChecks(), folder = process.env.QA_OUTPUT;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--proxy-server=http://127.0.0.1:9", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

/** Runs in the page before its scripts. says: the browser knows how to choose the first corner. first: that is the corner the card asks. */
const imitate = ({ says, first }) => {
  const { getExtension, getParameter, bufferData } = WebGL2RenderingContext.prototype, RENDERER = 0x9246, FIRST = 0x8E4D, LAST = 0x8E4E;
  Object.assign(WebGL2RenderingContext.prototype, {
    /** Without the name of a card the island would not start: it asks too much of a computer that has none. */
    getParameter(name) { return name === RENDERER ? "ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)" : getParameter.call(this, name); },
    getExtension(name) {
      if (name !== "WEBGL_provoking_vertex") return getExtension.call(this, name);
      return says ? { FIRST_VERTEX_CONVENTION_WEBGL: FIRST, LAST_VERTEX_CONVENTION_WEBGL: LAST, provokingVertexWEBGL() {} } : null;
    },
    /** This browser always asks the last corner of a triangle. In a list in which every triangle is turned by one, a b c to b c a, that is the one that was the first. */
    bufferData(kind, data, ...more) {
      if (!first || kind !== this.ELEMENT_ARRAY_BUFFER || !ArrayBuffer.isView(data) || data.length % 3) return bufferData.call(this, kind, data, ...more);
      bufferData.call(this, kind, data.map((_, i) => data[i % 3 < 2 ? i + 1 : i - 2]), ...more);
    },
  });
  // it is slow here, and the island would soon draw as little as it can
  const next = requestAnimationFrame.bind(window);
  let time = 0;
  window.requestAnimationFrame = draw => next(() => draw(time += 33));
};

/** How much of the picture is pure black, from 0 to 1. Nothing on the island is: its colors are mixed on a paper that is never quite dark, see tone() in src/world/look/pigment.js. */
async function black(card, name) {
  const context = await openWindow(browser, { viewport: { width: 560, height: 350 }, reducedMotion: "reduce" });
  await context.addInitScript(imitate, card);
  const page = await context.newPage(), problems = [];
  page.on("pageerror", error => problems.push(error.message));
  await page.goto(base, { waitUntil: "load" });
  await page.getByRole("button", { name: "Start the drive" }).click();
  await page.waitForFunction(() => document.querySelector(".hud").dataset.state === "drive", null, { timeout: 40000 * (Number(process.env.QA_PATIENCE) || 1) });
  await page.waitForTimeout(2500);
  const picture = await page.locator("#world canvas").screenshot({ style: ".hud { visibility: hidden }" }), { data, info: { channels } } = await sharp(picture).raw().toBuffer({ resolveWithObject: true });
  if (folder) { await mkdir(folder, { recursive: true }); await writeFile(join(folder, `paint-${name}.png`), picture); }
  await context.close();
  assert.deepEqual(problems, []);
  let count = 0;
  for (let i = 0; i < data.length; i += channels) count += data[i] < 6 && data[i + 1] < 6 && data[i + 2] < 6;
  return count / (data.length / channels);
}

for (const [name, what, card] of [
  ["first", "that asks the first corner of a triangle, like that of a Mac or an iPhone", { says: true, first: true }],
  ["last", "that asks the last corner", { says: false, first: false }],
  ["silent", "that asks the first corner, while the browser knows nothing of it", { says: false, first: true }],
  ["wrong", "that asks the last corner, while the browser says it was the first", { says: true, first: false }],
]) await check(`No brushstroke is black on a graphics card ${what}`, async () => {
  const share = await black(card, name);
  assert.ok(share < 0.002, `${(share * 100).toFixed(1)} percent of the picture are black`);
});

/* In a sky hundreds of strokes lie on each other. Two of them with the same number would change places whenever the camera turns, and the clouds would flicker. */
await check("In every sky each stroke has a place of its own on top of the others", async () => {
  const [{ composeSky }, { hoursOf }, { LAYERS }] = await Promise.all(["skies", "hours", "beyond"].map(name => import(`../src/world/look/${name}.js`)));
  for (const { name, kind, sky: colors, sun: [angle, height] } of hoursOf(JSON.parse(await readFile(new URL("../public/world/island.json", import.meta.url))))) {
    const { ways } = composeSky(kind, colors, { az: -angle, el: height }), deepest = ways.reduce((most, way, i) => i % 4 === 1 ? Math.max(most, Math.floor(way / 32)) : most, 0);
    assert.ok(deepest < LAYERS - 1, `${name}: ${deepest} strokes lie on each other, but only ${LAYERS} can be told apart`);
  }
});

await browser.close();
stop();
finish();
