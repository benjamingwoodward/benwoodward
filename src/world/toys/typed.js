// Words that somebody types while they drive. There is no field for them: whoever knows one just writes it. "undo" can also be pressed: Ctrl+Z, or Command+Z on a Mac.

const PATIENCE = 1600;                                 // milliseconds between two letters of a word

/** words: in small letters. found(word): somebody has typed it. */
export function makeWords(words, found) {
  let typed = '', last = 0, on = false;
  const longest = Math.max(0, ...words.map(word => word.length)), ears = new AbortController();

  if (longest) addEventListener('keydown', ({ key, ctrlKey, metaKey, altKey, repeat, target }) => {
    if (!on || repeat || altKey || key.length !== 1 || target.closest?.('input, textarea, select, dialog')) return;
    if (ctrlKey || metaKey) { if (key === 'z' && words.includes('undo')) found('undo'); return; }
    const now = performance.now();
    typed = ((now - last < PATIENCE ? typed : '') + key.toLowerCase()).slice(-longest);
    last = now;
    const word = words.find(word => typed.endsWith(word));
    if (word) { typed = ''; found(word); }
  }, { signal: ears.signal });

  return {
    /** Does anybody listen right now? */
    set on(yes) { on = yes; if (!yes) typed = ''; },
    stop() { ears.abort(); },
  };
}
