import { distance, location, starts } from '../world/route.js';
/**
 * The drive: ten chapters along one road. The island, the map and the interface all take them from here. The same story to read is in story.ts.
 *
 * Meters are meters of the main road, seconds count from the moment in which the car has come to the ring of the chapter. Points are [x, y up, z south] in meters on the island.
 */
export type ChapterId = "harbor" | "workshop" | "market" | "arctic" | "mountains" | "crossroads" | "desert" | "hackathon" | "city" | "observatory";
export type Point = [x: number, y: number, z: number];
export const firstSearch = "how to make money online fast";

/** What the camera shows while the car stands on the ring: from `eye` to `look`, and the lens is so many degrees high in a picture that is wider than high. */
export interface View {
  eye: Point;
  look: Point;
  /** Optional point to fly through between the road and the overlook. */
  via?: Point;
  lens: number;
  /** A second view. The camera glides there from one second to the other. */
  then?: { eye: Point; look: Point; lens: number; from: number; to: number };
  /** Up to so many times as far away in a narrow window, where the lens alone would open too much. */
  back?: number;
  /** The paint reaches so many meters around what the camera looks at, for a view that shows more than the others. Not on phones. */
  paints?: number;
  /** In a window that is clearly higher than wide it looks somewhere else, or it is a view of its own with an eye and a lens. That lens is so many degrees wide, and without a `then` of its own there is only this one. */
  tall?: Upright & { then?: Upright & { from?: number; to?: number } };
}
type Upright = { look: Point } | { eye: Point; look: Point; lens: number };

/** A line of the story. It belongs to a meter of the road (`s`), to the ring (`after` so many seconds there), or to the exit that "Drive for me" misses. */
export interface Beat {
  s?: number;
  after?: number;
  missed?: number;
  text: string;
  /** What is said instead while the car drives itself, or when there is no time for more. */
  short?: string;
  /** Only for somebody who drives and has time for it. */
  aside?: true;
  /** A few words that stand there large. */
  big?: true;
  /** So many seconds it stays, instead of as long as it takes to read. */
  hold?: number;
}

export interface Chapter {
  id: ChapterId;
  title: string;
  place: string;
  /** For the eye, and for those who hear the page. */
  years: string;
  age: string;
  /** Where it begins, and where its ring is. */
  from: number;
  s: number;
  /** So long "Drive for me" stands there. */
  seconds: number;
  /** So many seconds of the view somebody gets to see at least who never lets go of the pedal, because something happens there. See arrival.js. */
  looks?: number;
  view: View;
  /** From here to there the view behind the car turns a little toward something beside the road: so much of the way there. */
  glances?: { from: number; to: number; at: Point; much: number; lens?: number; frame?: boolean }[];
  beats: Beat[];
}

