// Checks the finished homepage the way readers, search engines and screen readers meet it.
//   npm run build && npm run test:page
// CHROMIUM_PATH selects an installed Chromium. SITE_FOLDER selects another build. QA_OUTPUT is where the screenshots go, if set.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";
import { links, name, photos, portraits, story } from "../src/data/story.ts";

const site = "https://benwoodward.bio";
const folder = process.env.SITE_FOLDER || ".vercel/output/static";
const rules = JSON.parse(await readFile("vercel.json", "utf8"));

// ---------------------------------------------------------------- a small server that answers like the real one

// The adapter brings the code that Vercel itself uses to read redirects.
const adapter = createRequire(fileURLToPath(import.meta.resolve("@astrojs/vercel")));
const { routes } = adapter("@vercel/routing-utils").getTransformedRoutes({ redirects: rules.redirects });
const redirects = routes.map(({ src, headers }) => [new RegExp(src), headers.Location]);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json",
};
const hits = [];
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, site);
  const moved = redirects.find(([source]) => source.test(pathname));
  if (moved) return response.writeHead(308, { Location: moved[1] }).end();
  if (pathname === "/api/hit") {
    let body = "";
    for await (const part of request) body += part;
    hits.push(JSON.parse(body));
    return response.writeHead(204).end();
  }
  if (pathname.startsWith("/_vercel/")) return response.writeHead(200, { "Content-Type": types[".js"] }).end();
  const file = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
  try {
    response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" }).end(await readFile(join(folder, file)));
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

// ---------------------------------------------------------------- helpers

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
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
/** Opens the homepage in a fresh browser. Most checks ask for less motion, so that the island waits until somebody starts it. */
async function open({ path = "/", prepare, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...options });
  if (prepare) await context.addInitScript(prepare);
  const page = await context.newPage(), problems = [], requests = [];
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  await page.goto(base + path, { waitUntil: "load" });
  return { page, problems, requests, close: () => context.close() };
}
const loadPhotos = page => page.locator("#story img").evaluateAll(images => Promise.all(images.map(image => { image.loading = "eager"; return image.decode(); })));

