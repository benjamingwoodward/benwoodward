// npm run test:ambience after the build, with CHROMIUM_PATH as in test:drive.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { openSite } from './island.mjs';
import { makeLine } from '../src/world/road.js';
import { beds, join, levels, sources } from '../src/world/sound/ambience.js';
import { winterAt, nightAt } from '../src/world/sound/around.js';

const info = JSON.parse(await readFile('public/world/island.json', 'utf8'));
const points = sources(info);
const road = makeLine(info.road, []);
const weather = { coast: 90, seaSide: 0, far: 0, sheltered: 1, afloat: 0 };
const at = (s, more, ear = road.at(s)) => levels(points, ear, { ...weather, night: nightAt(s), winter: winterAt(s), ...more });

test('The orchard, falls and café are anchored in the world, including off-road and in reverse', () => {
  const ear = road.at(1618.3);
  const [loud, left] = at(1618.3).falls;
  assert.ok(loud > .43 && left < -.6);
  assert.ok(at(1618, {}, { ...ear, yaw: ear.yaw + Math.PI }).falls[1] > .6);
  assert.equal(at(1590, { night: nightAt(1618.3) }, ear).falls[0], loud);
  assert.ok(at(1590).falls[0] < loud && at(1590).falls[0] > 0);
  assert.ok(at(1710).falls[1] > 0); // across the switchback on the right
  assert.equal(at(1920).falls[0], 0);
  assert.ok(at(424).grove[0] > .25);
  assert.ok(at(746).town[0] > .2);
  assert.equal(at(746, {}, road.at(400)).town[0], 0);
});

test('The frozen shore stays quiet, the storm eases and the overlap stays bounded', () => {
  assert.ok(at(50, { coast: 5 }).shore[0] > .4);
  assert.equal(at(1150, { coast: 5 }).shore[0], 0);
  assert.ok(at(1150).snow[0] > .3);
  assert.ok(at(1465, { storm: { rain: .7 } }).rain[0] > .3);
  assert.equal(at(1465, { storm: { rain: 0 } }).rain[0], 0);
  for (let s = 0; s <= 3900; s += 2) {
    const mix = at(s, { coast: 8, storm: { rain: .37 } });
    assert.ok(Math.hypot(...beds.map(n => mix[n][0])) <= .52001);
    for (const [gain, pan] of Object.values(mix)) assert.ok(gain >= 0 && Math.abs(pan) <= 1);
  }
});

test('Loop wrap follows consecutive samples, beyond the encoder padding', () => {
  const input = Float32Array.from({ length: 2000 }, (_, i) => Math.sin(i * .04));
  const raw = { length: input.length, sampleRate: 1000, getChannelData: () => input };
  const context = { createBuffer: (_, length) => {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  } };
  const data = join(context, raw).getChannelData(0);
  assert.equal(data.at(-1), input[75 + data.length - 1]);
  assert.equal(data[0], input[75 + data.length]);
  assert.equal(data[279], input[75 + 279]);
});

test('A real drive waits for sound, decodes all six local loops, and honours mute', async () => {
  const site = await openSite();
  const requests = [];
  try {
    const session = await site.open({ drives: false, prepare: async page => {
      page.on('response', response => {
        const path = new URL(response.url()).pathname;
        if (path.startsWith('/audio/')) requests.push([path, response.status()]);
      });
      await page.addInitScript(() => {
        localStorage.setItem('island-sound', 'off');
        const start = AudioBufferSourceNode.prototype.start;
        window.ambienceLoops = [];
        AudioBufferSourceNode.prototype.start = function(...args) {
          if (this.loop && this.buffer?.duration > 8 && this.buffer?.duration < 15) {
            window.ambienceLoops.push(this.buffer.duration);
          }
          return start.apply(this, args);
        };
      });
    } });
    await session.ready();
    await session.start();
    await session.pass(.6, { blind: true });
    assert.deepEqual(requests, []);
    assert.ok(await session.ask(async ({ sound }) => await sound.start()));
    for (const s of [258, 424, 746, 1140, 1618.3]) {
      await session.ask(({ island }) => { island.chase.skip(); island.auto.stop(); });
      await session.ask(({ island }, s) => { island.drive.place(s, .5, island.road.at(s).yaw); island.cut(); }, s);
      await session.pass(.5, { blind: true });
      await session.page.waitForTimeout(230);
      await session.pass(.4, { blind: true });
    }
    await session.ask(({ visit }) => { visit.movie.start('full'); visit.movie.seek(347.2); });
    await session.pass(.5, { blind: true });
    await session.page.waitForTimeout(280);
    await session.pass(.6, { blind: true });
    const played = await session.page.evaluate(() => window.ambienceLoops);
    assert.deepEqual(requests.sort(), beds.map(n => ['/audio/' + n + '.mp3', 200]).sort());
    for (const seconds of [11.93, 13.94, 13.78, 14.42, 8.88, 12.7]) {
      assert.ok(played.some(n => Math.abs(n - seconds + .43) < .07), JSON.stringify({ seconds, played }));
    }
    assert.equal(await session.ask(({ sound }) => { sound.mute(true); return sound.playing; }), false);
    assert.equal(await session.page.evaluate(() => localStorage.getItem('island-sound')), 'off');
    assert.deepEqual(session.problems, []);
    await session.close();
  } finally { await site.close(); }
});
