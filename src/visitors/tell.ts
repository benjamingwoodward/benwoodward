// Everything that the page says about visits. Each sentence is put together from what was recorded, and says nothing where nothing was.
import type { ChapterId } from "../data/story";
import { FINDS } from "../world/toys/words.js";
import { between, type Drive } from "./drive";
import { DIRECT, isRecorded, median, people, READ, roadOf, SPANS, STAMPS, stampsOf, stops, TOP, type Pick, type Visit } from "./visit";
import { finds as beside } from "../data/finds";
import { FIRST, SURPRISES } from "../lib/first-island";

/** A piece of a sentence. pick: pressing it shows only those. open: pressing it opens this visit. here: the red mark stands behind it. */
export type Part = string | { text: string; pick?: Partial<Pick>; open?: string; here?: boolean };

const NAMES: Record<ChapterId, string> = { harbor: "the six cities", workshop: "the workshop", market: "the marketplace", arctic: "the Arctic Circle", mountains: "the mountains", crossroads: "New York", desert: "Texas", hackathon: "the hackathon", city: "the city", observatory: "the top" };
const INSIDE: ChapterId[] = ["harbor", "mountains", "crossroads", "desert", "city"]; // one is in New York, but at the workshop
/** first: on the first island, where the places had other names. */
export function at(stop: number, first = false) {
  if (stop < 0) return "at the start";
  if (first) return `${FIRST[stop].id === "finland" ? "in" : "at"} ${FIRST[stop].name}`;
  const { id } = stops[stop];
  return `${INSIDE.includes(id) ? "in" : "at"} ${NAMES[id]}`;
}
export const asFar = (stop: number, first = false) => stop < (first ? 1 : 0) ? "a few meters" : stop === TOP ? "all the way to the top" : `as far as ${first ? FIRST[stop].name : NAMES[stops[stop].id]}`;
/** The same for a visit, which says so if it was on the first island: "as far as Finland on the first island". */
const asFarAs = ({ got, first }: Visit) => `${asFar(got, first)}${first ? ` ${got === TOP ? "of" : "on"} the first island` : ""}`;

/** A place off the road: "Map room", and in a sentence "the map room". */
export const besideOf = (id: string) => beside.find(find => find.id === id)?.name ?? id;
export const theOne = (id: string) => { const name = besideOf(id); return `the ${name.charAt(0).toLowerCase()}${name.slice(1)}`; };

/** A surprise, in the words that the visitor has read: “Then you came too close”. */
export const wordsOf = (find: string) => `“${(FINDS as Record<string, string>)[find] ?? find}”`;

// ---------------------------------------------------------------- numbers, times and places

