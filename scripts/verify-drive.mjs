// Drives the whole island by itself: with "Drive for me", with less motion, with one key held down, all the way back, into every side road, to every place beside the road, and over the map.
// The car must never be stuck or be held for good, nothing may go through it, and every chapter has to say its words. The clock of the island runs as fast as the computer can. No frames are rendered during the 9:30 drive.
//   npm run build && npm run test:drive            npm run test:drive -- roads map: only these parts, see PARTS
//   CHROMIUM_PATH, SITE: see island.mjs, a running site leaves out the part "late". QA_OUTPUT=folder: a picture of every place where something went wrong.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chapters } from "../src/data/chapters.ts";
import { full, moments } from "../src/world/voyage/playback.js";
import { finds } from "../src/data/finds.ts";
import { SHORTCUTS } from "../src/world/shortcuts.js";
import { openSite } from "./island.mjs";
import { makeChecks } from "./testing.mjs";

const { check, finish } = makeChecks(), site = await openSite(), PICTURES = process.env.QA_OUTPUT;
const STEP = .1, TURN = 10;                            // seconds from one look to the next, and seconds of the island after which files get a chance to arrive
const HARBOR = 12, TOP = chapters.at(-1).s - 16;       // road meters between which it drives: at the ring of the summit the drive would be over
const ENDS = 8;                                        // meters: as close as that to its end counts as the end of a side road
const LONGEST = 200;                                   // seconds: the longest thing that anybody does with the car is to sail it around, and then the wind takes the paper boat back, see sea/boat.js
const LEAVES = 9;                                      // meters: so far away somebody has left a place

/** What may touch the car, and why. */
const MAY = {
  "harbor stamp": "a ring around it, flat on the road",
  "market first": "the first parcel, which flies into its trunk",
  "crossroads sheet0": "a sheet of paper that slaps against its rear window",
  "workshop claw_l": "a finger of the claw, which takes it by the roof",
  "workshop claw_r": "the other one",
  "observatory lines": "the bridge that is only drawn: the car stands between its rails",
};

// ---------------------------------------------------------------- in the page

/** Runs in the page before its scripts: nobody looks at this one. Shaders that draw nothing are there at once, and nobody waits for the paint. */
const drawsNothing = () => {
  const gl = WebGL2RenderingContext.prototype, { createShader, shaderSource } = gl, kinds = new WeakMap();
  gl.createShader = function (kind) { const shader = createShader.call(this, kind); kinds.set(shader, kind); return shader; };
  gl.shaderSource = function (shader) {
    shaderSource.call(this, shader, kinds.get(shader) === gl.VERTEX_SHADER ? "#version 300 es\nvoid main() { gl_Position = vec4(2.); }" : "#version 300 es\nprecision highp float; out vec4 color; void main() { color = vec4(0.); }");
  };
  addEventListener("island", ({ detail: { island: { stage: { files } } } }) => { const { load } = files; files.load = (job, ...how) => (job.paint ? new Promise(() => {}) : load(job, ...how)); });
};

