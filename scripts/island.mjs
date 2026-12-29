// Opens the finished island in a browser without a graphics card, and takes it by the hand: time goes on only when a script says so, and every part of the island can be asked.
// It is slow like that, but always the same, whatever else the computer is doing. The scripts that take pictures of the island, drive on it and count what it costs share this.
//   CHROMIUM_PATH selects an installed Chromium. SITE is the address of a running site, instead of the last build.
import { chromium } from "playwright";
import { leadsNowhere, openWindow, serveSite, within } from "./testing.mjs";

const PATIENCE = Number(process.env.QA_PATIENCE) || 1, LOADS = 90 * PATIENCE;          // seconds until the island has to be there

/** Runs in the page before its scripts. pace: milliseconds from one picture to the next, as the island sees it. */
const takeHand = ({ pace }) => {
  const next = window.requestAnimationFrame.bind(window), drop = window.cancelAnimationFrame.bind(window), kept = new Map();
  let time = 0, number = 1e9;
  const later = run => next(() => run(time += pace));
  /** While the hand is on the island nothing moves by itself. What asks for the next picture is kept until it lets go. */
  window.requestAnimationFrame = run => { if (!hand.holds) return later(run); kept.set(++number, run); return number; };
  window.cancelAnimationFrame = id => { if (!kept.delete(id)) drop(id); };
  const hand = window.hand = {
    holds: false,
    hold(yes = true) { hand.holds = yes; if (!yes) { for (const run of [...kept.values()]) later(run); kept.clear(); } },
    /**
     * Lets so many seconds pass, dt seconds at a time. blind: nothing is drawn. Otherwise the last picture is, and before it only the large shadow of the island, which is never drawn all at once.
     * each(): called after every step. If it returns something, that is the end and the answer.
     */
    async pass(seconds, { dt = .05, blind = false, each } = {}) {
      const { renderer } = hand.island.stage, draw = renderer.render, steps = Math.max(Math.round(seconds / dt), 1);
      const shadow = (scene, camera) => { if (renderer.getRenderTarget()?.depthTexture?.compareFunction && camera.right - camera.left > 60) draw.call(renderer, scene, camera); };
      try {
        for (let i = 1; i <= steps; i++) {
          renderer.render = blind ? () => {} : i < steps ? shadow : draw;
          hand.picture(dt);
          const said = each?.();
          if (said !== undefined && said !== false) return said;
          if (i % (blind ? 20 : 1) === 0) await new Promise(done => setTimeout(done));          // so that files can arrive
        }
      } finally { renderer.render = draw; }
    },
  };
  // the page hands over its parts as soon as they are there, see open() in src/world/main.js
  addEventListener("island", ({ detail }) => Object.assign(hand, detail));
  const { getContext } = HTMLCanvasElement.prototype, { getParameter } = WebGL2RenderingContext.prototype;
  HTMLCanvasElement.prototype.getContext = function (kind, options) { return getContext.call(this, kind, /webgl/.test(kind) ? { ...options, failIfMajorPerformanceCaveat: false, preserveDrawingBuffer: true } : options); };
  /** Without the name of a card the island would not start: it asks too much of a computer that has none. */
  WebGL2RenderingContext.prototype.getParameter = function (name) { return name === 0x9246 ? "ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)" : getParameter.call(this, name); };
};

export const KINDS = {
  laptop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: .5 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true },
};

/** Serves the last build, and answers like a site that counts nobody. fails(pathname): this file does not come at the moment. Returns { base, open, close }. */
export async function openSite({ fails } = {}) {
  const site = process.env.SITE ? { address: process.env.SITE, stop() {} } : await serveSite(async (request, response, pathname) => {
    if (pathname === "/api/hit" || pathname.startsWith("/_vercel/")) return response.writeHead(200, { "Content-Type": "text/javascript" }).end();
    await leadsNowhere(response);
  }, fails);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--proxy-server=http://127.0.0.1:9", ...(process.env.QA_NATIVE ? [] : ["--use-gl=angle", "--use-angle=swiftshader"]), "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  return {
    base: site.address, browser,
    /**
     * A page with the island. kind: of KINDS. calm: this visitor prefers less motion. path: the address. prepare(page): before anything is loaded. drives: start the drive at once, without the first flight.
     * Returns { page, problems, ask, pass, close }. ask(run, value): runs a function in the page, with window.hand and the value. pass(seconds, how): see above.
     */
    async open({ kind = "laptop", calm = false, path = "/", pace = 33, prepare, drives = true, ...options } = {}) {
      const context = await openWindow(browser, { ...KINDS[kind], reducedMotion: calm ? "reduce" : "no-preference", ...options });
      await context.addInitScript(takeHand, { pace });
      // The live site would count this visit. Only there the browser itself has to stop that, because then it also keeps nothing in its cache.
      if (!/^http:\/\/(localhost|127\.)/.test(site.address)) await context.route(/\/api\/hit|\/_vercel\//, route => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
      const page = await context.newPage(), problems = [];
      page.on("pageerror", error => problems.push(error.stack ?? error.message));
      page.on("console", message => { if (message.type() === "error" || message.type() === "warning" && /goes on without|Nothing moves|No paint/.test(message.text())) problems.push(message.text()); });
      await prepare?.(page);
      await page.goto(site.address + path, { waitUntil: "load" });
      const ask = (run, value) => page.evaluate(([run, value]) => (0, eval)(`(${run})`)(window.hand, value), [run.toString(), value]);
      const until = (what, run, seconds = LOADS) => within(what, page.waitForFunction(run, null, { timeout: 0, polling: 100 }), seconds);
      const island = {
        page, problems, ask, until, context,
        pass: (seconds, how = {}) => page.evaluate(([seconds, how]) => window.hand.pass(seconds, how), [seconds, how]),
        hold: (yes = true) => page.evaluate(yes => window.hand.hold(yes), yes),
        close: () => context.close(),
        /** Everything has arrived and is painted. From then on the hand is on the island, and it stays as rich as it is. */
        async ready() {
          if (calm) await page.getByRole("button", { name: "Start the drive" }).click();
          await until("The island", () => /live|off/.test(document.querySelector("#world").dataset.state) && (document.querySelector(".hud").dataset.state !== "loading" || document.querySelector("#world").dataset.state === "off"));
          const why = await page.evaluate(() => document.querySelector("#world").dataset.why);
          if (why) throw new Error(`There is no island: ${why}`);
          await until("The files of the island", () => window.hand.island && !window.hand.island.stage.files.busy);
          await island.hold();
          await ask(({ island }) => { island.quality.measure = () => {}; });
        },
        /** Into the car, without the flight. */
        async start() {
          if (!calm) {
            await island.hold(false);                  // the drawing on the first screen has a time of its own
            await page.getByRole("button", { name: "Start the drive" }).click();
            await until("The way down to the car", () => /fly|drive/.test(document.querySelector(".hud").dataset.state));
            await island.hold();
          }
          let state;
          for (let tries = 0; tries < 12 && state !== "drive"; tries++) {
            await island.pass(1, { dt: .1, blind: true });
            state = await ask(({ island, visit }) => { island.chase.skip(); return visit.state; });
            // cutShort() waits for a real CSS fade. On a native GPU even 12
            // simulated seconds can run before the 250 ms timer has fired.
            if (tries === 0 && state === "fly") await page.waitForTimeout(260);
          }
          if (state !== "drive") throw new Error(`The car does not start, the page says "${state}"`);
          await ask(({ island }) => island.auto.stop());
        },
      };
      if (drives) { await island.ready(); await island.start(); }
      return island;
    },
    async close() { await browser.close(); site.stop(); },
  };
}
