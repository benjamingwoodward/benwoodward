/**
 * The twelve places off the road. The road tells the story, and whoever leaves it finds here who tells it. This is the one table of them: where they are, how near one has to come, what the camera
 * shows there, the first line, and the sign that is stamped into the passport. What moves at a place is in its own module, see src/world/places/, and when a place counts as found is in src/world/finds.js.
 *
 * Points are [x, y up, z south] in meters on the island, as in chapters.ts.
 */
import { relocate } from "./chapters.ts";
import type { ChapterId, Point, View } from "./chapters";

export type FindId =
  | "maproom" | "garage" | "chapel" | "skilift" | "expedition" | "campfire" | "notebook" | "warehouse"          // eight of them lie in the land around the road,
  | "laboratory" | "telescope" | "bookshelf" | "bridge";                                                         // and four on the way up to the summit

export interface Find {
  id: FindId;
  /** What it is called on the map and in the passport. */
  name: string;
  /** The chapter of the island in which it lies. */
  chapter: ChapterId;
  /** Where the car has to stand, and how many meters around that point still count. */
  at: Point;
  reach: number;
  /** Here nobody has to stand still: whoever drives onto it has found it. */
  rolls?: true;
  /** What the camera shows whoever stays there for so many seconds. While it does, the paint reaches so many meters, if that is farther than usual. Without it: the place has a camera of its own. */
  stand?: { after: number; view: View; paints?: number };
  /** The first line. Null: nobody says anything here. */
  words: string | null;
  /** So many seconds after the car has come to rest the line is said. Without it the place says it itself, at its own time. */
  says?: number;
  /** Here it stays quiet: the stamp comes without a sound. */
  quiet?: true;
  /** The sign, as lines in a square of 96: what is around it, if anything is, and what it shows. turn: so many degrees the stamp stands askew. */
  frame: string | null;
  sign: string;
  turn: number;
}

const OVAL = "M5 48a43 33 0 1 0 86 0a43 33 0 1 0-86 0", WIDE = "M7 20h82v56h-82z", TALL = "M19 7h58v82h-58z", OCTAGON = "M32 9h32l23 23v32l-23 23h-32l-23-23v-32z";

