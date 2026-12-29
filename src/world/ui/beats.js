// The words beside the road, see ../../data/chapters.ts. One line at a time: it stays until it can be read, and the next one waits for it, also for somebody who drives fast.
// Most lines belong to a meter of the road. Those with `after` belong to a stop: so many seconds after the car has come to the ring. Those with `missed` belong to the
// exit that "Drive for me" misses. The seconds are those of ../clock.js, which everything that moves follows too.
// Some lines (`aside`) are only for somebody who drives and takes their time. They come while the next line of the story is still far enough away.
const GAP = .3;                                        // seconds between two lines. In that time one goes, see beats.css
const LEAP = 5;                                        // meters: who gets on so far within one picture has not driven there
const LEFT = 12;                                       // meters behind the ring: whoever drives on without a stop gets the lines of the stop one right after the other
const TOLD = 30;                                       // seconds in which nothing is said twice
const ROWS = 4;                                        // a line that takes more rows than this, on a phone, says the short one
const NEAR = 10;                                       // meters around the last ring, where the drive ends
const TIED = 17;                                       // letters
const TITLE = { soon: 1.5, stays: 2.6 };               // seconds: when the name of a chapter stands there, after the car has come into it, and for how long
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
/** The last two words stay together: no word stands alone in the last row. Long ones do not, because together they may be wider than a phone. */
const tied = text => text.replace(/ (\S+)$/, (all, last) => (text.length - text.lastIndexOf(' ', text.length - all.length - 1) <= TIED + 1 ? '\u00a0' + last : all));

/** Seconds that a line needs. In a hurry, when others wait already, it is a little less, but still enough to read it once. */
export const readable = (text, hurry = false) => { const words = text.split(/\s+/).length; return hurry ? clamp(.9 + words * .22, 1.7, 6) : clamp(1.3 + words * .29, 2.6, 8); };

/** How long a line is told to stay. A question stays until it is answered, so its `hold` is a function, see replies.js. */
const held = ({ hold }) => (typeof hold === 'function' ? hold() : hold);

