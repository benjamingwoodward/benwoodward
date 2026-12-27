/** The windows from wide to narrow: from which width on, how wide the story is there, and the gap between two photos. In rem, and it says the same as the styles of the page. */
const windows = [
  { from: 90.0625, vw: 0, rem: 81, gap: 1.5 },
  { from: 47.5625, vw: 90, rem: 0, gap: 1.5 },
  { from: 35, vw: 100, rem: -3, gap: 1.5 },
  { from: 0, vw: 100, rem: -3, gap: 0.5 },
];

/**
 * How wide a photo is, for its sizes attribute: the browser chooses a file before it knows the layout.
 * share: which part of the width it takes, after so many gaps between photos are gone from it. A phone may have a layout of its own.
 */
export const sizesOf = (share: (phone: boolean) => [part: number, gaps: number]) => windows.map(({ from, vw, rem, gap }) => {
  const [part, gaps] = share(!from), rest = +(part * (rem - gaps * gap)).toFixed(2);
  const width = vw ? `calc(${+(part * vw).toFixed(2)}vw ${rest < 0 ? "-" : "+"} ${Math.abs(rest)}rem)` : `${rest}rem`;
  return from ? `(min-width: ${from}rem) ${width}` : width;
}).join(", ");