/** An address on the site, its type and the size of the picture behind it. */
const pictures = new Map();
async function picture(address) {
  const path = address.replace(site, "");
  if (!pictures.has(path)) {
    const answer = await fetch(base + path);
    assert.equal(answer.status, 200, `${path} answers ${answer.status}`);
    assert.match(answer.headers.get("content-type"), /^image\//, `${path} is a picture`);
    pictures.set(path, await sharp(Buffer.from(await answer.arrayBuffer())).metadata());
  }
  return pictures.get(path);
}

// ---------------------------------------------------------------- the page as a file, without any script

const still = await open({ javaScriptEnabled: false });

await check("Without JavaScript the whole story can be read", async () => {
  const { page } = still;
  assert.deepEqual(await page.locator("h1").allInnerTexts(), [name]);
  assert.ok(await page.locator("h1").isVisible());
  assert.ok(await page.locator("#world .poster img").isVisible(), "the picture of the island is shown");
  assert.ok(await page.getByRole("link", { name: "Read it instead" }).isVisible());
  for (const { id, title, text, numbers, photos: own, links: ways } of story.slice(1)) {
    const part = page.locator(`#story #${id}`), words = await part.innerText();
    assert.ok(words.includes(title) && words.includes(text), `${id}: title and text`);
    if (!own.length && numbers.length > 1) for (const { value, label } of numbers) assert.ok(words.includes(value) && words.includes(label), `${id}: ${value}`);
    for (const { label, href } of ways) assert.equal(await part.getByRole("link", { name: label, exact: true }).getAttribute("href"), href);
  }
});

await check("Every photo is a real picture with its size, a description and a visible caption", async () => {
  const { page } = still;
  await loadPhotos(page);
  for (const { src, alt, width, height, caption } of photos) {
    const figure = page.locator("#story figure").filter({ has: page.locator(`img[src="${src}"]`) });
    assert.equal(await figure.count(), 1, `${src} stands in the article once`);
    const image = figure.locator("img");
    assert.deepEqual(await image.evaluate(({ alt, width, height, naturalWidth }) => [alt, naturalWidth > 0, width > 0 && height > 0]), [alt, true, true], src);
    assert.equal(await image.getAttribute("width"), String(width));
    assert.equal(await image.getAttribute("height"), String(height));
    assert.ok(alt.length > 20 && alt.length < 200, `${src}: length of the description`);
    assert.ok(await figure.getByText(caption, { exact: true }).isVisible(), `${src}: caption`);
  }
});

const html = await (await fetch(base)).text();
const meta = await still.page.evaluate(() => Object.fromEntries([...document.querySelectorAll("meta[name], meta[property]")].map(tag => [tag.name || tag.getAttribute("property"), tag.content])));

await check("Title, description and link previews are complete", async () => {
  const title = await still.page.title();
  assert.ok(title.includes(name) && title.length <= 60, title);
  assert.ok(meta.description.includes(name) && meta.description.length <= 160, `${meta.description.length} letters`);
  assert.match(meta.robots, /index, follow.*max-image-preview:large/);
  assert.equal(await still.page.locator('link[rel="canonical"]').getAttribute("href"), `${site}/`);
  assert.equal(await still.page.locator("html").getAttribute("lang"), "en");
  for (const kind of ["og", "twitter"]) assert.ok(meta[`${kind}:title`] && meta[`${kind}:description`] && meta[`${kind}:image`].startsWith(site) && meta[`${kind}:image:alt`], kind);
  const { width, height } = await picture(meta["og:image"]);
  assert.deepEqual([width, height], [+meta["og:image:width"], +meta["og:image:height"]]);
});

await check("The structured data is sound and says what the page says", async () => {
  const { "@graph": graph } = JSON.parse(await still.page.locator('script[type="application/ld+json"]').textContent());
  const all = [], known = new Set();
  (function walk(value) {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") { all.push(value); Object.values(value).forEach(walk); }
    else assert.ok(value !== null && value !== "", "no empty values");
  })(graph);
  for (const item of all) if (item["@type"] && item["@id"]) { assert.ok(!known.has(item["@id"]), `${item["@id"]} is described once`); known.add(item["@id"]); }
  for (const item of all) if (!item["@type"]) assert.ok(known.has(item["@id"]), `${item["@id"]} is described`);

  const [person, profile] = ["Person", "ProfilePage"].map(type => graph.find(item => item["@type"] === type));
  assert.equal(person.name, name);
  assert.equal(profile.mainEntity["@id"], person["@id"]);
  assert.equal(profile.description, meta.description);
  assert.ok(!Number.isNaN(Date.parse(profile.dateModified)));
  const outside = await still.page.locator("footer nav a").evaluateAll(all => all.map(link => link.href));
  assert.deepEqual(person.sameAs.map(address => new URL(address).href), outside);
  assert.equal(person.image.length, portraits.length);

  const described = all.filter(item => item["@type"] === "ImageObject");
  assert.equal(described.length, photos.length + portraits.length);
  for (const { contentUrl, width, height, caption } of described) {
    const file = await picture(contentUrl);
    assert.deepEqual([width, height], [file.width, file.height], contentUrl);
    const own = [...photos, ...portraits].find(({ src }) => site + src === contentUrl);
    assert.equal(caption, own.alt);
  }
});

await check("Every address of a picture answers, in the size it promises and without camera data", async () => {
  const sets = [...html.matchAll(/srcset="([^"]+)"/g)].flatMap(([, set]) => set.split(", ").map(part => part.split(" ")));
  const plain = [...html.matchAll(/<(?:img|a)[^>]* (?:src|href)="(\/[^"]+\.(?:webp|jpg|png|svg))"/g)].map(([, address]) => [address]);
  assert.ok(sets.length > 60 && plain.length > photos.length, "found them");
  for (const [address, promised] of [...sets, ...plain, ["/favicon.svg"], ["/favicon.png"], ["/apple-touch-icon.png"]]) {
    const { width, exif, xmp, iptc } = await picture(address);
    if (promised) assert.equal(`${width}w`, promised, address);
    assert.ok(!exif && !xmp && !iptc, `${address} carries no camera data`);
  }
});

await check("The sitemap lists every photo, and robots.txt names the sitemap", async () => {
  const map = await (await fetch(`${base}/sitemap.xml`)).text(), listed = [...map.matchAll(/<image:loc>([^<]+)</g)].map(([, address]) => address);
  for (const { src } of [...photos, ...portraits]) assert.ok(listed.includes(site + src), src);
  for (const address of listed) await picture(address);
  assert.equal(new Set(listed).size, listed.length);
  assert.ok(map.includes(`<loc>${site}/</loc>`));
  const robots = await (await fetch(`${base}/robots.txt`)).text();
  assert.ok(robots.includes(`Sitemap: ${site}/sitemap.xml`) && !robots.includes("Disallow"));
});

await check("Old addresses of photos lead to the new ones", async () => {
  for (const { source } of rules.redirects) {
    const answer = await fetch(base + source.replace("(.*)", "B2kQ-x9_Z1abc2.webp"));
    assert.ok(answer.redirected && answer.status === 200 && answer.headers.get("content-type").startsWith("image/"), source);
  }
});

await still.close();

// ---------------------------------------------------------------- the page with a keyboard, and as a screen reader hears it

await check("Headings, landmarks and names make sense to a screen reader", async () => {
  const { page, close } = await open();
  const levels = await page.locator("main :is(h1, h2, h3), footer h2").evaluateAll(all => all.filter(title => title.checkVisibility()).map(title => +title.tagName[1]));
  assert.equal(levels.filter(level => level === 1).length, 1);
  levels.reduce((before, level) => { assert.ok(level <= before + 1, `h${before} is followed by h${level}`); return level; }, 0);
  assert.equal(await page.getByRole("main").count(), 1);
  assert.equal(await page.getByRole("contentinfo").count(), 1);
  const silent = await page.locator("a, button, img, dialog, nav, section").evaluateAll(all => all.filter(part => part.checkVisibility() && !part.closest("[aria-hidden]")).filter(part => {
    const label = part.getAttribute("aria-labelledby");
    return !(part.getAttribute("aria-label") || (label && document.getElementById(label)?.textContent) || part.getAttribute("alt") || part.textContent.trim() || part.querySelector("img[alt]"));
  }).map(part => part.outerHTML.slice(0, 120)));
  assert.deepEqual(silent, []);
  const double = await page.evaluate(() => [...document.querySelectorAll("[id]")].map(part => part.id).filter((id, i, all) => all.indexOf(id) !== i));
  assert.deepEqual(double, []);
  await close();
});

await check("Words stand out from the paper", async () => {
  const { page, close } = await open();
  const pale = await page.locator(".reading, .site-end").evaluateAll(parts => {
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const read = color => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data]; };
    const light = ([r, g, b]) => [r, g, b].map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const behind = part => { for (let at = part; at; at = at.parentElement) { const color = read(getComputedStyle(at).backgroundColor); if (color[3] > 250) return color; } };
    return parts.flatMap(part => [...part.querySelectorAll("*")]).filter(part => part.checkVisibility() && !part.closest("svg") && [...part.childNodes].some(node => node.nodeType === 3 && node.data.trim())).map(part => {
      const style = getComputedStyle(part), [a, b] = [light(read(style.color)), light(behind(part))], contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return contrast < (parseFloat(style.fontSize) >= 24 ? 3 : 4.5) ? `${contrast.toFixed(2)}: ${part.textContent.trim().slice(0, 40)}` : null;
    }).filter(Boolean);
  });
  assert.deepEqual(pale, []);
  await close();
});

