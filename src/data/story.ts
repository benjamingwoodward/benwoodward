/**
 * Ben's story in the order it happened, written once.
 * The page, the map, the image sitemap and the structured data read it from here. The sentences beside the road on the island are in chapters.ts, and so are the names of the chapters.
 */
import { chapters } from "./chapters.ts";
import manifest from "./photos.json" with { type: "json" };
import { currentRole, socials } from "./profile.ts";

export type ChapterId = "harbor" | "workshop" | "market" | "arctic" | "mountains" | "crossroads" | "desert" | "hackathon" | "city" | "observatory";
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
  /** True where Ben can be seen in it. Search engines get to know these first. */
  ofBen: boolean;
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
  /** How old Ben was, in words, such as "Ages 6 to 15". */
  age: string;
  /** When it was, as short as possible, to stand small beside the title. */
  stamp: string;
  title: string;
  /** All of it in one sentence. */
  short: string;
  paragraphs: string[];
  /** The best one comes first. */
  photos: Photo[];
  numbers: Fact[];
  links: Link[];
};

export const name = "Ben Woodward";
/** The first words of the page: how it began, and what is left of it. */
export const first = ["I grew up drawing things on graph paper.", "I’ve been learning how to build them ever since."];
/** What Ben does now, in one line under the name. */
export const now = "Exited founder. Now GM of Storefront at Redo, running a $1B business line.";
/** Where to find Ben. Instagram stays in the footer. */
export const links: Link[] = socials.filter(social => social.label !== "Instagram").map(({ label, href }) => ({ label, href }));

/** The day the words or photos last changed, for search engines. */
export const updated = "2026-12-27";

const words: Record<PhotoId, { caption: string; alt: string; byBen?: true; ofBen?: true }> = {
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
    ofBen: true,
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
    ofBen: true,
  },
  "first-place": {
    caption: "First place with my prototype, MedBook.",
    alt: "Ben Woodward with a thumb up, side by side with another person, in front of a screen that reads 1st place, Medbook",
    ofBen: true,
  },
  reindeer: {
    caption: "With reindeer in Finland.",
    alt: "Ben Woodward standing in deep snow in Finland with three reindeer, a forest and a blue sky behind",
    ofBen: true,
  },
  snow: {
    caption: "A snowy day with mission friends.",
    alt: "Ben Woodward and three friends one behind the other on a snowy path between birch trees in Finland",
    ofBen: true,
  },
  tampere: {
    caption: "By the river in Tampere.",
    alt: "Ben Woodward smiling by the river in Tampere, Finland, with a tall brick chimney and autumn trees behind",
    byBen: true,
    ofBen: true,
  },
  temple: {
    caption: "Outside the temple in Finland.",
    alt: "Ben Woodward in a long gray coat and a tie in front of the Helsinki Finland Temple at night",
    ofBen: true,
  },
  rollerblades: {
    caption: "On rollerblades with a mission companion.",
    alt: "Ben Woodward and a mission companion on rollerblades in white shirts, in front of a brick building with tall pines in Finland",
    ofBen: true,
  },
  marathon: {
    caption: "After a race in Helsinki.",
    alt: "Ben Woodward biting a finisher’s medal after a race in Helsinki, in a blue race shirt with a race number",
    ofBen: true,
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
  return { id, ...files(manifest.photos[id]), tone: manifest.photos[id].tone, byBen: false, ofBen: false, ...words[id], ...(cut && { cut: files(cut) }) };
};

