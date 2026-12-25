import type { ChapterId, Photo } from "./story";

/** A still picture of the island in several sizes. The scripts that make the files, draw-island.mjs and view.mjs, read their names here. */
const picture = (name: string, width: number, height: number, smaller: number[]) => {
  const address = (size = "") => `/island/ben-woodward-island${name}${size}.webp`;
  return { src: address(), srcset: [...smaller.map(w => `${address(`-${w}`)} ${w}w`), `${address()} ${width}w`].join(", "), width, height, smaller };
};

/** What stands in the place of the island where it cannot run: for screens and, upright, for phones. */
export const poster = {
  alt: "The small island of Ben Woodward’s life from above, with one road that winds from the beach up to the summit",
  wide: picture("", 2400, 1500, [1000, 1600]),
  tall: picture("-tall", 1200, 2400, [720]),
};

export type View = Omit<Photo, "id" | "byBen"> & { id: ChapterId | "morning"; smaller: number[] };

/**
 * Painted views, seen on the island itself. A view stands in the chapter of its place, after the photos or where there are none.
 * The words under it say that it is from the island, so that nobody takes it for a photo. The morning closes the story.
 */
export const views: View[] = [
  {
    id: "shop",
    ...picture("-first-shop", 3200, 1680, [800, 1200, 1600, 2000]),
    tone: "#8f9388",
    caption: "The first shop, as it stands on the island.",
    alt: "Painted view of the first shop on Ben Woodward’s island: a small green house with a striped awning, a pile of parcels under a red slide, a long receipt in the yard and a black car on the road",
  },
  {
    id: "finland",
    ...picture("-town-at-night", 3200, 1680, [800, 1200, 1600, 2000]),
    tone: "#6d6188",
    caption: "The island’s own Finland: the bridge into town on a winter night.",
    alt: "Painted winter night on Ben Woodward’s island: a black car drives over a wooden bridge into a small town with red houses, lit windows and snow on the roofs",
  },
  {
    id: "redo",
    ...picture("-redo-at-night", 3200, 1680, [800, 1200, 1600, 2000]),
    tone: "#494868",
    caption: "Redo on the island, at night.",
    alt: "Painted night on Ben Woodward’s island: the lit Redo building above the sea with parcels on conveyor belts, boards that read 20 min, $1.04M and $500M+, and a black car on the road",
  },
  {
    id: "top",
    ...picture("-storefront", 3200, 1680, [800, 1200, 1600, 2000]),
    tone: "#967e8c",
    caption: "The storefront at the summit, at sunrise.",
    alt: "Painted sunrise on Ben Woodward’s island: a lit green storefront with $1B in large white letters on its roof, beside it a lighthouse under a red umbrella, and in front of them a black car that has just arrived",
  },
  {
    id: "morning",
    ...picture("-in-the-morning", 2400, 1500, [800, 1200, 1800]),
    tone: "#9b90a7",
    caption: "The whole island, early in the morning.",
    alt: "Ben Woodward’s whole island from above, painted in the first light of the morning: a snowy town, green hills, one road up to the summit, and behind it a bridge to a second island, both only drawn in thin lines of light",
  },
];
export const viewOf = (id: View["id"]) => views.find(view => view.id === id);

/** The town at night once more as a card, in the size and format that every link preview takes. */
const town = viewOf("finland")!;
export const share = { src: town.src.replace(".webp", ".jpg"), width: 1200, height: 630, alt: town.alt };