const original: Chapter[] = [
  {
    id: "harbor", title: "Where I’m from", place: "Six homes", years: "2003–2018", age: "Ages 0 to 15", from: 0, s: 98, seconds: 6.5, looks: 5.4,
    view: {
      // Climb over the lanterns before crossing the rooftops to the clock.
      eye: [-17, 30, -118], look: [-68, 14, -122], via: [-65.25, 31, -120], lens: 58,
      tall: { eye: [-22, 33, -118], look: [-57, 11, -136], lens: 60, then: { eye: [-24, 32, -112], look: [-78, 11, -109], lens: 62, from: 2.8, to: 6.8 } },
    },
    glances: [
      { from: -8, to: 32, at: [-36, 13, -136], much: .49, lens: 56 },
      { from: 50, to: 70, at: [-62, 6, -141], much: .2 },
      { from: 72, to: 91, at: [-94, 12, -132], much: .55 },
      // Release the view of the Andes at the harbour boundary. The next
      // metre stretches across the new approach to the bakery and its trees.
      { from: 98, to: 128, at: [-68.85, 9.1, -86.5], much: .77, lens: 56, frame: true },
    ],
    beats: [
      { s: 18, text: "I was born in London in 2003. By nineteen, I’d lived in six countries." },
      { s: 58, text: "Had I been born to the family in the next room, how much of my life would I recognize?" },
      { after: 0.3, text: "In all six countries, I got to come home to the same two people." },
      { after: 4.1, text: "My parents had a wonderful habit of taking my ideas seriously." },
    ],
  },
  {
    id: "workshop", title: "Graph paper", place: "Workshop", years: "Ages 6–15", age: "Ages 6 to 15", from: 132, s: 174, seconds: 4,
    view: { eye: [-21, 15.2, -97.6], look: [-17.8, 12.2, -110], lens: 63 },
    glances: [
      { from: 156, to: 179, at: [-16, 8.5, -111], much: .48 },
      { from: 177, to: 201, at: [3, 8.6, -111.5], much: .68, lens: 50 },
    ],
    beats: [
      { s: 136, text: "Most of what I’ve taught myself began with a drawing on graph paper." },
      { after: 0.2, text: "I learned to code to make a robotic arm move." },
      { after: 3.6, text: "The projects got bigger and more complicated. At fifteen, I was working toward building a thorium reactor." },
    ],
  },
  {
    id: "market", title: "The online store", place: "Marketplace", years: "Ages 10–19", age: "Ages 10 to 19", from: 210, s: 246, seconds: 6.2,
    view: { eye: [42, 13, -95], look: [56.4, 8.6, -112], lens: 44, then: { eye: [43.5, 9.2, -102.8], look: [54.7, 8.7, -112.2], lens: 44, from: 0.2, to: 1.5 }, tall: { eye: [41, 9.6, -99.5], look: [52.5, 9.6, -112.2], lens: 46 } },
    glances: [{ from: 212, to: 233, at: [39.4, 8.2, -109], much: 0.45 }, { from: 248, to: 264, at: [63.6, 7.6, -101.6], much: 0.6 }, { from: 266, to: 298, at: [84, 27, -73], much: 0.35, lens: 56 }],
    beats: [
      { s: 225, text: "In Chile, nobody would hire a fifteen-year-old American." },
      { after: 0.2, text: `So I searched “${firstSearch}.”` },
      { after: 3.6, text: "I opened an online store to fund the reactor. It grew to five figures." },
      { after: 6.2, text: "I won my first hackathon that year." },
      { after: 8.4, text: "Somewhere along the way, the store had become the project.", aside: true },
    ],
  },
  {
    id: "arctic", title: "The Arctic Circle", place: "Arctic", years: "2022–2024", age: "Ages 19 to 21", from: 300, s: 448, seconds: 7.8,
    view: { eye: [-15.5, 3.6, 52.5], look: [-2.6, 5.6, 36], lens: 47, then: { eye: [-8.9, 3.2, 51.8], look: [-2, 4.4, 41.2], lens: 42, from: 2.3, to: 3.5 } },
    glances: [{ from: 346, to: 371, at: [36, 2.4, -25], much: 0.45 }, { from: 392, to: 416, at: [-9, 2.5, 20], much: 0.45 }],
    beats: [
      { s: 320, text: "At nineteen, I went to Finland for two years as a missionary. I learned Finnish and lived on the Arctic Circle." },
      { s: 372, text: "There was a young woman in Rovaniemi who used to walk over an hour each way, through the Finnish winter, to meet with us." },
      { after: 0.4, text: "I’d grown up with the faith she was walking all that way to learn about." },
      { s: 474, text: "If I’d grown up in her shoes, would I have made that walk? I honestly don’t know." },
    ],
  },
  {
    id: "mountains", title: "52 laps", place: "Mountains", years: "Ages 21–23", age: "Ages 21 to 23", from: 525, s: 571, seconds: 8.4,
    view: { eye: [87, 34, -27], look: [65, 12.5, 10], lens: 49, then: { eye: [81.2, 23.3, -6], look: [65.3, 13, 16.6], lens: 42, from: 1, to: 3 } },
    glances: [{ from: 552, to: 596, at: [66, 14.65, 16], much: .67, lens: 54 }],
    beats: [
      { s: 535, text: "I’d mistaken the difficulty of my circumstances for a measure of how hard I was actually trying." },
      { after: 0.3, text: "I ran 52 laps of a half-mile loop in pouring rain and thunder. One thought stayed with me afterward." },
      { s: 594, text: "I could’ve done that yesterday." },
      { s: 638, text: "How often do I underestimate myself?" },
    ],
  },
  {
    id: "crossroads", title: "After class", place: "Crossroads", years: "2024–2025", age: "Ages 21 to 22", from: 672, s: 718, seconds: 11,
    view: { eye: [21, 29.5, 79.5], look: [-52, 29, 92.4], lens: 37, then: { eye: [6, 29, 81.5], look: [-42, 25.4, 94.5], lens: 43.5, from: 5.4, to: 7.4 }, back: 1.2, paints: 96, tall: { look: [-51, 30, 93.4], then: { look: [-42.5, 26, 95.5] } } },
    glances: [{ from: 744, to: 772, at: [-30, 24.5, 132], much: 0.44 }],
    beats: [
      { s: 672, text: "I studied finance at BYU and planned to go into banking.", hold: 3.4 },
      { s: 704, text: "I loved valuing companies." },
      { s: 712, text: "Two people could look at the same financial statements and see very different futures.", aside: true },
      { after: 2.2, text: "At night I was working on Pureflow, my first software company." },
      { after: 10.3, text: "Going from 2% to 3% took a second in Excel. Persuading fifty percent more people to buy took longer." },
      { s: 757, text: "I deferred two internships to learn how to sell." },
    ],
  },
  {
    id: "desert", title: "Learning to sell", place: "Desert", years: "Summer 2025", age: "Age 22", from: 828, s: 872, seconds: 10.6,
    view: { eye: [86.8, 27.9, 119.8], look: [67.8, 23.6, 114], lens: 47, then: { eye: [79, 24.6, 122.6], look: [71, 23.7, 114.4], lens: 48, from: 4.5, to: 6.1 }, back: 1.12, tall: { look: [72.2, 23.9, 114.6], then: { look: [73, 23.6, 112.2] } } },
    beats: [
      { s: 827, text: "I went to Texas for the summer to sell pest control door to door." },
      { s: 849, text: "If somebody left my online store, I could only guess why. In Texas, I could ask.", aside: true },
      { after: 0.4, text: "I kept having variations of the same conversation. How much of it could I teach a computer?" },
      { after: 6.1, text: "I built an AI agent to call homeowners. I closed the sales myself." },
      { s: 886, text: "In under two weeks, we reached an annual run rate of $1M." },
      { s: 908, text: "Back in Utah, I kept working on voice AI for businesses. That became Valum.", aside: true },
    ],
  },
  {
    id: "hackathon", title: "MedBook", place: "Hackathon", years: "August 2025", age: "Age 22", from: 925, s: 1084, seconds: 10.8,
    view: { eye: [109.7, 35.86, -76.23], look: [94.87, 31.86, -54.87], lens: 42, then: { eye: [102.15, 32.56, -71.38], look: [94.54, 30.9, -55.1], lens: 34, from: 3.3, to: 4.7 },
      tall: { eye: [110.56, 36.46, -78.68], look: [95.65, 30.06, -54.94], lens: 40, then: { eye: [103.76, 33.46, -72.45], look: [93.44, 28.46, -54.05], lens: 30 } } },
    glances: [
      { from: 1020, to: 1056, at: [122, 35, -44], much: .64 },
      { from: 1067, to: 1110, at: [91.5, 32, -48], much: .83, lens: 54 },
    ],
    beats: [
      { missed: 0.1, text: "I saw a billboard for an AI hackathon and entered alone.", hold: 4.2 },
      { s: 1057, text: "My family spent hours arranging medical care for my grandfather. I built MedBook to book appointments." },
      { after: 1.5, text: "Minutes before the deadline, it stopped working.", hold: 3.5 },
      { after: 6.1, text: "I got it running again, presented last, and won first place.", hold: 2.7 },
      { after: 9.1, text: "It was my third hackathon win.", hold: 2.6 },
      { s: 1106, text: "Part of the prize was a meeting with the CEO of Redo. I followed up with a proposal." },
    ],
  },
  {
    id: "city", title: "Redo", place: "City", years: "2025–present", age: "Ages 22 to 23", from: 1160, s: 1206, seconds: 10.4,
    view: { eye: [8.2, 36.9, -73.4], look: [-12.5, 37, -62.6], lens: 48, then: { eye: [-3.4, 36, -71.8], look: [-23.8, 37.2, -63.8], lens: 46, from: 2.4, to: 6.9 }, tall: { eye: [8.2, 36.9, -73.4], look: [-2.4, 36.2, -65.7], lens: 46, then: { eye: [-6.5, 35.8, -70.6], look: [-26.5, 37.6, -62.4] } } },
    beats: [
      { s: 1159, text: "At twenty-two, I sold Pureflow for six figures, left BYU, and joined Redo." },
      { after: 0.3, text: "I cut the time it took to get a merchant up and running from over a week to about 20 minutes." },
      { after: 7.7, text: "Today I’m GM of Storefront at Redo, where I’m responsible for a $1B business line." },
      { s: 1214, text: "I can spend the morning discussing the economics of a product and the afternoon working on a few words someone will read at checkout.", aside: true },
      { s: 1224, text: "I’m still surprised by how often the afternoon turns out to be the better use of my time.", aside: true },
    ],
  },
  {
    id: "observatory", title: "What’s next", place: "Observatory", years: "Now", age: "Age 23", from: 1242, s: 1342, seconds: 8,
    view: { eye: [-87, 60, -47], look: [-2, 37, 8], lens: 42 },
    beats: [
      { s: 1279, text: "I think about those sheets of graph paper sometimes.", hold: 4.4 },
      { s: 1313, text: "I’d love to see what my younger self could build with today’s tools.", hold: 5.5 },
      { after: 2.5, text: "I want to build companies. I’m excited about what a handful of us could do together." },
      { after: 7.9, text: "What’s worth building in the first place?" },
      { after: 12.7, text: "I do hope I have children of my own someday." },
      { after: 19.1, text: "If one of them brings me a sheet of graph paper and an ambitious idea, I hope I put everything down and listen." },
      { after: 23.9, text: "I owe a great deal to two people who did." },
    ],
  },
];

