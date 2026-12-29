// Words that belong together stay on one line: no title ends with a single short word, and no number stands apart from what it counts.
const TOGETHER = [
  "on graph paper", "six countries", "by nineteen", "by fifteen", "thorium reactor", "to Finland", "Arctic Circle", "half mile", "52 times", "deferred both", "door to door", "by phone", "an AI agent", "third hackathon", "for you",
  "$1B business line", "$1M annual run rate", "20 minutes", "of AI", "five figures", "six figures", "two weeks", "last leg", "to weld", "joined Redo", "at Redo", "with it",
];

const bound = (words: string) => words.replaceAll(" ", "\u00a0");
export const keep = (text: string) => TOGETHER.reduce((all, words) => all.replaceAll(words, bound(words)), text).replace(/\bI (?=\w)/g, "I\u00a0");