/** clock: see ../clock.js. changed(): another line stands there, or none. aloud(text): for those who hear the page. */
export function makeBeats(hud, { chapters, clock, changed, aloud }) {
  const slot = hud.querySelector('.beat'), words = slot.querySelector('.line'), years = slot.querySelector('.years'), waiting = [], left = new Map(), told = new Map(), asides = [];
  const beats = chapters.flatMap(chapter => chapter.beats.map(beat => ({ ...beat, chapter }))), top = chapters.at(-1), spoken = Math.max(0, ...top.beats.map(({ after = 0, text, hold }) => after + (hold ?? readable(text))));
  let now = null, shown = 0, pause = 0, total = 0, last = null, here = null, rides = false, meter = 0, pace = 0;
  const find = id => chapters.find(chapter => chapter.id === id);
  let title = null, over = null, done = false;         // title: { chapter, wait }, while its name has not been said. over: the stop at the last ring where everything has been said

  /** What of a line shows: the short one for somebody who is driven or in a hurry. */
  const partOf = (line, hurry) => (line.short && (rides || hurry) ? line.short : line.text);

  function show(line) {
    now = line; shown = 0;
    if (line) {
      line.shows = partOf(line, waiting.length > 0);
      slot.dataset.kind = line.title ? 'title' : line.big ? 'big' : 'small';
      years.textContent = line.years ?? '';
      words.textContent = line.title || line.verbatim ? line.shows : tied(line.shows);
      if (line.short && line.shows !== line.short && slot.offsetHeight > (ROWS + .5) * parseFloat(getComputedStyle(slot).lineHeight)) words.textContent = tied(line.shows = line.short);
      if (!line.title) aloud(line.shows);
    }
    slot.classList.toggle('on', !!line);
    changed();
  }
  const say = (text, { short, big = false, hold, chapter = null, aside = false } = {}) => {
    waiting.push({ text, short, big, hold, chapter, aside });
    if (big && chapter && !rides) for (let i = 0; queue() > until(chapter) && i < waiting.length;) if (waiting[i].big) i++; else waiting.splice(i, 1);
  };
  /** Seconds that everything needs which still has to be said. */
  const queue = () => waiting.reduce((sum, line) => sum + GAP + readable(partOf(line, true), true), now ? Math.max(readable(now.shows, true) - shown, 0) : 0);
  /** Seconds that whoever drives needs to read everything in peace, the line that stands there now and those behind it. */
  const rest = () => waiting.reduce((sum, line) => sum + GAP + readable(partOf(line, waiting.length > 1), waiting.length > 1), now ? Math.max((held(now) ?? readable(now.shows)) - shown, 0) + GAP : 0);
  /** Seconds until the next chapter begins to speak. The few large words of a chapter have to come before that, also for somebody who drives fast: small lines that do not fit any more are left out. */
  const until = chapter => (Math.min(...(chapters[chapters.indexOf(chapter) + 1]?.beats ?? []).filter(beat => beat.s !== undefined && !beat.aside).map(beat => beat.s)) - meter) / Math.max(pace, 3);

  /** The clock that a line waits for, if that has begun: { time, before }. */
  const clockOf = ({ after, missed, chapter }) => (after !== undefined ? clock.ring(chapter.id) : missed !== undefined ? clock.missed : null);

  /** Has it been said a moment ago? A line of a stop also counts as said as long as the car has been standing there. */
  const known = one => total - told.get(one) < Math.max(TOLD, (clockOf(one)?.time ?? 0) + 1);

  /** Says a line of a chapter, and before it those that belong before it and have not come yet, because somebody drives fast. */
  function tell(beat) {
    for (const one of beats) {
      if (one.chapter !== beat.chapter || one !== beat && (!clockOf(one) || one.aside)) continue;
      if (!(one === beat ? total - told.get(one) < TOLD : known(one))) { if (one.aside) { if (!asides.includes(one)) asides.push(one); } else { asides.length = 0; told.set(one, total); say(one.text, one); } }
      if (one === beat) return;
    }
  }

  /** Seconds until the next line that belongs to the story, for somebody at road meter s who drives on with so many meters per second. */
  function free(s, speed) {
    let least = Infinity;
    for (const one of beats) {
      if (one.aside || one.missed !== undefined || total - told.get(one) < TOLD) continue;
      const begun = clockOf(one), wait = begun ? one.after - begun.time : ((one.s ?? one.chapter.s) - s) / Math.max(speed, 1);
      if (wait > 0) least = Math.min(least, wait);
    }
    return least;
  }

  /** Does a stop have something to say in a moment? Then the line before it makes room, so that it comes together with what happens there. */
  const soon = () => beats.some(one => { const wait = one.after === undefined ? 0 : one.after - (clock.ring(one.chapter.id)?.time ?? Infinity); return wait > 0 && wait < GAP; });

  /** The seconds that the line which stands there now may stay. */
  function stays() {
    const own = held(now);
    if (own !== undefined && own !== null) return own;
    if (!waiting.length) return readable(now.shows) * (soon() ? 1 : 1.5);
    return !rides && (now.aside || waiting.length > 1 || waiting[0].chapter !== now.chapter) ? readable(now.shows, true) : readable(now.shows);
  }

  /** The name of a chapter, if there is time for it before the next line. Somebody who is driven sees it below the line of time, that is enough. */
  function name(dt, s, speed, quiet) {
    if (!title || quiet || (title.wait -= dt) > 0) return;
    const { chapter } = title;
    title = null;
    if (!rides && !now && !waiting.length && free(s, speed) > TITLE.stays + GAP) show({ text: chapter.title, years: chapter.years, title: true, hold: TITLE.stays, chapter });
  }

  return {
    say,
    // A sentence from the article has already been timed for reading.
    // It must never enter the short free-roaming queue.
    caption(cue) {
      waiting.length = 0;
      show(cue ? { text: cue.text, verbatim: true } : null);
    },
    /** The line that stands there now, or null: { text, big, title, chapter }. */
    get now() { return now; },
    /** What was said on the way to a stop is still being read, so its first own line would come too late, and with it the words that belong to a moment. The stop waits for that, see island.js. */
    early(id) { return rest() > Math.min(...find(id).beats.flatMap(({ after }) => after ?? [])); },
    /** Does another one wait for its turn? */
    get waits() { return waiting.length > 0; },
    /** How high it is, in pixels. 0 if there is none. */
    get height() { return now ? slot.offsetHeight : 0; },
    /** Everything has been said at the end of the road. Once for each time that somebody comes there. */
    get done() { return done; },
    /** The way was not driven: nothing in between is said, what waits is forgotten, and everything may be said again. */
    clear() {
      waiting.length = asides.length = 0;
      told.clear();
      for (const { id } of chapters) left.set(id, clock.ring(id));
      over = clock.ring(top.id);
      last = title = null;
      done = false;
      if (now) show(null);
      pause = GAP;
    },
    /** Call once per frame, after the clock. at: see ../island.js. quiet: nothing new begins now. auto: the car drives by itself, at a pace that the words were written for. speed: of the car. */
    update(dt, at, { quiet = false, auto = false, speed = 0 } = {}) {
      const { s } = at, chapter = chapters.findLast(({ from }) => from <= s) ?? chapters[0];
      total += dt; rides = auto; meter = s; pace = speed;
      if (at.on && chapter !== here) { title = here && last !== null ? { chapter, wait: TITLE.soon } : null; here = chapter; }
      if (at.on && last !== null && s > last && s - last < LEAP) for (const beat of beats) if (beat.s > last && beat.s <= s) tell(beat);
      if (at.on) last = s;
      for (const beat of beats) {
        const one = clockOf(beat), when = beat.after ?? beat.missed;
        if (one && one !== left.get(beat.chapter.id) && when > one.before - 1e-6 && when <= one.time) tell(beat);
      }
      for (const { id, s: ring } of chapters) {
        const one = clock.ring(id);
        if (!one || !at.on || s < ring + LEFT || left.get(id) === one) continue;
        left.set(id, one);
        if (one.time < TOLD) for (const beat of beats) if (beat.chapter.id === id && beat.after > one.time) tell(beat);
      }
      if (rides || asides[0]?.chapter !== here) asides.length = 0;
      if (asides.length && !waiting.length && !quiet) {
        const time = free(s, speed) - GAP * 2 - (now ? Math.max(readable(now.shows) - shown, 0) : 0), one = asides[0];
        if (readable(one.text, true) < time) { asides.shift(); told.set(one, total); say(one.text, one); }
      }
      name(dt, s, speed, quiet);

      const end = clock.ring(top.id);
      if (end && end !== over && end.time > spoken + .6 && !waiting.length && !now && Math.abs(top.s - s) < NEAR) { over = end; done = true; }

      // once a new chapter wants to speak, the rest of the last one is not told any more, except for the few large words that end a story
      const next = !rides && waiting.findLast(line => line.chapter)?.chapter;
      if (next) for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].chapter && waiting[i].chapter !== next && !waiting[i].big) waiting.splice(i, 1);
      shown += dt;
      if (now && shown > stays()) { show(null); pause = GAP; }
      if (!now && !quiet && (pause -= dt) <= 0 && waiting.length) show(waiting.shift());
    },
  };
}
