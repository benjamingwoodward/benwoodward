// Checks how visits and drives are recorded in the finished site: what the homepage sends, what /api/hit lets through, and what the visitors page gets to
// read. The store is a small one of its own, which also counts what it is asked, because the real one has a limit. All visitors are made up.
//   npm run build && npm run test:trips
// CHROMIUM_PATH selects an installed Chromium.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { chromium } from "playwright";
import { photos, portraits } from "../src/data/story.ts";
import { describeClient } from "../src/lib/visitor.ts";
import { readTotals, readVisits } from "../src/lib/visits.ts";
import { pointsOf, toText } from "../src/lib/way.ts";
import { makeTrip } from "../src/world/trip.js";
import { get, listen, makeChecks, openWindow, serverPart, serveSite } from "./testing.mjs";

const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)", ANDROID = "Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko)";
const wait = ms => new Promise(done => setTimeout(done, ms));

// ---------------------------------------------------------------- a store

const kept = new Map(), lists = new Map(), sums = new Map(), asked = [];
let mood = "fine";
const commands = {
  LPUSH: (key, value) => { lists.set(key, [value, ...lists.get(key) ?? []]); return lists.get(key).length; },
  LTRIM: (key, from, to) => { lists.set(key, (lists.get(key) ?? []).slice(+from, +to + 1)); return "OK"; },
  LRANGE: (key, from, to) => (lists.get(key) ?? []).slice(+from, +to + 1),
  SET: (key, value, ...options) => {
    const before = kept.get(key) ?? null;
    assert.equal(Number(options[options.indexOf("EX") + 1]), 90 * 24 * 3600, "everything has an end");
    kept.set(key, value);
    return options.includes("GET") ? before : "OK";
  },
  MGET: (...keys) => keys.map(key => kept.get(key) ?? null),
  HINCRBY: (key, field, value) => {
    assert.match(value, /^-?\d+$/);
    if (!sums.has(key)) sums.set(key, new Map());
    return sums.get(key).set(field, (sums.get(key).get(field) ?? 0) + +value).get(field);
  },
  HGETALL: key => [...sums.get(key) ?? []].flat().map(String),
};
const store = createServer(async (request, response) => {
  let body = "";
  for await (const part of request) body += part;
  if (mood === "broken") return response.writeHead(503).end("The store is down for this test");
  const answers = JSON.parse(body).map(([name, ...facts]) => {
    asked.push([name, ...facts]);
    return mood === "full" ? { error: "ERR max requests limit exceeded" } : { result: commands[name](...facts) };
  });
  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(answers));
});
const settings = { KV_REST_API_URL: await listen(store), KV_REST_API_TOKEN: "made-up" };
for (const key of ["VISITS_KEY", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "VISITS_WEBHOOK_URL"]) process.env[key] = settings[key] ?? "";
const forget = () => { for (const part of [kept, lists, sums]) part.clear(); asked.length = 0; };

// ---------------------------------------------------------------- the checks

