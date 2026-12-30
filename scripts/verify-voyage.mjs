// Run after npm run build. The opening and route checks run without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { story } from '../src/data/story.ts';
import { chapters, detour } from '../src/data/chapters.ts';
import { finds } from '../src/data/finds.ts';
import { makeRoad } from '../src/world/road.js';
import { CAR } from '../src/world/drive.js';
import { makeFilm } from '../src/world/film.js';
import { LANE } from '../src/world/island.js';
import { direct } from '../src/world/voyage/shots.js';
import { guidedDrive, progress } from '../src/world/voyage/driven.js';
import { full, short, moments } from '../src/world/voyage/playback.js';
import { openSite } from './island.mjs';

const road = makeRoad(JSON.parse(readFileSync(new URL('../public/world/island.json', import.meta.url))));
const films = { full, short };

test('The opening flies down the coast in a single shot and hands off to the live camera', async () => {
  const from = { at: [-811, 517, -291], look: [0, 0, 0], lens: 31, roll: 0 };
  const car = { x: -70, y: 7, z: -253, yaw: 1.44 };
  const driving = { at: [-61, 11, -252], look: [-74, 10, -253], lens: 64, roll: .03 };
  const tour = { seen: () => true, painted: () => true };
  assert.equal(makeFilm({ stage: { tour: null } }), null);
  for (const aspect of [16 / 9, 390 / 844]) {
    const camera = { aspect }, wipes = [];
    const film = makeFilm({ stage: { camera, tour, on() {} }, car, reveal: wipe => wipes.push(wipe) });
    await film.complete;
    const flight = film.flight(from);
    assert.ok(flight.seconds <= 6);
    assert.deepEqual(flight.pose(0, driving).at, from.at);
    const scenes = [];
    let last;
    const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    for (let t = 0; t < flight.seconds; t += 1 / 30) {
      const { at, look, lens, roll, key, scene } = flight.pose(t, driving);
      if (scenes.at(-1) !== key.id) scenes.push(key.id);
      assert.ok([...at, ...look, lens, roll].every(Number.isFinite));
      if (key.id === 'map') continue;
      assert.equal(scene, 1, 'No second cut when London comes into view');
      if (!last) {
        assert.ok(at[1] - car.y > 60 && distance(at, driving.at) > 120, 'Start high over the water');
      } else {
        assert.ok(at[1] <= last[1] && distance(at, last) < 3, 'The descent stays continuous');
      }
      last = at;
    }
    assert.deepEqual(scenes, ['map', 'coast', 'home']);
    assert.ok(distance(last, driving.at) < .02, 'Ease to a stop at the driving position');
    const rotated = { ...driving, lens: 93, at: [-60, 11.5, -252] };
    const { at, look, lens, roll } = flight.pose(flight.seconds, rotated);
    assert.deepEqual({ at, look, lens, roll }, rotated);
    film.end();
    assert.deepEqual(wipes, [true]);
    assert.equal(film.scene, null);

    film.flight(from);
    film.end();
    film.end();
    assert.deepEqual(wipes, [true, false], 'Skipping the map paints the driveway once without a wipe');
  }
});

