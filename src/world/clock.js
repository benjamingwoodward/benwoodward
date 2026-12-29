// When has something begun? One clock for the words and for everything that moves.
//
// Every ring has a clock. By hand it begins when the car has come near and the camera shows the place, and in "Drive for me" when the car stands there. For the words it
// begins anew when somebody comes back later. What has moved stays where it is, until the map takes somebody to a point before it. A meter of the road where something begins has a clock too: that begins when the car drives past it, toward the end of the road.
// Where nobody was, the furthest chapter that somebody has reached decides: before it everything is told, and beyond it nothing has begun.
//
// It belongs to the visit and not to the island, so it goes on when the browser takes the graphics card away and the island is built once more.
const AT = 4, AGAIN = 20;                              // meters around a ring where its clock begins, and seconds that somebody has to be away until it begins anew
const LEAP = 5;                                        // meters: who gets on so far within one picture has not driven there
const LEFT = 60, PAST = 40;                            // meters: so far from a ring, or before a meter of the road, everything there gets ready to begin anew
const SKIPS = 2.5;                                     // seconds: what gets on so far within one picture has not been seen
const USUAL = 9;                                       // m/s: so fast somebody would have come to where the map has put the car
export const NEVER = -1, LONG = 999;                   // seconds: it has not begun, and everything has happened

