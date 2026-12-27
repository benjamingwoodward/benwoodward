// Counts what the island asks of a phone: at every ring, every few meters of the road, and all through the first flight.
//   npm run build && npm run measure                    a phone, and what is more than it should be
//   npm run measure -- laptop 60                        a laptop, every 60 meters
// It counts, it does not time anything: how many pictures a second a real device gets says ?stats in the address of the site, see src/world/stats.js. See island.mjs for what it needs.
import { chapters } from "../src/data/chapters.ts";
import { openSite } from "./island.mjs";

const [kind = "phone", apart = 20] = process.argv.slice(2);
/** What a phone can carry in one picture, the graphics memory for all of it, and what comes over the line until the island can be seen. */
const MOST = { calls: 150, triangles: 400_000, strokes: 110_000, memory: 190, first: 3 };

/** Runs in the page before everything else, and adds up what it asks of the memory of the graphics card. */
const countMemory = () => {
  const to = WebGL2RenderingContext.prototype, bound = new Map(), pictures = new Map(), buffers = new Map();
  window.graphics = () => [...pictures.values(), ...buffers.values()].reduce((a, b) => a + b, 0) / 1e6;
  /** Bytes for each point, by the number of its format. All others have four. */
  const BYTES = { 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x8230: 8, 0x81A5: 2, 0x8D88: 6, 0x8D76: 8, 0x8D70: 16, 0x1907: 3, 0x8051: 3, 0x8D62: 2, 0x8056: 2, 0x8057: 2, 0x8232: 1, 0x8234: 2, 0x8238: 2, 0x823C: 8 };
  const after = (name, run) => { const own = to[name]; to[name] = function (...all) { const answer = own.apply(this, all); run(...all); return answer; }; };
  const CUBE = 0x8513, side = target => target > CUBE + 1 && target <= CUBE + 7 ? CUBE : target;
  const note = (picture, format, wide, high, deep = 1, levels = 1) => { let sum = 0; for (let i = 0; i < levels; i++) sum += Math.max(1, wide >> i) * Math.max(1, high >> i) * deep * (BYTES[format] ?? 4); if (picture) pictures.set(picture, sum); };
  after("bindTexture", (target, picture) => bound.set(target, picture));
  after("bindRenderbuffer", (target, picture) => bound.set("render", picture));
  after("bindBuffer", (target, buffer) => bound.set(`buffer ${target}`, buffer));
  after("texStorage2D", (target, levels, format, wide, high) => note(bound.get(target), format, wide, high, target === CUBE ? 6 : 1, levels));
  after("texStorage3D", (target, levels, format, wide, high, deep) => note(bound.get(target), format, wide, high, deep, levels));
  after("texImage2D", (target, level, format, wide, high, ...rest) => { if (!level && rest.length > 2) note(bound.get(side(target)), format, wide, high); });
  after("renderbufferStorage", (target, format, wide, high) => note(bound.get("render"), format, wide, high));
  after("renderbufferStorageMultisample", (target, samples, format, wide, high) => note(bound.get("render"), format, wide, high, Math.max(samples, 1)));
  after("bufferData", (target, data) => { const buffer = bound.get(`buffer ${target}`); if (buffer) buffers.set(buffer, typeof data === "number" ? data : data?.byteLength ?? 0); });
  after("deleteTexture", picture => pictures.delete(picture));
  after("deleteRenderbuffer", picture => pictures.delete(picture));
  after("deleteBuffer", buffer => buffers.delete(buffer));
};

/** Runs in the page: one picture, and what is in it. */
const count = async ({ island: { look, stage: { renderer } }, pass }) => {
  let strokes = 0;
  await pass(.05);
  look.scene.traverseVisible(({ name, count, geometry }) => { if (geometry && name.endsWith("strokes")) strokes += Math.min(geometry.instanceCount ?? count ?? 1, geometry._maxInstanceCount ?? Infinity) * geometry.index.count / 6; });
  const { calls, triangles } = renderer.info.render;
  return { calls, triangles, strokes, memory: window.graphics() };
};

