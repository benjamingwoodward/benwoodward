// Looking closer: what lies on the page of paper that opens at a place. For each page the photo, or the drawing where there is no photo, and which sentences of the chapter stand beside it.
// Here are no new words: a sentence is named by the way it begins, and all of it is in story.ts. If one of them changes there, the build stops and says so. The style: world/ui/closer.css.
import sizes from "./plates.json" with { type: "json" };
import { type Chapter, type ChapterId, type Fact, type Link, type Photo, type PhotoId, story } from "./story.ts";

/** What the drawings show, for people who cannot see them. They are made by scripts/draw-plates.mjs, and so are their sizes. */
const drawings = {
  homes: "Six small drawings: London with its clock tower, Florida with a rocket, the towers of Shanghai, Vancouver by the water, Santiago on its hill, and houses in Draper below a glider",
  shanghai: "Drawing of Shanghai: tall towers, a pagoda, and old houses beside them",
  backpack: "Drawing of a school backpack as large as a shop, with a counter, two customers and a vending machine full of candy",
  depot: "Drawing of a kid’s house with a slide, from which boxes go down to a depot with two vans",
  track: "Drawing of a small round track, with a pencil and a sheet of tally marks in its middle",
  street: "Drawing of a street with two rows of the same houses",
  garage: "Drawing of a house with a wide garage",
  phone: "Drawing of a phone booth",
  city: "Drawing of a small city: a warehouse, a shop, offices, and a covered bridge between them",
  hall: "Drawing of a low hall with seven bays and a clock at its end",
  towers: "Drawing of three narrow office buildings side by side",
  shop: "Drawing of a shop with eight small shops in its window, and the word Storefront above it",
};
export type Plate = keyof typeof drawings;
/** w, h: how large a drawing is, in pixels of a laptop. */
export const plates = Object.fromEntries(Object.entries(drawings).map(([name, alt]) => { const [w, h] = sizes[name as Plate]; return [name, { w, h, alt }]; })) as Record<Plate, { w: number; h: number; alt: string }>;

export type Page = {
  photo?: Photo;
  plate?: Plate;
  /** Lines that are written by hand, and one of them is crossed out in pencil, with a word beside it. */
  list?: { lines: string[]; crossed: number; word: string };
  /** Small, below the picture. */
  caption?: string;
  /** One or a few sentences of the story. Without them the caption stands in their place. */
  says: string;
  numbers: Fact[];
  links: Link[];
};
export type Closer = { chapter: Chapter; pages: Page[] };

type Plan = { photo?: PhotoId; plate?: Plate; list?: string[]; caption?: string; says?: string[]; numbers?: number[]; links?: true };
const plan: Partial<Record<ChapterId, Plan[]>> = {
  harbor: [
    { plate: "homes", caption: "London, Florida, Shanghai, Vancouver, Santiago, Draper. And at nineteen, Finland.", says: ["I was born"] },
    { plate: "shanghai", says: ["Some of my favorite", "I spent much", "I’ve been curious"] },
  ],
  workshop: [
    { photo: "drawing", says: ["Before I knew", "Cars, machines", "Complete with"] },
    { photo: "warning" },
    { photo: "wooden-car", says: ["Eventually, paper"] },
    { photo: "welding" },
    { photo: "robot-arm", says: ["By fifteen"] },
    { photo: "electric-car" },
    { photo: "seismometer", says: ["Most of my childhood"] },
  ],
  market: [
    { plate: "backpack", says: ["My first business", "Gummies", "Limited", "Excellent"] },
    { plate: "depot", says: ["At fifteen", "Building something", "Discovering"] },
  ],
  arctic: [
    { photo: "reindeer", says: ["At nineteen", "I expected", "I got Finland"] },
    { photo: "snow", says: ["I learned Finnish"] },
    { photo: "tampere", numbers: [0, 1] },
    { photo: "rollerblades", says: ["I went to Finland"] },
    { photo: "temple", says: ["I came home"] },
  ],
  mountains: [
    { plate: "track", says: ["I wanted to know", "So I ran", "I found", "It was a spectacularly", "It also changed"] },
    { photo: "marathon", says: ["Another time", "Now I’m training"], numbers: [0, 1, 2] },
  ],
  crossroads: [
    { list: ["Study finance", "Work in investment", "Break into", "Eventually invest"], says: ["When I came home", "It was working", "I had internships", "I deferred both", "I was far more"] },
    { photo: "pureflow", says: ["I’d already started", "Building it", "Selling it"] },
  ],
  desert: [
    { plate: "street", says: ["So I went to Texas", "There are easier", "I wanted the one", "I already knew", "Finland had taken"] },
    { plate: "garage", says: ["After a while", "So I built"], numbers: [0] },
    { plate: "phone", says: ["If AI could sell", "I went back", "That became Valum"] },
  ],
  hackathon: [
    { photo: "first-place", says: ["I built MedBook", "Minutes before", "I could have", "I tried again", "I presented last", "I won"] },
    { photo: "billboard", says: ["The prize included", "I followed up"] },
  ],
  city: [
    { plate: "city", says: ["At twenty-two", "I wanted to learn"] },
    { plate: "hall", says: ["I started with", "Then onboarding", "I kept asking"], numbers: [0] },
    { plate: "towers", numbers: [1] },
    { plate: "shop", says: ["Today, I’m GM"], links: true },
  ],
  // at the observatory the drive ends, with words of its own
};

const sentences = (text: string) => text.match(/\S.*?[.?!](?=\s|$)/g) ?? [];

/** What can be seen at a chapter, page for page. */
export function closerAt(id: ChapterId): Closer | null {
  const chapter = story.find(chapter => chapter.id === id), planned = plan[id], all = sentences(chapter?.paragraphs.join(" ") ?? "");
  if (!chapter || !planned) return null;
  const others = chapter.photos.filter(({ id }) => !planned.some(({ photo }) => photo === id)).map(({ id }): Plan => ({ photo: id }));          // a new photo gets a page of its own
  const find = (begins: string) => all.find(one => one.startsWith(begins)) ?? fail(`no sentence of "${id}" begins with "${begins}"`);
  return {
    chapter,
    pages: [...planned, ...others].map(({ photo, plate, list, caption, says = [], numbers = [], links }) => {
      const picture = photo && (chapter.photos.find(one => one.id === photo) ?? fail(`"${id}" has no photo "${photo}"`)), words = says.map(find).join(" ");
      return {
        photo: picture, plate, list: list && { lines: list.map(find), crossed: 1, word: "Deferred." },
        caption: words || numbers.length ? caption ?? picture?.caption : undefined, says: words || (numbers.length ? "" : picture?.caption ?? ""),
        numbers: numbers.map(i => chapter.numbers[i] ?? fail(`"${id}" has no number ${i}`)), links: links ? chapter.links : [],
      };
    }),
  };
}
function fail(why: string): never { throw new Error(`data/closer.ts: ${why}`); }

/** Three places off the road show something as well. from: the first page of their chapter that belongs there. */
const off: Record<string, { of: ChapterId; from: number }> = { maproom: { of: "harbor", from: 0 }, garage: { of: "workshop", from: 2 }, chapel: { of: "arctic", from: 4 } };

/** id: a chapter or a place off the road, as in finds.ts. null: there is nothing to look at. */
export function closer(id: string): Closer | null {
  const { of, from } = off[id] ?? { of: id as ChapterId, from: 0 }, all = closerAt(of);
  return all && { ...all, pages: all.pages.slice(from) };
}
/** Everything that somebody can look closer at. */
export const looks = [...Object.keys(plan), ...Object.keys(off)];