test('The drive preserves every paragraph and the short film uses ordered excerpts from the recording', () => {
  assert.equal(full.duration, 570);
  assert.equal(short.duration, 270);
  for (const [mode, film] of Object.entries(films)) {
    assert.deepEqual(
      film.parts.map((p) => p.id),
      story.map((s) => s.id),
    );
    for (const { index: i, start, duration } of film.parts) {
      const cues = film.cues.filter((c) => c.index === i);
      assert.ok(cues.length);
      if (mode === 'full') {
        for (const [p, line] of story[i].paragraphs.entries()) {
          assert.equal(cues.filter(c => c.paragraph === p).map(c => c.text).join(' '), line);
        }
      } else {
        let source = story[i].paragraphs.join(' ');
        for (const { text } of cues) {
          const at = source.indexOf(text);
          assert.ok(at >= 0, text);
          source = source.slice(at + text.length);
        }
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

test('The recording advances continuously and old saved times return to the same spot', () => {
  let previous = -1;
  for (let t = 0; t <= full.duration; t += .25) {
    const at = full.frame(t);
    assert.ok(at > previous, 'Animation stalled at ' + t);
    assert.ok(Math.abs(full.seconds(at) - t) < 1e-8, 'Bookmark drifted at ' + t);
    previous = at;
  }
  for (const { from, scene } of moments) assert.equal(full.frame(from), scene.from);
  assert.equal(previous, full.score.duration);
});

test('Every camera and both drives stay on the island, including the missed exit', () => {
  for (const [mode, film] of Object.entries(films)) {
    for (const p of film.parts) {
      assert.ok(Math.abs(film.sample(p.ring).s - chapters[p.index].s) < 1e-8);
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
      const cut = film.cuts.some(t => t > elapsed - .25 && t <= elapsed);
      assert.ok(Math.abs(position - previous) < 6 || (mode === 'short' && cut), 'Unplanned cut at ' + elapsed);
      if (cut) assert.ok(position > previous && lane === 0);
      furthest = Math.max(furthest, lane);
      backedUp ||= position < previous;
      previous = position;
      const car = (lane ? road.lanes[detour.lane] : road).at(lane || s, LANE);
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
          // The car keeps moving while we cut to a shop on the pavement.
          // A perfectly valid, stationary eye can end up inside its cabin.
          const dx = at[0] - car.x, dz = at[2] - car.z, dy = at[1] - car.y;
          const c = Math.cos(car.yaw), sn = Math.sin(car.yaw);
          assert.ok(dy < 0 || dy > CAR.height ||
            Math.abs(dx * c - dz * sn) > CAR.width / 2 || Math.abs(dx * sn + dz * c) > CAR.length / 2,
            mode + ' camera intersects the car at ' + elapsed);
        }
      }
    }
    assert.equal(furthest, detour.far);
    assert.ok(backedUp);
    assert.equal(previous, chapters.at(-1).s);
  }
});

test('All cutaways follow their sentence, leave the car free and yield to the first input', () => {
  assert.equal(road.length, 3900);
  assert.equal(full.cues.length, 107);
  assert.ok(Math.abs(full.parts[5].start - full.parts[2].start - 146.39) < .01);
  assert.equal(full.parts[5].from - full.parts[2].from, 993);
  assert.deepEqual(moments.map(m => m.id), ['drawing', 'reactor', 'search', 'walk', 'gate', 'diary', 'bookshop', 'ferry']);
  assert.deepEqual(moments.map(m => Math.round(m.from * 1000)), [74766, 106796, 124396, 181156, 226896, 383806, 469416, 565006]);
  assert.equal(moments.at(-1).end, full.duration);
  const walk = moments.find(m => m.id === 'walk');
  assert.ok(Math.abs(walk.s - 1193) < .2);
  assert.ok(walk.end > walk.cue.end, 'Stay for “She kept coming back”');
  assert.ok(Math.abs(full.sample(walk.end).s - 1218.88) < .2);
  for (const m of moments) {
    for (const input of ['steer', 'brake', 'tap', 'hold', 'calm']) {
      const g = guidedDrive();
      const options = { s: m.s, on: true, velocity: 2, steer: 0, brake: 0, calm: input === 'calm' };
      const start = g.step(m.from - .01, .02, options);
      assert.equal(start.shot, input === 'calm' ? null : m);
      assert.equal(full.sample(start.time).cue, m.cue);
      if (input === 'tap') assert.ok(g.interrupt());
      const next = g.step(start.time, .02, { ...options, [input]: 1 });
      assert.equal(next.shot, input === 'hold' ? m : null);
      assert.equal(full.sample(next.time).cue, m.cue);
      g.step(next.time, .1, { ...options, velocity: -2 });
      assert.equal(g.step(next.time + .1, .1, options).shot, null, 'No replay after reversing');
    }
  }
});

test('A slower drive and a detour keep every sentence, with time for speech to finish', () => {
  const guide = guidedDrive();
  const cues = [], shots = [];
  let time = 0, s = 3, velocity = 0;
  for (let step = 0; step < 25000 && time < full.duration; step++) {
    const off = step > 2000 && step < 2200;
    const result = guide.step(time, .1, { s, velocity, on: !off, steer: 0, brake: 0 });
    time = result.time;
    const { cue } = full.sample(time);
    if (cue && cue !== cues.at(-1)) cues.push(cue);
    if (result.shot && result.shot !== shots.at(-1)) shots.push(result.shot);
    velocity = off ? 0 : Math.min(4, result.limit);
    s += velocity * .1;
  }
  assert.equal(time, full.duration);
  assert.deepEqual(cues, full.cues);
  assert.deepEqual(shots, moments);
  const at = full.cues[6].end - .01;
  const stopped = { s: progress(at), velocity: 0, on: true };
  const waiting = guide.step(at, .1, stopped);
  assert.equal(full.sample(waiting.time).cue, full.cues[6]);
  assert.equal(guide.step(waiting.time, .1, stopped).time, waiting.time);
  assert.equal(full.sample(guide.step(waiting.time, .1, { ...stopped, velocity: 3 }).time).cue, full.cues[7]);
});

// Use the real fragment and history machinery. The harness holds animation
// frames, so keyboard activation also avoids the landing's double-tap guard.
async function readChapter(page, scope, { id, title }, back = true) {
  const selector = scope + ' [data-chapter-link]', book = page.locator(selector);
  const hash = back ? new URL(page.url()).hash : '#world';
  const position = () => page.evaluate(() => {
    const { visit, island, clock } = window.hand;
    return [clock.cinema, visit.movie.guided, visit.movie.time, island.at.s];
  });
  const before = await position();
  assert.equal(await book.getAttribute('href'), '#' + id);
  assert.equal(await book.getAttribute('aria-label'), 'Read chapter “' + title + '”');
  await book.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(id => document.documentElement.dataset.view === 'story' &&
    location.hash === '#' + id && document.activeElement.id === id, id, { polling: 30 });
  const heading = await page.locator('#' + id + '-title').boundingBox();
  const bar = await page.locator('.story-bar').boundingBox();
  assert.ok(heading.y >= bar.y + bar.height - 1 && heading.y < page.viewportSize().height, title + ' is visible below the header');
  if (back) await page.goBack();
  else await page.getByRole('link', { name: 'Back to the island', exact: true }).evaluate(el => el.click());
  await page.waitForFunction(({ selector, hash }) => document.documentElement.dataset.view === 'island' &&
    location.hash === hash && document.activeElement === document.querySelector(selector), { selector, hash }, { polling: 30 });
  assert.deepEqual(await position(), before, 'reading keeps the same drive or film and position');
}

// The picture extends outside the window on iPhone. Compare road and
// lettering in page coordinates, including the part behind the browser.
async function checkFarewell({ page, ask, pass, hold }, sizes) {
  await pass(16, { blind: true, dt: .08 });
  for (const [width, height] of sizes) {
    // Let the HUD's ResizeObserver finish on its own animation frame.
    await hold(false);
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
    await hold();
    await pass(.35, { blind: true });
    const room = await ask(({ island }) => {
      const { camera, road, stage } = island, frame = stage.renderer.domElement.getBoundingClientRect();
      const point = camera.position.clone();
      let edge = Infinity, first = Infinity;
      for (let s = 0; s <= road.length; s += 5) {
        const { x, y, z } = road.at(s);
        point.set(x, y, z).project(camera);
        const u = frame.x + (1 + point.x) * frame.width / 2, v = frame.y + (1 - point.y) * frame.height / 2;
        edge = Math.min(edge, u, innerWidth - u, v, innerHeight - v);
        first = Math.min(first, v);
      }
      for (const a of document.querySelector('.page').getAnimations({ subtree: true })) {
        if (Number.isFinite(a.effect.getComputedTiming().endTime)) a.finish();
      }
      const rect = selector => document.querySelector('.ending ' + selector).getBoundingClientRect();
      const label = rect('.last'), name = rect('.mark'), link = rect('.ways span'), dial = rect('.disc');
      return { edge, sky: label.top, caption: first - label.bottom, links: Math.max(link.left - name.right, link.top - name.bottom), dial: dial.left - link.right };
    });
    for (const [part, gap] of Object.entries(room)) assert.ok(gap > 2, width + 'x' + height + ' clearance for ' + part + ': ' + gap);
  }
  await page.locator('.ending .disc').evaluate(el => el.click());
  await pass(14, { blind: true, dt: .08 });
  assert.ok(await ask(({ island, visit }) => visit.state === 'drive' && island.camera.near === .3 && island.at.s < 10), 'Explore again returns to London with the normal lens');
}

test('The iPhone film controls fit between the browser bars, open the current chapter and skip forward to the final line', async () => {
  const site = await openSite();
  try {
    const session = await site.open({
      kind: 'phone',
      path: '/#world/full',
      viewport: { width: 430, height: 777 },
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',
      // iPhone reports portrait screen dimensions even after rotation.
      prepare: page => page.addInitScript(() => {
        Object.defineProperties(screen, { width: { value: 430 }, height: { value: 932 } });
      }),
    });
    const { page, ask, pass } = session;
    for (const [width, height, mode] of [[430, 777, 'full'], [932, 368, 'full'], [430, 850, 'short']]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => document.querySelector('#world .hud').clientHeight === innerHeight, null, { polling: 30 });
      await ask(({ visit }, mode) => visit.movie.start(mode), mode);
      await pass(.2, { blind: true });
      const box = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const shade = selector => getComputedStyle(document.querySelector(selector), '::before');
        const world = rect('#world'), rail = rect('.projection .timeline div');
        return {
          railGap: innerHeight - (rail.top + rail.height / 2),
          buttonHeight: rect('.projection .controls').height,
          top: world.top, bottom: world.bottom,
          start: rect('.playing').top + parseFloat(shade('.playing').top),
          end: rect('.projection-foot').bottom - parseFloat(shade('.projection-foot').bottom),
          title: rect('.projection .marquee').top, controls: rect('.projection .controls').bottom,
        };
      });
      assert.ok(box.top < 0 && box.bottom > height, 'simulated Safari must show the extended canvas');
      assert.ok(box.start <= box.top && box.end >= box.bottom, JSON.stringify(box));
      assert.ok(box.title >= 0 && box.controls <= height, JSON.stringify(box));
      if (width > height) {
        await ask(({ visit }, t) => visit.movie.seek(t), full.cues[2].from + .25);
        await pass(.1, { blind: true });
        const layout = selector => page.locator(selector + ' .caption-stack').evaluate(stack => {
          const nav = stack.querySelector('.caption-nav').getBoundingClientRect();
          const text = stack.getBoundingClientRect();
          const bar = document.querySelector('.projection .timeline').getBoundingClientRect();
          return { first: nav.left, last: nav.right, base: nav.bottom, timeline: bar.top, begin: text.left, end: text.right };
        });
        const film = await layout('.projection');
        assert.ok(film.first >= film.end && film.last <= width && film.base <= film.timeline, JSON.stringify(film));
        await ask(({ visit }) => visit.movie.takeWheel());
        await pass(.1, { blind: true });
        const drive = await layout('.hud');
        assert.ok(drive.first >= 0 && drive.last <= drive.begin && drive.end <= width * .56, JSON.stringify(drive));
        continue;
      }

      assert.ok(box.railGap >= 54 && box.railGap <= 60 && box.buttonHeight >= 44, JSON.stringify(box));
      const film = films[mode], chapter = film.parts.at(-2), next = page.locator('.projection [data-show=next]');
      const frame = () => pass(.1, { blind: true });
      await ask(({ visit }, index) => { visit.movie.pause(true); visit.movie.chapter(index); }, chapter.index);
      await frame();
      await readChapter(page, '.projection', chapter);
      assert.equal(await next.getAttribute('aria-label'), 'Next chapter');
      await next.evaluate(el => el.click());
      await frame();
      assert.equal(await ask(({ visit }) => visit.movie.time), film.parts.at(-1).start);
      assert.equal(await next.getAttribute('aria-label'), 'Skip to final line');
      await next.evaluate(el => el.click());
      await frame();
      assert.equal(await ask(({ visit }) => visit.movie.time), film.cues.at(-1).from);
      assert.ok(await next.isDisabled());
      await ask(({ visit }, t) => visit.movie.seek(t), film.duration - 3);
      await frame();
      await next.evaluate(el => el.click());
      assert.equal(await ask(({ visit }) => visit.movie.time), film.duration - 3, 'Next cannot rewind the ending');
      await ask(({ visit }, index) => visit.movie.chapter(index), chapter.index);
      await frame();
      assert.ok(await next.isEnabled());

      await ask(({ visit }) => visit.movie.takeWheel());
      await frame();
      const drive = await page.evaluate(() => {
        const rect = selector => document.querySelector('.hud .track ' + selector).getBoundingClientRect();
        const road = rect('.road'), tools = rect('.tools');
        return { gap: innerHeight - (road.top + road.height / 2), touch: road.height, height: tools.height, space: tools.top - road.bottom };
      });
      assert.ok(drive.gap >= 65 && drive.gap <= 72, JSON.stringify(drive));
      assert.ok(drive.touch >= 40 && drive.height >= 44 && drive.space >= 0, JSON.stringify(drive));
    }
    // The first steering hint and the outgoing London caption share a slot.
    await ask(({ visit }, t) => visit.movie.start('full', t), full.cues[1].from - .6);
    await pass(.1, { blind: true });
    assert.equal(await page.locator('.hud[data-marked], .hud button.mark.on').count(), 0, 'no stamp from the previous chapter can hide the steering hint');
    assert.ok(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('island-passport'))?.places ?? {}).length > 0), 'the film still earns stamps');
    await ask(({ visit }) => visit.movie.takeWheel());
    await page.locator('[data-tell=wheel]').evaluate(el => el.click());
    const hint = page.locator('[data-hint=auto-touch]');
    assert.ok(await hint.isVisible());
    await pass(.8, { blind: true });
    assert.equal(await page.locator('.hud .caption-past').textContent(), full.cues[0].text);
    assert.ok(await hint.isHidden(), 'the hint clears the departing sentence');
    await page.keyboard.press('[');
    assert.ok(await page.locator('.hud [data-caption=current]').isVisible());
    assert.ok(await hint.isHidden(), 'the hint clears the return button');

    await ask(({ visit }, t) => visit.movie.start('full', t), full.duration - 2);
    await checkFarewell(session, [[430, 777], [932, 365], [430, 865]]);
    assert.deepEqual(session.problems, []);
  } finally {
    await site.close();
  }
});

