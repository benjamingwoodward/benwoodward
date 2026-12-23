# What was checked

Two scripts check the finished site. They print one line for every check and fail when one fails. No wait is longer than 10 seconds, and a test that takes longer than three minutes stops and says where it was. The commands are in the README.

## The homepage: `npm run test:page`

It opens the built site in Chromium, with the redirects of `vercel.json` as Vercel reads them.

- Without JavaScript: the name, the picture of the island, every chapter with its numbers, and every photo and painted view with its size, description and caption.
- Printed, the story has the name above it, dark letters on white paper, and links with their addresses.
- Title, description, canonical address and link previews. The preview picture is a JPEG below 250 KB in the size that the page promises.
- Structured data: every reference leads somewhere, and names, links, photos and sizes match the page and the files.
- Every address of a picture in the page and in the sitemap answers with a picture of the promised width that carries no camera data.
- The style sheets hold no nested rules, so that browsers from the spring of 2023 can read them.
- Old addresses of photos lead to the new photos, and the one of a logo that is gone to the page.
- Order of headings, landmarks, names of links and buttons, double ids, and the contrast of all lettering in the article.
- The keyboard alone: the way to the story and back, opening a photo, turning, closing, and the focus afterwards.
- No text cut off at 360, 390, 568, 667, 768, 1024, 1440 and 1600 pixels, almost no layout shift while scrolling, and every photo tells the browser how wide it is really shown, so that none is soft or needlessly large.
- No sideways scrolling at any width from 320 to 1600, also in browsers that do not know `overflow: clip`.
- The bar over the story is one piece on phones. In wider windows the gap between its two tabs is at least 80 pixels.
- The first screen stays below 1.4 times its width in a window 12,000 pixels high.
- A press on the button before any script has arrived is kept, and nothing on the first screen moves when the island begins to load.
- The island waits for a click when less motion is preferred, when the visitor saves data, on slow connections, and after a phone has ended the page once while the island ran. After the second time its picture stays. It does not load for visitors of the article, and gives way to its picture where WebGL 2 is missing.
- Photos that did not arrive are asked for again when the connection is back, and so are the scripts of the island.
- The link under the last picture starts the drive. It is not there without JavaScript, and it goes away when the island cannot run.
- The page stands still while somebody drives, and a link into the story ends the drive.
- Links to other sites open a new tab, but not in the browsers inside apps such as LinkedIn, which often ignore that.
- One visit is counted once, with its time on the page.
- A wrong address answers with the status 404 and one small page that search engines leave out. Its title, the car and both links are inside the window at seven sizes, from 360 to 2560 pixels wide, and the keyboard reaches the links.

## The visitors page: `npm run test:visitors`

It runs the finished site together with its server part, with different settings and a local store of three made-up visits: no page without a password, wrong and right password, the cookie, no indexing and no storing, the time ranges, three window widths, an empty, a broken and a missing store, and what the counter writes.

## What these checks do not cover

- The drive itself, and how fast it runs on real phones and graphics cards.
- Other browsers than Chromium, real devices, and a full test with a screen reader.
- The published site: redirects, caching and the real store of visits.