/** Watches a ride and writes down what happens on it, and holds the keys. */
const watch = ({ island, visit }) => {
  const { car, drive, road, acts } = island, { hand } = window, line = document.querySelector(".hud .beat"), boxes = new Map(), down = new Set();
  const Matrix = car.matrix?.constructor ?? acts.places[0].parts[0].node.matrixWorld.constructor;
  let seen, cuts = 0, free = 0;                        // free: seconds since somebody has let go of the car, or it was somewhere else all of a sudden
  hand.where = () => `${Object.entries(road.lanes).find(([, lane]) => lane === car.line)?.[0] ?? "road"} ${car.s.toFixed(0)}`;
  hand.report = () => { const all = seen; seen = { words: [], shots: [], rescues: [], rings: [], through: {}, seconds: 0, roll: 0, bank: null }; return all; };
  hand.report();
  const plain = text => text.replace(/\s+/g, " ").trim();
  /** Has somebody said this since the last report? */
  hand.said = words => seen.words.some(said => plain(said) === plain(words));
  drive.on("rescue", () => seen.rescues.push(hand.where()));

  /** Holds these keys down, and lets go of all others. */
  hand.keys = (...codes) => {
    const press = (type, code) => document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
    for (const code of [...down]) if (!codes.includes(code)) { down.delete(code); press("keyup", code); }
    for (const code of codes) if (!down.has(code)) { down.add(code); press("keydown", code); }
  };
  /** Sets the car down on the road or on a lane, at rest. way: -1 looks back. */
  hand.put = (on, s, way = 1) => { const { x, y, z, yaw } = on.at(Math.min(Math.max(s, 2), on.length - 2), way * 1.2); drive.put(x, z, yaw + (way < 0 ? Math.PI : 0), y); island.cut(); };

  /** Where the shape of a part ends, as it is before it moves: [least, most] for x, y and z. What hangs on it and moves by itself has its own. */
  const boxOf = (node, others) => {
    const back = new Matrix().copy(node.matrixWorld).invert(), corners = [];
    const add = one => {
      if (one !== node && others.has(one)) return;
      if (one.geometry?.boundingBox) {
        const { min, max } = one.geometry.boundingBox, e = new Matrix().multiplyMatrices(back, one.matrixWorld).elements;
        for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) corners.push([0, 1, 2].map(k => e[k] * x + e[k + 4] * y + e[k + 8] * z + e[k + 12]));
      }
      one.children.forEach(add);
    };
    add(node);
    return corners.length ? [0, 1, 2].map(k => [Math.min(...corners.map(c => c[k])), Math.max(...corners.map(c => c[k]))]) : null;
  };
  const isShown = (node, e) => { for (let up = node; up; up = up.parent) if (!up.visible) return false; return Math.hypot(e[0], e[1], e[2]) > .05; };
  /** Does one of 75 points in the box of a part lie well inside of the car? What bumps into it may touch its paint, and its wheels may roll over what lies on the road. */
  const isInside = (box, e) => {
    const cos = Math.cos(car.yaw), sin = Math.sin(car.yaw), at = (k, share) => box[k][0] + (box[k][1] - box[k][0]) * share;
    for (let a = 0; a <= 1; a += .25) for (let b = 0; b <= 1; b += .5) for (let c = 0; c <= 1; c += .25) {
      const x = at(0, a), y = at(1, b), z = at(2, c), [dx, dy, dz] = [car.x, car.y, car.z].map((from, k) => e[k] * x + e[k + 4] * y + e[k + 8] * z + e[k + 12] - from);
      if (Math.abs(dx * sin + dz * cos) < 2.1 && Math.abs(dx * cos - dz * sin) < .75 && dy > .25 && dy < 1.75) return true;
    }
    return false;
  };
  /** Called after every step. */
  hand.look = dt => {
    seen.seconds += dt;
    const shot = visit.movie.moment;
    if (shot && seen.shots.at(-1) !== shot) seen.shots.push(shot);
    const said = line.classList.contains("on") ? line.querySelector(".line").textContent : "";
    if (said && seen.words.at(-1) !== said) seen.words.push(said);
    const { id } = island.ring ?? {}, stay = seen.rings.at(-1);
    if (id && stay?.id !== id) seen.rings.push({ id, s: car.s, seconds: 0 }); else if (id) { stay.seconds += dt; stay.s = car.s; }
    if (car.carried || car.cuts !== cuts) { ({ cuts } = car); free = 0; return; }
    if ((free += dt) < 1) return;                      // whoever stands where the hand has set it down needs a moment to step aside
    if (car.line === road && Math.abs(car.roll) > seen.roll) {
      seen.roll = Math.abs(car.roll);
      seen.bank = hand.where();
    }
    for (const { own, parts } of acts.places) {
      let others;
      for (const { id, node } of parts) {
        const e = node.matrixWorld.elements;
        if (Math.hypot(e[12] - car.x, e[14] - car.z) > 14 || !isShown(node, e)) continue;
        node.updateWorldMatrix(true, false);
        if (!boxes.has(node)) boxes.set(node, boxOf(node, others ??= new Set(parts.map(part => part.node))));
        if (boxes.get(node) && isInside(boxes.get(node), e)) seen.through[`${own} ${id}`] ??= hand.where();
      }
    }
  };
};

// ---------------------------------------------------------------- a ride

