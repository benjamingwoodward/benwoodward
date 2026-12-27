// Checks the private visitors page in the finished site, with a store of made-up visits. What is recorded of a visit is checked by verify-trips.mjs.
// No real data is used or needed.
//   npm run build && npm run test:visitors
// CHROMIUM_PATH selects an installed Chromium. QA_OUTPUT is where the screenshots go, if set.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { chromium } from "playwright";
import { madeUpProgress, madeUpStore, madeUpVisits } from "./made-up-visits.mjs";
import { finds } from "../src/data/finds.ts";
import { story as chapters } from "../src/data/story.ts";
import { FIRST, SURPRISES } from "../src/lib/first-island.ts";
import { get, listen, makeChecks, openWindow, serverPart, serveSite, wordsInSight } from "./testing.mjs";

const password = "only-for-this-test";
const WIDTHS = [320, 390, 768, 1024, 1440, 1920, 2560];

// ---------------------------------------------------------------- a store of made-up visits

let visits = [], broken = false, commands = 0;
const store = createServer(async (request, response) => {
  if (broken) return response.writeHead(503).end("The store is down for this test");
  let body = "";
  for await (const part of request) body += part;
  const asked = JSON.parse(body), answer = madeUpStore(visits.map(visit => visit === driver ? madeUpProgress(visit) : visit).sort((a, b) => b.ts - a.ts));
  commands += asked.length;
  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(asked.map(answer)));
});
const storeAddress = await listen(store);

/** Some visits of the last month, those of the first three weeks without a drive, as they were stored before there were any. */
const many = () => madeUpVisits({ count: 120, old: "mix" });
/** Somebody who came a minute ago and still drives. */
const driver = madeUpVisits({ count: 30, live: 9, old: "none" }).filter(({ trip }) => Date.now() - trip.at < 20e3 && trip.way).sort((a, b) => b.trip.way.length - a.trip.way.length)[0];
Object.assign(driver, { id: "made-up-driver", ts: Date.now() - 60e3, ip: "198.51.100.200", city: "Tampere", region: null, country: "Finland", lat: 61.5, lng: 23.76, tz: "Europe/Helsinki" });

/** The settings that the site finds with its next request. Everything else is empty, whatever this computer has set. */
function settings(values) {
  for (const key of ["VISITS_KEY", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "VISITS_WEBHOOK_URL"]) process.env[key] = values[key] ?? "";
}

// ---------------------------------------------------------------- the checks

settings({});
const { check, finish } = makeChecks();
const { address: site, stop } = await serveSite(await serverPart());
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--enable-unsafe-swiftshader"] });
const context = await openWindow(browser, { viewport: { width: 390, height: 844 } }), page = await context.newPage(), problems = [];
page.on("pageerror", error => problems.push(error.message));

const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
/** The drives are there, and white. A canvas forgets its colors when it gets another size. */
const white = () => page.locator(".lines").evaluate(canvas => {
  const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height), drawn = data.filter((_, i) => i % 4 === 0 && data[i + 3] > 99);
  return drawn.length > 100 && drawn.every(red => red > 200);
});
const words = selector => page.locator(selector).innerText();
const picked = () => words(".bar .picked");
/** The first window says something as soon as the page has begun. */
const begun = () => page.locator(".telling .saying").waitFor();
async function open(address = "/visitors") { await page.goto(`${site}${address}`); await begun(); }
async function picture(name, options) {
  if (!process.env.QA_OUTPUT) return;
  await mkdir(process.env.QA_OUTPUT, { recursive: true });
  await page.screenshot({ path: join(process.env.QA_OUTPUT, `visitors-${name}.png`), ...options });
}

await check("Without a password in the settings there is no such page", async () => {
  for (const address of ["/visitors", "/api/visitors"]) {
    const answer = await get(`${site}${address}`);
    assert.equal(answer.status, 404, address);
    assert.match(answer.headers.get("x-robots-tag"), /noindex/);
  }
});

settings({ VISITS_KEY: password, KV_REST_API_URL: storeAddress, KV_REST_API_TOKEN: "made-up" });
await check("Only the right password opens it, and nobody may store or index it", async () => {
  visits = many();
  const answer = await page.goto(`${site}/visitors`);
  assert.match(answer.headers()["x-robots-tag"], /noindex/);
  assert.match(answer.headers()["cache-control"], /no-store/);
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Enter" }).click();
  await page.locator('#key[aria-invalid="true"]').waitFor();
  assert.ok(await fits());
  await picture("login");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Enter" }).click();
  await begun();
  const cookie = (await context.cookies()).find(({ name }) => name === "visits");
  assert.ok(cookie.httpOnly && cookie.sameSite === "Strict" && !cookie.value.includes(password));
  assert.equal(new URL(page.url()).search, "");
});

