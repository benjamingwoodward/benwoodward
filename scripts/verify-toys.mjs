// The island stays silent about a name that does not exist: a sound that nobody has recorded, a model that was never built, a surprise without its line. So this looks up everything that
// the toys call by name. It says nothing either when two parts of the picture use one name for different things.
//   npm run test:toys
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { KINDS } from "../src/world/look/air/spray.js";
import { SHORTCUTS } from "../src/world/shortcuts.js";
import { makeSound } from "../src/world/sound.js";
import { chapters } from "../src/data/chapters.ts";
import { notes } from "../src/data/notes.ts";
import { makeRoad } from "../src/world/road.js";

const HERE = new URL("..", import.meta.url), TOYS = "src/world/toys/", LONGEST = 52;
const read = file => readFileSync(new URL(file, HERE), "utf8");
const { places } = JSON.parse(read("public/world/places.json"));
const files = readdirSync(new URL(TOYS, HERE)).filter(file => file.endsWith(".js")).map(file => ({ file, text: read(TOYS + file) }));

/** The words in the first argument of every call of a function. play(fast ? "zip" : "clack", { at }) has two of them, and what something is only compared with is none. */
function namesIn(text, called) {
  const names = [];
  for (const { index, 0: { length } } of text.matchAll(new RegExp(`(?<![\\w])${called}\\(`, "g"))) {
    let depth = 1, i = index + length;
    const from = i;
    for (; depth && !(depth === 1 && text[i] === ","); i++) {
      if (text[i] === "'") i = text.indexOf("'", i + 1);
      else if ("([{".includes(text[i])) depth++;
      else if (")]}".includes(text[i])) depth--;
    }
    names.push(...text.slice(from, i).replace(/[!=]==\s*'\w+'/g, "").match(/(?<=')\w+(?=')/g) ?? []);
  }
  return names;
}
/** Every name has to be among these. */
function known(called, list, where = files) {
  const wrong = where.flatMap(({ file, text }) => namesIn(text, called).filter(name => !list.includes(name)).map(name => `${file}: ${name}`));
  assert.deepEqual(wrong, []);
}

/** Every file of the island, with its text. */
const island = readdirSync(new URL("src/world/", HERE), { recursive: true }).filter(file => file.endsWith(".js")).map(file => ({ file, text: read(`src/world/${file}`) }));

test("no two parts of the picture give a value to the same uniform", () => {
  const givers = {};
  for (const { file, text } of island) for (const name of new Set([
    ...[...text.matchAll(/\bU\.(u[A-Z]\w*)\s*=(?!=)/g)].map(([, name]) => name),
    ...[...text.matchAll(/Object\.assign\(U,((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g)].flatMap(([, given]) => [...given.matchAll(/\b(u[A-Z]\w*)\s*:/g)].map(([, name]) => name)),
  ])) (givers[name] ??= []).push(file);
  assert.ok(Object.keys(givers).length > 40, "the names are found at all");
  assert.deepEqual(Object.entries(givers).filter(([, files]) => files.length > 1), []);
});
test("the yard knows every toy", () => {
  const yard = read(`${TOYS}yard.js`);
  for (const { file, text } of files) if (/^\/\*\* world: see yard\.js/m.test(text)) assert.ok(yard.includes(`from './${file}'`), file);
});
test("every sound has been recorded", () => {
  const sound = makeSound();
  known("play", sound.sounds, island.filter(({ file }) => /^(toys|sea|places)\/|^(calls|finds|parcel)\.js$/.test(file)));
  sound.dispose();
});
test("every cloud of paint exists", () => known("burst", Object.keys(KINDS)));
test("every model is there, and is loaded only when somebody comes near", () => {
  const packs = new Set(island.flatMap(({ text }) => namesIn(text, "copies\\.bring")));
  assert.ok(packs.has("yard"));
  for (const name of packs) {
    assert.ok(places[name]?.later && places[name].alone, name);
    assert.ok(existsSync(new URL(`public/world/places/${name}.big.bin`, HERE)), name);
  }
});
test("everything that can happen has its line in the passport, and every line something that happens", () => {
  const ids = notes.map(({ id }) => id), places = island.filter(({ file }) => /^(toys|sea|places)\/|^island\.js$/.test(file)), told = places.flatMap(({ text }) => [...namesIn(text, "note"), ...namesIn(text, "(?:world\\.)?found")]);
  known("note", ids, places);
  for (const { id, chapter, words } of notes) {
    assert.ok(told.includes(id), `nobody finds "${id}"`);
    assert.ok(words.length <= LONGEST, words);
    assert.ok(chapter === null || chapters.some(one => one.id === chapter), id);
  }
});
test("every short link leads onto the island", () => {
  const { redirects } = JSON.parse(read("vercel.json")), road = makeRoad(JSON.parse(read("public/world/island.json")));
  for (const [id, { s, x, z }] of Object.entries(SHORTCUTS)) {
    assert.ok(redirects.some(({ source, destination }) => source === `/${id}` && destination === `/#world/${id}`), id);
    assert.ok(s >= 0 && s < road.length, id);
    if (x !== undefined) assert.ok(road.closest(x, z).distance < 12, `${id} is far from every road`);
  }
  assert.ok(redirects.some(({ source, destination }) => source === "/house" && destination === "/#world"), "/house, whose surprise is gone, leads to the start");
});
