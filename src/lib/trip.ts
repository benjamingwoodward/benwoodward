/**
 * What somebody did on this page, as the page tells it itself: one object that holds everything so far, sent again and again (see VisitCounter.astro).
 * Anybody can send anything, so checkTrip lets through only what is named here, with the right type and no larger than it can be.
 */
import { photos, portraits, story, type ChapterId, type PhotoId } from "../data/story.ts";
import { NOTES } from "../data/notes.ts";
import { POINT, type IslandVersion } from "./way.ts";
import { finds as beside, type FindId } from "../data/finds.ts";
import type { FirstId } from "./first-island.ts";

export type Trip = {
  /** The original island, the short road and the 3.9 km road each use their own map. */
  v: IslandVersion;
  /** When the last report came. The server sets it. */
  at?: number;
  /** The page was hidden or closed with that report, so nobody is there any more. */
  away?: boolean;
  /** The side of the page that is up now, or was last. */
  side?: "island" | "story";
  /** ask: the island waits for a click. off: it does not run here, and why says the reason in a few words. */
  state?: "ask" | "loading" | "live" | "off";
  why?: string;
  /** Milliseconds from the start of the page until the island could be driven, until somebody pressed Start, and until the ending. */
  ready?: number;
  press?: number;
  end?: number;
  /** The window, in CSS pixels. */
  screen?: [number, number];
  /** They use a finger. */
  touch?: boolean;
  /** How rich the picture is, 0 to 3, and how many of them the car got per second while it rolled (the median). */
  level?: number;
  fps?: number;
  /** Where the car is along the road, and the furthest it has been, in meters. */
  s?: number;
  far?: number;
  /** Meters by hand, and while the car drove itself. */
  driven?: number;
  self?: number;
  /** The places in the order they were reached, with the seconds spent there. */
  reached?: [ChapterId | FirstId, number][];
  /** The places off the road that they found, by their names in data/finds.ts, in the order in which they found them. */
  found?: FindId[];
  /** The photos that they saw large, by their names in data/story.ts. The page tells their addresses. */
  photos?: PhotoId[];
  /** The surprises that they met, by their names in data/notes.ts. */
  finds?: string[];
  horns?: number;
  hops?: number;
  splashes?: number;
  hits?: number;
  /** The island could be heard. */
  sound?: boolean;
  /** How far down the story they have been, 0 to 1. */
  read?: number;
  /** The drive, see lib/way.ts. */
  way?: string;
};

const DAY = 86_400_000;
const PLACES = story.map(({ id }) => id);
/** The portrait at the top of the story is cut from the photo by the river. The painted views of the island are no photos. */
const photoAt = (address: unknown) => photos.find(({ src }) => src === address)?.id ?? (portraits.some(({ src }) => src === address) ? "tampere" : undefined);
/** Points that a way may have. */
export const LONGEST = 1200;

const upTo = (most: number) => (value: unknown) => typeof value === "number" && value >= 0 ? Math.min(Math.round(value), most) : undefined;
const oneOf = <T>(...known: T[]) => (value: unknown) => known.find(one => one === value);
const listOf = <T>(value: unknown, read: (one: unknown) => T | undefined, most: number) =>
  Array.isArray(value) ? value.slice(0, most).map(read).filter(one => one !== undefined) as T[] : undefined;
const flag = oneOf(true, false), time = upTo(DAY), count = upTo(9999), meters = upTo(99_999), pixels = upTo(19_999);

const checks: { [Key in Exclude<keyof Trip, "v" | "at">]-?: (value: unknown) => Trip[Key] } = {
  away: flag,
  side: oneOf("island", "story"),
  state: oneOf("ask", "loading", "live", "off"),
  why: value => typeof value === "string" ? value.replace(/[^\x20-\x7e]+/g, " ").trim().slice(0, 80) || undefined : undefined,
  ready: time,
  press: time,
  end: time,
  screen: value => { const [width, height] = listOf(value, pixels, 2) ?? []; return width && height ? [width, height] : undefined; },
  touch: flag,
  level: upTo(3),
  fps: upTo(240),
  s: upTo(3900),
  far: upTo(3900),
  driven: meters,
  self: meters,
  reached: value => {
    const stays = new Map(listOf(value, one => { const [id, seconds] = Array.isArray(one) ? one : [], place = oneOf(...PLACES)(id); return place && [place, upTo(DAY / 1000)(seconds) ?? 0] as const; }, PLACES.length));
    return stays.size ? [...stays] : undefined;
  },
  found: value => { const been = new Set(listOf(value, oneOf(...beside.map(({ id }) => id)), 99)); return been.size ? [...been] : undefined; },
  photos: value => { const seen = new Set(listOf(value, photoAt, 24)); return seen.size ? [...seen] : undefined; },
  finds: value => { const met = new Set(listOf(value, oneOf(...Object.keys(NOTES)), 99)); return met.size ? [...met] : undefined; },
  horns: count,
  hops: count,
  splashes: count,
  hits: count,
  sound: flag,
  read: value => typeof value === "number" && value >= 0 ? Math.round(Math.min(value, 1) * 100) / 100 : undefined,
  way: value => typeof value === "string" && value.length <= LONGEST * POINT && value.length % POINT === 0 && /^[\w-]+$/.test(value) ? value : undefined,
};

/** A trip that was saved some time ago, without the surprises that the island has lost since. The first island does not change any more, so its drives stay as they are. */
export function today({ finds, ...facts }: Trip): Trip {
  const there = facts.v === 1 ? finds : checks.finds(finds);
  return there ? { ...facts, finds: there } : facts;
}

/** The trip without anything that does not belong there, or null if it is none. */
export function checkTrip(told: unknown): Trip | null {
  if (!told || typeof told !== "object") return null;
  const { v } = told as Trip;
  if (v !== 2 && v !== 3) return null;
  const limits = v === 2 ? { ...checks, s: upTo(1999), far: upTo(1999) } : checks;
  const facts = Object.entries(limits).map(([key, check]) => [key, check((told as Record<string, unknown>)[key])]);
  return { v, ...Object.fromEntries(facts.filter(([, value]) => value !== undefined)) };
}