type Told = { short: string; paragraphs: string[]; photos?: PhotoId[]; numbers?: Fact[]; links?: Link[] };
const told: Record<ChapterId, Told> = {
  harbor: {
    short: "I was born in London and had lived in six countries by nineteen.",
    paragraphs: [
      "I was born in London and had lived in six countries by nineteen. Some of my favorite memories involve buying dollar movies in Shanghai, hiking through Patagonia, and trying to make sense of how differently people lived around the world.",
      "I spent much of my childhood feeling like a permanent tourist. I’ve been curious about almost everything ever since.",
    ],
  },
  workshop: {
    short: "I drew machines on graph paper, and by fifteen I’d built robotic arms, planes and electric car prototypes.",
    paragraphs: [
      "Before I knew how to build anything, I drew everything. Cars, machines, electrical systems. Complete with operating instructions, voltage requirements and occasionally questionable safety warnings.",
      "Eventually, paper wasn’t enough. By fifteen, I’d built robotic arms, planes, electric car prototypes and a homemade seismometer.",
      "Most of my childhood was spent trying to close the distance between something I could imagine and something I could make.",
    ],
    photos: ["drawing", "warning", "wooden-car", "welding", "robot-arm", "electric-car", "seismometer"],
  },
  market: {
    short: "At fifteen, I started an e-commerce company and grew it to five figures.",
    paragraphs: [
      "My first business operated out of an elementary school backpack. Gummies. Limited inventory. Excellent distribution.",
      "At fifteen, I started an e-commerce company and grew it to five figures. Building something was fun. Discovering that strangers found it valuable enough to pay for was considerably more interesting.",
      "Around the same time, I discovered hackathons. A room full of people, an unreasonable deadline and an excuse to build something from scratch. I was hooked.",
    ],
  },
  arctic: {
    short: "At nineteen, I gave two years to Finland, part of it on the Arctic Circle.",
    paragraphs: [
      "At nineteen, I gave two years to serve as a missionary. I expected South America. I got Finland.",
      "I learned Finnish, lived on the Arctic Circle and spent thousands of hours talking to strangers who generally preferred not to talk to strangers.",
      "I went to Finland believing I could accomplish almost anything if I worked hard enough. I came home with a much greater appreciation for humility, patience, faith and the things outside my control.",
    ],
    photos: ["reindeer", "tampere", "snow", "temple", "rollerblades"],
    numbers: [
      { value: "19½ h", label: "of sun in Tampere around midsummer" },
      { value: "5 h", label: "of sun there around Christmas" },
    ],
  },
  mountains: {
    short: "I ran a marathon without training, 52 times around the same half mile.",
    paragraphs: [
      "I’ve always been curious about how much of a person’s limit is real and how much of it is negotiated. I wanted to know where my limit was.",
      "So I ran a marathon without training. I found a half-mile loop and ran around it 52 times. It was a spectacularly inefficient way to see half a mile. It also changed my understanding of what I was capable of.",
      "Another time I ran a race in Helsinki, with other people and a finish line. Now I’m training for an Ironman, where a marathon is just the last leg.",
    ],
    photos: ["marathon"],
    numbers: [
      { value: "2.4 mi", label: "of swimming" },
      { value: "112 mi", label: "on the bike" },
      { value: "26.2 mi", label: "of running" },
    ],
  },
  crossroads: {
    short: "I had internships lined up in private equity and investment banking, and deferred both.",
    paragraphs: [
      "When I came home from Finland, I had a plan. Study finance at BYU. Work in investment banking. Break into venture capital. Eventually invest in extraordinary technology companies.",
      "I spent my mornings studying businesses, my afternoons applying for internships and most of my evenings trying to start one. It was working. I had internships lined up in private equity and investment banking.",
      "I deferred both. I was far more interested in building the companies than analyzing them.",
      "I’d already started one, Pureflow, which turned the quality of your water into a personal health report. Building it was the part I knew. Selling it was the part I wanted to get better at.",
    ],
    photos: ["pureflow"],
  },
  desert: {
    short: "I went to Texas to learn how to sell, door to door, and built an AI agent that could do it by phone.",
    paragraphs: [
      "So I went to Texas to sell pest control, door to door. There are easier ways to learn how to sell. I wanted the one where nobody is waiting for you. I already knew how to knock. Finland had taken care of that.",
      "After a while I saw that a good sale has steps: explain, answer the objections, follow up, close. So I built an AI agent that could take those steps over the phone. In under two weeks, I scaled it to a $1.04M annual run rate.",
      "If AI could sell pest control, what else could it do? I went back to Utah to find out. That became Valum, an AI voice for businesses.",
    ],
    numbers: [{ value: "$1.04M", label: "annual run rate, in under two weeks" }],
  },
  hackathon: {
    short: "I built an AI agent that books medical appointments, and won my third hackathon with it.",
    paragraphs: [
      "A billboard for an AI hackathon. Exactly what I’d come back for. I built MedBook, an AI agent that calls medical offices, finds the earliest appointment and keeps the next ones in order.",
      "Minutes before the deadline, the entire thing stopped working. I could have packed up and gone home. I tried again.",
      "I presented last. I won. The prize included a meeting with the CEO of Redo. I followed up with a proposal.",
    ],
    photos: ["billboard", "first-place"],
  },
  city: {
    short: "At twenty-two, I sold Pureflow, my first software company, and joined Redo.",
    paragraphs: [
      "By then I had a 4.0 at BYU, internships waiting in banking and venture capital, and a full-time offer from a cybersecurity startup. At twenty-two, I sold Pureflow, my first software company, for six figures, and left the rest for Redo.",
      "I wanted to learn what it took to build a technology company from the inside. I started with AI infrastructure. Then onboarding, acquisition, attribution, payments, fraud and product development. I kept asking for bigger problems.",
      "Onboarding a merchant took more than a week, so I rebuilt it as an automated pipeline that does it in about 20 minutes.",
      "I scaled the financial and fraud systems for merchants with more than $500M in combined sales.",
      "Today, I’m GM of Storefront, running a $1B business line.",
    ],
    numbers: [
      { value: "20 min", label: "or so to onboard a merchant, down from more than a week" },
      { value: "$500M+", label: "in combined sales of the merchants whose financial and fraud systems I scaled" },
      { value: "$1B", label: "is the business line that I run" },
    ],
    links: [{ label: "About Redo", href: currentRole.url }],
  },
  observatory: {
    short: "Today, I’m GM of Storefront at Redo, running a $1B business line.",
    paragraphs: [
      "For most of my life, I’ve been curious about what I could build. Lately, I’ve become more interested in what is worth building.",
      "I want to build companies that matter, see more of the world, do difficult things, deepen my faith and spend my life with people I love. I’m still learning how to do all of that well.",
    ],
    links,
  },
};
export const story: Chapter[] = chapters.map(({ id, place, title, years, age }) => {
  const { photos = [], numbers = [], links = [], ...words } = told[id as ChapterId];
  return { id: id as ChapterId, place, age, stamp: years, title, ...words, photos: photos.map(photo), numbers, links };
});

