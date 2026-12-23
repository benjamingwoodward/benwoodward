// The numbers of a chapter: some stand in its text, the others below it.
import type { Chapter } from "../data/story";

const escaped = (text: string) => text.replace(/[$.]/g, "\\$&");
/** A number the way the text says it: "20 min" is "about 20 minutes" there, and "$500M+" is "$500M". */
const spoken = (value: string) => {
  const [figure, unit] = value.replace("+", "").split(" ");
  return new RegExp(`(?:about )?${escaped(figure)}${unit ? ` ${unit}\\w*` : ""}(?![\\d.]*\\d)`);
};

/** The numbers that are not in the text. */
export const otherNumbers = ({ text, numbers }: Chapter) => numbers.filter(({ value }) => !spoken(value).test(text));

/** The text in lines, each with the number that it is about. Without numbers in the text all of it is one line, else every sentence is one. */
export const linesOf = (chapter: Chapter): { value?: string; text: string }[] => {
  const { text, numbers } = chapter, others = otherNumbers(chapter), inside = numbers.filter(number => !others.includes(number));
  if (!inside.length) return [{ text }];
  return text.match(/[^.]+(?:\.\d+[^.]*)*\./g)!.map(sentence => ({ value: inside.find(({ value }) => spoken(value).test(sentence))?.value, text: sentence.trim() }));
};
