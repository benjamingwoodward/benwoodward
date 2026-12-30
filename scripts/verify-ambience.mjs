// npm run test:ambience after the build, with CHROMIUM_PATH as in test:drive.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { openSite } from './island.mjs';
import { makeLine } from '../src/world/road.js';
import { Ambience, beds, join, levels, sources } from '../src/world/sound/ambience.js';
import { make } from '../src/world/sound/make.js';
import { Around, winterAt, nightAt } from '../src/world/sound/around.js';
import { direct } from '../src/world/voyage/shots.js';
import { full, short, moments } from '../src/world/voyage/playback.js';
const gate = moments.find(m => m.id === 'gate');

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

test('Ambient layers use continuous recordings and the station board only turns once', () => {
  const around = new Around({ filter: () => ({ connect() {} }) }, null, info);
  const loops = [...Object.values(around.water), ...Object.values(around.air), around.rain, ...around.things.map(t => t.sound)];
  for (const name of new Set(loops.map(loop => loop.name))) {
    assert.equal(make(name, true).loop, true, name);
  }
  assert.equal(make('departures', true).loop, false);
});

test('Wind follows the trees and the frozen forest has no breaking surf', () => {
  const pine = at(1151).snow;
  assert.ok(pine[0] > 1.5 * at(1261).snow[0]);
  const ear = road.at(1151);
  assert.ok(pine[1] * at(1151, {}, { ...ear, yaw: ear.yaw + Math.PI }).snow[1] < 0);
  const around = new Around({ now: 1, shelf: { get() {} }, filter: () => ({ connect() {} }), ease() {} }, null, info);
  const water = {};
  for (const [name, loop] of Object.entries(around.water)) loop.set = gain => { water[name] = gain; };
  around.ear = road.at(1175);
  around.listen({ s: 1175, winter: 1, night: 0 });
  assert.equal(water.sea, 0);
  assert.equal(water.surf, 0);
  assert.ok(water.river < .02);
  assert.ok(!around.things.some(source => source.also?.[0] === 'file'));
});

test('The opening flight leaves close-up recordings unloaded until touchdown', () => {
  const field = new Ambience({ filter: () => ({ connect() {}, frequency: {} }), ease() {} });
  field.points = points;
  const asked = [];
  field.get = name => { asked.push(name); };
  const quay = { ...weather, coast: 3, winter: 0, night: 0 };
  field.listen(road.at(250), { ...quay, airborne: true });
  field.listen(road.at(1150), { ...quay, winter: 1, airborne: true });
  assert.deepEqual(asked, []);
  field.listen(road.at(250), quay);
  assert.ok(asked.includes('shore'));
});

test('A paused film follows a seek and keeps checking for newly decoded recordings', () => {
  const desk = { now: 1, shelf: { get() {} }, filter: () => ({ connect() {} }), ease() {} };
  const heard = [];
  const around = new Around(desk, { listen(ear, where) { heard.push(levels(this.points, ear, where)); } }, info);
  const frame = (s, dt) => around.update(dt, road.at(s), { s, night: nightAt(s), winter: winterAt(s) });
  frame(1618, .05);
  assert.ok(heard.at(-1).falls[0] > .43);
  // The film places the car once, then holds its clock. Web Audio continues.
  frame(47, .001);
  for (let i = 0; i < 20; i++) {
    desk.now += .025;
    frame(47, 0);
  }
  assert.equal(heard.at(-1).falls[0], 0);
  assert.ok(heard.at(-1).town[0] > .15);
  assert.ok(heard.length >= 3 && heard.length < 10, 'poll for decodes without scanning on every frame');
});

test('Only the ferry camera brings the shore back at the summit, in both films', () => {
  for (const [mode, film] of Object.entries({ full, short })) {
    const desk = { now: 1, shelf: { get() {} }, filter: () => ({ connect() {} }), ease() {} };
    let shore;
    const around = new Around(desk, { listen(ear, where) { shore = levels(this.points, ear, where).shore; } }, info);
    const from = film.cues.at(-1).from;
    function shot(progress, { calm = false, camera = 0, dt = .15 } = {}) {
      const elapsed = from + progress * (film.duration - from), sample = film.sample(elapsed);
      const { pose } = direct({ sample, elapsed, mode, road, aspect: mode === 'full' ? 1.7 : .45, calm, camera });
      const { s } = sample, ear = road.at(s);
      if (pose) [ear.x, ear.y, ear.z] = pose.look;
      desk.now += dt;
      around.update(dt, ear, { s, night: nightAt(s), winter: winterAt(s), wake: pose?.wake });
      return shore[0];
    }
    assert.equal(shot(-.01), 0);
    const opening = shot(0), swell = shot(.6);
    assert.ok(opening > 0 && opening < swell / 2);
    assert.ok(swell > .04 && swell < .08);
    assert.equal(shore[1], 0);
    assert.equal(shot(-.01, { dt: .001 }), 0, 'seek back to the summit');
    assert.equal(shot(.6, { dt: .001 }), swell);
    assert.equal(shot(.6, { camera: 1, dt: .001 }), 0, 'cut back to the car');
    assert.equal(shot(.6, { calm: true }), 0);
    assert.ok(shot(.9) < opening);
    assert.equal(shot(1), 0);
  }
});