/** Opens the island. */
async function open({ guided = false, ...options } = {}, from = site) {
  const island = await from.open({ drives: false, pace: STEP * 1000, deviceScaleFactor: .1, prepare: page => page.addInitScript(drawsNothing), ...options });
  await island.ready();
  await island.ask(watch);
  await island.start();
  if (!guided) await island.ask(({ visit }) => visit.movie.leave());
  return Object.assign(island, {
    keys: (...codes) => island.ask((hand, codes) => hand.keys(...codes), codes),
    /**
     * Lets time go on until something is true in the page, so many seconds at most. It is asked after every step.
     * Returns { done: what it was, where, and what has happened on the way: words, rescues, rings, through, seconds }.
     */
    async ride(until, value, seconds = full.duration + 180) {
      let done;
      for (let left = seconds; left > 0 && !done; left -= TURN) {
        done = await island.ask((hand, [until, value, step, seconds]) => {
          const ends = (0, eval)(`(${until})`);
          return hand.pass(seconds, { dt: step, blind: true, each: () => { hand.look(step); return ends(hand, value) || undefined; } });
        }, [until.toString(), value, STEP, Math.min(left, TURN)]);
        while (await island.ask(({ island }) => island.stage.files.busy)) await island.page.waitForTimeout(30);           // the clock runs faster here than files can come
      }
      return { done, ...await island.ask(hand => ({ where: hand.where(), ...hand.report() })) };
    },
  });
}

/** What went wrong on a ride, as [what, where]. rescues: so many times the hand may carry the car back to the road. */
function wrongOn({ done, where, rescues, through }, may = 0) {
  const crossed = Object.entries(through).filter(([what]) => !(what in MAY)).map(([what, at]) => [`${what} goes through the car`, at]);
  return [...done ? [] : [["the car gets no further", where]], ...rescues.length > may ? rescues.map(at => ["it is stuck, and the hand has to carry it back to the road", at]) : [], ...crossed];
}
const plain = text => text.replace(/\s+/g, " ").trim();
/** The lines of a chapter that nobody has heard. */
const silent = (words, { s }, lines) => { const said = new Set(words.map(plain)); return lines.filter(({ text, short }) => !said.has(plain(text)) && !(short && said.has(plain(short)))).map(({ text }) => [`nobody says "${text}"`, `road ${s}`]); };

const spots = new Map();                               // of what went wrong, for the pictures
const drives = (what, wrong) => check(what, async () => {
  for (const [, at] of wrong) spots.set(at, what);
  assert.ok(!wrong.length, wrong.map(([what, at]) => `${what}: ${at}`).join("\n"));
});

// ---------------------------------------------------------------- all rides

/** "Drive for me", from the harbor to the last words at the summit. */
async function byItself(name, options) {
  const island = await open({ ...options, guided: true });
  await island.ask(({ island }) => island.auto.start());
  const all = await island.ride(({ visit }) => visit.state === "end");
  await check(`${name}: the guide keeps pace with the recording`, () => {
    assert.ok(Math.abs(all.seconds - full.duration) < STEP * 2, `Drive took ${all.seconds.toFixed(2)}s`);
  });
  await drives(`${name}: the car comes from the harbor to the summit without help, and nothing goes through it`, wrongOn(all));
  await check(`${name}: all ${full.cues.length} captions play once, in order`, () => {
    assert.deepEqual(all.words.map(plain), full.cues.map(c => plain(c.text)));
    assert.deepEqual(all.shots, options.calm ? [] : moments.map(m => m.id));
  });
  return island;
}