/** chapters: see ../data/chapters.ts. missesAt: the road meter of the exit that "Drive for me" misses. s: where the car stands in the beginning. */
export function makeClock(chapters, { missesAt = Infinity, s: start = 0 } = {}) {
  // clock: { time, before (in the last picture) }, seconds, or null as long as nobody was at the ring. first: the same for the first time, and that never begins anew.
  // idle: what counts without a clock, NEVER or LONG. away: for so many seconds nobody has been at the ring. left: and farther away than LEFT
  const list = chapters.map(({ id, from, s }) => ({ id, from, s, clock: null, first: NEVER, idle: NEVER, away: 0, left: false, soon: null })), find = id => list.find(one => one.id === id);
  const meters = new Map(), cues = [];
  let played = null;                                   // the moment that the film of the first flight shows, long before the car comes there, see play
  let last = start, missed = null, reached = 0;        // reached: number of the furthest chapter

  const begin = id => { const one = find(id); one.clock = { time: 0, before: NEVER }; one.away = 0; one.left = false; if (one.first < 0) one.first = 0; };
  const watch = meter => { if (!meters.has(meter)) meters.set(meter, { time: last >= meter ? LONG : NEVER }); return meters.get(meter); };
  /** The visitor is in this chapter now. What lies before it is told, also where they were not. */
  const reach = k => { for (; reached < k; reached++) if (!list[reached].clock) list[reached].idle = LONG; };
  reach(list.findLastIndex(({ from }) => from <= start));

  /**
   * Returns a function that tells how many seconds ago something has begun, or NEVER. own: the chapter that it belongs to, if there is a ring of that name.
   * when: a meter of the road, 'ring' for its own ring, or another chapter: that one's ring, for the first time. once: also its own ring counts only for the first time.
   */
  function since(own, when, once = false) {
    if (typeof when === 'number') { const one = watch(when); return () => (played ? (played.s >= when ? LONG : NEVER) : one.time); }
    const one = find(when === 'ring' ? own : when);
    if (!one) return () => LONG;
    const real = one.id === own && !once ? () => one.clock?.time ?? one.idle : () => (one.first < 0 ? one.idle : one.first);
    // Stretch only the model, tally, sound cues and dawn. The runner's legs
    // and the reader's captions keep real time, as does the opening flight.
    if (once && one.id === 'mountains') return () => {
      if (played?.id === one.id) return played.time;
      const t = real();
      if ((!clock.reading && clock.cinema !== 'full') || t <= 1 || t >= LONG) return t;
      return t < 18 ? 1 + (t - 1) * (5.4 - 1) / 17 : 5.4 + (t - 18);
    };
    return () => (played?.id === one.id ? played.time : real());
  }

  const clock = {
    since,
    // Reconstruct the clocks when a film is scrubbed. One-shot cues are
    // fast-forwarded silently, including when rewinding before a ring.
    cinema: null, reading: false, elapsed: 0,
    seek(parts, elapsed) {
      clock.elapsed = elapsed;
      for (const [i, one] of list.entries()) {
        one.filmStart = parts[i].actionAt ?? parts[i].ring;
        const t = elapsed - one.filmStart;
        one.clock = t < 0 ? null : { time: t, before: t };
        one.first = t < 0 ? NEVER : t;
        one.idle = NEVER;
        one.soon = null;
        one.away = 0;
        one.left = false;
      }
      const exit=parts.find(p=>p.exit)?.exit;
      const sinceExit=exit?elapsed-exit[0]:-1;
      missed=sinceExit<0?null:{time:sinceExit,before:sinceExit};
      for (const cue of cues) cue.before = cue.ask();
    },
    /** The road meter where the car was on the road for the last time. */
    get s() { return played?.s ?? last; },
    /** The film of the first flight shows this moment of a ring: { id, time, pace, s }, from which second on, how fast, and as if the car was at this road meter. Null: it is over, and nothing of it has happened. */
    play(moment) { played = moment && { pace: 1, ...moment }; },
    /** Calls run() as soon as something has begun so many seconds ago, see since. Not for somebody whom the map has put behind it. */
    cue(when, seconds, run) { const ask = since(null, when, true); cues.push({ ask, seconds, run, before: ask() }); },
    /** The island is built once more, so nothing of the old one may be called. */
    forget() { cues.length = 0; },
    /** The clock of a ring where the visitor was: { time, before }. Null as long as nobody was there. */
    ring: id => find(id)?.clock ?? null,
    /** The road meter of a ring. */
    meter: id => find(id).s,
    /** The same for the exit that was missed. */
    get missed() { return missed; },
    /** The car stands at this ring, or behind the missed exit. */
    begin, miss() { missed = { time: 0, before: NEVER }; },
    /** Somebody did not want to wait for what comes at second `to` at this ring: from the next picture on it is that second. What lies between has happened, see SKIPS. */
    hurry(id, to) { const one = find(id); if (one.clock) one.soon = to; },
    /** The car was put to road meter s, for the ring of this chapter. What begins on the way there has begun as if it had been driven, and the ring begins anew. */
    jump({ id, from }, s) {
      last = s; missed = null;
      reach(list.findIndex(one => one.id === id));
      for (const { clock } of list) if (clock) clock.time = clock.before = Math.max(clock.time, LONG);                    // at the ring that the car leaves nothing goes on
      for (const one of list) if (one.s > s) Object.assign(one, { clock: null, first: NEVER, idle: NEVER });
      reached = list.findIndex(one => one.id === id);
      for (const [meter, one] of meters) if (meter > s) one.time = NEVER; else if (meter > from - 30) one.time = (s - meter) / USUAL; else if (one.time < 0) one.time = LONG;
    },
    /** Call once per frame. at: see island.js. byHand: nobody but the visitor drives, so a ring begins when the car comes near. looks: the camera is not on its way to the view of the ring. */
    update(dt, { s, on }, byHand, looks = true) {
      const drove = on && s > last && s - last < LEAP;
      if (played) played.time += dt * played.pace;
      for (const [meter, one] of meters) {
        if (one.time >= 0) one.time += dt;
        if (drove && meter > last && meter <= s && (one.time < 0 || one.time > AGAIN)) one.time = 0; else if (one.time > AGAIN && on && s < meter - PAST) one.time = NEVER;
      }
      if (byHand && drove && missesAt > last && missesAt <= s) missed = { time: 0, before: NEVER }; else if (missed) { missed.before = missed.time; missed.time += dt; }
      if (on) { last = s; reach(list.findLastIndex(({ from }) => from <= s)); }
      for (const one of list) {
        const far = Math.abs(one.s - s), near = on && far < AT, again = one.away > AGAIN;
        const skips = one.soon === null || !one.clock ? 0 : Math.max(one.soon - one.clock.time - dt, 0); one.soon = null;
        // A frame can cross the start of a scene partway through. Count
        // only the time after that point so the same seek gives the same lap.
        const step = (clock.cinema || clock.reading) && one.clock && one.filmStart !== undefined
          ? Math.max(0, clock.elapsed - one.filmStart - one.clock.time) : dt + skips;
        if (one.first >= 0) one.first += step;
        if (one.clock) { one.clock.before = one.clock.time; one.clock.time += step; }
        one.away = near ? 0 : one.away + dt;
        if (clock.reading || clock.cinema) continue;
        if (byHand && near && looks && (!one.clock || again)) begin(one.id);
        else if (again && far > LEFT) one.left = true;
        else if (one.left && on) { one.left = false; one.clock = null; one.idle = NEVER; }       // somebody comes back
      }
      for (const cue of cues) { const now = cue.ask(), { before, seconds } = cue; cue.before = now; if (before < seconds && now >= seconds && now - before < SKIPS) cue.run(); }
    },
  };
  return clock;
}
