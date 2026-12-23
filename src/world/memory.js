// Small things the browser remembers until the tab is closed. Private windows may forbid that, and then nothing is remembered, which is fine.

/** Returns { recall() -> value or null, remember(value) }. */
export const makeMemory = name => ({
  recall() { try { return JSON.parse(sessionStorage.getItem(name)); } catch { return null; } },
  remember(value) { try { sessionStorage.setItem(name, JSON.stringify(value)); } catch { /* then not */ } },
});
