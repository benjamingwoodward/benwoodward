/**
 * The first, small island. Drives on it are still kept, and the owner's page about the visits tells them in the names that things had there, and draws them on its own coast.
 * Nothing is ever added here: when the last of these drives has left the store, this file can go.
 */

/** Its places, and where they lay, in meters along its road. There were ten as well, and the last one was at the top too. */
export const FIRST = [
  { id: "start", s: 5, place: "Start", name: "the start" },
  { id: "child", s: 43, place: "Graph paper", name: "the graph paper" },
  { id: "shed", s: 84, place: "Workshop", name: "the workshop" },
  { id: "shop", s: 118, place: "First shop", name: "the first shop" },
  { id: "hack", s: 162, place: "Hackathons", name: "the hackathons" },
  { id: "finland", s: 262, place: "Finland", name: "Finland" },
  { id: "run", s: 344, place: "Marathon", name: "the marathon" },
  { id: "pure", s: 366, place: "Pureflow", name: "Pureflow" },
  { id: "redo", s: 407, place: "Redo", name: "Redo" },
  { id: "top", s: 452, place: "Top", name: "the top" },
] as const;
export type FirstId = (typeof FIRST)[number]["id"];

/** Its surprises, in the words that the visitors read about themselves at the end. */
export const SURPRISES: Record<string, string> = {
  ice: "Then you came out of the river as an ice cube",
  rub: "Then you rubbed out the world",
  apart: "Then the car had one screw left over",
  covered: "Then you drove past the end of the road",
  north: "Then the northern lights waved back",
  boat: "Then a paper boat caught you",
  parcel: "Then you delivered a parcel",
  pat: "Then a robot patted you on the roof",
  arm: "Then you came too close",
  bike: "Then a bicycle took the lead",
  spark: "Then you met your engine",
  bear: "Then you gave a bear a lift",
  front: "Then a house fell down around you",
};

/** Its coast and its road, as x and z in turn, in meters. */
export const COAST = [
  0, 64, 17, 63, 32, 67, 36, 66, 40, 65, 43, 63, 53, 54, 56, 48, 56, 41, 57, 39, 60, 36, 65, 34, 69, 29, 72, 22, 73, 13, 72, 9, 70, 1, 70, -5, 70,
  -9, 71, -16, 71, -20, 70, -25, 67, -31, 66, -33, 67, -37, 71, -43, 71, -46, 70, -49, 67, -52, 65, -53, 54, -47, 50, -47, 45, -49, 38, -55, 30, -57,
  23, -56, 17, -53, 16, -54, 11, -62, 8, -64, 4, -65, -2, -63, -11, -58, -27, -56, -36, -52, -41, -51, -45, -50, -49, -48, -55, -43, -64, -31, -69,
  -22, -71, -17, -73, -8, -73, 4, -71, 15, -67, 27, -67, 34, -66, 37, -63, 43, -61, 44, -59, 44, -55, 31, -54, 25, -54, -1, -53, -13, -51, -19, -49,
  -23, -46, -25, -44, -25, -42, -22, -41, -15, -41, 28, -40, 32, -38, 36, -34, 43, -29, 48, -13, 58, -5, 63,
];
export const ROAD = [
  3, 52, 12, 52, 21, 51, 30, 49, 38, 45, 45, 39, 51, 33, 55, 25, 58, 16, 60, 8, 60, -1, 59, -10, 56, -19, 51, -26, 45, -33, 37, -38, 29, -42, 20,
  -44, 12, -46, 3, -46, -6, -46, -15, -44, -24, -42, -33, -39, -41, -35, -48, -30, -55, -24, -59, -16, -61, -8, -62, 1, -61, 10, -57, 18, -49, 22,
  -40, 22, -32, 19, -26, 12, -23, 4, -22, -5, -19, -13, -13, -19, -4, -23, 5, -23, 13, -20, 20, -14, 23, -6, 22, 3, 17, 10, 9, 15, 0, 15, -7, 10, -9,
  1, -3, -5,
];
/** As it was seen on the first screen, only without its heights: how far to the right and down such a point lies. */
export const onPaper = (x: number, z: number): [number, number] => [.853 * x + .523 * z, .603 * z - .37 * x];
