// Checks the private visitors page and the visit counter. It starts its own servers and a store with made-up visits,
// so no real data is used or needed.
//   npm run test:visitors
// CHROMIUM_PATH selects an installed Chromium. QA_OUTPUT is where the screenshots go, if set.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { chromium } from "playwright";

const password = "only-for-this-test";
const minute = 60_000, hour = 60 * minute;

// ---------------------------------------------------------------- a store with three visits

const visits = [
  { ts: Date.now() - minute, ip: "203.0.113.1", place: "Denver, Colorado", client: "Chrome on macOS", path: "/", referrer: null, lat: 39.7, lng: -105, duration: 48_000 },
  { ts: Date.now() - 4 * hour, ip: "203.0.113.2", place: "Helsinki, Finland", client: "Safari on iOS", path: "/", referrer: "https://example.com/", lat: 60.17, lng: 24.94, duration: 90_000 },
  { ts: Date.now() - 72 * hour, ip: "203.0.113.3", place: "London, UK", client: "Firefox", path: "/", referrer: null, lat: 51.5, lng: -0.12, duration: 120_000 },
];
let mood = "full";
const written = [];
const store = createServer(async (request, response) => {
  if (mood === "broken") return response.writeHead(503).end("The store is down for this test");
  let body = "";
  for await (const part of request) body += part;
  const answers = JSON.parse(body).map(command => {
    if (command[0] === "LRANGE") return { result: mood === "empty" ? [] : visits.map(visit => JSON.stringify(visit)) };
    written.push(command);
    return { result: "OK" };
  });
  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(answers));
});
const listen = server => new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
const storeAddress = `http://127.0.0.1:${await listen(store)}`;

// ---------------------------------------------------------------- the site, with different settings

const servers = [];
async function startSite(settings = {}) {
  const probe = createServer(), port = await listen(probe);
  await new Promise(resolve => probe.close(resolve));
  const none = Object.fromEntries(["VISITS_KEY", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "VISITS_WEBHOOK_URL"].map(key => [key, ""]));
  const env = { ...process.env, ...none, VITE_CACHE_DIR: `node_modules/.vite-visitors-${servers.length}`, ASTRO_TELEMETRY_DISABLED: "1", ...settings };
  const server = spawn(process.execPath, ["node_modules/astro/bin/astro.mjs", "dev", "--host", "127.0.0.1", "--port", String(port)], { env, stdio: ["ignore", "pipe", "pipe"] });
  servers.push(server);
  let log = "";
  for (const stream of [server.stdout, server.stderr]) stream.on("data", part => { log += part; });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 300; i++) {
    if (server.exitCode !== null) break;
    try { await fetch(`${base}/robots.txt`); return base; } catch { await new Promise(resolve => setTimeout(resolve, 200)); }
  }
  throw new Error(`The site did not start:\n${log}`);
}

let failed = 0;
async function check(what, run) {
  try {
    await run();
    console.log(`ok    ${what}`);
  } catch (error) {
    failed++;
    console.log(`FAIL  ${what}\n      ${error.message.split("\n").join("\n      ")}`);
  }
}
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
async function picture(page, name) {
  if (!process.env.QA_OUTPUT) return;
  await mkdir(process.env.QA_OUTPUT, { recursive: true });
  await page.screenshot({ path: join(process.env.QA_OUTPUT, `visitors-${name}.png`) });
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await context.newPage(), problems = [];
  page.setDefaultTimeout(60_000);
  page.on("pageerror", error => problems.push(error.message));

  const open = await startSite();
  await check("Without a password in the settings there is no such page", async () => {
    const answer = await fetch(`${open}/visitors`);
    assert.equal(answer.status, 404);
    assert.match(answer.headers.get("x-robots-tag"), /noindex/);
  });

  const site = await startSite({ VISITS_KEY: password, KV_REST_API_URL: storeAddress, KV_REST_API_TOKEN: "made-up" });
  await check("Only the right password opens it, and nobody may store or index it", async () => {
    const answer = await page.goto(`${site}/visitors`);
    assert.match(answer.headers()["x-robots-tag"], /noindex/);
    assert.match(answer.headers()["cache-control"], /no-store/);
    await page.getByLabel("Password").fill("wrong");
    await page.getByRole("button", { name: "Enter" }).click();
    await page.locator('#key[aria-invalid="true"]').waitFor();
    assert.ok(await fits(page));
    await picture(page, "login");
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Enter" }).click();
    await page.locator(".live-view").waitFor();
    const cookie = (await context.cookies()).find(({ name }) => name === "visits");
    assert.ok(cookie.httpOnly && cookie.sameSite === "Strict" && !cookie.value.includes(password));
    assert.equal(new URL(page.url()).search, "");
  });

  await check("The list shows the visits of the chosen time, on small and large screens", async () => {
    await page.locator(".ranges button").filter({ hasText: "All" }).click();
    assert.equal(await page.locator(".feed li").count(), 3);
    assert.match(await page.locator(".feed").innerText(), /1m 30s/);
    await page.locator(".ranges button").filter({ hasText: /^1h/ }).click();
    assert.equal(await page.locator(".feed li").count(), 1);
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await fits(page), `${width} pixels`);
      await picture(page, String(width));
    }
  });

  await check("An empty store and a broken store say so", async () => {
    mood = "empty";
    await page.reload();
    assert.match(await page.locator(".notice").innerText(), /Nobody has been here/);
    mood = "broken";
    await page.reload();
    assert.match(await page.locator(".notice").innerText(), /503/);
    mood = "full";
  });

  await check("A visit is stored once, and its time on the page separately", async () => {
    const post = body => fetch(`${site}/api/hit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const answers = [await post({ id: "test-visit-1234", path: "/", referrer: "" }), await post({ id: "test-visit-1234", duration: 48_000 }), await post({ id: "test-visit-1234", duration: "long" })];
    assert.deepEqual(answers.map(({ status }) => status), [204, 204, 204]);
    assert.equal(written.filter(([command]) => command === "LPUSH").length, 1);
    assert.equal(written.filter(([command]) => command === "SET").length, 1);
  });

  await check("Without JavaScript the page says that it is loading", async () => {
    const plain = await browser.newContext({ javaScriptEnabled: false });
    await plain.addCookies(await context.cookies());
    const still = await plain.newPage();
    await still.goto(`${site}/visitors`);
    assert.match(await still.locator("body").innerText(), /Loading the globe/);
    await plain.close();
  });

  const bare = await startSite({ VISITS_KEY: password });
  await check("Without a store it explains what is missing", async () => {
    await page.goto(`${bare}/visitors?key=${password}`);
    assert.match(await page.locator(".notice").innerText(), /No store/);
  });

  await check("No errors in the browser", async () => assert.deepEqual(problems, []));
} finally {
  await browser.close();
  for (const server of servers) server.kill();
  store.closeAllConnections();
  store.close();
}
console.log(failed ? `\n${failed} checks failed` : "\nEverything is in order");
process.exitCode = failed ? 1 : 0;
