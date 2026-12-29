// The first window: the island with everybody's drives, the day in a few sentences, and the line of time. It has three states:
// everybody; their time once more in a few seconds; and one visit alone, which then lies over the whole page.
import { el, fill, find, nameOf } from "./dom";
import { makeSheet } from "./sheet";
import { ago, clock, clockThere, date, dayName, factsOf, hourName, number, placeOf, shortPlace, stopAt, storyOf, tell, upper, weekday, whereIs, type Part } from "./tell";
import { drawOne, drawVisits, reachOf } from "./timeline";
import { DAY, isRecorded, type Pick, type Visit } from "./visit";

export type Day = {
  /** All visits, newest first, and those of them that were picked. */
  visits: Visit[];
  shown: Visit[];
  /** Who is here right now. */
  live: Visit[];
  pick: Pick;
  /** Since when the store has not answered any more. */
  silent: number | null;
};
type Around = { time: () => number; places: string[]; caption: (photo: string) => string; spoken: (words: Part[]) => (Node | string)[] };

export function makeFirst({ time, places, caption, spoken }: Around) {
  const root = find(".sheet"), below = find(".below"), telling = find(".telling", root), facts = find(".facts", root), line = find(".timeline", root), note = find(".foot > p", root), words = find(".foot > .words", root);
  const disc = find<HTMLButtonElement>(".disc", root), label = find(".disc > span", root), tip = find(".tip", root);
  let day: Day = { visits: [], shown: [], live: [], pick: { span: "day" }, silent: null }, reach: [from: number, to: number] = [0, 1], cursor: (at: number | null) => void = () => {}, filming = false;
  let opened: Visit | null = null, head = 0, drawn = 0, back: HTMLElement | null = null, then: (() => void) | null = null;

  const sheet = makeSheet(root, {
    open: visit => open(visit), where: whereIs, name: shortPlace, moved: () => queueMicrotask(() => { if (opened) drawOpen(); else sayDay(); }),
    tip: visit => [el("b", null, visit.mine ? `You, ${placeOf(visit)}` : placeOf(visit)), ` ${visit.here ? "right now" : ago(time() - visit.ts)}`],
  });

  /** Where somebody who is here is right now: where the mark stands, not a little farther. */
  const where = (visit: Visit) => whereIs(visit, sheet.headOf(visit));

  // ---------------------------------------------------------------- everybody

  function sayDay() {
    if (opened || filming) return;
    const { visits, shown, live, pick } = day, now = time(), said = tell({ shown, pick, live, where: live.map(where), oldest: visits.at(-1)?.ts ?? now, last: visits[0], now, caption });
    fill(telling, ["day", said], () => [el("p.saying", null, ...spoken(said))]);
  }
  /** What the strokes mean, and since when there are drives, if some of these visits came before. */
  function explain() {
    const { visits, shown, silent } = day, first = visits.findLast(isRecorded);
    if (silent) return `Not up to date since ${clock(silent)}.`;
    if (!visits.length) return "Drives are recorded from now on.";
    if (!shown.length) return "";
    return [`Every stroke is a visit. The higher, the ${shown.some(({ kind }) => kind === "drove") ? "farther they drove" : "longer they stayed"}.`, shown.every(isRecorded) ? "" : first ? `Drives are recorded since ${date(first.ts)}.` : "Drives are recorded from now on."].filter(Boolean).join(" ");
  }
  function drawDay() {
    const { visits, shown, pick } = day, now = time();
    sayDay();
    fill(note, explain(), () => [explain()]);
    line.hidden = false;
    reach = reachOf(pick, visits.at(-1)?.ts ?? now, now);
    cursor = drawVisits(line, shown, reach, now, { open, mean: sheet.mean });
    label.textContent = "Play";
    disc.hidden = !shown.length;
  }

  // ---------------------------------------------------------------- their time once more

  function film() {
    const [from, to] = reach, visits = [...day.shown].reverse(), step = to - from < 2 * DAY ? 10 * 6e4 : to - from < 9 * DAY ? 36e5 : DAY;
    let so = 0, named = 0, name = "", since = -Infinity;
    filming = true;
    label.textContent = "Stop";
    sheet.film(from, to, share => {
      const ts = from + (to - from) * share, round = Math.floor(ts / step) * step, now = performance.now();
      while (so < visits.length && visits[so].ts <= ts) so++;
      if (so > named && now - since > 420) [name, named, since] = [placeOf(visits[so - 1]), so, now];          // no faster than one can read
      cursor(share);
      disc.style.setProperty("--done", share.toFixed(4));
      const clockNow = step < 36e5 ? clock(round) : step < DAY ? hourName(new Date(ts).getHours()) : date(ts);
      fill(telling, ["film", clockNow, name, so], () => [el("p.saying", null, `${weekday(ts)}, ${clockNow}`, el("br"), el("span.dim", null, !so ? "nobody yet" : so === 1 ? `one visit, from ${name}` : `${number(so)} visits, the last from ${name}`))]);
    }, stopFilm);
  }
  function stopFilm() {
    if (!filming) return;
    filming = false;
    sheet.stopFilm();
    disc.style.removeProperty("--done");
    drawDay();
  }
  disc.addEventListener("click", () => { if (opened) sheet.toggle(); else if (filming) stopFilm(); else film(); });

  // ---------------------------------------------------------------- one visit

  /** The visits before and after the open one: among those that were picked, if it is one of them. */
  function around() {
    const is = ({ key }: Visit) => key === opened!.key, list = day.shown.some(is) ? day.shown : day.visits, at = list.findIndex(is);
    return [list[at - 1], list[at + 1]] as (Visit | undefined)[];
  }
  function drawOpen() {
    const visit = opened!, there = clockThere(visit), told = factsOf(visit, places), [newer, older] = around(), again = !!visit.drive && !visit.here, story = visit.here ? `${upper(where(visit))} right now. ${storyOf(visit)}` : storyOf(visit);
    fill(telling, ["one", visit.key, story], () => [
      el("h2", { tabindex: -1 }, nameOf(visit.mine ? `You, ${placeOf(visit)}` : placeOf(visit), visit.here)),
      el("p.caption", null, `${dayName(visit.ts, time())} at ${clock(visit.ts)}${there ? `, ${there} there` : ""}`),
      el("p.story", null, story),
    ]);
    fill(facts, told, () => told.map(([name, said]) => el("div", null, el("dt", null, name), el("dd", null, ...spoken(said)))));
    fill(note, ["one", visit.kind, visit.trip?.v], () => [visit.drive ? "The line climbs as they drive up the road, and is flat where they stood." : visit.trip?.v === 2 && visit.kind === "drove" ? "This drive followed the shorter road. Its route appears in the diary." : visit.first && visit.kind === "drove" ? "The first island had another road, so this drive is only drawn in the diary." : visit.kind === "read" ? "The dots on the road show how far they read the story." : ""]);
    const step = (words: string, to?: Visit) => el("button.word", { type: "button", "data-key": words, "aria-disabled": to ? null : "true", onclick: () => to && open(to) }, el("span", null, words));
    fill(words, ["one", visit.key, newer?.key, older?.key, again], () => [
      again && el("button.word.again", { type: "button", "data-key": "again", onclick: () => sheet.toggle() }, el("span", null, label.textContent)),
      step("Newer", newer), step("Older", older), el("button.word", { type: "button", "data-key": "close", onclick: () => leave() }, el("span", null, "Close")),
    ]);
    disc.hidden = !again;
    drawLine();
  }
  function drawLine() {
    line.hidden = !opened!.drive && opened!.kind !== "read";                                                   // from other visits there is nothing to draw
    if (!line.hidden) cursor = drawOne(line, opened!, places, head, sheet.seek);
    drawn = performance.now();
    cursor(head);
  }
  /** Where the car is in this drive, for every picture of it. */
  function follow(at: number, runs: boolean) {
    const { drive, here } = opened!, stop = runs && drive && !here ? stopAt(drive, at) : -1, word = runs ? "Pause" : drive && at > 0 && at < drive.count - 1 ? "Play" : "Again";
    head = at;
    if (here && performance.now() - drawn > 400) drawLine(); else cursor(at);                                 // it grows with them
    for (const button of [label, words.querySelector(".again > span")]) if (button && button.textContent !== word) button.textContent = word;
    tip.hidden = stop < 0;
    if (stop < 0) return;
    // on the side that the car did not come from, because there its line is
    const [x, y] = sheet.spotOf(opened!, at), came = x - sheet.spotOf(opened!, Math.max(at - 5, 0))[0], left = came < -9 ? x > 140 : x > sheet.width() - 140 || came < 9 && x > sheet.width() * .7;
    if (tip.textContent !== places[stop]) tip.replaceChildren(el("b", null, places[stop]));
    tip.style.transform = `translate(${Math.round(x + (left ? -20 : 20))}px, ${Math.round(y)}px) translate(${left ? "-100%" : "0"}, -50%)`;
  }

  /** Opens a visit over the page, or takes another one when one is open. The address carries it too, so "back" closes it. */
  function open(visit: Visit, isBack = false) {
    if (filming) stopFilm();
    const first = !opened;
    if (first) back = document.activeElement as HTMLElement | null;
    if (!isBack) history[first ? "pushState" : "replaceState"]({ ...history.state, visit: visit.key, entered: first || history.state?.entered }, "", `#${visit.key}`);
    opened = visit;
    head = 0;
    below.inert = true;
    root.toggleAttribute("data-one", true);
    document.documentElement.toggleAttribute("data-over", true);
    root.scrollTop = 0;
    drawOpen();
    sheet.one(visit, follow);
    find("h2", telling).focus({ preventScroll: true });
  }
  function shut() {
    if (opened) {
      opened = null;
      below.inert = false;
      root.toggleAttribute("data-one", false);
      document.documentElement.toggleAttribute("data-over", false);
      facts.replaceChildren();
      fill(words, "", () => []);
      sheet.one(null);
      drawDay();
      back?.focus({ preventScroll: true });
    }
    then?.();
    then = null;
  }
  /** Back to everybody. The browser needs a moment to go back, so what comes after it waits. */
  function leave(after?: () => void) {
    if (filming) stopFilm();
    then = after ?? null;
    if (opened && history.state?.entered) { history.back(); return; }
    if (opened) history.replaceState({ ...history.state, visit: undefined }, "", location.pathname);          // the page was opened with this visit, and there is nothing behind it
    shut();
  }
  addEventListener("popstate", () => { const visit = day.visits.find(({ key }) => key === history.state?.visit); if (visit) open(visit, true); else shut(); });
  addEventListener("keydown", event => {
    if (!opened || event.metaKey || event.ctrlKey || event.altKey) return;
    const [newer, older] = around(), does: Record<string, () => void> = { Escape: () => leave(), ArrowLeft: () => { if (newer) open(newer); }, ArrowRight: () => { if (older) open(older); }, " ": () => sheet.toggle() };
    if (!does[event.key] || event.key === " " && (event.target as Element).closest("button, a")) return;
    event.preventDefault();
    does[event.key]();
  });

  return {
    open,
    leave,
    where,
    /** How far that mark has come, see headAt. */
    headOf: sheet.headOf,
    /** Shows what is known now. It never takes away what somebody is just looking at. */
    draw(now: Day) {
      day = now;
      if (filming) return;
      sheet.show(day.shown, day.live);
      if (!opened) { drawDay(); return; }
      const before = opened;
      opened = day.visits.find(({ key }) => key === before.key) ?? before;
      if (opened.here !== before.here || opened.drive !== before.drive) sheet.one(opened, follow);
      drawOpen();
    },
  };
}
