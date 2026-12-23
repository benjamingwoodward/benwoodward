# What search engines see

## The page

- One address, `https://benwoodward.bio/`, with one `h1` (the name), the whole story as HTML text, and all photos as `<img>` with real captions. Nothing is added by a script, and nothing is hidden from visitors that a crawler gets to read, except short labels for screen readers.
- The first screen is limited in height. Crawlers open pages in windows ten thousand pixels high, and the island would otherwise push the story out of the picture.
- Title, description, canonical address and link previews come from `src/data/search.ts`. `max-image-preview:large` lets results show the photos large.
- The island does not load for visitors who land in the article, so it does not slow them down.

## Photos

- Every photo has a lasting address that says what it shows, such as `/photos/ben-woodward-helsinki-marathon.webp`. The large version is up to 2000 pixels long and is also what the link around the photo opens.
- The description says what can be seen, with the name and the place where they are true. The caption belongs to the story and says it in fewer words.
- `/sitemap.xml` lists every photo and the portrait in three shapes. `robots.txt` names the sitemap.
- Old addresses, from the time when the photos lay in the main folder or in `/_astro/`, lead to the new ones for good (`vercel.json`).
- Photos carry no camera data.
- The painted view of the town closes the page and gets the same care: a file name and a description that say what it shows, and its place in the sitemap and the structured data. Link previews show the same view as a card of 1200 x 630 pixels.

## Structured data

`Person`, `WebSite` and `ProfilePage`, with an `ImageObject` for every photo, the portrait and the view of the town. It repeats what the page shows and nothing else. A maker is named only for pictures that Ben made.

## After publishing

These steps need the live site or an account, so nobody has done them yet:

1. Open an old address, such as `/marathon.jpg`, and see that it lands on the new photo.
2. In Google Search Console, submit `https://benwoodward.bio/sitemap.xml` and ask for a new look at the homepage.
3. Run the homepage through the Rich Results Test and PageSpeed Insights.
4. Share the link once in a chat, to see the preview picture.

Google takes days to weeks to show new photos and decides on its own which ones it shows. Links from the profiles on LinkedIn, GitHub and X to this site help it to connect the name with the photos.

## Sources

- [Google: images](https://developers.google.com/search/docs/appearance/google-images)
- [Google: image sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps)
- [Google: profile pages](https://developers.google.com/search/docs/appearance/structured-data/profile-page)
- [Google: image metadata](https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata)
- [Google: titles](https://developers.google.com/search/docs/appearance/title-link)
- [Google: noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
