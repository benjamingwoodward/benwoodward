// Whom the passport belongs to: the signature on its first page, the 52 laps if somebody has driven them, what is noted in pencil, and which stamps somebody has seen in ink already.
// The stamps themselves are in passport.js. Like there, nothing of it is ever sent anywhere, and a browser that keeps nothing is fine: then it lasts until the page is closed.
import { HABITS, NOTES } from '../data/notes.ts';

const NAME = 'island-holder', VERSION = 1, MOST = 4000;                       // characters of a signature
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value), today = (now = new Date()) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part, i) => String(part).padStart(i ? 2 : 4, '0')).join('-');

/** store(): what keeps it, usually localStorage. Only tests need another one. */
export function makeHolder(store = () => localStorage, day = today) {
  const listeners = new Set();
  let own = {};                                        // what this page knows. It counts more than the store
  function read() { try { const kept = JSON.parse(store().getItem(NAME)); return isObject(kept) ? kept : {}; } catch { return {}; } }
  /** Another tab may have written in the meantime, so it is read again every time. */
  const all = () => own = { ...read(), ...own };
  function keep(change) {
    own = { ...all(), ...change, v: VERSION };
    try { store().setItem(NAME, JSON.stringify(own)); } catch { /* then it lasts as long as the page */ }
  }
  return {
    /** The strokes of the signature as text, see ui/signature.js. */
    get signature() { const { sign } = all(); return typeof sign === 'string' && /^[\d,; ]*$/.test(sign) ? sign.slice(0, MOST) : ''; },
    sign(text) { keep({ sign: text.slice(0, MOST) }); },
    /** The day on which the passport was issued: when somebody opened it for the first time. */
    get issued() { const { issued } = all(); return typeof issued === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(issued) ? issued : null; },
    issue() { if (!this.issued) keep({ issued: day() }); return this.issued; },
    /** { day, seconds } of the 52 laps, or null. */
    get laps() { const { laps } = all(); return isObject(laps) && laps.seconds > 0 ? laps : null; },
    /** Somebody has driven all 52 laps in so many seconds. */
    ran(seconds) {
      if (!this.laps) keep({ laps: { day: day(), seconds: Math.round(seconds) } });
      for (const run of [...listeners]) run();
    },
    /** Calls run() when somebody has driven them. Returns a function that ends that. */
    on(run) { listeners.add(run); return () => listeners.delete(run); },
    /** The ids of all notes, the latest first. */
    get notes() { const { notes: kept } = all(); return Array.isArray(kept) ? kept.filter(id => Object.hasOwn(NOTES, id) || Object.hasOwn(HABITS, id)) : []; },
    note(ids) { const fresh = ids.filter(id => !this.notes.includes(id)); if (fresh.length) keep({ notes: [...fresh, ...this.notes] }); },
    /** Has this stamp come down in the passport already? */
    knows(id) { const { seen } = all(); return Array.isArray(seen) && seen.includes(id); },
    saw(id) { if (!this.knows(id)) { const { seen } = all(); keep({ seen: [...(Array.isArray(seen) ? seen : []), id] }); } },
    /** Somebody has torn out the pages. */
    forget() { own = {}; try { store().removeItem(NAME); } catch { /* there was nothing */ } },
  };
}

export const holder = makeHolder();
