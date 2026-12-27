/**
 * The drive: ten chapters along one road. The island, the map and the interface all take them from here. The same story to read is in story.ts.
 *
 * Meters are meters of the main road, seconds count from the moment in which the car has come to the ring of the chapter. Points are [x, y up, z south] in meters on the island.
 */
export type ChapterId = "harbor" | "workshop" | "market" | "arctic" | "mountains" | "crossroads" | "desert" | "hackathon" | "city" | "observatory";
export type Point = [x: number, y: number, z: number];

/** What the camera shows while the car stands on the ring: from `eye` to `look`, and the lens is so many degrees high in a picture that is wider than high. */
export interface View {
  eye: Point;
  look: Point;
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
  glances?: { from: number; to: number; at: Point; much: number; lens?: number }[];
  beats: Beat[];
}

export const chapters: Chapter[] = [
  {
    id: "harbor", title: "A childhood everywhere", place: "Six homes", years: "2003–2018", age: "Ages 0 to 15", from: 0, s: 98, seconds: 6.5, looks: 5.4,
    view: {
      eye: [-17, 30, -118], look: [-68, 14, -122], lens: 58,
      tall: { eye: [-22, 33, -118], look: [-57, 11, -136], lens: 60, then: { eye: [-24, 32, -112], look: [-78, 11, -109], lens: 62, from: 2.8, to: 6.8 } },
    },
    glances: [{ from: 50, to: 70, at: [-62, 6, -141], much: 0.2 }, { from: 72, to: 91, at: [-94, 12, -132], much: 0.55 }, { from: 101, to: 116, at: [-88, 13, -92], much: 0.5 }, { from: 118, to: 131, at: [-59, 6, -103], much: 0.35 }],
    beats: [
      { s: 18, text: "I was born in London. By nineteen, I’d lived in six countries." },
      { s: 58, text: "I bought dollar movies in Shanghai and walked on a glacier in Patagonia." },
      { after: 0.3, text: "All of these were home at some point." },
      { after: 4.1, text: "I felt like a tourist in most of them." },
    ],
  },
  {
    id: "workshop", title: "Graph paper", place: "Workshop", years: "Ages 6–15", age: "Ages 6 to 15", from: 132, s: 174, seconds: 4,
    view: { eye: [-21, 15.2, -97.6], look: [-17.8, 12.2, -110], lens: 63 },
    glances: [{ from: 177, to: 198, at: [3, 8.6, -111.5], much: 0.5 }],
    beats: [
      { s: 136, text: "As a kid, I drew machines on graph paper." },
      { s: 153, text: "With instructions, voltages and my own safety warnings: “Could cause severe damage … prob not.”", short: "With instructions, voltages and my own safety warnings.", aside: true },
      { after: 0.2, text: "Then I started building them." },
      { after: 3.6, text: "By fifteen, I’d built robotic arms, planes, electric car prototypes and a homemade seismometer." },
      { s: 193, text: "I learned to weld, too.", aside: true },
    ],
  },
  {
    id: "market", title: "The first dollar", place: "Marketplace", years: "Ages 10–19", age: "Ages 10 to 19", from: 210, s: 246, seconds: 6.2,
    view: { eye: [42, 13, -95], look: [56.4, 8.6, -112], lens: 44, then: { eye: [43.5, 9.2, -102.8], look: [54.7, 8.7, -112.2], lens: 44, from: 0.2, to: 1.5 }, tall: { eye: [41, 9.6, -99.5], look: [52.5, 9.6, -112.2], lens: 46 } },
    glances: [{ from: 212, to: 233, at: [39.4, 8.2, -109], much: 0.45 }, { from: 248, to: 264, at: [63.6, 7.6, -101.6], much: 0.6 }, { from: 266, to: 298, at: [84, 27, -73], much: 0.35, lens: 56 }],
    beats: [
      { s: 225, text: "My first business was selling gummies out of my backpack in elementary school." },
      { after: 2, text: "At fifteen, I started an e-commerce company and grew it to five figures." },
      { after: 8.4, text: "The best part was strangers paying for it.", aside: true },
      { s: 259, text: "That year, I also won my first hackathon.", aside: true },
    ],
  },
  {
    id: "arctic", title: "The Arctic Circle", place: "Arctic", years: "2022–2024", age: "Ages 19 to 21", from: 300, s: 448, seconds: 7.8,
    view: { eye: [-15.5, 3.6, 52.5], look: [-2.6, 5.6, 36], lens: 47, then: { eye: [-8.9, 3.2, 51.8], look: [-2, 4.4, 41.2], lens: 42, from: 2.3, to: 3.5 } },
    glances: [{ from: 346, to: 371, at: [36, 2.4, -25], much: 0.45 }, { from: 392, to: 416, at: [-9, 2.5, 20], much: 0.45 }],
    beats: [
      { s: 320, text: "At nineteen, I went to Finland as a missionary for two years. All I knew about it was the Olympic biathlon." },
      { s: 372, text: "I learned Finnish, lived on the Arctic Circle and talked to strangers all day. In winter, it got close to minus forty." },
      { after: 0.4, text: "I went there thinking hard work could get me anything." },
      { s: 474, text: "I came home with more patience and more faith." },
    ],
  },
  {
    id: "mountains", title: "One more lap", place: "Mountains", years: "Ages 21–23", age: "Ages 21 to 23", from: 525, s: 571, seconds: 8.4,
    view: { eye: [87, 34, -27], look: [65, 12.5, 10], lens: 49, then: { eye: [81.2, 23.3, -6], look: [65.3, 13, 16.6], lens: 42, from: 1, to: 3 } },
    beats: [
      { s: 535, text: "At twenty-two, I ran a marathon without training for it." },
      { after: 0.3, text: "I found a half-mile loop and ran around it 52 times." },
      { s: 632, text: "I also ran a race in Helsinki.", aside: true },
      { s: 660, text: "Now I’m training for an Ironman." },
    ],
  },
  {
    id: "crossroads", title: "The plan", place: "Crossroads", years: "2024–2025", age: "Ages 21 to 22", from: 672, s: 718, seconds: 11,
    view: { eye: [21, 29.5, 79.5], look: [-52, 29, 92.4], lens: 37, then: { eye: [6, 29, 74.5], look: [-42, 25.4, 94.5], lens: 43.5, from: 5.4, to: 7.4 }, back: 1.2, paints: 96, tall: { look: [-51, 30, 93.4], then: { look: [-42.5, 26, 95.5] } } },
    glances: [{ from: 744, to: 772, at: [-30, 24.5, 132], much: 0.44 }],
    beats: [
      { s: 672, text: "When I came home from Finland, I had a plan.", hold: 3.4 },
      { s: 704, text: "Study finance at BYU. Work in investment banking. Break into venture capital." },
      { s: 712, text: "I studied in the mornings, applied for internships in the afternoons and worked on my own company at night.", aside: true },
      { after: 2.2, text: "It was working. I had internships lined up in private equity and investment banking." },
      { after: 7.9, text: "I deferred both.", big: true, hold: 2.1 },
      { after: 10.3, text: "I wanted to build companies, not analyze them." },
      { s: 757, text: "I’d already started one, Pureflow. Now I wanted to get better at selling." },
    ],
  },
  {
    id: "desert", title: "Learning to sell", place: "Desert", years: "Summer 2025", age: "Age 22", from: 828, s: 872, seconds: 10.6,
    view: { eye: [86.8, 27.9, 119.8], look: [67.8, 23.6, 114], lens: 47, then: { eye: [79, 24.6, 122.6], look: [71, 23.7, 114.4], lens: 48, from: 4.5, to: 6.1 }, back: 1.12, tall: { look: [72.2, 23.9, 114.6], then: { look: [73, 23.6, 112.2] } } },
    beats: [
      { s: 827, text: "So I went to Texas to sell pest control, door to door." },
      { s: 849, text: "After two years in Finland, I was used to knocking on doors.", aside: true },
      { after: 0.4, text: "Then I built an AI agent that could do it by phone. It called homeowners, handled objections and booked appointments.", short: "Then I built an AI agent that could sell by phone." },
      { after: 6.1, text: "In under two weeks, I scaled it to a $1.04M annual run rate." },
      { s: 886, text: "I’d seen what AI could do, so I went back to Utah to build more with it." },
      { s: 908, text: "That became Valum, an AI voice for businesses.", aside: true },
    ],
  },
  {
    id: "hackathon", title: "The billboard", place: "Hackathon", years: "August 2025", age: "Age 22", from: 925, s: 1084, seconds: 10.8,
    view: { eye: [109.7, 35.86, -76.23], look: [94.87, 31.86, -54.87], lens: 42, then: { eye: [102.15, 32.56, -71.38], look: [94.54, 30.9, -55.1], lens: 34, from: 3.3, to: 4.7 },
      tall: { eye: [110.56, 36.46, -78.68], look: [95.65, 30.06, -54.94], lens: 40, then: { eye: [103.76, 33.46, -72.45], look: [93.44, 28.46, -54.05], lens: 30 } } },
    glances: [{ from: 1000, to: 1056, at: [122, 36, -44], much: 0.6 }],
    beats: [
      { missed: 0.1, text: "Then I saw a billboard for an AI hackathon.", hold: 4.2 },
      { s: 1057, text: "I built MedBook, an AI agent that calls doctors’ offices and books appointments." },
      { after: 1.5, text: "A few minutes before the deadline, it stopped working.", hold: 3.5 },
      { after: 6.1, text: "I got it running again and presented last.", hold: 2.7 },
      { after: 9.1, text: "I won.", big: true, hold: 2.6 },
      { s: 1106, text: "Part of the prize was a meeting with the CEO of Redo. I followed up with a proposal." },
    ],
  },
  {
    id: "city", title: "Redo", place: "City", years: "2025–present", age: "Ages 22 to 23", from: 1160, s: 1206, seconds: 10.4,
    view: { eye: [8.2, 36.9, -73.4], look: [-12.5, 37, -62.6], lens: 48, then: { eye: [-3.4, 36, -71.8], look: [-23.8, 37.2, -63.8], lens: 46, from: 2.4, to: 6.9 }, tall: { eye: [2.5, 36.4, -70.5], look: [-14.5, 37.4, -62.5], lens: 46, then: { eye: [-6.5, 35.8, -70.6], look: [-26.5, 37.6, -62.4] } } },
    beats: [
      { s: 1159, text: "By then I had a 4.0 at BYU, internships waiting in banking and venture capital, and a full-time offer from a cybersecurity startup.", short: "By then I had a 4.0, internships in banking and venture capital, and a full-time offer in cybersecurity." },
      { after: 0.3, text: "At twenty-two, I sold Pureflow, my first software company, and left the rest to join Redo." },
      { after: 7.7, text: "Today, I’m GM of Storefront, running a $1B business line." },
      { s: 1214, text: "Before that, I got merchant onboarding from more than a week down to about 20 minutes.", aside: true },
      { s: 1224, text: "And I scaled the financial and fraud systems for merchants with more than $500M in combined sales.", aside: true },
    ],
  },
  {
    id: "observatory", title: "What’s next", place: "Observatory", years: "Now", age: "Age 23", from: 1242, s: 1342, seconds: 8,
    view: { eye: [-87, 60, -47], look: [-2, 18, 8], lens: 42 },
    beats: [
      { s: 1279, text: "That’s the road so far. I’m twenty-three.", hold: 4.4 },
      { s: 1313, text: "You can see all of it from up here.", hold: 3.7 },
      { after: 3.2, text: "I want to keep building companies, see more of the world and finish an Ironman.", hold: 6 },
      { after: 9.5, text: "And stay close to my faith and the people I love.", hold: 3.2 },
    ],
  },
];

