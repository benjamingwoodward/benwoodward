// Checks the finished homepage the way readers, search engines and screen readers meet it, and the page for wrong addresses.
//   npm run build && npm run test:page
// CHROMIUM_PATH selects an installed Chromium. QA_OUTPUT is where the screenshots go, if set.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";
import sharp from "sharp";
import { share, views } from "../src/data/poster.ts";
import { name, photos, portraits, story } from "../src/data/story.ts";
import { get, leadsNowhere, makeChecks, openWindow, redirects, serveSite, within } from "./testing.mjs";

const site = "https://benwoodward.bio";
const hits = [];
const { address: base, stop } = await serveSite(async (request, response, pathname) => {
  if (pathname === "/api/hit") {
    let body = "";
    for await (const part of request) body += part;
    hits.push(JSON.parse(body));
    return response.writeHead(204).end();
  }
  // The script that counts visitors for Vercel only exists over there.
  if (pathname.startsWith("/_vercel/")) return response.writeHead(200, { "Content-Type": "text/javascript" }).end();
  await leadsNowhere(response);
});

const { check, finish } = makeChecks();
// The test never leaves this computer: every other address goes to a proxy that is not there. Local addresses need none.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--proxy-server=http://127.0.0.1:9"] });

/** Opens the homepage in a fresh browser. Most checks ask for less motion, so that the island waits until somebody starts it. */
async function open({ path = "/", prepare, ...options } = {}) {
  const context = await openWindow(browser, { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...options });
  if (prepare) await context.addInitScript(prepare);
  const page = await context.newPage(), problems = [], requests = [];
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  await page.goto(base + path, { waitUntil: "load" });
  return { page, problems, requests, close: () => context.close() };
}
/** Whether the picture of the island can really be seen: the middle of the first screen looks different without it. */
async function showsPoster(page) {
  await within("Loading the picture of the island", page.locator("#world .poster img").evaluate(image => image.decode()));
  const look = () => page.screenshot({ clip: { x: 400, y: 200, width: 480, height: 240 }, animations: "disabled" });
  const poster = page.locator("#world .poster"), before = await look();
  await poster.evaluate(element => element.style.setProperty("visibility", "hidden", "important"));
  const after = await look();
  await poster.evaluate(element => element.removeAttribute("style"));
  return !before.equals(after);
}
/** The link under the last picture, onto the road. */
const wayBack = page => page.getByRole("link", { name: "Drive the road yourself" });
const loadPhotos = page => within("Loading the photos", page.locator("#story img").evaluateAll(images => Promise.all(images.map(image => { image.loading = "eager"; return image.decode(); }))));

/** An address on the site, its type and the size of the picture behind it. */
const pictures = new Map();
async function picture(address) {
  const path = address.replace(site, "");
  if (!pictures.has(path)) {
    const answer = await get(base + path);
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
  assert.ok(await showsPoster(page), "the picture of the island is shown");
  assert.ok(await page.getByRole("link", { name: "Read it instead" }).isVisible());
  for (const { id, title, text, numbers, links: ways } of story.slice(1)) {
    const part = page.locator(`#story #${id}`), words = await part.innerText();
    assert.ok(words.includes(title) && words.includes(text), `${id}: title and text`);
    if (numbers.length > 1) for (const { value, label } of numbers) assert.ok(words.includes(value) && words.includes(label), `${id}: ${value}`);
    for (const { label, href } of ways) assert.equal(await part.getByRole("link", { name: label, exact: true }).getAttribute("href"), href);
  }
  assert.ok(!(await wayBack(page).isVisible()), "no link promises a drive");
});

await check("On paper the story has a name above it, dark letters on white, and links with their addresses", async () => {
  const { page } = still;
  await page.emulateMedia({ media: "print" });
  const paper = await page.evaluate(() => {
    const look = (selector, part) => getComputedStyle(document.querySelector(selector), part);
    return { name: look(".intro", "::before").content, island: look("#world").display, blue: look(".plan").backgroundColor, address: look(".onward a", "::after").content };
  });
  await page.emulateMedia({ media: null });
  assert.deepEqual(paper, { name: `"${name}"`, island: "none", blue: "rgba(0, 0, 0, 0)", address: `"${story.find(({ links }) => links.length).links[0].href}"` });
});

