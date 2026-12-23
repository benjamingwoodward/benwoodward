/**
 * Ben's story in the order it happened, written once.
 * The article, the popups in the world, the image sitemap and the structured data all read it from here.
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
  /** Where it was taken, if that is certain, for the measure line under the photo. */
  taken?: string;
  /** True where Ben made the picture. Only then the structured data names Ben as its creator. */
  byBen: boolean;
};

/** A number worth showing big, at most 7 characters, with the words that make it true. */
export type Fact = { value: string; label: string };
export type Link = { label: string; href: string };

export type Chapter = {
  id: ChapterId;
  /** The short name of the place, for the map and the road line. At most 14 letters. */
  place: string;
  /** The ages that count here, in years. Empty for today. */
  ages: number[];
  /** The same in words, such as "Ages 8 to 15". Empty at the start. */
  age: string;
  /** The same as short as possible, for a stamp. */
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
export const now = "Exited founder. Now GM of Coverage at Redo, leading a business line worth $750M.";
/** Where to find Ben. Instagram stays in the footer. */
export const links: Link[] = socials.filter(social => social.label !== "Instagram").map(({ label, href }) => ({ label, href }));

/** The day the words or photos last changed, for search engines. */
export const updated = "2026-12-23";

const words: Record<PhotoId, { caption: string; alt: string; taken?: string; byBen?: true }> = {
  drawing: {
    caption: "Version one, version two and a 7.5 volt battery.",
    alt: "Childhood engineering drawing by Ben Woodward in pencil on graph paper: two versions of a hand-held machine with coils, a 7.5 volt battery and a warning triangle",
    byBen: true,
  },
  warning: {
    caption: "The warning, up close.",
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
    caption: "The Redo billboard after one of the wins.",
    alt: "Redo billboard at dusk that reads AI Hackathon winners, with a portrait of Ben Woodward and the words 1st place",
  },
  "first-place": {
    caption: "First place with Medbook.",
    alt: "Ben Woodward with a thumb up, side by side with another person, in front of a screen that reads 1st place, Medbook",
  },
  reindeer: {
    caption: "With reindeer in Finland.",
    alt: "Ben Woodward standing in deep snow in Finland with three reindeer, a forest and a blue sky behind",
    taken: "Finland",
  },
  snow: {
    caption: "A snowy day with mission friends.",
    alt: "Ben Woodward and three friends one behind the other on a snowy path between birch trees in Finland",
    taken: "Finland",
  },
  tampere: {
    caption: "By the river in Tampere.",
    alt: "Ben Woodward smiling by the river in Tampere, Finland, with a tall brick chimney and autumn trees behind",
    taken: "Tampere",
    byBen: true,
  },
  temple: {
    caption: "Outside the temple in Finland.",
    alt: "Ben Woodward in a long gray coat and a tie in front of the Helsinki Finland Temple at night",
    taken: "Finland",
  },
  rollerblades: {
    caption: "On rollerblades with a mission companion.",
    alt: "Ben Woodward and a mission companion on rollerblades in white shirts, in front of a brick building with tall pines in Finland",
    taken: "Finland",
  },
  marathon: {
    caption: "After the Helsinki Marathon.",
    alt: "Ben Woodward biting a finisher’s medal after the Helsinki Marathon, in a blue race shirt with a race number",
    taken: "Helsinki",
  },
  pureflow: {
    caption: "Pureflow, which I founded and sold.",
    alt: "The Pureflow website on a laptop, offering a personalized water health report",
  },
};

const address = (name: string, type: string, width?: number) => `/photos/${name}${width ? `-${width}` : ""}.${type}`;
const sizes = (name: string, type: string, widths: number[], full: number) =>
  [...widths.map(width => `${address(name, type, width)} ${width}w`), `${address(name, type)} ${full}w`].join(", ");

const photo = (id: PhotoId): Photo => {
  const { name, width, height, widths, tone } = manifest.photos[id];
  return { id, src: address(name, "webp"), srcset: sizes(name, "webp", widths, width), width, height, tone, byBen: false, ...words[id] };
};

export const story: Chapter[] = [
  {
    id: "start",
    place: "Start",
    ages: [0],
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
    ages: [0, 18],
    age: "Ages 0 to 18",
    stamp: "0–18",
    title: "It started on graph paper",
    text: "I grew up across six countries, drawing machines I wanted to build. The warning on this one says it could severely damage your nervous system if the voltage is high enough. Then it says “prob not”.",
    photos: [photo("drawing"), photo("warning"), photo("wooden-car"), photo("welding")],
    numbers: [],
    links: [],
  },
  {
    id: "shed",
    place: "Workshop",
    ages: [8, 15],
    age: "Ages 8 to 15",
    stamp: "8–15",
    title: "Then I built the things",
    text: "Between eight and fifteen I built robotic arms, planes, seismometers and electric-car prototypes.",
    photos: [photo("robot-arm"), photo("electric-car"), photo("seismometer")],
    numbers: [],
    links: [],
  },
  {
    id: "shop",
    place: "First shop",
    ages: [15],
    age: "Age 15",
    stamp: "15",
    title: "Then I sold things",
    text: "At fifteen I started an ecommerce brand and took it to five figures.",
    photos: [],
    numbers: [],
    links: [],
  },
  {
    id: "hack",
    place: "Hackathons",
    ages: [15, 19, 22],
    age: "Ages 15, 19 and 22",
    stamp: "15, 19, 22",
    title: "Then I got fast",
    text: "Three hackathon wins, at 15, 19 and 22. One of them ended up on a Redo billboard.",
    photos: [photo("billboard"), photo("first-place")],
    numbers: [],
    links: [],
  },
  {
    id: "finland",
    place: "Finland",
    ages: [20, 22],
    age: "Ages 20 to 22",
    stamp: "20–22",
    title: "Then I went to Finland for two years",
    text: "From 20 to 22 I served as an LDS missionary in Finland. In Tampere the longest day has about 19 and a half hours of sun. The shortest has about five.",
    photos: [photo("reindeer"), photo("tampere"), photo("snow"), photo("temple"), photo("rollerblades")],
    numbers: [
      { value: "19½ h", label: "or so of sun on the longest day in Tampere" },
      { value: "5 h", label: "or so on the shortest" },
    ],
    links: [],
  },
  {
    id: "run",
    place: "Marathon",
    ages: [22],
    age: "Age 22",
    stamp: "22",
    title: "Then I ran a marathon without training",
    text: "Helsinki, three and a half hours, no training. That’s about eight minutes a mile.",
    photos: [photo("marathon")],
    numbers: [
      { value: "3½ h", label: "for the Helsinki Marathon" },
      { value: "8 min", label: "or so for every mile" },
    ],
    links: [],
  },
  {
    id: "pure",
    place: "Pureflow",
    ages: [22],
    age: "Age 22",
    stamp: "22",
    title: "Then I built a company and sold it",
    text: "Pureflow analyzed water quality and turned it into a personal health report. I founded it and sold it for six figures.",
    photos: [photo("pureflow")],
    numbers: [],
    links: [],
  },
  {
    id: "redo",
    place: "Redo",
    ages: [22],
    age: "Age 22",
    stamp: "22",
    title: "Then I joined someone else’s",
    text: "I left BYU to become GM of AI infrastructure at Redo. Merchant onboarding went from more than a week to about 20 minutes. I scaled the financial and fraud systems across merchants with more than $500M in GMV. And an AI outbound engine I built reached a $1.04M annual run-rate in under two weeks.",
    photos: [],
    numbers: [
      { value: "20 min", label: "or so to onboard a merchant, down from more than a week" },
      { value: "$500M+", label: "in GMV across the merchants whose financial and fraud systems I scaled" },
      { value: "$1.04M", label: "annual run-rate of an AI outbound engine I built, in under two weeks" },
    ],
    links: [{ label: "About Redo", href: currentRole.url }],
  },
  {
    id: "top",
    place: "Summit",
    ages: [],
    age: "Now",
    stamp: "Now",
    title: "GM of Coverage at Redo",
    text: "I’m GM of Coverage at Redo, a business line worth $750M.",
    photos: [],
    numbers: [{ value: "$750M", label: "is what the business line is worth" }],
    links,
  },
];

export const chapter = (id: ChapterId): Chapter => story.find(item => item.id === id)!;

/** Every photo on the site, in the order of the story. */
export const photos: Photo[] = story.flatMap(item => item.photos);

/** The portrait in the three shapes search engines ask for. The square one comes first and is shown on the page. */
export const portraits = manifest.portraits.map(({ name, width, height, widths }) => ({
  src: address(name, "jpg"),
  srcset: sizes(name, "jpg", widths, width),
  width,
  height,
  alt: "Portrait of Ben Woodward, smiling, by the river in Tampere, Finland",
}));