/** Somebody who holds down one key and touches nothing else. */
async function withOneKey() {
  const island = await open({ kind: "phone", guided: true });
  const from = async (key, s, way, ...until) => {
    await island.keys();
    await island.ask(({ island: { road }, put }, [s, way]) => put(road, s, way), [s, way]);
    await island.keys(key);
    return wrongOn(await island.ride(...until));
  };
  await island.keys("ArrowUp");
  // Read through the ferry, stopping one frame before the end card so
  // the same visitor can turn around and test the reverse route.
  const outbound = await island.ride(({ visit }, t) => visit.movie.time >= t, full.duration - STEP * 1.5);
  await check("Holding the accelerator keeps the recording playing without a wait", () => {
    assert.ok(Math.abs(outbound.seconds - full.duration) < STEP * 2, `Drive took ${outbound.seconds.toFixed(2)}s`);
  });
  await drives("One key is enough to get from the harbor to the summit", wrongOn(outbound));
  await check("Holding the accelerator keeps both sides of the car on the road through the bends", () => {
    const degrees = outbound.roll * 180 / Math.PI;
    assert.ok(degrees < 10, `Car leaned ${degrees.toFixed(1)} degrees at ${outbound.bank}`);
  });
  await check("A driver holding the accelerator sees every caption and every close-up", () => {
    assert.deepEqual(outbound.words.map(plain), full.cues.map(c => plain(c.text)));
    assert.deepEqual(outbound.shots, moments.map(m => m.id));
  });
  await island.ask(({ visit }) => visit.movie.leave());
  await drives("The same key takes the car all the way back to the harbor", await from("ArrowUp", TOP, -1, ({ island }, harbor) => island.at.s < harbor, HARBOR));
  await drives("It drives backward along the road as well", await from("ArrowDown", 90, 1, ({ island }, harbor) => island.at.s < harbor, HARBOR, 60));
  return island;
}

/** From one chapter to the next over the map, back to the first one. The summit comes last, because there the drive is over. Somebody drives up to every ring and stops there for a while. */
async function overTheMap(island) {
  const wrong = [], [summit, ...others] = chapters.toReversed();
  for (const chapter of [...others, summit]) {
    const { id, s, seconds, beats } = chapter, there = beats.filter(({ after, aside }) => after !== undefined && !aside);
    await island.keys();
    await island.ask((_, id) => {
      const hud = document.querySelector(".hud"), shown = part => part.getClientRects().length;
      [...hud.querySelectorAll("button")].find(button => button.textContent.trim() === "Map" && shown(button)).click();
      [...hud.querySelectorAll(`.tale [data-jump="${id}"]`)].find(shown).click();
    }, id);
    await island.keys("ArrowUp");
    const comes = await island.ride(({ island }, s) => island.at.s > s, s - 5, 20);
    await island.keys();
    const stays = await island.ride(({ visit }) => visit.state === "end", null, Math.max(seconds, ...there.map(({ after }) => after)) + 8);
    wrong.push(...wrongOn(comes), ...wrongOn({ ...stays, done: true }), ...silent([...comes.words, ...stays.words], chapter, there));
  }
  await drives("The map leads to every chapter, a few meters before its ring, and there it says its words", wrong);
}

/** Every side road from every side: a little steering is enough to turn in, and then somebody only holds down the same key. Where a road just ends, the hand turns the car around, once. */
async function sideRoads() {
  const island = await open(), wrong = [], roads = await island.ask(({ island: { drive: { forks }, road } }) => {
    const nameOf = lane => Object.entries(road.lanes).find(([, one]) => one === lane)?.[0] ?? "road", joins = forks.list.filter(one => one.joins);
    return forks.list.flatMap(({ joins: goesOn, line, way, at, lane, name, end }, i) => {
      if (goesOn || joins.some(one => one.line === line && one.way === way && Math.abs(one.at - at) < 1)) return [];                      // at the end of a lane the car first comes to the road or to the loop
      return [{ i, name, long: lane.length, from: `${nameOf(line)} ${at.toFixed(0)}`, dead: !forks.list.some(one => one.line === lane && Math.abs(one.at - (lane.length - end)) < 1) }];
    });
  });
  for (const { i, name, long, from, dead } of roads) {
    await island.keys();
    await island.ask(({ island: { drive }, put }, i) => { const { line, at, way } = drive.forks.list[i], s = at - way * 24; put(line, line.round ? s - Math.floor(s / line.length) * line.length : s, way); }, i);
    const goes = await island.ride(({ island: { car, drive }, keys }, i) => {
      const fork = drive.forks.list[i], meters = drive.forks.left(fork, car.s), steers = car.line === fork.line && drive.forks.taken !== fork && meters < 17 && meters > 0;
      keys("ArrowUp", ...steers ? [fork.side > 0 ? "ArrowRight" : "ArrowLeft"] : []);
      Object.assign(window.hand, { far: 0, taken: false });
      return car.line === fork.lane;
    }, i, 20);
    if (!goes.done) { wrong.push([`nobody gets from ${from} into "${name}"`, from], ...wrongOn({ ...goes, done: true })); continue; }
    const comes = await island.ride(({ island: { car, drive } }, [i, end]) => {
      const { hand } = window, fork = drive.forks.list[i];
      if (car.carried && hand.far > end) hand.taken = true;                              // by the hand, the paper boat or the plane, which then have to give it back
      if (car.line !== fork.lane || hand.taken) return !car.carried;
      hand.far = Math.max(hand.far, drive.forks.inside(fork, car.s));
    }, [i, long - ENDS], LONGEST), after = await island.ride(() => false, null, 2), far = await island.ask(hand => hand.far);
    if (far < long - ENDS) wrong.push([`"${name}" ends after ${far.toFixed(0)} of ${long.toFixed(0)} meters for somebody who comes from ${from}`, `${name} ${far.toFixed(0)}`]);
    wrong.push(...wrongOn(goes), ...wrongOn(comes, +dead), ...wrongOn({ ...after, done: true }));
  }
  await drives(`Every side road can be entered from every side and driven to its end, and nobody is stuck in one: ${roads.length} turns`, wrong);
  return island;
}

