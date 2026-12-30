// At street scale London fills the page. At the next scale each town
// has just a few silhouettes, like the little engravings on a coastal chart.
// Coordinates are taken from the quays and blocks in world/places.json.
const { min, max, cos, sin } = Math;
const ink = '#c6e6ff', blue = '#173b79', dark = '#102e62', frost = '#4177b3', ice = '#92bee9', amber = '#ffdb98';
const smooth = n => { const x = min(1, max(0, n)); return x * x * (3 - 2 * x); };

export function makeSettlements(road) {
  const marks = [];
  // Carry the nearest street elevation into each block and keep the road
  // clear. Check the whole route once, including the far side of each bend.
  function place(x, z, radius) {
    let nearest = Infinity, height = 0;
    for (const p of road) {
      const d = (x - p[0]) ** 2 + (z - p[2]) ** 2;
      if (d < radius * radius) return null;
      if (d < nearest) { nearest = d; height = p[1]; }
    }
    return { x, z, height };
  }

  // Gables face west, into the camera. Store shared corners once so the
  // facades and the roof always meet, even while the ground flattens.
  function house(x, z, width, height, style = 'gable') {
    const r = width / 2, site = place(x, z, r + 4);
    if (!site) return;
    const points = [], faces = [], outline = [];
    const pt = (a, y, b) => points.push([x + a, y, z + b]) - 1;
    const polygon = (fill, ...keys) => faces.push([fill, keys]);
    const edge = (...keys) => outline.push(keys);
    const tier = (y, w, d) => [pt(-d, y, -w), pt(-d, y, w), pt(d, y, w), pt(d, y, -w)];
    const floor = tier(0, r, r * 1.17), eaves = tier(height, r, r * 1.17);
    const wall = (a, b) => {
      polygon(blue, a[0], a[1], b[1], b[0]);
      polygon(dark, a[1], a[2], b[2], b[1]);
      polygon(frost, ...b);
    };
    wall(floor, eaves);
    if (style === 'spire') {
      const needle = pt(0, height + 3.2 * r, 0);
      polygon(frost, eaves[0], eaves[1], needle);
      polygon(blue, eaves[1], eaves[2], needle);
      edge(needle, pt(0, height + 4.1 * r, 0));
    } else if (style === 'tower') {
      const crown = tier(height + 3, .62 * r, .62 * r);
      wall(tier(height, .62 * r, .62 * r), crown);
      if (height > 17) edge(pt(0, height + 3, 0), pt(0, height + 9, 0));
      for (const f of [-.44, .44]) edge(pt(-r * 1.17, .9, r * f), pt(-r * 1.17, height - 1, r * f));
    } else {
      const peak = pt(-r * 1.17, height + r, 0), ridge = pt(r * 1.17, height + r, 0);
      polygon(frost, eaves[0], peak, ridge, eaves[3]);
      polygon(blue, peak, ridge, eaves[2], eaves[1]);
      polygon(dark, eaves[0], eaves[1], peak);
      edge(pt(.62 * r, height + .72 * r, r * .3), pt(.62 * r, height + 1.22 * r, r * .3));
      edge(pt(-r * 1.17, height + .25, 0), pt(-r * 1.17, height + r * .58, 0));
      // Etch the doorway, dormer lights and three fine seams in the roof
      // of the foreground cottages. These are the only houses seen close.
      if (z < -200 && x < -100) {
        const jamb = (a, y) => pt(-r * 1.17, y, r * a);
        edge(jamb(-.21, 0), jamb(-.21, 1.95), jamb(.21, 1.95), jamb(.21, 0));
        for (const u of [-.65, 0, .65]) {
          edge(pt(u * r, height + r, 0), pt(u * r, height, r));
          const window = (a, y) => pt((u + a) * r, y, r);
          edge(window(-.14, 1.6), window(-.14, 2.8), window(.14, 2.8), window(.14, 1.6), window(-.14, 1.6));
        }
      }
    }
    const lamps = [-.43, .43].map(u => pt(-r * 1.17, height * .68, u * r));
    marks.push({ ...site, points, faces, outline, lamps, screen: new Array(points.length) });
  }

  // Vancouver's waterside row, the workshop, and the street by the market.
  for (let i = 0; i < 4; i++) house(-138 + i * 5, -225, 4.15, 4.1 + (i % 3) * .9);
  for (let i = 0; i < 3; i++) house(-162 - 3 * i, -215 + 5 * i, 4.6, 5 + i);
  house(0, -211, 8, 6);
  house(16, -218, 6, 6.3);
  house(32, -215, 8, 5);
  for (let i = 0; i < 5; i++) house(124 + i * 8, -248 - sin(i) * 2, 6, 5 + (i % 2) * 2);

  // The belfry and tight rows in Porvoo. Beyond the ridge are the setbacks
  // and spires of Manhattan, only a few strokes at this distance.
  house(21, -5, 5.2, 8, 'spire');
  for (const [x, z] of [[21, 4], [27, 6], [21, 12], [27, 13], [21, 19], [35, 33], [35, 41], [28, 40], [22, 43]]) {
    house(x, z, 4.8, 4.8 + cos(z));
  }
  for (const [x, z, h] of [[-130, 155, 11], [-120, 174, 17], [-111, 164, 25], [-106, 188, 10], [-96, 152, 17], [-94, 170, 12], [-94, 188, 19]]) {
    house(x, z, 7, h, 'tower');
  }

  // Stagger each cluster around a small green. At this altitude the outer
  // rooflines matter more than individual windows.
  for (const [x, z] of [[-195, -82], [-170, -154], [-54, -56], [72, 79]]) {
    for (const [dx, dz] of [[-7, -9], [2, -8], [9, -4], [7, 4], [0, 8], [-9, 7]]) {
      house(x + dx, z + dz, 5.6, 5.3 + 1.6 * sin(dx + x));
    }
  }
  for (const [x, z] of [[-32, -170], [-36, -162], [-30, -155], [-38, -151]]) house(x, z, 5.6, 4.2 + cos(x));

  // Three ridges. Each summit is a small copperplate vignette with a light
  // snow line, a dark cirque and broken hatching down the shaded face.
  for (const [x, z, summit] of [
    [-38, -101, 22], [-28, -84, 33], [-34, -69, 20],
    [-190, -103, 21], [-200, -96, 14],
    [-68, 107, 23], [-60, 119, 34], [-54, 136, 19],
  ]) {
    const site = place(x, z, summit * .54);
    if (site) marks.push({ ...site, summit });
  }
  const ridge = new Path2D('M-38 0l10-7 3-5 6-3 6-10 3-1 8-12 5 4 9 14 5 2 4 7 12 9 5 2 -15 -2 -13 3 -11 -2 -15 3 -10 -3Z');
  const cirque = new Path2D('M-2-38l5 4 9 14 5 2 4 7 12 9 5 2 -15 -2 -13 3 -7 -6 5 1 -7 -13 2 -2 -6 -9 3 -1Z');
  const snow = new Path2D('M-13-25l3-1 8-12 5 4 5 8 -6 -4 -2 4 -3 -5 -7 12 1 -6Z');
  const cuts = new Path2D('M-28-3l10-8 -4 6 14-14 -4 7 5-4 M-11-5l7-9 -2 7 4-5 M9-23l7 12 M10-16l7 10 M17-13l9 9 M-32 3l10 1 M3 4l15-1');

  // Sparse copses on the inside of bends. A spiral gives each tree some
  // breathing room and breaks up a straight edge without any frame noise.
  for (const [x, z, n] of [
    [-116, -229, 6], [-95, -232, 11], [-76, -225, 5], [-50, -209, 10],
    [-138, -165, 6], [-114, -159, 6], [-141, -135, 8], [-88, -138, 8],
    [-26, -221, 6], [41, -178, 9], [56, -224, 6], [119, -201, 10],
    [18, -18, 5], [44, 12, 12], [55, 48, 9], [-49, -25, 7],
    [-151, -95, 10], [-190, -37, 8], [-120, -45, 6], [-58, -75, 8],
    [-203, -66, 7], [-23, -56, 8], [-147, -173, 5], [79, 108, 8],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + x, r = Math.sqrt(i) * 3.8;
      const site = place(x + r * cos(a), z + r * sin(a), 6.9);
      if (site) marks.push({ ...site, spruce: 5 + 2.3 * sin(2 * i + z) });
    }
  }
  // The eye moves to the west as the shot opens up. Use a stable order so
  // adjacent ink strokes cannot swap places during the turn.
  marks.sort((a, b) => b.x - a.x + (a.z - b.z) * .3);

  return (ctx, project, scale, relief, time) => {
    const alpha = smooth((time - .57) / .72) * (1 - smooth((time - 2.83) / .66));
    if (!alpha) return;
    const transform = ctx.getTransform(), w = ctx.canvas.width / transform.a, h = ctx.canvas.height / transform.d;
    const weight = min(1, .48 + scale * .061);
    ctx.save();
    for (const { x, z, height, spruce, summit, points, faces, lamps, outline, screen } of marks) {
      const y = relief * height;
      const foot = project(x, y, z);
      if (!foot || foot[1] < -45) continue;
      const [a, b] = foot;
      if (summit) {
        const tip = project(x, y + summit, z);
        if (!tip) continue;
        const unit = (b - tip[1]) / 38;
        if (unit < .1 || a < -40 * unit || a > w + 40 * unit || tip[1] > h + 2) continue;
        ctx.save();
        ctx.translate(a, b);
        ctx.scale(unit, unit);
        ctx.globalAlpha = alpha * .93;
        ctx.fillStyle = blue; ctx.fill(ridge);
        ctx.fillStyle = dark; ctx.fill(cirque);
        ctx.fillStyle = ink; ctx.fill(snow);
        ctx.lineWidth = weight / unit;
        ctx.strokeStyle = ink; ctx.stroke(ridge);
        ctx.lineWidth *= .81;
        ctx.strokeStyle = ice; ctx.stroke(cuts);
        ctx.restore();
        continue;
      }
      if (a < -75 || a > w + 75 || b > h + 130) continue;
      if (spruce) {
        const tip = project(x, y + spruce, z);
        if (!tip) continue;
        const size = b - tip[1];
        if (size < 1) continue;
        const r = size * .235, lean = tip[0] - a;
        ctx.globalAlpha = alpha * .72 * smooth(size / 6);
        ctx.fillStyle = dark;
        ctx.strokeStyle = ice; ctx.lineWidth = weight * .86;
        ctx.beginPath();
        ctx.moveTo(...tip);
        ctx.lineTo(a + .46 * lean + .72 * r, b - size * .46);
        ctx.lineTo(a + .49 * lean + .42 * r, b - size * .49);
        ctx.lineTo(a + .13 * lean + r, b - size * .13);
        ctx.lineTo(a + .18 * lean, b - size * .18);
        ctx.lineTo(a + .13 * lean - r, b - size * .13);
        ctx.lineTo(a + .49 * lean - .42 * r, b - size * .49);
        ctx.lineTo(a + .46 * lean - .72 * r, b - size * .46);
        ctx.closePath(); ctx.fill();
        ctx.moveTo(a, b); ctx.lineTo(a + .58 * lean, b - size * .58);
        ctx.stroke();
        continue;
      }
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        screen[i] = project(p[0], y + p[1], p[2]);
      }
      if (screen.includes(null)) continue;
      ctx.globalAlpha = alpha * .9;
      ctx.strokeStyle = ink; ctx.lineWidth = weight;
      for (const [fill, keys] of faces) {
        ctx.beginPath(); ctx.moveTo(...screen[keys[0]]);
        for (let j = 1; j < keys.length; j++) ctx.lineTo(...screen[keys[j]]);
        ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
      }
      ctx.beginPath();
      for (const keys of outline) {
        ctx.moveTo(...screen[keys[0]]);
        for (let j = 1; j < keys.length; j++) ctx.lineTo(...screen[keys[j]]);
      }
      ctx.strokeStyle = ice; ctx.lineWidth = weight * .78; ctx.stroke();
      ctx.fillStyle = amber;
      const u = min(2.1, .27 * scale);
      for (const k of lamps) ctx.fillRect(screen[k][0] - u / 2, screen[k][1] - u, u, 2 * u);
    }
    ctx.restore();
  };
}
