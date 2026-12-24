// The horn is an instrument. This knows a few rhythms, however fast somebody plays them.

/** When each press comes, in beats after the first one. */
const RHYTHMS = {
  haircut: [0, 1, 1.5, 2, 3],                          // "shave and a haircut". The answer is "two bits", on 5 and 6
};
const LOOSE = .2;                                      // beats that a press may be too early or too late
const BEAT = [.16, .9];                                // seconds. Slower or faster than this it is no rhythm
const names = Object.keys(RHYTHMS).sort((a, b) => RHYTHMS[b].length - RHYTHMS[a].length), MOST = RHYTHMS[names[0]].length;

/** Do these moments sound like the rhythm? Returns the seconds of a beat, or 0. */
function beatOf(times, rhythm) {
  const beat = (times.at(-1) - times[0]) / rhythm.at(-1);
  return beat > BEAT[0] && beat < BEAT[1] && rhythm.every((at, i) => Math.abs((times[i] - times[0]) / beat - at) < LOOSE) ? beat : 0;
}

export function makeRhythms() {
  const presses = [];
  return {
    /** The horn sounds, at this second. Returns the rhythm that it has completed, { name, beat }, or null. The last presses of one rhythm may be a shorter one, so the longest counts. */
    press(time) {
      presses.push(time);
      if (presses.length > MOST) presses.shift();
      for (const name of names) {
        const rhythm = RHYTHMS[name], last = presses.slice(-rhythm.length), beat = last.length === rhythm.length && beatOf(last, rhythm);
        if (beat) return { name, beat };
      }
      return null;
    },
  };
}
