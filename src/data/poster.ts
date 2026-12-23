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

/** The town as the driver sees it from the bridge. It closes the story, as the way back to the island. */
export const town = {
  ...picture("-town-at-night", 2000, 1050, [800, 1200, 1600]),
  caption: "The bridge into town on a winter night.",
  alt: "Painted winter night on Ben Woodward’s island: a black car drives over a wooden bridge into a small town with red houses, lit windows and snow on the roofs",
};

/** The same view as a card, in the size and format that every link preview takes. */
export const share = { src: town.src.replace(".webp", ".jpg"), width: 1200, height: 630, alt: town.alt };