test('A new driving stamp clears both phone controls and opens its own passport page', async () => {
  const site = await openSite();
  try {
    const { page, pass } = await site.open({ kind: 'phone' });
    await page.keyboard.down('ArrowUp');
    await pass(full.parts[0].ring + 2, { dt: .05, blind: true });
    await page.keyboard.up('ArrowUp');
    const mark = page.locator('.hud button.mark.on[data-find=harbor]');
    await mark.waitFor({ state: 'visible', timeout: 4000 });
    for (const [width, height] of [[390, 844], [320, 568]]) {
      await page.setViewportSize({ width, height });
      const clear = await mark.evaluate(el => {
        const box = el.getBoundingClientRect();
        const overlaps = selector => {
          const r = document.querySelector(selector).getBoundingClientRect();
          return box.left < r.right && box.right > r.left && box.bottom > r.top && box.top < r.bottom;
        };
        const target = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return el.contains(target) && !['.projection .controls', '.projection [data-show=choose]', '.hud .caption-stack'].some(overlaps);
      });
      assert.ok(clear, 'tap area at ' + width + 'px');
    }
    await mark.evaluate(el => el.click());
    const stamp = page.locator('.passport .stamp').filter({ hasText: chapters[0].place });
    await stamp.waitFor({ state: 'visible', timeout: 4000 });
  } finally {
    await site.close();
  }
});