await check("The visits themselves are only for whoever has given the password", async () => {
  const cookie = (await context.cookies()).find(({ name }) => name === "visits").value, ask = value => get(`${site}/api/visitors`, value && { headers: { cookie: `visits=${value}` } });
  for (const value of [null, "wrong", password]) {
    const answer = await ask(value);
    assert.equal(answer.status, 404);
    assert.equal(await answer.text(), "Not found");
  }
  const answer = await ask(cookie), { rows, totals } = await answer.json();
  assert.equal(answer.status, 200);
  assert.match(answer.headers.get("cache-control"), /no-store/);
  assert.match(answer.headers.get("x-robots-tag"), /noindex/);
  assert.equal(answer.headers.get("access-control-allow-origin"), null);
  assert.ok(rows.length > 20 && rows.length <= 100 && totals.visits === 120, "the newest visits, and all of them counted");
});

await check("It costs the store three commands to open the page", async () => {
  commands = 0;
  await open();
  assert.equal(commands, 3);
});

await check("It fits small and large windows, also with letters twice as large", async () => {
  await page.locator(".bar .spans button", { hasText: "30 days" }).click();
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(300);                                                          // it is drawn again when the window has its size
    assert.ok(await fits(), `${width} pixels`);
    assert.ok(await white(), `the lines at ${width} pixels`);
    await picture(String(width));
  }
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width: width - 1, height: 900 });
    await open();
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(300);
    assert.ok(await fits(), `${width} pixels, large letters`);
  }
});

await check("All words can be read", async () => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await open();
    await page.waitForTimeout(300);
    const high = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let top = 0; top < high; top += 750) {
      await page.evaluate(top => scrollTo({ top, behavior: "instant" }), top);
      const dim = (await wordsInSight(page)).filter(({ contrast, needed }) => contrast != null && contrast < needed);
      assert.deepEqual(dim, [], `${width} pixels wide, ${top} pixels down`);
    }
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

await check("Whoever is here stands on the road, drives on by themselves and comes first in the diary", async () => {
  visits = [driver, ...many()];
  await open();
  assert.match(await words(".telling"), /Somebody from Tampere is .* right now/);
  assert.match(await words(".mark-here"), /^Tampere/);
  assert.equal(await words(".day:first-of-type h3"), "Right now");
  assert.match(await words(".visit[data-here]"), /^Tampere, Finland/);
  assert.match(await page.title(), /^1 here now/);
  const where = () => page.locator(".mark-here").evaluate(mark => mark.style.transform), before = await where();
  await page.waitForTimeout(1500);
  assert.notEqual(await where(), before);
  await picture("live");
});

/** The first visit of the diary with a drive on this island, and what is known about it. Whoever read the story has a small drawing there too. */
async function oneDrive(is = ({ v, way }) => way && v === 2) {
  const keys = await page.locator(".visit:not([data-here])").evaluateAll(list => list.map(visit => visit.dataset.key));
  const row = keys.map(key => visits.find(({ id }) => id === key)).find(({ trip }) => trip && is(trip));
  return { visit: page.locator(`.visit[data-key="${row.id}"]`), row };
}
await check("A visit opens with all that is known about it, and closes again, with the keyboard alone", async () => {
  await open();
  const { visit, row: { ip, referrer, trip } } = await oneDrive();
  await visit.focus();
  await page.keyboard.press("Enter");
  await page.locator(".sheet[data-one] h2").waitFor();
  assert.ok(await page.locator(".sheet h2").evaluate(title => title === document.activeElement), "the name has the focus");
  const facts = (await words(".facts")).replaceAll("\u00a0", " ");
  for (const known of [ip, referrer ?? "none", trip.screen.join(" × "), `${trip.fps} per second`, `quality ${trip.level} of 3`, `sound ${trip.sound ? "on" : "off"}`]) assert.ok(facts.includes(known), `${known} is missing in: ${facts}`);
  const story = await words(".telling .story");
  await page.keyboard.press("ArrowRight");
  assert.notEqual(await words(".telling .story"), story);
  await page.keyboard.press("ArrowLeft");
  assert.equal(await words(".telling .story"), story);
  await picture("visit");
  await page.keyboard.press("Escape");
  await page.locator(".sheet:not([data-one])").waitFor();
  assert.ok(await visit.evaluate(button => button === document.activeElement), "the focus is where it was");
  // the browser's way back closes it too, and its address opens it again
  await visit.click();
  const link = page.url();
  await page.goBack();
  await page.locator(".sheet:not([data-one])").waitFor();
  await page.goto("about:blank");
  await page.goto(link);
  assert.equal(await words(".telling .story"), story);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.locator(".sheet:not([data-one])").waitFor();
  assert.equal(new URL(page.url()).hash, "");
});

