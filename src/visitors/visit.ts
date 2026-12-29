// What is known about a visit, and what follows from it. Visits from before the drives were recorded only know when, where from and how long.
import { finds as beside } from "../data/finds";
import { FIRST } from "../lib/first-island";
import type { Row } from "../lib/known";
import { distance, original } from "../world/route.js";
import { story } from "../world/story.js";
import { readDrive, type Drive } from "./drive";

export type Kind = "drove" | "read" | "looked" | "failed" | "unknown";
export type Visit = Row & {
  key: string;
  /** Which visit of this address it is, and how many there are. */
  nth: number;
  of: number;
  /** From the address that this page is looked at from. */
  mine: boolean;
  source: string;
  /** "Safari on iPhone", and what kind of device that is. */
  on: string;
  size: "phone" | "tablet" | "computer" | null;
  kind: Kind;
  drive: Drive | null;
  /** It was on the first, small island. That had ten places as well, but others, see lib/first-island.ts. */
  first: boolean;
  /** The farthest place reached, as its number on the road of that island, or -1. The last one is the top on both. */
  got: number;
  here: boolean;
};

const HERE = 45e3; // milliseconds: older than this, the last report no longer says that somebody is here
const MOVED = 12; // meters from which on it is a drive
export const READ = .08; // of the story: less than this is only a glance

/** Which places of the web are meant by the name of a host. */
const SOURCES: [RegExp, string][] = [
  [/linkedin|(^|\.)lnkd\.in$/, "LinkedIn"], [/^mail\.google\.|gmail|com\.google\.android\.gm$/, "Gmail"], [/(^|\.)google\.|googlequicksearchbox/, "Google"], [/(^|\.)bing\.com$/, "Bing"], [/duckduckgo/, "DuckDuckGo"], [/^(t\.co|x\.com|(mobile\.)?twitter\.com|com\.twitter\.android)$/, "X"],
  [/(^|\.)github\.(com|io)$/, "GitHub"], [/instagram/, "Instagram"], [/facebook/, "Facebook"], [/^news\.ycombinator\.com$/, "Hacker News"], [/(^|\.)reddit\.com$/, "Reddit"], [/(^|\.)(chatgpt|openai)\.com$/, "ChatGPT"], [/(^|\.)claude\.ai$/, "Claude"],
  [/perplexity/, "Perplexity"], [/slack/, "Slack"], [/(^|\.)(redo|getredo)\.com$/, "Redo"], [/(^|\.)youtube\.com$/, "YouTube"], [/(^|\.)notion\.(so|site)$/, "Notion"],
];
export const DIRECT = "No link";
function sourceOf({ referrer, app }: Row) {
  if (app) return app;
  if (!referrer) return DIRECT;
  let host = referrer;
  try { host = new URL(referrer).hostname.replace(/^www\./, "") || referrer; } catch { /* then as it came */ }
  return SOURCES.find(([pattern]) => pattern.test(host))?.[1] ?? host.slice(0, 60);
}

/** Older rows only have the name of the browser, and call an iPhone and an iPad both "iOS". */
const sizeOf = ({ client, device }: Row): Visit["size"] => device ?? (/iOS|iPhone|Android/.test(client) ? "phone" : /iPad/.test(client) ? "tablet" : /macOS|Windows|Linux|ChromeOS/.test(client) ? "computer" : null);

/** Somebody at home has the same address the whole time. With the new kind of addresses only the first half of it stays. */
const homeOf = (ip: string) => ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;

const read = new Map<string, { way: string; drive: Drive | null }>();
/** Reading a drive takes a moment, so it is only read again when it has grown. */
function driveOf(key: string, way?: string) {
  if (!way) return null;
  const before = read.get(key);
  if (before?.way === way) return before.drive;
  const drive = readDrive(way);
  read.set(key, { way, drive });
  return drive;
}