/** A stamp alone cannot tell us if the cable still meets the station. */
async function skiLift() {
  const page = await open(), { at } = finds.find(p => p.id === "skilift");
  await page.ask(({ island }, [x, y, z]) => {
    island.drive.put(x, z, -2, y);
    island.cut();
  }, at);
  const ride = await page.ride(({ island: { car, road } }) =>
    !car.carried && car.line === road.lanes.snowboard && car.s < 5, null, 18);
  await drives("Stopping in the lift ring takes the car to the head of the snow run", wrongOn(ride));
  await page.keys("ArrowUp");
  const descent = await page.ride(({ island: { car, road } }) =>
    !car.carried && car.line === road && car.speed > 1, null, 20);
  await page.keys();
  await drives("The car can drive down the slope and rejoin the road", wrongOn(descent));
  await check("The car turns at the foot of the slope and the empty sling returns to its ring", async () => {
    const { distance, offset } = await page.ask(({ island: { acts, car, road } }, [x, , z]) => {
      const run = road.lanes.snowboard, foot = run.at(run.length);
      const { sling } = acts.places.find(p => p.own === "mountains").place.nodes;
      const e = sling.matrixWorld.elements;
      return { distance: Math.hypot(car.x - foot.x, car.z - foot.z), offset: Math.hypot(e[12] - x, e[14] - z) };
    }, at);
    assert.ok(distance < 4, `Road exit is ${distance} m from the slope`);
    assert.ok(offset < .1, `Sling is ${offset} m from the ring`);
  });
  return page;
}

/**
 * The places that no road leads through, and the spots of the short addresses. Somebody comes to rest there and has a look for a while: the place is found and says its line. Then they hold down one
 * key. A claw, a lift or the sea may have taken the car by then, and has to give it back.
 */
