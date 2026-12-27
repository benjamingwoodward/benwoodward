// MADE-UP VISITS, for tests and for looking at /visitors on this computer. Nobody in here exists: the addresses come from the ranges that are reserved for
// examples, and every drive is invented by the numbers below. Nothing of the site imports this file, and nothing in it ever reaches the real store.
//   madeUpVisits({ count, old, live, days, seed, now })   the visits, newest first, as readVisits() of src/lib/visits.ts returns them
//   madeUpStore(visits, totals)                           answers the commands of the store as Upstash would
import { readFileSync } from "node:fs";
import { story as written } from "../src/data/story.ts";
import { POINT, pointsOf, toText } from "../src/lib/way.ts";
import { makeRoad } from "../src/world/road.js";
import { START } from "../src/data/chapters.ts";
import { finds as beside } from "../src/data/finds.ts";
import { FIRST, ROAD, SURPRISES } from "../src/lib/first-island.ts";
import { BEFORE, story } from "../src/world/story.js";
import { FINDS } from "../src/world/toys/words.js";

const island = JSON.parse(readFileSync(new URL("../public/world/island.json", import.meta.url), "utf8")), road = makeRoad(island), END = Math.floor(road.length);
const MINUTE = 60e3, HOUR = 60 * MINUTE, DAY = 24 * HOUR;

