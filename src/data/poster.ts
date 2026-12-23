/** The still pictures of the island: one takes its place where it cannot run, one is shown when a link is shared. Made by scripts/view.mjs. */
const file = (name: string, width?: number) => `/island/ben-woodward-island${name}${width ? `-${width}` : ""}.webp`;

export const poster = {
  alt: "The small island of Ben Woodward’s life from above, with one road that winds from the beach up to the summit",
  wide: { src: file(""), srcset: `${file("", 1000)} 1000w, ${file("", 1600)} 1600w, ${file("")} 2400w`, width: 2400, height: 1500 },
  tall: { src: file("-tall"), srcset: `${file("-tall", 720)} 720w, ${file("-tall")} 1200w`, width: 1200, height: 2400 },
};

export const share = {
  src: "/island/ben-woodward-island-share.jpg",
  width: 1200,
  height: 630,
  alt: "The small island of Ben Woodward’s life from above, with one road that winds up to the summit",
};