async function besideTheRoad() {
  const island = await open({ kind: "phone" }), wrong = [], names = chapters.map(({ id }) => id);
  const spots = [...finds.map(({ id, at: [x, y, z], words, reach }) => ({ id, x, y, z, words, reach })), ...Object.entries(SHORTCUTS).filter(([id]) => !names.includes(id)).map(([id, spot]) => ({ id, ...spot }))];
  /** Forward. Where the story has come to its end meanwhile, the first push brings the camera down from the air, and the next one drives. */
  const forward = (until, value, seconds) => island.ride((hand, [until, value]) => {
    hand.stood = (hand.stood ?? 0) + 1;
    hand.keys(...hand.visit.state === "drive" || hand.stood % 20 < 10 ? ["ArrowUp"] : []);
    return hand.visit.state === "drive" && (0, eval)(`(${until})`)(hand, value);
  }, [until.toString(), value], seconds);
  // whoever has not driven a bit by hand yet is taken along by "Drive for me" after a few seconds, see giveHints in visit.js
  await forward(({ island }) => island.at.s > 60, null, 60);
  for (const { id, words, ...spot } of spots) {
    await forward(() => true, null, 20);
    await island.keys();
    const from = await island.ask(({ island }, { s, side, x, y, z, yaw, reach = 0, top }) => {
      const { auto, drive, road, car } = island;
      auto.stop();
      if (x === undefined) drive.place(s, side, road.at(s).yaw);
      else {
        // where the thing itself stands there is no room for a car: then right beside it. At the end of the road it looks back
        const { line, s: meters } = road.closest(x, z), turned = yaw ?? line.at(meters).yaw + (line === road && meters > top ? Math.PI : 0);
        search: for (let far = 0; far <= reach * .9; far += .6) for (let i = 0; i < 12; i++) {
          const to = [x + Math.sin(i * Math.PI / 6) * far, z + Math.cos(i * Math.PI / 6) * far];
          drive.put(...to, far ? turned : turned + i * Math.PI / 6, y);
          if (Math.hypot(car.x - to[0], car.z - to[1]) < .1 && (y === undefined || Math.abs(car.y - y) < 2)) break search;
        }
      }
      island.cut();
      return [car.x, car.z];
    }, { ...spot, top: TOP });
    // longer than it takes the claw or the lift to come, and until its line has been said: something else may still have to be said first
    const looks = await island.ride((hand, words) => (hand.stood = (hand.stood ?? 0) + 1) > 140 && (!words || hand.said(words)), words, 60), open = !spot.reach || await island.ask(({ island }, id) => island.finds.open(id), id);
    if (id === "notebook") await check("Both loose sheets settle without hiding the sketch of the crossroads", async () => {
      const state = await island.ask(({ island }) => {
        const { sheet0, sheet1 } = island.life.of("ch_crossroads").place.nodes;
        const page = island.look.scene.getObjectByName("Two pencilled roads"), ink = page.children[0];
        return { loose: sheet0.visible || sheet1.visible, complete: page.visible && ink.visible && ink.geometry.drawRange.count === ink.geometry.index.count };
      });
      assert.deepEqual(state, { loose: false, complete: true });
    });
    await island.ask(hand => { hand.stood = 0; });
    const goes = await forward(({ island: { car } }, [x, z, far]) => !car.carried && Math.hypot(car.x - x, car.z - z) > far, [...from, LEAVES], LONGEST);
    wrong.push(...open ? [] : [[`"${id}" is not found by whoever stands there`, looks.where]], ...!words || looks.done ? [] : [[`"${id}" does not say its line`, looks.where]],
      ...[...wrongOn({ ...looks, done: true }, 1), ...wrongOn(goes, 1)].map(([what, at]) => [`${id}: ${what}`, at]));
  }
  await drives(`At all ${finds.length} places beside the road, and wherever a short address leads, somebody finds what is there and gets away again with one key`, wrong);
  return island;
}

/** The files of one place do not come at first. Nobody waits for them, nothing invisible stands in the way, and after a while they are asked for again. */
async function withoutTheMarket() {
  if (process.env.SITE) return { problems: [] };       // only a site of its own can keep a file back
  let comes = false;
  const other = await openSite({ fails: path => !comes && /market\./.test(path) }), island = await open({ prepare: async page => {
    await page.addInitScript(drawsNothing);
    /** The ten seconds until the page asks again (AGAIN in stage.js) are over when this test says so. */
    await page.addInitScript(() => { const { setTimeout } = window, late = window.late = []; window.setTimeout = (run, ms, ...more) => (ms === 1e4 ? -late.push(run) : setTimeout(run, ms, ...more)); });
  } }, other);
  const market = chapters.find(c => c.id === "market");
  const drivesPast = async () => {
    await island.keys();
    await island.ask(({ island: { road }, put }, s) => put(road, s), market.from - 10);
    await island.keys("ArrowUp");
    return wrongOn(await island.ride(({ island }, s) => island.at.s > s, chapters[3].from, 90));
  };
  const was = await island.ask(({ island: { stage } }) => stage.missing.has("ch_market")), without = await drivesPast();
  comes = true;
  await island.page.evaluate(() => window.late.forEach(run => run()));
  await island.until("The market", () => !window.hand.island.stage.missing.size);
  await drives("A place whose files do not come holds nobody up, and later it is there after all", [
    ...was ? [] : [["the island does not know that the market is missing", `road ${market.s}`]], ...without, ...await drivesPast(),
    ...await island.ask(({ island: { drive } }, s) => (drive.solids.all.some(({ place, off }) => place === "ch_market" && off) ? [["the car can drive through the houses of the market", `road ${s}`]] : []), market.s),
  ]);
  await other.close();
  return { problems: island.problems.filter(text => !/market|Failed to load resource/.test(text)) };
}

