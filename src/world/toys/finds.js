// The surprises that somebody has found. The browser remembers them, so that whoever comes back goes on where they were.
const MEMORY = 'island-finds';

const recall = () => { try { return JSON.parse(localStorage.getItem(MEMORY)) ?? []; } catch { return []; } };
const remember = ids => { try { localStorage.setItem(MEMORY, JSON.stringify(ids)); } catch { /* private windows forbid it, which is fine */ } };

/** all: { id: words }, every surprise there is. tell(words): somebody has found one for the first time. */
export function makeFinds(all, tell) {
  const known = new Set(recall().filter(id => id in all));
  return {
    found(id) {
      if (known.has(id) || !(id in all)) return;
      known.add(id);
      remember([...known]);
      tell(all[id]);
    },
    /** What they have found so far, in that order, in words. */
    get told() { return [...known].map(id => all[id]); },
  };
}
