/** What search engines and link previews get to know about the page. */
import { currentRole, socials } from "./profile";
import { share, views, type View } from "./poster";
import { name, now, onPage, photos, portraits, updated, type Photo } from "./story";

export const site = "https://www.benwoodward.bio/";
export const title = "Ben Woodward | Exited Founder & Operator";
export const description =
  "Ben Woodward is an exited founder. Now GM of Storefront at Redo, managing a $1B business line. Drive through the story on a 3D island, or read it with photos.";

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
const storyImages = [
  // Somebody else held the camera in the other photos, so nobody is named as their creator.
  ...onPage(photos).map(photo => ({ ...storyImage(`photo-${photo.id}`, photo), ...(photo.byBen && { creator: person, copyrightNotice: `© ${name}` }) })),
  ...views.map(view => storyImage(`view-${view.id}`, view)),
];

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
      ],
      primaryImageOfPage: { "@id": portraitId(shown) },
      image: storyImages.map(({ "@id": id }) => ({ "@id": id })),
      thumbnailUrl: absolute(share.src),
    },
    ...storyImages,
  ],
};
