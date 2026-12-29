// The island's keyframes use the original animation times in seconds.
// playback.js maps the full recording onto this timeline in either direction.
// The article remains the only source of the full screenplay. No "catch-up" queue can
// discard text when the car enters another district.
import { story } from '../../data/story.ts';
import { chapters, START, detour, firstSearch } from '../../data/chapters.ts';
import { distance } from '../route.js';
import { spoken } from './reader.js';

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

// Positions in the compact streets remain local to their buildings. Travel
// between streets belongs to the approaches. During the walk the car only
// covers fourteen metres, leaving room to see the turn after the bridge.
function directions(i, ring) {
  const d = distance;
  switch (i) {
    case 0: return [[29, ring], [34, ring + 7]];
    case 1: return [[22.15, ring], [27.15, ring + 6]];
    case 2: return [[14, d(232)], [21, ring], [26, ring + 10]];
    case 3: return [[40, d(388)], [51.97, d(424)], [59.97, d(438)], [65, ring], [82, d(480)]];
    case 4: return [[25, ring], [32.32, ring + 7], [40.32, ring + 16], [43, ring + 22]];
    case 5: return [[29, ring], [39, ring + 12]];
    case 6: return [[28, ring], [38, ring + 14]];
    case 7: return [
      [24.7, d(977)], [29.7, d(984)], [38, detour.at - 14],
      [41, detour.at], [43.5, detour.at + detour.far], [44, detour.at + detour.far],
      [47.5, detour.at - detour.back], [48, detour.at - detour.back],
      [55, ring], [67, ring + 12],
    ];
    // Let the arm lift the parcel and set it on the belt while the camera
    // is still on the warehouse. Ease past the bookshop during the sale.
    case 8: return [[40, ring], [54.56, ring + 6]];
    case 9: return [[84, ring - 12], [92, ring], [100, ring]];
  }
}

// The abridged edit shows the same streets at their original pace. Remove
// only the middle of a long connecting road and keep both ends on screen.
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
    // Let the conversation at the door play first. The garage counter
    // reaches $1M 8.3 seconds after arrival, during the closing line.
    [14, 872],
    [25, 872],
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

// The actors and the car have their own clocks. Keep these lines on their
// marks (seconds into the chapter), fitting the intervening prose by ear.
const cutaways = [
  { chapter: 'workshop', id: 'drawing', at: 20.47, words: 'I was occasionally a little vague', seconds: 5 },
  { chapter: 'workshop', id: 'reactor', at: 67.62, words: 'thorium reactor' },
  { chapter: 'market', id: 'search', at: 17.48, words: firstSearch },
  { chapter: 'arctic', id: 'walk', at: 51.97, words: 'a young woman in Rovaniemi', seconds: 14.03 },
  { chapter: 'mountains', id: 'gate', at: 32.32, words: 'It was pouring rain', seconds: 8 },
  { chapter: 'hackathon', id: 'diary', at: 24.7, words: 'An appointment on Tuesday', seconds: 5 },
  { chapter: 'city', id: 'bookshop', at: 49.56, words: 'The bank will be in touch', seconds: 5 },
  { chapter: 'observatory', id: 'ferry', at: 92.2, words: 'I owe a great deal to two people who did.' },
];

// The short film uses takes from the same recording. Each entry is a
// start in chapter seconds, the local caption in the long cut, and,
// for a tighter edit, a single sentence from that caption (zero based).
// Free exploration has its own shorter, location-triggered lines.
const excerpts = {
  harbor:      [[.35, 0], [8.55, 5], [16.4, 8, 0], [20.65, 9]],
  workshop:    [[.2, 4], [5.65, 5], [8.7, 6], [10.6, 9], [15.4, 10]],
  market:      [[.12, 1, 1], [4.88, 2], [8.95, 4]],
  arctic:      [[.3, 0], [5.45, 1], [8.45, 2], [14.1, 6], [21.3, 7], [25.45, 8], [30, 9], [34.05, 10]],
  mountains:   [[.15, 0, 0], [3.7, 2], [10.3, 3], [18.25, 4], [21.12, 5]],
  crossroads:  [[.3, 0], [10.05, 4, 0], [13.95, 5, 1], [19.6, 6], [24.4, 7, 2]],
  desert:      [[.4, 0], [4.3, 1], [10.35, 2], [14.45, 4], [20.55, 5]],
  hackathon:   [[.3, 2], [4.95, 5], [11.45, 6], [16.5, 7], [22.65, 8], [28.65, 9]],
  city:        [[.45, 0], [6.5, 2], [13.1, 3], [19.45, 10]],
  observatory: [[.2, 0], [2.94, 4], [9.98, 5, 1], [14.89, 6], [20.9, 7], [23.3, 9], [25.93, 10], [31.11, 11], [35, 12]],
};

function abridge(cues, { id, start, index, duration }) {
  const source = full.cues.filter(c => c.index === index);
  const edit = excerpts[id];
  for (const [i, [at, n, sentence]] of edit.entries()) {
    const cue = source[n];
    const text = sentence == null ? cue.text : cue.text.match(/.+?[.?!](?: |$)/g)[sentence].trim();
    const end = start + (edit[i + 1]?.[0] ?? duration - .12);
    cues.push({ ...cue, text, from: start + at, end });
  }
}

