# What was checked

These scripts check the finished site. They print one line for every check and fail when one fails. No wait is longer than 10 seconds, and a test that takes longer than three minutes stops and says where it was. The commands are in the README.

## The homepage: `npm run test:page`

It opens the built site in Chromium, with the redirects of `vercel.json` as Vercel reads them.

- Without JavaScript: the name, the picture of the island, the short story, the three acts above their chapters, every chapter with its numbers, and every photo and painted view once, with its size, description and caption.
- A number that stands without words beside it is explained by the text of its chapter and hidden from screen readers.
- Printed, the story has the name above it, dark letters on white paper, and links with their addresses, also when the island is on the screen.
- Title, description, canonical address and link previews. The preview picture is a JPEG below 250 KB in the size that the page promises.
- Structured data: every reference leads somewhere, names, links, photos and sizes match the page and the files, and the picture that stands for the page is really shown on it.
- Every address of a picture in the page and in the sitemap answers with a picture of the promised width that carries no camera data.
- The style sheets hold no nested rules, which older browsers cannot read. No script holds a pattern that Safari only reads since 16.4. The oldest ones that get the island are Safari 15.4, Chrome 99 and Firefox 115.
- Old addresses of photos lead to the new photos, and the one of a logo that is gone to the page.
- Order of headings and names of links and buttons, on both sides of the page and where they stand on one page. Landmarks, double ids, links to places on the page. The sentences at the top lead to the ten chapters, word for word.
- All words of the page stand out from what is really behind them, be it paper or a picture, and nothing covers them, also not while the page scrolls. This is measured on screenshots everywhere on the page, on a laptop, a small tablet and a phone. The first words over the island are measured in the same way in five windows, from 320 to 1280 pixels wide, and none lies outside, because nothing scrolls there.
- The keyboard alone: the way to the story, to the island and back, opening a photo, turning, closing, and the focus afterwards. Going back in the browser closes an open photo too, and the page stays where it was.
- Nothing cut off at 360, 390, 568, 667, 768, 1024, 1440 and 2560 pixels, almost no layout shift while scrolling, and every photo tells the browser how wide it is really shown, so that none is soft or needlessly large. Nothing is cut off with letters twice as large either.
- No sideways scrolling at any width from 320 to 2560, also in browsers that do not know `overflow: clip`.
- The words in the bar over the story can be read wherever the page stands, and its two sides never touch.
- Crawlers with windows 9,000 and 12,000 pixels high, and browsers that cannot draw the island, get everything on one page: the name, the island at a limited height, and right below it every chapter and every photo.
- A click turns the page over between the island and the story, and the back button turns it back, with almost no layout shift. Whoever comes back to the story reads on where they were, also after loading the page again. An address such as `/#arctic` opens the story at its chapter, a link to a single sentence at that sentence, and an address that no longer exists the island.
- Nothing of the side that is not up can be seen, scrolled to or reached with the keyboard.
- "Drive there" under a painting turns the page over and tells the island which place it is to go to. Without the island there is no such link.
- Pressing twice does not press what comes up under the finger.
- A press on the button before any script has arrived is kept, an answer is seen and heard, and nothing on the first screen moves when the island begins to load. While it loads, a click on the picture, a swipe, the wheel and the keys that drive mean the same as the button. Where the island waits for a click, a swipe and the wheel are not enough.
- The island waits for a click when less motion is preferred, when the visitor saves data, on slow connections, and after a phone has ended the page once while the island ran. After the second time its picture stays. It does not load for visitors of the article, and gives way to its picture where WebGL 2 is missing. There a line says why, and no button offers the drive.
- Photos that did not arrive are asked for again when the connection is back, and so are the scripts of the island.
- The round button on the last picture starts the drive. It is not there without JavaScript, and it goes away when the island cannot run.
- Links to other sites open a new tab, but not in the browsers inside apps such as LinkedIn, which often ignore that.
- One visit is counted once, with its time on the page, also when somebody turns the page over.
- A wrong address answers with the status 404 and one small page that search engines leave out. Its title, the car and both links are inside the window at seven sizes, from 360 to 2560 pixels wide, and the keyboard reaches the links.

## The visitors page: `npm run test:visitors`

It runs the finished site together with its server part, with different settings and a local store of made-up visits:

