/** What search engines and link previews get to know about the page. */
import { currentRole, socials } from "./profile";
import { card, views, type View } from "./poster";
import { first, name, now, onPage, photos, portraits, story, updated, type Photo } from "./story";

export const site = "https://www.benwoodward.bio/";
export const title = "Ben Woodward | Exited Founder & Operator";
export const description =
  "Ben Woodward is an exited founder. Now GM of Storefront at Redo, running a $1B business line. Drive through the story on a 3D island, or read it with photos.";

/** What a shared link says. People read that, not search engines, so it is said the way the page begins. */
export const shared = { title: `${name}: my life as an island you can drive`, description: first.join(" ") };

/** All photos on the page, those that show Ben first. */
export const pictures = [...onPage(photos)].sort((a, b) => Number(b.ofBen) - Number(a.ofBen));

const absolute = (path: string) => new URL(path, site).href;
const person = { "@id": `${site}#person` };
const page = { "@id": `${site}#profile` };

const portraitId = (index: number) => `${site}#portrait${index ? `-${index + 1}` : ""}`;
/** The wide portrait is the one that readers see. */
const shown = 1;
const portraitImages = portraits.map(({ src, width, height, alt, caption }, index) => ({
  "@type": "ImageObject",
  "@id": portraitId(index),
  url: absolute(src),
  contentUrl: absolute(src),
  width,
  height,
  name: caption,
  caption: alt,
  // Search engines may choose any shape, but this one stands for the page.
  representativeOfPage: index === shown,
  creator: person,
  creditText: name,
  copyrightNotice: `© ${name}`,
}));

const storyImage = (id: string, { src, width, height, alt, caption }: Photo | View) => ({
  "@type": "ImageObject",
  "@id": `${site}#${id}`,
  url: absolute(src),
  contentUrl: absolute(src),
  width,
  height,
  name: caption,
  caption: alt,
  creditText: name,
  isPartOf: page,
});
// Somebody else held the camera in the other photos, so nobody is named as their creator.
const photoImages = pictures.map(photo => ({ ...storyImage(`photo-${photo.id}`, photo), ...(photo.ofBen && { about: person }), ...(photo.byBen && { creator: person, copyrightNotice: `© ${name}` }) }));
/** Pictures of the island, not of Ben. So they belong to the page, but the profile does not call them its own. */
const paintings = views.map(view => storyImage(`view-${view.id}`, view));

export const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      ...person,
      name,
      givenName: "Ben",
      familyName: "Woodward",
      url: site,
      description: now,
      image: portraitImages,
      jobTitle: currentRole.title,
      mainEntityOfPage: page,
      sameAs: socials.map(({ href }) => href),
      worksFor: { "@type": "Organization", name: currentRole.company, url: currentRole.url },
      knowsAbout: ["AI infrastructure", "Fintech products", "Automation", "Go-to-market", "Product operations", "Ecommerce", "Fraud products", "Agentic systems"],
    },
    { "@type": "WebSite", "@id": `${site}#website`, url: site, name, description, inLanguage: "en-US", publisher: person },
    {
      "@type": "ProfilePage",
      ...page,
      url: site,
      name: title,
      description,
      inLanguage: "en-US",
      dateModified: updated,
      isPartOf: { "@id": `${site}#website` },
      about: person,
      mainEntity: person,
      hasPart: [
        { "@type": "WebPageElement", "@id": `${site}#world`, name: "The island", url: `${site}#world` },
        { "@type": "WebPageElement", "@id": `${site}#story`, name: "How I got here", url: `${site}#story` },
        ...story.map(({ id, title, short }) => ({ "@type": "WebPageElement", "@id": `${site}#${id}`, name: title, description: short, url: `${site}#${id}` })),
      ],
      primaryImageOfPage: { "@id": portraitId(shown) },
      image: photoImages.map(({ "@id": id }) => ({ "@id": id })),
      thumbnailUrl: absolute(card.src),
    },
    ...photoImages,
    ...paintings,
  ],
};