/** The same numbers in every run. */
const dice = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// city, region, country, latitude, longitude, time zone, and how often
const PLACES = [
  ["Provo", "Utah", "United States", 40.23, -111.66, "America/Denver", 9], ["Lehi", "Utah", "United States", 40.39, -111.85, "America/Denver", 7], ["Salt Lake City", "Utah", "United States", 40.76, -111.89, "America/Denver", 6],
  ["San Francisco", "California", "United States", 37.77, -122.42, "America/Los_Angeles", 6], ["New York", null, "United States", 40.71, -74.01, "America/New_York", 6], ["Austin", "Texas", "United States", 30.27, -97.74, "America/Chicago", 4],
  ["Seattle", "Washington", "United States", 47.61, -122.33, "America/Los_Angeles", 3], ["Denver", "Colorado", "United States", 39.74, -104.98, "America/Denver", 3], ["Chicago", "Illinois", "United States", 41.88, -87.63, "America/Chicago", 3],
  ["Ashburn", "Virginia", "United States", 39.04, -77.49, "America/New_York", 2], ["Boston", "Massachusetts", "United States", 42.36, -71.06, "America/New_York", 2], ["Miami", "Florida", "United States", 25.76, -80.19, "America/New_York", 1],
  ["Tampere", null, "Finland", 61.5, 23.76, "Europe/Helsinki", 6], ["Helsinki", null, "Finland", 60.17, 24.94, "Europe/Helsinki", 5], ["Jyväskylä", null, "Finland", 62.24, 25.75, "Europe/Helsinki", 2], ["Oulu", null, "Finland", 65.01, 25.47, "Europe/Helsinki", 1],
  ["London", null, "United Kingdom", 51.51, -0.13, "Europe/London", 4], ["Berlin", null, "Germany", 52.52, 13.4, "Europe/Berlin", 3], ["Munich", null, "Germany", 48.14, 11.58, "Europe/Berlin", 1], ["Paris", null, "France", 48.86, 2.35, "Europe/Paris", 2],
  ["Stockholm", null, "Sweden", 59.33, 18.07, "Europe/Stockholm", 2], ["Amsterdam", null, "Netherlands", 52.37, 4.9, "Europe/Amsterdam", 2], ["Madrid", null, "Spain", 40.42, -3.7, "Europe/Madrid", 1], ["Zürich", null, "Switzerland", 47.38, 8.54, "Europe/Zurich", 1],
  ["Toronto", "Ontario", "Canada", 43.65, -79.38, "America/Toronto", 2], ["Vancouver", "British Columbia", "Canada", 49.28, -123.12, "America/Vancouver", 1], ["São Paulo", null, "Brazil", -23.55, -46.63, "America/Sao_Paulo", 2], ["Mexico City", null, "Mexico", 19.43, -99.13, "America/Mexico_City", 1],
  ["Bengaluru", null, "India", 12.97, 77.59, "Asia/Kolkata", 3], ["Singapore", null, "Singapore", 1.35, 103.82, "Asia/Singapore", 2], ["Tokyo", null, "Japan", 35.68, 139.69, "Asia/Tokyo", 1], ["Sydney", "NSW", "Australia", -33.87, 151.21, "Australia/Sydney", 1],
  ["Nairobi", null, "Kenya", -1.29, 36.82, "Africa/Nairobi", 1], ["Dubai", null, "United Arab Emirates", 25.2, 55.27, "Asia/Dubai", 1], [null, null, "Norway", 59.95, 10.75, "Europe/Oslo", 1], [null, null, null, null, null, null, 1],
];
// referrer, app, and how often
const SOURCES = [["https://www.linkedin.com/", null, 9], [null, "LinkedIn", 4], ["https://lnkd.in/", null, 1], [null, null, 9], ["https://www.google.com/", null, 5], ["https://github.com/", null, 2], ["https://t.co/", null, 2], ["https://redo.com/", null, 2], ["https://news.ycombinator.com/", null, 1], ["https://chatgpt.com/", null, 1]];
// client, width, height, touch, pictures per second, seconds until it runs, chance that it cannot run, and how often
const DEVICES = [
  ["Safari on iPhone", 393, 852, true, 58, 7, .03, 9], ["Safari on iPhone", 430, 932, true, 59, 6, .02, 3], ["Safari on iPhone", 375, 667, true, 41, 13, .15, 2], ["Chrome on Android", 412, 915, true, 46, 11, .08, 4], ["Chrome on Android", 360, 800, true, 27, 18, .22, 2],
  ["Chrome on macOS", 1512, 982, false, 60, 4, .01, 8], ["Safari on macOS", 1440, 900, false, 60, 5, .01, 3], ["Chrome on Windows", 1920, 1080, false, 57, 6, .03, 6], ["Edge on Windows", 1536, 864, false, 44, 9, .04, 2], ["Firefox on Windows", 1920, 1080, false, 52, 8, .05, 1], ["Firefox on Linux", 2560, 1440, false, 60, 5, .05, 1], ["Safari on iPad", 820, 1180, true, 59, 6, .02, 1],
];
const PHOTOS = Object.fromEntries(written.map(({ id, photos = [] }) => [id, photos.map(photo => photo.id)]));
const WHY = ["no webgl2", "no webgl2", "fell twice", "old browser", "Error: This device is too slow for the island."];

/** Is this spot on dry land, a little away from the coast? */
const { coast } = island;
const onLand = (x, z) => { let inside = false; for (let i = 0, k = coast.length - 1; i < coast.length; k = i++) { const [ax, az] = coast[i], [bx, bz] = coast[k]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside; } return inside; };

const asText = points => points.slice(0, 1200).map(point => toText(...point)).join("");

