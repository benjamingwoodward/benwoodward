// The story along the road: where every chapter has its ring, and which ones the visitor has reached.
import { makeEvents } from './events.js';
import { makeMemory } from './memory.js';

/**
 * id: as in src/data/story.ts. s: where its ring lies, in meters along the road. from, to: the stretch of road that belongs to it.
 * age: Ben's age when the chapter opens, for the number plate.
 */
export const story = [
  { id: 'start', s: 5, from: 0, to: 25, age: 0 },
  { id: 'child', s: 43, from: 25, to: 62, age: 4 },
  { id: 'shed', s: 84, from: 62, to: 105, age: 11 },
  { id: 'shop', s: 118, from: 105, to: 135, age: 15 },
  { id: 'hack', s: 162, from: 135, to: 190, age: 19 },
  { id: 'finland', s: 262, from: 190, to: 328, age: 21 },
  { id: 'run', s: 344, from: 328, to: 350, age: 22 },
  { id: 'pure', s: 366, from: 350, to: 385, age: 22 },
  { id: 'redo', s: 407, from: 385, to: 435, age: 22 },
  { id: 'top', s: 452, from: 435, to: Infinity, age: 22 },
];

/**
 * The town on the other side of the river. Its paint comes all at once, for everybody who sees it for the first time: in the film of the first flight,
 * and between these two meters of the road.
 */
export const TOWN = { x: -34, z: 2, radius: 44, from: 222, to: 290 };
export const BEFORE = 9, AFTER = 20, ASIDE = 13;              // a chapter opens this many meters before its ring, closes this many after it or where the next one opens, and wants the car near the road
const memory = makeMemory('island-reached');           // what was reached, until the tab is closed

/** The chapter that the road belongs to at s. */
export const chapterAt = s => story.find(({ to }) => s < to);

/** Where a chapter opens and where it closes, in meters along the road. */
export const opens = ({ s }) => Math.max(s - BEFORE, 0);
export const closes = chapter => { const next = story[story.indexOf(chapter) + 1]; return Math.min(chapter.s + AFTER, next ? opens(next) : Infinity); };

/** Ben's age at s. It counts up evenly from one chapter to the next, so the number plate ticks like a mileage counter, and wherever a card opens they say the same. */
export function ageAt(s) {
  const next = story.findIndex(chapter => opens(chapter) > s);
  if (next < 1) return next ? story.at(-1).age : 0;
  const a = story[next - 1], b = story[next];
  return Math.floor(a.age + (b.age - a.age) * (s - opens(a)) / (opens(b) - opens(a)) + 1e-6);
}

/** Events: `enter` (id) and `leave` (id) whenever the car comes to a ring and drives on, `first` (id) only the first time. */
export function makeStory() {
  const reached = new Set(memory.recall()), { on, tell } = makeEvents();
  let current = null;
  const inside = ({ s, side }, chapter) => s >= opens(chapter) && s < closes(chapter) && Math.abs(side) < ASIDE;
  const leave = () => { if (current) tell('leave', current.id); current = null; };

  return {
    on, reached,
    /** The chapter whose ring the car is at, or null. */
    get current() { return current; },
    /** The visitor is somewhere else now, for example in the air. */
    leave,
    /** Call once per frame while the car drives. car: { s, side }, its place along the road. */
    update(car) {
      if (current && inside(car, current)) return;
      const [next = null] = story.filter(chapter => inside(car, chapter)).sort((a, b) => Math.abs(a.s - car.s) - Math.abs(b.s - car.s));       // some lie close together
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
