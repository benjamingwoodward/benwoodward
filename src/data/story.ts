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
export const first = ["I’ve turned my biography into an island.", "Drive around to explore the places and ideas that have shaped my life."];
/** What Ben does now, in one line under the name. */
export const now = "I’m GM of Storefront at Redo, where I run a $1B business line.";
/** Where to find Ben. Instagram stays in the footer. */
export const links: Link[] = socials.filter(social => social.label !== "Instagram").map(({ label, href }) => ({ label, href }));

/** The day the words or photos last changed, for search engines. */
export const updated = "2026-12-28";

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
    short: "Growing up in six countries gave me an early interest in how much of a life is determined by the circumstances of one’s birth.",
    paragraphs: [
      "I was born in London in 2003 and spent much of my childhood moving between countries. By nineteen, I had lived in six. For most of that time, I considered myself unusually well acquainted with the world. I’ve become considerably less certain of that as I’ve gotten older.",
      "Growing up abroad exposed me to an extraordinary range of human circumstances, while the privilege of my own upbringing insulated me from many of them. I became fascinated by the extent to which geography, institutions, culture, family and an almost incomprehensible amount of chance influence the course of an individual life.",
      "I think some of my earliest intellectual curiosity came from trying to reconcile the enormous disparity in how people lived with how remarkably similar their aspirations seemed to be.",
      "Much of my childhood was also spent in pursuit of considerably less abstract questions. How difficult would it be to build an electric car? Could I construct a functioning seismometer in my bedroom? How much money could I make selling candy to elementary school students?",
      "I was fortunate to have parents who entertained almost all of these questions.",
    ],
  },
  workshop: {
    short: "By fifteen I’d built robotic arms, electric car prototypes, planes and a functioning seismometer.",
    paragraphs: [
      "I suspect most of my childhood engineering drawings would have been of very little use to an engineer.",
      "On sheets of graph paper, I’d specify the voltage of the battery at one end and illustrate in great detail what the machine was supposed to do at the other. I was occasionally a little vague about what connected the two.",
      "Eventually I began building some of the things I’d drawn. I learned to weld, built a wooden car and made a robotic arm out of blue pipe and hobby servos. By fifteen I’d built several robotic arms, planes, electric car prototypes and, to answer one of my earlier questions, a functioning seismometer.",
      "What I loved about these projects was the peculiar education that came with each one. I’d begin with a fairly casual interest in whether I could make something move and find myself several weeks later with quite strong opinions about the merits of a particular motor.",
      "I still acquire most of my interests this way.",
    ],
    photos: ["drawing", "warning", "wooden-car", "welding", "robot-arm", "electric-car", "seismometer"],
  },
  market: {
    short: "I graduated from selling gummies at recess to running a five-figure e-commerce business at fifteen.",
    paragraphs: [
      "My earliest commercial enterprise involved selling gummies out of my backpack in elementary school. It helped that my entire customer base went to recess at the same time I did.",
      "At fifteen, I started an e-commerce business and grew it to five figures. I won my first hackathon that same year.",
      "I’d discovered that I could sit in my bedroom, make something available to a person I’d never met, and have that person decide, quite independently, that it was worth parting with money they’d worked for.",
      "I’m still a little astonished by the arrangement. I’ve spent much of the intervening time trying to understand what goes into that decision.",
    ],
  },
  arctic: {
    short: "I spent two years as a missionary in Finland, where I learned Finnish and reconsidered a few of my assumptions about faith and effort.",
    paragraphs: [
      "Having lived in Chile, I’d assumed I would probably spend my two years as a missionary speaking Spanish. At nineteen, I received an assignment to Finland.",
      "I learned Finnish and spent much of the next two years in conversation with strangers. For a portion of that time I lived in Rovaniemi, on the Arctic Circle. In winter, temperatures occasionally approached minus forty.",
      "I went there convinced that if I worked hard enough, I could accomplish just about anything. I kept meticulous records, made elaborate plans and would often pray for guidance, get up off my knees and proceed to do exactly what I’d intended to do before praying.",
      "There was a young woman in Rovaniemi who regularly walked more than an hour each way through the Finnish winter to meet with us. She eventually chose to be baptized.",
      "I’d grown up with a faith that she was going to considerable lengths to acquire. I don’t think I’d ever given much thought to what I would have been willing to do to find it, had I been born into different circumstances.",
      "I came home with a deeper faith in God, a great affection for Finland and a much greater willingness to entertain the possibility that my plans could use some revision.",
    ],
    photos: ["reindeer", "tampere", "snow", "temple", "rollerblades"],
    numbers: [
      { value: "19½ h", label: "of sun in Tampere around midsummer" },
      { value: "5 h", label: "of sun there around Christmas" },
    ],
  },
  mountains: {
    short: "I ran 52 laps in a thunderstorm to find out how much I’d underestimated my own capacity.",
    paragraphs: [
      "At twenty-two, I began to suspect I was growing complacent. It took me a while to recognize it because life was fairly demanding at the time. I’d mistaken the difficulty of my circumstances for a measure of how hard I was actually trying.",
      "I decided to find out whether I could run a marathon without training for one. I found a half-mile loop and ran around it 52 times. It was pouring rain, there was thunder overhead, and every half mile I was presented with an unusually convenient opportunity to go home.",
      "The part I kept thinking about afterward was that, presumably, I’d been capable of running that distance the day before. Had you asked me then, I would have given you a substantially different estimate.",
      "I began to wonder how many decisions I was making on the basis of similarly inaccurate estimates of my own capacity. I still wonder how much I’m leaving on the table on any given day.",
      "Now I’m training for an Ironman. I’m interested in finding out what a little preparation might contribute to the experiment.",
    ],
    photos: ["marathon"],
    numbers: [
      { value: "2.4 mi", label: "of swimming" },
      { value: "112 mi", label: "on the bike" },
      { value: "26.2 mi", label: "of running" },
    ],
  },
  crossroads: {
    short: "I studied finance at BYU while building Pureflow, my first software company.",
    paragraphs: [
      "When I came home from Finland, I had a fairly detailed plan for my professional life. Study finance at BYU. Work in investment banking. Move into venture capital.",
      "I enjoyed finance immensely. I liked that two people could be handed identical financial statements, arrive at wildly different valuations of a company and each make a perfectly intelligent case for their conclusion. So much depended on what they believed about a future neither of them had seen.",
      "At night I was working on Pureflow, my first software company. It turned water quality data into a personal health report.",
      "Running Pureflow gave me a healthy respect for the assumptions in my spreadsheets. Increasing a conversion rate from 2% to 3% took me about a second in Excel. Persuading fifty percent more people to buy something was proving to be a considerably more involved undertaking.",
      "I had a 4.0 at BYU and internships lined up in private equity and investment banking. I deferred both. I wanted to learn how to sell.",
      "I’m grateful that I could make that decision with the assurance that I had a home to return to and parents who could help me finish school. It’s easy to overestimate your own appetite for risk when you’ve been spared some of the consequences of being wrong.",
    ],
    photos: ["pureflow"],
  },
  desert: {
    short: "I went to Texas to learn how to sell and ended up trying to automate my own job.",
    paragraphs: [
      "I went to Texas for the summer to sell pest control door to door. I figured I could learn a great deal about why people bought things by being present on the fairly frequent occasions when they didn’t.",
      "Within a few weeks I’d become interested in a slightly different problem. A substantial portion of my day consisted of having variations of the same conversation. How much of it could I teach a computer to have on my behalf?",
      "I built an AI agent that called homeowners, explained the service, answered questions and arranged appointments. I followed up personally to close the sales. In under two weeks, we reached a $1.04M annual run rate.",
      "It occurred to me that I’d gone to Texas to become a better salesman and promptly set about engineering myself out of the job.",
      "Back in Utah, I continued developing voice AI for businesses. That became Valum. I was particularly interested in what happened to the economics of a business when an hour of someone’s time ceased to be a prerequisite for an hour of work.",
    ],
    numbers: [{ value: "$1.04M", label: "annual run rate, in under two weeks" }],
  },
  hackathon: {
    short: "I won my third hackathon with MedBook, an AI agent inspired by my family’s experience coordinating my grandfather’s care.",
    paragraphs: [
      "I’d been preoccupied with the commercial implications of being able to make several thousand phone calls simultaneously. It took me a little longer to appreciate how useful it would be to my family if someone could make four or five.",
      "I’d watched my family spend hours on the phone arranging medical care for my grandfather. Finding an appointment, figuring out who could drive him and keeping track of subsequent visits required a degree of organization that seemed especially unreasonable to expect of someone who was unwell.",
      "Around that time I saw a billboard for the JustBuild Agent Hackathon. I entered on my own and built MedBook, an AI agent that called doctors’ offices, found the earliest available appointment and kept track of follow-ups.",
      "A few minutes before the deadline, it stopped working. I came very close to packing up and going home. I got it running again, presented last and won first place. It was my third hackathon win.",
      "Part of the prize was a meeting with Sterling Snow, the CEO of Redo. I followed up with a proposal for how voice AI might help merchants handle returns and customer support.",
      "I occasionally think about how much of my subsequent professional life depended on my happening to look up at a billboard.",
    ],
    photos: ["billboard", "first-place"],
  },
  city: {
    short: "At 23, I’m GM of Storefront at Redo, responsible for a $1B business line.",
    paragraphs: [
      "At twenty-two, I sold Pureflow for six figures, left BYU and joined Redo. I wanted to be in the room for the kinds of decisions I’d previously tried to reconstruct from financial statements.",
      "I started with AI infrastructure and went on to work on merchant onboarding, acquisition, payments and fraud. I rebuilt the process of getting a merchant up and running, reducing it from more than a week to about 20 minutes. I also scaled financial and fraud systems for merchants with more than $500M in combined sales.",
      "Fraud presented an interesting problem. You generally find out when you’ve approved a transaction you shouldn’t have. The bank will be in touch. But a perfectly legitimate customer whose card you’ve declined may simply close the tab. You can spend a great deal of time congratulating yourself on a reduction in fraud without ever finding out how many good customers you’ve lost.",
      "Today, I’m GM of Storefront at Redo, where I’m responsible for a $1B business line.",
      "One of the pleasures of the job is that I can spend the morning discussing the economics of a product and the afternoon working on a few words someone will read at checkout. I’m still surprised by how often the afternoon turns out to have been the better use of my time.",
    ],
    numbers: [
      { value: "20 min", label: "or so to onboard a merchant, down from more than a week" },
      { value: "$500M+", label: "in combined sales of the merchants whose financial and fraud systems I scaled" },
      { value: "$1B", label: "business line I lead at Redo" },
    ],
    links: [{ label: "About Redo", href: currentRole.url }],
  },
  observatory: {
    short: "I’m interested in what small teams will accomplish as intelligence becomes abundant, and what will remain difficult.",
    paragraphs: [
      "I find myself extraordinarily optimistic about the period of history I’ve been fortunate enough to be born into.",
      "For much of human history, the distance between imagining something and bringing it into existence was an enormous obstacle. Increasingly, I suspect the more consequential constraint will be the quality of our imagination, our judgment, and our willingness to pursue an idea long enough to discover whether it was worthwhile.",
      "I want to spend a substantial portion of my life building companies. I’m particularly interested in what happens as intelligence becomes abundant, how the economics of human labor will change, and what extraordinarily small groups of capable people will be able to accomplish.",
      "I’m also increasingly interested in the things that seem unlikely to become any easier as technology improves. Developing good judgment. Cultivating meaningful friendships. Raising children well. Reconciling faith with intellectual honesty. Learning to appreciate a beautiful afternoon without feeling compelled to make productive use of it.",
      "At 23, I have a reasonably good understanding of the things I’m capable of becoming interested in, and a considerably less developed understanding of which of them deserve my life.",
      "I’m looking forward to finding out.",
    ],
    links,
  },
};
export const story: Chapter[] = chapters.map(({ id, place, title, years, age }) => {
  const { photos = [], numbers = [], links = [], ...words } = told[id as ChapterId];
  return { id: id as ChapterId, place, age, stamp: years, title, ...words, photos: photos.map(photo), numbers, links };
});

