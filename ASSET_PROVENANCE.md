# Where things come from

## Words, facts and photos

- The story, its numbers and its dates come from Ben. $1B is the business line that Ben manages, in Ben's own words. The page does not say what is counted: it is neither called revenue nor a personal result. $500M+ is the GMV of the merchants, $1M an annual run-rate.
- Ben is GM of Storefront at Redo and founded neither. Founder means Pureflow.
- The public name is Ben Woodward. The addresses of the social profiles are older and stay as they are.
- The photos in `src/assets/photos/` come from Ben. Only stray borders were cut off, one detail of the drawing is shown on its own, and for the island the laptop with the Pureflow website was cut out of its white ground. Camera data (time, place, phone) was removed. The structured data names Ben as the maker only where Ben made the picture: the drawing, the machines and the portrait by the river in Tampere.

## Narration

Ben supplied an ElevenLabs voice clone recording and word timings for the biography. The two mono AAC tracks in `public/narration/` are edits of that recording. The full cut keeps the entire performance at its original speed, with brief pauses for scene changes and emphasis. The short cut uses excerpts. Both masters use a 67 Hz high-pass filter, low-mid cuts around 237 and 405 Hz, a gentle lift around 1.5 kHz, a soft treble roll-off and up to 3.65 dB of dynamic de-essing. The raw recording and word timings stay offline.

## The island and the drawings

- The island and its scenery are made for this site by the scripts in `art/` and `src/world/`.
- The Finnish walker's knitwear, hair and coat use two original OpenAI ImageGen studies, `src/world/places/face.webp` and `winter.webp`. The character is an imagined illustration. The cast’s faces are painted procedurally on the 3D heads. The sculpt, tailoring, gait and camera work are made for the island in Three.js.
- The white oval Y on the campus banners is the [BYU Athletics logo](https://byucougars.com/_nuxt/logo.CzI9_ceH.png), stored unchanged in `src/world/streets/byu-oval-y.png`.
- The line drawing of the island, the map, the stamps in the passport and the drawings of single places are made for this site too, from the same data as the island. The grain of the stamps' ink (`public/island/ink.png`) is computed by `scripts/draw-stamps.mjs`. The painted views in the story are pictures of the running island.

## Lettering

- **Literata** (300, and 400 to 500) is retained in the source archive. Copyright 2017 The Literata Project Authors, SIL Open Font License 1.1. It is in `src/styles/fonts/` with its license.
- **National Park** (400, 700) is only on the signs that stand on the island. Copyright 2025 The National Park Project Authors, SIL Open Font License 1.1.
- **Letter Serif** (400, 400 italic) is on these signs too. It is a smaller IBM Plex Serif under another name, as its license asks for changed files. Copyright 2017 IBM Corp., SIL Open Font License 1.1. Both are in `src/world/ui/fonts/` with their license.
- All three hold only the characters this site needs.
- **TWK Lausanne** in `public/fonts/` is the typeface for the site, the written biography, and the drive interface. The files were supplied by the owner. They are licensed, not open source, and this copy grants nobody any rights to them.

## The BW mark

- The monogram was reconstructed as original vector geometry from the owner's selected image-generated concept, then refined with their feedback. `design/brand/` holds the scripts that build and check it.
- `public/brand/bw-reveal.svg` is an original two-stroke reveal of that outline. Its timing is inspired by a reveal in the owner's Operator project. No paths or code were copied.

## Elsewhere

- `src/data/land-dots.json` holds the land of the earth as dots, for the globe on the visitors page. `scripts/drawing/land.mjs` made it from the public domain land outline of Natural Earth, 1:110 million.
