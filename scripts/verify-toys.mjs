// The island stays silent about a name that does not exist: a sound that nobody has recorded, a model that was never built, a surprise without its line. So this looks up everything that
// the toys call by name. It says nothing either when two parts of the picture use one name for different things.
//   npm run test:toys
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { KINDS } from "../src/world/look/air/spray.js";
import { SHORTCUTS } from "../src/world/shortcuts.js";
import { makeSound } from "../src/world/sound.js";
import { FINDS } from "../src/world/toys/words.js";

// The surprises are not on the new island yet (toys: null in src/world/island.js). What has to wait for them is written down here as "to do", and still runs.
const LATER = { todo: "the surprises do not stand on the new island yet" };
const HERE = new URL("..", import.meta.url), TOYS = "src/world/toys/", LONGEST = 52;
const read = file => readFileSync(new URL(file, HERE), "utf8");
const { places } = JSON.parse(read("public/world/places.json"));
const files = readdirSync(new URL(TOYS, HERE)).filter(file => file.endsWith(".js") && !["index.js", "typed.js", "words.js"].includes(file)).map(file => ({ file, text: read(TOYS + file) }));

/** The words in the first argument of every call of a function. play(fast ? "zip" : "clack", { at }) has two of them. */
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
    names.push(...text.slice(from, i).match(/(?<=')\w+(?=')/g) ?? []);
  }
  return names;
}
/** Every toy's names have to be among these. */
function known(called, list) {
  const wrong = files.flatMap(({ file, text }) => namesIn(text, called).filter(name => !list.includes(name)).map(name => `${file}: ${name}`));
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
test("every toy stands in the list", () => {
  const listed = read(`${TOYS}index.js`).match(/^const TOYS = \{([^}]*)\}/m)[1];
  for (const { file, text } of files) if (/^export function create\(/m.test(text)) assert.match(listed, new RegExp(`\\b${file.slice(0, -3)}\\b`), file);
});
test("every sound has been recorded", () => {
  const sound = makeSound();
  known("play", sound.sounds);
  sound.dispose();
});
test("every cloud of paint exists", () => known("burst", Object.keys(KINDS)));
test("every model is there, and is loaded only when somebody comes near", LATER, () => {
  for (const { file, text } of files) for (const name of namesIn(text, "bring")) {
    assert.ok(places[name]?.later && places[name].alone, `${file}: ${name}`);
    assert.ok(existsSync(new URL(`public/world/places/${name}.big.bin`, HERE)), name);
  }
});
test("every surprise has a line, and every line a surprise", () => {
  known("found", Object.keys(FINDS));
  const told = files.flatMap(({ text }) => namesIn(text, "found"));
  for (const [id, line] of Object.entries(FINDS)) {
    assert.ok(told.includes(id), `nobody finds "${id}"`);
    assert.match(line, /^Then /);
    assert.ok(line.length <= LONGEST, line);
  }
});
test("every short link leads to its toy", LATER, () => {
  const { redirects } = JSON.parse(read("vercel.json"));
  for (const [id, { toy }] of Object.entries(SHORTCUTS)) {
    assert.ok(redirects.some(({ source, destination }) => source === `/${id}` && destination === `/#world/${id}`), id);
    assert.ok(files.some(({ file }) => file === `${toy}.js`), `${id}: there is no "${toy}"`);
  }
});