test('The pocket map keeps chapters and discoveries distinct after rotation and taps the correct chapter', async () => {
  const site = await openSite();
  try {
    const { page, ask, pass, hold } = await site.open({ kind: 'phone', pace: 5 });
    await page.evaluate(([chapters, finds]) => {
      const stamps = records => Object.fromEntries(records.map(({ id }) => [id, '2026-06-06']));
      localStorage.setItem('island-passport', JSON.stringify({ v: 1, places: stamps(chapters), discoveries: stamps(finds) }));
    }, [chapters, finds]);
    await ask(({ visit }) => { visit.movie.start('full'); visit.movie.pause(true); });
    await pass(.2, { blind: true });
    await page.locator('.projection [data-show=map]').evaluate(el => el.click());
    await hold(false);
    const chart = page.locator('#chart');
    for (const [width, height, layout] of [[390, 844, 'tall'], [844, 390, 'wide'], [320, 568, 'tall']]) {
      await page.setViewportSize({ width, height });
      const sheet = chart.locator('.view.' + layout);
      await page.waitForFunction(layout => {
        const sheet = document.querySelector('#chart .view.' + layout);
        return sheet.querySelector('.land') && sheet.clientWidth === parseFloat(sheet.style.getPropertyValue('--width'));
      }, layout, { polling: 30 });
      assert.equal(await chart.locator('.tale [data-jump]').count(), chapters.length);
      const marks = await sheet.locator('.point').evaluateAll(pins => pins.map(pin => {
        const rect = pin.getBoundingClientRect();
        return { id: pin.dataset.jump, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      }));
      assert.equal(marks.length, chapters.length + finds.length);
      for (const [i, mark] of marks.entries()) {
        assert.ok(mark.x > 0 && mark.x < width && mark.y > 0 && mark.y < height, mark.id);
        for (const other of marks.slice(0, i)) {
          assert.ok(Math.hypot(mark.x - other.x, mark.y - other.y) > 14, mark.id + ' overlaps ' + other.id);
        }
      }
    }
    await chart.locator('.tale [data-jump=workshop]').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.jump), 'market');
    const label = await chart.locator('.tall [data-jump=market] .label').boundingBox();
    assert.ok(label.x >= 0 && label.x + label.width <= 320, 'long name fits at the left edge');
    await page.waitForFunction(() => performance.now() > document.querySelector('#world').deaf, null, { polling: 50 });
    const pin = await chart.locator('.tall [data-jump=mountains]').boundingBox();
    await page.touchscreen.tap(pin.x + pin.width / 2, pin.y + pin.height / 2);
    await chart.waitFor({ state: 'hidden', timeout: 4000 });
    const at = await ask(({ visit }) => visit.movie.time);
    assert.ok(Math.abs(at - full.parts.find(p => p.id === 'mountains').start) < 1, 'tap seeks to 52 laps');

    // Open the book for the first time and turn the page during the cover
    // animation. This used to interrupt the timer and strand the cover.
    await page.locator('.projection [data-show=map]').evaluate(el => el.click());
    await chart.locator('[data-paper=passport]').evaluate(el => el.click());
    const book = page.locator('#passport');
    await book.locator('.cover').waitFor({ state: 'visible', timeout: 4000 });
    await page.keyboard.press('ArrowRight');
    await book.locator('[data-leaf=one]').waitFor({ state: 'visible', timeout: 4000 });
    assert.ok(await book.locator('.cover').isHidden());
    assert.equal(await book.locator('.stamp').count(), chapters.length + finds.length);
    // Only this isolated test profile is cleared. All entry points, including
    // the keyboard list, must agree about the new, unmarked passport.
    for (let i = 0; i < 10 && !await book.locator('[data-leaf=remarks]').isVisible(); i++) {
      const folio = await book.locator('[data-folio]').textContent();
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(last => document.querySelector('#passport [data-folio]').textContent !== last, folio, { polling: 30, timeout: 2500 });
    }
    const tear = book.locator('[data-tear]');
    assert.ok(await tear.isVisible());
    await tear.evaluate(el => el.click());
    assert.equal(await book.locator('.stamp').count(), chapters.length + finds.length, 'first press only asks');
    await tear.evaluate(el => el.click());
    assert.equal(await book.locator('.stamp').count(), 0);
    assert.equal(await book.locator('.impression:not([hidden])').count(), chapters.length);
    await book.locator('[data-paper=map]').evaluate(el => el.click());
    assert.equal(await chart.locator('[data-find], .beside button').count(), 0);
  } finally {
    await site.close();
  }
});

