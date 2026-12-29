// All time values are seconds. The film and the road can be scrubbed in either direction.
// The article remains the only source of the full screenplay. No "catch-up" queue can
// discard text when the car enters another district.
import { story } from '../../data/story.ts';
import { chapters, START, detour } from '../../data/chapters.ts';

export const distances = [START, ...chapters.slice(1).map((p) => p.from), chapters.at(-1).s];
const seconds = [90, 75, 50, 100, 85, 95, 80, 95, 100, 100];
const quick = [25, 19, 16, 36, 23, 27, 28, 33, 25, 38];
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b));
export const mix = (a, b, t) => a + (b - a) * t;
export function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export const number = (i) => String(i + 1).padStart(2, '0');

// Paragraph boundaries are hard breaks. Find the least awkward set of smaller
// breaks within each paragraph, preferring sentences, punctuation, then clauses.
function divide(text) {
  const words = text.split(' '),
    n = words.length,
    best = Array(n + 1).fill(Infinity),
    next = [];
  best[n] = 0;
  for (let i = n - 1; i >= 0; --i) {
    for (let j = i + 1; j <= Math.min(i + 30, n); ++j) {
      const part = words.slice(i, j).join(' ');
      if (part.length > 170 && j > i + 1) break;
      const stop = j === n || /[?!.][”’]?$/u.test(part);
      const cost = stop
        ? 0
        : /[,—]$/.test(part)
          ? 3
          : /^(as|and|or|by|to|where|when|for|that|than|while|with|how|who|which|whether|because|but|until|in|on|if|without|so)$/i.test(
                words[j],
              )
            ? 6
            : 12;
      const hanging = / (?:in|a|this|the|and|or|but|for|of|at|by|to|I)$/.test(part);
      const score = best[j] + cost + 3 + (hanging ? 10 : 0) + ((j - i - 21) / 6) ** 2;
      if (score < best[i]) {
        best[i] = score;
        next[i] = j;
      }
    }
  }
  const lines = [];
  for (let i = 0; i < n; i = next[i]) lines.push(words.slice(i, next[i]).join(' '));
  return lines;
}

// Motion is keyed to the seconds of each chapter. At the ring the Defender
// comes to rest, leaving the camera free to follow an action in the distance.
// A side road shares the first few metres of the exit at the billboard.
const directions = [
  [
    [14, 26],
    [26, 47],
    [47, 72],
    [62, 98],
    [74, 98],
  ],
  [
    [14, 151],
    [30, 174],
    [54, 174],
  ],
  [
    [13, 232],
    [21, 246],
    [32, 246],
  ],
  [
    [12, 341],
    [25, 376],
    [42, 418],
    [50, 448],
    [74, 448],
    [87, 480],
  ],
  [
    [16, 553],
    [25, 571],
    [45, 571],
    [62, 615],
  ],
  [
    [21, 718],
    [44, 718],
    [63, 753],
    [80, 793],
  ],
  [
    [18, 860],
    [29, 872],
    [48, 872],
  ],
  [
    [23, 977],
    [32, 1025],
    [36, 1042],
    [40, 1056],
    [42, 1065],
    [43, 1065],
    [46, 1051],
    [47, 1051],
    [55, 1084],
    [77, 1084],
  ],
  [
    [17, 1185],
    [33, 1206],
    [54, 1206],
    [78, 1226],
  ],
  [
    [27, 1278],
    [52, 1310],
    [69, 1328],
    [80, 1342],
    [100, 1342],
  ],
];
const shortDirections = [
  [
    [16, 98],
    [19, 98],
  ],
  [
    [8, 174],
    [13, 174],
  ],
  [
    [6, 246],
    [10, 246],
  ],
  [
    [16, 448],
    [24, 448],
  ],
  [
    [5, 571],
    [12, 571],
  ],
  [
    [7, 718],
    [13, 718],
  ],
  [
    [6, 872],
    [17, 872],
  ],
  [
    [14, 1044],
    [16, 1056],
    [18, 1065],
    [18.5, 1065],
    [21, 1051],
    [22, 1051],
    [26, 1084],
    [28, 1084],
  ],
  [
    [10, 1206],
    [18, 1206],
  ],
  [
    [29, 1342],
    [38, 1342],
  ],
];