const english = new Intl.NumberFormat("en-US");
export const number = (n: number) => english.format(Math.round(n));
/** "1 photo", "3 photos". A number never stands alone at the end of a line. */
export const count = (n: number, word: string, words = `${word}s`) => `${number(n)}\u00a0${n === 1 ? word : words}`;
/** The same in a sentence: "one photo", "3 photos". */
export const many = (n: number, word: string, words?: string) => n === 1 ? `one ${word}` : count(n, word, words);
export const times = (n: number) => n === 1 ? "once" : n === 2 ? "twice" : `${number(n)}\u00a0times`;
export const list = (parts: string[], and = "and") => parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} ${and} ${parts.at(-1)}`;
export const upper = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
/** "one drove", "24 drove" */
const some = (n: number, did: string) => `${n === 1 ? "one " : `${number(n)}\u00a0`}${did}`;
const FEW = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** "48 s", "3 min 12 s", "1 h 5 min" */
export function long(ms: number) {
  const seconds = Math.round(ms / 1000), minutes = Math.floor(seconds / 60);
  if (seconds < 60) return `${seconds}\u00a0s`;
  if (minutes < 60) return seconds % 60 && minutes < 20 ? `${minutes}\u00a0min ${seconds % 60}\u00a0s` : `${minutes}\u00a0min`;
  return minutes % 60 ? `${Math.floor(minutes / 60)}\u00a0h ${minutes % 60}\u00a0min` : `${minutes / 60}\u00a0h`;
}
const tenths = (ms: number) => `${(ms / 1000).toFixed(ms < 9950 ? 1 : 0)}\u00a0s`;
export function ago(ms: number) {
  const minutes = Math.round(ms / 6e4), hours = Math.round(ms / 36e5), days = Math.round(ms / 864e5);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes === 1 ? "a minute ago" : `${minutes} minutes ago`;
  if (hours < 24) return hours === 1 ? "an hour ago" : `${hours} hours ago`;
  return days === 1 ? "a day ago" : `${days} days ago`;
}
const format = (options: Intl.DateTimeFormatOptions, zone?: string | null) => new Intl.DateTimeFormat("en-US", { ...options, ...(zone && { timeZone: zone }) });
/** "6:45 pm" */
export const clock = (ts: number, zone?: string | null) => format({ hour: "numeric", minute: "2-digit" }, zone).format(ts).replace(/\s?([AP])M/i, (_, half) => `\u00a0${half.toLowerCase()}m`);
/** "3:45 in the morning" */
function daytime(ts: number, zone: string) {
  const hour = +format({ hour: "numeric", hourCycle: "h23" }, zone).format(ts);
  return `${clock(ts, zone).replace(/\s[ap]m/, "")} ${hour < 5 ? "at night" : hour < 12 ? "in the morning" : hour < 17 ? "in the afternoon" : hour < 21 ? "in the evening" : "at night"}`;
}
/** "6 pm" */
export const hourName = (hour: number) => hour % 24 === 0 ? "midnight" : hour === 12 ? "noon" : `${hour % 12}\u00a0${hour < 12 ? "am" : "pm"}`;
export const date = (ts: number) => format({ month: "long", day: "numeric" }).format(ts);
export const weekday = (ts: number) => format({ weekday: "long" }).format(ts);
export const dayKey = (ts: number) => new Intl.DateTimeFormat("en-CA").format(ts);
export function dayName(ts: number, now: number) {
  const key = dayKey(ts), yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return key === dayKey(now) ? "Today" : key === dayKey(+yesterday) ? "Yesterday" : `${weekday(ts)}, ${date(ts)}`;
}
const zoneHere = format({}).resolvedOptions().timeZone;
/** What the clock said where they are, if that is another time than here: "3:45 in the morning". */
export const clockThere = ({ ts, tz }: Visit) => tz && tz !== zoneHere && clock(ts, tz) !== clock(ts) ? daytime(ts, tz) : null;

/** "Tampere, Finland", "Austin, Texas", "New York", "Norway" */
export function placeOf({ city, region, country, place }: Visit) {
  if (country === "United States" && city) return region && region !== city ? `${city}, ${region}` : city;
  if (city && country) return city === country ? city : `${city}, ${country}`;
  return city ?? country ?? (/unknown/.test(place) ? "Somewhere" : place);
}
export const shortPlace = (visit: Visit) => visit.mine ? "You" : visit.city ?? visit.country ?? "Somebody";
const nth = (n: number) => `${number(n)}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

// ---------------------------------------------------------------- right now

/** The place that a car stands at, as its number, or -1. */
export function stopAt({ s }: Drive, head: number) { const meters = between(s, head); return stops.findIndex(stop => Math.abs(stop.s - meters) < 8); }
/** Where a car is, in a few words. head: how far into the drive, see headAt. */
export function whereIs(visit: Visit, head?: number) {
  const { trip, drive } = visit;
  if (trip?.side === "story") return "reading the story";
  if (trip?.state === "loading") return "just arriving";
  if (!drive) return "on the first screen";
  const last = drive.count - 1, now = head ?? last, s = between(drive.s, now), before = between(drive.s, Math.max(now - 3, 0));
  const near = stopAt(drive, now);
  if (near >= 0) return at(near);
  if (between(drive.away, now) > 9) return "off the road";
  const next = stops.findIndex(stop => stop.s > s);
  return s < before - 1 ? `on the way back to ${NAMES[stops[Math.max((next < 0 ? TOP + 1 : next) - 1, 0)].id]}` : `on the way to ${NAMES[stops[next < 0 ? TOP : next].id]}`;
}
/** Who is here right now. where: what each of them does, in the same order. */
export function here(live: Visit[], where: string[]): Part[] {
  if (!live.length) return [];
  if (live.length > 1) {
    const mine = live.some(visit => visit.mine), others = [...new Set(live.filter(visit => !visit.mine).map(({ city, country }) => city ?? country ?? "somewhere"))], from = others.length ? `from ${list(others.length > 3 ? [...others.slice(0, 3), "elsewhere"] : others)}` : "";
    if (mine && live.length === 2 && others.length) return [{ text: `You and somebody ${from} are here right now`, here: true }, "."];
    return [{ text: `${FEW[live.length] ?? number(live.length)} are here right now`, here: true }, mine ? ", and one of them is you." : from ? `, ${from}.` : "."];
  }
  const [one] = live, city = one.city ?? one.country;
  return [{ text: one.mine ? `You are ${where[0]} right now` : `Somebody${city ? ` from ${city}` : ""} is ${where[0]} right now`, open: one.key, here: true }, "."];
}