/** A drive from the driveway as far as `far`, with a stop at most places, here and there off the road, and sometimes a part of it back again. */
function drive(random, far, { roams, back, self }) {
  const points = [], reached = [];
  let waits = 0, driven = 0, aside = random() * 2 - 1, drift = 0, before = null;
  const go = (x, z, speed) => {
    const meters = before ? Math.hypot(x - before[0], z - before[1]) : 0;
    driven += meters;
    before = [x, z];
    points.push([x, z, meters / speed + waits]);
    waits = 0;
  };
  const along = (from, to) => {
    const way = Math.sign(to - from);
    for (let s = from; way > 0 ? s <= to : s >= to; s += way * 3) {
      drift = drift * .9 + (random() - .5) * (self ? .1 : .55);
      aside = Math.min(Math.max(aside + drift, -road.width(s) * .42), road.width(s) * .42);
      const { x, z } = road.at(s, self ? aside * .15 : aside), place = way > 0 && story.find(place => s + BEFORE >= place.s && s + BEFORE < place.s + 3);
      go(x, z, self ? 8 : 6 + random() * 8);
      if (place) {
        const stays = random() < .75 ? Math.round(3 + random() ** 2 * 40) : 1;
        reached.push([place.id, stays]);
        waits += stays;
      }
      if (way > 0 && random() < roams / 60) roam(s);
    }
  };
  /** Across the grass in a wide bend, and back onto the road. */
  const roam = s => {
    const { x, z, yaw } = road.at(s), side = random() < .5 ? -1 : 1, wide = 7 + random() * 13, bend = (side * (2.2 + random() * 2)) / wide;
    let [px, pz, turn] = [x, z, yaw - side * .7];
    for (let i = 0; i < 6 + random() * 24; i++) {
      turn += bend * 3 * (.6 + random() * .8);
      const nx = px - Math.sin(turn) * 3, nz = pz - Math.cos(turn) * 3;
      if (!onLand(nx * 1.05, nz * 1.05)) { turn += side * 1.2; continue; }
      [px, pz] = [nx, nz];
      go(px, pz, 4 + random() * 6);
    }
  };
  const { x, z } = road.at(START);
  before = [x, z];
  points.push([x, z, 0]);
  along(START + 3, far);
  if (back) along(far, Math.max(far - 40 - random() * 120, 8));
  return { points, reached, driven: Math.round(driven) };
}

/** A drive on the first island. Its road is a list of points, nine meters apart, and its way was written in sixteenths of a meter, counted from 128 meters before the middle. */
function firstDrive(random) {
  const top = FIRST.at(-1).s, far = random() < .3 ? top : Math.round(15 + random() * (top - 40)), points = [], put = value => (value + 128) * 16 / 12 - 170;
  for (let s = FIRST[0].s; s <= far; s += 3) {
    const at = s / 9, i = Math.min(Math.floor(at), ROAD.length / 2 - 2), [x, z, nextX, nextZ] = ROAD.slice(i * 2, i * 2 + 4);
    points.push([put(x + (nextX - x) * (at - i)), put(z + (nextZ - z) * (at - i)), points.length ? .4 + random() * .5 : 0]);
  }
  const finds = Object.keys(SURPRISES).filter(() => random() < .08);
  return { s: far, far, driven: far, self: 0, reached: FIRST.filter(({ s }) => s <= far).map(({ id }) => [id, Math.round(random() ** 3 * 45)]), ...(finds.length && { finds }), way: asText(points) };
}

