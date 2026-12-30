// A close view of London opens into the same projection as the blueprint.
// Coordinates are the island's x, y (height) and z, all in metres.
import { AWAY, START, VIEWS, eyeOf } from '../air.js';
import { LEAD } from '../telling.js';
import { makeSettlements } from './settlements.js';
import { channel } from './channel.js';
import { drawLondon } from './london.js';

const { cos, sin, min, max, floor, PI } = Math;
const mix = (a, b, u) => a + (b - a) * u;
const clamp = t => min(1, max(0, t));
function ease(t) { const u = clamp(t); return u * u * (3 - 2 * u); }
const chalk = '#cfe3ff';

// The SVG paths are a perspective drawing of a flat island. Intersect each
// sight line with sea level once. Heights taper to zero on the last beat.
export function chart({ land, lines, way, box, relief: [columns, digits] }) {
  const view = box[0] === -VIEWS.wide.wide * 5 ? VIEWS.wide : VIEWS.tall;
  const { look, right, up, ahead } = eyeOf(view);
  const value = (x, y) => parseInt(digits[y * columns + x], 36);
  const ground = ([a, b], flat = false) => {
    const x = a / 10, y = b / 10, distance = -look[1] + AWAY * ahead[1];
    const k = distance / (AWAY * ahead[1] - up[1] * y);
    const axis = i => look[i] + (k - 1) * AWAY * ahead[i] + k * (right[i] * x - up[i] * y);
    let h = 0;
    if (!flat) {
      // Eight metre samples, in steps of 1.5 metres. See lib/relief.ts.
      const u = max(0, min(columns - 1.001, (a - box[0]) / 80));
      const v = max(0, min(digits.length / columns - 1.001, (b - box[1]) / 80));
      const i = floor(u), j = floor(v);
      const row = n => mix(value(i, n), value(i + 1, n), u - i);
      h = 1.5 * mix(row(j), row(j + 1), v - j);
    }
    return [axis(0), h, axis(2)];
  };
  const groups = new Map();
  for (const [key, weight, opacity, points] of lines) {
    const id = [key, weight, opacity].join(' ');
    if (!groups.has(id)) groups.set(id, { key, weight, opacity, strokes: [] });
    const flat = ['sea', 'coast', 'grid', 'note', 'letters'].includes(key);
    groups.get(id).strokes.push(points.map(p => ground(p, flat)));
  }
  const coastline = land.map(path => path.map(p => ground(p, true)));
  // The road is split into SVG segments. Adjacent segments share an end point.
  const road = way.filter(([x, y], i) => !i || x !== way[i - 1][0] || y !== way[i - 1][1]).map(p => ground(p));
  return { view, look, coastline, road, strokes: [...groups.values()], surroundings: makeSettlements(road) };
}