// ---------------------------------------------------------------- the day

export function when({ span, from, to }: Pick, oldest: number) {
  if (from == null) return span === "all" ? `since ${date(oldest)}` : `in the last ${SPANS[span].word}`;
  const hours = (to! - from) / 36e5;
  return hours < 1.5 ? `on ${weekday(from)} between ${clock(from)} and ${clock(to!)}` : hours < 36 ? `on ${weekday(from)}, ${date(from)}` : `from ${date(from)} to ${date(to! - 1)}`;
}
const SIZES: Record<string, string> = { phone: "on a phone", tablet: "on a tablet", computer: "on a computer" };
const whom = ({ country, city, source, on, size }: Pick) => [city ? `from ${city}` : country != null ? `from ${country || "somewhere unknown"}` : "", source ? source === DIRECT ? "without a link" : `sent by ${source}` : "", size ? SIZES[size] : "", on ? `with ${on}` : ""].filter(Boolean).map(words => ` ${words}`).join("");
/** What those have in common who were picked, or that they came by. */
function common({ reached, turned, kind, photo, found, first, again }: Pick, caption: (photo: string) => string) {
  const there = first ? " on the first island" : "", did = [
    (kind === "drove" || first) && reached == null && turned == null ? `drove${there}` : kind === "read" ? "read the story" : kind === "failed" ? "could not run the island" : kind === "looked" ? "only looked at the first screen" : kind === "unknown" ? "came before drives were recorded" : "",
    turned != null ? `turned back ${at(turned, first)}${there}` : reached === TOP ? `made it to the top${first ? " of the first island" : ""}` : reached != null ? `got ${asFar(reached, first)}${there}` : "", found ? `found ${theOne(found)}` : "", photo ? `opened “${caption(photo)}”` : "", again == null ? "" : again ? "came back" : "came for the first time",
  ].filter(Boolean);
  return did.length ? list(did) : "came by";
}

