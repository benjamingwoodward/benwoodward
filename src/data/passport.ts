/**
 * The passport: its pages, and where every stamp is pressed on them. The stamps themselves are in stamps.json and finds.ts, who has which of them knows src/world/passport.js,
 * and src/world/ui/passport.js makes the pages.
 */
import type { ChapterId } from "./chapters";
import type { FindId } from "./finds";

/** The middle of a stamp on its page and how wide it is, on a sheet of 600 x 560 for wide windows, and of 342 x 470 for upright ones. */
export type Spot = { wide: [number, number, number]; tall: [number, number, number] };
export interface Leaf {
  id: string;
  /** What stands small above the line. */
  title: string;
  /** The question of this part of the story. A second page has none. */
  question?: string;
  stamps: Partial<Record<ChapterId | FindId, Spot>>;
}

const spot = (wide: Spot["wide"], tall: Spot["tall"]): Spot => ({ wide, tall });

/** The three acts of the story. The second and the third have two pages each. */
export const leaves: Leaf[] = [
  {
    id: "one", title: "I. Curiosity", question: "How does the world work?",
    stamps: {
      harbor: spot([132, 128, 236], [92, 96, 178]), maproom: spot([66, 336, 104], [274, 62, 88]),
      workshop: spot([438, 150, 256], [246, 206, 178]), garage: spot([530, 346, 104], [288, 352, 88]),
      market: spot([286, 436, 284], [112, 344, 204]),
    },
  },
  {
    id: "two", title: "II. Possibility", question: "What am I capable of?",
    stamps: {
      arctic: spot([128, 126, 240], [94, 96, 180]), chapel: spot([74, 330, 84], [292, 50, 60]),
      mountains: spot([428, 214, 274], [224, 232, 212]), skilift: spot([222, 444, 104], [58, 306, 88]), expedition: spot([440, 456, 104], [196, 404, 88]),
    },
  },
  {
    id: "three", title: "II. Possibility",
    stamps: {
      crossroads: spot([166, 104, 304], [130, 80, 232]), notebook: spot([404, 60, 104], [300, 62, 88]),
      hackathon: spot([474, 268, 210], [252, 236, 152]),
      desert: spot([168, 334, 232], [90, 266, 170]), warehouse: spot([330, 470, 104], [220, 404, 88]),
    },
  },
  {
    id: "four", title: "III. Purpose", question: "What is worth building?",
    stamps: { city: spot([196, 150, 308], [156, 112, 242]), laboratory: spot([430, 330, 104], [252, 290, 82]) },
  },
  {
    id: "five", title: "III. Purpose",
    stamps: {
      observatory: spot([150, 140, 244], [104, 108, 190]), telescope: spot([400, 86, 104], [276, 72, 88]), bookshelf: spot([486, 270, 104], [262, 236, 88]),
      campfire: spot([104, 372, 88], [66, 310, 64]), bridge: spot([330, 430, 96], [172, 384, 68]),
    },
  },
];

/** What can be noted in pencil under the remarks: only what the visitor has really done. The last ones happened on the island as it was before. */
export const notes = {
  swim: "Took the car into the sea. It still runs.",
  hop: "Left the ground, briefly.",
  horn: "Said hello with the horn.",
  passenger: "Let the car do some of the driving.",
  laps: "Ran a few laps, and stopped at a reasonable number.",
  ice: "Came out of the river as an ice cube.",
  apart: "Took the car apart. One screw left over.",
  boat: "Was rescued by a paper boat.",
  parcel: "Delivered a parcel.",
  arm: "Came too close to a robot.",
  bike: "Was overtaken by a bicycle.",
  lightning: "Met the engine in person.",
} as const;
export type NoteId = keyof typeof notes;