async function phoneScreen() {
  const session = await open({ kind: "phone", guided: true, deviceScaleFactor: 3 });
  const { ask, page } = session;
  await check("A paused film wakes the town in the shot, even after skipping the opening flight", async () => {
    await ask(({ visit }) => { visit.movie.start("full"); visit.movie.pause(true); });
    // At frame 684 the warehouse is right in front of the camera, while the car
    // is still over sixty metres away. Revisit it after a cut to Porvoo.
    for (const [mark, name] of [[684, "ch_city"], [281, "ch_snowtown"], [684, "ch_city"]]) {
      const time = full.seconds(mark);
      await ask(({ visit }, t) => visit.movie.seek(t), time);
      await page.waitForFunction(async name => {
        const { island, pass } = window.hand;
        await pass(.05, { blind: true });
        return island.stage.places.find(p => p.name === name)?.view?.near;
      }, name, { polling: 50, timeout: 5000 });
      assert.equal(await ask(({ visit }) => visit.movie.time), time);
    }
  });
  await check("Rotating a phone resizes the drawing buffer once and preserves the canvas layout", async () => {
    for (const [width, height] of [[844, 390], [390, 844]]) {
      await ask(({ island: { stage: { renderer } } }) => {
        const changes = window.hand.changes = [];
        const observer = window.hand.observer = new MutationObserver(list => changes.push(...list.map(r => r.attributeName)));
        observer.observe(renderer.domElement, { attributeFilter: ["width", "height"] });
      });
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => window.hand.changes.length, null, { polling: 30 });
      const { changes, actual, expected, style } = await ask(({ island, changes, observer }) => {
        observer.disconnect();
        const { renderer } = island.stage, gl = renderer.getContext(), c = renderer.domElement;
        return { changes: changes.sort(), actual: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          expected: [c.clientWidth, c.clientHeight].map(n => Math.round(n * island.quality.scale)), style: [c.style.width, c.style.height] };
      });
      assert.deepEqual(changes, ["height", "width"]);
      assert.deepEqual(actual, expected);
      assert.ok(actual[0] <= width * 1.75 + 1 && actual[1] <= height * 1.75 + 1, "phone resolution ceiling");
      assert.deepEqual(style, ["", ""]);
    }
  });
  await check("The map slows a covered film and leaves a free drive running", async () => {
    const state = await ask(({ hud, visit }) => {
      hud.map(true);
      const covered = visit.hidden;
      hud.map(false);
      const paused = !visit.hidden && visit.movie.paused;
      visit.movie.leave();
      hud.map(true);
      const driving = !visit.hidden;
      hud.map(false);
      return { covered, paused, driving };
    });
    assert.deepEqual(state, { covered: true, paused: true, driving: true });
  });
  return session;
}

const PARTS = {
  self: () => byItself("Drive for me", {}),
  calm: () => byItself("With less motion", { kind: "phone", calm: true }),
  key: async () => { const island = await withOneKey(); await overTheMap(island); return island; },
  roads: sideRoads,
  lift: skiLift,
  screen: phoneScreen,
  beside: besideTheRoad,
  late: withoutTheMarket,
};
const wanted = process.argv.slice(2), problems = [];
await Promise.all(Object.entries(PARTS).filter(([name]) => !wanted.length || wanted.includes(name)).map(async ([name, run]) => {
  try { problems.push(...(await run()).problems); } catch (error) { await check(`The part "${name}" comes to its end`, async () => { throw error; }); }
}));
await check("Nothing went wrong in the pages", async () => assert.deepEqual([...new Set(problems)], []));

if (PICTURES && spots.size) {                          // now somebody looks
  const island = await site.open({ drives: true });
  mkdirSync(PICTURES, { recursive: true });
  await island.ask(watch);
  for (const at of spots.keys()) {
    await island.ask(({ island: { road }, put }, [name, s]) => put(road.lanes[name] ?? road, +s), at.split(" "));
    await island.pass(1);
    await island.page.screenshot({ path: join(PICTURES, `${at.replace(" ", "-")}.png`), style: "#world canvas { opacity: 1 !important; transition: none !important }" });
  }
}
await site.close();
finish();
