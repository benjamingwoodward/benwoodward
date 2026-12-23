// What the two tests share: the finished site on a local address, answered in the order that Vercel uses (redirects, files, server part),
// and checks that never wait forever. SITE_OUTPUT selects another build than .vercel/output.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, resolve } from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";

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

// ---------------------------------------------------------------- the site

const output = process.env.SITE_OUTPUT || ".vercel/output";

// The adapter brings the code that Vercel itself uses to read redirects.
const adapter = createRequire(fileURLToPath(import.meta.resolve("@astrojs/vercel")));
export const { redirects } = JSON.parse(await readFile("vercel.json", "utf8"));
const moves = adapter("@vercel/routing-utils").getTransformedRoutes({ redirects }).routes.map(({ src, headers }) => [new RegExp(src), headers.Location]);

const types = {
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

/** `server(request, response, pathname)` gets every request that is neither a redirect nor a file. Returns { address, stop }. */
export async function serveSite(server) {
  const host = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, "http://localhost");
    const move = moves.find(([source]) => source.test(pathname));
    if (move) return response.writeHead(308, { Location: move[1] }).end();
    const file = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
    const data = await readFile(join(output, "static", file)).catch(() => null);
    if (data) response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" }).end(data);
    else await server(request, response, pathname);
  });
  const address = await listen(host);
  return { address, stop() { host.closeAllConnections(); host.close(); } };
}

/** Like fetch, with the limit. */
export const get = (address, options) => within(address, fetch(address, options));