await check("The keyboard reaches the story and the photos", async () => {
  const { page, close } = await open();
  const focused = selector => page.locator(selector).first().evaluate(part => part === document.activeElement);
  await page.keyboard.press("Tab");
  assert.ok(await focused(".to-story"), "the first stop is the way to the story");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => scrollY > innerHeight / 2);
  await page.keyboard.press("Tab");
  assert.ok(await focused(".to-island"), "then comes the way back");

  const second = page.locator("#story a[data-photo]").nth(1), album = page.locator("#album");
  await second.focus();
  await page.keyboard.press("Enter");
  assert.ok(await album.isVisible());
  const inTheMiddle = () => album.locator("li").evaluateAll(all => all.findIndex(print => { const { left, right } = print.getBoundingClientRect(); return left < innerWidth / 2 && right > innerWidth / 2; }));
  assert.equal(await inTheMiddle(), 1);
  assert.equal(await album.locator("li p").nth(1).innerText(), photos[1].caption);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(100);
  assert.equal(await inTheMiddle(), 2);
  for (let i = 0; i < 6; i++) { await page.keyboard.press("Tab"); assert.ok(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest("#album")), "the focus stays with the photos"); }
  await page.keyboard.press("Escape");
  assert.ok(!(await album.isVisible()));
  assert.ok(await second.evaluate(link => link === document.activeElement), "the focus is back where it was");
  await close();
});

// ---------------------------------------------------------------- the page in windows of all sizes

