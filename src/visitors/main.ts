// The page for Ben: who came, where from, and what they did on the island. Everything on it follows from the visits and from what was picked of them.
import type { Known, Row } from "../lib/known";
import { drawBeside } from "./beside";
import { drawDiary, MORE } from "./diary";
import { el, fill, find, phrase } from "./dom";
import { drawFinds } from "./finds";
import { makeFirst } from "./first";
import { makePlaces } from "./places";
import { drawRoad, type Photo } from "./road";
import { drawRuns } from "./runs";
import { FIRST } from "../lib/first-island";
import { at, count as counted, date, list, many, number, placeOf, theOne, times, upper, weekday, wordsOf, type Part } from "./tell";
import { drawTimes } from "./times";
import { reachOf } from "./timeline";
import { DAY, DIRECT, fits, inflate, inTime, SPANS, TOP, type Pick, type Span, type Visit } from "./visit";
import { drawWays } from "./ways";

const ASK = 15e3, SELDOM = 60e3, IDLE = 10 * 60e3; // milliseconds from one question for news to the next, and the same when nobody has touched the page for so long
const PATIENT = 3; // questions without an answer until the page says so
const KEEP = 1000; // visits, as many as the store has
/** So many visits the diary shows, until one asks for more. */
const few = () => innerWidth < 760 ? 6 : 24;
const ALONE = "visitors-without-me"; // the only thing that this page keeps in the browser

const { places, photos, ...known }: Known & { places: string[]; photos: Record<string, Photo> } = JSON.parse(find("#known").textContent!);
const keyOf = (row: Row) => row.id ?? String(row.ts), spans = Object.keys(SPANS) as Span[], caption = (photo: string) => photos[photo]?.caption ?? photo;
let { own, totals } = known, ahead = known.now - Date.now(), rows = new Map(known.rows.map(row => [keyOf(row), row])), visits = inflate(known.rows, known.now, own);
/** The time on the server. */
const time = () => Date.now() + ahead;

// ---------------------------------------------------------------- what was picked

function remembered() { try { return localStorage.getItem(ALONE) === "yes"; } catch { return false; } }
/** At the beginning the shortest time in which somebody came. After a reload it is what it was. */
let pick: Pick = history.state?.pick ?? { span: spans.find(span => visits.some(inTime({ span }, time()))) ?? "day", others: remembered() || undefined }, count = few();

const SIZES = { phone: "On a phone", tablet: "On a tablet", computer: "On a computer" }, KINDS = { drove: "Drove", read: "Read the story", looked: "Only looked", failed: "Could not run it", unknown: "Not recorded" };
/** Each thing that was picked, in words, and its name. */
function picked(): [words: string, name: keyof Pick][] {
  const { from, to, country, city, source, on, size, reached, turned, kind, photo, find, found: place, first, who, again, others } = pick, found: [string, keyof Pick][] = [];
  if (from != null) found.push([(to! - from) / DAY < 1.5 ? `${weekday(from).slice(0, 3)}, ${date(from)}` : `${date(from)} to ${date(to! - 1)}`, "from"]);
  if (country != null) found.push([country || "Somewhere unknown", "country"]);
  if (city) found.push([city, "city"]);
  if (source) found.push([source === DIRECT ? "Without a link" : `From ${source}`, "source"]);
  if (size) found.push([SIZES[size as "phone"], "size"]);
  if (on) found.push([on, "on"]);
  if (kind) found.push([KINDS[kind], "kind"]);
  if (first) found.push(["On the first island", "first"]);
  if (reached != null) found.push([reached === TOP ? "To the top" : `Got to ${first ? FIRST[reached].place : places[reached]}`, "reached"]);
  if (turned != null) found.push([`Turned back ${at(turned, first)}`, "turned"]);
  if (place) found.push([`Found ${theOne(place)}`, "found"]);
  if (photo) found.push([`“${caption(photo)}”`, "photo"]);
  if (find) found.push([wordsOf(find), "find"]);
  if (who) found.push([who, "who"]);
  if (again != null) found.push([again ? "Came back" : "First time", "again"]);
  if (others) found.push(["Without you", "others"]);
  return found;
}
function choose(change: Partial<Pick>) {
  first.leave(() => {
    // whoever picks another time wants all of it, another country has other cities, and another island other places
    pick = { ...pick, ...("span" in change && { from: undefined, to: undefined }), ...("country" in change && { city: undefined }), ...("first" in change && { reached: undefined, turned: undefined }), ...change };
    count = few();
    history.replaceState({ ...history.state, pick }, "");
    if ("others" in change) try { localStorage.setItem(ALONE, change.others ? "yes" : "no"); } catch { /* then it is only for now */ }
    render();
  });
}
/** Words that can be pressed, where there is something behind them. */
const spoken = (words: Part[]) => words.map(word => {
  if (typeof word === "string") return word;
  const { text, pick, open, here } = word, said = pick || open ? phrase(text, () => { const visit = visits.find(({ key }) => key === open); if (visit) first.open(visit); else choose(pick ?? {}); }, JSON.stringify(pick ?? open)) : el("span", null, text);
  said.classList.toggle("is-here", !!here);
  return said;
});

// ---------------------------------------------------------------- the page

const first = makeFirst({ time, places, caption, spoken }), below = find(".below"), part = (id: string) => find(`#${id}`, below), drawPlaces = makePlaces(part("places"), choose);