// Camera poses, including portrait variants, belong to the original model
// coordinate space. Carry every lens with its subject, leaving time keys alone.
export function relocate(s: number, value: unknown): void {
  if (!value || typeof value !== "object") return;
  for (const [key, part] of Object.entries(value)) {
    if ((key === "eye" || key === "look" || key === "at" || key === "via") && Array.isArray(part)) {
      Object.assign(part, location(s, part as Point));
    } else relocate(s, part);
  }
}
export const chapters: Chapter[] = original.map((place, i) => {
  relocate(place.s, place.view);
  relocate(place.s, place.glances);
  return {
    ...place, from: starts[i], s: distance(place.s),
    beats: place.beats.map(beat => beat.s === undefined ? beat : { ...beat, s: distance(beat.s) }),
    glances: place.glances?.map(g => ({ ...g, from: distance(g.from), to: distance(g.to) })),
  };
});

/** Where the visit begins: the car in the driveway, and what is said there. */
export const START = 3;
export const opening = ["The main road tells my story in ten chapters.", "You’re welcome to explore the side roads along the way."];
/** At the end of the road. The last one is said when the next island can be seen. */
export const ending = ["Thank you.", "I’m glad you came along."];
export const last = "What’s next?";

/** Ben's age along the road: from this meter on this is the age, and in between it counts up. */
export const ages: [s: number, age: number][] = [[0, 0], [98, 5], [132, 6], [174, 15], [262, 15], [300, 18], [318, 19], [448, 20], [520, 21], [828, 22], [1236, 22], [1242, 23]];

/** How fast "Drive for me" goes: from one meter to the other, in m/s. A later line counts more than an earlier one. */
export const pace: [from: number, to: number, speed: number][] = [
  [0, 132, 10], [132, 210, 9.5], [210, 300, 9.5], [300, 525, 9], [525, 672, 11], [672, 828, 10.8], [828, 925, 11], [925, 1160, 10], [1160, 1242, 10], [1242, 1345, 8.8],
  [935, 1060, 15], [0, 60, 11.5], [186, 225, 11], [605, 672, 13], [735, 828, 13], [1214, 1300, 10.5], [1104, 1160, 9], [1160, 1186, 7.5],
];

/** The exit that it misses, because it has seen the billboard too late: it drives on for `far` meters into the lane straight ahead, waits, and comes back to `back` meters before the exit. */
export const detour = { lane: "loop", at: distance(1056), far: 9, back: 5, wait: 0.5 };

for (const age of ages) age[0] = distance(age[0]);
for (const span of pace) { span[0] = distance(span[0]); span[1] = distance(span[1]); }
