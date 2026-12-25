// The surprises that somebody has found. The browser remembers them, so that whoever comes back goes on where they were.
const MEMORY = 'island-finds';

const recall = () => { try { return JSON.parse(localStorage.getItem(MEMORY)) ?? []; } catch { return []; } };
const remember = ids => { try { localStorage.setItem(MEMORY, JSON.stringify(ids)); } catch { /* private windows forbid it, which is fine */ } };

/** all: { id: words }, every surprise there is, see words.js. tell(words): somebody has found one for the first time. */
export function makeFinds(all, tell) {
  const known = new Set(recall().filter(id => id in all)), today = new Set();
  return {
    /** Those that have come in this visit, also the ones that they knew before. */
    today,
    /** said: the toy has just said it in words of its own, so this line would be one too many. */
    found(id, said = false) {
      if (!(id in all)) return;
      today.add(id);
      if (known.has(id)) return;
      known.add(id);
      remember([...known]);
      if (!said) tell(all[id]);
    },
    /** What they have found so far, in that order, in words. If there is more than that, the rarest: those that stand first in the list of all. */
    told(most) {
      const rare = Object.keys(all).filter(id => known.has(id)).slice(0, most);
      return [...known].filter(id => rare.includes(id)).map(id => all[id]);
    },
  };
}
