// The story in one breath: it runs along below the drawing while the island loads. It ends with what Ben does today.
import { story } from "../data/story";
import { keep } from "./keep";

/** Every chapter in one sentence. No line begins or ends with a single short word. */
export const tale: { id: string; text: string }[] = story.map(({ id, short }) => ({ id, text: keep(short) }));
