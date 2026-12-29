// Contact sheets of the moving camera and a log of distance, time and viewpoint.
//   npm run build && QA_NATIVE=1 node scripts/survey-island.mjs out-directory 1
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { openSite } from './island.mjs';
import { full } from '../src/world/voyage/storyboard.js';

const [directory, stride = '5', kind = 'laptop'] = process.argv.slice(2);
if (!directory || !Number.isInteger(+stride) || +stride <= 0 || 10 % +stride !== 0)
  throw new Error('Pass a directory, then a stride of 1, 2, 5 or 10 metres');
const root = resolve(directory);
mkdirSync(root, { recursive: true });
const site = await openSite();
try {
  const page = await site.open({ kind });
  await page.page.keyboard.down('ArrowUp');
  const log = [];
  let target = 0,
    previous = -1,
    stalled = 0;
  while (target <= 3900) {
    const batch = await page.ask(
      async (hand, [distance, step, finish, lastLine]) => {
        const { island, pass, clock } = hand;
        const frames = [];
        for (let k = 0; k < 10; k++) {
          if (distance > 3900) break;
          // The car comes to rest 1.5 m before the end of the road. Capture
          // the final view during the last line, before control returns.
          const arrived = () => (distance > finish ? clock.elapsed >= lastLine : island.at.s >= distance - 0.2);
          await pass(15, { dt: 0.05, blind: true, each: () => arrived() || undefined });
          for (let j = 0; j < 80 && island.stage.files.busy; ++j) await new Promise((done) => setTimeout(done, 20));
          await pass(0.05);
          const { renderer } = island.stage;
          frames.push({
            distance,
            s: island.at.s,
            time: clock.elapsed,
            eye: island.camera.position.toArray(),
            frame: renderer.domElement.toDataURL('image/jpeg', 0.87),
          });
          if (island.at.s < Math.min(distance, finish) - 0.5) break;
          distance += step;
        }
        return frames;
      },
      [target, Number(stride), full.parts.at(-1).to, full.cues.at(-1).from + 2],
    );
    for (const { frame, ...entry } of batch) {
      const { distance, s } = entry;
      stalled = Math.abs(previous - s) < 0.02 ? stalled + 1 : 0;
      if (stalled > 3 || s < Math.min(distance, full.parts.at(-1).to) - 0.5) throw new Error('Stalled at ' + s);
      previous = s;
      writeFileSync(resolve(root, distance + '.jpg'), Buffer.from(frame.split(',')[1], 'base64'));
      log.push(entry);
      target = distance + +stride;
      if (distance % 100 === 0) console.log(distance, Math.round(entry.time));
    }
    writeFileSync(resolve(root, 'frames.json'), JSON.stringify(log));
  }
  if (page.problems.length) throw new Error(page.problems.join('\n'));
} finally {
  await site.close();
}
const aspect = kind === 'phone' ? 390 / 844 : 1280 / 800;
const w = kind === 'phone' ? 108 : 206,
  h = Math.round(w / aspect);
for (let base = 0; base < 3900; base += 600) {
  const cells = [];
  for (let i = 0; i < 60 && base + i * 10 <= 3900; i++) {
    const d = Math.round((base + i * 10) / stride) * stride;
    const input = await sharp(resolve(root, d + '.jpg'))
      .resize(w, h)
      .composite([
        {
          input: Buffer.from(
            `<svg width="45" height="17"><rect width="100%" height="100%" fill="#000a"/><text y="13" x="4" font-size="13" fill="white">${d}</text></svg>`,
          ),
          gravity: 'northwest',
        },
      ])
      .png()
      .toBuffer();
    cells.push({ input, left: (i % 6) * w, top: Math.floor(i / 6) * h });
  }
  await sharp({ create: { width: 6 * w, height: Math.ceil(cells.length / 6) * h, channels: 3, background: 'black' } })
    .composite(cells)
    .jpeg({ quality: 90 })
    .toFile(resolve(root, 'route-' + base + '.jpg'));
}