function drawBar() {
  fill(find(".bar .spans"), [pick.span, pick.from], () => spans.map(span => el("button.word", { type: "button", "data-key": span, "aria-pressed": pick.span === span && pick.from == null, onclick: () => choose({ span }) }, el("span", null, SPANS[span].word))));
  fill(find(".bar .picked"), picked(), () => picked().length ? picked().map(([words, name]) => el("button.word", { type: "button", "data-key": name, "aria-label": `${words}, take this away`, onclick: () => choose({ [name]: undefined }) }, el("span", null, words), el("i", { "aria-hidden": "true" }, "×"))) : [el("p", null, "Everybody")]);
}

/** Everything since counting began, and what this page leaves out. */
function drawAll(box: HTMLElement) {
  const { drives, meters, horns, hops, splashes, finds, stamps, endings } = totals, miles = meters / 1609.344, bots = rows.size - visits.length, mine = visits.filter(({ mine }) => mine).length;
  const did = [horns && `honked ${times(horns)}`, hops && `jumped ${times(hops)}`, splashes && `drove into the water ${times(splashes)}`, finds && `met ${many(finds, "surprise")}`, stamps && `collected ${many(stamps, "stamp")}`].filter(Boolean) as string[];
  const words = [`All together ${list([many(Math.max(totals.visits, visits.length), "visit"), ...(drives ? [many(drives, "drive"), miles < .2 ? counted(meters, "meter") : `${miles < 10 ? miles.toFixed(1) : number(miles)}\u00a0miles`] : [])])}.`, did.length ? `They ${list(did)}.` : "", endings ? `${endings === 1 ? "One saw" : `${number(endings)}\u00a0saw`} the end.` : ""].filter(Boolean).join(" ");
  const notes = [rows.size >= KEEP ? `This page shows the newest ${number(KEEP)} visits, and the numbers above count all.` : "", bots ? `${upper(many(bots, "visit"))} by bots ${bots === 1 ? "is" : "are"} left out.` : "", mine && !pick.others ? `${upper(many(mine, "visit"))} came from the address that you have now.` : ""].filter(Boolean).join(" ");
  box.hidden = !visits.length;
  fill(box, [words, notes], () => [el("p.sum", null, words), el("p.caption", null, notes, " ", mine > 0 && !pick.others && phrase("Leave them out.", () => choose({ others: true })))]);
}

let silent: number | null = null, seen: Set<string> | null = null;
/** Whoever arrives while the page is open is also told to those who cannot see the mark. */
function greet(live: Visit[]) {
  const come = seen && live.find(({ key }) => !seen!.has(key));
  if (come) find("[role=status]").textContent = `${come.mine ? "You are" : `Somebody from ${placeOf(come)} is`} here now.`;
  seen = new Set(live.map(({ key }) => key));
}
function render() {
  const now = time(), shown = visits.filter(inTime(pick, now)).filter(fits(pick)), live = visits.filter(({ here, mine }) => here && !(mine && pick.others)), open = (visit: Visit) => first.open(visit);
  const here = shown.filter(({ first }) => !first), before = shown.filter(({ first }) => first);      // two islands: what is said about places, surprises and speed is only true for one of them
  document.documentElement.toggleAttribute("data-nobody", !visits.length);
  document.title = live.length ? `${live.length} here now · Visitors` : "Visitors";
  first.draw({ visits, shown, live, pick, silent });
  greet(live);
  drawBar();
  drawRoad(part("road"), here, pick, { choose, open, places, photos });
  drawBeside(part("beside"), here, pick, spoken, choose);
  drawFinds(part("finds"), here, pick, choose);
  const drawVisits = () => drawDiary(part("diary"), shown, count, now, { open, where: first.where, headOf: first.headOf, more: () => { count += MORE; drawVisits(); } });
  drawVisits();
  drawPlaces(shown, pick, now);
  drawTimes(part("times"), visits.filter(fits(pick)), reachOf(pick, visits.at(-1)?.ts ?? now, now), pick, now, picked().length ? {} : totals.days, choose);
  drawWays(part("ways"), shown, pick, spoken, choose);
  drawRuns(part("runs"), here, pick, choose, open);
  drawRoad(part("before"), before, pick, { choose, open, places, photos }, true);
  drawAll(part("all"));
}

// ---------------------------------------------------------------- and it goes on

let touched = performance.now(), asked = touched, waiting = false, failed = 0;
for (const sign of ["pointerdown", "pointermove", "keydown", "scroll"]) addEventListener(sign, () => { touched = performance.now(); }, { passive: true });

async function ask() {
  waiting = true;
  asked = performance.now();
  try {
    const answer = await fetch("/api/visitors", { cache: "no-store" });
    if (!answer.ok) throw new Error(String(answer.status));
    const news: Known = await answer.json();
    ({ own, totals } = news);
    ahead = news.now - Date.now();
    for (const row of news.rows) rows.set(keyOf(row), row);
    rows = new Map([...rows].sort(([, a], [, b]) => b.ts - a.ts).slice(0, KEEP));
    [failed, silent] = [0, null];
  } catch {
    if (++failed === PATIENT) silent = time() - (PATIENT - 1) * ASK;
  }
  waiting = false;
  visits = inflate([...rows.values()], time(), own);
  render();
}
/** Nobody has to wait for news who does not look. */
function askInTime() {
  const now = performance.now(), wait = now - touched > IDLE ? SELDOM : ASK;
  if (document.visibilityState === "visible" && !waiting && now - asked >= wait) ask();
}
setInterval(askInTime, 1000);
document.addEventListener("visibilitychange", askInTime);

let width = innerWidth, later = 0;
addEventListener("resize", () => { clearTimeout(later); later = window.setTimeout(() => { if (width !== innerWidth) { width = innerWidth; render(); } }, 120); });

render();
const wanted = visits.find(row => row.key === location.hash.slice(1));
if (wanted) first.open(wanted, true);
