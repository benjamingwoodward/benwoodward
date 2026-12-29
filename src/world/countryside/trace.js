// From the observatory, the pencil line of the opening is drawn again in
// light. The old spark, bells and final view share the same 3.2 second run.
import { glow, workshop } from './studio.js';
import { distance } from '../route.js';

export function trace({ road, display }, clock) {
  const since = clock.since('observatory', 'ring', true);
  const from = 2,
    to = distance(1338.6),
    spans = Math.ceil((to - from) / 2);
  const line = workshop(),
    candle = glow(0xffb963),
    bright = glow(0xffe3ab);
  const top = road.at(road.length);
  let strip, marks;

  function make() {
    let left, right;
    for (let i = 0; i <= spans; i++) {
      const s = from + ((to - from) * i) / spans,
        p = road.at(s);
      const width = Math.min(0.95, 0.115 + Math.hypot(p.x - top.x, p.z - top.z) * 0.004);
      const edge = (offset) => {
        const { x, y, z } = road.at(s, offset);
        return [x, y + 0.16 + width * 0.7, z];
      };
      const a = edge(-width),
        b = edge(width);
      if (i) line.face(candle, left, right, b, a);
      left = a;
      right = b;
    }
    strip = display('The road in lamplight', line, Infinity, false);
    for (let i = 0; i < spans; i += 4) {
      const s = from + ((to - from) * i) / spans;
      const { x, y, z } = road.at(s, (i % 8 ? 1 : -1) * (road.width(s) / 2 + 0.3));
      const r = Math.min(1.25, 0.14 + Math.hypot(x - top.x, z - top.z) * 0.006);
      line.profile(
        [x, y + 0.4 + r, z],
        [
          [-r, 0.01, 0.01],
          [0, r, r],
          [r, 0.01, 0.01],
        ],
        bright,
        5,
      );
    }
    marks = display('Lanterns on the bends', line, Infinity, false);
  }

  return (calm) => {
    const t = since();
    if (t < 0.15 || t > 94) {
      if (strip) strip.visible = marks.visible = false;
      return;
    }
    if (!strip) make();
    strip.visible = marks.visible = true;
    const u = calm ? 1 : Math.min(1, (t - 0.15) / 3.2, (94 - t) / 4);
    const reach = Math.floor(spans * u * (0.65 + 0.35 * u * (3 - 2 * u)));
    strip.geometry.setDrawRange(0, reach * 6);
    marks.geometry.setDrawRange(0, Math.floor(reach / 4) * (marks.geometry.index.count / Math.ceil(spans / 4)));
  };
}
