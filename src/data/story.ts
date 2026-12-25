/**
 * Ben's story in the order it happened, written once.
 * The page, the words beside the road on the island, the image sitemap and the structured data all read it from here.
 */
import manifest from "./photos.json" with { type: "json" };
import { currentRole, socials } from "./profile.ts";

export type ChapterId = "start" | "child" | "shed" | "shop" | "hack" | "finland" | "run" | "pure" | "redo" | "top";
export type PhotoId = keyof typeof manifest.photos;

export type Photo = {
  id: PhotoId;
  /** The large version. This address stays the same forever. */
  src: string;
  /** Every size, ready for a srcset attribute. */
  srcset: string;
  width: number;
  height: number;
  /** The average color, to show while the photo loads. */
  tone: string;
  /** What can be seen, for people who cannot see it. */
  alt: string;
  caption: string;
  /** True where Ben made the picture. Only then the structured data names Ben as its creator. */
  byBen: boolean;
  /** The same without its ground, for the words of a place on the island. */
  cut?: Pick<Photo, "src" | "srcset" | "width" | "height">;
};

/** A number worth showing big, at most 7 characters, with the words that make it true. */
export type Fact = { value: string; label: string };
export type Link = { label: string; href: string };

export type Chapter = {
  id: ChapterId;
  /** The short name of the place, for the map and the road line. At most 14 letters. */
  place: string;
  /** How old Ben was, in words, such as "Ages 8 to 15". Empty at the start. */
  age: string;
  /** The same as short as possible, to stand small and raised behind the title. */
  stamp: string;
  title: string;
  text: string;
  /** The best one comes first. */
  photos: Photo[];
  numbers: Fact[];
  links: Link[];
};

export const name = "Ben Woodward";
/** What Ben does now, in one line under the name. */
export const now = "Exited founder. Now GM of Storefront at Redo, running a $1B business line.";
/** Where to find Ben. Instagram stays in the footer. */
export const links: Link[] = socials.filter(social => social.label !== "Instagram").map(({ label, href }) => ({ label, href }));

/** The day the words or photos last changed, for search engines. */
export const updated = "2026-12-25";

const words: Record<PhotoId, { caption: string; alt: string; byBen?: true }> = {
  drawing: {
    caption: "Version one, version two and a 7.5 volt battery.",
    alt: "Childhood engineering drawing by Ben Woodward in pencil on graph paper: two versions of a hand-held machine with coils, a 7.5 volt battery and a warning triangle",
    byBen: true,
  },
  warning: {
    caption: "“Could cause severe damage … if high enough voltage, prob not.”",
    alt: "Detail of a childhood drawing by Ben Woodward: a pencil warning triangle above handwriting that reads could cause severe damage to circulatory system and nervous system if high enough voltage, prob not",
    byBen: true,
  },
  "wooden-car": {
    caption: "In a wooden car I was building.",
    alt: "Ben Woodward as a kid, sitting in the wooden frame of a homemade car on a patio with both hands on an imaginary steering wheel",
  },
  welding: {
    caption: "Learning to weld.",
    alt: "Sparks flying from a short metal pipe on a tree stump, seen past a welding mask, while Ben Woodward learns to weld",
  },
  "robot-arm": {
    caption: "A robot arm I built from blue pipe and hobby servos.",
    alt: "Robot arm built by Ben Woodward from blue pipe, black servos and a white claw, standing on a wooden table",
    byBen: true,
  },
  seismometer: {
    caption: "A seismometer I made at home.",
    alt: "Homemade seismometer by Ben Woodward: a small screen, circuit boards and colored wires in a clear plastic case",
    byBen: true,
  },
  "electric-car": {
    caption: "An electric car prototype with a camera that turns.",
    alt: "Electric car prototype by Ben Woodward: a small chassis on four wheels with a camera on a servo mount",
    byBen: true,
  },
  billboard: {
    caption: "First place at an AI hackathon.",
    alt: "Redo billboard at dusk that reads AI Hackathon winners, with a portrait of Ben Woodward and the words 1st place",
  },
  "first-place": {
    caption: "First place with our prototype, Medbook.",
    alt: "Ben Woodward with a thumb up, side by side with another person, in front of a screen that reads 1st place, Medbook",
  },
  reindeer: {
    caption: "With reindeer in Finland.",
    alt: "Ben Woodward standing in deep snow in Finland with three reindeer, a forest and a blue sky behind",
  },
  snow: {
    caption: "A snowy day with mission friends.",
    alt: "Ben Woodward and three friends one behind the other on a snowy path between birch trees in Finland",
  },
  tampere: {
    caption: "By the river in Tampere.",
    alt: "Ben Woodward smiling by the river in Tampere, Finland, with a tall brick chimney and autumn trees behind",
    byBen: true,
  },
  temple: {
    caption: "Outside the temple in Finland.",
    alt: "Ben Woodward in a long gray coat and a tie in front of the Helsinki Finland Temple at night",
  },
  rollerblades: {
    caption: "On rollerblades with a mission companion.",
    alt: "Ben Woodward and a mission companion on rollerblades in white shirts, in front of a brick building with tall pines in Finland",
  },
  marathon: {
    caption: "After the Helsinki Marathon.",
    alt: "Ben Woodward biting a finisher’s medal after the Helsinki Marathon, in a blue race shirt with a race number",
  },
  pureflow: {
    caption: "Pureflow, which I founded and sold.",
    alt: "The Pureflow website on a laptop, offering a personalized water health report",
  },
};

