// The places off the road, and what the browser remembers of them: the table is sound, a stamp is pressed once and stays, and nothing breaks where nothing can be stored.
//   npm run test:finds
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { chapters } from "../src/data/chapters.ts";
import { finds, standOf } from "../src/data/finds.ts";
import { makeFinds } from "../src/world/finds.js";
import { makePassport } from "../src/world/passport.js";
import { distance, location } from "../src/world/route.js";
import { Around, nightAt, winterAt } from "../src/world/sound/around.js";
import { viewOf } from "../src/world/views.js";

const info = JSON.parse(readFileSync(new URL("../public/world/island.json", import.meta.url), "utf8"));
/** A store as a browser has it. */
const makeStore = (kept = {}) => ({ kept, getItem: name => kept[name] ?? null, setItem: (name, value) => { kept[name] = `${value}`; } });
const NAME = "island-passport", day = () => "2026-12-25";

test("the twelve places are the ones that the island was planned with, and each of them can be reached", () => {
  assert.deepEqual(finds.map(({ id }) => id).sort(), info.discoveries.map(({ id }) => id).sort());
  const ways = [info.road, ...Object.values(info.lanes).map(({ line }) => line)];
  for (const { id, at: [x, , z], reach, name, chapter, sign } of finds) {
    assert.ok(chapters.some(one => one.id === chapter), `${id}: ${chapter}`);
    assert.ok(name && /^M/.test(sign), id);
    const far = Math.min(...ways.flat().map(([a, b]) => Math.hypot(a - x, b - z)));
    assert.ok(far < reach + 16, `${id} lies ${far.toFixed(1)} m from the nearest way`);
    for (const other of finds) if (other.id !== id) assert.ok(Math.hypot(other.at[0] - x, other.at[2] - z) > reach + other.reach || Math.abs(other.at[1] - finds.find(one => one.id === id).at[1]) > 6, `${id} and ${other.id} share their ground`);
  }
});

test("the discovery cameras hold the final composition throughout a reduced-motion visit", () => {
  for (const id of ["expedition", "notebook", "warehouse", "laboratory", "telescope"]) {
    const moving = viewOf(standOf(id).view), quiet = viewOf(standOf(id, true).view, { calm: true });
    for (const ratio of [.46, 1, 1.62]) {
      const pose = (view, seconds) => {
        const { at, look, fov } = view.fit(ratio, seconds);
        return [...at, ...look, fov];
      };
      const end = pose(moving, 30);
      assert.notDeepEqual(pose(moving, 0), end, id);
      for (const t of [0, 4, 30]) {
        const still = pose(quiet, t);
        assert.ok(still.every((v, i) => Math.abs(v - end[i]) < 1e-6), id);
      }
    }
  }
});

test("their words sound like the story: whole sentences, no exclamation marks", () => {
  for (const { id, words } of finds) if (words !== null) assert.match(words, /^[A-Z“].*[.?]$/, id);
  for (const id of ["campfire", "chapel"]) assert.equal(finds.find(find => find.id === id).words, null);          // nobody says anything at the fire, or before the chapel
});

test("a place is found by standing there, not by driving past, and only once in a visit", () => {
  const { at } = standOf("warehouse"), car = { x: at.x, y: at.y, z: at.z, speed: 6, carried: false, held: false }, passport = makePassport(() => makeStore(), day), said = [], log = [];
  const found = makeFinds({ car, passport, say: words => said.push(words) });
  found.on("found", ({ id }) => log.push(id)); found.on("stamp", ({ id }) => log.push(`stamp ${id}`));
  const wait = seconds => { for (let t = 0; t < seconds; t += .05) found.update(.05); };
  wait(3); assert.deepEqual(log, []);
  car.speed = 0; car.y += 9; wait(3); assert.deepEqual(log, []);                 // a bridge above it
  car.y -= 9; wait(.3); assert.deepEqual(log, []);
  wait(.4); assert.deepEqual(log, ["warehouse"]); assert.ok(found.open("warehouse") && passport.has("warehouse"));
  wait(3); assert.deepEqual(log, ["warehouse", "stamp warehouse"]);
  car.x += 30; wait(2); car.x -= 30; wait(5); assert.equal(log.length, 2);
});

test("the passport keeps the first day, and tells everybody who listens once", () => {
  const store = makeStore(), passport = makePassport(() => store, day), heard = [];
  const quiet = passport.on(stamp => heard.push(stamp));
  assert.equal(passport.stamp("harbor"), true); assert.equal(passport.stamp("chapel"), true); assert.equal(passport.stamp("harbor"), false); assert.equal(passport.stamp("nowhere"), false);
  assert.deepEqual(heard, [{ id: "harbor", kind: "place", day: day() }, { id: "chapel", kind: "discovery", day: day() }]);
  quiet(); passport.stamp("bridge"); assert.equal(heard.length, 2);
  const later = makePassport(() => store, () => "2027-01-01");
  assert.ok(later.has("chapel") && !later.has("garage") && !later.has("nowhere") && !later.has("toString"));
  later.stamp("garage"); assert.equal(later.stamp("chapel"), false);
  assert.deepEqual(later.all().map(({ id, day }) => `${day} ${id}`), ["2026-12-25 harbor", "2026-12-25 chapel", "2026-12-25 bridge", "2027-01-01 garage"]);
  assert.deepEqual(passport.all(), later.all());                                 // two tabs, one passport
  assert.deepEqual(JSON.parse(store.kept[NAME]).places, { harbor: day() });
});

