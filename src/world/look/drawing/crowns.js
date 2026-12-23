// Trees as they are drawn on the sheet: each a single clean outline that always faces the reader, and nothing behind it shows through.
// The page draws the same trees while the island loads (scripts/draw-island.mjs).

const SEEN = .89;                                      // the eye looks down from the air, so that heights appear a little shorter
const SMALLEST = 1.7;                                  // meters: bushes and flowers are too small to be seen from there
const REACH = .055, MIDDLE = .45;                      // per meter of height, see table.js

/** Half an outline, from the foot up to the top: [how far to the side, how high], in shares of the height. The other half is its mirror image. */
const SPRUCE = [[.022, 0], [.022, .12], [.190, .12], [.085, .36], [.145, .37], [.062, .62], [.098, .63], [0, 1]];
const PINE = [[.022, 0], [.016, .46], [.120, .45], [.205, .53], [.215, .64], [.165, .73], [.170, .84], [.110, .95], [0, 1]];
const SLIM = [[.016, 0], [.012, .27], [.090, .28], [.150, .40], [.172, .55], [.150, .73], [.090, .90], [0, 1]];
const ROUND = [[.028, 0], [.022, .30], [.130, .29], [.250, .38], [.300, .53], [.270, .70], [.175, .88], [.080, .97], [0, 1]];
const KINDS = { spruce: SPRUCE, sapling: SPRUCE, pine: PINE, birch: SLIM, bare: SLIM, oak: ROUND };

/**
 * The outline of one plant as a closed line: [[right, up], ...] in meters on the sheet, counted from its foot. Null for all that is too small.
 * kind, high, luck: from plantsOf in ../trees/planting.js. No two trees are quite the same: one side of the crown is a little wider than the other.
 */
export function crownOf({ kind, high, luck }) {
  const half = KINDS[kind];
  if (!half || high < SMALLEST) return null;
  const side = (way, wide) => half.map(([x, y]) => [way * x * wide * high, y * high * SEEN]);
  return [...side(1, 1.08 - .16 * luck), ...side(-1, .92 + .16 * luck).reverse().slice(1)];
}

/** The outlines of many plants as strokes in a LineTable. */
export function drawCrowns(table, copies) {
  for (const copy of copies) {
    const outline = crownOf(copy), look = { weight: .62, reach: copy.high * REACH, begin: .5 + .3 * copy.luck, middle: copy.high * MIDDLE };
    outline?.forEach((to, i) => table.stroke([copy.x, copy.y, copy.z], outline.at(i - 1), to, look));
  }
}
