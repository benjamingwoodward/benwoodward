// The places off the road, and what the browser remembers of them: the table is sound, a stamp is pressed once and stays, and nothing breaks where nothing can be stored.
//   npm run test:finds
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { chapters } from "../src/data/chapters.ts";
import { finds, standOf } from "../src/data/finds.ts";
import { makeFinds } from "../src/world/finds.js";
import { makePassport } from "../src/world/passport.js";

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

test("their words sound like the story: whole sentences, no exclamation marks", () => {
  for (const { id, words } of finds) if (words !== null) assert.match(words, /^[A-Z“].*[.?]$/, id);
  assert.equal(finds.find(({ id }) => id === "campfire").words, null);          // nobody says anything at the fire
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