function makeTimeline(short) {
  const parts = [],
    cues = [];
  let start = 0;
  story.forEach(({ id, title, stamp, paragraphs }, i) => {
    const duration = (short ? quick : seconds)[i],
      from = distances[i],
      to = distances[i + 1];
    const lines = short ? chapters[i].beats.filter((b) => !b.aside).map((b) => b.text) : paragraphs;
    const cards = lines.flatMap((line, p) =>
      divide(line).map((text) => ({
        text,
        p,
        weight: text.split(' ').length + 2.2 + (/[.?!]$/.test(text) ? 1 : 0),
      })),
    );
    const total = cards.reduce((v, c) => v + c.weight, 0);
    const opening = short ? 0.4 : 1.6,
      tail = short ? 0.45 : i === 9 ? 4 : 1.4;
    let time = start + opening;
    const path = (short ? shortDirections : directions)[i];
    const anchors = [[start, from], ...path.map(([t, s]) => [start + t, s])];
    for (const card of cards) {
      const end = time + (card.weight * (duration - opening - tail)) / total;
      cues.push({ text: card.text, from: time, end, index: i, paragraph: card.p });
      time = end;
    }
    if (anchors.at(-1)[0] < start + duration) anchors.push([start + duration, to]);
    const ring = anchors.find(([, s]) => s === chapters[i].s)[0];
    const leave = anchors.findLast(([, s]) => s === chapters[i].s)[0];
    const miss = anchors.findIndex(([, s]) => s === detour.at);
    const exit = miss < 0 ? null : [anchors[miss][0], anchors.find(([t, s]) => t > anchors[miss][0] && s < detour.at)[0]];
    parts.push({ id, title, stamp, index: i, from, to, start, duration, anchors, ring, leave, exit });
    start += duration;
  });
  function sample(elapsed) {
    const part = parts.findLast((c) => elapsed >= c.start) ?? parts[0];
    const { anchors, index } = part;
    const a = Math.min(
      anchors.length - 2,
      Math.max(
        0,
        anchors.findLastIndex(([sec]) => sec <= elapsed),
      ),
    );
    const [ta, sa] = anchors[a],
      [tb, sb] = anchors[a + 1];
    const t = clamp((elapsed - ta) / (tb - ta));
    // A monotone cubic eases between different scene speeds without stopping at every caption.
    const slope = (j) => (anchors[j + 1][1] - anchors[j][1]) / (anchors[j + 1][0] - anchors[j][0]);
    const m = slope(a);
    const tangent = (b) => (m * b > 0 ? (2 * m * b) / (m + b) : 0);
    const v = a ? tangent(slope(a - 1)) : index ? m : 0;
    const w = a + 2 < anchors.length ? tangent(slope(a + 1)) : index === 9 ? 0 : m;
    const s = mix(sa, sb, t * t * (3 - 2 * t)) + (tb - ta) * t * (1 - t) * (v * (1 - t) - w * t);
    const cue = cues.findLast((c) => c.from <= elapsed);
    const miss = part.exit && elapsed >= part.exit[0] && elapsed < part.exit[1];
    const lane = miss ? Math.max(0, s - detour.at) : 0;
    return {
      part,
      index,
      s: s - lane,
      lane,
      t: (elapsed - part.start) / part.duration,
      position: s,
      rests: elapsed >= part.ring && elapsed <= part.leave,
      cue: cue && elapsed < cue.end ? cue : null,
    };
  }
  return { parts, cues, duration: start, sample };
}
export const full = makeTimeline(false),
  short = makeTimeline(true);