test('The original landing opens the player, which pauses, seeks, resumes and hands back the wheel', async () => {
  const site = await openSite();
  try {
    const session = await site.open({
      prepare: page => page.addInitScript(() => {
        localStorage.setItem('island-biography-v1', JSON.stringify({ mode: 'short', elapsed: 112 }));
      }),
    }),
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
    const paintedAt = metres => ask(({ island }, s) => {
      const { x, z } = island.road.at(s ?? island.at.s);
      return island.look.arrival.reached(x, z, 1);
    }, metres);
    assert.ok(await ask(({ visit }) => visit.movie.choosing));
    // A returning visitor gets a fifth button below the introduction.
    const original = page.viewportSize();
    assert.ok(await page.locator('[data-show=resume]').isVisible());
    for (const [width, height] of [[390, 844], [568, 320]]) {
      await page.setViewportSize({ width, height });
      const gap = await page.evaluate(() => document.querySelector('.choose').getBoundingClientRect().top -
        document.querySelector('.hud .caption-stack').getBoundingClientRect().bottom);
      assert.ok(gap >= 12, width + 'px landing clearance above the choices: ' + gap);
    }
    await page.setViewportSize(original);
    assert.ok(await paintedAt(), 'the driveway is painted');
    const staysDry = await ask(({ island }) => {
      const { x, z } = island.road.at(20);
      const verge = { min: { x: x - 1, z: z - 1 }, max: { x: x + 1, z: z + 1 } };
      // Let the paint settle without advancing the car or the menus.
      for (let i = 0; i < 140; i++) {
        island.paint();
        island.look.arrival.update(.1);
        if (!island.look.arrival.finished(verge)) return false;
      }
      return true;
    });
    assert.ok(staysDry, 'waiting after a skipped descent does not erase the driveway');
    assert.equal(await paintedAt(98), false, 'the far side of London is still a drawing');
    await page.locator('.choose [data-show=full]').press('Enter');
    assert.ok(await page.locator('#world:focus').count(), 'the island receives focus as the chooser closes');
    await step(5);
    const first = await snapshot();
    assert.equal(first.mode, 'full');
    assert.ok(await paintedAt(2816), 'distant film subjects have their paint');
    assert.equal(first.caption, full.cues[0].text);
    assert.ok(await page.locator('.projection .caption-nav').isHidden());
    await action('play');
    await step(1);
    assert.equal((await snapshot()).time, first.time);
    // Looking ahead must not disturb the film. The chapter boundaries
    // and the slider use the same coordinate, even at phone widths.
    for (const viewport of [{ width: 375, height: 812 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(viewport);
      const starts = await page.locator('.projection .timeline').evaluate(line => {
        const { left, width } = line.getBoundingClientRect();
        return [...line.querySelectorAll('i')].map(p => (p.getBoundingClientRect().left - left) / width);
      });
      assert.equal(starts.length, full.parts.length);
      starts.forEach((start, i) => assert.ok(Math.abs(start * full.duration - full.parts[i].start) < .1));
    }
    const input = page.locator('.projection input'), tip = page.locator('.seek-preview');
    const track = await input.boundingBox();
    for (const fraction of [.001, .52, .999]) {
      const clientX = track.x + fraction * track.width;
      await input.dispatchEvent('pointermove', { clientX, pointerType: 'mouse' });
      const panel = await tip.boundingBox();
      assert.ok(panel && panel.x >= track.x - 1 && panel.x + panel.width <= track.x + track.width + 1);
      assert.ok((await tip.innerText()).includes(full.sample(fraction * full.duration).part.title));
    }
    await input.dispatchEvent('pointerleave');
    assert.ok(await tip.isHidden());
    await page.setViewportSize(original);
    assert.equal((await snapshot()).time, first.time);
    // Browsing earlier lines holds the current shot. Returning to a
    // deliberately paused film must leave it paused.
    await ask(({ visit }, t) => visit.movie.seek(t), full.cues[2].from + .2);
    await step();
    const held = await snapshot();
    const captionStep = (button) => click('.caption-stack [data-caption=' + button + ']:visible');
    await captionStep('previous');
    assert.equal((await snapshot()).caption, full.cues[1].text);
    await page.keyboard.press('[');
    assert.equal((await snapshot()).caption, full.cues[0].text);
    assert.ok(await page.locator('.projection [data-caption=previous]').isDisabled());
    await page.keyboard.press(']');
    await captionStep('next');
    await step();
    assert.deepEqual(await snapshot(), held);
    await captionStep('previous');
    for (const mark of [349, 86, 172, 276, 610, 616, 617, 624, 811, 450, 721, 33]) {
      const t = Math.round(full.seconds(mark) * 10) / 10;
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
      assert.ok(await page.locator('.projection [data-caption=current]').isHidden());
      assert.equal(await page.locator('.projection .caption-past').textContent(), '');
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
    assert.ok(Math.abs((await snapshot()).time - full.parts[4].start) < 0.2);
    await action('next');
    await step();
    const reached = await snapshot();
    assert.ok(Math.abs(reached.time - full.parts[5].start) < 0.2);
    await page.locator('.projection .tools [data-show=drive]').press('Enter');
    assert.ok(await page.locator('#world:focus').count(), 'Tab starts with driving controls after a film handoff');
    await step();
    assert.ok(await ask(({ visit }) => visit.movie.guided));
    assert.ok(await paintedAt(), 'a film handover settles the road under the wheels');
    assert.equal(await paintedAt(2816), false, 'watching the film did not paint the entire drive');
    assert.equal((await snapshot()).caption, reached.caption);
    await page.locator('[data-show=choose]').press('Enter');
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('.choose [data-show=drive]:focus').count(), 'Tab reaches the new choices');
    assert.match(await page.locator('[data-show=resume]').textContent(), /Resume drive/);
    const parked = await ask(({ island }) => island.at.s);
    await ask(({ island }) => island.goTo({ id: 'harbor' }, 16));
    await action('resume');
    await step();
    assert.ok(Math.abs((await snapshot()).time - reached.time) < 0.5);
    assert.ok(await ask(({ visit }) => visit.movie.guided));
    assert.ok(Math.abs(await ask(({ island }) => island.at.s) - parked) < 0.5);
    await page.keyboard.press('Escape');
    await step();
    assert.equal((await snapshot()).mode, null);
    await readChapter(page, '.hud', full.sample(reached.time).part);
    await action('choose');
    // Approach in the full film, take the wheel with the accelerator still
    // pressed, then turn. The shot must end without losing the same line.
    for (const m of moments) {
      await action('full');
      await ask(({ visit }, t) => visit.movie.seek(t), m.from - .45);
      await step(.1);
      await page.keyboard.down('ArrowUp');
      await step(.9);
      assert.equal(await ask(({ visit }) => visit.movie.moment), m.id);
      const steering = () => ask(({ island }) => island.car.steer);
      const initial = await steering();
      await page.keyboard.down('ArrowLeft');
      await step(.1);
      assert.equal(await ask(({ visit }) => visit.movie.moment), null);
      // A tap moves the car left within its lane. On a tight right bend
      // this reduces the steering angle before a sustained press takes over.
      assert.ok(await steering() < initial - .04, `${m.id}: wheels respond immediately to left input`);
      assert.equal(await page.locator('.hud .beat .line').textContent(), m.cue.text);
      await step(1.2);
      assert.ok(await steering() < 0, `${m.id}: holding left overrides lane guidance`);
      await page.keyboard.up('ArrowLeft');
      await page.keyboard.up('ArrowUp');
      await step(.3);
      await action('choose');
    }
    await action('full');
    await ask(({ visit }, t) => visit.movie.seek(t), full.cues[2].from - .2);
    await step(.1);
    await action('drive');
    await page.keyboard.down('ArrowUp');
    await step(.6);
    const position = () => ask(({ visit, island }) => [visit.movie.time, island.at.s]);
    const live = await position();
    assert.equal(await page.locator('.hud .caption-past').textContent(), full.cues[1].text);
    await captionStep('previous');
    await captionStep('previous');
    await step(.8);
    assert.deepEqual(await position(), live);
    assert.equal(await page.locator('.hud .beat .line').textContent(), full.cues[0].text);
    await captionStep('current');
    assert.equal(await page.locator('.hud .beat .line').textContent(), full.cues[2].text);
    await step(.4);
    assert.ok((await position())[0] > live[0]);
    await page.keyboard.up('ArrowUp');
    // Jump to a chapter whose first metre is reached by interpolation.
    const stops = page.locator('.hud .milestone');
    assert.equal(await stops.count(), full.parts.length);
    await stops.first().focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.jump), full.parts[2].id);
    await page.keyboard.press('Enter');
    await step(.3);
    await ask(({ island }) => island.chase.skip());
    await step(6);
    assert.ok(await ask(({ visit }) => visit.movie.guided));
    assert.equal(await page.locator('.hud .milestone[aria-current="step"]').getAttribute('data-jump'), full.parts[2].id);
    assert.equal(await page.locator('.hud .track .who').textContent(), full.parts[2].title);
    await readChapter(page, '.hud', full.parts[2], false);
    await action('choose');
    await action('short');
    await step();
    assert.equal((await snapshot()).mode, 'short');
    await ask(({ visit }, t) => visit.movie.seek(t), short.cues[1].from - .1);
    await step(.4);
    const echo = page.locator('.projection .caption-past');
    assert.equal(await echo.textContent(), short.cues[0].text);
    await click('.projection .caption-past');
    assert.equal((await snapshot()).caption, short.cues[0].text);
    await action('play');
    assert.equal((await snapshot()).paused, false);
    assert.equal((await snapshot()).caption, short.cues[1].text);
    await echo.evaluate(el => el.getAnimations().forEach(a => a.finish()));
    await page.waitForFunction(() => !document.querySelector('.projection .caption-past').textContent, null, { polling: 30 });
    await ask(({ visit }) => visit.movie.seek(268));
    await step(3);
    assert.equal((await snapshot()).state, 'end');
    assert.equal(await ask(({ visit }) => visit.movie.hasProgress), false);
    await checkFarewell(session, [[1280, 800], [640, 510], [320, 568], [768, 1024]]);
    assert.deepEqual(session.problems, []);
    await session.close();
  } finally {
    await site.close();
  }
});