- There is no page and no data without the password, a wrong one is refused, the cookie is closed to scripts, and nothing is indexed or stored on the way.
- The page fits seven window widths from 320 to 2560 pixels, also with letters twice as large, and all words have enough contrast.
- Somebody who is on the island is marked, drives on by themselves and comes first. News arrive without a reload, and the page says when the store is silent.
- A visit opens and closes with the keyboard, with the browser's way back and by its own address. Whatever is picked can be taken away again.
- A drive tells the chapters that it reached and how long it stood there, the places off the road that it found, and its stamps. A drive on the first, small island is told in the names that things had there, and drawn on its own coast.
- Words that a visitor sends stay words, also when they look like HTML.
- It is right with no visits, with one, with only visits from before the drives were recorded, without JavaScript, and with a broken or missing store. Opening it costs the store three commands.

## The drive: `npm run test:drive`

It drives the whole island by itself, in about three minutes. The clock of the island runs as fast as the computer can, and nothing is drawn. Only if something fails, and `QA_OUTPUT` names a folder, a second look leaves a picture of the spot.

- "Drive for me" takes the car from the harbor to the last words at the summit, on a laptop and on a phone with less motion. It stands at all ten rings for as long as there is something to see, and every line of every chapter is said, except those that are only for somebody who drives themselves.
- One key held down is enough for the whole road, up to the summit and all the way back. Backward works as well.
- The map leads to every chapter, a few meters before its ring, and there it says its words.
- Every side road is entered from every side that has a turn, with a little steering, and driven to its end while one key is held down. Nobody stays stuck in one: where a road just ends, the hand turns the car around, once, and where it ends at the sea, the paper boat brings it back, also while the key is still held down.
- The car stands for a while at all twelve places beside the road, and wherever a short address leads. The place is found and says its line, and whoever has taken the car there, such as the claw or the ski lift, gives it back. Then one key is enough to get away again.
- On all these ways nothing goes through the car. A few things may touch it, each on purpose: the ring at the harbor, the first parcel, a sheet of paper, and the claw that lifts it.
- A place whose files do not come holds nobody up and leaves nothing invisible in the way. When they do come after all, it is there.

## What the island asks of a phone: `npm run measure`

It takes the first flight and then drives the whole road by itself, on a phone held upright, and looks at one picture at every ring and every 20 meters. It counts draw calls, triangles, brush strokes and the memory of the graphics card, and names the spots that ask for more than they should. It also says how much has to come over the line until the first flight can begin: 3.1 MB on the last run, and it should not be much more than 3. The most that one picture may ask for: 150 draw calls, 400,000 triangles, 110,000 strokes and 190 MB. Two runs of the same code differ by a few calls and some ten thousand triangles, so this is the worse of the last two. All ten rings were within the limits when their picture was taken, but the wide view with which the hackathon begins asks for 155 to 170 calls for three and a half seconds. Between the rings six of 67 spots were over the limit for triangles, most of them on the road into the Finnish town, with 486,000 at the most. One or two spots each were over the others: 164 calls, 113,000 strokes, 192 MB.

What saves the most, and where it lives in the code:

- From afar a place is one shape with fewer triangles (`src/world/afar.js`), and on phones its pieces give their memory back until the car comes closer (`src/world/doze.js`).
- What stands behind the hill (`src/world/sight.js`) or behind a large wall (`src/world/walls.js`) is left out, and so are the parts of a large shape that are beside the picture (`slice` in `src/world/afar.js`).

## What these checks do not cover

- How fast the drive runs on real phones and graphics cards, and how it feels. Measured once, on the computer that runs these checks: at the ten rings the scripts need 5 to 9 milliseconds for a picture in the size of a phone, and up to 13 for one in twenty. What its graphics card needs on top of that, only a phone can say.
- Other browsers than Chromium: these commands open no other. Looked at by hand on the last run: the story and the visitors page in WebKit, Firefox, and the oldest browsers that get the island (Safari 15.4 as WebKit 2.36, Chrome 99, Firefox 115), and the first flight and all ten chapters of the island in WebKit and Firefox, in the size of a phone.
- Real devices, and a full test with a screen reader.
- The published site: redirects, caching and the real store of visits.
