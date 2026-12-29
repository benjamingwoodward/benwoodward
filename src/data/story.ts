/**
 * Ben's story in the order it happened, written once.
 * The page, the map, the image sitemap and the structured data read it from here. The sentences beside the road on the island are in chapters.ts, and so are the names of the chapters.
 */
import { chapters, firstSearch } from "./chapters.ts";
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
    short: "By nineteen, I’d lived in six countries. In all six, I got to come home to the same two people.",
    paragraphs: [
      "I was born in London in 2003, and spent much of my childhood moving between countries. By nineteen, I’d lived in six.",
      "For most of that time, I considered myself unusually well acquainted with the world. I’ve become considerably less certain of that as I’ve gotten older.",
      "Growing up abroad, I got to see an extraordinary range of human circumstances. What I was much slower to appreciate was how little my own circumstances changed as we moved.",
      "I always knew I’d have a home. I knew I’d get to go to school.",
      "Had I been born in the same hospital, on the same morning, to the family in the room next door, how much of my life would I recognize?",
      "Would I have the same ambitions? The same convictions? Would I even be interested in the same things?",
      "I suspect those few feet down the corridor would have made a greater difference to my life than all the thousands of miles we traveled.",
      "In all six countries, I got to come home to the same two people. The older I get, the more I appreciate what a privilege that was.",
      "And my parents had a wonderful habit of taking my ideas seriously.",
    ],
  },
  workshop: {
    short: "Most of what I’ve taught myself began in the gap between the two ends of a drawing.",
    paragraphs: [
      "I suspect most of my childhood engineering drawings would have been of very little use to an engineer.",
      "On a sheet of graph paper, I’d specify the voltage of the battery at one end and draw exactly what the machine was supposed to do at the other.",
      "I was occasionally a little vague about what connected the two.",
      "Most of what I’ve taught myself began in that gap on the graph paper.",
      "I could close my eyes and see the little claw on a robotic arm reach down and pick up a block. I wanted to open them and see it happen on my desk.",
      "That’s why I learned to code.",
      "I made the arm out of blue pipe and hobby servos. I learned to weld. I built a wooden car, several more robotic arms, model planes, electric car prototypes, and a functioning seismometer for my bedroom.",
      "Each time I got something working, I’d take on a bigger, more complicated project.",
      "At fifteen, I was working toward building a thorium reactor.",
    ],
    photos: ["drawing", "warning", "wooden-car", "welding", "robot-arm", "electric-car", "seismometer"],
  },
  market: {
    short: "At fifteen, I opened an online store to fund a thorium reactor project. Somewhere along the way, the store had become the project.",
    paragraphs: [
      "Until then, my business experience consisted of selling gummies out of my backpack at recess.",
      "The reactor project was egregiously expensive. I’d planned to get a job, but in Chile I couldn’t get anyone to hire a fifteen-year-old American.",
      `So I typed “${firstSearch}” into the search bar.`,
      "That’s how I got into e-commerce.",
      "I opened an online store to fund the project and grew it to five figures. I won my first hackathon that year, too.",
      "I taught myself how to price things and find customers. Then I got curious about why one person clicked “Buy” and another didn’t.",
      "Somewhere along the way, the store had become the project.",
    ],
  },
  arctic: {
    short: "I’d grown up with the faith a young woman in Rovaniemi walked an hour each way to learn about. Would I have made that walk?",
    paragraphs: [
      "Having lived in Chile, I’d assumed I’d spend my two years as a missionary speaking Spanish.",
      "At nineteen, I was assigned to Finland.",
      "I learned Finnish and spent much of the next two years in conversation with strangers. For a while I lived in Rovaniemi, right on the Arctic Circle. In winter, temperatures occasionally approached minus forty.",
      "I went there convinced that if I worked hard enough, I could accomplish just about anything. I kept meticulous records, made elaborate plans, and would often get down on my knees, ask God for guidance, get back up, and do exactly what I’d already decided to do.",
      "There was a young woman in Rovaniemi who used to walk over an hour each way, through the Finnish winter, to meet with us.",
      "She kept coming back. Eventually, she was baptized.",
      "I’d grown up with the faith she was walking all that way to learn about.",
      "If I’d grown up in her shoes, would I have made that walk?",
      "I honestly don’t know.",
      "I came home with a deeper faith in God, a great affection for Finland, and a little more willingness to listen when I asked Him a question.",
    ],
    photos: ["reindeer", "tampere", "snow", "temple", "rollerblades"],
    numbers: [
      { value: "19½ h", label: "of sun in Tampere around midsummer" },
      { value: "5 h", label: "of sun there around Christmas" },
    ],
  },
  mountains: {
    short: "After 52 laps in a thunderstorm, there was one thought I couldn’t shake. I could’ve done that yesterday.",
    paragraphs: [
      "At twenty-one, I began to suspect I was growing complacent. It took me a while to recognize it because life was fairly demanding at the time.",
      "I’d mistaken the difficulty of my circumstances for a measure of how hard I was actually trying.",
      "I decided to see if I could run a marathon without training. I found a half-mile loop and ran around it 52 times.",
      "It was pouring rain, there was thunder overhead, and every half mile I was presented with an unusually convenient opportunity to go home.",
      "There was one thought I couldn’t shake afterward.",
      "I could’ve done that yesterday.",
      "If you’d asked me the day before how far I could run, I’d have given you a perfectly honest answer. And I’d have been off by miles.",
      "How many decisions do I make on the strength of estimates like that?",
      "I still wonder how much I’m leaving on the table on any given day.",
      "I’m working toward an Ironman now. I am training for that one.",
    ],
    photos: ["marathon"],
    numbers: [
      { value: "2.4 mi", label: "of swimming" },
      { value: "112 mi", label: "on the bike" },
      { value: "26.2 mi", label: "of running" },
    ],
  },
  crossroads: {
    short: "I studied finance at BYU. Running Pureflow, my first software company, gave me a healthy respect for the assumptions in my spreadsheets.",
    paragraphs: [
      "When I came home from Finland, I had a fairly detailed plan for my professional life. Study finance at BYU. Work in investment banking. Move into venture capital.",
      "I loved that you could hand two people identical financial statements, have them arrive at wildly different valuations of a company, and hear each make a convincing case for their conclusion.",
      "So much depended on what they believed about a future neither of them had seen.",
      "At night I was working on Pureflow, my first software company. It turned local water quality data into a personal health report.",
      "Running Pureflow gave me a healthy respect for the assumptions in my spreadsheets. Increasing a conversion rate from 2% to 3% took me about a second in Excel.",
      "Persuading fifty percent more people to buy something was taking me a while.",
      "I had a 4.0 at BYU and internships lined up in private equity and investment banking. I deferred both. I wanted to learn how to sell.",
      "I knew that if things went badly, I could come home and my parents would help me finish school.",
      "It’s easy to overestimate your own appetite for risk when you’ve been spared some of the consequences of being wrong.",
    ],
    photos: ["pureflow"],
  },
  desert: {
    short: "I went to Texas to learn how to sell and promptly set about engineering myself out of the job.",
    paragraphs: [
      "I went to Texas for the summer to sell pest control door to door.",
      "With my online store, if somebody left without buying anything, I could only guess at what had changed their mind.",
      "In Texas, I was still standing on their porch. I could ask.",
      "After a few weeks of having variations of the same conversation, I began to wonder how much of it I could teach a computer to have on my behalf.",
      "I built an AI agent that called homeowners, explained the service, answered questions and booked appointments. I followed up personally to close the sales. In under two weeks, we reached an annual run rate of $1M.",
      "I’d gone all the way to Texas to become a better salesman and promptly set about engineering myself out of the job.",
      "Back in Utah, I kept working on voice AI for businesses. That became Valum.",
      "What happens when a thousand people each need ten minutes of your time, and you can give them all ten minutes at once?",
    ],
    numbers: [{ value: "$1M", label: "annual run rate, in under two weeks" }],
  },
  hackathon: {
    short: "I won my third hackathon with MedBook after watching my family spend hours on the phone arranging medical care for my grandfather.",
    paragraphs: [
      "I’d been preoccupied with the commercial possibilities of making several thousand phone calls simultaneously.",
      "It took me a little longer to appreciate how useful it would be to my family if someone could make four or five.",
      "We’d been spending hours on the phone arranging medical care for my grandfather.",
      "An appointment on Tuesday morning is only good if somebody can drive him there on Tuesday morning. Otherwise, you’re back on the phone.",
      "The more care you need, the more work you’re expected to do to get it.",
      "Around then, I saw a billboard for the JustBuild Agent Hackathon. I entered on my own and built MedBook. It called doctors’ offices, found the earliest available appointment and kept track of follow-ups.",
      "A few minutes before the deadline, it stopped working. I came very close to packing up and going home.",
      "I got it running again, presented last, and won first place. It was my third hackathon win.",
      "Part of the prize was a meeting with Sterling Snow, the CEO of Redo. I followed up with a proposal for how voice AI could help merchants handle returns and customer support.",
      "I occasionally think about how much of my life since then depended on my happening to look up at a billboard.",
    ],
    photos: ["billboard", "first-place"],
  },
  city: {
    short: "Today I’m GM of Storefront at Redo, where I’m responsible for a $1B business line.",
    paragraphs: [
      "At twenty-two, I sold Pureflow for six figures, left BYU, and joined Redo.",
      "I wanted to be in the room for the kinds of decisions I’d previously tried to reconstruct from financial statements.",
      "I started in AI infrastructure and went on to work on merchant onboarding, acquisition, payments and fraud. I rebuilt the process of getting a merchant up and running, cutting it from over a week to about 20 minutes. I also scaled payments and fraud systems for merchants doing over $500M in combined sales.",
      "Fraud presented an interesting problem. You generally find out when you’ve approved a transaction you shouldn’t have.",
      "The bank will be in touch.",
      "But if you decline a perfectly legitimate customer’s card, they may simply close the tab.",
      "You can congratulate yourself on a reduction in fraud without ever learning how many good customers you’ve lost.",
      "I was still wondering why somebody had left an online store. Only now, I might have been the reason.",
      "Today I’m GM of Storefront at Redo, where I’m responsible for a $1B business line.",
      "I can spend the morning discussing the economics of a product and the afternoon working on a few words someone will read at checkout. I’m still surprised by how often the afternoon turns out to be the better use of my time.",
    ],
    numbers: [
      { value: "20 min", label: "or so to onboard a merchant, down from more than a week" },
      { value: "$500M+", label: "in combined sales of the merchants whose payments and fraud systems I scaled" },
      { value: "$1B", label: "business line I lead at Redo" },
    ],
    links: [{ label: "About Redo", href: currentRole.url }],
  },
  observatory: {
    short: "I think about those sheets of graph paper sometimes. What’s worth building in the first place?",
    paragraphs: [
      "I think about those sheets of graph paper sometimes.",
      "When I was a kid, the distance between imagining something and bringing it into existence seemed almost insurmountable. I spent years learning how to close even a small part of it.",
      "And I find it extraordinary that, in my lifetime, we may see much of that distance disappear.",
      "I’d love to give my younger self the tools I have today, leave him alone for an afternoon, and see what he’s got working by dinner.",
      "I want to build companies. I’m immensely excited about what a handful of people will soon be able to do together.",
      "These days, the question I find hardest is the one I thought I’d already answered before I picked up the pencil.",
      "What’s worth building in the first place?",
      "At twenty-three, I have a pretty good idea of what I’m capable of becoming interested in. I’m still figuring out which of those things deserve my life.",
      "I do hope I have children of my own someday.",
      "And if one of them comes to me with a sheet of graph paper and an extraordinarily ambitious idea, I hope I have the good sense to put down whatever I’m working on and listen.",
      "I owe a great deal to two people who did.",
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
  "I was born in London in 2003. By nineteen, I’d lived in [six countries](#harbor). In all six, I got to come home to the same two people. My parents had a wonderful habit of taking my ideas seriously.",
  "I taught myself to code because I wanted to see the [robotic arm](#workshop) I’d drawn on paper pick up a block on my desk. Each project got a little more ambitious.",
  "At fifteen, I was working toward building a thorium reactor. I couldn’t get anyone in Chile to hire a fifteen-year-old American, so I opened an [online store](#market) to fund it. I grew it to five figures and won my first hackathon that year.",
  "I spent two years as a missionary in [Finland](#arctic), studied finance at BYU and started [Pureflow](#pure). I went to [Texas](#desert) to learn how to sell and promptly set about engineering myself out of the job.",
  "Watching my family arrange medical care for my grandfather led me to build MedBook. It won me [my third hackathon](#hackathon) and a meeting with the CEO of Redo.",
  "At twenty-two, I sold Pureflow for six figures, left BYU and joined [Redo](#city). Today I lead [Storefront](#top).",
  "I once ran [52 laps](#mountains) of a half-mile loop in a thunderstorm. There was one thought I couldn’t shake afterward. I could’ve done that yesterday.",
  "I still think about those sheets of graph paper. These days, the question I find hardest is the one I thought I’d already answered before I picked up the pencil. [What’s worth building in the first place?](#observatory)",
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
