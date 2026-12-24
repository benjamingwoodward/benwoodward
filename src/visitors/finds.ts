// What there is to discover on the island, and how many have met it. The words are those that the visitors read about themselves at the end of their drive.
import { FINDS } from "../world/toys/words.js";
import { el, fill } from "./dom";
import { bars } from "./places";
import { list, number, wordsOf } from "./tell";
import { counts, type Pick, type Visit } from "./visit";

const MOST = 6; // of those that nobody has met, by name

export function drawFinds(part: HTMLElement, visits: Visit[], pick: Pick, choose: (pick: Partial<Pick>) => void) {
  const drove = visits.filter(({ kind }) => kind === "drove"), met = counts(drove.flatMap(({ trip }) => trip!.finds ?? []), find => find), lucky = drove.filter(({ trip }) => trip!.finds?.length).length, left = Object.keys(FINDS).filter(find => !met.some(([name]) => name === find));
  part.hidden = !lucky;
  if (lucky) fill(part, [met, drove.length, lucky, pick.find], () => [
    el("h2", null, lucky < drove.length ? `${number(lucky)} of ${number(drove.length)} drives met a surprise` : drove.length === 1 ? "A drive with a surprise" : drove.length === 2 ? "Both drives met a surprise" : `All ${number(drove.length)} drives met a surprise`),
    el("p.under", null, "What the island did with them, in the words that they read themselves."),
    bars(met, { chosen: pick.find, choose: find => choose({ find: pick.find === find ? undefined : find }), words: find => wordsOf(find).slice(1, -1) }),
    left.length > 0 && el("p.caption", null, `Nobody has met ${left.length > MOST ? `${number(left.length)} others yet, such as ${list(left.slice(0, MOST).map(wordsOf))}` : `${left.length === 1 ? "this one" : "these"} yet: ${list(left.map(wordsOf))}`}.`),
  ]);
}
