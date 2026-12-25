// Words that belong together stay on one line: no title ends with a single short word, and no number stands apart from what it counts.
const TOGETHER = [
  "Then I built", "Then I started", "Then I won", "Then I moved", "Then I got", "Then I became", "on graph paper", "first business", "three hackathons", "to Finland", "endurance sports", "a company", "and sold it",
  "a GM", "at Redo", "$1B business line", "20 minutes", "of AI", "five figures", "six figures", "two weeks", "last leg", "to weld", "isn’t built", "hours of sun", "hardly got dark",
];
/** Beside the car the titles are set in lines. Each of these begins a new one. */
const LINES = / (?=on graph|my first|three hackathons|to Finland|endurance|a company|and sold|a GM)/;

const bound = (words: string) => words.replaceAll(" ", "\u00a0");
export const keep = (text: string) => TOGETHER.reduce((all, words) => all.replaceAll(words, bound(words)), text).replace(/\bI (?=\w)/g, "I\u00a0");
export const linesOfTitle = (title: string) => title.split(LINES).map(keep);