/** Opens a visit and reads what is said about it. */
async function readOne(is) {
  const { visit, row } = await oneDrive(is);
  await visit.click();
  await page.locator(".sheet[data-one] h2").waitFor();
  const plain = async what => (await words(what)).replaceAll("\u00a0", " "), told = { ...row, story: await plain(".telling .story"), facts: await plain(".facts"), note: await plain(".foot > p"), lines: await visit.locator(".stamp path").count() };
  await page.keyboard.press("Escape");
  await page.locator(".sheet:not([data-one])").waitFor();
  return told;
}
await check("A drive tells its chapters, the places off the road that it found, and its stamps", async () => {
  await open();
  await page.locator(".bar .spans button", { hasText: "30 days" }).click();          // early in the day nobody may have found two of them yet
  const more = page.locator("[data-key=more]");
  while (await more.count()) await more.click();
  const { trip: { reached, found }, story, facts } = await readOne(({ v, found }) => v === 2 && found?.length > 1), name = id => finds.find(find => find.id === id).name;
  for (const [id] of reached) assert.ok(facts.includes(chapters.find(chapter => chapter.id === id).place), `${id} is missing in: ${facts}`);
  for (const id of found) assert.ok(facts.includes(name(id)), `${name(id)} is missing in: ${facts}`);
  assert.ok(facts.includes(`${reached.length + found.length} of ${chapters.length + finds.length}`), facts);
  assert.match(story, new RegExp(`found ${found.length} places off the road`));
  assert.match(await words("#beside"), /drives found a place off the road/);
});

await check("A drive on the first island is told in the names that things had there", async () => {
  await page.locator(".bar .spans button", { hasText: "30 days" }).click();
  const more = page.locator("[data-key=more]");
  while (await more.count()) await more.click();
  const { trip: { reached, finds }, story, facts, note, lines } = await readOne(({ v, way, finds }) => v === 1 && way && finds);
  assert.match(story, /(as far as|a few meters|all the way to the top).* (on|of) the first island/);
  for (const [id] of reached) assert.ok(facts.includes(FIRST.find(place => place.id === id).place), `${id} is missing in: ${facts}`);
  for (const id of finds) assert.ok(facts.includes(SURPRISES[id]), `${id} is missing in: ${facts}`);
  assert.doesNotMatch(facts, /Stamps/);
  assert.match(note, /first island/);
  assert.equal(lines, 3, "its coast, its road and the drive");
  assert.match(await words("#before"), /The first island[^]*Graph paper[^]*Marathon[^]*Top/);
  await picture("first");
});

await check("With less motion a drive is there at once", async () => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open();
  await (await oneDrive()).visit.click();
  await page.getByRole("button", { name: "Again" }).waitFor();
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

await check("Times, places, countries, links, days and browsers can be picked, and taken away again", async () => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open();
  const names = () => page.locator(".visit b").allInnerTexts(), people = async () => Number((await words(".telling .saying")).match(/(\d+)\speople/)?.[1] ?? 0);
  await page.locator(".bar .spans button", { hasText: "24 hours" }).click();
  const day = await people();
  await page.locator(".bar .spans button", { hasText: "30 days" }).click();
  assert.ok(await people() > day);
  await page.locator("#places .bars > li > button", { hasText: "Finland" }).click();
  assert.match(await picked(), /Finland/);
  assert.ok((await names()).length > 1 && (await names()).every(name => name.includes("Finland")));
  assert.match(await words(".telling"), /from Finland/);
  await page.reload();
  await begun();
  assert.match(await picked(), /Finland/, "it is still picked after a reload");
  await page.locator(".bar .picked button").click();
  assert.equal(await picked(), "Everybody");
  for (const [press, said] of [["#road li:nth-child(3) > button", /Got to Marketplace/], ["#ways .bars button >> nth=0", /./], ["#times .days button[data-chosen] >> nth=-1", /\w{3}, \w+ \d+/], ["#runs .browsers li button >> nth=0", / on /], ["#finds .bars button >> nth=0", /“.+”/], ["#beside .bars button >> nth=0", /Found the /], ["#before li:nth-child(6) > button", /On the first island[^]*Got to Finland/], ["#ways .phrase >> nth=0", /First time/]]) {
    await page.locator(press).click();
    assert.match(await picked(), said);
    await page.locator(".bar .picked button").first().click();
    assert.equal(await picked(), "Everybody");
  }
});