/** The three parts of the road, and what each of them asks. `from` is its first chapter. */
export const acts: { name: string; asks: string; from: ChapterId }[] = [
  { name: "Curiosity", asks: "How does the world work?", from: "harbor" },
  { name: "Possibility", asks: "What am I capable of?", from: "arctic" },
  { name: "Purpose", asks: "What is worth building?", from: "city" },
];
/** The chapters of each part. */
export const parts = acts.map((act, i) => {
  const start = ({ from }: { from: ChapterId }) => story.findIndex(({ id }) => id === from);
  return { ...act, chapters: story.slice(start(act), acts[i + 1] && start(acts[i + 1])) };
});

/** All of it in a minute, for those who would rather read. [words](#arctic) leads to a chapter. */
export const written = [
  "I grew up drawing machines on graph paper, and I’ve been learning how to build them ever since. By nineteen, I had lived in [six countries](#harbor).",
  "By fifteen, I’d built [robotic arms, electric car prototypes, a homemade seismometer](#workshop) and my first [five-figure business](#market).",
  "At nineteen, I gave two years to serve as a missionary in [Finland](#arctic), part of it on the Arctic Circle. I learned Finnish, developed an unreasonable tolerance for cold and came home with a considerably different understanding of what matters.",
  "[At BYU](#crossroads), I studied finance and had internships lined up in private equity and investment banking. I deferred both. I was more interested in building companies than analyzing them, and to build one, I had to know how to sell. So I went to [Texas to sell pest control](#desert), door to door.",
  "I learned to sell. Then I built an AI agent that could sell by phone, and in under two weeks I scaled it to a $1.04M annual run rate. If AI could sell pest control, what else could it do? I went back to Utah to find out. That August, I built an AI agent that books medical appointments and [won my third hackathon](#hackathon) with it. The prize included a meeting with the CEO of Redo.",
  "By then I had a 4.0, internships waiting in banking and venture capital, and a full-time offer from a cybersecurity startup. At twenty-two, I [sold Pureflow, my first software company](#pure), and left the rest for [Redo](#city), to learn what it takes to build a technology company from the inside.",
  "Today, I’m [GM of Storefront](#top), running a $1B business line.",
  "Outside of work, I’m usually building something, somewhere in [the mountains](#mountains), or finding increasingly unreasonable ways to test my endurance.",
  "I’m interested in ambitious ideas, exceptional people, difficult problems and building a life I genuinely enjoy.",
  "[Still drawing.](#observatory)",
];
/** Addresses from before the island grew. Each of them still leads to its chapter. */
export const formerly: Partial<Record<ChapterId, string[]>> = {
  workshop: ["child", "shed"], market: ["shop"], arctic: ["finland"], mountains: ["run"], crossroads: ["pure"], hackathon: ["hack"], city: ["redo", "top"],
};

/** Every photo on the site, in the order of the story. On the island all of them are shown. */
export const photos: Photo[] = story.flatMap(item => item.photos);
/** The photos that the page shows. The one by the river is its portrait, and no photo comes twice. */
export const onPage = (photos: Photo[]) => photos.filter(({ id }) => id !== "tampere");
/** Three of them stand in the short story already, so that it has something to show for itself. The others stand in their chapters. */
const early: PhotoId[] = ["drawing", "reindeer", "billboard"];
export const besides: Photo[] = early.map(id => photos.find(photo => photo.id === id)!);
export const inChapter = ({ photos }: Chapter) => onPage(photos).filter(photo => !besides.includes(photo));

/** The portrait in the three shapes search engines ask for, cut from the photo by the river. The square one hangs on the island, the wide one opens the page. */
export const portraits = manifest.portraits.map(({ name, width, height, widths }) => ({
  src: address(name, "jpg"),
  srcset: sizes(name, "jpg", widths, width),
  width,
  height,
  alt: "Portrait of Ben Woodward, smiling, by the river in Tampere, Finland",
  caption: words.tampere.caption,
}));