/** Where the visit begins: the car in the driveway, and what is said there. */
export const START = 3;
export const opening = ["I built my first car before I was old enough to drive.", "You can drive this one."];
/** At the end of the road. The last one is said when the next island can be seen. */
export const ending = ["I’m Ben.", "Thanks for taking the drive."];
export const last = "Still drawing.";

/** Ben's age along the road: from this meter on this is the age, and in between it counts up. */
export const ages: [s: number, age: number][] = [[0, 0], [98, 5], [132, 6], [174, 15], [262, 15], [300, 18], [318, 19], [448, 20], [520, 21], [571, 22], [1236, 22], [1242, 23]];

/** How fast "Drive for me" goes: from one meter to the other, in m/s. A later line counts more than an earlier one. */
export const pace: [from: number, to: number, speed: number][] = [
  [0, 132, 10], [132, 210, 9.5], [210, 300, 9.5], [300, 525, 9], [525, 672, 11], [672, 828, 10.8], [828, 925, 11], [925, 1160, 10], [1160, 1242, 10], [1242, 1345, 8.8],
  [935, 1060, 15], [0, 60, 11.5], [186, 225, 11], [605, 672, 13], [735, 828, 13], [1214, 1300, 10.5], [1104, 1160, 9], [1160, 1186, 7.5],
];

/** The exit that it misses, because it has seen the billboard too late: it drives on for `far` meters into the lane straight ahead, waits, and comes back to `back` meters before the exit. */
export const detour = { lane: "loop", at: 1056, far: 9, back: 5, wait: 0.5 };