type Day = { shown: Visit[]; pick: Pick; live: Visit[]; where: string[]; /** When the oldest visit was. */ oldest: number; /** The newest one of all. */ last?: Visit; now: number; caption: (photo: string) => string };
/** The day, as somebody would tell it. */
export function tell({ shown, pick, live, where, oldest, last, now, caption }: Day): Part[] {
  const n = people(shown), did = common(pick, caption), time = when(pick, oldest), now_ = here(live, where), before: Part[] = now_.length ? [...now_, " "] : [];
  if (!last) return ["Nobody has been here yet."];
  if (!n) return [...before, `Nobody${whom(pick)} ${did} ${time}.`, ...(did === "came by" && !whom(pick) && pick.from == null && !live.length ? [" The last one came ", { text: `from ${placeOf(last)}`, open: last.key }, `, ${ago(now - last.ts)}.`] : [])];
  const parts: Part[] = [...before, `${upper(many(n, "person", "people"))}${whom(pick)} ${did} ${time}`];
  if (n === 1) {
    const [visit] = shown, { kind, duration, here: still } = visit, told = kind === "drove" ? `drove ${asFarAs(visit)}` : kind === "read" ? "read the story" : "";
    parts.push(", ", { text: `from ${placeOf(visit)}`, open: visit.key }, shown.length > 1 ? `, ${times(shown.length)}.` : ".");
    if (!still && shown.length === 1 && (told || duration)) parts.push(` They ${list([told, duration ? `stayed ${long(duration)}` : ""].filter(Boolean))}.`);
    return parts;
  }
  parts.push(".");
  if (did !== "came by") return parts;
  const known = shown.filter(isRecorded), drove = people(known.filter(({ kind }) => kind === "drove")), top = people(known.filter(({ got }) => got === TOP)), read = people(known.filter(({ kind }) => kind === "read"));
  if (!known.length) {
    const countries = new Set(shown.map(({ country }) => country).filter(Boolean)).size, middle = median(shown.flatMap(({ duration }) => duration ?? []));
    const both = [countries > 1 && pick.country == null ? `They came from ${number(countries)} countries` : "", middle && n > 4 ? `${countries > 1 && pick.country == null ? "half" : "Half"} of the visits were longer than ${long(middle)}` : ""].filter(Boolean);
    if (both.length) parts.push(` ${both.join(", and ")}.`);
    return parts;
  }
  if (!drove) { if (known.length === shown.length) parts.push(n === 2 ? " Neither of them drove." : " Nobody drove."); }
  else if (top === drove && drove > 1) parts.push(" ", { text: `${drove === 2 ? "Both who drove" : `All ${number(drove)} who drove`} made it to the top`, pick: { reached: TOP } }, ".");
  else {
    parts.push(" ", { text: upper(some(drove, "drove")), pick: { kind: "drove" } });
    const best = known.reduce((one, other) => other.got > one.got ? other : one);
    if (drove === 1) parts.push(`, ${asFarAs(best)}.`);
    else if (top) parts.push(", ", { text: some(top, "made it to the top"), pick: { reached: TOP } }, ".");
    else parts.push(best.got > 0 ? `, the farthest ${asFarAs(best)}.` : ".");
  }
  if (read) parts.push(" ", { text: upper(some(read, "read the story")), pick: { kind: "read" } }, ".");
  return parts;
}
/** A day of the diary in one sentence. One visit alone needs none, because its story follows. */
export function sumUp(visits: Visit[]) {
  if (visits.length < 2) return "";
  const drove = people(visits.filter(({ kind }) => kind === "drove")), top = people(visits.filter(({ got }) => got === TOP)), all = people(visits);
  return `${upper(list([`${many(all, "person", "people")} came by`, drove ? some(drove, "drove") : "", top ? some(top, "made it to the top") : ""].filter(Boolean)))}.`;
}

// ---------------------------------------------------------------- one visit

const WITH: Record<string, string> = { iPhone: "an iPhone", iPad: "an iPad", macOS: "a Mac", Windows: "Windows", Linux: "Linux", Android: "an Android phone", ChromeOS: "a Chromebook", iOS: "an iPhone or iPad" };
const deviceOf = ({ client, size }: Visit) => { const system = client.split(" on ")[1]; return system === "Android" && size === "tablet" ? "an Android tablet" : WITH[system]; };
const stands = ({ trip }: Visit) => [...trip?.reached ?? []].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
const readSo = (share: number) => share > .93 ? "read the story to the end" : share > .6 ? "read most of the story" : share > .35 ? "read half of the story" : "began to read the story";

