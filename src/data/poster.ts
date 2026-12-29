import tones from "./tones.json" with { type: "json" };
import type { ChapterId, Photo } from "./story";

/** A still picture of the island in several sizes. The scripts that make the files, draw-island.mjs and take-views.mjs, read their names here. */
const picture = (name: string, width: number, height: number, smaller: number[]) => {
  const address = (size = "") => `/island/ben-woodward-island${name}${size}.webp`;
  return { src: address(), srcset: [...smaller.map(w => `${address(`-${w}`)} ${w}w`), `${address()} ${width}w`].join(", "), width, height, smaller };
};

/** What stands in the place of the island where it cannot run: for screens and, upright, for phones. */
export const poster = {
  alt: "The island of Ben Woodward’s life from above, with one road that winds from the sea up to the summit",
  wide: picture("", 2400, 1500, [1000, 1600]),
  tall: picture("-tall", 1200, 2400, [720]),
};

export type View = Omit<Photo, "id" | "byBen" | "ofBen"> & { id: ChapterId | "morning"; smaller: number[] };

const painting = (name: ChapterId) => ({ ...picture(`-${name}`, 3200, 1680, [800, 1200, 1600, 2000]), tone: tones[name] });
/**
 * Painted views, seen on the island itself. A view stands in the chapter of its place, after the photos or where there are none.
 * The words under it say that it is from the island, so that nobody takes it for a photo. The morning closes the story.
 */
export const views: View[] = [
  {
    id: "harbor",
    ...painting("harbor"),
    caption: "Six homes by nineteen, along one short stretch of road.",
    alt: "Painted sunrise on Ben Woodward’s island: a London street with a red double-decker, a phone box, Big Ben and a large wheel, a brick house with a blue plaque, the towers of other cities behind it, and a black car on the road",
  },
  {
    id: "workshop",
    ...painting("workshop"),
    caption: "The workshop, with something on the drawing table.",
    alt: "Painted morning on Ben Woodward’s island: a large sheet of graph paper on a drawing table, a blue robot arm that draws a car on it, a wooden soapbox car on a ramp, and a black car on the road",
  },
  {
    id: "market",
    ...painting("market"),
    caption: "The first shop, as it stands on the island.",
    alt: "Painted summer morning on Ben Woodward’s island: a small shop with a striped awning, parcels on a red slide, a depot with a sign that reads $10,000, and a black car on the road",
  },
  {
    id: "arctic",
    ...painting("arctic"),
    caption: "The island’s own Finland, on a winter night.",
    alt: "Painted winter night on Ben Woodward’s island: a small wooden town with red houses by the water, lit windows and snow on the roofs, northern lights above it, and a black car on the bridge",
  },
  {
    id: "mountains",
    ...painting("mountains"),
    caption: "Fifty-two laps of the same loop.",
    alt: "Painted sunrise on Ben Woodward’s island: a running track around a snowy field, a board that reads 52 laps, a runner who lies in the snow with arms spread wide, a pencil as tall as a tree, and dark firs behind",
  },
  {
    id: "crossroads",
    ...painting("crossroads"),
    caption: "New York, across the water from the snow.",
    alt: "Painted New York on Ben Woodward’s island: towers, a stock exchange with tall columns, a green sign that points to Wall Street, and a black car at the fork in the road",
  },
  {
    id: "desert",
    ...painting("desert"),
    caption: "A street in Texas, one door after the other.",
    alt: "Painted evening on Ben Woodward’s island: a street of low houses in golden light, a board that reads $1,000,000 annual run rate, open garages, and a black car on the way through",
  },
  {
    id: "hackathon",
    ...painting("hackathon"),
    caption: "MedBook on the big screen, on the second try.",
    alt: "Painted night on Ben Woodward’s island: a hall full of people with laptops who raise their arms, MedBook on the large screen, three cups on a shelf, and a black car outside",
  },
  {
    id: "city",
    ...painting("city"),
    caption: "Storefront on the island, at night.",
    alt: "Painted night on Ben Woodward’s island: a tower of parcels, a lit shop called Storefront at the end of the street, a hall with the days of the week above its windows, a full moon, and a black car on the wet road",
  },
  {
    id: "observatory",
    ...painting("observatory"),
    caption: "The observatory at the top of the road, just before sunrise.",
    alt: "Painted sunrise on Ben Woodward’s island: an observatory on the highest hill, the whole road lit in gold below it around a snowy town, and a black car that has just arrived",
  },
  {
    id: "morning",
    ...picture("-morning", 2400, 1500, [800, 1200, 1800]),
    tone: tones.morning,
    caption: "The whole island, early in the morning.",
    alt: "Ben Woodward’s whole island from above, painted in the first light of the morning: the cities of a childhood by the sea, a snowy town, a small New York, and one road that climbs past all of them up to the summit",
  },
];
export const viewOf = (id: View["id"]) => views.find(view => view.id === id);

/** The card that is shown when somebody shares a link, in the size and format that every preview takes: half a drawing, half a painting. */
export const card = {
  src: "/island/ben-woodward-island-half-drawn.jpg",
  width: 1200,
  height: 630,
  alt: "The first bend of the road on Ben Woodward’s island. On the left it is still a drawing on graph paper, on the right it is painted, and a black car drives from one into the other",
};
