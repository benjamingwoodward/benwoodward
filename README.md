# Ben Woodward

The personal site of Ben Woodward: [benwoodward.bio](https://www.benwoodward.bio/). It opens with a small 3D island. One road passes ten places, from the start on the beach to the summit, and every place tells a part of the story. On the other side of the page the same story stands in words and photos, as plain HTML that needs no script.

Built with [Astro](https://astro.build) and [three.js](https://threejs.org). It runs on [Vercel](https://vercel.com) with the default settings for Astro.

## Commands

```sh
npm ci
npm run dev             # work on the site, at localhost:4321
npm run check           # types
npm run build           # the finished site, in .vercel/output
npm run test:page       # checks the finished homepage, and the page for wrong addresses
npm run test:visitors   # checks the private visitors page, with made-up visits
npm run test:trips      # checks what is recorded of a visit and a drive, with made-up ones
npm run test:toys       # checks that every surprise on the island has its sounds, its model and its words
```

They need Node 22.18 or newer: some scripts read TypeScript files directly.

The tests look at the last build, so build first. They open Chromium. `npx playwright install chromium` downloads it, or `CHROMIUM_PATH` names one that is already there. With `QA_OUTPUT` set to a folder they also leave screenshots. On a busy machine, `QA_PATIENCE=5` makes their time limits five times as long.

## Where things are

| Path | What |
| --- | --- |
| `src/data/story.ts` | All words and photos of the story. The article, the island, the image sitemap and the structured data read them from here, so they are changed only once. |
| `src/data/profile.ts` | The current role and the links to other sites. |
| `src/data/search.ts` | Title, description and structured data for search engines. |
| `src/components/Article.astro`, `Chapter.astro` | The written story. `src/scripts/album.ts` shows its photos large. |
| `src/components/World.astro` | The first screen. `src/scripts/start-world.ts` decides when the island starts. |
| `src/components/world/`, `src/world/ui/` | The interface over the island: the opening, the words and photos of each place, the line of time, the map. |
| `src/world/`, `public/world/` | The island and its files. The scripts in `art/` model it. |
| `src/styles/base.css` | Colors, lettering and spacing, shared by the article and the island. |
| `scripts/older-browsers.mjs` | Part of the build: writes some styles a second time for browsers that are a few years old. |
| `src/pages/visitors.astro` | The private visitors page. |
| `src/pages/404.astro` | What a wrong address shows. |

`ASSET_PROVENANCE.md` says where photos, fonts and drawings come from. `SEO_REVIEW.md` says what the page tells search engines, and `QA_REPORT.md` what was checked.

## How the first screen starts

The name, one line, the button "Start" and the link "Read it instead" are there at once, over a line drawing of the island. As soon as they can be seen, the island loads behind them. Until it is there, a click on the picture, a swipe, the wheel and the keys that drive mean "Start" as well, and the page remembers it.

The island waits for a click if the visitor prefers less motion, saves data or has a slow connection, and if a phone has ended the page once while the island ran, because it may have too little memory for it. It does not load for somebody who came for the story, unless they turn the page over, and not in a browser without WebGL 2. There a picture takes its place.

The first "Start" of a visit is a short film: down over the bay, up the main street of the town and out of the morning sky to the car. `src/world/film.js` holds its route and its light. It can be skipped at any time, and there is none for visitors who prefer less motion or save data.

`#world` carries its state as `data-state`: `poster`, `ask`, `loading`, `live` or `off`. When it is `off`, `data-why` says the reason.

## On the road

There is a ring on the road at every place. At the eight between the start and the summit the car brakes by itself and stands on the ring, and the camera leaves it for a view of the place. `src/world/vistas.js` holds these views, for wide and for upright windows. `src/world/scenic.js` finds a way to them past houses and trees, and `src/world/arrival.js` decides when they come and go. A new press on a key, a pull, a tap or the wheel drives on, and the camera comes back behind the car.

At the summit nobody has to stop: while the car rolls out, the camera swings to the storefront by itself, the letters of the number pop up on its roof, and from this view the camera rises over the whole island. The story ends there on what Ben does today, the last sentence of the last chapter in `src/data/story.ts`.

The button "Drive on" also lets the car drive to the next place by itself and wait there. So the whole road can be driven with this one button. "Drive for me" goes on by itself when the words can have been read.

In reverse the camera swings around to the front of the car and looks where it is going. Left stays left in the picture.

For visitors who prefer less motion, the camera cuts instead of moving.

## Surprises along the road

`src/world/toys/` holds what the island does with whoever drives around on it. Each surprise is a module of its own. `index.js` says what a module may return and what it gets, and lists those that are on the road:

| Module | Where | What happens |
| --- | --- | --- |
| `bear` | At the start | A bear in a soapbox car races along, crashes, and rides on the roof |
| `apart` | The page of graph paper | The car is taken apart like a drawing. One screw is left over |
| `rub` | Beside the road after it | Whoever pushes the eraser rubs the paint off the world, down to the blueprint |
| `spark` | Under the coils | Lightning. The engine turns out to be a hamster in a wheel |
| `arm` | The workshop | The robot arm picks up a car that comes too close. One that only drives by gets a pat on the roof |
| `parcel` | The shop, and later Redo | A parcel gets into the trunk at 15 and is delivered at 22 |
| `front` | After the shop | A house front falls down exactly around the car |
| `boat` | Any water | A sheet of graph paper folds itself into a boat |
| `bike` | From the finish line to the summit | A red bicycle rides ahead, without a rider |
| `covered` | Past the end of the road | A pencil draws the road on, for as long as somebody drives |
| `views` | At the view of every place | One thing in the picture answers a finger |

They are loaded after the camera has landed behind the car, and their models when the car comes near. The modules in `art/places/toys_*.py` make these models. If one of them fails, only that one is gone. Whoever is driven, with "Drive on" or "Drive for me", gets a short version, and then rides on by itself. Visitors who prefer less motion get a gentle one.

Nobody has to know where they are. At the view of a place and beside the road, a circle of chalk is drawn around what answers a finger. `words.js` holds one line for every surprise. The line is told the first time, the rarest two or three that somebody has found become the last chapter of the ride, and `/visitors` counts them.

Some have a short address, such as [benwoodward.bio/arm](https://www.benwoodward.bio/arm): then the flight ends right in front of it. `src/world/shortcuts.js` says where, and `vercel.json` leads there. Both have to know the same names.

## The two sides of the page

`data-view` on `<html>` says which side is up. `island` fills the window, and nothing scrolls. `story` is the page to read. What is not up cannot be seen or reached.

The address decides: `/` and `/#world` are the island, every other place on the page, such as `/#story` or `/#finland`, is the story. So the back button and links from outside work by themselves. A link to a single sentence, as Google makes them (`/#:~:text=…`), leads to the story in Chrome and Edge. Safari and Firefox do not tell the page about the sentence, so there it leads to the island. A small script in `src/components/world/Hud.astro` turns the page over and remembers how far somebody has read. `src/styles/home.css` hides the other side. For a moment after turning, a click or a tap does nothing, because whoever presses twice does not mean what has just come up.

Safari 26 on the iPhone lets the page show through behind the clock and behind the address, but only where the page goes on. So there the island is higher than the window, by `--beyond-top` and `--beyond-end`, and the window always looks at the same part of it (`data-beyond` on `<html>`). The interface and the camera only know the window, see `src/world/screen.js`. All other browsers color their bars themselves, with the blue of the drawing.

Without scripts, without WebGL 2, and as soon as the island has failed, there is no `data-view`, and both sides stand one below the other. They also do in windows higher than 4000 pixels, which only crawlers have. On paper there is only the story.

`vercel.json` says how long browsers may keep a file. Scripts, fonts, the ground and the places carry a version in their address and are kept for a year. The lists in `public/world/` name those versions, so every visit asks whether they are still the same.

## Photos

The originals are in `src/assets/photos/`. To add one:

1. Save it there under a name that says what it shows, such as `ben-woodward-helsinki-marathon.jpg`. The name becomes its address and should never change.
2. Add it to the list at the top of `scripts/photos.mjs` and run `npm run photos`. This writes every size to `public/photos/`, without the private data that cameras store in a photo, such as time, place and phone.
3. Give it a caption and a description in `src/data/story.ts`, and place it in a chapter. It appears on the page, at that place on the island, in the image sitemap and in the structured data.

The portrait at the top of the page is cut from the photo by the river in Tampere. So that photo is not shown again in its chapter. A photo can also have a second version without its ground, for the island: the list `cutouts` in `scripts/photos.mjs` names them, and their originals are PNG files with a transparent ground.

Addresses that search engines know from the time before are redirected in `vercel.json`.

## Pictures of the island

When the island has changed, its pictures need a refresh:

```sh
npm run drawing                          # the line drawing on the first screen, and what stands in for the island where it cannot run
npm run view -- finland screenshot.png   # a painted view in the story. The one of finland is also the card for shared links
```

`view` starts from a large screenshot of the running island without its interface: 3200 x 1680 pixels, or 2400 x 1500 for the whole island. Take it when all of the island is painted, as it is at the ending. While somebody drives for the first time the far sea is still a drawing. For the whole island the camera is 19 meters further back than at the ending and looks 4 degrees higher, so that the drawn next island is in the picture too. Both write their pictures to `public/island/`. `src/data/poster.ts` holds the names, sizes and descriptions.

## Changing the island

Everything on the island is modeled in Python with Blender's `bpy` (Python 3.13, with `bpy`, `numpy`, `scipy`, `trimesh`, `embreex` and `Pillow`). `art/island.py` holds the plan: the coast, the road and where every place stands. Every file in `art/places/` builds one place on it. From `art/`:

```sh
python island.py              # the shape of the ground, only after a change to the plan
python ground.py              # the ground for the browser, only after island.py
python places/shop.py         # models one place
python bake.py shop ground    # works out how light falls on it, and on the ground around it
python split.py               # packs everything into public/world/
```

Then `npm run drawing`, so that the line drawing on the first screen shows the same island. `art/build/` holds what is only needed in between and is not in the repository. So the first time, build every place once and run `python bake.py all` before `split.py`: what is not baked is missing on the island.

`places/defender.py` draws the car, and `lighter.py` takes away what nobody would miss: it looks at the car from many thousand places and keeps about half of the triangles. That takes a quarter of an hour.

## Visitors

`/visitors` is a private page that shows who came by and what they did on the island: everybody's drives as white lines on the drawing of the first window, the day in a few sentences, the road with its ten places, every visit as a small story, a globe, the hours of the week, and how well the island runs in each browser. Everything on it can be pressed to see only those visits, and a visit that is opened drives once more. While the page is in front it asks `/api/visitors` for news every 15 seconds.

It is plain TypeScript with canvas and SVG, in `src/visitors/`: `main.ts` puts the page together, `visit.ts` holds what follows from the things that were recorded, `tell.ts` every sentence, and `sheet.ts` the drives on the drawing. `scripts/made-up-visits.mjs` invents visits for the tests.

The homepage pings `/api/hit`, which reads the place from Vercel's headers and stores the visit.

After that the page reports every 20 seconds while somebody is there, and once more when they leave: how long they have been there, and on the homepage how they drive. Every report holds everything so far, so only the last one has to arrive. Nothing is kept in the visitor's browser. `src/components/VisitCounter.astro` sends the reports, `src/world/trip.js` collects the drive, `src/lib/trip.ts` lists all that can be in it and lets nothing else through, and `src/lib/way.ts` writes the way of the car in six letters per point.

`src/lib/visits.ts` keeps the newest 1000 visits, every drive for 90 days, and a few totals for good. A visit with a drive of five minutes takes about 40 commands. The free plan of Upstash has 500,000 a month.

Environment variables (see `.env.example`):

- `VISITS_KEY`: the password for `/visitors`. Typed once, then remembered by an httpOnly cookie for six months. `/visitors?key=…` also works and is exchanged for the cookie. Without it the page does not exist.
- `KV_REST_API_URL`, `KV_REST_API_TOKEN`: set by the Upstash Redis integration on Vercel. Without them visits only reach the Vercel logs.
- `VISITS_WEBHOOK_URL`: optional. A Slack or Discord webhook that gets each visit.