test('The walk keeps the portrait above the captions, then follows her up the lane', async () => {
  const site = await openSite();
  try {
    const { ask, pass, until, page, problems } = await site.open({ kind: 'phone' });
    const seek = async t => {
      await ask(({ visit }, time) => {
        visit.movie.seek(time);
        visit.movie.pause(true);
      }, t);
      await pass(.25, { dt: .05 });
    };
    await ask(({ visit }) => visit.movie.start('full'));
    await seek(182.4);
    await until('Painted coat', () =>
      window.hand.island.look.scene.userData.walker?.getObjectByName('Chapel lane • portrait')?.material.uniforms.woven.value);
    const frame = () => ask(({ island }) => {
      const walker = island.look.scene.userData.walker;
      const head = walker.getObjectByName('Chapel lane • portrait');
      const screen = (x, y, z) => head.localToWorld(head.position.clone().set(x,y,z)).project(island.camera);
      const left = screen(-40,134,123), right = screen(40,134,123), chin = screen(0,13,123);
      return { left: left.x, right: right.x, chin: chin.y, brow: screen(0,183,136).y,
        visible: walker.visible && head.visible, position: walker.position.toArray(),
        gaze: head.material.uniforms.expression.value.y, blink: head.material.uniforms.closed.value };
    });
    for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(viewport);
      await seek(181.65);
      const first = await frame();
      await seek(184.8);
      const last = await frame();
      assert.ok(last.gaze > first.gaze, 'She lifts her gaze from the path toward the door');
      for (const p of [first, last]) {
        assert.ok(p.blink >= 0 && p.blink <= 1);
        assert.ok(p.visible && p.left > -1 && p.right < 1 && p.right - p.left > .08);
        assert.ok(p.brow < .9 && p.chin > -.43 && p.brow > p.chin);
      }
      await seek(187);
      const wide = await frame();
      assert.ok(wide.visible && Math.abs(wide.right - wide.left) < .08);
      assert.ok(Math.hypot(...wide.position.map((n,i) => n-first.position[i])) > 4);
      await seek(181.65);
      const replay = await frame();
      assert.deepEqual(replay.position, first.position);
      assert.equal(replay.gaze, first.gaze);
      assert.equal(replay.blink, first.blink);
    }
    assert.deepEqual(problems, []);
  } finally {
    await site.close();
  }
});

