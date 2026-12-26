import type { ChapterId, Photo } from "./story";

/** A still picture of the island in several sizes. The scripts that make the files, draw-island.mjs and view.mjs, read their names here. */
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

export type View = Omit<Photo, "id" | "byBen"> & { id: ChapterId | "morning"; smaller: number[] };

const painting = (name: string) => picture(`-${name}`, 3200, 1680, [800, 1200, 1600, 2000]);
/**
 * Painted views, seen on the island itself. A view stands in the chapter of its place, after the photos or where there are none.
 * The words under it say that it is from the island, so that nobody takes it for a photo. The morning closes the story.
 */
export const views: View[] = [
  {
    id: "harbor",
    ...painting("harbor"),
    tone: "#aa928f",
    caption: "Six homes by nineteen, along one short stretch of road.",
    alt: "Painted sunrise on Ben Woodward’s island: small versions of London, Florida, Shanghai, Vancouver, Santiago and Draper around one bend of the road, with Big Ben, a pearl tower, white sails and a cable car, and a black car between them",
  },
  {
    id: "market",
    ...painting("market"),
    tone: "#a3a7a4",
    caption: "The first shop, as it stands on the island.",
    alt: "Painted summer morning on Ben Woodward’s island: a small shop with a striped awning, parcels on a red slide, a depot with a sign that reads $10,000, and a black car on the road",
  },
  {
    id: "arctic",
    ...painting("arctic"),
    tone: "#696e84",
    caption: "The island’s own Finland, on a winter night.",
    alt: "Painted winter night on Ben Woodward’s island: a small wooden town with red houses by the water, lit windows and snow on the roofs, northern lights above it, and a black car on the bridge",
  },
  {
    id: "crossroads",
    ...painting("crossroads"),
    tone: "#9da9aa",
    caption: "New York, across the water from the snow.",
    alt: "Painted New York on Ben Woodward’s island: towers, a stock exchange with tall columns, a green sign that points to Wall Street, and a black car at the fork in the road",
  },
  {
    id: "city",
    ...painting("city"),
    tone: "#5c5373",
    caption: "Redo on the island, at night.",
    alt: "Painted night on Ben Woodward’s island: a robot arm on a pedestal, a hall with the name Redo, a lit shop named Storefront, and a black car below the full moon",
  },
  {
    id: "observatory",
    ...painting("observatory"),
    tone: "#938292",
    caption: "The observatory at the top of the road, just before sunrise.",
    alt: "Painted sunrise on Ben Woodward’s island: an observatory on the highest hill, the whole road lit in gold below it around a snowy town, and a black car that has just arrived",
  },
  {
    id: "morning",
    ...picture("-morning", 2400, 1500, [800, 1200, 1800]),
    tone: "#8d84a1",
    caption: "The whole island, early in the morning.",
    alt: "Ben Woodward’s whole island from above, painted in the first light of the morning: the cities of a childhood by the sea, a snowy town, a small New York, and one road that climbs past all of them up to the summit",
  },
];
export const viewOf = (id: View["id"]) => views.find(view => view.id === id);

/** The town at night once more as a card, in the size and format that every link preview takes. */
const town = viewOf("arctic")!;
export const share = { src: town.src.replace(".webp", ".jpg"), width: 1200, height: 630, alt: town.alt };
