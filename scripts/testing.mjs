// What the two tests share: the finished site on a local address, answered in the order that Vercel uses (redirects, files, server part),
// checks that never wait forever, and a look at how well words can be read. SITE_OUTPUT selects another build than .vercel/output.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, resolve } from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

// ---------------------------------------------------------------- limits

/** The longest wait for one thing, for one check and for everything, in seconds. QA_PATIENCE=5 makes them five times as long, for a busy machine. */
const [WAIT, CHECK, ALL] = [10, 45, 180].map(limit => limit * (Number(process.env.QA_PATIENCE) || 1));

/** Waits for something, but not forever: some calls to a browser never answer, and then a test has to say which one. */
export function within(what, promise, seconds = WAIT) {
  let timer;
  const limit = new Promise((_, fail) => { timer = setTimeout(() => fail(new Error(`${what}: no answer after ${seconds} seconds`)), seconds * 1000); });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

/** Runs named checks one after the other and prints a line for each. */
export function makeChecks() {
  let failed = 0, now = "before the first check";
  const end = setTimeout(() => {
    console.log(`\nStopped, because the test took longer than ${ALL} seconds. It was here: ${now}`);
    process.exit(1);
  }, ALL * 1000);
  return {
    async check(what, run) {
      now = what;
      try {
        await within("This check", run(), CHECK);
        console.log(`ok    ${what}`);
      } catch (error) {
        failed++;
        console.log(`FAIL  ${what}\n      ${error.message.replace(/\x1b\[\d+m/g, "").trim().split("\n").join("\n      ")}`);
      }
      now = `after "${what}"`;
    },
    finish() {
      clearTimeout(end);
      console.log(failed ? `\n${failed} check${failed > 1 ? "s" : ""} failed` : "\nEverything is in order");
      process.exitCode = failed ? 1 : 0;
    },
  };
}

/** A fresh browser window in which no click and no search for an element waits longer than the limit. */
export async function openWindow(browser, options) {
  const context = await within("A new browser window", browser.newContext(options));
  context.setDefaultTimeout(WAIT * 1000);
  return context;
}

// ---------------------------------------------------------------- words

const linear = value => (value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const light = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/**
 * The words of some parts in the window and how well they can be read: { id, text, contrast, needed, paper }. The browser tells where they stand and in
 * which color. Then it takes a picture without them, so this works on plain paper just as on a photo or where one color runs into the next.
 * contrast is the ratio of WCAG at the worst point behind the word, needed is what its size asks for, paper is how light it is there on the whole, from 0 to 1.
 * Words that are cut off by the window or lie under something else have no contrast yet: they are measured when the page has moved on.
 */
export async function wordsInSight(page, parts = "body") {
  const words = await page.evaluate(parts => {
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const read = color => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data]; };
    const solid = part => { let opacity = 1; for (let at = part; at; at = at.parentElement) opacity *= getComputedStyle(at).opacity; return opacity; };
    const covers = part => {
      const { backgroundColor, backgroundImage, fill, stroke } = getComputedStyle(part);
      if (part instanceof SVGGeometryElement) return [fill, stroke].some(color => color !== "none" && read(color)[3] > 12);
      return /^(img|canvas|video)$/i.test(part.tagName) || backgroundImage !== "none" || read(backgroundColor)[3] > 12;
    };
    const touchable = new CSSStyleSheet();                  // otherwise elementFromPoint looks through some parts
    touchable.replaceSync("* { pointer-events: auto !important }");
    document.adoptedStyleSheets.push(touchable);
    const found = [], lines = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), ids = window.wordIds ??= new Map();
    for (let node = lines.nextNode(); node; node = lines.nextNode()) {
      const part = node.parentElement;
      if (!node.data.trim() || !part.closest(parts) || part.closest("script, style, noscript, .sr-only") || !part.checkVisibility({ visibilityProperty: true }) || solid(part) < 0.05) continue;
      const range = document.createRange(), { fontSize, fontWeight, color, fill } = getComputedStyle(part);
      range.selectNodeContents(node);
      const boxes = [...(part.closest("svg") ? part : range).getClientRects()].map(({ x, y, width, height }) => ({ x, y, width, height })).filter(({ x, y, width, height }) => {
        const spare = height / 4;                                                         // the box of a line is a little higher than its letters
        if (width < 1 || x < 0 || x + width > innerWidth + 1 || y < -spare || y + height > innerHeight + spare) return false;
        const pile = document.elementsFromPoint(x + width / 2, y + height / 2), own = pile.findIndex(layer => part.contains(layer) || layer.contains(part));
        return own >= 0 && !pile.slice(0, own).some(covers);                         // not under the bar, for example
      });
      if (!ids.has(node)) ids.set(node, ids.size);
      const [r, g, b, a] = read(part.closest("svg") ? fill : color), large = parseFloat(fontSize) >= 24 || (parseFloat(fontSize) >= 18.66 && fontWeight >= 700);
      found.push({ id: ids.get(node), text: node.data.trim().replace(/\s+/g, " ").slice(0, 50), color: [r, g, b], alpha: a / 255 * solid(part), needed: large ? 3 : 4.5, boxes });
    }
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(sheet => sheet !== touchable);
    return found;
  }, parts);
  const places = words.flatMap(({ boxes }) => boxes);
  if (!places.length) return words.map(({ id, text, needed }) => ({ id, text, needed, contrast: null, paper: null }));
  const top = Math.max(0, Math.floor(Math.min(...places.map(({ y }) => y)))), bottom = Math.ceil(Math.max(...places.map(({ y, height }) => y + height)));
  const bare = `:is(${parts}), :is(${parts}) *, :is(${parts}) *::before, :is(${parts}) *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important } :is(${parts}) svg text { fill: none !important; stroke: none !important }`;
  const clip = { x: 0, y: top, width: page.viewportSize().width, height: Math.max(1, Math.min(bottom, page.viewportSize().height) - top) };
  const { data, info: { width, channels } } = await sharp(await page.screenshot({ clip, animations: "disabled", scale: "css", style: bare })).raw().toBuffer({ resolveWithObject: true });
  return words.map(({ boxes, color, alpha, ...word }) => {
    if (!boxes.length) return { ...word, contrast: null, paper: null };
    const contrasts = [], lights = [], least = (values, share) => values.sort((a, b) => a - b)[Math.floor(values.length * share)];
    for (const { x, y, width: w, height: h } of boxes) for (let row = Math.max(0, Math.floor(y - top)); row < Math.min(y - top + h, data.length / width / channels); row += 2) for (let column = Math.floor(x); column < Math.min(x + w, width); column += 2) {
      const at = (row * width + column) * channels, behind = [data[at], data[at + 1], data[at + 2]], b = light(behind), a = light(color.map((value, i) => value * alpha + behind[i] * (1 - alpha)));
      contrasts.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
      lights.push(b);
    }
    return { ...word, contrast: least(contrasts, 0.02), paper: least(lights, 0.25) };          // two in a hundred points may be specks
  });
}