/** All visits of people, newest first. now: the time on the server, because `at` was written with that. own: the address that this page is looked at from. */
export function inflate(rows: Row[], now: number, own?: string | null): Visit[] {
  const total = new Map<string, number>(), so = new Map<string, number>(), people = rows.filter(({ bot }) => !bot).sort((a, b) => a.ts - b.ts);
  for (const { ip } of people) total.set(ip, (total.get(ip) ?? 0) + 1);
  return people.map(row => {
    const { trip, ip } = row, key = row.id ?? String(row.ts), nth = (so.get(ip) ?? 0) + 1, drove = (trip?.driven ?? 0) + (trip?.self ?? 0) >= MOVED, far = trip?.far ?? 0;
    so.set(ip, nth);
    const kind: Kind = !trip ? "unknown" : drove ? "drove" : (trip.read ?? 0) > READ ? "read" : trip.state === "off" ? "failed" : "looked";
    const first = trip?.v === 1, got = drove ? roadOf(first).findLastIndex(({ id, s }) => far >= (trip?.v === 2 ? original(s) : s) - 4 || !!trip!.reached?.some(([place]) => place === id)) : -1;
    return { ...row, key, nth, of: total.get(ip)!, mine: !!own && homeOf(own) === homeOf(ip), source: sourceOf(row), on: row.client.replace("macOS", "Mac"), size: sizeOf(row), kind, drive: drove && trip?.v === 3 ? driveOf(key, trip?.way) : null, first, got, here: !!trip?.at && !trip.away && now - trip.at < HERE };
  }).reverse();
}
/** Compare progress on the two roads by chapter while retaining the actual distance driven. */
export const progressOf = (trip: Row["trip"]) => trip?.v === 2 ? distance(trip.far ?? 0) : trip?.far ?? 0;
export const isRecorded = ({ kind }: Visit) => kind !== "unknown";

/** The places of the road, and how many. */
export const stops = story;
export const TOP = story.length - 1;
export function roadOf(first: boolean): readonly { id: string; s: number }[] { return first ? FIRST : story; }
/** The stamps that a drive was good for: one for every chapter, and one for every place off the road. The passport itself stays in the browser of its owner, and tells nobody how full it is. */
export const stampsOf = ({ first, trip }: Visit) => first ? 0 : (trip?.reached?.length ?? 0) + (trip?.found?.length ?? 0);
export const STAMPS = story.length + beside.length;
/** Whoever reads is where the story is. The places have the same order there. In meters along the road. */
export const placeOfReader = (share: number) => { const at = Math.min(Math.max(share, 0), .999) * TOP, i = Math.floor(at); return stops[i].s + (stops[i + 1].s - stops[i].s) * (at - i); };

// ---------------------------------------------------------------- what to look at

export type Span = "day" | "week" | "month" | "all";
export type Pick = { span: Span; from?: number; to?: number; country?: string; city?: string; source?: string; on?: string; size?: string; reached?: number; turned?: number; kind?: Kind; photo?: string; find?: string; found?: string; /** Only drives on the first island. Then `reached` and `turned` are places of its road. */ first?: boolean; who?: string; again?: boolean; others?: boolean };
export const DAY = 864e5;
export const SPANS: Record<Span, { word: string; long: number }> = { day: { word: "24 hours", long: DAY }, week: { word: "7 days", long: 7 * DAY }, month: { word: "30 days", long: 30 * DAY }, all: { word: "All", long: Infinity } };

export const inTime = ({ span, from, to }: Pick, now: number) => ({ ts }: Row) => from != null ? ts >= from && ts < to! : now - ts <= SPANS[span].long;
export const fits = ({ country, city, source, on, size, reached, turned, kind, photo, find, found, first, who, again, others }: Pick) => (visit: Visit) =>
  (country == null || (visit.country ?? "") === country) && (city == null || (visit.city ?? "") === city) && (source == null || visit.source === source) && (on == null || visit.on === on) && (size == null || visit.size === size) &&
  (!first || visit.first && visit.kind === "drove") && (reached == null || visit.got >= reached && (visit.first === !!first || reached === TOP)) && (turned == null || visit.got === turned && visit.first === !!first) && (kind == null || visit.kind === kind) && (photo == null || !!visit.trip?.photos?.includes(photo as never)) && (find == null || !visit.first && !!visit.trip?.finds?.includes(find)) && (found == null || !!visit.trip?.found?.includes(found as never)) &&
  (who == null || visit.ip === who) && (again == null || visit.nth > 1 === again) && (!others || !visit.mine);

// ---------------------------------------------------------------- counting

export const people = (visits: Row[]) => new Set(visits.map(({ ip }) => ip)).size;
export const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
/** How often each name comes, the most frequent one first. */
export function counts<T>(list: T[], nameOf: (item: T) => string | null | undefined): [name: string, count: number][] {
  const found = new Map<string, number>();
  for (const item of list) { const name = nameOf(item); if (name != null) found.set(name, (found.get(name) ?? 0) + 1); }
  return [...found].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
