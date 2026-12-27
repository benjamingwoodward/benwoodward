// The passport: where somebody has been, with the day, for as long as the browser keeps it. This file is the only one that reads and writes it. Whoever wants to know anything about it, or to
// show it, asks the functions below.
//
//   has(id)     is there a stamp for this place? id: of a chapter (data/chapters.ts) or of a place off the road (data/finds.ts)
//   stamp(id)   presses it. Returns whether it is new: a place has one stamp, and its day is that of the first time
//   all()       every stamp in the order in which they came: [{ id, kind: 'place' | 'discovery', day: '2026-12-25' }]
//   note(id)    something has happened besides the story (data/notes.ts). notes(): the names of all that has, in that order
//   on(run)     calls run(stamp) after every new one. Returns a function that ends that
//   empty()     tears out all pages
//
// Nothing of it is ever sent anywhere. A browser that keeps nothing (private windows, a full or broken store) is fine: then the passport is as good as any other until the page is closed.
import { chapters } from '../data/chapters.ts';
import { finds } from '../data/finds.ts';
import { NOTES } from '../data/notes.ts';

const NAME = 'island-passport', VERSION = 1;
const OLD = 'island-finds';                            // what the first island remembered: the surprises that somebody had met
const SHELF = { place: 'places', discovery: 'discoveries' };                 // where each kind is kept
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const kinds = new Map([...chapters.map(({ id }) => [id, 'place']), ...finds.map(({ id }) => [id, 'discovery'])]);
/** The day where the visitor is, not that of a server far away. */
const today = (now = new Date()) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part, i) => String(part).padStart(i ? 2 : 4, '0')).join('-');
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);

/** store(): what keeps it, usually localStorage. Even to ask for that can fail. Only tests need another one. */
export function makePassport(store = () => localStorage, day = today) {
  const listeners = new Set();
  let own = null;                                      // what this page knows. It counts more than the store, which may have forgotten or never have known

  /** What somebody has written there, or null. Another version of this site may have been here, or a hand, so nothing in it is taken for granted. */
  function read(name) { try { return JSON.parse(store().getItem(name)); } catch { return null; } }
  function write(pages) { try { store().setItem(NAME, JSON.stringify(pages)); } catch { /* then it lasts as long as the page */ } }

  /** What the first island remembered is read once: from then on there is a passport. */
  function begin() {
    const old = read(OLD), had = Array.isArray(old) ? old.map(id => (id === 'spark' ? 'lightning' : id)) : [];                       // the coils had another name there
    return { v: VERSION, places: {}, discoveries: {}, notes: Object.keys(NOTES).filter(id => had.includes(id)) };
  }
  /** The passport as it is now. Another tab may have pressed a stamp in the meantime, so it is read again every time, and both are put together. */
  function pages() {
    const kept = read(NAME), all = isObject(kept) ? kept : own ? {} : begin();
    for (const shelf of Object.values(SHELF)) all[shelf] = { ...(isObject(all[shelf]) ? all[shelf] : {}), ...own?.[shelf] };
    all.notes = [...new Set([...(Array.isArray(all.notes) ? all.notes : []), ...own?.notes ?? []])];
    return own = { ...own, v: VERSION, ...all };
  }
  /** Ids that nobody knows any more stay where they are, but nobody hears of them. */
  const stampOf = id => {
    const kind = kinds.get(id), when = kind && pages()[SHELF[kind]][id];
    return typeof when === 'string' && DAY.test(when) ? { id, kind, day: when } : null;
  };

  return {
    has: id => !!stampOf(id),
    stamp(id) {
      const kind = kinds.get(id);
      if (!kind || stampOf(id)) return false;
      const all = pages();
      all[SHELF[kind]][id] = day();
      write(all);
      const stamp = stampOf(id);
      for (const run of [...listeners]) try { run(stamp); } catch (error) { console.error('Somebody could not read the new stamp.', error); }
      return true;
    },
    all() {
      const { places, discoveries } = pages(), order = new Map([...Object.keys(places), ...Object.keys(discoveries)].map((id, i) => [id, i]));
      return [...order.keys()].map(stampOf).filter(Boolean).sort((a, b) => a.day.localeCompare(b.day) || order.get(a.id) - order.get(b.id));
    },
    /** Returns whether it is new. */
    note(id) {
      const all = pages();
      if (!Object.hasOwn(NOTES, id) || all.notes.includes(id)) return false;
      all.notes.push(id);
      write(all);
      return true;
    },
    notes: () => pages().notes.filter(id => Object.hasOwn(NOTES, id)),
    on(run) { listeners.add(run); return () => listeners.delete(run); },
    empty() { own = null; for (const name of [NAME, OLD]) try { store().removeItem(name); } catch { /* there was nothing */ } },
  };
}

export const passport = makePassport();
