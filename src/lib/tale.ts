// The story in one breath: it runs along below the drawing while the island loads, and stands at the summit once more.
import { story } from "../data/story";
import { keep } from "./keep";

const summit = story[story.length - 1], [today, next] = keep(summit.text).split(/(?<=\.) /);

/** Every sentence with the age that belongs to it. `more`: what follows after that age. */
export const tale: { id: string; text: string; stamp: string; age: string; more?: string }[] = [
  ...story.slice(1, -1).map(({ id, title, stamp, age }) => ({ id, text: `${keep(title)}.`, stamp, age })),
  { id: summit.id, text: today, stamp: summit.stamp, age: summit.age, more: next },
];
