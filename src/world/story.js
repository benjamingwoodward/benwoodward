// The story along the road: where every chapter begins and where its ring is, and which rings the visitor has reached. The chapters themselves are in ../data/chapters.ts.
import { ages, chapters } from '../data/chapters.ts';
import { makeEvents } from './events.js';
import { makeMemory } from './memory.js';

/** s: where the ring of a chapter lies, in meters along the road. from, to: the stretch of road that belongs to it. age: Ben's age at the ring. looks: for so many seconds everybody gets to see the view there, if more than usual. */
export const story = chapters.map(({ id, title, place, s, from, looks }, i) => ({ id, title, place, s, from, looks, to: chapters[i + 1]?.from ?? Infinity, age: ageAt(s) }));

export const BEFORE = 9, AFTER = 20, ASIDE = 13;       // the place of a ring begins so many meters before it, ends so many after it, and wants the car near the road
const memory = makeMemory('island-rings');             // what was reached, until the tab is closed

/** The chapter that the road belongs to at s. */
export const chapterAt = s => story.find(({ to }) => s < to);

/** Ben's age at s. It counts up evenly between the meters that the story names, so the number plate ticks like a mileage counter. */
export function ageAt(s) {
  const next = ages.findIndex(([at]) => at > s);
  if (next < 1) return next ? ages.at(-1)[1] : ages[0][1];
  const [[a, from], [b, to]] = [ages[next - 1], ages[next]];
  return Math.floor(from + (to - from) * (s - a) / (b - a) + 1e-6);
}

/** Events: `enter` (id) and `leave` (id) whenever the car comes to a ring and drives on, `first` (id) only the first time. */
export function makeStory() {
  const reached = new Set((memory.recall() ?? []).filter(id => story.some(chapter => chapter.id === id))), { on, tell } = makeEvents();
  let current = null;
  const inside = ({ s, side }, chapter) => s >= chapter.s - BEFORE && s < chapter.s + AFTER && Math.abs(side) < ASIDE;
  const leave = () => { if (current) tell('leave', current.id); current = null; };

  return {
    on, reached,
    /** The chapter whose ring the car is at, or null. */
    get current() { return current; },
    /** The visitor is somewhere else now, for example in the air. */
    leave,
    /** Call once per frame while the car drives. at: its place along the road, { s, side, on }, see island.js. */
    update(at) {
      if (current && inside(at, current)) return;
      const next = at.on === false ? null : story.find(chapter => inside(at, chapter)) ?? null;
      if (next === current) return;
      leave();
      current = next;
      if (!next) return;
      tell('enter', next.id);
      if (reached.has(next.id)) return;
      reached.add(next.id);
      memory.remember([...reached]);
      tell('first', next.id);
    },
  };
}
