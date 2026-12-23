// The story in one breath: it runs along below the drawing while the island loads, and stands at the summit once more.
import { story } from "../data/story";
import { keep } from "./keep";

const summit = story[story.length - 1];
/** No line ends with the first word of a sentence, and the last one holds more than one word. */
const today = keep(summit.text).replace(/(?<=(^|\. )\S+) | (?=\S+$)/g, "\u00a0");

/** Every sentence with the age that belongs to it. The last one begins with "Today" and needs none. */
export const tale: { id: string; text: string; stamp?: string; age?: string }[] = [
  ...story.slice(1, -1).map(({ id, title, stamp, age }) => ({ id, text: `${keep(title)}.`, stamp, age })),
  { id: summit.id, text: today },
];
