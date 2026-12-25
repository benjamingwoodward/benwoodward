// The story in one breath: it runs along below the drawing while the island loads, and stands at the summit once more. It ends with what Ben does today.
import { story } from "../data/story";
import { keep } from "./keep";

const summit = story[story.length - 1];
/** The last sentence of the last chapter. No line ends with its first word, and the last line holds more than one. */
const today = keep(summit.text.split(/(?<=\.) /).at(-1)!).replace(/(?<=^\S+) | (?=\S+$)/g, "\u00a0");

/** Every sentence with the age that belongs to it. The last one begins with "Today" and needs none. */
export const tale: { id: string; text: string; stamp?: string; age?: string }[] = [
  ...story.slice(1, -1).map(({ id, title, stamp, age }) => ({ id, text: `${keep(title)}.`, stamp, age })),
  { id: summit.id, text: today },
];