const address = (name: string, type: string, width?: number) => `/photos/${name}${width ? `-${width}` : ""}.${type}`;
const sizes = (name: string, type: string, widths: number[], full: number) =>
  [...widths.map(width => `${address(name, type, width)} ${width}w`), `${address(name, type)} ${full}w`].join(", ");

type File = { name: string; width: number; height: number; widths: number[] };
const files = ({ name, width, height, widths }: File) => ({ src: address(name, "webp"), srcset: sizes(name, "webp", widths, width), width, height });
const cutouts: Partial<Record<PhotoId, File>> = manifest.cutouts;

const photo = (id: PhotoId): Photo => {
  const cut = cutouts[id];
  return { id, ...files(manifest.photos[id]), tone: manifest.photos[id].tone, byBen: false, ...words[id], ...(cut && { cut: files(cut) }) };
};

export const story: Chapter[] = [
  {
    id: "start",
    place: "Start",
    age: "",
    stamp: "0",
    title: name,
    text: now,
    photos: [],
    numbers: [],
    links: [],
  },
  {
    id: "child",
    place: "Graph paper",
    age: "Ages 0 to 18",
    stamp: "0–18",
    title: "It started on graph paper",
    text: "I grew up across six countries, already designing machines: engineering plans on graph paper, down to the voltages and the safety warnings. Then paper wasn’t enough. I built cars out of wood and learned to weld.",
    photos: [photo("drawing"), photo("warning"), photo("wooden-car"), photo("welding")],
    numbers: [],
    links: [],
  },
  {
    id: "shed",
    place: "Workshop",
    age: "Ages 8 to 15",
    stamp: "8–15",
    title: "Then I built robots",
    text: "At eight I started building the machines for real. By fifteen I had designed and built robotic arms, planes, seismometers and electric car prototypes, all before I was old enough to drive.",
    photos: [photo("robot-arm"), photo("electric-car"), photo("seismometer")],
    numbers: [],
    links: [],
  },
  {
    id: "shop",
    place: "First shop",
    age: "Age 15",
    stamp: "15",
    title: "Then I started my first business",
    text: "At fifteen I went from building machines to building a business. I founded an ecommerce brand and grew it to five figures.",
    photos: [],
    numbers: [],
    links: [],
  },
  {
    id: "hack",
    place: "Hackathons",
    age: "Ages 15, 19 and 22",
    stamp: "15, 19, 22",
    title: "Then I won three hackathons",
    text: "I won my first one at fifteen, the second at nineteen and the third at twenty-two. The race was the same every time: build a prototype before the deadline, then get up and win over the judges.",
    photos: [photo("billboard"), photo("first-place")],
    numbers: [],
    links: [],
  },
  {
    id: "finland",
    place: "Finland",
    age: "Ages 20 to 22",
    stamp: "20–22",
    title: "Then I moved to Finland",
    text: "At twenty I gave two years of my life to Finland, where I served as an LDS missionary through summers that hardly got dark and winters with only a few hours of sun.",
    photos: [photo("reindeer"), photo("tampere"), photo("snow"), photo("temple"), photo("rollerblades")],
    numbers: [
      { value: "19½ h", label: "of sun in Tampere around midsummer" },
      { value: "5 h", label: "of sun there around Christmas" },
    ],
    links: [],
  },
  {
    id: "run",
    place: "Marathon",
    age: "Age 22",
    stamp: "22",
    title: "Then I got into endurance sports",
    text: "It began with the Helsinki Marathon, which I ran at twenty-two in three and a half hours, without any training. Now I’m training for an Ironman, where a marathon is just the last leg.",
    photos: [photo("marathon")],
    numbers: [
      { value: "2.4 mi", label: "of swimming" },
      { value: "112 mi", label: "on the bike" },
      { value: "26.2 mi", label: "of running" },
    ],
    links: [],
  },
  {
    id: "pure",
    place: "Pureflow",
    age: "Age 22",
    stamp: "22",
    title: "Then I built a company and sold it",
    text: "I founded Pureflow, which analyzed the quality of your water and turned the results into a personal health report. At twenty-two I sold it for six figures.",
    photos: [photo("pureflow")],
    numbers: [],
    links: [],
  },
  {
    id: "redo",
    place: "Redo",
    age: "Age 22",
    stamp: "22",
    title: "Then I became a GM at Redo",
    text: "I was still twenty-two when I left BYU to become GM of AI infrastructure at Redo. Onboarding a merchant took more than a week, so I rebuilt it as an automated pipeline that does it in about 20 minutes. I scaled the financial and fraud systems for merchants with more than $500M in combined sales. And I built an autonomous AI sales engine that hit a pace of $1.04M a year in under two weeks.",
    photos: [],
    numbers: [
      { value: "20 min", label: "or so to onboard a merchant, down from more than a week" },
      { value: "$500M+", label: "in combined sales of the merchants whose financial and fraud systems I scaled" },
      { value: "$1.04M", label: "a year is the pace my autonomous AI sales engine hit in under two weeks" },
    ],
    links: [{ label: "About Redo", href: currentRole.url }],
  },
  {
    id: "top",
    place: "Summit",
    age: "Now",
    stamp: "Now",
    title: "I run a $1B business line",
    // its last sentence is the last one everywhere: on the first screen, at the summit and on the page
    text: "At fifteen I grew my first business to five figures. Today I’m GM of Storefront at Redo, running a $1B business line.",
    photos: [],
    numbers: [{ value: "$1B", label: "is the business line that I run" }],
    links,
  },
];

/** Every photo on the site, in the order of the story. On the island all of them are shown. */
export const photos: Photo[] = story.flatMap(item => item.photos);
/** The photos of a chapter that stand there on the page too. The one by the river is the portrait at the top, and no photo comes twice. */
export const onPage = (photos: Photo[]) => photos.filter(({ id }) => id !== "tampere");

/** The portrait in the three shapes search engines ask for, cut from the photo by the river. The square one hangs on the island, the wide one opens the page. */
export const portraits = manifest.portraits.map(({ name, width, height, widths }) => ({
  src: address(name, "jpg"),
  srcset: sizes(name, "jpg", widths, width),
  width,
  height,
  alt: "Portrait of Ben Woodward, smiling, by the river in Tampere, Finland",
  caption: words.tampere.caption,
}));