test("what other versions have written stays, and what is broken does no harm", () => {
  const store = makeStore({ [NAME]: JSON.stringify({ v: 1, places: { harbor: "2026-12-01", atlantis: "2026-12-02", city: 7 }, notes: ["screw"], laps: { seconds: 448 }, name: "M1 1" }) }), passport = makePassport(() => store, day);
  assert.deepEqual(passport.all().map(({ id }) => id), ["harbor"]);
  passport.stamp("notebook");
  const kept = JSON.parse(store.kept[NAME]);
  assert.deepEqual([kept.places.atlantis, kept.notes, kept.laps, kept.name, kept.discoveries], ["2026-12-02", ["screw"], { seconds: 448 }, "M1 1", { notebook: day() }]);
  for (const broken of ["", "{", "null", "7", "[]", '"x"', '{"places":3,"discoveries":[1]}']) {
    const one = makePassport(() => makeStore({ [NAME]: broken }), day);
    assert.deepEqual(one.all(), [], broken); assert.equal(one.stamp("city"), true, broken); assert.ok(one.has("city"), broken);
  }
  assert.deepEqual(JSON.parse((() => { const old = makeStore({ "island-finds": '["ice","bear","spark","arm"]' }); makePassport(() => old, day).stamp("city"); return old.kept[NAME]; })()).notes, ["arm", "lightning", "ice"]);
});

test("what else has happened is noted once, in the order in which it did", () => {
  const store = makeStore(), passport = makePassport(() => store, day);
  assert.equal(passport.note("rub"), true); assert.equal(passport.note("arm"), true); assert.equal(passport.note("rub"), false); assert.equal(passport.note("toString"), false);
  passport.stamp("workshop");
  assert.deepEqual([passport.notes(), makePassport(() => store, day).notes(), passport.all().length], [["rub", "arm"], ["rub", "arm"], 1]);
});

test("where nothing can be stored the passport is as good as any other until the page is closed", () => {
  const full = { getItem: () => null, setItem() { throw new Error("full"); } };
  for (const store of [() => { throw new Error("forbidden"); }, () => undefined, () => full]) {
    const passport = makePassport(store, day);
    assert.deepEqual(passport.all(), []); assert.ok(passport.stamp("chapel")); assert.ok(!passport.stamp("chapel")); assert.ok(passport.has("chapel")); assert.equal(passport.all().length, 1);
  }
});

test("beside the road one hears the place, and not the next bit of the road", () => {
  const node = { connect() {}, frequency: {} }, desk = { filter: () => node, world: node, now: 0, ease() {}, play() {}, shelf: { get: () => null, forget() {} } }, heard = {};
  const around = new Around(desk, null, info);
  for (const [name, loop] of [...Object.entries(around.water), ...Object.entries(around.air)]) loop.set = volume => { heard[name] = volume; };
  /** What is heard at this point, for somebody who left the road at meter s. */
  const at = ([x, y, z], s, more = {}) => { around.ear = { x, y, z, yaw: 0 }; around.listen({ s, night: nightAt(s), winter: winterAt(s), ...more }); return { ...heard, ...Object.fromEntries([...around.calls, ...around.things].map(({ name, much }) => [name, much])) }; };
  const fire = standOf("campfire").at, beach = at([fire.x, fire.y, fire.z], distance(103));
  const above = at(location(1301, [-94.1, 38.6, -51.1]), distance(1301));
  const before = at(location(60, [-53.5, 4.6, -131.8]), distance(60));
  assert.ok(beach.fire > .5 && beach.gull < .15 && beach.bird === 0 && beach.owl > .3 && beach.sea > .05, JSON.stringify(beach));
  assert.ok(before.fire === 0 && before.gull > .3 && before.owl === 0, JSON.stringify(before));
  assert.ok(above.wind > beach.wind * 2 && above.owl === 0, "the road to the summit passes above the beach, and hears nothing of it");
  const cliff = (p, extra) => at(location(760, p), distance(760), extra);
  const edge = cliff([-114, 18, 39]), lane = cliff([-78, 19.6, 64]), water = cliff([-150, .2, 20], { afloat: 1 });
  assert.ok(edge.wind > lane.wind * 1.5, "the wind rises towards the edge of the cliff");
  assert.ok(water.sea >= .1 && water.bird === 0 && water.leaves === 0, "out there it is the sea");
});
