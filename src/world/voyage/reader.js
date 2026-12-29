// Keep the printed figures compact and give them their full reading aloud.
// Use the same words to estimate the time a caption needs on screen.
const readings = {
  '2003': 'two thousand three',
  '52': 'fifty-two',
  '2%': 'two percent',
  '3%': 'three percent',
  '4.0': 'four point oh',
  '$1M': 'one million dollars',
  '20': 'twenty',
  '$500M': 'five hundred million dollars',
  'GM': 'general manager',
  '$1B': 'billion-dollar',
};
export const spoken = text => text.replace(/\$?\d+(?:\.\d+)?[MB%]?|\bGM\b/g, word => readings[word] ?? word);

// Phrases in the long mix, in seconds. Leave the island at its usual
// level in longer pauses. The short edit runs almost continuously.
const phrases = [
  [1.87, 49.73], [54.39, 68.43], [72.6, 80.88], [83.74, 86.88], [92.34, 96.68],
  [99.83, 106.94], [110.74, 126.72], [129.99, 160.71], [167.31, 212.6], [217.34, 221.5],
  [225.25, 233.38], [236.96, 244.03], [247.3, 261.94], [267.24, 273.71], [279.08, 287.0],
  [291.66, 294.34], [298.51, 309.74], [317.34, 325.44], [329.21, 334.01], [337.41, 344.65],
  [347.59, 354.55], [358.86, 374.32], [379.31, 382.11], [385.98, 388.74], [393.07, 397.02],
  [402.34, 424.68], [428.58, 432.2], [435.65, 455.11], [458.32, 461.68], [464.6, 480.44],
  [485.33, 490.49], [497.34, 499.96], [503.94, 508.8], [512.83, 526.07], [531.0, 553.9],
  [557.7, 570.28], [577.18, 589.68], [594.16, 613.2], [616.64, 657.55], [660.51, 665.57],
  [672.08, 683.49], [687.43, 700.39], [704.44, 709.6], [712.56, 757.83], [761.83, 765.67],
  [772.34, 787.96], [790.87, 806.14], [809.5, 823.82], [827.64, 844.82], [849.98, 858.56],
  [862.47, 864.49],
];
const preference = 'island-narration';

// One streaming element for the active edit. A driver and the long film
// share a playhead, so handing over the wheel doesn't restart a sentence.
export function reader(sound, notify) {
  const audio = new Audio();
  audio.preload = 'none';
  audio.preservesPitch = true;
  const available = !!audio.canPlayType('audio/mp4; codecs="mp4a.40.2"');
  let enabled = available;
  try { enabled = available && localStorage.getItem(preference) !== 'off'; } catch {}

  let edit = null, position = 0, attempt = 0, lastSeek = 0;
  function stop() {
    if (!audio.paused) {
      ++attempt;
      audio.pause();
    }
    sound.narrating(false);
  }
  function select(mode) {
    if (edit === mode && !audio.error) return;
    stop();
    edit = mode;
    audio.src = '/narration/ben-' + mode + '.m4a';
  }
  function toggle(on) {
    enabled = available && on;
    if (!enabled) stop();
    try { localStorage.setItem(preference, enabled ? 'on' : 'off'); } catch {}
  }
  function failed() {
    stop();
    enabled = false;
    notify('Tap the microphone to retry narration.');
  }
  audio.onerror = () => { if (enabled && edit && audio.error) failed(); };
  function align() {
    if (audio.readyState && Math.abs(audio.currentTime - position) > .035) {
      audio.currentTime = position;
      lastSeek = performance.now();
    }
  }
  audio.onloadedmetadata = align;

  function update(mode, time, rate, paused) {
    if (paused || !enabled || !sound.playing) return stop();
    select(mode);
    position = time;
    if (audio.playbackRate !== rate) audio.playbackRate = rate;
    if (audio.paused) {
      if (audio.ended && time >= audio.duration - .35) return;
      align();
      const id = ++attempt;
      audio.play().catch(() => {
        // A deliberate pause, seek or switch can cancel a pending play().
        if (attempt === id && enabled) failed();
      });
    } else if (!audio.seeking && Math.abs(audio.currentTime - time) > .45 * rate && performance.now() - lastSeek > 950) {
      // Only skip in the audio after a genuine stall. Decoder startup
      // latency costs twice as many seconds of the story at 2x.
      align();
    }
    const speaking = mode === 'short' || phrases.some(([a, b]) => time >= a - .35 && time < b + .12);
    sound.narrating(speaking && !audio.seeking && audio.readyState >= 3);
  }
  return {
    available, toggle, stop, update,
    get enabled() { return enabled; },
    // For direct film links a flyover separates the first tap from the
    // first line. Use that gesture to unlock this element on iOS.
    prepare(mode) {
      if (!enabled || !sound.playing || (mode !== 'full' && mode !== 'short')) return;
      select(mode);
      audio.play().catch(() => {});
      audio.pause();
    },
    // Ease the camera clock into sync after starting or changing speed.
    // The renderer caps long frames at 100 ms, even when audio kept going.
    follow(time, dt, rate) {
      const step = dt * rate, next = time + step;
      if (audio.paused || audio.seeking || audio.readyState < 3) return next;
      const drift = audio.currentTime - next;
      if (dt >= .1 && drift > .05 && drift < .8) return audio.currentTime;
      if (Math.abs(drift) < .035 || Math.abs(drift) > .45 * rate) return next;
      return next + Math.sign(drift) * Math.min(step * .08, Math.abs(drift));
    },
    dispose() {
      stop();
      edit = null;
      audio.onerror = audio.onloadedmetadata = null;
      audio.removeAttribute('src');
      audio.load();
    },
  };
}
