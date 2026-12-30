// Two small craft beyond the quay and a flight of gulls. The water, unlike
// the land, always sits at sea level so the reflections stay on the paper.
const { cos, sin, min, max, PI } = Math;
const cyan = '#c5eaff';

export function channel(ctx, project, t, opacity) {
  if (opacity <= 0) return;
  function stroke(path, weight, strength, fill) {
    ctx.beginPath();
    for (let i = 0; i < path.length; i++) {
      const p = project(...path[i]);
      if (!p) return;
      if (i) ctx.lineTo(...p); else ctx.moveTo(...p);
    }
    ctx.globalAlpha = opacity * strength;
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = cyan; ctx.lineWidth = weight; ctx.stroke();
  }
  function sail(x, z, size, direction) {
    const heave = sin(t * 2.6 + x) * .11;
    const p = (h, v) => [x + direction * (h + t * 1.8) * size, size * (v + heave), z + h * size * .18];
    stroke([p(-4, 1.13), p(5.3, 1.13), p(3.7, .14), p(-3.1, .14)], 1, .99, '#184383');
    stroke([p(.35, .82), p(0, 11.4)], .91, .93);
    stroke([p(-.25, 10.3), p(-.71, 4.8), p(-.25, 1.95), p(-4.3, 1.76)], .96, .89, '#4167a0');
    stroke([p(.49, 8.64), p(4.6, 1.61), p(.75, 1.85)], .96, .9, '#20487e');
    stroke([p(-3.9, .12), p(-8.5, .13), p(-13, .04)], .62, .58);
    for (let i = 0; i < 14; i++) {
      const u = sin(i * 37 + t * 1.95) * 1.2, w = 4.75 - i / 3.1;
      stroke([[x + (u - w + t) * size, 0, z + i * .87], [x + (u + w + t) * size, 0, z + i * .87]], .81, .55 - i * .036);
    }
  }
  sail(-131, -337, 1.14, 1);
  sail(-106, -366, .84, -1);

  for (let j = 0; j < 5; j++) {
    const seconds = t - j * .12;
    const x = -145 - j * 1.34 + seconds * 12, z = -287 + seconds * 3.2 + j * 2.4;
    const y = 23 + 1.45 * cos(j * 2.3) + 3.5 * t + .55 * cos(3 * seconds);
    const flap = .28 + .48 * sin(seconds * PI * 3);
    const p = (u, h) => [x + u * 1.13, y + h, z + u * .35];
    stroke([p(-1, flap), p(-.39, flap * .62 + .17), p(0, 0), p(.39, flap * .62 + .17), p(1, flap)], 1.28, min(1, max(0, 1.4 - t * .48)));
  }
  ctx.globalAlpha = 1;
}
