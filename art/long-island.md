# Building the 3.9 km island

The normal site build uses the assets in `public/world`. It needs no Python or Blender installation. To rebuild the road and terrain, work from the repository root and extract a clean copy of the previous packed world. Revision `229bf4b` is the reference for the Finnish village. Never run the conversion on its own output.

```sh
npm ci
mkdir -p art/build/short
git archive 229bf4b public/world | tar -x -C art/build/short
python3.12 -m venv art/build/terrain-env
art/build/terrain-env/bin/python -m pip install numpy==2.6.0 scipy==1.18.1 Pillow==13.0.0
art/build/terrain-env/bin/python art/long_island.py art/build/short/public/world
node scripts/pack-terrain.mjs
npm run test:route
npm run drawing
npm run map
npm run stamps
npm run plates
npm run build
npm run views
npm run build
```

Keep the dev server closed during conversion. The mesh, collision samples and metadata are a matched set. The views command uses Chromium. Set `CHROMIUM_PATH` to the browser executable if needed and `QA_NATIVE=1` to use the host GPU.

After a terrain bake, `node scripts/pack-terrain.mjs` reads `public/world/land.bin` and writes `src/data/terrain-v1.bin` and `src/data/terrain.js`. Keep both generated files together. The site gives the smaller download a content-hashed URL and retains the original for older pages. Run `node scripts/pack-terrain.mjs --check` offline to compare every vertex, normal, triangle index, height and occupancy bit with the original.

The converter calls `art/frontages.mjs` in Node to read the same building footprints, yards and lamp positions as the street renderer. Rebuild the terrain after moving a building, lamp or yard so its foundations, ground colours and pools of light follow it. The converter leaves the original Porvoo ground grid in place.

## Editing the layout

Each row of `districts.json` gives the chapter ID, start of narration in metres, old road interval, new position of that interval, then east and south offsets. Offsets are translations. The packed model vertices, their animation pivots and the road widths retain their scale. The converter reads the existing painted terrain and copies its collision grid under each town. It joins these sections with cubic splines passing through `guideposts.json`. The runtime uses the same table in `src/world/route.js` for camera targets and interactions.

Change the guideposts to move a linking road. For a full refit, edit the control points in `links`, install Shapely in the same environment and add `--design` to the Python command. This rewrites the guideposts and produces a survey drawing. Run the normal command afterwards. New roadside objects in the streets and countryside modules are authored in metres on the new road.

The quay deck spans 232–317 m. The lower road at 939 m passes beneath the high viaduct at 3,031 m. The renderer and collision system share the same road samples. Use a height when placing the car at the crossing so the correct level is selected.

## Checking a change

After building the site, run `node scripts/survey-island.mjs art/build/survey 1` to hold the accelerator from the harbour to the summit. The directory receives JPEGs at one-metre intervals, contact sheets at ten-metre intervals and a `frames.json` log of the actual camera position, road distance and narration time. The car stops at 3,898.5 m. The last two frames capture the closing line. Use a stride of 2, 5 or 10 for a quicker pass. Add `phone` after the stride to check a portrait view.

- Run `npm run test:route` for geometry, the original village and side lanes, both bridge levels, track, visitor encoding and caption checks.
- Use `npm run test:drive` and `npm run test:voyage` for manual and automatic journeys, films, turns, recovery and camera interruptions.
- Use `npm run measure -- phone 20 memory` to sample rendering work in a phone viewport. This measures transferred bytes, estimated graphics allocations and draw counts. Frame rates need a physical device.
- Run `npm run test:page`, `npm run test:paint`, `npm run test:trips` and `npm run test:visitors` against the finished build. The older road in `src/data/island-v2.json` belongs to past visits and should stay fixed.