for (const [width, height] of [[360, 740], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1600, 1000]]) {
  await check(`Nothing is wider than a window of ${width} pixels, and nothing jumps`, async () => {
    const { page, close } = await open({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, prepare: () => {
      window.jumps = 0;
      new PerformanceObserver(list => { for (const { value, hadRecentInput } of list.getEntries()) if (!hadRecentInput) window.jumps += value; }).observe({ type: "layout-shift", buffered: true });
    } });
    for (let y = 0; y < await page.evaluate(() => document.documentElement.scrollHeight); y += height * 0.8) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(30); }
    const outside = await page.evaluate(() => {
      const edge = document.documentElement.clientWidth;
      const cut = [...document.querySelectorAll(".reading :is(h2, h3, p, a, dt, dd, figcaption), .site-end *")].filter(part => part.checkVisibility() && !part.closest(".sr-only, svg")).filter(part => part.getBoundingClientRect().right > edge + 1);
      return { page: document.documentElement.scrollWidth - edge, cut: cut.map(part => part.textContent.trim().slice(0, 30)), jumps: window.jumps };
    });
    assert.deepEqual({ page: outside.page, cut: outside.cut }, { page: 0, cut: [] });
    assert.ok(outside.jumps < 0.05, `layout shift ${outside.jumps.toFixed(3)}`);
    if (process.env.QA_OUTPUT) {
      await mkdir(process.env.QA_OUTPUT, { recursive: true });
      await loadPhotos(page);
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: join(process.env.QA_OUTPUT, `page-${width}.png`), fullPage: true });
    }
    await close();
  });
}

await check("The island never gets absurdly tall, however tall the window is", async () => {
  const { page, close } = await open({ viewport: { width: 1024, height: 12000 } });
  const { height } = await page.locator("#world").boundingBox();
  assert.ok(height <= 1434, `${height} pixels`);
  await close();
});

// ---------------------------------------------------------------- the island and the page together

const files = requests => requests.filter(path => path.startsWith("/world/"));

await check("Visitors who prefer less motion get the island only when they ask for it", async () => {
  const { page, requests, problems, close } = await open();
  await page.waitForTimeout(2500);
  assert.equal(await page.locator("#world").getAttribute("data-state"), "ask");
  assert.deepEqual(files(requests), []);
  assert.ok(await page.getByRole("button", { name: "Drive", exact: true }).isVisible());
  assert.deepEqual(problems, []);
  await close();
});

await check("Whoever comes for the story does not download the island", async () => {
  const { page, requests, problems, close } = await open({ path: "/#finland", reducedMotion: "no-preference" });
  await page.waitForTimeout(2500);
  assert.deepEqual(files(requests), []);
  assert.deepEqual(problems, []);
  await close();
});

await check("Where the island cannot run, its picture and the way to the story remain", async () => {
  const { page, requests, problems, close } = await open({ reducedMotion: "no-preference", prepare: () => { delete window.WebGL2RenderingContext; } });
  await page.waitForTimeout(500);
  assert.equal(await page.locator("#world").getAttribute("data-state"), "off");
  assert.ok(await page.locator("#world .poster img").isVisible());
  assert.ok(await page.getByRole("link", { name: "Read it instead" }).isVisible());
  assert.deepEqual(files(requests), []);
  assert.deepEqual(problems, []);
  await close();
});

await check("While somebody drives, the page stands still, and a link into the story ends the drive", async () => {
  const { page, close } = await open();
  await page.evaluate(() => { scrollTo(0, 300); document.documentElement.classList.add("driving"); });
  await page.waitForTimeout(100);
  await page.mouse.move(640, 450);
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => scrollY), 0);
  await page.getByRole("link", { name: "Read it instead" }).first().evaluate(link => link.click());
  await page.waitForFunction(() => scrollY > innerHeight / 2);
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains("driving")), false);
  await close();
});

await check("Each visit is counted once, with its time on the page", async () => {
  hits.length = 0;
  const { page, close } = await open();
  await page.waitForTimeout(1500);
  await page.goto("about:blank");
  await page.waitForTimeout(300);
  const [visit, ...later] = hits;
  assert.match(visit.id, /^[A-Za-z0-9-]{8,64}$/);
  assert.equal(visit.path, "/");
  assert.ok(later.length > 0 && later.every(({ id, duration }) => id === visit.id && duration >= 1000));
  await close();
});

await browser.close();
server.close();
console.log(failed ? `\n${failed} checks failed` : "\nEverything is in order");
process.exitCode = failed ? 1 : 0;