// ---------------------------------------------------------------- the site

const output = process.env.SITE_OUTPUT || ".vercel/output";

// The adapter brings the code that Vercel itself uses to read redirects.
const adapter = createRequire(fileURLToPath(import.meta.resolve("@astrojs/vercel")));
export const { redirects } = JSON.parse(await readFile("vercel.json", "utf8"));
const moves = adapter("@vercel/routing-utils").getTransformedRoutes({ redirects }).routes.map(({ src, headers }) => [new RegExp(src), headers.Location]);

const types = {
  ".m4a": "audio/mp4", ".mp3": "audio/mpeg",
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json",
};

export const listen = server => new Promise(done => server.listen(0, "127.0.0.1", () => done(`http://127.0.0.1:${server.address().port}`)));

/** The part of the site that runs on the server: /visitors and /api/hit. It reads its settings from process.env with every request. */
export async function serverPart() {
  const { default: app } = await import(pathToFileURL(resolve(output, "functions/_render.func/dist/server/entry.mjs")));
  return async (request, response) => {
    const { method, url } = request, headers = { "x-forwarded-for": "203.0.113.9", ...request.headers };          // Vercel always tells where a visitor comes from
    const answer = await app.fetch(new Request(`http://${headers.host}${url}`, { method, headers, redirect: "manual", ...(method === "POST" && { body: Readable.toWeb(request), duplex: "half" }) }));
    response.setHeaders(answer.headers);
    response.writeHead(answer.status).end(Buffer.from(await answer.arrayBuffer()));
  };
}

/** What the build tells Vercel to show at an address that leads nowhere. It is the last of its rules. */
const { dest, status } = JSON.parse(await readFile(join(output, "config.json"), "utf8")).routes.at(-1);
export async function leadsNowhere(response) {
  response.writeHead(status, { "Content-Type": types[extname(dest)] ?? "text/plain" }).end(await readFile(join(output, "static", dest)).catch(() => ""));
}

/** `server(request, response, pathname)` gets every request that is neither a redirect nor a file. fails(pathname): does this file not come at the moment? Returns { address, stop }. */
export async function serveSite(server, fails = () => false) {
  const host = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, "http://localhost");
    const move = moves.find(([source]) => source.test(pathname));
    if (move) return response.writeHead(308, { Location: pathname.replace(move[0], move[1]) }).end();
    const file = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
    const data = fails(pathname) ? null : await readFile(join(output, "static", file)).catch(() => null);
    // Media elements use byte ranges to seek, including on a local build.
    if (data && extname(file) === ".m4a") {
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? "");
      response.setHeader("Accept-Ranges", "bytes");
      if (range) {
        const first = Number(range[1]), last = Math.min(Number(range[2] || data.length - 1), data.length - 1);
        if (first > last) return response.writeHead(416, { "Content-Range": "bytes */" + data.length }).end();
        return response.writeHead(206, {
          "Content-Range": `bytes ${first}-${last}/${data.length}`, "Content-Length": last - first + 1, "Content-Type": types[".m4a"],
        }).end(data.subarray(first, last + 1));
      }
      response.setHeader("Content-Length", data.length);
    }
    if (data) response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" }).end(data);
    else await server(request, response, pathname);
  });
  const address = await listen(host);
  return { address, stop() { host.closeAllConnections(); host.close(); } };
}

/** Like fetch, with the limit. */
export const get = (address, options) => within(address, fetch(address, options));