/** The three parts of the road. `from` is the first chapter of each. */
export const acts: { name: string; ages: string; from: ChapterId }[] = [
  { name: "Growing up", ages: "Ages 0 to 19", from: "harbor" },
  { name: "Starting out", ages: "Ages 19 to 22", from: "arctic" },
  { name: "Now", ages: "Age 22 to today", from: "city" },
];
/** The chapters of each part. */
export const parts = acts.map((act, i) => {
  const start = ({ from }: { from: ChapterId }) => story.findIndex(({ id }) => id === from);
  return { ...act, chapters: story.slice(start(act), acts[i + 1] && start(acts[i + 1])) };
});

/** All of it in a minute, for those who would rather read. [words](#arctic) leads to a chapter. */
export const written = [
  "I was born in London in 2003 and had lived in [six countries](#harbor) by nineteen. I grew up fascinated by how differently a life might unfold on the basis of something as arbitrary as where it began.",
  "I’m grateful to my parents for giving me so much latitude to experiment. By fifteen, I’d built [robotic arms, electric car prototypes and a seismometer](#workshop), grown an [e-commerce business](#market) to five figures and won my first hackathon.",
  "I spent two years as a missionary in [Finland](#arctic), learned Finnish and lived for a time on the Arctic Circle. I came home to study finance at BYU, where I also founded [Pureflow](#pure), my first software company.",
  "I spent a summer selling pest control door to door in [Texas](#desert). I’d gone there to become a better salesman and promptly set about engineering myself out of the job by building an AI agent that could sell by phone.",
  "I’ve won three hackathons. For [the third](#hackathon), I built MedBook after watching my family spend hours on the phone arranging medical care for my grandfather. Part of the prize was a meeting with the CEO of Redo.",
  "At twenty-two, I sold Pureflow for six figures, left BYU and joined [Redo](#city). Today I lead [Storefront](#top).",
  "Outside of work, I’m interested in architecture, theology and how far I can get into the mountains around Utah in the course of a weekend. I once ran a [marathon on a half-mile loop](#mountains) in a thunderstorm. I’m now training for an Ironman.",
  "I’m particularly interested in [what extraordinarily small groups of people will be capable of building](#observatory) as intelligence becomes abundant, and what will remain difficult however good our technology gets.",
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
