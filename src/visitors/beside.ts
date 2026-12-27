// The places off the road, and how many have found them. Nothing on the island tells anybody that they are there.
import { finds } from "../data/finds";
import { el, fill } from "./dom";
import { bars } from "./places";
import { besideOf, list, number, theOne, type Part } from "./tell";
import { counts, STAMPS, stampsOf, type Pick, type Visit } from "./visit";

const MOST = 6; // of those that nobody has found, by name

export function drawBeside(part: HTMLElement, visits: Visit[], pick: Pick, spoken: (words: Part[]) => (Node | string)[], choose: (pick: Partial<Pick>) => void) {
  const drove = visits.filter(({ kind }) => kind === "drove"), n = drove.length, met = counts(drove.flatMap(({ trip }) => trip!.found ?? []), id => id), lucky = drove.filter(({ trip }) => trip!.found?.length).length;
  part.hidden = !lucky;
  if (!lucky) return;
  const best = drove.reduce((one, other) => stampsOf(other) > stampsOf(one) ? other : one), left = finds.map(({ id }) => id).filter(id => !met.some(([name]) => name === id)).map(theOne);
  fill(part, [met, n, lucky, best.key, stampsOf(best), pick.found], () => [
    el("h2", null, `${lucky < n ? `${number(lucky)} of ${number(n)} drives` : n === 1 ? "This drive" : n === 2 ? "Both drives" : `All ${number(n)} drives`} found a place off the road`),
    el("p.under", null, ...spoken([`There are ${number(finds.length)} of them, and nothing tells anybody so. Each is worth a stamp in the passport, as every chapter is. `, { text: "The fullest drive", open: best.key }, ` brought ${stampsOf(best)} of ${STAMPS}.`])),
    bars(met, { chosen: pick.found, choose: id => choose({ found: pick.found === id ? undefined : id }), words: besideOf }),
    left.length > 0 && el("p.caption", null, `Nobody has found ${left.length > MOST ? `${number(left.length)} others yet, such as ${list(left.slice(0, MOST))}` : `${list(left, "or")} yet`}.`),
  ]);
}
