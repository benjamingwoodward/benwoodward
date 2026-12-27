// What can happen to somebody on the island besides the story: one line in pencil each, on the page of that chapter in the passport (src/world/passport.js). They tell what the visitor has done, so
// they are in the past, and say no more than that. The owner's page about the visits knows them as well (src/visitors).
import type { ChapterId } from "./chapters";

export interface Note {
  id: string;
  /** The chapter of the island where it happens, or null: wherever there is water. */
  chapter: ChapterId | null;
  /** At most 52 characters. */
  words: string;
}

export const notes: Note[] = [
  { id: "arm", chapter: "workshop", words: "Was picked up by a drawing." },
  { id: "lightning", chapter: "workshop", words: "Tested the warning about high voltage." },
  { id: "apart", chapter: "workshop", words: "Has one screw left over." },
  { id: "rub", chapter: "workshop", words: "Rubbed out a piece of the island. It came back." },
  { id: "parcel", chapter: "market", words: "Took a parcel to the other end of the island." },
  { id: "bike", chapter: "mountains", words: "Lost to a bicycle, by half a wheel." },
  { id: "jump", chapter: "crossroads", words: "Went off the cliff on purpose." },
  { id: "boat", chapter: null, words: "Came home in a paper boat." },
  { id: "ice", chapter: null, words: "Came out of the sea as an ice cube." },
];

/** Their words by their names. */
export const NOTES: Record<string, string> = Object.fromEntries(notes.map(({ id, words }) => [id, words]));