export function survey(ctx, data, ink) {
  const { size: [width, height], high, wide, middle: [cx, cy], plan, pen } = data;
  const { coastline, road, strokes, surroundings, view, look } = ink;
  const scale = 10 * plan[2], lens = AWAY * scale;
  const start = max(1.2, min(high / 33, wide / 37) / scale);
  let x, y, z, sinA, cosA, sinB, cosB, distance, relief;
  const near = 2;
  const project = (a, h, b) => {
    const dx = a - x, dy = h - y, dz = b - z, flat = dx * sinA - dz * cosA;
    const depth = distance + flat * cosB - dy * sinB;
    if (depth < near) return null;
    const k = lens / depth;
    return [cx + (dx * cosA + dz * sinA) * k, cy - (dy * cosB + flat * sinB) * k];
  };

  function trace(paths) {
    ctx.beginPath();
    for (const path of paths) {
      let drawing = false;
      for (const p of path) {
        const screen = project(p[0], p[1] * relief, p[2]);
        if (!screen) { drawing = false; continue; }
        if (drawing) ctx.lineTo(screen[0], screen[1]);
        else ctx.moveTo(screen[0], screen[1]);
        drawing = true;
      }
    }
  }
  const stroke = (ink, w, alpha) => {
    ctx.globalAlpha = clamp(alpha);
    ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.stroke();
  };
  // A travelling, warm nib. Its tail follows the actual bends of the road.
  function drawRoad(t, u) {
    // Follow the first hundred metres at street scale. Only cross the long
    // stretches once they fit on the page.
    const span = .018 * ease((t - .75) / .99) + .034 * ease((t - 1.49) / .71) + .948 * ease((t - 1.88) / 1.48) ** 2.4;
    const tip = span * (road.length - 1);
    const ink = ease((t - .6) / .28), glow = ink * (1 - ease((t - 3.32) / .23));
    if (!ink) return;
    const stride = 2.5 + tip * .066;
    let px, py;
    for (const [amount, weight, alpha, color] of [[Infinity, 2.2, .87, '#fff1d2'], [stride, 8, .15, '#ff9b40'], [stride, 3.4, .95, '#ffc871'], [stride * .27, 1.8, 1, '#fffef1']]) {
      if (!glow && amount !== Infinity) break;
      ctx.beginPath();
      let first = true;
      for (let i = max(0, floor(tip - amount)); i <= Math.ceil(tip); i++) {
        const a = road[i - 1] || road[i], b = road[i], f = min(1, tip - i + 1);
        const p = project(mix(a[0], b[0], f), mix(a[1], b[1], f) * relief, mix(a[2], b[2], f));
        if (!p) { first = true; continue; }
        [px, py] = p;
        if (first) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        first = false;
      }
      stroke(color, weight * min(1, wide / 670 + .35), alpha * (amount === Infinity ? ink : glow));
    }
    if (!glow || px === undefined || px < -100 || px > width + 100 || py < -100 || py > height + 100) return;
    const radius = 27 + 26 * (1 - u);
    const light = ctx.createRadialGradient(px, py, 0, px, py, radius);
    light.addColorStop(0, '#fffde7'); light.addColorStop(.08, '#ffdc92e0'); light.addColorStop(.34, '#ffaf4b55'); light.addColorStop(1, '#ffad3700');
    ctx.fillStyle = light; ctx.globalAlpha = glow;
    ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
  }

  // Diffuse blue light under the first drawing. Cache the wash at half
  // size and fade back to the paper colour before the SVG takes over.
  const wash = new OffscreenCanvas(Math.ceil(width / 2), Math.ceil(height / 2));
  const brush = wash.getContext('2d');
  const light = brush.createRadialGradient(cx / 2, cy * .49, 2, cx / 2, cy * .49, max(width, high) * .31);
  light.addColorStop(0, '#2361a6'); light.addColorStop(.56, '#174081'); light.addColorStop(1, '#061736');
  brush.fillStyle = light; brush.fillRect(0, 0, wash.width, wash.height);
  // Registration marks around the clock are drawn on the same face as
  // its hands. The scale along the arc vanishes with the first close-up.
  function dial(t) {
    if (t > 1.1) return;
    const point = (a, r) => project(-121.35 + sin(a) * r, 22.1 + cos(a) * r, -257.58);
    const fade = 1 - ease((t - .2) / .9);
    ctx.beginPath();
    for (let d = 0; d < 120; d++) {
      const a = d * PI / 60, p = point(a, 2.83), q = point(a, d % 10 === 0 ? 3.09 : d % 5 === 0 ? 2.97 : 2.88);
      if (p && q) { ctx.moveTo(...p); ctx.lineTo(...q); }
    }
    stroke(chalk, 1, .56 * fade);
    ctx.beginPath();
    for (const r of [2.8, 3.12, 3.61]) {
      for (let i = 0; i <= 144; i++) {
        const p = point(i * PI / 72, r);
        if (p) { if (i) ctx.lineTo(...p); else ctx.moveTo(...p); }
      }
    }
    stroke(chalk, .74, .37 * fade);
  }

  // Fine grain is fixed on the sheet so it never shimmers when the camera moves.
  const tile = new OffscreenCanvas(192, 192), grain = tile.getContext('2d');
  const specks = grain.createImageData(192, 192);
  let seed = 430;
  for (let i = 0; i < specks.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const gray = seed >>> 31 ? 240 : 10;
    specks.data[i] = specks.data[i + 1] = specks.data[i + 2] = gray;
    specks.data[i + 3] = (seed >>> 26) / (gray === 240 ? 6 : 3);
  }
  grain.putImageData(specks, 0, 0);
  const texture = ctx.createPattern(tile, 'repeat');
  // Keep the etching above the title, especially as the tower passes behind it.
  const edge = cy + high / 2;
  const shade = ctx.createLinearGradient(0, edge - high * .22, 0, edge + high * .14);
  shade.addColorStop(0, '#10265400');
  shade.addColorStop(.63, '#102654ae');
  shade.addColorStop(1, '#102654ed');
  return t => {
    const u = clamp(t / (LEAD - .1)), face = 1 - ease(t / 1.32);
    // Be wide enough for the far switchbacks before the nib reaches them.
    const move = ease((t - .53) / (LEAD - 1.1)), step = .15 * u + .85 * move;
    const sweep = start ** (1 - step), travel = (1 / sweep - 1 / start) / (1 - 1 / start);
    const zoom = sweep * 7.16 ** face;
    const angle = mix(.48, -START, move) - .34 * face, pitch = mix(.21, view.tilt, move) + .35 * sin(PI * move) - .19 * face;
    sinA = sin(angle); cosA = cos(angle); sinB = sin(pitch); cosB = cos(pitch);
    distance = AWAY / zoom;
    const pan = clamp(high / wide - .6) * ease((t - .4) / .59) * (1 - ease((t - 1.15) / .63));
    x = mix(mix(-117.1, look[0], travel), -121.35, face) + 6 * pan;
    z = mix(mix(-260, look[2], travel), -257.58, face);
    y = mix(mix(18.3, look[1], move), 22.1, face);
    relief = 1 - ease((u - .55) / .42);

    ctx.globalAlpha = .88 * (1 - ease((u - .47) / .51));
    ctx.drawImage(wash, 0, 0, width, height);
    // The fine grid stays registered with the CSS paper beneath the canvas.
    ctx.beginPath();
    for (let i = .5; i < width; i += 22) { ctx.moveTo(i, 0); ctx.lineTo(i, height); }
    for (let i = .5; i < height; i += 22) { ctx.moveTo(0, i); ctx.lineTo(width, i); }
    stroke(chalk, 1, .07);
    trace(coastline);
    ctx.fillStyle = '#2a62c8'; ctx.globalAlpha = .24; ctx.fill();
    for (const { key, weight, opacity, strokes: paths } of strokes) {
      if (u < .17 && ['letters', 'note', 'heights', 'middle', 'grid'].includes(key)) continue;
      const detail = key === 'middle' || key === 'grid' || key === 'heights';
      const strength = detail ? ease((u - .17) / .46) : mix(.5, 1, move);
      trace(paths);
      stroke(chalk, weight * pen * min(1.42, zoom ** .3), strength * opacity);
    }
    channel(ctx, project, t, 1 - ease((u - .36) / .37));
    surroundings(ctx, project, scale * zoom, relief, t);
    ctx.globalAlpha = 1;
    const buildings = 1 - ease((u - .47) / .26);
    dial(t);
    if (buildings > 0) drawLondon(ctx, project, scale * zoom, buildings, t);
    drawRoad(t, u);
    ctx.globalAlpha = 1 - ease((u - .51) / .4);
    ctx.fillStyle = shade; ctx.fillRect(0, edge - high * .22, width, height);
    ctx.globalAlpha = 1 - ease((u - .71) / .27);
    ctx.fillStyle = texture; ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  };
}