/** old: "none", "mix" (everything older than a week was stored before the drives were, and what is older than four days was on the first island) or "only". live: how many of them are here right now. */
export function madeUpVisits({ count = 40, old = "mix", live = 0, days = 30, seed = 7, now = Date.now() } = {}) {
  const random = dice(seed), chance = dice(seed + 1), pick = list => { let at = random() * list.reduce((sum, item) => sum + item.at(-1), 0); return list.find(item => (at -= item.at(-1)) < 0) ?? list[0]; };
  const people = Array.from({ length: Math.ceil(count * .78) }, (_, i) => ({ ip: i < 254 ? `203.0.113.${i + 1}` : i < 508 ? `198.51.100.${i - 253}` : `2001:db8::${i.toString(16)}`, place: pick(PLACES), device: pick(DEVICES), source: pick(SOURCES) }));
  /** More of them lately, few at night where they live. */
  const when = ([, , , , , zone]) => {
    for (;;) {
      const ts = now - MINUTE - random() ** 1.7 * (days * DAY - MINUTE), hour = zone ? +new Intl.DateTimeFormat("en", { timeZone: zone, hour: "numeric", hourCycle: "h23" }).format(ts) : 12;
      if (random() < [.05, .03, .02, .02, .03, .06, .15, .35, .6, .85, .95, .9, .85, .9, .95, .9, .85, .75, .65, .7, .75, .6, .35, .15][hour]) return Math.round(ts);
    }
  };
  const visits = Array.from({ length: count }, (_, i) => {
    const person = random() < .72 ? people[i % people.length] : people[Math.floor(random() ** 2 * people.length)], here = i < live, ts = here ? now - Math.round((40 + random() * 200) * 1e3) : when(person.place);
    const [city, region, country, lat, lng, tz] = person.place, [referrer, app] = person.source, [client, wide, high, touch, frames, seconds, fails] = person.device;
    const visit = { ts, id: `made-up-${seed}-${i}`, ip: person.ip, place: [city, region, country].filter(Boolean).join(", ") || "an unknown location", city, region, country, lat, lng, client, path: "/", referrer, sentence: "Made up." };
    if (old === "only" || (old === "mix" && now - ts > 7 * DAY)) return { ...visit, client: client.replace(/iPhone|iPad/, "iOS"), duration: random() < .85 ? Math.round(4e3 + random() ** 3 * 4e5) : null };
    Object.assign(visit, { tz, app, device: /iPad/.test(client) ? "tablet" : touch ? "phone" : "computer" }, app && { client: client.replace(/^\w+/, app) });
    const luck = random(), ready = Math.round(seconds * 1e3 * (.7 + random() * .9)), first = old === "mix" && now - ts > 4 * DAY, trip = { v: first ? 1 : 2, at: here ? now - Math.round(random() * 18e3) : 0, screen: [wide, high], touch };
    if (!here && luck < fails) return finish({ ...trip, side: "story", state: "off", why: WHY[Math.floor(random() * WHY.length)], read: random() ** .5 }, 8 + random() ** 2 * 200);
    if (!here && luck < .12) return finish({ ...trip, side: "island", state: "loading" }, 1 + random() * seconds);
    if (!here && luck < .42 || here && i % 4 === 3) return finish({ ...trip, side: "story", state: "live", ready, read: Math.min(random() ** .6 * 1.1, 1) }, 9 + random() ** 2 * 300);
    const press = Math.round(1500 + random() ** 2 * 14e3), self = random() < .16, keen = random(), far = here ? 120 + random() * 900 : keen > .72 ? END : 30 + random() ** 1.25 * (END - 60);
    if (first) return finish({ ...trip, side: "island", state: "live", ready, press, level: 2, fps: frames, ...firstDrive(chance) }, press / 1e3 + 40 + random() * 200);
    const { points, reached, driven } = drive(random, far, { roams: self ? 0 : random() < .4 ? 1.6 : .25, back: !self && random() < .16, self });
    const long = points.reduce((sum, [, , s]) => sum + s, 0), end = far === END ? Math.round(press + long * 1e3) : undefined;
    const photos = reached.flatMap(([id]) => (PHOTOS[id] ?? []).filter((_, k) => random() < .34 / (k + 1)));
    const fun = () => (random() < .55 ? 0 : 1 + Math.floor(random() ** 3 * 14)), finds = far < 80 ? [] : Object.keys(FINDS).filter((_, k) => random() < .12 + .3 * (k + 1) / Object.keys(FINDS).length);
    return finish({ ...trip, side: "island", state: "live", ready, press, level: frames > 50 ? 3 : 2, fps: Math.round(Math.min(frames * (.8 + random() * .25), 60)), s: Math.round(far), far: Math.round(far), driven: self ? 0 : driven, self: self ? driven : 0, reached, photos, horns: fun(), hops: fun(), splashes: random() < .15 ? 1 + Math.floor(random() * 3) : 0, hits: fun(), ...(finds.length && { finds }), sound: random() < .4, way: asText(points), ...(end && { end }) }, (press + long * 1e3) / 1e3 + random() * 30);

    function finish(trip, seconds) {
      if (here) return { ...visit, duration: now - ts, trip };
      const duration = Math.round(seconds * 1e3), began = Math.min(ts, now - duration - MINUTE);                                  // only `live` of them are here now
      const found = first ? [] : beside.filter(({ chapter }) => trip.reached?.some(([id]) => id === chapter) && chance() < .16).map(({ id }) => id);
      return { ...visit, ts: began, duration, trip: { ...trip, ...(found.length && { found }), at: began + duration } };
    }
  });
  return visits.sort((a, b) => b.ts - a.ts);
}

