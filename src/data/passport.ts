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
  /** What stands small at the top. */
  title: string;
  /** The name of this part of the story, large below it. A second page has none. */
  name?: string;
  stamps: Partial<Record<ChapterId | FindId, Spot>>;
}

const spot = (wide: Spot["wide"], tall: Spot["tall"]): Spot => ({ wide, tall });

/** The three parts of the story, see `acts` in story.ts. The second and the third have two pages each. */
export const leaves: Leaf[] = [
  {
    id: "one", title: "I. Ages 0 to 19", name: "Growing up",
    stamps: {
      harbor: spot([132, 128, 236], [89, 95, 165]), maproom: spot([66, 336, 104], [270, 62, 88]),
      workshop: spot([438, 150, 256], [245, 211, 164]), garage: spot([530, 346, 104], [285, 365, 88]),
      market: spot([286, 436, 284], [111, 354, 204]),
    },
  },
  {
    id: "two", title: "II. Ages 19 to 22", name: "Starting out",
    stamps: {
      arctic: spot([128, 126, 240], [94, 96, 180]), chapel: spot([74, 330, 84], [292, 50, 60]),
      mountains: spot([428, 214, 274], [224, 232, 212]), skilift: spot([222, 444, 104], [58, 306, 88]), expedition: spot([440, 456, 104], [196, 404, 88]),
    },
  },
  {
    id: "three", title: "II. Starting out",
    stamps: {
      crossroads: spot([166, 104, 304], [121, 80, 218]), notebook: spot([404, 78, 104], [291, 63, 82]),
      hackathon: spot([474, 284, 210], [261, 250, 136]),
      desert: spot([158, 347, 232], [86, 279, 154]), warehouse: spot([330, 470, 104], [211, 408, 82]),
    },
  },
  {
    id: "four", title: "III. Age 22 to today", name: "Now",
    stamps: { city: spot([196, 150, 308], [156, 112, 242]), laboratory: spot([430, 330, 104], [252, 290, 82]) },
  },
  {
    id: "five", title: "III. Now",
    stamps: {
      observatory: spot([150, 140, 244], [104, 108, 190]), telescope: spot([400, 86, 104], [276, 72, 88]), bookshelf: spot([486, 270, 104], [262, 236, 88]),
      campfire: spot([104, 372, 88], [66, 310, 64]), bridge: spot([330, 430, 96], [172, 384, 68]),
    },
  },
];
