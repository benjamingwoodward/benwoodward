// The recording sets the pace. Use its real seconds for the player and
// physics. The island's existing keyframes still use their authored times.
import { full as score, moments as shots } from './storyboard.js';
export { short, clock, number, clamp, mix } from './storyboard.js';

// In the continuous edit each line appears just before its first word.
// Boundaries fall in the breaths between chapters.
const boundaries = [0, 62.4, 110.82, 147.25, 207.25, 257.21, 319.93, 368.43, 434.97, 502.8, 570];
const starts = [
  [1.446, 9.306, 17.385, 22.026, 27.306, 30.766, 38.026, 43.706, 50.846, 58.266],
  [63.086, 67.865, 74.766, 77.866, 81.406, 86.746, 89.586, 91.106, 94.906, 102.166, 106.796],
  [111.716, 116.336, 124.396, 127.976, 129.636, 135.996, 143.276],
  [147.906, 152.546, 154.966, 159.366, 166.326, 174.126, 181.156, 187.436, 190.796, 194.296, 197.536, 199.366],
  [208.036, 215.256, 220.556, 226.896, 234.236, 237.256, 239.466, 246.046, 249.346, 253.006],
  [258.046, 267.586, 271.325, 277.686, 281.886, 288.706, 297.526, 301.466, 309.506, 313.706],
  [320.686, 323.786, 329.126, 332.666, 339.866, 345.506, 351.606, 357.806, 362.146],
  [369.106, 374.466, 379.736, 383.806, 390.826, 394.956, 401.236, 406.276, 412.056, 418.606, 422.546, 428.596],
  [435.976, 441.176, 446.596, 452.575, 458.276, 463.976, 469.416, 470.796, 475.596, 481.156, 486.856, 491.976, 497.956],
  [503.496, 505.886, 513.216, 516.916, 523.196, 530.056, 536.336, 542.176, 544.416, 552.726, 555.206, 560.346, 565.006],
];

const duration = boundaries.at(-1);
const cues = score.parts.flatMap(({ index }) => {
  const lines = score.cues.filter(c => c.index === index);
  const times = starts[index];
  if (times.length !== lines.length) throw new Error('Recheck narration timestamps for ' + score.parts[index].id);
  return lines.map((line, i) => ({
    ...line, from: times[i], end: times[i + 1] ?? boundaries[index + 1],
  }));
});

// Pin the camera at chapter changes and featured shots. Matching
// every caption boundary would make the car surge between sentences.
const keys = score.parts.map((part, i) => [boundaries[i], part.start]);
for (const shot of shots) keys.push([cues[score.cues.indexOf(shot.cue)].from, shot.from]);
// Leave room to round the last city bends before the warehouse pickup.
// Without this mark the pace peaks on the corners instead of the straight.
keys.push([starts[8][3], 693]);
keys.push([duration, score.duration]);
keys.sort(([a], [b]) => a - b);
const slopes = keys.slice(1).map(([x, y], i) => (y - keys[i][1]) / (x - keys[i][0]));
const speeds = keys.map((_, i) => {
  const a = slopes[i - 1], b = slopes[i];
  return a && b ? 2 * a * b / (a + b) : a ?? b;
});

// Monotone cubic interpolation gives a continuous speed through each mark.
function frame(time) {
  if (time <= 0) return 0;
  if (time >= duration) return score.duration;
  const i = keys.findLastIndex(([at]) => time >= at);
  const [x, a] = keys[i], [next, b] = keys[i + 1];
  const span = next - x, u = (time - x) / span;
  return a + (b - a) * u * u * (3 - 2 * u)
    + span * u * (1 - u) * ((1 - u) * speeds[i] - u * speeds[i + 1]);
}

// Invert once for the rings and the detour, and for saved positions
// from the original edit.
function seconds(mark) {
  let lo = 0, hi = duration;
  for (let i = 0; i < 52; i++) {
    const mid = (lo + hi) / 2;
    if (frame(mid) < mark) lo = mid;
    else hi = mid;
  }
  return hi;
}

const parts = score.parts.map((part, i) => ({
  ...part, start: boundaries[i], duration: boundaries[i + 1] - boundaries[i],
  ring: seconds(part.ring), leave: seconds(part.leave), actionAt: seconds(part.actionAt),
  exit: part.exit?.map(seconds) ?? null,
  anchors: part.anchors.map(([t, s]) => [seconds(t), s]),
}));
export const moments = shots.map(shot => {
  const cue = cues[score.cues.indexOf(shot.cue)];
  return { ...shot, cue, from: cue.from, end: seconds(shot.end), scene: shot };
});

function sample(time) {
  const sceneTime = frame(time);
  const view = score.sample(sceneTime);
  const part = parts[view.index];
  const cue = cues.findLast(c => c.from <= time);
  return {
    ...view, part, sceneTime, scenePart: view.part, t: (time - part.start) / part.duration,
    rests: time >= part.ring && time <= part.leave,
    cue: cue && time < cue.end ? cue : null,
  };
}

export const full = { cues, parts, duration, sample, cuts: [], frame, seconds, score };