function schedule(cues, paragraphs, { id, start, duration, index }) {
  const cards = paragraphs.flatMap((line, p) =>
    divide(line).map((text) => ({
      text,
      p,
      weight: spoken(text).split(' ').length + 2.2 + (/[.?!]$/.test(text) ? 1 : 0),
    })),
  );
  const marks = [[0, 1.6]];
  for (const shot of cutaways) {
    if (shot.chapter !== id) continue;
    const n = cards.findIndex(c => c.text.includes(shot.words));
    if (n <= marks.at(-1)[0]) throw new Error(`Missing or out-of-order caption for ${shot.id}`);
    marks.push([n, shot.at]);
  }
  marks.push([cards.length, duration - (id === 'observatory' ? 0 : 1.4)]);
  for (let k = 1; k < marks.length; k++) {
    const [a, from] = marks[k - 1], [b, to] = marks[k];
    const lines = cards.slice(a, b);
    const total = lines.reduce((sum, c) => sum + c.weight, 0);
    let time = start + from;
    for (const card of lines) {
      const end = card === lines.at(-1) ? start + to : time + (to - from) * card.weight / total;
      cues.push({ text: card.text, from: time, end, index, paragraph: card.p });
      time = end;
    }
  }
}

function makeTimeline(short) {
  const parts = [],
    cues = [];
  let start = 0;
  story.forEach(({ id, title, stamp, paragraphs }, i) => {
    const duration = (short ? quick : seconds)[i],
      from = distances[i],
      to = distances[i + 1];
    const chapter = { id, start, duration, index: i };
    if (short) abridge(cues, chapter);
    else schedule(cues, paragraphs, chapter);
    const ringS = chapters[i].s;
    const path = short ? shortDirections[i].map(([t, s]) => {
      if (i === 7 && s >= 1051 && s <= 1065) return [t, detour.at + (s - 1056)];
      return [t, s === [98, 174, 246, 448, 571, 718, 872, 1084, 1206, 1342][i] ? ringS : distance(s)];
    }) : directions(i, ringS);
    const anchors = [[start, from], ...path.map(([t, s]) => [start + t, s])];
    if (anchors.at(-1)[0] < start + duration) anchors.push([start + duration, to]);
    const ring = anchors.find(([, s]) => s === chapters[i].s)[0];
    const leave = anchors.findLast(([, s]) => s === chapters[i].s)[0];
    const miss = anchors.findIndex(([, s]) => s === detour.at);
    const exit = miss < 0 ? null : [anchors[miss][0], anchors.find(([t, s]) => t > anchors[miss][0] && s < detour.at)[0]];
    const edits = [];
    if (short) {
      // Move at human scale on both sides of the cut. Keep an intact town
      // and enough road for the spring arm to settle on each side.
      for (let k = 0; k + 1 < anchors.length; k++) {
        const [ta, a] = anchors[k], [tb, b] = anchors[k + 1];
        const travel = (tb - ta) * 8;
        if (b - a > travel + 4) {
          const at = (ta + tb) / 2;
          edits.push({ at, from: a + travel / 2, to: b - travel / 2 });
          anchors.splice(k + 1, 0, [at, a + travel / 2], [at, b - travel / 2]);
          k += 2;
        }
      }
    }
    // In the short film the camera goes into the hall while the car is
    // still on the approach. Start the demo in time for the missed deadline
    // and the recovery, without shortening the road or skipping its detour.
    const actionAt = short && id === 'hackathon' ? start + 10.5 : ring;
    parts.push({ id, title, stamp, index: i, from, to, start, duration, anchors, ring, actionAt, leave, exit, edits });
    start += duration;
  });
  const cuts = parts.flatMap(p => p.edits.map(e => e.at));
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
    const tangent = (b) => !Number.isFinite(b) ? m : (m * b > 0 ? (2 * m * b) / (m + b) : 0);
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
  return { parts, cues, cuts, duration: start, sample };
}
export const full = makeTimeline(false),
  short = makeTimeline(true);

// Anchor the camera to the words. Reflowing an early paragraph mustn't
// silently move the rest of the film's close-ups onto different sentences.
function moment(film, { id, chapter, words, seconds }, offset = 0) {
  const cue = film.cues.find(c => film.parts[c.index].id === chapter && c.text.includes(words));
  if (!cue) throw new Error(`Missing caption for ${id}`);
  const from = cue.from + offset;
  const part = film.parts[cue.index];
  // Come back outside in time to see the first parcel land in the car.
  const end = id === 'search' ? Math.min(cue.end, part.ring + (film === short ? 1.95 : .3))
    : seconds == null ? part.start + part.duration : Math.min(film.duration, from + seconds);
  return { id, cue, from, end, s: film.sample(from).s };
}

export const moments = cutaways.map(shot => moment(full, shot));
export const fullSearch = moments.find(m => m.id === 'search');
export const fullReactor = moments.find(m => m.id === 'reactor');
export const shortSearch = moment(short, cutaways.find(m => m.id === 'search'));
export const shortReactor = moment(short, cutaways.find(m => m.id === 'reactor'));
