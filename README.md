# Ben Woodward

[Ben Woodward’s personal site](https://www.benwoodward.bio/) opens with a painted 3D island. A 3.9 km road climbs through ten chapters, from the six cities of a childhood by the sea to the observatory on the summit, and every chapter tells a part of the story. On the other side of the page the same story stands in words and photos, as plain HTML that needs no script.

Built with [Astro](https://astro.build) and [three.js](https://threejs.org). It runs on [Vercel](https://vercel.com) with the default settings for Astro.

## Commands

```sh
npm ci
npm run dev             # work on the site, at localhost:4321
npm run check           # types
npm run build           # the finished site, in .vercel/output
npm run test:page       # checks the finished homepage, and the page for wrong addresses
npm run test:listen     # checks transcript timing, reading layout and real AAC playback in Chrome
npm run test:route      # checks the packed world, including the original Porvoo grid and both road levels
npm run test:drive      # drives the whole island by itself, on every road
npm run test:voyage     # compares both scripts and tests the cameras and player
npm run test:return     # checks the line back to the story, road crossings and rejoining
npm run test:finds      # checks the twelve side stops and local passport records
npm run test:toys       # checks the names of models, sounds and actions used by the island
npm run test:ambience   # checks all six loops, spatial mixing, seeking and mute
npm run test:paint      # checks that no brushstroke is black, on four kinds of graphics cards
npm run test:visitors   # checks the private visitors page, with made-up visits
npm run test:trips      # checks what is recorded of a visit and a drive, with made-up ones
npm run measure         # drives the whole road and counts what its pictures ask of a phone
```

They need Node 22.18 or newer: some scripts read TypeScript files directly.

The browser tests use the last build, so build first. `npx playwright install chromium` downloads Chromium, or `CHROMIUM_PATH` names one that is already there. With `QA_OUTPUT` set to a folder they also leave screenshots. On a busy machine, `QA_PATIENCE=5` makes their time limits five times as long. The route, finds and toys checks run directly in Node.

## Where things are

| Path | What |
| --- | --- |
| `src/data/story.ts` | The written story with its photos: the short one, the three acts and their ten chapters. The article, the image sitemap and the structured data read it from here. |
| `src/data/chapters.ts` | The same ten chapters on the road: where they begin, what the island says at which meter or second, and the view at every ring. |
| `src/data/profile.ts` | The current role and the links to other sites. |
| `src/data/search.ts` | Title, description and structured data for search engines. |
| `src/components/Article.astro`, `Chapter.astro` | The written story. `src/scripts/album.ts` shows its photos large. |
| `src/components/World.astro` | The first screen. `src/scripts/start-world.ts` decides when the island starts. |
| `src/components/world/`, `src/world/ui/` | The interface over the island: the opening, the words on the road, the line of time, the three sheets of paper (map, passport, a closer look), the ending. |
| `src/world/`, `public/world/` | The island and its files. The scripts in `art/` model it. |
| `src/styles/base.css` | Colors, lettering and spacing, shared by the article and the island. |
| `scripts/older-browsers.mjs` | Part of the build: writes some styles a second time for browsers that are a few years old. |
| `src/pages/visitors.astro` | The private visitors page. |
| `src/pages/404.astro` | What a wrong address shows. |

`ASSET_PROVENANCE.md` says where photos, fonts and drawings come from. `SEO_REVIEW.md` says what the page tells search engines, and `QA_REPORT.md` what was checked.

## How the first screen starts

The title, introduction, “Start the drive” and “or read my story” are available from the first frame. A 3.6-second shot pulls back from the clock above the London waterfront. A gold line follows the route as the view rises over the island and settles on the map. The clock, terraces, wheel, gulls, and boats are drawn in perspective in a worker. `src/world/ui/alive/survey.js` projects both the road and terrain from the same plan as the drive. The last frame lines up with the static SVG beneath it in both orientations.

`src/components/world/Lead.astro` handles the transition and speeds up the shot when a visitor starts early. A click on the picture, swipe, scroll or driving key works too. If animation is unavailable, the static island is there immediately. Reduced motion skips the camera move and the pencil.

The island waits for a click if the visitor prefers less motion, saves data or has a slow connection, and if a phone has ended the page once while the island ran, because it may have too little memory for it. It does not load for somebody who came for the story, unless they turn the page over, and not in a browser without WebGL 2. There the finished drawing takes its place. If the island gets lost on the way, the page says so and offers another try.

On the first press of “Start the drive”, the view moves toward the starting point on the map. One brushstroke reveals the coast at sunrise. The camera banks in from the sea toward London, skims the treetops and settles behind the Defender. The flyover lasts 5.7 seconds once the island is ready. The route in `src/world/film.js` gives loading priority to the four areas around the driveway. The rest of the island unfolds during the drive. Visitors can skip the opening, and reduced motion or low memory bypasses it. On `/ride`, “Watch the drive” starts automatic driving on landing.

`#world` carries its state as `data-state`: `poster`, `ask`, `loading`, `live` or `off`. When it is `off`, `data-why` says the reason.

## Watching the story

Choose **Drive the story** to drive through all ten chapters. Holding the accelerator or choosing **Drive for me** takes about 9 minutes 30 seconds. The car picks up speed between towns and slows for bends. If you pull over, Ben finishes the current caption and waits for you. Eight brief camera moves follow the text. Turning, braking or tapping returns the camera to the car. **Explore freely** keeps the original stops and local narration.

During the narrated drive, you can steer a little and let the car ease back into its lane. With **Drive for me** on, tap a left or right arrow or make a small sideways drag to adjust your position. Hold a turn or press either pedal to take the wheel.

If you leave the road, follow the gold line through the open circle and keep driving. The arrows follow the road for another 22 meters and fade ahead of you. Ben finishes the current caption and waits for you to rejoin the stretch you left, even if you cross another part of the route. **Drive for me** can also pick up there. The guide stays hidden during films, free exploration and after the summit.

**Full film** takes 9 minutes 30 seconds and **Short film** takes 4 minutes 30 seconds. The addresses `/#world/full` and `/#world/short` select a film on landing. The shorter edit cuts across stretches between towns. The address `/#world/ride` starts automatic driving.

The long drive and full film share the paragraphs in `src/data/story.ts`. The short film uses excerpts of those same captions. Free exploration uses the separate lines in `src/data/chapters.ts`. The route has 16 side roads including the garage drive. In `src/world/voyage/`, `playback.js` maps the full recording and its captions to the animation times in `storyboard.js`. Edit camera positions in `shots.js` and the driving pace and interruptions in `driven.js`.

Press Space or K to pause, J or L to move ten seconds back or forward, and C to change cameras. A mouse over the timeline previews the chapter and time on larger screens. The chapter menu and map both seek within the film. Steering or pressing Escape returns the wheel.

The arrows beside the captions and the `[` and `]` keys let you reread earlier lines. **Back to current** returns to the same shot and preserves a deliberate pause. **Watch the story** offers the last saved film or driving position on this device. The microphone toggles Ben’s recorded narration. The speaker mutes all sound. Both preferences stay on this device.

**Listen to my story** opens the same recording on the reading page. It loads on demand, plays without the island soundscape and saves its own listening position and speed. Tap any word to seek or minimize to keep reading. The text comes from the chapter paragraphs. Each chapter in `src/data/spoken-words.json` contains one row per displayed phrase, with a start and end in milliseconds for each printed word. Timings follow the continuous edit, including its added pauses. The recording aligned “well acquainted”, “fifty percent” and “door to door” as single units, so their internal word boundaries are estimated. After changing the text or recording, check the timings with `npm run test:listen` after a build. Set `CHROMIUM_PATH` to a Chrome executable with AAC playback.

The drive and full film stream `public/narration/ben-journey.m4a`. The short film streams `ben-short.m4a`. Check the voice against both edits after a script or timing change. The short cut uses chapter-relative times and zero-based caption and sentence numbers in `excerpts`. The player in `reader.js` keeps the island sounds low through breaths between sentences.

To check the movie on a local GPU, set `QA_NATIVE=1` when running `npm run test:voyage`. By default the test uses software rendering, like the other driving checks.

## Exploring freely

`src/data/chapters.ts` is the script for free exploration. A line of it (`beat`) belongs to a meter of the road (`s`) or to so many seconds after the car has reached the ring of its chapter (`after`). `src/world/clock.js` keeps these clocks, and everything that moves on the island goes by them too (`src/world/acts.js`). `src/world/ui/beats.js` shows one line at a time. Lines marked `aside` are only for those who take their time.

There is a ring on the road in every chapter. The first time, the car brakes by itself and stands on it, and the camera leaves it for a view of the place. `src/world/views.js` fits these views to wide and to upright windows, `src/world/scenic.js` finds a way to them past houses and trees, and `src/world/arrival.js` decides when they come and go. A new press on a key, a pull, a tap, the wheel, Escape or "Drive on" drives on, and the camera comes back behind the car.

Most rings have a moment: a drawing gets up, a parcel slides into the trunk, a door opens in the snow. What moves by itself is written beside its model (`K.act` in `art/chapters/place.py`), and `src/world/acts.js` runs it by the clock of the ring, `src/world/clock.js`. What has to know more, such as the two lanterns that keep their distance from the car, has a module in `src/world/places/`. A place somebody has seen stays the way they left it.

Side roads need no button. Whoever turns the wheel a little in front of one has chosen it (`src/world/forks.js`), the car blinks (`src/world/indicator.js`), and the help with steering takes it from there, also back onto the main road. In the mountains that leads to the loop, where laps are counted (`src/world/places/laps.js`), and to the lift, which carries the car up to the snow run (`src/world/places/lift.js`). At the crossroads it leads down Wall Street, where the cabs stop for the car (`src/world/places/newyork.js`).

"Drive for me" (`src/world/auto.js`) takes the car from the start to the summit in just under five minutes. How fast it goes where, and how long it stands at each ring, is in `src/data/chapters.ts` as well. Whoever touches the keys has the wheel again.

At the summit the whole road lights up in gold behind the car. After the last words the camera rises over the island, and out on the sea a pen draws the next one (`src/world/look/drawing/next.js`).

The map (M) traces your drive and lets you revisit the ten chapters and the side stops you have discovered. Tap a new stamp or press P to open the passport. On the route page, **Keep this page** saves a 1080 × 1350 PNG with your route and up to two recent stamps. The browser draws it locally. A signature appears only if you select **Include signature**.

At a ring and beside some places off the road, **Look closer** (L) shows the photos there or a drawing. The three sheets share their controls in `src/world/ui/papers.js`. Regenerate their artwork after changing a building.

```sh
npm run map                              # the island on the map, wide and tall
npm run stamps                           # the stamps in the passport
npm run plates                           # the places without a photo, large
```

In reverse the camera swings around to the front of the car and looks where it is going. Left stays left in the picture.

Every chapter has its own hour and weather, see `src/world/light.js`. Whoever leaves the road finds lakes, one of them frozen, and lanes to places that the story only mentions.

For visitors who prefer less motion, the camera cuts instead of moving.

## Off the road

Whoever leaves the road finds twelve small places. `src/data/finds.ts` is their table: where each of them is, what the camera shows there, and what it says. The browser remembers them (`src/world/passport.js`).

What can happen to somebody besides has one line in `src/data/notes.ts`. The surprises of the workshop are in `src/world/toys/`, and only load when a car comes near: `yard.js` holds them together. What waits in the water is in `src/world/sea/`.

## The two sides of the page

`data-view` on `<html>` says which side is up. `island` fills the window, and nothing scrolls. `story` is the page to read. What is not up cannot be seen or reached.

The address decides: `/` and `/#world` are the island, every other place on the page, such as `/#story` or `/#arctic`, is the story. So the back button and links from outside work by themselves. A link to a single sentence, as Google makes them (`/#:~:text=…`), leads to the story in Chrome and Edge. Safari and Firefox do not tell the page about the sentence, so there it leads to the island. `/#world/arctic` is the island too, and it goes to that place. The words "Drive there" under a painting lead there, and so do short addresses such as `/arctic`. `/read` is the story. A small script in `src/components/world/Hud.astro` turns the page over and remembers how far somebody has read. `src/styles/home.css` hides the other side. For a moment after turning, a click or a tap does nothing, because whoever presses twice does not mean what has just come up.

Safari 26 on the iPhone lets the page show through behind the clock and behind the address, but only where the page goes on. So there the island is higher than the window, by `--beyond-top` and `--beyond-end`, and the window always looks at the same part of it (`data-beyond` on `<html>`). The interface and the camera only know the window, see `src/world/screen.js`. All other browsers color their bars themselves, with the blue of the drawing.

Without scripts, without WebGL 2, and as soon as the island has failed, there is no `data-view`, and both sides stand one below the other. They also do in windows higher than 4000 pixels, which only crawlers have. On paper there is only the story.

`vercel.json` says how long browsers may keep a file. Scripts, fonts, the ground and the places carry a version in their address and are kept for a year. The lists in `public/world/` name those versions, so every visit asks whether they are still the same.

## Photos

The originals are in `src/assets/photos/`. To add one:

1. Save it there under a name that says what it shows, such as `ben-woodward-helsinki-marathon.jpg`. The name becomes its address and should never change.
2. Add it to the list at the top of `scripts/photos.mjs` and run `npm run photos`. This writes every size to `public/photos/`, without the private data that cameras store in a photo, such as time, place and phone.
3. Give it a caption and a description in `src/data/story.ts`, and place it in a chapter. It appears on the page, at that place on the island, in the closer look at that place, in the image sitemap and in the structured data. Which sentences stand beside it there: `src/data/closer.ts`.

The portrait at the top of the page is cut from the photo by the river in Tampere. So that photo is not shown again in its chapter. A photo can also have a second version without its ground, for the island: the list `cutouts` in `scripts/photos.mjs` names them, and their originals are PNG files with a transparent ground.

Addresses that search engines know from the time before are redirected in `vercel.json`.

## Pictures of the island

When the island has changed, its pictures need a refresh:

```sh
npm run drawing                          # the line drawing on the first screen, and what stands in for the island where it cannot run
npm run build && npm run views           # the painted views in the story, one for each place, the whole island in the morning, and the card for shared links
npm run views -- city card               # only these
npm run views -- --try some/folder city  # a small one to look at, which changes nothing
```

`views` opens the island in a browser nobody sees, drives to every place, looks at it and takes its picture in every size. It takes about five minutes, and longer on a busy machine. The list `TAKEN` at its top says from where. Both write their pictures to `public/island/`. `src/data/poster.ts` holds the names, sizes, captions and descriptions, so read those again after a place has changed. The card is half a drawing and half a painting, as the island is while somebody drives. All scripts that hold the island in the hand use `scripts/island.mjs`.

## Changing the island

The [3.9 km island build](art/long-island.md) carries the original sets onto the longer route. Use that workflow to reproduce the shipped assets. `src/world/streets/` adds close detail and moving characters. `src/world/countryside/` builds the intervening scenery.

### Original models

The first version of each town was modeled in Python with Blender’s `bpy` in `art/`. The commands below regenerate that source world. Packing the source directly into `public/world` replaces the longer road, so keep a separate working copy for Blender changes.

- `layout.py` is the plan: coast, heights, the road, where the ten chapters lie. It writes `layout.json`, and `island.py` makes the ground from that. `places/` holds what belongs to no chapter: lakes, bridges, woods, far islands.
- `chapters/` holds the ten chapters with all that stands and moves in them, one file each in `chapters/places/`. The cities of the first chapter are in `chapters/cities/`.
- `first/` is the first island, half as wide. The Finnish town, the workshop and the car still come from there, so it has to be built once.

`kit.py` and `parts.py` are the tools all of them work with, `views.json` lists the cameras that need a free view.

```sh
export PYTHON=/path/to/python                # 3.13, with bpy, numpy, scipy, trimesh, embreex and Pillow

art/build.sh --first                         # once. It takes long, because of the car
art/build.sh --all                           # the whole island. About a quarter of an hour
art/build.sh harbor london                   # only these chapters. About three minutes

npm run world -- art/build/world             # packs the ground and all places into public/world/
node scripts/pack-terrain.mjs                # refreshes the smaller terrain file in src/data/
node scripts/pack-terrain.mjs --check        # compares every decoded value with the original
npm run drawing                              # so that the line drawing on the first screen shows the same island
```

`build.sh` leaves a raw world in `art/build/world`, a folder with one file for each thing and with the light that falls on it. The site gets a smaller version: `scripts/pack-world.mjs` says what it leaves out and why. `src/data/chapters.ts` holds the road: where every chapter begins, where its ring lies, what the camera shows there and what is said on the way.

## Visitors

`/visitors` is a private page that shows who came by and what they did on the island: everybody's drives as white lines on the drawing of the first window, the day in a few sentences, the road with its ten places, the places off the road that were found, every visit as a small story, a globe, the hours of the week, and how well the island runs in each browser. Everything on it can be pressed to see only those visits, and a visit that is opened drives once more. While the page is in front it asks `/api/visitors` for news every 15 seconds.

It is plain TypeScript with canvas and SVG, in `src/visitors/`: `main.ts` puts the page together, `visit.ts` holds what follows from the things that were recorded, `tell.ts` every sentence, and `sheet.ts` the drives on the drawing. `scripts/made-up-visits.mjs` invents visits for the tests.

Before this island there was a smaller one with another road. Its drives are told and drawn as they were, from what is written in `src/lib/first-island.ts`. That file can go when the last of them has left the store.

The homepage pings `/api/hit`, which reads the place from Vercel's headers and stores the visit.

After that the page reports every 20 seconds while somebody is there, and once more when they leave: how long they have been there, and on the homepage how they drive. Every report holds everything so far, so only the last one has to arrive. Nothing is kept in the visitor's browser. `src/components/VisitCounter.astro` sends the reports, `src/world/trip.js` collects the drive, `src/lib/trip.ts` lists all that can be in it and lets nothing else through, and `src/lib/way.ts` writes the way of the car in six letters per point.

`src/lib/visits.ts` keeps the newest 1000 visits, every drive for 90 days, and a few totals for good. A visit with a drive of five minutes takes about 40 commands. The free plan of Upstash has 500,000 a month.

Environment variables (see `.env.example`):

- `VISITS_KEY`: the password for `/visitors`. Typed once, then remembered by an httpOnly cookie for six months. `/visitors?key=…` also works and is exchanged for the cookie. Without it the page does not exist.
- `KV_REST_API_URL`, `KV_REST_API_TOKEN`: set by the Upstash Redis integration on Vercel. Without them visits only reach the Vercel logs.
- `VISITS_WEBHOOK_URL`: optional. A Slack or Discord webhook that gets each visit.
