// Part of the build: writes some styles a second time for browsers that are a few years old. The copy stands directly behind the original,
// in an @supports that only those browsers read, so nobody else sees a difference and the styles in src need no second version.
//   @container, cqw, cqh   Safari before 16, Chrome before 105, Samsung Internet before 20. They measure the window instead, because the island fills it.
//                          A container of another size says so in --cqw and --cqh: how much one percent of it is.
//   color-mix()            Safari before 16.2, Chrome before 111, Samsung Internet before 22, Firefox before 113. The colors are mixed here.
// Browsers that are too old for the island still read the whole story. So that it has its margins there:
//   padding-inline, -block Safari before 14.1, Chrome before 87. They become padding-left and so on, which is the same on an English page. So does margin.
import { readFileSync } from "node:fs";

// Safari 15.4 claims to know "container-type", but it knows neither @container nor the units. So the question is always about the unit.
const NO_CONTAINERS = "not (width: 1cqw)", NO_MIXING = "not (color: color-mix(in srgb, red, red))";
const UNIT = /(?<!var\(--cq[wh], ?)(-?[\d.]+)cq([wh])\b/g;                        // var(--cqw, 1cqw) already works everywhere
const MIX = /color-mix\(in srgb, ?((?:var\([^)]*\)|[^,()])+),((?:var\([^)]*\)|[^,()])+)\)/g;

/** The colors of the design, from base.css. */
const palette = Object.fromEntries([...readFileSync(new URL("../src/styles/base.css", import.meta.url), "utf8").matchAll(/(--[\w-]+): (#[\da-f]{6});/g)].map(([, name, color]) => [name, color]));

/** A color as red, green, blue and how solid it is. The color of the letters is not known here, but a gray in between can be seen on paper and on blue. */
function parts(color) {
  if (color === "transparent") return [0, 0, 0, 0];
  const hex = color === "currentColor" ? "#808080" : palette[color.match(/^var\((.+)\)$/)?.[1]];
  if (!hex) throw new Error(`older-browsers.mjs does not know the color ${color}`);
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).concat(1);
}

/** What color-mix() would give. */
function mix(_, ...both) {
  const [one, two] = both.map(text => ({ share: text.match(/([\d.]+)%/)?.[1] / 100, color: parts(text.replace(/[\d.]+%/, "").trim()) }));
  const share = one.share || (two.share ? 1 - two.share : 0.5), solid = one.color[3] * share + two.color[3] * (1 - share);
  const mixed = [0, 1, 2].map(i => Math.round((one.color[i] * one.color[3] * share + two.color[i] * two.color[3] * (1 - share)) / solid));
  return `rgb(${mixed.join(" ")}${solid < 1 ? ` / ${+solid.toFixed(3)}` : ""})`;
}

const mixed = value => value.replace(MIX, (all, one, two) => mix(all, one, two)), measured = value => value.replace(UNIT, "calc($1 * var(--cq$2, 1v$2))");
/** "or" is as new in @media as @container is, so it gets a list with commas. ((a) or (b)) and (c) means: (a) and (c), or (b) and (c). */
const asList = question => question.replace(/^\((\(.*?\)) or (\(.*?\))\) and (.*)$/, "$1 and $3 or $2 and $3").replaceAll(" or ", ", ");

/** A plugin for PostCSS. */
export const olderBrowsers = () => ({
  postcssPlugin: "older-browsers",
  Once(root, { AtRule, list }) {
    if (/visitors/i.test(root.source?.input.file)) return;                       // the private page has other colors
    const inside = (node, test) => { while ((node = node.parent)) if (test(node)) return true; };
    const isCopy = ({ params }) => params === NO_CONTAINERS || params === NO_MIXING, hasCopy = node => isCopy(node.next() ?? {});          // Astro shows us some styles twice
    const copy = (node, params, ...nodes) => node.after(new AtRule({ name: "supports", params, nodes }));

    root.walkDecls(/^(padding|margin)-(inline|block)$/, line => {
      const [, what, way] = line.prop.split(/^(\w+)-(\w+)$/), [first, second = first] = list.space(line.value);
      line.replaceWith([first, second].map((value, i) => line.clone({ prop: `${what}-${{ inline: ["left", "right"], block: ["top", "bottom"] }[way][i]}`, value })));
    });
    root.walkAtRules("container", rule => {
      if (hasCopy(rule)) return;
      const media = new AtRule({ name: "media", params: asList(rule.params), nodes: rule.clone().nodes });
      media.walkDecls(line => { line.value = mixed(measured(line.value)); });
      copy(rule, NO_CONTAINERS, media);
    });
    root.walkDecls(line => {
      if (hasCopy(line) || inside(line, isCopy)) return;
      const { value, prop } = line, params = measured(value) !== value && !inside(line, ({ name }) => name === "container") ? NO_CONTAINERS : mixed(value) !== value && NO_MIXING;
      if (!params) return;
      const later = line.parent.nodes.slice(line.parent.index(line) + 1).filter(node => node.prop?.startsWith(`${prop}-`));          // "border" takes "border-width" back, so that comes again too
      copy(line, params, line.clone({ value: mixed(measured(value)) }), ...later.map(node => node.clone()));
    });
  },
});