await check("Every photo is a real picture with its size, a description and a visible caption", async () => {
  const { page } = still;
  assert.equal(await page.locator('#story img:not([loading="lazy"])').count(), 0, "the photos wait until somebody gets there");
  await loadPhotos(page);
  for (const { src, alt, width, height, caption } of [...photos, ...views]) {
    const figure = page.locator("#story figure").filter({ has: page.locator(`img[src="${src}"]`) });
    assert.equal(await figure.count(), 1, `${src} stands in the article once`);
    const image = figure.locator("img");
    assert.deepEqual(await image.evaluate(({ alt, width, height, naturalWidth }) => [alt, naturalWidth > 0, width > 0 && height > 0]), [alt, true, true], src);
    assert.equal(await image.getAttribute("width"), String(width));
    assert.equal(await image.getAttribute("height"), String(height));
    assert.ok(alt.length > 20 && alt.length < 250, `${src}: length of the description`);
    assert.ok(await figure.getByText(caption, { exact: true }).isVisible(), `${src}: caption`);
  }
});

const html = await (await get(base)).text();
const meta = await still.page.evaluate(() => Object.fromEntries([...document.querySelectorAll("meta[name], meta[property]")].map(tag => [tag.name || tag.getAttribute("property"), tag.content])));

await check("Title, description and link previews are complete", async () => {
  const title = await still.page.title();
  assert.ok(title.includes(name) && title.length <= 60, title);
  assert.ok(meta.description.includes(name) && meta.description.length <= 160, `${meta.description.length} letters`);
  assert.match(meta.robots, /index, follow.*max-image-preview:large/);
  assert.equal(await still.page.locator('link[rel="canonical"]').getAttribute("href"), `${site}/`);
  assert.equal(await still.page.locator("html").getAttribute("lang"), "en");
  for (const kind of ["og", "twitter"]) assert.ok(meta[`${kind}:title`] && meta[`${kind}:description`] && meta[`${kind}:image`].startsWith(site) && meta[`${kind}:image:alt`], kind);
  const { width, height, format, size } = await picture(meta["og:image"]);
  assert.deepEqual([width, height], [+meta["og:image:width"], +meta["og:image:height"]]);
  assert.deepEqual([meta["og:image"], format], [site + share.src, "jpeg"]);
  assert.ok(size < 250_000, `the card has ${size} bytes`);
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
  const shown = [...photos, ...portraits, ...views];
  assert.equal(described.length, shown.length);
  for (const { contentUrl, width, height, caption } of described) {
    const file = await picture(contentUrl);
    assert.deepEqual([width, height], [file.width, file.height], contentUrl);
    const own = shown.find(({ src }) => site + src === contentUrl);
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

await check("The sitemap lists every picture, and robots.txt names the sitemap", async () => {
  const map = await (await get(`${base}/sitemap.xml`)).text(), listed = [...map.matchAll(/<image:loc>([^<]+)</g)].map(([, address]) => address);
  for (const { src } of [...photos, ...portraits, ...views]) assert.ok(listed.includes(site + src), src);
  for (const address of listed) await picture(address);
  assert.equal(new Set(listed).size, listed.length);
  assert.ok(map.includes(`<loc>${site}/</loc>`));
  const robots = await (await get(`${base}/robots.txt`)).text();
  assert.ok(robots.includes(`Sitemap: ${site}/sitemap.xml`) && !robots.includes("Disallow"));
});

/** Rules inside other rules. A browser that does not know them would drop half of the layout. */
function nestedRules(css) {
  const open = [], nested = [];
  for (const [piece] of css.replace(/\/\*[^]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "").matchAll(/[^{};]*[{};]/g)) {
    if (piece.endsWith("}")) open.pop();
    if (!piece.endsWith("{")) continue;
    if (open.some(rule => !rule.startsWith("@"))) nested.push(piece);
    open.push(piece.trim());
  }
  return nested;
}

await check("The styles also work in browsers that do not know nested rules", async () => {
  const sheets = await Promise.all([...html.matchAll(/<link [^>]*href="([^"]+\.css)"/g)].map(async ([, address]) => (await get(base + address)).text()));
  const styles = [...sheets, ...[...html.matchAll(/<style[^>]*>([^]*?)<\/style>/g)].map(([, text]) => text)];
  assert.ok(styles.join("").length > 10_000, "found the styles");
  assert.deepEqual(styles.flatMap(nestedRules).slice(0, 5), []);
});

await check("Old addresses of photos lead to the new ones", async () => {
  for (const { source, destination } of redirects) {
    const answer = await get(base + source.replace("(.*)", "B2kQ-x9_Z1abc2.webp"));
    assert.ok(answer.redirected && answer.status === 200 && answer.headers.get("content-type").startsWith(destination === "/" ? "text/html" : "image/"), source);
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
  assert.ok(await focused("#story a"), "then come the chapters");
  await page.locator(".to-island").focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => scrollY < 10);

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

for (const [width, height] of [[360, 740], [390, 844], [568, 320], [667, 375], [768, 1024], [1024, 768], [1440, 900], [1600, 1000]]) {
  await check(`In a window of ${width} pixels nothing is too wide, nothing jumps, and every photo comes in the right size`, async () => {
    const { page, close } = await open({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, prepare: () => {
      window.jumps = 0;
      new PerformanceObserver(list => { for (const { value, hadRecentInput } of list.getEntries()) if (!hadRecentInput) window.jumps += value; }).observe({ type: "layout-shift", buffered: true });
    } });
    for (let y = 0; y < await page.evaluate(() => document.documentElement.scrollHeight); y += height * 0.8) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(30); }
    const outside = await page.evaluate(() => {
      const edge = document.documentElement.clientWidth;
      const parts = [...document.querySelectorAll(".reading :is(h2, h3, p, a, dt, dd, figcaption, img, svg, canvas), .site-end :not(canvas)")].filter(part => part.checkVisibility() && !part.closest(".sr-only") && !part.parentElement.closest("svg"));
      const cut = parts.filter(part => part.getBoundingClientRect().right > edge + 1).map(part => part.textContent.trim().slice(0, 30) || `${part.tagName} in ${part.closest("[id]")?.id}`);
      return { page: document.documentElement.scrollWidth - edge, cut, jumps: window.jumps };
    });
    assert.deepEqual({ page: outside.page, cut: outside.cut }, { page: 0, cut: [] });
    assert.ok(outside.jumps < 0.05, `layout shift ${outside.jumps.toFixed(3)}`);
    await loadPhotos(page);
    // The browser chooses a file before it knows the layout, by what "sizes" promises. It then counts the width of the picture from that promise.
    const wrongSizes = await page.locator("#story img").evaluateAll(images => images.map(image => {
      const { width, height } = image.getBoundingClientRect(), shape = image.getAttribute("width") / image.getAttribute("height");
      const shown = getComputedStyle(image).objectFit === "cover" ? Math.max(width, height * shape) : width;
      return `${image.getAttribute("src")} is ${Math.round(shown)} wide, "sizes" says ${image.naturalWidth}` + (Math.abs(image.naturalWidth - shown) > Math.max(12, shown * 0.12) ? "" : " (fine)");
    }).filter(line => !line.endsWith("(fine)")));
    assert.deepEqual(wrongSizes, []);
    if (process.env.QA_OUTPUT) {
      await mkdir(process.env.QA_OUTPUT, { recursive: true });
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: join(process.env.QA_OUTPUT, `page-${width}.png`), fullPage: true });
    }
    await close();
  });
}

await check("The page cannot be pushed sideways, however wide the window is and also in browsers without overflow: clip", async () => {
  const { page, close } = await open(), tooWide = [];
  const measure = async browser => {
    for (let width = 320; width <= 1600; width += 16) {
      await page.setViewportSize({ width, height: 800 });
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) tooWide.push(`${browser}: ${width}`);
    }
  };
  await measure("new");
  await page.route(/\/$|\.css$/, async route => {
    const answer = await route.fetch();
    await route.fulfill({ response: answer, body: (await answer.text()).replace(/(overflow(?:-[xy])?: ?)clip/g, "$1unknown") });
  });
  await page.reload({ waitUntil: "load" });
  await measure("old");
  assert.deepEqual(tooWide, []);
  await close();
});

await check("The bar over the story is closed, or open wide enough for the story to pass", async () => {
  const { page, close } = await open();
  for (const width of [320, 360, 390, 430, 460, 461, 600, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const { gap, closed } = await page.locator(".story-bar").evaluate(bar => {
      const [left, right] = [...bar.children].map(tab => tab.getBoundingClientRect()), { width, height } = bar.getBoundingClientRect();
      return { gap: right.left - left.right, closed: getComputedStyle(bar).backgroundColor === getComputedStyle(bar.firstElementChild).backgroundColor && width === document.documentElement.clientWidth && height === left.height };
    });
    assert.ok(gap >= 0 && (closed || gap >= 80), `at ${width} pixels there is a gap of ${Math.round(gap)}`);
  }
  await close();
});

await check("The island never gets absurdly tall, however tall the window is", async () => {
  const { page, close } = await open({ viewport: { width: 1024, height: 12000 } });
  const { height } = await page.locator("#world").boundingBox();
  assert.ok(height <= 1434, `${height} pixels`);
  await close();
});

// ---------------------------------------------------------------- the island and the page together

const files = requests => requests.filter(path => path.startsWith("/world/"));

/** Scripts of the island, as the build names them. */
const scripts = /\/_astro\/(main|three)[^/]*\.js$/;

await check("Visitors who prefer less motion, save data or have a slow connection get the island only when they ask for it", async () => {
  const on = connection => ({ reducedMotion: "no-preference", prepare: `Object.defineProperty(navigator, "connection", { value: ${JSON.stringify(connection)} })` });
  for (const visitor of [{}, on({ effectiveType: "2g" }), on({ effectiveType: "4g", saveData: true }), on({ effectiveType: "3g" })]) {
    const { page, requests, problems, close } = await open(visitor);
    await page.waitForTimeout(2500);
    assert.equal(await page.locator("#world").getAttribute("data-state"), "ask");
    assert.deepEqual(files(requests), []);
    // On a slow connection the scripts come in the meantime, so that the drive begins sooner after the click.
    assert.equal(requests.some(path => scripts.test(path)), !!visitor.prepare?.includes("3g"));
    assert.ok(await page.getByRole("button", { name: "Drive", exact: true }).isVisible());
    assert.deepEqual(problems, []);
    await close();
  }
});

await check("A press that is faster than the scripts still starts the island, and nothing moves when it begins", async () => {
  const context = await openWindow(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await context.newPage(), held = [];
  let early = true;
  await page.route(/\.js$/, route => { if (early) held.push(route); else if (!scripts.test(route.request().url())) route.continue(); });
  await page.goto(base, { waitUntil: "commit" });
  await page.getByRole("button", { name: "Drive", exact: true }).tap();
  assert.equal(await page.locator("#world .hud").getAttribute("data-wish"), "drive");
  assert.ok(held.length, "the scripts have not arrived yet");
  const places = () => page.evaluate(() => [...document.querySelectorAll("h1, .opening button, .opening a")].map(element => { const { x, y } = element.getBoundingClientRect(); return [element.textContent.trim(), x, y]; }));
  const before = await places();
  early = false;
  for (const route of held) route.continue();
  await page.waitForFunction(() => document.querySelector("#world").dataset.state === "loading");
  assert.deepEqual(await places(), before);
  await context.close();
});

await check("After a page has ended on a phone while the island ran, the next one waits for a click, and after two of them the picture stays", async () => {
  const fallen = times => ({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "no-preference", prepare: `sessionStorage.setItem("island-falls", "${times}")` });
  const stateOf = page => page.locator("#world").getAttribute("data-state"), count = page => page.evaluate(() => sessionStorage.getItem("island-falls"));
  for (const [times, state] of [[1, "ask"], [2, "off"]]) {
    const { page, requests, close } = await open(fallen(times));
    await page.waitForTimeout(1500);
    assert.equal(await stateOf(page), state);
    assert.deepEqual(requests.filter(path => scripts.test(path) || path.startsWith("/world/")), []);
    if (state === "ask") {
      await page.route(scripts, () => {});             // never answered, so the island goes on loading
      await wayBack(page).click();
      await page.waitForFunction(() => document.querySelector("#world").dataset.state === "loading");
      assert.equal(await count(page), "2", "the next fall is counted in advance");
      await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pagehide")));
      assert.equal(await count(page), "1", "whoever leaves the usual way has not fallen");
    }
    await close();
  }
});

await check("What did not arrive is asked for again: photos when the connection is back, the island by itself", async () => {
  const { page, close } = await open(), asked = {};
  let broken = true;
  await page.route("**/world/**", route => route.abort());
  await page.route("**/photos/**", route => broken ? route.abort() : route.continue());
  await page.route(scripts, route => {
    const request = route.request(), tries = asked[request.url()] ??= [];
    return tries.push(request.resourceType()) === 1 ? route.abort() : route.continue();
  });
  await page.locator("#finland img").first().scrollIntoViewIfNeeded();
  await page.waitForFunction(() => { const { complete, naturalWidth } = document.querySelector("#finland img"); return complete && !naturalWidth; });
  broken = false;
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await page.waitForFunction(() => document.querySelector("#finland img").naturalWidth);
  await wayBack(page).click();
  await page.waitForFunction(() => document.querySelector("#world").dataset.state === "off");
  // The import comes only when both scripts are there, because Safari never forgets that one has failed.
  assert.deepEqual(Object.values(asked), [["fetch", "fetch", "script"], ["fetch", "fetch", "script"]]);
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
  assert.ok(await showsPoster(page), "the picture of the island is shown");
  assert.ok(await page.getByRole("link", { name: "Read it instead" }).isVisible());
  assert.deepEqual(files(requests), []);
  assert.deepEqual(problems, []);
  await close();
});

await check("The link under the last picture starts the drive, and is gone when the island cannot run", async () => {
  const { page, close } = await open();
  await page.route("**/world/**", route => route.abort());
  await page.evaluate(() => {
    const world = document.querySelector("#world");
    window.states = [];
    new MutationObserver(() => states.push(world.dataset.state)).observe(world, { attributeFilter: ["data-state"] });
  });
  await wayBack(page).click();
  await page.waitForFunction(() => states.includes("off") && scrollY < 10);
  assert.deepEqual(await page.evaluate(() => states), ["loading", "off"]);
  assert.equal(await page.locator("#world .hud").getAttribute("data-wish"), "drive");
  assert.ok(!(await wayBack(page).isVisible()));
  await close();
});

await check("While somebody drives, the page stands still, a link into the story ends the drive, and the back button jumps", async () => {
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
  await page.waitForFunction(() => window.before === (window.before = scrollY), null, { polling: 300 });
  const places = await page.evaluate(() => new Promise(done => {
    const places = [];
    addEventListener("scroll", () => places.push(Math.round(scrollY)));
    history.back();
    setTimeout(() => done(places), 800);
  }));
  assert.deepEqual(places, [0], "Places on the way back");
  await close();
});

await check("A link to another site opens a new tab, but the browsers inside apps stay in the one they have", async () => {
  const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
  for (const [browserName, tabs] of [["Version/18.1 Mobile/15E148 Safari/604.1", 2], ["Mobile/15E148 [LinkedInApp]/9.30.1", 1]]) {
    const { page, close } = await open({ userAgent: `${phone} ${browserName}` }), context = page.context();
    await context.route(address => !address.href.startsWith(base), route => route.fulfill({ contentType: "text/html", body: "<title>Another site</title>" }));
    await page.getByRole("contentinfo").getByRole("link", { name: "LinkedIn" }).click();
    await within("The other site", (async () => { while (!context.pages().some(tab => tab.url().includes("linkedin.com"))) await page.waitForTimeout(50); })());
    assert.equal(context.pages().length, tabs, browserName);
    await close();
  }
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

// ---------------------------------------------------------------- a wrong address

await check("A wrong address gets a small page that shows the way back, in windows of all sizes", async () => {
  const path = "/a/road/that/nobody/built", answer = await get(base + path), lost = await answer.text();
  assert.equal(answer.status, 404);
  assert.match(lost, /<meta name="robots" content="noindex"/);
  const scripts = [...lost.matchAll(/<script[^>]*>[^]*?<\/script>/g)].map(([script]) => script);
  assert.ok(scripts.length > 0 && scripts.every(script => html.includes(script)), "it counts the visit just like the homepage, and has no other script");

  const { page, requests, close } = await open({ path });
  assert.ok((await page.title()).includes(name));
  assert.equal(await page.locator("h1").count(), 1);
  const links = page.locator("a");
  assert.deepEqual(await links.evaluateAll(all => all.map(link => [link.textContent, link.getAttribute("href")])), [["Back to the island", "/"], ["Read the story", "/#story"]]);
  for (const link of await links.all()) {
    await page.keyboard.press("Tab");
    assert.ok(await link.evaluate(link => link === document.activeElement && getComputedStyle(link).outlineStyle === "solid"), "the keyboard reaches both links, and one can see it");
  }
  for (const [width, height] of [[360, 640], [390, 844], [740, 360], [768, 1024], [1024, 768], [1440, 900], [2560, 1440]]) {
    await page.setViewportSize({ width, height });
    const outside = await page.locator("h1, a, .car").evaluateAll(parts => parts.filter(part => { const { left, top, right, bottom } = part.getBoundingClientRect(); return left < 0 || top < 0 || right > innerWidth || bottom > innerHeight; }).map(part => part.textContent.trim() || "the car"));
    assert.deepEqual([outside, await page.evaluate(() => document.documentElement.scrollWidth)], [[], width], `at ${width} x ${height}`);
    if (process.env.QA_OUTPUT) await page.screenshot({ path: join(process.env.QA_OUTPUT, `lost-${width}.png`), animations: "disabled" });
  }
  let sent = 0;
  for (const file of new Set(requests)) if (!/^\/(_vercel|api)\//.test(file)) sent += gzipSync(await (await get(base + file)).arrayBuffer()).length;
  assert.ok(sent < 60_000, `the page and its files are ${sent} bytes`);
  await close();
});

await browser.close();
stop();
finish();
