// Checks the finished homepage the way readers, search engines and screen readers meet it, and the page for wrong addresses.
//   npm run build && npm run test:page
// CHROMIUM_PATH selects an installed Chromium. QA_OUTPUT is where the screenshots go, if set.
import assert from "node:assert/strict";
import { mkdir, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";
import sharp from "sharp";
import { card, views } from "../src/data/poster.ts";
import { currentRole } from "../src/data/profile.ts";
import { name, now, onPage, parts, photos, portraits, story, written as minute } from "../src/data/story.ts";
import { SHORTCUTS } from "../src/world/shortcuts.js";
import { get, leadsNowhere, makeChecks, openWindow, redirects, serveSite, within, wordsInSight } from "./testing.mjs";

const site = "https://www.benwoodward.bio";
const hits = [];
const { address: base, stop } = await serveSite(async (request, response, pathname) => {
  if (pathname === "/api/hit") {
    let body = "";
    try { for await (const part of request) body += part; } catch { return; }          // the window was closed before everything had arrived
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

/** Scripts of the island, as the build names them. */
const scripts = /\/_astro\/(main|three)[^/]*\.js$/;
/**
 * Opens the homepage in a fresh browser. Most checks ask for less motion, so that the island waits until somebody starts it.
 * `loads`: its scripts never arrive, so it goes on loading. `before` gets the empty browser.
 */
async function open({ path = "/", prepare, loads, before, ...options } = {}) {
  const context = await openWindow(browser, { viewport: { width: 1280, height: 900 }, reducedMotion: loads ? "no-preference" : "reduce", ...options });
  if (prepare) await context.addInitScript(prepare);
  if (loads) await context.route(scripts, () => {});
  if (before) await before(context);
  const page = await context.newPage(), problems = [], requests = [];
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  await page.goto(base + path, { waitUntil: "load" });
  return { page, problems, requests, close: () => context.close() };
}
/** The same with the story up. The address decides which side of the page that is. */
const openStory = options => open({ path: "/#story", ...options });
/** What can be seen of the page: "island", "story" or "island and story". One word of the other side is enough to count. */
const sides = page => page.evaluate(() => Object.entries({ island: "#world, #world *", story: ".reading, .reading *, footer, footer *" })
  .filter(([, parts]) => [...document.querySelectorAll(parts)].some(part => part.checkVisibility({ visibilityProperty: true }))).map(([side]) => side).join(" and "));
/** Waits until the page has turned over: the other side has faded away, the address is right, and a press counts again. */
const turned = (page, side, hash) => within(`Turning to the ${side}`, (async () => {
  const deaf = () => page.evaluate(() => performance.now() < document.querySelector("#world").deaf);
  while (await sides(page) !== side || new URL(page.url()).hash !== hash || await deaf()) await page.waitForTimeout(50);
})());
/** Whether the painting of the island (.poster) or the static blueprint (.plan) can really be seen: the middle of the first screen looks different without it. */
async function shows(page, picture) {
  const part = page.locator(`#world ${picture}`), image = part.locator("img");
  if (await image.count()) await within("Loading the picture of the island", image.evaluate(image => image.decode()));
  const look = () => page.screenshot({ clip: { x: 400, y: 200, width: 480, height: 240 }, animations: "disabled" }), before = await look();
  await part.evaluate(element => element.style.setProperty("visibility", "hidden", "important"));
  const after = await look();
  await part.evaluate(element => element.removeAttribute("style"));
  return !before.equals(after);
}
/** A text without the difference between a space, a fixed space and a new line. */
const oneLine = text => text.replace(/\s+/g, " ").trim();
/** Two kinds of browsers that cannot draw the island: one has never heard of WebGL 2, the other knows the word, but its 3D is switched off, like that of Google. */
const tooOld = () => { delete window.WebGL2RenderingContext; }, switchedOff = () => {
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return kind.startsWith("webgl") ? null : getContext.call(this, kind, ...more); };
};
/** Adds up in window.jumps how far the page jumps without a press before, the way Google counts it. */
const countJumps = () => {
  window.jumps = 0;
  new PerformanceObserver(list => { for (const { value, hadRecentInput } of list.getEntries()) if (!hadRecentInput) window.jumps += value; }).observe({ type: "layout-shift", buffered: true });
};
/** The button and the link of the first screen. */
const start = page => page.getByRole("button", { name: "Start the drive" }), readIt = page => page.locator(".opening > .word");
/** What somebody has asked the island for before it was there. */
const wish = page => page.locator("#world .hud").getAttribute("data-wish");
/** The link under the last picture, onto the road. */
const wayBack = page => page.getByRole("link", { name: "Drive the road yourself" });
/** The written page: everything that is not the island. */
const written = "#story, .story-bar, footer";
/** All its words, each measured at the place where it can be read worst. The window moves up from the end, so that a bar that hides on the way down is there. */
async function readAll(page) {
  const all = new Map(), { height } = page.viewportSize();
  for (let end = await page.evaluate(() => document.documentElement.scrollHeight); end > 0; end -= height * 0.8) {
    await page.evaluate(end => scrollTo(0, end - innerHeight), end);
    await page.waitForTimeout(50);
    for (const word of await wordsInSight(page, written)) if ((word.contrast ?? 99) < (all.get(word.id)?.contrast ?? 100)) all.set(word.id, word);
  }
  return [...all.values()];
}
/** How far the page is too wide for its window, and what lies partly outside of it. Only what can be seen counts: words, links and pictures, not the boxes around them. */
const cutOff = page => page.evaluate(() => {
  const edge = document.documentElement.clientWidth;
  const seen = part => part.matches("a, button, img, svg") || [...part.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
  const parts = [...document.querySelectorAll(":is(#story, .story-bar, footer) *")].filter(part => seen(part) && part.checkVisibility() && !part.closest(".sr-only") && !part.parentElement.closest("svg"));
  const cut = parts.filter(part => { const { left, right } = part.getBoundingClientRect(); return right > edge + 1 || left < -1; }).map(part => part.textContent.trim().slice(0, 30) || `${part.tagName} in ${part.closest("[id]")?.id}`);
  return { page: document.documentElement.scrollWidth - edge, cut };
});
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
  assert.equal(await sides(page), "island and story");
  assert.ok(await shows(page, ".drawing .plan"), "the blueprint is shown");
  assert.ok(await readIt(page).isVisible());
  for (const text of minute) assert.ok(oneLine(await page.locator("#story .intro").innerText()).includes(text.replace(/\[([^\]]+)\]\(#\w+\)/g, "$1")), text);
  for (const { name, ages, chapters } of parts) {
    const said = page.locator("#story > .act", { hasText: ages }), next = said.locator("xpath=following-sibling::section[1]");
    assert.ok(oneLine(await said.innerText()).includes(name) && await next.getAttribute("id") === chapters[0].id, `${name} stands above its first chapter`);
  }
  for (const { id, title, paragraphs, numbers, links: ways } of story) {
    const part = page.locator(`#story #${id}`), words = oneLine(await part.innerText()), text = paragraphs.join(" ");
    assert.ok(words.includes(title) && words.includes(text), `${id}: title and text in one piece`);
    for (const { value, label } of numbers) {
      assert.ok(words.includes(value), `${id}: ${value}`);
      if (words.includes(label)) continue;
      // A number may stand alone where the text beside it says the same. Then it is only there for the eye.
      assert.ok(text.includes(value.replace("+", "")), `${id}: what ${value} means`);
      assert.ok(await part.getByText(value, { exact: true }).evaluate(number => !!number.closest("[aria-hidden=true]")), `${id}: nobody hears ${value} without its meaning`);
    }
    for (const { label, href } of ways) assert.equal(await part.getByRole("link", { name: label, exact: true }).getAttribute("href"), href);
  }
  assert.equal(await page.locator('#story a[href^="#world"]:visible').count(), 0, "no link promises a drive");
});

await check("On paper the story has the name above it, dark letters on white, and links with their addresses", async () => {
  const { page, close } = await open({ viewport: { width: 720, height: 3000 }, javaScriptEnabled: false }), { href } = story.find(({ links }) => links.length).links[0];
  await page.emulateMedia({ media: "print" });
  await loadPhotos(page);
  const paper = await page.evaluate(href => {
    const bar = document.querySelector(".story-bar"), link = document.querySelector(`#story a[href="${href}"]`);
    const above = bar.checkVisibility() ? bar.innerText : getComputedStyle(document.querySelector("#story > *"), "::before").content;
    return { above, island: document.querySelector("#world").checkVisibility(), address: getComputedStyle(link, "::after").content };
  }, href);
  assert.ok(paper.above.includes(name), `above the story stands ${paper.above}`);
  assert.ok(!paper.island, "the island is not there");
  assert.ok(paper.address.includes(href), `behind the link stands ${paper.address}`);
  assert.deepEqual(await cutOff(page), { page: 0, cut: [] }, "nothing is wider than the paper");
  const words = await readAll(page), unread = words.filter(({ contrast, needed, paper }) => !(contrast >= needed && paper > 0.85));
  assert.ok(words.length > 60, `${words.length} pieces of text`);
  assert.deepEqual(unread.map(({ text, contrast, paper }) => `${text} (${contrast?.toFixed(1) ?? "covered"}, ${paper?.toFixed(2)})`), []);
  await close();

  const drawing = await open();
  await drawing.page.emulateMedia({ media: "print" });
  assert.equal(await sides(drawing.page), "story", "whoever prints while the island is up gets the story as well");
  await drawing.close();
});

await check("Every photo is a real picture with its size, a description and a visible caption", async () => {
  const { page } = still;
  assert.equal(await page.locator('#story img:not([loading="lazy"])').count(), 0, "the photos wait until somebody gets there");
  await loadPhotos(page);
  const shown = [portraits[1], ...onPage(photos), ...views];
  assert.equal(await page.locator("#story img").count(), shown.length);
  for (const { src, alt, width, height, caption } of shown) {
    const figure = page.locator("#story figure").filter({ has: page.locator(`img[src="${src}"]`) });
    assert.equal(await figure.count(), 1, `${src} stands in the article once`);
    const image = figure.locator("img");
    assert.deepEqual(await image.evaluate(({ alt, width, height, naturalWidth }) => [alt, naturalWidth > 0, width > 0 && height > 0]), [alt, true, true], src);
    assert.equal(await image.getAttribute("width"), String(width));
    assert.equal(await image.getAttribute("height"), String(height));
    assert.ok(alt.length > 20 && alt.length < 250, `${src}: length of the description`);
    assert.ok(await figure.getByText(caption, { exact: true }).isVisible(), `${src}: caption`);
    assert.equal(await figure.locator("a[data-photo]").getAttribute("href"), src, "a press shows all of it");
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
  assert.deepEqual([meta["og:image"], format], [site + card.src, "jpeg"]);
  assert.ok(size < 250_000, `the card has ${size} bytes`);
  assert.equal((await (await get(`${base}/site.webmanifest`)).json()).description, now, "the manifest says what the page says");
  for (const words of [now, meta.description, story.find(({ id }) => id === "city").paragraphs.join(" ")]) assert.ok(words.includes(currentRole.title), `"${words}" names the job`);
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
  assert.deepEqual(profile.image.map(image => image["@id"].split("#photo-")[1]).sort(), onPage(photos).map(({ id }) => id).sort(), "the profile shows photos, no paintings");
  for (const { id, title } of story) assert.ok(profile.hasPart.some(part => part.url === `${site}/#${id}` && part.name === title), `${id} is a part of the page`);

  const standsForPage = all.filter(item => item.representativeOfPage);
  assert.deepEqual(standsForPage.map(item => item["@id"]), [profile.primaryImageOfPage["@id"]]);
  assert.ok(await still.page.locator(`#story img[src="${standsForPage[0].contentUrl.replace(site, "")}"]`).isVisible(), "the picture that stands for the page is shown on it");

  const described = all.filter(item => item["@type"] === "ImageObject");
  const shown = [...portraits, ...onPage(photos), ...views];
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
  for (const { src } of [...portraits, ...onPage(photos), ...views]) assert.ok(listed.includes(site + src), src);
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

await check("No script needs a pattern that Safari only knows since 16.4: the whole script would fail there", async () => {
  const folder = new URL("../dist/client/_astro/", import.meta.url), files = (await readdir(folder)).filter(name => name.endsWith(".js"));
  assert.ok(files.length > 3);
  for (const name of files) assert.doesNotMatch(await readFile(new URL(name, folder), "utf8"), /\(\?<[=!]/, `${name} looks behind`);
});

await check("Old addresses of photos lead to the new ones", async () => {
  for (const { source, destination } of redirects.filter(({ destination }) => !destination.includes("#"))) {
    const answer = await get(base + source.replace(":size(.*)", "-800.webp").replace("(.*)", "B2kQ-x9_Z1abc2.webp"));
    assert.ok(answer.redirected && answer.status === 200 && answer.headers.get("content-type").startsWith(destination === "/" ? "text/html" : "image/"), source);
  }
});

await still.close();

// ---------------------------------------------------------------- the page with a keyboard, and as a screen reader hears it

await check("Headings, landmarks and names make sense to a screen reader", async () => {
  const everything = [["H1", name], ["H2", "How I got here"], ["H2", "The longer version"], ...story.map(({ title }) => ["H3", title]), ["H2", "Get in touch"]];
  for (const [what, options, expected] of [["on one page", { prepare: tooOld }, everything], ["the island", {}, everything.slice(0, 1)], ["the story", { path: "/#story" }, everything.slice(1)]]) {
    const { page, close } = await open(options);
    const outline = await page.locator("main :is(h1, h2, h3, h4), footer :is(h1, h2, h3, h4)").evaluateAll(all => all.filter(title => title.checkVisibility({ visibilityProperty: true })).map(title => `${title.tagName} ${title.textContent}`));
    assert.equal(outline.length, expected.length, `${what}:\n${outline.map(oneLine).join("\n")}`);
    for (const [i, [level, title]] of expected.entries()) assert.ok(outline[i].startsWith(level) && oneLine(outline[i]).includes(title), `${what}: ${oneLine(outline[i])} stands where ${level} ${title} should be`);
    const silent = await page.locator("a, button, img, dialog, nav, section").evaluateAll(all => all.filter(part => part.checkVisibility({ visibilityProperty: true }) && !part.closest("[aria-hidden]")).filter(part => {
      const label = part.getAttribute("aria-labelledby");
      return !(part.getAttribute("aria-label") || (label && document.getElementById(label)?.textContent) || part.getAttribute("alt") || part.textContent.trim() || part.querySelector("img[alt]"));
    }).map(part => part.outerHTML.slice(0, 120)));
    assert.deepEqual(silent, [], what);
    await close();
  }

  const { page, close } = await openStory();
  const contents = await page.locator("#story .contents a").evaluateAll(links => links.map(link => [link.hash.slice(1), link.firstElementChild.textContent]));
  assert.deepEqual(contents.map(([id, words]) => [id, oneLine(words)]), story.map(({ id, title }) => [id, title]), "The contents lead to the chapters");
  assert.equal(await page.getByRole("main").count(), 1);
  assert.equal(await page.getByRole("contentinfo").count(), 1);
  const double = await page.evaluate(() => [...document.querySelectorAll("[id]")].map(part => part.id).filter((id, i, all) => all.indexOf(id) !== i));
  assert.deepEqual(double, []);
  const nowhere = (await page.locator('a[href^="#"]').evaluateAll(links => links.map(link => link.hash.slice(1)).filter(id => !document.getElementById(id)))).filter(id => !Object.hasOwn(SHORTCUTS, id.replace("world/", "")));
  assert.deepEqual(nowhere, [], "Places on the page that are not there");
  await close();
});

for (const [device, options] of [["laptop", { viewport: { width: 1280, height: 1800 } }], ["small tablet", { viewport: { width: 744, height: 1700 } }], ["phone", { viewport: { width: 390, height: 1700 }, isMobile: true, hasTouch: true }]]) {
  await check(`On a ${device} all words of the page stand out from what is behind them, be it paper or a picture`, async () => {
    const { page, close } = await openStory(options);
    await loadPhotos(page);
    const words = await readAll(page);
    assert.ok(words.length > 60, `${words.length} pieces of text`);
    assert.deepEqual(words.filter(({ contrast }) => contrast === null).map(({ text }) => text), [], "Words that something else covers");
    assert.deepEqual(words.filter(({ contrast, needed }) => contrast < needed).map(({ text, contrast }) => `${contrast.toFixed(2)}: ${text}`), []);
    await close();
  });
}

await check("The portrait goes along beside the words, and never over the photos below them", async () => {
  for (const [width, height] of [[1280, 800], [744, 1000]]) {
    const { page, close } = await openStory({ viewport: { width, height } });
    const { over, along } = await page.evaluate(async () => {
      const portrait = document.querySelector("#story .intro figure"), photos = document.querySelector("#story .intro .photos"), top = parseFloat(getComputedStyle(portrait).top);
      let over = 0, along = 0;
      for (let y = 0; y < 2400; y += 60) {
        scrollTo(0, y); await new Promise(done => requestAnimationFrame(done));
        const { y: high, bottom } = portrait.getBoundingClientRect();
        over = Math.max(over, bottom - photos.getBoundingClientRect().top); if (Math.abs(high - top) < 1) along++;
      }
      return { over, along };
    });
    assert.ok(over <= 0, `${width}: ${Math.round(over)} pixels over the photos`); assert.ok(along > 5, `${width}: it goes along`);
    await close();
  }
});

await check("The keyboard reaches the story, the island again, and the photos", async () => {
  const { page, close } = await open();
  const focused = selector => page.locator(selector).first().evaluate(part => part === document.activeElement);
  await page.keyboard.press("Tab");
  assert.ok(await focused(".to-story"), "the first stop is the way to the story");
  await page.keyboard.press("Enter");
  await turned(page, "story", "#story");
  await page.keyboard.press("Tab");
  assert.ok(await focused("#story a"), "then come the chapters");
  await page.locator(".to-island").focus();
  await page.keyboard.press("Enter");
  await turned(page, "island", "#world");
  for (const next of [start(page), readIt(page)]) {
    await page.keyboard.press("Tab");
    assert.ok(await next.evaluate(part => part === document.activeElement), "the island begins with the button, and the way back to the story follows");
  }
  await page.keyboard.press("Enter");
  await turned(page, "story", "#story");

  const second = page.locator("#story a[data-photo]").nth(1), album = page.locator("#album");
  const caption = await page.locator("#story figure:has(a[data-photo]) figcaption").nth(1).innerText();
  await second.focus();
  await page.keyboard.press("Enter");
  assert.ok(await album.isVisible());
  const inTheMiddle = () => album.locator("li").evaluateAll(all => all.findIndex(print => { const { left, right } = print.getBoundingClientRect(); return left < innerWidth / 2 && right > innerWidth / 2; }));
  assert.equal(await inTheMiddle(), 1);
  assert.equal(await album.locator("li p").nth(1).innerText(), caption);
  await page.keyboard.press("ArrowRight");
  for (const wait of [100, 700]) {
    await page.waitForTimeout(wait);
    assert.equal(await inTheMiddle(), 2, "the next photo comes, and it stays");
  }
  for (let i = 0; i < 6; i++) { await page.keyboard.press("Tab"); assert.ok(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest("#album")), "the focus stays with the photos"); }
  await page.keyboard.press("Escape");
  assert.ok(!(await album.isVisible()));
  assert.ok(await second.evaluate(link => link === document.activeElement), "the focus is back where it was");

  await page.waitForFunction(() => !history.state);
  const where = () => page.evaluate(() => [location.href, Math.round(scrollY)]), before = await where();
  await page.keyboard.press("Enter");
  assert.ok(await album.isVisible());
  await page.goBack();
  assert.ok(!(await album.isVisible()), "the way back closes the photo");
  assert.deepEqual(await where(), before, "and the page stays where it was");
  await page.waitForFunction(link => link === document.activeElement, await second.elementHandle());
  await close();
});

// ---------------------------------------------------------------- the page in windows of all sizes

for (const [width, height] of [[360, 740], [390, 844], [568, 320], [667, 375], [768, 1024], [1024, 768], [1440, 900], [2560, 1440]]) {
  await check(`In a window of ${width} pixels nothing is too wide, nothing jumps, and every photo comes in the right size`, async () => {
    const { page, close } = await openStory({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, prepare: countJumps });
    for (let y = 0; y < await page.evaluate(() => document.documentElement.scrollHeight); y += height * 0.8) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(30); }
    assert.deepEqual(await cutOff(page), { page: 0, cut: [] });
    const jumps = await page.evaluate(() => window.jumps);
    assert.ok(jumps < 0.05, `layout shift ${jumps.toFixed(3)}`);
    await loadPhotos(page);
    // The browser chooses a file before it knows the layout, by what "sizes" promises. It then counts the width of the picture from that promise.
    // A painted view fills a phone in height, and its sides are cut off. It may promise less there, otherwise a phone would load the largest files.
    const wrongSizes = await page.locator("#story img").evaluateAll(images => images.map(image => {
      const { width, height } = image.getBoundingClientRect(), shape = image.getAttribute("width") / image.getAttribute("height");
      const shown = getComputedStyle(image).objectFit === "cover" ? Math.max(width, height * shape) : width, spare = Math.max(12, shown * 0.12);
      const least = innerWidth < 761 && image.getAttribute("src").startsWith("/island/") ? Math.min(shown, innerWidth * 1.2) : shown;
      return `${image.getAttribute("src")} is ${Math.round(shown)} wide, "sizes" says ${image.naturalWidth}` + (image.naturalWidth > shown + spare || image.naturalWidth < least - spare ? "" : " (fine)");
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

await check("Words that stay in place while the page scrolls never pass over a photo", async () => {
  const { page, close } = await openStory();
  for (const [width, height] of [[744, 1133], [1280, 800], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    assert.deepEqual(await page.evaluate(() => {
      const found = new Set(), all = selector => [...document.querySelectorAll(selector)].filter(part => part.checkVisibility()), words = all("#story :is(h2, h3, p, dl, li)"), photos = all("#story img");
      for (let y = 0; y < document.documentElement.scrollHeight; y += 50) {
        scrollTo(0, y);
        const taken = photos.map(photo => [photo.getAttribute("src"), photo.getBoundingClientRect()]);
        for (const part of words) {
          const a = part.getBoundingClientRect();
          for (const [src, b] of taken) if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) found.add(`${part.textContent.trim().slice(0, 30)} on ${src}`);
        }
      }
      return [...found];
    }), [], `at ${width} pixels`);
  }
  await close();
});

await check("With letters twice as large nothing is cut off", async () => {
  const { page, close } = await openStory();
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  for (const [width, height] of [[390, 844], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    assert.deepEqual(await cutOff(page), { page: 0, cut: [] }, `at ${width} pixels`);
  }
  await close();
});

await check("The page cannot be pushed sideways, however wide the window is and also in browsers without overflow: clip", async () => {
  const { page, close } = await openStory(), tooWide = [];
  const measure = async browser => {
    for (let width = 320; width <= 2560; width += width < 1600 ? 16 : 192) {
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

await check("The words in the bar can be read while the story passes under it, and never touch", async () => {
  const { page, close } = await openStory(), pale = new Set();
  await loadPhotos(page);
  for (const [width, height, steps] of [[1280, 800, 30], [390, 800, 30], [740, 360, 30], [320, 800, 2]]) {
    await page.setViewportSize({ width, height });
    const [left, right] = await page.locator(".story-bar > *").evaluateAll(sides => sides.map(side => side.getBoundingClientRect()));
    assert.ok(right.left - left.right >= 0, `at ${width} pixels the two sides overlap`);
    const [from, to] = await page.locator("#story").evaluate(story => [story.offsetTop, story.offsetTop + story.offsetHeight - innerHeight]);
    for (let i = steps; i >= 0; i--) {
      await page.evaluate(y => scrollTo(0, y), from + (to - from) * i / steps + i % 7 * 11);
      await page.waitForTimeout(30);
      for (const { text, contrast, needed } of await wordsInSight(page, ".story-bar")) if (contrast !== null && contrast < needed) pale.add(`${text} at ${width} pixels: ${contrast.toFixed(2)}`);
    }
  }
  assert.deepEqual([...pale], []);
  await close();
});

await check("Crawlers in their very high windows, and browsers that cannot draw the island, get everything on one page", async () => {
  const visitors = {
    "a crawler": { viewport: { width: 1024, height: 9307 } },
    "a crawler that is a phone": { viewport: { width: 412, height: 12140 }, isMobile: true, hasTouch: true },
    "a browser without WebGL 2": { prepare: tooOld },
    "a browser whose 3D is switched off": { prepare: switchedOff, reducedMotion: "no-preference" },
  };
  for (const [who, options] of Object.entries(visitors)) {
    const { page, close } = await open(options);
    // Where the browser only promises 3D, the island has to fail first.
    await within(`Both sides for ${who}`, (async () => { while (await sides(page) !== "island and story") await page.waitForTimeout(50); })());
    assert.ok(await page.locator("h1").isVisible() && await readIt(page).isVisible(), who);
    const words = oneLine(await page.locator("#story").innerText()), missing = story.filter(({ title, paragraphs }) => ![title, ...paragraphs].every(part => words.includes(part)));
    assert.deepEqual(missing.map(({ id }) => id), [], `chapters that ${who} does not see`);
    const hidden = await page.locator("#story :is(img, figcaption)").evaluateAll(parts => parts.filter(part => !part.checkVisibility({ visibilityProperty: true })).map(part => part.alt || part.textContent));
    assert.deepEqual(hidden, [], `photos and captions that ${who} does not see`);
    const island = await page.locator("#world").boundingBox(), bar = await page.locator(".story-bar").boundingBox(), { width, height } = page.viewportSize();
    assert.ok(island.height <= Math.max(1000, 1.6 * width) + 1 && island.height <= height, `${who}: the island is ${island.height} pixels high`);
    assert.ok(Math.abs(island.y + island.height - bar.y) < 1, `${who}: the story begins where the island ends`);
    await close();
  }
});

// ---------------------------------------------------------------- the two sides of the page

await check("A click turns the page over, the back button turns it back, and whoever comes back reads on where they were", async () => {
  const { page, close } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, loads: true, prepare: countJumps });
  const reads = async (place, what) => { await page.waitForTimeout(300); assert.equal(await page.evaluate(() => Math.round(scrollY)), place, what); };
  assert.equal(await sides(page), "island");
  await readIt(page).tap();
  await turned(page, "story", "#story");
  await reads(0, "the story begins at its beginning");
  await page.evaluate(() => scrollTo(0, 3000));
  await page.goBack();
  await turned(page, "island", "");
  await page.goForward();
  await turned(page, "story", "#story");
  await reads(3000, "after the way back and forward");
  const jumps = await page.evaluate(() => window.jumps);
  assert.ok(jumps < 0.05, `layout shift ${jumps.toFixed(3)}`);
  await page.reload({ waitUntil: "load" });
  assert.equal(await sides(page), "story");
  await reads(3000, "after loading the page again");

  await page.goBack();
  await turned(page, "island", "");
  await page.evaluate(() => { location.hash = "#arctic"; });          // as if somebody had typed it
  await turned(page, "story", "#arctic");
  const { y } = await page.locator("#arctic").boundingBox();
  assert.ok(y > -1 && y < 300, `the chapter begins at ${y}`);
  await page.getByRole("link", { name: "Back to the island", exact: true }).tap();
  await turned(page, "island", "#world");
  await close();

  const lost = await open({ path: "/#a-place-of-the-old-days" });
  assert.equal(await sides(lost.page), "island", "an address that no longer exists");
  await lost.close();
});

await check("A link to a single sentence, as Google makes them, opens the story at that sentence", async () => {
  const { id, paragraphs } = story.at(-3), [sentence] = paragraphs[0].split(/[.,;:–-]/);
  const { page, close } = await open({ path: `/#:~:text=${encodeURIComponent(sentence)}` });
  await turned(page, "story", "#story");
  await page.waitForFunction(() => scrollY > 0);
  const { y } = await page.locator(`#${id}`).getByText(sentence).boundingBox();
  assert.ok(y > 0 && y < page.viewportSize().height, `"${sentence}" stands at ${y}`);
  await close();
});

await check("The word below a painting leads to that place on the island", async () => {
  const { page, close } = await openStory({ loads: true, reducedMotion: "reduce" }), { id } = story[3];
  await page.locator(`#${id} a[href="#world/${id}"]`).click();
  await turned(page, "island", `#world/${id}`);
  assert.equal(await wish(page), `jump ${id}`, "the island goes there as soon as it is ready");
  await page.goBack();
  await turned(page, "story", "#story");
  await close();
});

await check("A short address leads to the island, and says which place or surprise it is for", async () => {
  const short = redirects.filter(({ destination }) => destination.startsWith("/#world/"));
  assert.deepEqual(short.map(({ source, destination }) => [source.slice(1), destination.split("/").at(-1)]), Object.keys(SHORTCUTS).map(name => [name, name]));
  for (const { source, destination } of short) {
    const { page, close } = await open({ path: source });
    await turned(page, "island", destination.slice(1));
    await close();
  }
  const { page, close } = await open({ path: "/read" });
  await turned(page, "story", "#story");
  await close();
});

await check("Nothing of the side that is not up can be seen, scrolled to or reached with the keyboard", async () => {
  const { page, close } = await open(), reached = new Set();
  assert.equal(await sides(page), "island");
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    reached.add(await page.evaluate(() => { const at = document.activeElement; return at.closest("#world") ? "island" : at.closest("main, footer") ? "story" : at.className || "the browser"; }));
  }
  assert.ok(reached.has("island") && !reached.has("story"), `the keyboard reaches ${[...reached].join(", ")}`);
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, 900);
  await page.keyboard.press("End");
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => scrollY), 0, "the island does not scroll");

  await readIt(page).click();
  await turned(page, "story", "#story");
  await page.keyboard.press("Space");
  await page.waitForFunction(() => scrollY > 100);
  assert.equal(await wish(page), null, "a key that scrolls the story does not start the drive");
  await close();
});

await check("On an iPhone the island goes on behind the clock and the address of the browser", async () => {
  /** Such a phone tells the size of its screen as if it always stood upright. */
  const prepare = () => { for (const [side, pixels] of [["width", 393], ["height", 852]]) Object.defineProperty(screen, side, { get: () => pixels }); };
  const phone = { viewport: { width: 393, height: 708 }, isMobile: true, hasTouch: true, loads: true, prepare };
  const agent = browser => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${browser} Safari/604.1`;
  /** Where the island and its interface begin and end in the window. */
  const edges = page => page.evaluate(() => ["#world", "#world .hud"].map(part => { const { top, bottom } = document.querySelector(part).getBoundingClientRect(); return [Math.round(top), Math.round(bottom)]; }));
  const { page, close } = await open({ ...phone, userAgent: agent("Version/26.1 Mobile/15E148") });
  const shines = async (when, height = 708, above = 54, below = 90) => {
    await page.waitForTimeout(300);
    const [[top, bottom], hud] = await edges(page);
    assert.ok(top <= -above && bottom >= height + below, `${when}: the island goes from ${top} to ${bottom}`);
    assert.deepEqual(hud, [0, height], `${when}: the interface fills the window`);
  };
  await shines("at first");
  await page.evaluate(() => scrollTo(0, 0));          // as after a tap on the clock
  await shines("after a scroll to the top");
  await readIt(page).tap();
  await turned(page, "story", "#story");
  assert.equal(await page.evaluate(() => scrollY), 0, "the story begins at its beginning");
  await page.getByRole("link", { name: "Back to the island", exact: true }).tap();
  await turned(page, "island", "#world");
  await shines("after the story");
  await page.setViewportSize({ width: 852, height: 343 });
  await shines("on its side", 343, 50, 0);
  await page.setViewportSize(phone.viewport);
  await shines("upright again");
  await start(page).tap();
  await page.waitForFunction(() => document.querySelector("#world .hud").hasAttribute("data-wish"));
  await close();

  for (const other of ["Version/18.6 Mobile/15E148", "Version/26.0 EdgiOS/143.0.3650.96 Mobile/15E148", "CriOS/143.0.7499.108 Mobile/15E148"]) {
    const { page, close } = await open({ ...phone, userAgent: agent(other) });
    assert.deepEqual(await edges(page), [[0, 708], [0, 708]], `${other}: the island fills the window`);
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), "rgb(15, 35, 82)", `${other}: the bars take the color of the drawing, not of the paper`);
    await close();
  }
});

await check("Pressing twice does not press what comes up under the finger", async () => {
  const { page, close } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, loads: true });
  await readIt(page).dblclick();
  await turned(page, "story", "#story");
  assert.ok(!(await page.locator("#album").isVisible()), "no photo has opened");
  await page.getByRole("link", { name: "Back to the island", exact: true }).dblclick();
  await turned(page, "island", "#world");
  assert.equal(await wish(page), null, "the drive has not begun");
  await page.touchscreen.tap(195, 200);
  assert.equal(await wish(page), "drive", "a moment later a press counts again");
  await close();
});

// ---------------------------------------------------------------- the island and the page together

const files = requests => requests.filter(path => path.startsWith("/world/"));

await check("The words over the island fit into every window and stand out from its picture before anything moves", async () => {
  const phone = { isMobile: true, hasTouch: true };
  for (const options of [{}, { viewport: { width: 390, height: 844 }, ...phone }, { viewport: { width: 820, height: 1180 } }, { viewport: { width: 844, height: 390 }, ...phone }, { viewport: { width: 320, height: 480 }, ...phone }]) {
    const { page, close } = await open(options), { width, height } = page.viewportSize();
    await page.evaluate(() => document.fonts.ready);
    const words = await wordsInSight(page, "#world .hud"), size = `in a window of ${width} x ${height}`;
    for (const needed of [name, "Start the drive", "read my story"]) assert.ok(words.some(({ text }) => text === needed), `${needed} is missing ${size}`);
    // Words outside of the window have no contrast. Nothing scrolls here, so nobody would ever see them.
    assert.deepEqual(words.filter(({ contrast, needed }) => !(contrast >= needed)).map(({ text, contrast }) => `${contrast?.toFixed(2)}: ${text}`), [], size);
    if (process.env.QA_OUTPUT) await page.screenshot({ path: join(process.env.QA_OUTPUT, `island-${width}.png`), animations: "disabled" });
    await close();
  }
});

await check("The opening comes to its end, and its road lies on its plan in windows of every shape, also in browsers that do not know container queries", async () => {
  const older = async route => {
    const answer = await route.fetch();
    await route.fulfill({ response: answer, body: (await answer.text()).replace(/cq([wh])\b/g, "xq$1").replaceAll("@container", "@unknown").replaceAll("container-type", "unknown") });
  };
  for (const old of [false, true]) {
    const { page, close } = await open({ loads: true, viewport: { width: 768, height: 1024 }, prepare: old ? "delete window.OffscreenCanvas" : undefined, before: old ? context => context.route(/\/$|\.css$/, older) : undefined }), wrong = [];
    assert.equal(await page.locator("#world .drawing[data-alive]").count(), old ? 0 : 1, "old browsers get the pencil, the others the drawing that comes alive");
    await page.locator("#world .drawing[data-slid]").waitFor({ state: "attached" });
    assert.equal(await page.locator("#world .drawing").getAttribute("data-alive"), old ? null : "over", "the worker finishes without falling back");
    assert.equal(await page.locator("#world .drawing canvas").count(), 0, "the opening canvas is released even while the island is still loading");
    if (old) assert.equal(await page.locator("#world .drawing").evaluate(el => parseFloat(getComputedStyle(el).getPropertyValue("--lead"))), 0, "the pencil starts immediately without a worker");
    for (const [width, height] of [[768, 1024], [1000, 1100], [390, 844], [844, 390], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(200);
      const off = await page.evaluate(() => {
        const [plans, roads] = [".draft", ".route"].map(css => [...document.querySelectorAll(`#world .drawing ${css}`)].filter(part => part.getBoundingClientRect().width)), [[plan], [road]] = [plans, roads];
        if (plans.length !== 1 || roads.length !== 1) return `${plans.length} plans and ${roads.length} roads`;
        if (road.closest("[data-alive]")) {
          if (road.querySelector(".spot").checkVisibility({ opacityProperty: true, visibilityProperty: true })) return "the pencil restarted after the pullback";
          for (const part of road.querySelectorAll(".part, .part svg")) {
            const move = getComputedStyle(part).transform;
            if (move !== "none" && !new DOMMatrixReadOnly(move).isIdentity) return "a traced section of the road is still clipped";
          }
        }
        const { width, height } = plan.viewBox.baseVal, here = plan.getBoundingClientRect(), way = road.getBoundingClientRect(), scale = Math.min(here.width / width, here.height / height);
        return Math.round(Math.max(Math.abs(way.width - width * scale), Math.abs(way.height - height * scale), Math.abs(way.x + way.width / 2 - here.x - here.width / 2), Math.abs(way.y + way.height / 2 - here.y - here.height / 2)));
      });
      if (off) wrong.push(`${old ? "old" : "new"}, ${width} x ${height}: ${off}`);
    }
    assert.deepEqual(wrong, []);
    await close();
  }
});

await check("Visitors who prefer less motion, save data or have a slow connection get the island only when they ask for it", async () => {
  const on = connection => ({ reducedMotion: "no-preference", prepare: `Object.defineProperty(navigator, "connection", { value: ${JSON.stringify(connection)} })` });
  for (const visitor of [{}, on({ effectiveType: "2g" }), on({ effectiveType: "4g", saveData: true }), on({ effectiveType: "3g" })]) {
    const { page, requests, problems, close } = await open(visitor);
    await page.waitForTimeout(2500);
    assert.equal(await page.locator("#world").getAttribute("data-state"), "ask");
    assert.deepEqual(files(requests), []);
    // On a slow connection the scripts come in the meantime, so that the drive begins sooner after the click.
    assert.equal(requests.some(path => scripts.test(path)), !!visitor.prepare?.includes("3g"));
    assert.ok(await start(page).isVisible());
    assert.deepEqual(problems, []);
    await close();
  }
});

await check("A press that is faster than the scripts still starts the island, and nothing moves when it begins", async () => {
  const context = await openWindow(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await context.newPage(), held = [];
  let early = true;
  await page.route(/\.js$/, route => { if (early) held.push(route); else if (!scripts.test(route.request().url())) route.continue(); });
  await page.goto(base, { waitUntil: "commit" });
  await start(page).tap();
  assert.equal(await wish(page), "drive");
  assert.ok(held.length, "the scripts have not arrived yet");
  const answer = await page.locator(".opening .answer").innerText();
  assert.ok(answer, "there is an answer");
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".opening .answer")).opacity > 0.9);
  assert.equal(await page.locator("#world [data-said]").textContent(), answer, "and heard");
  const places = () => page.evaluate(() => [...document.querySelectorAll("h1, .opening button, .opening > a")].map(element => { const { x, y } = element.getBoundingClientRect(); return [element.textContent.trim(), x, y]; }));
  const before = await places();
  assert.equal(before.length, 3, "the name, the button and the way to the story");
  early = false;
  for (const route of held) route.continue();
  await page.waitForFunction(() => document.querySelector("#world").dataset.state === "loading");
  assert.deepEqual(await places(), before);
  await context.close();
});

await check("While the island loads, a click on the picture, a swipe, the wheel and the keys that drive all mean Start", async () => {
  const ways = page => ({
    "a click": () => page.mouse.click(640, 200),
    "a swipe": async () => { await page.mouse.move(640, 500); await page.mouse.down(); await page.mouse.move(640, 300, { steps: 3 }); await page.mouse.up(); },
    "the wheel": () => page.mouse.wheel(0, 120),
    ...Object.fromEntries(["ArrowUp", "KeyW", "Space", "Enter", "PageDown"].map(key => [key, () => page.keyboard.press(key)])),
  });
  // Where the island waits until somebody asks for it, a brush over the picture is not enough.
  for (const [options, enough] of [[{ loads: true }, () => true], [{}, way => !["a swipe", "the wheel"].includes(way)]]) {
    const { page, close } = await open(options);
    await page.route(scripts, () => {});
    await page.waitForFunction(() => performance.now() > 1000);          // until then the wheel may still roll on from the page before
    for (const [what, go] of Object.entries(ways(page)).sort(([a], [b]) => enough(a) - enough(b))) {
      await go();
      await page.waitForTimeout(100);
      assert.equal(await wish(page), enough(what) ? "drive" : null, what);
      await page.locator("#world .hud").evaluate(hud => hud.removeAttribute("data-wish"));
    }
    await close();
  }
});

await check("After a page has ended on a phone while the island ran, the next one waits for a click, and after two of them the picture stays", async () => {
  const fallen = times => ({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "no-preference", prepare: `sessionStorage.setItem("island-falls", "${times}")` });
  const stateOf = page => page.locator("#world").getAttribute("data-state"), count = page => page.evaluate(() => sessionStorage.getItem("island-falls"));
  for (const [times, state] of [[1, "ask"], [2, "off"]]) {
    const { page, requests, close } = await open(fallen(times));
    await page.waitForTimeout(1500);
    assert.equal(await stateOf(page), state);
    assert.deepEqual(requests.filter(path => scripts.test(path) || path.startsWith("/world/")), []);
    assert.equal(await sides(page), state === "off" ? "island and story" : "island");
    if (state === "ask") {
      await page.route(scripts, () => {});             // never answered, so the island goes on loading
      await start(page).tap();
      await page.waitForFunction(() => document.querySelector("#world").dataset.state === "loading");
      assert.equal(await count(page), "2", "the next fall is counted in advance");
      await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pagehide")));
      assert.equal(await count(page), "1", "whoever leaves the usual way has not fallen");
    }
    await close();
  }
});

await check("What did not arrive is asked for again: photos when the connection is back, the island by itself", async () => {
  const { page, close } = await openStory(), asked = {};
  let broken = true;
  await page.route("**/world/**", route => route.abort());
  await page.route("**/photos/**", route => broken ? route.abort() : route.continue());
  await page.route(scripts, route => {
    const request = route.request(), tries = asked[request.url()] ??= [];
    return tries.push(request.resourceType()) === 1 ? route.abort() : route.continue();
  });
  const photo = "#arctic a[href^='/photos/'] img";
  await page.locator(photo).first().scrollIntoViewIfNeeded();
  await page.waitForFunction(photo => { const { complete, naturalWidth } = document.querySelector(photo); return complete && !naturalWidth; }, photo);
  broken = false;
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await page.waitForFunction(photo => document.querySelector(photo).naturalWidth, photo);
  await wayBack(page).click();
  await page.waitForFunction(() => document.querySelector("#world").dataset.state === "off");
  // The import comes only when all scripts are there, because Safari never forgets that one has failed.
  const tries = Object.values(asked);
  assert.ok(tries.length, "the scripts of the island were asked for");
  for (const each of tries) assert.deepEqual(each, ["fetch", "fetch", "script"]);
  await close();
});

await check("A page that is older than the site makes room for the new one, but only once", async () => {
  // On Vercel the address of a script names the version of its page. With it the server still has the old scripts, without it they are gone.
  for (const version of ["", "?dpl=old"]) {
    const asked = [];
    const { page, requests, close } = await open({ reducedMotion: "no-preference", before: async context => {
      await context.route(/\/_astro\/World[^/]*\.js$/, async route => {
        const response = await route.fetch();
        await route.fulfill({ response, body: (await response.text()).replace(/\/main\.[\w-]+\.js/g, `$&${version}`) });
      });
      await context.route(address => scripts.test(address.pathname), route => {
        const request = route.request(), { search } = new URL(request.url());
        asked.push(`${request.resourceType()} ${request.method()}${search}`);
        return search ? route.continue() : route.fulfill({ status: 404 });
      });
    } });
    const last = version ? `script GET${version}` : "fetch GET";       // it goes on with the old scripts if it can, and otherwise tries again after a second
    while (asked.length < 3 || asked.at(-1) !== last) await page.waitForTimeout(100);
    await page.waitForTimeout(500);
    assert.equal(requests.filter(path => path === "/").length, 2, `the page was loaded again once: ${asked}`);
    await close();
  }
});

await check("Whoever comes for the story does not download the island", async () => {
  const { page, requests, problems, close } = await open({ path: "/#arctic", reducedMotion: "no-preference" });
  await page.waitForTimeout(2500);
  assert.equal(await sides(page), "story");
  const { y } = await page.locator("#arctic").boundingBox();
  assert.ok(y > -1 && y < 300, `the chapter begins at ${y}`);
  assert.deepEqual([...files(requests), ...requests.filter(path => scripts.test(path))], []);
  assert.deepEqual(problems, []);
  await close();
});

await check("Where the island cannot run, its picture and the way to the story remain", async () => {
  const { page, requests, problems, close } = await open({ reducedMotion: "no-preference", prepare: tooOld });
  await page.waitForTimeout(500);
  assert.equal(await page.locator("#world").getAttribute("data-state"), "off");
  assert.ok(await shows(page, ".poster"), "the picture of the island is shown");
  assert.ok(await readIt(page).isVisible());
  assert.ok(await page.getByText("This device can’t draw the island.").isVisible(), "a line says why");
  assert.equal(await page.locator("#world button:visible").count(), 0, "nothing offers what is not there");
  assert.deepEqual(files(requests), []);
  assert.deepEqual(problems, []);
  await close();
});

await check("The link under the last picture starts the drive, and is gone when the island cannot run", async () => {
  const { page, close } = await openStory();
  await page.route("**/world/**", route => route.abort());
  await page.evaluate(() => {
    const world = document.querySelector("#world");
    window.states = [];
    new MutationObserver(() => states.push(world.dataset.state)).observe(world, { attributeFilter: ["data-state"] });
  });
  await wayBack(page).click();
  await page.waitForFunction(() => states.includes("off") && scrollY < 10);
  assert.deepEqual(await page.evaluate(() => states), ["loading", "off"]);
  assert.ok(await page.locator(".opening .lost").isVisible(), "a line says so");
  assert.equal(await page.locator("#world [data-said]").textContent(), "The island didn’t load. Try again, or read the whole story below.");
  assert.ok(await page.getByRole("link", { name: "Try again" }).isVisible());
  assert.equal(await sides(page), "island and story");
  assert.ok(!(await wayBack(page).isVisible()));
  await close();
});

await check("A link to another site opens a new tab, but the browsers inside apps stay in the one they have", async () => {
  const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
  for (const [browserName, tabs] of [["Version/18.1 Mobile/15E148 Safari/604.1", 2], ["Mobile/15E148 [LinkedInApp]/9.30.1", 1]]) {
    const { page, close } = await openStory({ userAgent: `${phone} ${browserName}` }), context = page.context();
    await context.route(address => !address.href.startsWith(base), route => route.fulfill({ contentType: "text/html", body: "<title>Another site</title>" }));
    await page.getByRole("contentinfo").getByRole("link", { name: "LinkedIn" }).click();
    await within("The other site", (async () => { while (!context.pages().some(tab => tab.url().includes("linkedin.com"))) await page.waitForTimeout(50); })());
    assert.equal(context.pages().length, tabs, browserName);
    await close();
  }
});

await check("Each visit is counted once, with its time on the page, also when somebody turns the page over", async () => {
  hits.length = 0;
  const { page, close } = await open();
  await page.waitForTimeout(1000);
  await readIt(page).click();
  await page.waitForTimeout(500);
  await page.goto("about:blank");
  await page.waitForTimeout(300);
  // The time on a page of the check before may still have come in.
  const visits = hits.filter(({ path }) => path), later = hits.filter(({ id, path }) => id === visits[0]?.id && !path);
  assert.deepEqual(visits.map(({ path }) => path), ["/"]);
  assert.match(visits[0].id, /^[A-Za-z0-9-]{8,64}$/);
  assert.ok(later.length > 0 && later.every(({ duration }) => duration >= 1000));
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
  assert.ok(sent < 64_000, `the page and its files are ${sent} bytes`);
  await close();
});

await browser.close();
stop();
finish();