/** Somebody who is here right now, as their page reported it last: it does so every 20 seconds, until the visit is over. */
export function madeUpProgress(visit, now = Date.now()) {
  const { trip, ts } = visit, points = pointsOf(trip.way), whole = trip.press ?? 0, end = ts + whole + points.reduce((sum, { t }) => sum + t, 0) * 1e3, at = Math.min(ts + Math.floor((now - ts) / 20e3) * 20e3, points.length ? end : now);
  if (!points.length) return { ...visit, duration: at - ts, trip: { ...trip, at } };
  let count = 0, left = (at - ts - whole) / 1e3;
  while (count < points.length && (left -= points[count].t) >= 0) count++;
  const near = points.slice(0, count = Math.max(count, 1)).map(({ x, z }) => road.nearest(x, z).s), far = Math.round(Math.max(...near)), share = count / points.length, reached = (trip.reached ?? []).filter(([id]) => story.find(place => place.id === id).s <= far);
  return { ...visit, duration: at - ts, trip: { ...trip, at, way: trip.way.slice(0, count * POINT), s: Math.round(near.at(-1)), far, driven: Math.round((trip.driven || trip.self) * share), self: 0, reached, photos: trip.photos?.filter(photo => reached.some(([id]) => PHOTOS[id]?.includes(photo))), end: undefined } };
}

/** What readTotals() would have added up. */
export function madeUpTotals(visits) {
  const sum = of => visits.reduce((all, visit) => all + (of(visit) || 0), 0), totals = { drives: sum(({ trip }) => trip?.way && 1), meters: sum(({ trip }) => (trip?.driven ?? 0) + (trip?.self ?? 0)), horns: sum(({ trip }) => trip?.horns), hops: sum(({ trip }) => trip?.hops), splashes: sum(({ trip }) => trip?.splashes), finds: sum(({ trip }) => trip?.finds?.length), stamps: sum(({ trip }) => trip?.v === 2 && (trip.reached?.length ?? 0) + (trip.found?.length ?? 0)), endings: sum(({ trip }) => trip?.end && 1) };
  for (const { ts } of visits) { const day = `day:${new Date(ts).toISOString().slice(0, 10)}`; totals[day] = (totals[day] ?? 0) + 1; }
  return totals;
}

/** One answer per command, for the few commands that the site uses. `written` collects everything that was meant to be kept. */
export function madeUpStore(visits, totals = madeUpTotals(visits), written = []) {
  const byId = Object.fromEntries(visits.map(visit => [visit.id, visit]));
  const value = key => {
    const [, kind, id] = key.match(/^visit:(dur|trip):(.+)$/) ?? [], visit = byId[id];
    if (!visit) return null;
    return kind === "trip" ? (visit.trip ? JSON.stringify(visit.trip) : null) : visit.duration == null ? null : String(visit.duration);
  };
  return ([command, ...args]) => {
    if (command === "LRANGE") return { result: visits.slice(+args[1], +args[2] + 1).map(({ trip, duration, ...row }) => JSON.stringify(row)) };
    if (command === "MGET") return { result: args.map(value) };
    if (command === "GET") return { result: value(args[0]) };
    if (command === "HGETALL") return { result: Object.entries(totals).flatMap(([key, count]) => [key, String(count)]) };
    written.push([command, ...args]);
    return { result: "OK" };
  };
}
