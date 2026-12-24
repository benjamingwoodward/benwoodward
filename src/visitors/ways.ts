// How they find the site, whether they come back, and with what they come.
import { el, fill } from "./dom";
import { bars } from "./places";
import { list, many, number, upper, type Part } from "./tell";
import { counts, DIRECT, people, type Pick, type Visit } from "./visit";

const MOST = 8, FEW = 8; // sources until one asks for the others, and visits until "most" means something

export function drawWays(part: HTMLElement, visits: Visit[], pick: Pick, spoken: (words: Part[]) => (Node | string)[], choose: (pick: Partial<Pick>) => void) {
  part.hidden = !visits.length;
  const sources = counts(visits, ({ source }) => source), sizes = counts(visits, ({ size }) => size), came = [people(visits.filter(({ nth }) => nth === 1)), people(visits.filter(({ nth }) => nth > 1))], key = [sources, sizes, came, pick.source, pick.size, pick.again];
  if (visits.length) fill(part, key, () => {
    const [[first, count], second] = sources, clear = visits.length >= FEW && count > (second?.[1] ?? 0), most = count > visits.length / 2;
    const title = sources.length === 1 && first !== DIRECT ? `${visits.length === 1 ? "From" : "All from"} ${first}` : !clear ? "How they find you" : first === DIRECT ? most ? "Most come without a link" : "How they find you" : most ? `Most come from ${first}` : `${first} brings the most`;
    const links = pick.source && pick.source !== DIRECT ? counts(visits, ({ referrer }) => referrer).slice(0, 12) : [];
    const words = (n: number, one: string, more: string, only: string): string => n === 1 ? one : n === people(visits) ? only : more.replace("#", number(n));
    const size = { phone: "on a phone", tablet: "on a tablet", computer: "on a computer" };
    return [el("div.halves", null,
      el("div", null, el("h2", null, title), bars(sources.slice(0, MOST), { chosen: pick.source, choose: source => choose({ source: pick.source === source ? undefined : source }), inside: () => links.length ? el("ol.cities", null, ...links.map(([link, count]) => el("li", null, el("span", null, link), el("b", null, number(count))))) : null }),
        sources.length > MOST && el("p.caption", null, `And ${list(sources.slice(MOST, MOST + 12).map(([name, count]) => `${name} (${number(count)})`))}${sources.length > MOST + 12 ? " and others" : ""}.`)),
      el("div.sentences", null,
        came[0] > 0 && el("p", null, ...spoken([{ text: words(came[0], "One came for the first time", "# came for the first time", "All of them came for the first time"), pick: { again: pick.again === false ? undefined : false } }, "."])),
        came[1] > 0 && el("p", null, ...spoken([{ text: words(came[1], "One had been here before", "# had been here before", "All of them had been here before"), pick: { again: pick.again ? undefined : true } }, "."])),
        sizes.length > 0 && el("p", null, ...spoken(sizes.flatMap(([name, count], i): Part[] => [i ? i === sizes.length - 1 ? " and " : ", " : "", { text: i ? `${count === 1 ? "one" : number(count)}\u00a0${size[name as "phone"]}` : `${upper(many(count, "visit"))} ${count === 1 ? "was" : "were"} ${size[name as "phone"]}`, pick: { size: pick.size === name ? undefined : name } }])), ".")),
    )];
  });
}
