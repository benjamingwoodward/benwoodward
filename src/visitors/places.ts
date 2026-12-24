// Where they come from: the countries with their cities, and the earth beside them.
import { el, fill } from "./dom";
import { makeGlobe, type Spot } from "./globe";
import { ago, clock, many, number, placeOf, upper } from "./tell";
import { counts, people, type Pick, type Visit } from "./visit";

const MOST = 9; // countries, until one asks for the others. Two more than that are shown right away

/** Names with a thin line as long as their share, each to be pressed. */
export function bars(entries: [name: string, count: number][], { chosen, choose, words = name => name, inside }: { chosen?: string; choose: (name: string) => void; words?: (name: string) => string; inside?: (name: string) => Node | null }) {
  const most = entries[0]?.[1] ?? 1;
  return el("ol.bars", null, ...entries.map(([name, count]) => el("li", null, el("button", { type: "button", "data-key": name, "aria-pressed": chosen === name, onclick: () => choose(name) },
    el("span", null, words(name)), el("i", null, el("i", { style: `width:${(count / most * 100).toFixed(2)}%` })), el("b", null, number(count))), chosen === name && inside?.(name))));
}

export function makePlaces(part: HTMLElement, choose: (pick: Partial<Pick>) => void) {
  const words = el("div.said"), canvas = el<HTMLCanvasElement>("canvas", { role: "img", "aria-label": "The earth, with a dot for every place that somebody came from. The countries stand in the list beside it." }), pin = el("p.pin", { hidden: true }), earth = el("div.earth", null, canvas, pin, el("p.caption", null, "The more visits, the larger the dot. Blue is where it is night right now."));
  part.replaceChildren(el("div.halves", null, words, earth));
  let all = false, time = 0, aimed = "";
  const say = (spot: Spot | null, x = 0, y = 0) => {
    pin.hidden = !spot;
    if (!spot) return;
    const [{ tz, ts }] = spot.visits, n = spot.visits.length, last = spot.here ? "here right now" : ago(time - ts);
    pin.replaceChildren(el("b", null, placeOf(spot.visits[0])), ` ${n === 1 ? upper(last) : `${many(n, "visit")}, ${spot.here ? "one of them" : "the last"} ${last}`}${tz ? `. It is ${clock(time, tz)} there` : ""}.`);
    const low = y < 90, half = pin.offsetWidth / 2;
    pin.style.transform = `translate(${Math.round(Math.min(Math.max(x, half), canvas.clientWidth - half))}px,${Math.round(y + (low ? 18 : -18))}px) translate(-50%,${low ? 0 : -100}%)`;
  };
  const globe = makeGlobe(canvas, { say, press: ({ visits: [{ city, country }] }) => choose({ country: country ?? "", city: city ?? undefined }) });

  return function draw(visits: Visit[], pick: Pick, now: number) {
    part.hidden = !visits.length;
    if (!visits.length) return;
    time = now;
    const countries = counts(visits, ({ country }) => country ?? ""), known = countries.filter(([name]) => name), cities = new Set(visits.filter(({ city }) => city).map(placeOf)).size;
    const title = known.length > 1 ? `From ${number(known.length)} countries` : known.length ? people(visits) > 1 ? `All from ${known[0][0]}` : `From ${placeOf(visits[0])}` : "From somewhere unknown";
    const most = all || countries.length < MOST + 3 ? Infinity : MOST;
    fill(words, [title, countries, pick.country, pick.city, all], () => [
      el("h2", null, title), cities > 1 && el("p.under", null, `${upper(many(people(visits), "person", "people"))} in ${number(cities)} cities.`),
      bars(countries.slice(0, most), { chosen: pick.country, choose: country => choose(pick.country === country ? { country: undefined, city: undefined } : { country, city: undefined }), words: name => name || "Somewhere unknown", inside: country => {
        const inside = counts(visits.filter(visit => (visit.country ?? "") === country), ({ city }) => city);
        return inside.length ? el("ol.cities", null, ...inside.map(([city, count]) => el("li", null, el("button", { type: "button", "data-key": `city ${city}`, "aria-pressed": pick.city === city, onclick: () => choose({ city: pick.city === city ? undefined : city }) }, el("span", null, city), el("b", null, number(count)))))) : null;
      } }),
      countries.length > most && el("button.word", { type: "button", "data-key": "countries", onclick: () => { all = true; draw(visits, pick, now); } }, el("span", null, `${number(countries.length - most)} more`)),
    ]);
    globe.show(visits, now);
    // toward whoever is here, else toward the place of those that were picked, else toward the newest
    const goal = visits.find(({ here, lat }) => here && lat != null) ?? visits.find(({ lat }) => lat != null), to = `${pick.country}/${pick.city}/${goal?.here}`;
    if (goal && to !== aimed) globe.aim({ lat: goal.lat!, lng: goal.lng! }, !aimed);
    aimed = to;
  };
}
