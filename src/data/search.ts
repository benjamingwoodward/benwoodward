/** What search engines and link previews get to know about the page. */
import { currentRole, socials } from "./profile";
import { share, town } from "./poster";
import { name, now, photos, portraits, updated } from "./story";

export const site = "https://benwoodward.bio/";
export const title = "Ben Woodward | Exited Founder & Operator";
export const description =
  "Ben Woodward is an exited founder and now GM of Coverage at Redo, a business line worth $750M. Drive through the story on a 3D island, or read it with photos.";

const absolute = (path: string) => new URL(path, site).href;
const person = { "@id": `${site}#person` };
const page = { "@id": `${site}#profile` };

const portraitImages = portraits.map(({ src, width, height, alt }, index) => ({
  "@type": "ImageObject",
  "@id": `${site}#portrait${index ? `-${index + 1}` : ""}`,
  url: absolute(src),
  contentUrl: absolute(src),
  width,
  height,
  caption: alt,
  // Search engines may choose any shape, but this photo is the one that stands for the page.
  representativeOfPage: index === 0,
  creator: person,
  creditText: name,
  copyrightNotice: `© ${name}`,
}));

const photoImages = photos.map(({ id, src, width, height, alt, caption, byBen }) => ({
  "@type": "ImageObject",
  "@id": `${site}#photo-${id}`,
  url: absolute(src),
  contentUrl: absolute(src),
  width,
  height,
  name: caption,
  caption: alt,
  creditText: name,
  // Somebody else held the camera in the other photos, so nobody is named as their creator.
  ...(byBen && { creator: person, copyrightNotice: `© ${name}` }),
  isPartOf: page,
}));

const townImage = {
  "@type": "ImageObject",
  "@id": `${site}#town`,
  url: absolute(town.src),
  contentUrl: absolute(town.src),
  width: town.width,
  height: town.height,
  name: town.caption,
  caption: town.alt,
  creditText: name,
  isPartOf: page,
};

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
      primaryImageOfPage: { "@id": `${site}#portrait` },
      image: [...photoImages, townImage].map(({ "@id": id }) => ({ "@id": id })),
      thumbnailUrl: absolute(share.src),
    },
    ...photoImages,
    townImage,
  ],
};