const STOOD = 15; // seconds from which on a stop is worth a word
const NOTABLE = 3; // things that a story tells at most, besides how far and how long
/** One visit as a small story. The rest of it is in factsOf. While somebody is here, it is the red mark that tells how far they have come. */
export function storyOf(visit: Visit): string {
  const { trip, kind, source, duration, got, first } = visit, device = deviceOf(visit), did = [source === DIRECT ? `Came without a link${device ? `, on ${device}` : ""}` : `Came from ${source}${device ? ` on ${device}` : ""}`];
  if (kind === "looked") did.push(trip?.state === "loading" ? "left before the island was there" : "looked at the first screen");
  if (kind === "drove" && !visit.here) did.push(`${(trip!.self ?? 0) > (trip!.driven ?? 0) ? "let the car drive" : "drove"} ${asFarAs(visit)}`);
  const [place, seconds] = stands(visit), stop = roadOf(first).findIndex(({ id }) => id === place), { photos = [], found = [], finds = [], splashes = 0, horns = 0, read = 0 } = trip ?? {};
  // in the order in which one would tell it. The second number says how remarkable it is
  const more = ([
    [kind === "drove" && !visit.here && seconds >= STOOD && `stood ${stop === got ? "there" : at(stop, first)} for ${long(seconds * 1e3)}`, 3], [found.length > 0 && `found ${found.length > 1 ? count(found.length, "place off the road", "places off the road") : theOne(found[0])}`, 6], [finds.length > 0 && `met ${many(finds.length, "surprise")}`, 5], [photos.length > 0 && `opened ${many(photos.length, "photo")}`, 5],
    [splashes > 0 && (splashes === 1 ? "drove into the water" : `drove into the water ${times(splashes)}`), 4], [horns > 0 && `honked ${times(horns)}`, 1], [read > READ && readSo(read), kind === "read" ? 6 : 2],
  ] as [string | false, number][]).filter(([words]) => words), least = more.map(([, weight]) => weight).sort((a, b) => b - a)[NOTABLE - 1] ?? 0;
  did.push(...more.filter(([, weight]) => weight >= least).map(([words]) => words as string));
  if (duration) did.push(`${visit.here ? "has been here for" : "stayed"} ${long(duration)}`);
  return `${list(did)}.${trip?.state === "off" ? ` The island could not run: ${reason(visit)}.` : ""}`;
}
const REASONS: [RegExp, string][] = [[/no webgl2/, "the browser has no WebGL 2"], [/old browser/, "the browser is too old"], [/fell twice/, "it stopped twice"], [/too slow/, "the device is too slow"], [/answered \d+|fetch|load|import/i, "some files did not arrive"]];
/** Why the island did not run there. The page itself writes it down, in world/main.js, scripts/start-world.ts and components/world/Hud.astro. */
export const reason = ({ trip }: Visit) => REASONS.find(([pattern]) => pattern.test(trip?.why ?? ""))?.[1] ?? trip?.why ?? "no reason given";

/** A short piece of a list stays in one line: "sound off". */
const together = (words: string) => words.length < 30 ? words.replaceAll(" ", "\u00a0") : words;
/** Everything else that is known about a visit. places: what the places of the road are called on the map. */
export function factsOf(visit: Visit, places: string[]): [string, Part[]][] {
  const { trip, ip, on, referrer, of, app, first } = visit, facts: [name: string, words: Part[]][] = [], add = (name: string, ...parts: (string | false | undefined | null)[]) => { const said = parts.filter(Boolean) as string[]; if (said.length) facts.push([name, [said.map(together).join(", ")]]); };
  add("Browser", on, trip?.screen && `${trip.screen[0]} × ${trip.screen[1]}`, trip?.touch && "touch");
  if (trip?.ready != null || trip?.press != null) add("Island", trip.ready != null && `drivable after ${tenths(trip.ready)}`, trip.press != null && `Start pressed after ${tenths(trip.press)}`);
  add("Picture", trip?.fps != null && `${number(trip.fps)} per second`, trip?.level != null && `quality ${trip.level} of 3`, trip?.sound != null && `sound ${trip.sound ? "on" : "off"}`);
  if (trip && visit.kind === "drove") add("Drive", trip.driven ? `${number(trip.driven)} m by hand` : "", trip.self ? `${number(trip.self)} m by itself` : "", trip.horns ? count(trip.horns, "horn") : "", trip.hops ? count(trip.hops, "jump") : "", trip.splashes ? count(trip.splashes, "splash", "splashes") : "", trip.hits ? count(trip.hits, "bump") : "", trip.end != null && "saw the end");
  if (trip?.reached) add("Chapters", ...trip.reached.map(([place, seconds]) => { const stop = roadOf(first).findIndex(({ id }) => id === place); return stop >= 0 && `${first ? FIRST[stop].place : places[stop]}${seconds ? ` ${long(seconds * 1e3)}` : ""}`; }));
  if (trip?.found) add("Found", ...trip.found.map(besideOf));
  if (visit.kind === "drove" && !first) add("Stamps", `${stampsOf(visit)} of ${STAMPS}`);
  if (trip?.finds) add("Surprises", ...trip.finds.map(find => first && SURPRISES[find] ? `“${SURPRISES[find]}”` : wordsOf(find)));
  if (trip?.state === "off") add("Stopped", trip.why ?? "no reason given");
  add("Link", referrer ?? (app ? `none, opened in the ${app} app` : "none"));
  facts.push(["Address", [ip, ", ", of > 1 ? { text: `${nth(visit.nth)} of ${number(of)} visits`, pick: { who: ip } } : "their only visit", ...(visit.mine ? [". It is yours: ", { text: "leave out mine", pick: { others: true } }] : [])]]);
  return facts;
}
