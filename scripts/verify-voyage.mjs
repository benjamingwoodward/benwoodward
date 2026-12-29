// Run after npm run build. The first two checks require neither a server nor a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { story } from '../src/data/story.ts';
import { chapters, detour } from '../src/data/chapters.ts';
import { makeRoad } from '../src/world/road.js';
import { direct } from '../src/world/voyage/shots.js';
import { full, short } from '../src/world/voyage/storyboard.js';
import { openSite } from './island.mjs';

const road = makeRoad(JSON.parse(readFileSync(new URL('../public/world/island.json', import.meta.url))));
const films = { full, short };

test('Each paragraph survives the drive, word for word and in order', () => {
  assert.equal(full.duration, 870);
  assert.equal(short.duration, 270);
  for (const [mode, film] of Object.entries(films)) {
    assert.deepEqual(
      film.parts.map((p) => p.id),
      story.map((s) => s.id),
    );
    for (const { index: i, start, duration } of film.parts) {
      const lines = mode === 'full' ? story[i].paragraphs : chapters[i].beats.filter((b) => !b.aside).map((b) => b.text);
      const cues = film.cues.filter((c) => c.index === i);
      assert.deepEqual(cues.map((c) => c.text).join(' '), lines.join(' '));
      for (const [p, line] of lines.entries()) {
        assert.equal(
          cues
            .filter((c) => c.paragraph === p)
            .map((c) => c.text)
            .join(' '),
          line,
        );
      }
      let last = start;
      for (const c of cues) {
        assert.ok(c.from >= last && c.end > c.from && c.end <= start + duration);
        assert.equal(film.sample(c.from).cue, c);
        assert.ok(c.text.length <= 170);
        last = c.end;
      }
    }
  }
});

test('Every camera and both drives stay on the island, including the missed exit', () => {
  for (const [mode, film] of Object.entries(films)) {
    for (const p of film.parts) {
      assert.equal(film.sample(p.ring).s, chapters[p.index].s);
      assert.ok(film.sample(p.ring).rests);
    }
    let furthest = 0,
      backedUp = false,
      previous = film.sample(0).position;
    for (let elapsed = 0; elapsed <= film.duration; elapsed += 0.25) {
      const sample = film.sample(elapsed),
        { s, position, lane } = sample;
      assert.ok(s >= 0 && s <= road.length);
      assert.ok(lane >= 0 && lane <= detour.far);
      assert.ok(Math.abs(position - previous) < 6, 'Car jumps at ' + elapsed);
      furthest = Math.max(furthest, lane);
      backedUp ||= position < previous;
      previous = position;
      for (const aspect of [0.45, 1, 16 / 9, 2.26]) {
        for (const [calm, camera] of [
          [false, 0],
          [true, 0],
          [false, 1],
          [false, 2],
        ]) {
          const { pose } = direct({ sample, elapsed, mode, road, aspect, calm, camera });
          if (!pose) continue;
          const { at, look, lens } = pose;
          assert.ok([...at, ...look, lens].every(Number.isFinite));
          assert.ok(lens >= 20 && lens <= 100);
          assert.ok(Math.hypot(...at.map((x, i) => x - look[i])) > 0.1);
        }
      }
    }
    assert.equal(furthest, detour.far);
    assert.ok(backedUp);
    assert.equal(previous, chapters.at(-1).s);
  }
});

test('The original landing opens the player, which pauses, seeks, resumes and hands back the wheel', async () => {
  const site = await openSite();
  try {
    const session = await site.open(),
      { ask, page, pass } = session;
    const step = (s = 0.2) => pass(s, { dt: 0.1, blind: true });
    const click = async (selector) => {
      // The harness freezes requestAnimationFrame, including the two frames
      // that normally disarm the landing's double-tap guard. Activate as a key.
      const control = page.locator(selector);
      assert.ok(await control.isVisible(), selector + ' should be visible');
      await control.evaluate((el) => el.click());
    };
    const action = (name) => click('.projection [data-show=' + name + ']:visible');
    const snapshot = () =>
      ask(({ visit, clock, island }) => ({
        mode: clock.cinema,
        paused: visit.movie.paused,
        time: visit.movie.time,
        state: visit.state,
        caption: document.querySelector('.subtitle').textContent,
        finite: island.camera.matrixWorld.elements.every(Number.isFinite),
        side: island.car.line === island.road.lanes.loop,
        s: clock.s,
      }));
    assert.ok(await ask(({ visit }) => visit.movie.choosing));
    await action('full');
    await step(5);
    const first = await snapshot();
    assert.equal(first.mode, 'full');
    assert.equal(first.caption, full.cues[0].text);
    await action('play');
    await step(1);
    assert.equal((await snapshot()).time, first.time);
    for (const t of [349, 86, 172, 276, 616, 617, 624, 811, 450, 721, 33]) {
      await page.locator('.projection input').evaluate((el, t) => {
        el.value = String(t);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, t);
      await step();
      const snap = await snapshot(),
        sample = full.sample(t);
      assert.ok(snap.paused && snap.finite);
      assert.equal(snap.time, t);
      assert.equal(snap.caption, sample.cue?.text ?? '');
      assert.equal(snap.side, sample.lane > 0);
      assert.equal(snap.s, sample.s);
    }
    await action('play');
    await action('map');
    await step();
    assert.ok((await snapshot()).paused);
    await page
      .locator('.hud .tale [data-jump=mountains]')
      .first()
      .evaluate((el) => el.click());
    await step();
    assert.equal((await snapshot()).mode, 'full');
    assert.ok(Math.abs((await snapshot()).time - 315) < 0.2);
    await action('next');
    await step();
    const reached = await snapshot();
    assert.ok(Math.abs(reached.time - 400) < 0.2);
    await action('explore');
    await step();
    assert.equal((await snapshot()).mode, null);
    await action('choose');
    await action('resume');
    await step();
    assert.ok(Math.abs((await snapshot()).time - reached.time) < 0.2);
    await page.keyboard.press('Escape');
    await step();
    assert.equal((await snapshot()).mode, null);
    await action('choose');
    await action('short');
    await step();
    assert.equal((await snapshot()).mode, 'short');
    await ask(({ visit }) => visit.movie.seek(268));
    await step(3);
    assert.equal((await snapshot()).state, 'end');
    assert.equal(await ask(({ visit }) => visit.movie.hasProgress), false);
    assert.deepEqual(session.problems, []);
    await session.close();
  } finally {
    await site.close();
  }
});