await check("News come by themselves, and when the store is silent the page says so", async () => {
  visits = many();
  await page.clock.install();
  await open();
  const later = async () => { const answer = page.waitForResponse(/api\/visitors/); await page.clock.fastForward(15_000); await answer; };
  assert.equal(await page.locator(".mark-here").count(), 0);
  visits = [driver, ...visits];
  driver.ts = Date.now() - 50e3;
  commands = 0;
  await later();
  await page.locator(".mark-here").waitFor();
  assert.equal(commands, 3);
  assert.match(await page.locator("[role=status]").textContent(), /Somebody from Tampere, Finland is here now/);
  broken = true;
  for (let i = 0; i < 3; i++) await later();
  await page.locator(".foot > p", { hasText: "Not up to date since" }).waitFor();
  broken = false;
  await later();
  await page.locator(".foot > p", { hasText: "Every stroke is a visit" }).waitFor();
});

await check("What visitors send is text, and never a part of the page", async () => {
  const bad = '</script><img src=x onerror="hacked=1"><b>', [one] = madeUpVisits({ count: 1, old: "none" });
  visits = [{ ...one, ts: Date.now() - 6e4, place: bad, city: bad, region: bad, country: bad, client: bad, referrer: `javascript:hacked=1//${bad}`, app: null, trip: { ...one.trip, state: "off", why: bad, photos: [bad], reached: [[bad, 5]] } }, ...many()];
  await open();
  await page.locator(".visit", { hasText: "<img src=x" }).first().click();
  assert.match(await words(".telling h2"), /<img src=x/);
  assert.match(await words(".facts"), /javascript:hacked/);
  assert.deepEqual(await page.evaluate(() => [window.hacked, document.querySelectorAll('img[src="x"], a[href^="javascript"]').length]), [undefined, 0]);
  await page.goBack();
});

await check("With visits from before the drives were recorded it tells nothing about drives", async () => {
  visits = madeUpVisits({ count: 40, old: "only" });
  await open();
  assert.match(await words(".foot"), /Drives are recorded from now on/);
  assert.ok(await page.locator("#road, #runs").evaluateAll(parts => parts.every(part => part.hidden)));
  assert.doesNotMatch(await words("body"), /\bdrove\b|\b0\b|NaN|undefined|null/);
  await picture("old");
});

await check("Before the first visit, after the first one, and with a broken store it says what is", async () => {
  visits = [];
  await open();
  assert.match(await words("main"), /Nobody has been here yet/);
  await picture("nobody");
  visits = madeUpVisits({ count: 1, old: "none", days: .5 });
  await open();
  assert.match(await words(".telling"), /^One person came by/);
  broken = true;
  await page.reload();
  assert.match(await words(".notice"), /503/);
  broken = false;
});

await check("Without JavaScript the newest visits are a list", async () => {
  visits = many();
  const plain = await openWindow(browser, { javaScriptEnabled: false });
  await plain.addCookies(await context.cookies());
  const still = await plain.newPage();
  await still.goto(`${site}/visitors`);
  assert.match(await still.locator("body").innerText(), /This page needs JavaScript/);
  assert.equal(await still.locator(".plain li").count(), 50);
  await plain.close();
});

await check("Without a store it explains what is missing", async () => {
  settings({ VISITS_KEY: password });
  await page.goto(`${site}/visitors?key=${password}`);
  assert.match(await words(".notice"), /No store/);
});

await check("No errors in the browser", async () => assert.deepEqual(problems, []));

await browser.close();
stop();
store.closeAllConnections();
store.close();
finish();
