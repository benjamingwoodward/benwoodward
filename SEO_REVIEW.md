# What search engines see

## The page

- One address, `https://www.benwoodward.bio/`. `benwoodward.bio` without www leads there, so the page, the sitemap and all photo addresses name the one with www.
- One `h1` (the name), the whole story as HTML text, and all photos as `<img>` with real captions. Nothing of it is added by a script. What the island keeps for later, such as its ending and its map, only repeats the titles of the story.
- People see one of two sides, the island or the story. Crawlers get both on one page, one below the other, because their windows are very high and the browser of Google cannot draw the island. When the page got its two sides, it was compared with the version before: its text, photos, descriptions, captions, structured data and the links of the story are all still there.
- The first screen is limited in height. Crawlers open pages in windows ten thousand pixels high, and the island would otherwise push the story out of the picture.
- Title, description, canonical address and link previews come from `src/data/search.ts`. Search engines get the name with the role, and a shared link says what the page is: a life as an island to drive on. `max-image-preview:large` lets results show the photos large.
- An address such as `/#arctic` opens the story at that chapter. The names of the chapters from the time before, such as `/#finland`, still lead to the right place (`formerly` in `src/data/story.ts`). The island does not load for visitors who land there, so it does not slow them down.
- A link to a single sentence, as Google makes them (`/#:~:text=…`), opens the story at that sentence in Chrome and Edge. Safari and Firefox do not tell the page about the sentence, so there the island opens, and the story is one click away.
- A wrong address answers with the status 404 and is not listed.

## Photos

- Every photo has a lasting address that says what it shows, such as `/photos/ben-woodward-helsinki-marathon.webp`. The large version is up to 2000 pixels long and is also what the link around the photo opens.
- The description says what can be seen, with the name and the place where they are true. The caption belongs to the story and says it in fewer words.
- `/sitemap.xml` lists the portrait in three shapes and every photo, those that show Ben first, and after them the painted views. `robots.txt` names the sitemap. The portrait is cut from the photo by the river in Tampere. The page shows only the portrait, so only the portrait is listed. The whole photo still answers at its address.
- Old addresses, from the time when the photos lay in the main folder or in `/_astro/`, lead to the new ones for good (`vercel.json`).
- Photos carry no camera data.
- The painted views in the story get the same care: a file name and a description that say what they show, and their place in the sitemap and the structured data. Their captions say that they are from the island. Link previews show a card of 1200 x 630 pixels: the first bend of the road, half a drawing and half a painting. The addresses of the views that are gone lead to those that took their place.

## Structured data

`Person`, `WebSite` and `ProfilePage`, with an `ImageObject` for every photo, every painted view and the portrait. The page names its parts: the island, the story and the ten chapters. A photo that shows Ben says so (`about`), and the profile only lists photos as its own, because the paintings do not show Ben. It repeats what the page shows and nothing else. A maker is named only for pictures that Ben made.

## After publishing

These steps need the live site or an account, so nobody has done them yet. In this order:

1. Open the homepage on a laptop and on a phone, and drive a little.
2. Open an old address, such as `/marathon.jpg`: it lands on the new photo. The same with an old view of the island, such as `/island/ben-woodward-island-first-shop.webp`. Open a wrong one, such as `/nothing-here`: it says that this road isn't on the map.
3. Put `https://www.benwoodward.bio/` into the [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) and inspect it. It shows the half-drawn island, and LinkedIn forgets the preview it had saved.
4. Paste the address into a new post on X, look at the preview, and do not send it. X keeps old previews for about a week and has no button to renew them. `https://www.benwoodward.bio/?v=2` shows the new one at once.
5. Open the property for `benwoodward.bio` in [Google Search Console](https://search.google.com/search-console). If there is none, add it as a domain, with the DNS record that Google shows.
6. Submit `https://www.benwoodward.bio/sitemap.xml` there under Sitemaps.
7. Inspect `https://www.benwoodward.bio/` there, test the live address and request indexing.
8. Run the homepage through the [Rich Results Test](https://search.google.com/test/rich-results). It finds a profile page without errors.
9. Name `https://www.benwoodward.bio/` as the website in the profiles on LinkedIn, GitHub and X.

Google takes days to weeks to show new photos and decides on its own which ones it shows. The links from the profiles help it to connect the name with the photos. In Search Console, the results for the search type Image show later which photos appear.

## Sources

- [Google: images](https://developers.google.com/search/docs/appearance/google-images)
- [Google: image sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps)
- [Google: profile pages](https://developers.google.com/search/docs/appearance/structured-data/profile-page)
- [Google: image metadata](https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata)
- [Google: pages with scripts, and what its browser cannot do](https://developers.google.com/search/docs/crawling-indexing/javascript/fix-search-javascript)
- [Google: titles](https://developers.google.com/search/docs/appearance/title-link)
- [Google: noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