const { log } = console;
console.log = (...words) => { if (!/^Visitor from /.test(words[0])) log(...words); };              // the site writes one line for every visit
const { check, finish } = makeChecks();
const { address: site, stop } = await serveSite(await serverPart());
const send = async (body, headers = {}) => {
  const answer = await get(`${site}/api/hit`, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": MAC, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
  assert.equal(answer.status, 204);
  assert.equal(await answer.text(), "");
};
const arrive = (id, headers, more) => send({ id, path: "/", referrer: "", ...more }, headers), report = (id, duration, trip, headers) => send({ id, duration, trip: trip && { v: 2, ...trip } }, headers);
const line = (...places) => places.map(([x, z, t]) => toText(x, z, t, 2)).join("");

await check("A visit is stored once, with the place, the clock and the app", async () => {
  await arrive("visit-one", {
    "User-Agent": `${IPHONE} Mobile/15E148 [LinkedInApp]/9.31`, "x-vercel-ip-city": "Tampere", "x-vercel-ip-country": "FI", "x-vercel-ip-timezone": "Europe/Helsinki", "x-vercel-ip-latitude": "61.5", "x-vercel-ip-longitude": "23.8",
  }, { path: "/?from=somewhere#top", referrer: "https://www.linkedin.com/feed/" });
  const [visit, ...others] = await readVisits(10);
  assert.equal(others.length, 0);
  const { ts, ip, place, tz, client, device, app, path, referrer, duration, trip, bot } = visit;
  assert.ok(Math.abs(Date.now() - ts) < 5000);
  assert.deepEqual({ ip, tz, client, device, app, path, referrer, duration, trip, bot }, {
    ip: "203.0.113.9", tz: "Europe/Helsinki", client: "LinkedIn on iPhone", device: "phone", app: "LinkedIn", path: "/", referrer: "https://www.linkedin.com/feed/", duration: null, trip: null, bot: undefined,
  });
  assert.match(place, /Tampere.*Finland/);
  assert.equal((await readTotals()).visits, 1);
  assert.deepEqual(asked.map(([name]) => name), ["LPUSH", "LTRIM", "HINCRBY", "LRANGE", "MGET", "HGETALL"]);
});

await check("The latest report counts, and however often it comes nothing counts twice", async () => {
  forget();
  await arrive("visit-one"); await arrive("visit-two");
  const drives = [{ driven: 120, horns: 2 }, { driven: 300, self: 40, horns: 7, hops: 3, splashes: 1 }, { driven: 480, self: 40, horns: 7, hops: 4, splashes: 1, finds: ["arm", "rub"], reached: [["harbor", 4], ["workshop", 9]], found: ["maproom"], end: 200_000 }];
  for (const [i, trip] of drives.entries()) for (let again = 0; again < 3; again++) await report("visit-one", 20_000 * (i + 1), trip);
  await report("visit-two", 5000, { state: "ask" });
  const day = new Date().toISOString().slice(0, 10), after = { visits: 2, drives: 1, meters: 520, horns: 7, hops: 4, splashes: 1, finds: 2, stamps: 3, endings: 1, days: { [day]: 2 } };
  assert.deepEqual(await readTotals(), after);
  await Promise.all([drives[0], drives[2], drives[1], drives[2]].map(trip => report("visit-one", 60_000, trip)));          // they overtake one another on the way
  await report("visit-one", 61_000, drives[2]);
  assert.deepEqual(await readTotals(), after);
  const [two, one] = await readVisits(10);
  assert.deepEqual([one.duration, one.trip.horns, two.duration, two.trip.state], [61_000, 7, 5000, "ask"]);
  assert.ok(Math.abs(Date.now() - one.trip.at) < 5000);
});

await check("Only what belongs into a trip gets through, and no more than fits", async () => {
  forget();
  await arrive("visit-one");
  const way = line([1, 2, 0], [4, 2, .5], [-7.5, 100.25, 409.5]);
  await report("visit-one", 1234.5, {
    at: 5, ms: 9, away: true, side: "moon", state: "off", why: `<img src=x onerror=alert(1)>\u0000\n${"very ".repeat(100)}long`, ready: 4200.4, press: -5, end: 1e12, screen: [390, 844, 3], touch: "yes", level: 9, fps: 59.6, s: "12", far: 1e9,
    driven: null, self: Infinity, reached: [["harbor", 12.4], ["harbor", 13], ["moon", 3], "market", ["observatory"], ["mountains", -3]], photos: [photos[0].src, photos[0].src, "/etc/passwd", { a: 1 }, portraits[1].src], horns: 1e7, hops: "3", splashes: 2, hits: [], finds: ["arm", "toString", "arm", 7], found: ["garage", "pantry", "garage", "bridge", 3], sound: false, read: 7, way, more: "x", __proto__: { a: 1 },
  });
  const [{ duration, trip: { at, why, ...trip } }] = await readVisits(10);
  assert.ok(Math.abs(Date.now() - at) < 5000);
  assert.equal(duration, 1235);
  assert.match(why, /^<img src=x onerror=alert\(1\)> very [ -~]*$/);
  assert.equal(why.length, 80);
  assert.deepEqual(trip, {
    v: 2, away: true, state: "off", ready: 4200, end: 86_400_000, screen: [390, 844], level: 3, fps: 60, far: 1999, reached: [["harbor", 13], ["observatory", 0], ["mountains", 0]], photos: [photos[0].id, "tampere"], horns: 9999, splashes: 2, finds: ["arm"], found: ["garage", "bridge"], sound: false, read: 1, way,
  });
  assert.deepEqual(pointsOf(trip.way, 2), [{ x: 1, z: 2, t: 0 }, { x: 4, z: 2, t: .5 }, { x: -7.5, z: 100.25, t: 409.5 }]);
  for (const wrong of ["short", "<script>", `${way}\n`, line([0, 0, 0]).repeat(1201), 12]) {
    await report("visit-one", 2000, { way: wrong });
    assert.equal((await readVisits(1))[0].trip.way, undefined);
  }
});

await check("A surprise that the island has lost since is gone from the visits that were saved before", async () => {
  forget();
  for (const id of ["visit-one", "visit-two"]) { await arrive(id); await report(id, 2000, { driven: 90, finds: ["arm"] }); }
  const rename = (id, finds) => { const [key] = [...kept.keys()].filter(key => key.endsWith(id)), trip = JSON.parse(kept.get(key)); assert.deepEqual(trip.finds, ["arm"]); kept.set(key, JSON.stringify({ ...trip, finds })); };
  rename("visit-one", ["gone", "arm"]); rename("visit-two", ["gone"]);
  const [two, one] = await readVisits(10);
  assert.deepEqual([one.trip.finds, one.trip.driven], [["arm"], 90]);
  assert.deepEqual(["finds" in two.trip, two.trip.driven], [false, 90]);
});

await check("A drive on the first, small island stays as it was", async () => {
  forget();
  const way = line([1, 2, 0], [4, 2, .5]), trip = { v: 1, state: "live", driven: 430, horns: 3, s: 310, far: 456, reached: [["child", 12], ["top", 4]], finds: ["arm", "bear"], way };
  await arrive("visit-one"); await report("visit-one", 2000, { driven: 1 });
  kept.set([...kept.keys()].find(key => key.endsWith("visit-one") && kept.get(key).startsWith("{")), JSON.stringify(trip));
  assert.deepEqual((await readVisits(1))[0].trip, trip);
  await report("visit-one", 3000, { ...trip, driven: 9999 });
  assert.equal((await readVisits(1))[0].trip.driven, 430, "a page that is still open since then cannot report any more");
});

await check("Nonsense is dropped and costs nothing", async () => {
  forget();
  const huge = JSON.stringify({ id: "visit-one", duration: 5000, trip: { v: 2, why: "x".repeat(17_000) } });
  for (const body of ["", "{", "null", "7", "[]", "{}", huge, { id: 7 }, { id: "a b c d e f" }, { id: "x".repeat(65) }, { id: "visit-one", duration: "long" }, { id: "visit-one", duration: -1 }, { id: "visit-one", duration: null, path: "/" }]) await send(body);
  assert.deepEqual(asked, []);
  await arrive("visit-one", {}, { path: "x".repeat(5000), referrer: `https://example.com/${"y".repeat(5000)}` });
  await arrive("visit-two", { "x-vercel-ip-timezone": "Moon/Base" }, { path: ["/"], referrer: "javascript:alert(1)" });
  const [two, one] = await readVisits(10);
  assert.deepEqual([one.path.length, one.referrer.length, two.path, two.referrer, two.tz], [200, 500, "/", null, null]);
});

await check("A drive without a visit is not a visit", async () => {
  forget();
  await report("nobody-knows-me", 5000, { state: "live" });
  assert.deepEqual(await readVisits(10), []);
  assert.equal((await readTotals()).visits, 0);
});

await check("Crawlers are in the list, but in no number", async () => {
  forget();
  const robot = { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" };
  await arrive("visit-one", robot);
  await report("visit-one", 5000, { driven: 100 }, robot);
  const [visit] = await readVisits(10), totals = await readTotals();
  assert.deepEqual([visit.bot, visit.trip, totals.visits, totals.meters], [true, null, 0, 0]);
});

await check("Visits from before there were drives can still be read, and pages that are open since then still report", async () => {
  forget();
  lists.set("visits", [{ ts: 2, client: "Safari on iOS", path: "/", id: "visit-old" }, { ts: 1, client: "Firefox", path: "/", duration: 9000 }].map(row => JSON.stringify(row)).concat("{broken"));
  await report("visit-old", 48_000);
  const [old, older, ...others] = await readVisits(10);
  assert.deepEqual([old.duration, old.trip, older.trip ?? null, others.length], [48_000, null, null, 0]);
  await report("visit-old", 50_000, { state: "live" });
  assert.equal((await readVisits(1))[0].duration, 50_000);
});

await check("Phones, tablets, laptops and apps are told apart", async () => {
  const known = [
    [MAC, "Chrome on macOS", "computer"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0", "Edge on Windows", "computer"],
    ["Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0", "Firefox on Linux", "computer"],
    ["Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36", "Chrome on ChromeOS", "computer"],
    [`${IPHONE} Version/26.1 Mobile/15E148 Safari/604.1`, "Safari on iPhone", "phone"],
    [`${IPHONE} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`, "Chrome on iPhone", "phone"],
    [`${IPHONE.replace("iPhone; CPU iPhone", "iPad; CPU")} FxiOS/145.0 Mobile/15E148 Safari/604.1`, "Firefox on iPad", "tablet"],
    [`${IPHONE} Mobile/23B85 Instagram 408.0.0.20.70 (iPhone18,1; iOS 26_1; en_US; en; scale=3.00; 1206x2622)`, "Instagram on iPhone", "phone", "Instagram"],
    [`${IPHONE} Mobile/23B85 [FBAN/FBIOS;FBAV/540.0.0.30.70;FBBV/8;FBDV/iPhone18,1]`, "Facebook on iPhone", "phone", "Facebook"],
    [`${IPHONE} Mobile/23B85 [FBAN/MessengerForiOS;FBAV/530.0.0.30]`, "Messenger on iPhone", "phone", "Messenger"],
    [`${IPHONE} Mobile/23B85 Twitter for iPhone/11.40`, "X on iPhone", "phone", "X"],
    [`${IPHONE} GSA/395.0 Mobile/15E148 Safari/604.1`, "Google on iPhone", "phone", "Google"],
    [`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`, "Chrome on Android", "phone"],
    [`${ANDROID.replace("Pixel 10", "K")} Chrome/143.0.0.0 Safari/537.36`, "Chrome on Android", "tablet"],
    [`${ANDROID} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`, "Samsung Internet on Android", "phone"],
    [`${ANDROID.replace("Pixel 10", "CUBOT X90")} Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 Slack/25.11`, "Slack on Android", "phone", "Slack"],
    [`${ANDROID} Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 Instagram 408.0.0.51.78 Android (36/16; 420dpi; 1080x2142; Google/google; Pixel 10)`, "Instagram on Android", "phone", "Instagram"],
    [`${ANDROID} Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/530.0.0.30;]`, "Messenger on Android", "phone", "Messenger"],
    [`${ANDROID} Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 TwitterAndroid`, "X on Android", "phone", "X"],
  ];
  for (const [agent, client, device, app = null] of known) assert.deepEqual(describeClient(agent), { client, app, device, bot: false }, agent);
  for (const agent of [
    null, "", "curl/8.7.1", "node", "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)", "WhatsApp/2.23.20.0", "LinkedInBot/1.0 (compatible; Mozilla/5.0)",
    `${MAC.replace("Chrome", "HeadlessChrome")}`, `${MAC} Chrome-Lighthouse`, "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/136.0.0.0 Safari/537.36",
  ]) assert.equal(describeClient(agent).bot, true, agent);
  forget();
  await arrive("visit-one", { "User-Agent": `${MAC.replace(/\) Chrome.*/, ")")} Version/26.1 Safari/605.1.15` });
  await report("visit-one", 5000, { touch: true });
  const [{ client, device }] = await readVisits(1);
  assert.deepEqual([client, device], ["Safari on iPad", "tablet"]);                       // an iPad says that it is a Mac
});

await check("A store that is down or used up holds nobody up", async () => {
  forget();
  const { error } = console;
  console.error = () => {};
  for (mood of ["broken", "full"]) {
    await arrive("visit-one");
    await report("visit-one", 5000, { driven: 5 });
    await assert.rejects(readVisits(10));
  }
  console.error = error;
  mood = "fine";
});

// ---------------------------------------------------------------- the island, with a car of this test

await check("A place off the road is told once it is found, also when the island had to be built again", () => {
  const quiet = { on() {} }, section = {}, trip = makeTrip(section, { input: quiet, sound: {}, tale: quiet, visit: { state: "drive" } });
  const islandWith = finds => ({ at: { s: 0, distance: 0 }, auto: { active: false }, drive: { car: { x: 0, z: 0, speed: 0, cuts: 0, carried: false }, on() {} }, quality: { level: 3 }, finds });
  for (const id of ["garage", "chapel"]) {
    let find;
    const island = islandWith({ on: (what, run) => { if (what === "found") find = run; } });
    for (let i = 0; i < 3; i++) trip.watch(1 / 60, island);
    find({ id });
  }
  trip.watch(1 / 60, islandWith());
  assert.deepEqual(section.trip().found, ["garage", "chapel"]);
});

await check("The way that the island writes is the way that the car went", () => {
  const quiet = { on() {} }, car = { x: 0, z: 0, speed: 0, cuts: 0, carried: false }, visit = { state: "drive", drives: true }, section = {}, went = [];
  const trip = makeTrip(section, { input: quiet, sound: {}, tale: quiet, visit }), island = { at: { s: 0, distance: 0 }, auto: { active: false }, drive: { car, on() {} }, quality: { level: 3 } };
  let time = 0;
  const go = (seconds, speed) => {
    for (let i = 0; i < seconds * 60; i++) {
      const turned = Math.sin(time / 3) * 2;
      Object.assign(car, { x: car.x + Math.cos(turned) * speed / 60, z: car.z + Math.sin(turned) * speed / 60, speed });
      time += 1 / 60;
      trip.watch(1 / 60, island);
      went.push({ time, x: car.x, z: car.z });
    }
  };
  go(20, 8.6); go(10, 0);
  island.auto.active = true;
  go(5, 5);
  Object.assign(car, { x: -60, z: 40, cuts: 1 });                                          // the map puts it elsewhere
  go(10, 0); go(10, 8);
  const { way, driven, self, fps } = section.trip(), line = pointsOf(way);
  for (let i = 1; i < line.length; i++) line[i].t += line[i - 1].t;
  for (const { x, z, t } of line) {
    const near = went.filter(({ time }) => Math.abs(time - t - went[0].time) < .08).map(at => Math.hypot(at.x - x, at.z - z));
    assert.ok(Math.min(...near) < .2, `after ${t} s the car was not at ${x}, ${z}`);
  }
  assert.ok(Math.abs(driven - 172) < 4 && Math.abs(self - 105) < 7, `${driven} m by hand, ${self} m by itself`);
  assert.equal(fps, 60);
  for (let i = 0; i < 30; i++) go(60, 15 * (-1) ** i);                                      // for half an hour
  assert.ok(section.trip().way.length <= 7200, "it stays short enough");
});

// ---------------------------------------------------------------- the page itself, without a graphics card: it still reports, and this test needs no strong computer

// Chromium says that nobody sits in front of it, so the visits would not count. A page that is about to close only knows the name that the whole browser has.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: [`--user-agent=${MAC}`] });
const context = await openWindow(browser, { viewport: { width: 390, height: 844 } }), page = await context.newPage(), problems = [];
await context.addInitScript(() => {
  const { getContext } = HTMLCanvasElement.prototype, send = navigator.sendBeacon.bind(navigator);
  HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : getContext.call(this, kind, ...more); };
  window.sent = 0;
  navigator.sendBeacon = (...facts) => { window.sent++; return send(...facts); };
});
page.on("pageerror", error => problems.push(error.message));

const sent = () => page.evaluate(() => window.sent), reports = () => asked.filter(([name, key]) => name === "SET" && key.startsWith("visit:")).length;
async function until(what, is) {
  for (let left = 200 * (Number(process.env.QA_PATIENCE) || 1); left > 0; left--, await wait(50)) if (is()) return;
  assert.fail(`This never happened: ${what}`);
}
/** The newest visit, as soon as the store has everything that this page has sent. */
async function newest() {
  const all = await sent();
  await until(`${all} reports arrive`, () => reports() === all);
  return (await readVisits(1))[0];
}
/** The clock of the page stands still, unless this test moves it. In 20 seconds there is time for one report. */
async function later(seconds = 20) {
  await page.clock.runFor(seconds * 1000);
  return newest();
}

await check("The homepage reports every 20 seconds, also where there is no island", async () => {
  forget();
  await page.clock.install({ time: 0 });
  await page.goto(site);
  await page.waitForFunction(() => document.querySelector("#world").dataset.state === "off");
  await page.clock.pauseAt(240_000);
  const { path, duration, trip } = await later();
  assert.equal(path, "/");
  assert.ok(duration > 0 && duration <= 240_000, `${duration} ms`);
  assert.match(trip.why, /WebGL/);
  assert.deepEqual([trip.state, trip.screen, trip.touch, trip.read, trip.photos, trip.away], ["off", [390, 844], false, 0, undefined, undefined]);
  assert.equal((await later()).duration, duration + 20_000);
});

await check("Time in which the computer sleeps, or nobody is there, does not count", async () => {
  const { duration } = await newest(), after = async seconds => assert.equal((await newest()).duration, duration + seconds * 1000);
  await page.clock.fastForward(3 * 3600_000);
  await page.keyboard.press("Shift");
  await later();
  await after(30);
  for (let i = 0; i < 16; i++) await later();
  await after(310);                                                                       // five minutes without a touch
  const before = await sent();
  await page.clock.runFor(1_200_000);
  assert.equal(await sent(), before, "nobody is there, so nothing is new");
  await page.keyboard.press("Shift");
  await later();
  await after(340);
});

await check("It also tells how far the story is read, and which photos are seen", async () => {
  await page.locator(".opening > .word").click();
  await page.locator("#arctic").scrollIntoViewIfNeeded();
  await page.locator('#story a[href*="reindeer"]').click();
  await page.keyboard.press("ArrowRight");
  const { trip } = await later();
  assert.deepEqual(trip.photos, ["reindeer", "billboard"]);        // the next one in the short story
  assert.ok(trip.read > .2 && trip.read < 1, `${trip.read}`);
});

await check("Another tab in front ends the time at once, and coming back goes on with it", async () => {
  const turn = hidden => page.evaluate(hidden => {
    if (hidden) Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); else delete document.visibilityState;
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
  await page.clock.runFor(5000);
  const before = await sent();
  await turn(true);
  const { trip, duration } = await newest();
  assert.ok(trip.away);
  await page.clock.runFor(1_200_000);
  assert.equal(await sent(), before + 1);
  await turn(false);
  const back = await later();
  assert.ok(!back.trip.away && back.duration > duration && back.duration <= duration + 20_000, `${back.duration - duration} ms`);
});

await check("Whoever leaves is gone at once, and is told only once", async () => {
  const before = reports();
  await page.goto(`${site}/nowhere`);
  await until("the next visit begins", () => asked.filter(([name]) => name === "LPUSH").length === 2);
  await until("the last report arrives", () => reports() > before);
  const [next, { trip }] = await readVisits(10);
  assert.deepEqual([next.path, trip.away, reports()], ["/nowhere", true, before + 1]);
});

await check("The page for wrong addresses reports the time alone", async () => {
  asked.length = 0;                                                                       // that was the page before
  const { path, duration, trip } = await later();
  assert.deepEqual([path, trip], ["/nowhere", null]);
  assert.ok(duration > 0 && duration <= 30_000, `${duration} ms`);
});

await check("No errors in the browser, and nothing left behind in it", async () => {
  assert.deepEqual(problems, []);
  assert.deepEqual(await context.cookies(), []);
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), []);
});

await browser.close();
stop();
store.closeAllConnections();
store.close();
finish();