test('The frozen shore stays quiet, the storm eases and the overlap stays bounded', () => {
  const quay = at(50, { coast: 5 }).shore[0];
  assert.ok(quay > .15 && quay < .25);
  assert.ok(at(50, { coast: 24 }).shore[0] < .25 * quay);
  assert.equal(at(50, { coast: 32 }).shore[0], 0);
  assert.equal(at(0).rain[0], 0);
  assert.equal(at(1150, { coast: 5 }).shore[0], 0);
  assert.ok(at(1150).snow[0] > .3);
  const rain = at(1465, { storm: { rain: .7 } }).rain[0];
  assert.ok(rain > .18 && rain < .25);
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
  const durations = { shore: 11.93, grove: 13.94, snow: 13.78, rain: 14.42, falls: 8.88, town: 12.7 };
  try {
    const session = await site.open({ drives: false, prepare: async page => {
      page.on('response', response => {
        const path = new URL(response.url()).pathname;
        if (path.startsWith('/audio/')) requests.push([path, response.status()]);
      });
      await page.addInitScript(falls => {
        localStorage.setItem('island-sound', 'off');
        const connect = AudioBufferSourceNode.prototype.connect;
        AudioBufferSourceNode.prototype.connect = function(to, ...ports) {
          if (this.loop && Math.abs(this.buffer?.duration - falls) < .07 && to instanceof GainNode) window.falls = to.gain;
          return connect.call(this, to, ...ports);
        };
        const start = AudioBufferSourceNode.prototype.start;
        window.ambienceLoops = [];
        AudioBufferSourceNode.prototype.start = function(...args) {
          if (this.loop && this.buffer?.duration > 8 && this.buffer?.duration < 15) {
            window.ambienceOutput = this.context;
            window.ambienceLoops.push(this.buffer.duration);
          }
          return start.apply(this, args);
        };
      }, durations.falls - .43);
    } });
    await session.ready();
    await session.start();
    await session.pass(.6, { blind: true });
    assert.deepEqual(requests, []);
    assert.ok(await session.ask(async ({ sound }) => await sound.start()));
    // The audio clock, fetch and decode run in real time. Keep the car
    // within earshot until the browser actually starts the local loop.
    async function hear(name) {
      for (let tries = 0; tries < 32; tries++) {
        await session.pass(.15, { blind: true });
        const played = await session.page.evaluate(() => window.ambienceLoops);
        if (played.some(n => Math.abs(n - durations[name] + .43) < .07)) return;
        await session.page.waitForTimeout(80);
      }
      assert.fail('Did not hear ' + name + ' after ' + JSON.stringify(requests));
    }
    for (const [s, name] of [[258, 'shore'], [424, 'grove'], [746, 'town'], [1140, 'snow'], [1618.3, 'falls']]) {
      await session.ask(({ island }, s) => {
        island.chase.skip();
        island.auto.stop();
        island.drive.place(s, .5, island.road.at(s).yaw);
        island.cut();
      }, s);
      await hear(name);
    }
    // A quick toggle at the spring fades smoothly in both directions.
    const waitForGain = predicate => session.page.waitForFunction(predicate, null, { polling: 30, timeout: 4000 });
    await waitForGain(() => window.falls.value > .2);
    assert.ok(await session.ask(({ sound }) => { sound.mute(true); return window.falls.value; }) > .1, 'no hard cut');
    await waitForGain(() => window.falls.value < .15);
    await session.ask(({ sound }) => sound.start());
    await session.pass(.05, { blind: true });
    await waitForGain(() => window.falls.value > .2);

    // Seek while muted. Restoring sound should reveal only the new weather.
    await session.ask(({ sound, visit }, time) => { sound.mute(true); visit.movie.start('full'); visit.movie.seek(time); }, gate.from);
    await session.pass(.05, { blind: true });
    await waitForGain(() => window.falls.value < .01);
    await session.ask(({ sound }) => sound.start());
    await hear('rain');
    await session.until('The ambient sounds reach the default output', () =>
      window.ambienceOutput?.state === 'running' && window.ambienceOutput.sinkId?.type !== 'none', 5);
    assert.ok(await session.page.evaluate(() => window.falls.value < .01), 'the spring stayed behind');
    assert.deepEqual(requests.sort(), beds.map(n => ['/audio/' + n + '.mp3', 200]).sort());
    assert.equal(await session.ask(({ sound }) => { sound.mute(true); return sound.playing; }), false);
    assert.equal(await session.page.evaluate(() => localStorage.getItem('island-sound')), 'off');
    assert.deepEqual(session.problems, []);
    await session.close();
  } finally { await site.close(); }
});