const began = Date.now(), all = [];
const show = (where, { calls, triangles, strokes, memory }) => {
  const over = Object.entries({ calls, triangles, strokes, memory }).filter(([what, n]) => n > MOST[what]).map(([what]) => what);
  all.push({ where, calls, triangles, strokes, memory, over });
  console.log(`${where.padEnd(24)}${String(calls).padStart(5)} calls ${String(Math.round(triangles / 1000)).padStart(5)}k triangles ${String(Math.round(strokes / 1000)).padStart(5)}k strokes ${String(Math.round(memory)).padStart(5)} MB${over.length && kind === "phone" ? `   too many ${over.join(", ")}` : ""}`);
};

const site = await openSite();
const island = await site.open({ kind, drives: false, prepare: page => page.addInitScript(countMemory) });
/** Megabytes over the line, once the first picture of the island is there. The page itself notes when that is. */
const arrived = await island.until("The first picture", () => document.querySelector("#world").dataset.state === "live" && window.hand?.island && performance.getEntriesByType("resource").reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0) + window.hand.island.stage.bytes).then(handle => handle.jsonValue());
console.log(`first picture of the island after ${(arrived / 1048576).toFixed(1)} MB, at most ${MOST.first} MB`);
await island.ready();
const level = await island.ask(({ island }) => island.quality.level);
console.log(`everything around the start after ${(await island.ask(({ island }) => (performance.getEntriesByType("resource").reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0) + island.stage.bytes) / 1048576)).toFixed(1)} MB, level ${level}\n`);

// the first flight, as everybody sees it
await island.hold(false);
await island.page.getByRole("button", { name: "Start the drive" }).click();
await island.until("The first flight", () => /fly|drive/.test(document.querySelector(".hud").dataset.state));
await island.hold();
for (let t = 0; t < 40 && await island.ask(({ visit }) => visit.state) === "fly"; t += 2) {
  await island.pass(1.95, { dt: .05, blind: true });
  show(`flight, second ${t + 2}`, await island.ask(count));
}
await island.ask(({ island }) => island.auto.stop());

/** Until nothing is missing around the car any more. */
const settle = async () => { for (let i = 0; i < 60; i++) { await island.pass(.3, { dt: .1, blind: i % 4 > 0 }); if (!await island.ask(({ island }) => island.stage.files.busy)) break; await island.page.waitForTimeout(100); } await island.pass(.6, { dt: .1 }); };
const meters = Array.from({ length: Math.floor(chapters.at(-1).s / apart) }, (_, i) => (i + 1) * apart);
for (const s of [...meters, ...chapters.map(({ s }) => s)].sort((a, b) => a - b)) {
  await island.ask(({ island }, s) => { island.chase.skip(); island.auto.stop(); island.drive.place(s, 1.1, island.road.at(s).yaw); island.hold(null); island.cut(); }, s);
  await settle();
  const ring = chapters.find(chapter => chapter.s === s);
  show(ring ? `${s} m, ${ring.id}` : `${s} m`, await island.ask(count));
}

const most = what => all.reduce((a, b) => (b[what] > a[what] ? b : a));
console.log(`\nmost: ${["calls", "triangles", "strokes", "memory"].map(what => `${Math.round(most(what)[what]).toLocaleString("en")} ${what} (${most(what).where})`).join(", ")}`);
if (kind === "phone") for (const what of ["calls", "triangles", "strokes", "memory"]) console.log(`${what} over ${MOST[what].toLocaleString("en")}: ${all.filter(({ over }) => over.includes(what)).map(({ where }) => where).join("; ") || "nowhere"}`);
if (island.problems.length) console.log([...new Set(island.problems)].join("\n"));
console.log(`${Math.round((Date.now() - began) / 1000)} seconds`);
await site.close();