test('The recorded voice follows both edits, the wheel, mute and the map', async (t) => {
  const site = await openSite();
  try {
    const requests = [];
    const { page, ask, pass, problems } = await site.open({
      prepare(page) {
        page.on('request', r => {
          if (r.url().includes('/narration/')) requests.push(new URL(r.url()).pathname);
        });
        return page.addInitScript(() => {
          localStorage.setItem('island-sound', 'off');
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function () {
            if (this.src.includes('/narration/')) window.voice = this;
            return play.call(this);
          };
        });
      },
    });
    const click = name => page.locator('.projection [data-show=' + name + ']:visible').evaluate(el => el.click());
    const paused = () => page.evaluate(() => window.voice.paused);
    const ready = async (mode, at) => {
      await page.waitForFunction(({ mode, at }) => {
        const a = window.voice;
        return a?.currentSrc.endsWith(mode === 'short' ? '/ben-short.m4a' : '/ben-journey.m4a') && !a.paused && !a.seeking &&
          a.readyState >= 3 && a.currentTime >= at && a.currentTime < at + 1;
      }, { mode, at }, { polling: 20, timeout: 10000 });
      assert.ok(Math.abs(await page.evaluate(() => window.voice.duration) - films[mode].duration) < .1);
    };
    await click('full');
    await pass(.2, { blind: true });
    assert.deepEqual(requests, [], 'a muted visit loads no voice tracks');
    if (await page.locator('[data-show=voice]').isHidden()) {
      t.skip('Browser has no AAC decoder');
      return;
    }
    await click('sound');
    await ready('full', 0);
    const first = await page.evaluate(() => window.voice.currentTime);
    await page.waitForFunction(t => window.voice.currentTime > t + .1, first, { polling: 30, timeout: 4000 });
    await click('play');
    assert.ok(await paused());
    const reactor = moments.find(m => m.id === 'reactor').from;
    await ask(({ visit }, t) => visit.movie.seek(t), reactor);
    assert.ok(await paused());
    await click('play');
    await ready('full', reactor);
    await click('speed');
    assert.equal(await page.evaluate(() => window.voice.playbackRate), 1.25);
    await click('voice');
    assert.ok(await paused());
    assert.equal(await ask(({ sound }) => sound.playing), true, 'the microphone leaves ambience playing');
    await click('voice');
    await ready('full', reactor);
    await click('sound');
    assert.ok(await paused());
    await click('sound');
    await ready('full', reactor);
    await ask(({ visit }) => visit.movie.cover(true));
    assert.ok(await paused());
    await ask(({ visit }) => visit.movie.cover(false));
    await pass(.1, { blind: true });
    await ready('full', reactor);
    await click('drive');
    assert.ok(await ask(({ visit }) => visit.movie.guided));
    assert.equal(await page.evaluate(() => window.voice.playbackRate), 1);
    await ready('full', reactor);
    await ask(({ visit }) => visit.movie.leave(false));
    assert.ok(await paused());
    await ask(({ visit }) => visit.movie.start('short', 166.55));
    await ready('short', 166.55);
    await ask(({ visit }) => visit.movie.leave(false));
    assert.ok(await paused());
    assert.deepEqual([...new Set(requests)], ['/narration/ben-journey.m4a', '/narration/ben-short.m4a']);
    assert.deepEqual(problems, []);
  } finally {
    await site.close();
  }
});