export const finds: Find[] = [
  {
    id: "maproom", name: "Map room", chapter: "harbor", at: [-106.4, 2.2, -129.8], reach: 4,
    stand: { after: 0.8, view: {
      eye: [-111.7, 7.3, -117.6], look: [-113.2, 7.7, -136], lens: 42, then: { eye: [-113.8, 7.5, -126.2], look: [-114.3, 7.05, -137], lens: 40, from: 1.6, to: 4.2 },
      tall: { eye: [-112.6, 7.0, -116.2], look: [-113.8, 7.4, -135], lens: 32, then: { eye: [-114.1, 7.4, -124.8], look: [-114.3, 7.0, -137], lens: 33, from: 1.6, to: 4.2 } },
    } },
    words: "Every pin is a place I’ve lived.",
    frame: OVAL, turn: -6, sign: "M27 48a21 21 0 1 0 42 0a21 21 0 1 0-42 0M58 35l-6.5 16.5l-13.5 9.5l6.5-16.5zM44.5 44.5l7 7M48 27v4M48 65v4M27 48h4M65 48h4",
  },
  {
    id: "garage", name: "Garage", chapter: "workshop", at: [-38.5, 6, -120.3], reach: 3.4,
    stand: { after: 1, view: { eye: [-45.0, 9.3, -122.7], look: [-36.4, 7.3, -119.1], lens: 46, tall: { eye: [-46.4, 9.6, -122.6], look: [-36.6, 8.0, -119.3], lens: 40 } } },
    words: "This is the car I drive in real life.",
    frame: WIDE, turn: 4, sign: "M66 30l-7.5 7.5l.5 6l6 .5l7.5-7.5c2 6-.5 11.5-5 14.5c-3.5 2-7 2.5-10.5 1.5l-17 16c-2.5 2-5.5 2-7.5 0s-2-5 0-7.5l16.5-17c-1-3.5-.5-7.5 1.5-10.5c3.5-4.5 9.5-6 15.5-3.5zM35.5 64.5l.2.2",
  },
  {
    // a small window as somebody draws it who has seen it from outside, in the snow. It has no frame, and the passport writes neither a name nor a day below it
    id: "chapel", name: "Chapel", chapter: "arctic", at: [-45.4, 15, -20.6], reach: 2.9,
    stand: { after: 1.5, view: { eye: [-41.8, 17, -24.3], look: [-48.4, 16.9, -20.2], lens: 46, then: { eye: [-31, 20.5, -19.5], look: [-52, 19.6, -17.6], lens: 50, from: 3, to: 11 } } },
    words: null, quiet: true,
    frame: null, turn: 0, sign: "M32 76v-34c0-10 7-18 16-22c9 4 16 12 16 22v34zM48 22v54M32.5 50h31M27 80.5h42",
  },
  {
    id: "skilift", name: "Ski lift", chapter: "mountains", at: [69.8, 11.5, -6], reach: 2.4,
    words: "In winter, I snowboard in the mountains around Utah.",
    frame: TALL, turn: 3, sign: "M48 26v44M29 37l38 22M29 59l38-22M42.5 30.5l5.5 5l5.5-5M42.5 65.5l5.5-5l5.5 5M30 44l7-2.3l-1.5-7.2M66 52l-7 2.3l1.5 7.2M35.5 61.5l1.5-7.2l-7-2.3M60.5 34.5l-1.5 7.2l7 2.3",
  },
  {
    id: "expedition", name: "Expedition base", chapter: "mountains", at: [83.6, 20.4, -37.2], reach: 6,
    // Trace the line on the table, then lift the eye to the peak in the wooden frame.
    stand: { after: 1.6, paints: 62, view: {
      eye: [82.8, 23.1, -36.1], look: [83.7, 21.24, -34.5], lens: 42, back: 1.1,
      then: { eye: [80.6, 22, -40.4], look: [83.6, 24.2, -30.4], lens: 42, from: 2.7, to: 7.1 },
      tall: { eye: [82.5, 23.3, -36.1], look: [83.6, 21.25, -34.5], lens: 39,
        then: { eye: [78.9, 21.6, -43.1], look: [85.3, 23.4, -30.4], lens: 32 } },
    } },
    words: "I like tracing old hikes on a map to find the places I’d go back to.",
    frame: TALL, turn: -5, sign: "M27 65l20.5-32l21.5 32zM47.5 33l-4-5.5M47.5 33l3.5-5.5M47.5 42l-7.5 23M47.5 42l8 23M24 65h48",
  },
  {
    // nobody says anything here. There are a fire, five seats and the sea
    id: "campfire", name: "Campfire", chapter: "harbor", at: [-117.2, 2.1, -51.4], reach: 3.8,
    stand: { after: 1.4, view: {
      eye: [-114.5, 4.3, -59.9], look: [-120.7, 3.0, -53.3], lens: 40, then: { eye: [-117.0, 3.35, -58.1], look: [-123.6, 2.45, -51.2], lens: 38, from: 6, to: 20 },
      tall: { eye: [-116.6, 3.95, -58.8], look: [-122.9, 3.8, -53.9], lens: 40, then: { eye: [-117.4, 3.5, -57.8], look: [-123.8, 3.5, -53.0], lens: 37, from: 6, to: 20 } },
    } },
    words: null, quiet: true,
    frame: null, turn: -3, sign: "M50 14c2.5 13 18 19 18 37c0 11-8 19-19.5 19s-20-8-20-18.5c0-9 6-13 8.5-21c3 4 5 6.5 7.5 8c3.5-8 5-15 5.5-24.5zM48.5 70c-6.5 0-10-4-10-9.5c0-6.5 6.5-9 8.5-16c5.5 5.5 11.5 9.5 11.5 16c0 5.5-3.5 9.5-10 9.5zM25 84l46-8M26 75.5l45 9",
  },
  {
    id: "notebook", name: "Notebook", chapter: "crossroads", at: [-6.4, 20, 77.2], reach: 7,          // a car that stays in its lane passes 7.6 meters away
    // Stay over the desk. The car can pull right up to the chair on this bend.
    stand: { after: 0.9, view: {
      eye: [-5.36, 24.1, 78.05], look: [-5.86, 20.95, 77.2], lens: 41, back: 1.08,
      then: { eye: [-6.04, 22.55, 77.89], look: [-6.38, 20.72, 77.2], lens: 38, from: 2, to: 5.7 },
      tall: { eye: [-5.67, 24.06, 78.4], look: [-6.11, 20.86, 77.2], lens: 38,
        then: { eye: [-6.09, 23.19, 77.89], look: [-6.38, 20.72, 77.2], lens: 36 } },
    } },
    words: "The notebook where I wrote down my goals.",
    frame: TALL, turn: 5, sign: "M31 67l3.5-12.5l23.5-27l9.5 8l-23.5 27.5zM34.5 54.5l9.5 8.5M54 32l9.5 8.3M33.5 60l5 4.5M30 74c8-3 13 2 20-.5s10-1.5 16-1",
  },
  {
    id: "warehouse", name: "Warehouse", chapter: "desert", at: [120.2, 20.5, 108.7], reach: 3.6,
    stand: { after: 1, view: {
      eye: [121.32, 23.08, 107.48], look: [124.32, 21.57, 103.62], lens: 45, back: 1.08,
      then: { eye: [122.2, 22.66, 106.08], look: [124.35, 21.17, 103.66], lens: 41, from: 2.1, to: 5.8 },
      tall: { eye: [121.64, 23.04, 107.1], look: [124.34, 21.42, 103.62], lens: 42,
        then: { eye: [122.1, 22.62, 106.21], look: [124.33, 21.14, 103.65], lens: 40 } },
    } },
    words: "Things I started that didn’t work out.",
    frame: OCTAGON, turn: -4, sign: "M27 43.5h32v25h-32zM27 43.5l10-11h32l-10 11M69 32.5v25l-10 11M27 52h32M27 60.3h32M37 32.5v11M64 38v25",
  },
  {
    id: "laboratory", name: "Laboratory", chapter: "city", at: [-30, 33.4, -48], reach: 4.5,
    // Through the open side of the lab, between the two steel uprights.
    stand: { after: 1.1, view: {
      eye: [-34.06, 36.1, -47.37], look: [-39.13, 34.89, -45.98], lens: 41, back: 1.06,
      then: { eye: [-36.65, 35.41, -47.4], look: [-39.76, 35.01, -45.64], lens: 39, from: 2.3, to: 6.5 },
      tall: { eye: [-34.81, 35.74, -47.45], look: [-39.61, 34.91, -45.64], lens: 38,
        then: { eye: [-36.94, 35.45, -47.52], look: [-39.91, 35.04, -45.61], lens: 34 } },
    } },
    words: "Current experiments. Some of them work.", says: 1.6,
    frame: TALL, turn: -3, sign: "M42 27h12.5M44 27v15l-13.5 22.5c-1.5 3 0 6 3.5 6h28.5c3.5 0 5-3 3.5-6l-13.5-22.5v-15M37.5 54c4-2 8 1.5 12 0s7-1.5 9.5 0M44 62.5l.2.2M52 60l.2.2M49.5 47l.2.2",
  },
  {
    // what stands in the dome are the questions of its owner, and until they are written nobody says anything here
    id: "telescope", name: "Telescope", chapter: "observatory", at: [-62, 42.3, -41.2], reach: 3.6,
    stand: { after: 1.2, view: {
      eye: [-56.4, 45.92, -37.4], look: [-62.42, 45.43, -47.16], lens: 40, back: 1.13,
      then: { eye: [-53.2, 49.4, -41.1], look: [-63.1, 46.36, -47.3], lens: 39, from: 2.3, to: 7.3 },
      tall: { eye: [-56.3, 46.22, -37.1], look: [-62.1, 45.58, -47.16], lens: 40,
        then: { eye: [-53.5, 49.41, -40.68], look: [-62, 46.07, -47.2], lens: 39 } },
    } },
    words: null,
    frame: TALL, turn: 4, sign: "M46 27c1 13 5.5 18.5 18.5 20c-13 1.5-17.5 7-18.5 20c-1-13-5.5-18.5-18.5-20c13-1.5 17.5-7 18.5-20zM63.5 61v10M58.5 66h10M65 27.5v6M62 30.5h6",
  },
  {
    id: "bookshelf", name: "Bookshelf", chapter: "observatory", at: [-79, 43, -39.6], reach: 3.3,
    words: "Books I keep coming back to.", says: 2.2,
    frame: TALL, turn: -6, sign: "M48 36c-5.5-5-13-6.5-20-5v31c7-1.5 14.5 0 20 5c5.5-5 13-6.5 20-5v-31c-7-1.5-14.5 0-20 5zM48 36v31M33.5 39.5c3.5-.5 6.5 0 9.5 1.5M33.5 47c3.5-.5 6.5 0 9.5 1.5M62.5 39.5c-3.5-.5-6.5 0-9.5 1.5",
  },
  {
    // a line that is not finished
    id: "bridge", name: "Bridge", chapter: "observatory", at: [-107, 38.3, -51.7], reach: 5, rolls: true,
    words: "Still drawing.", says: 1,
    frame: null, turn: 2, sign: "M8 62c17 0 20-24 41-25c9-.500 15 3 20 8.5M23 57.5v15M36 43.5v29M50 37v35.5M62 40v20M14 72.5h41",
  },
];

export const findOf = (id: FindId): Find => finds.find(find => find.id === id)!;

/** What a place shows whoever stands there: one of the `stands` of its module, see src/world/places/index.js. */
export const standOf = (id: FindId, still = false) => {
  const { at: [x, y, z], reach, stand } = findOf(id);
  const stop = { at: { x, y, z }, r: reach, ...stand! };
  // Show the final composition from the outset for visitors who prefer less motion.
  if (still && stand?.view.then) {
    const { then, tall, back } = stand.view;
    stop.view = { eye: then.eye, look: then.look, lens: then.lens, tall: tall?.then ?? tall, back };
  }
  return stop;
};

// The campfire is reached from the harbour lane.
const sites: Record<ChapterId, number> = { harbor: 98, workshop: 174, market: 246, arctic: 448, mountains: 571, crossroads: 718, desert: 872, hackathon: 1084, city: 1206, observatory: 1342 };
for (const place of finds) relocate(sites[place.chapter], place);
