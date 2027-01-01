// Run on the built homepage with an AAC-capable browser, e.g. CHROMIUM_PATH set to Chrome.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { story } from "../src/data/story.ts";
import times from "../src/data/spoken-words.json" with { type: "json" };
import { full } from "../src/world/voyage/playback.js";
import { serveSite } from "./testing.mjs";

// A new word in the printed story must not silently shift the rest of a recording.
assert.equal(times.length, story.length);
for (const [i, chapter] of story.entries()) {
  const stamps = times[i].flat();
  const words = chapter.paragraphs.join(" ").split(/\s+/);
  assert.equal(stamps.length, words.length * 2, chapter.id);
  for (const line of times[i]) assert.ok(line.length > 0 && line.length % 2 === 0);
  for (const [j, stamp] of stamps.entries()) {
    if (j > 0) assert.ok(j % 2 ? stamp > stamps[j - 1] : stamp >= stamps[j - 1], chapter.id);
  }
  let offset = 0;
  for (const cue of full.cues.filter(cue => cue.index === i)) {
    const size = cue.text.split(/\s+/).length;
    assert.equal(words.slice(offset, offset + size).join(" "), cue.text);
    assert.ok(stamps[offset * 2] >= cue.from * 1000, cue.text);
    offset += size;
    assert.ok(stamps[offset * 2 - 1] <= cue.end * 1000, cue.text);
  }
  assert.equal(offset, words.length);
}
console.log("All ten transcripts match the text and the voiceover cues.");

const { address, stop } = await serveSite((_, res) => res.writeHead(204).end());
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--proxy-server=http://127.0.0.1:9"],
});
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      isMobile: phone, hasTouch: phone, reducedMotion: phone ? "reduce" : "no-preference",
      viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 900 },
    });
    page.setDefaultTimeout(8000);
    const errors = [], tracks = new Set();
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", r => {
      if (r.resourceType() === "media" || /\.(m4a|mp3|ogg|wav)$/.test(r.url())) tracks.add(new URL(r.url()).pathname);
    });
    await page.goto(address + "/#story");
    await page.evaluate(() => document.fonts.ready);
    for (const width of phone ? [320, 390] : [560, 744, 1024, 1366]) {
      await page.setViewportSize({ width, height: phone ? 844 : 900 });
      const rows = page.locator("#city dt");
      assert.deepEqual(await rows.allTextContents(), ["20 min", "$500M+", "$1B"]);
      assert.ok(await page.locator(".numbers").evaluateAll(lists => lists.every(list => {
        const rects = [...list.querySelectorAll("dt,dd")].map(el => el.getBoundingClientRect());
        return rects.every((r, i) => r.left >= 0 && r.right <= innerWidth &&
          rects.slice(i + 1).every(s => s.left >= r.right || s.top >= r.bottom));
      })), "Separate figures and labels at " + width);
    }

    const player = page.locator(".book");
    const time = () => player.locator("audio").evaluate(a => a.currentTime);
    const waitForVoice = () => page.waitForFunction(() => {
      const a = document.querySelector(".book audio");
      return a.readyState >= 2 && !a.paused && !a.seeking && a.currentTime > 0;
    });
    const listen = page.locator('[data-listen="book"]');
    assert.equal(tracks.size, 0);
    await listen.click();
    await waitForVoice();
    await player.locator(".toggle").click();
    await player.locator(".phrase[aria-current]").waitFor();
    assert.deepEqual([...tracks], ["/narration/ben-journey.m4a"]);
    assert.deepEqual(await player.locator(".phrase span").allTextContents(),
      story.flatMap(c => c.paragraphs.join(" ").split(/\s+/)));
    const word = player.locator("[data-voice]");
    const go = async (seconds, expected) => {
      await player.locator("audio").evaluate((a, t) => { a.currentTime = t; }, seconds);
      await page.waitForFunction(text => document.querySelector(".book [data-voice]")?.textContent === text, expected);
      assert.ok(await word.evaluate(el => {
        const pane = el.closest(".transcript").getBoundingClientRect(), r = el.getBoundingClientRect();
        return r.top >= pane.top && r.bottom <= pane.bottom;
      }), expected + " visible");
    };
    await go(2.37, "London");
    await go(182.7, "Rovaniemi");
    const pane = player.locator(".transcript");
    await pane.dispatchEvent("wheel");
    await player.locator(".return").click();
    assert.ok(await player.locator(".return").isHidden());
    await player.locator("select").selectOption("1.5");
    await word.click();
    await waitForVoice();
    assert.ok(Math.abs(await time() - 182.7) < 1);
    assert.equal(await player.locator("audio").evaluate(a => a.playbackRate), 1.5);
    await player.locator(".toggle").click();
    const paused = await time();
    await player.locator('[data-skip="15"]').click();
    assert.ok(Math.abs(await time() - paused - 15) < .1);
    await player.locator('[data-skip="-15"]').click();
    assert.ok(Math.abs(await time() - paused) < .1);

    await player.locator("[data-chapters]").click();
    await page.goBack();
    await page.locator("#book-list").waitFor({ state: "hidden" });
    assert.ok(await player.locator(".shrink").isVisible(), "Back only dismisses the chapter list");
    await player.locator("[data-chapters]").click();
    await page.locator('[data-play="city"]').click();
    await waitForVoice();
    assert.ok(Math.abs(await time() - full.parts.find(part => part.id === "city").start) < 2);
    await player.locator(".shrink").click();
    await page.waitForSelector("html[data-book=small]");
    await waitForVoice();
    await player.locator(".current").click();
    await player.locator(".finish").click();
    assert.ok(await player.locator("audio").evaluate(a => a.paused));
    await page.reload();
    await listen.click();
    await waitForVoice();
    assert.ok(Math.abs(await time() - full.parts.find(part => part.id === "city").start) < 5);
    assert.equal(await player.locator("audio").evaluate(a => a.playbackRate), 1.5);
    await player.locator(".toggle").click();
    const range = player.locator("input");
    await range.fill("182");
    assert.equal(await time(), 182);
    await player.locator(".finish").click();
    await page.locator('[data-listen="mountains"]').click();
    await waitForVoice();
    assert.ok(Math.abs(await time() - full.parts.find(part => part.id === "mountains").start) < 2);
    assert.match(await player.locator(".phrase[aria-current]").innerText(), /At twenty-one/);
    await page.goBack();
    await page.waitForSelector("html[data-book=small]");
    await page.locator(".story-bar [aria-label='Back to the island']").click();
    await player.waitFor({ state: "hidden" });
    assert.ok(await player.locator("audio").evaluate(a => a.paused));
    assert.deepEqual(errors, []);
    await page.close();
    console.log((phone ? "Phone" : "Desktop") + " layout, sync, seeking, navigation and resume passed.");
  }
} finally {
  await browser.close();
  stop();
}
