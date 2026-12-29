// Just after the lighthouse, catch a second glimpse of it on a wet canvas.
// Everything, including the painting, shares the coast's light and paper.
import { choose, glow, seeds, sides, tau, workshop } from './studio.js';

const iron = 0x294451, brass = 0xe3ac63, oak = 0xad7046, walnut = 0x734232;

// A half-round lookout on the seaward side. The retaining wall goes all
// the way down to the real cliff face, which falls away very steeply here.
function ledge(ctx, b, at) {
  const r = seeds(3580), grey = [0x80777c, 0x716b77, 0x625d6e, 0x686775];
  const rim = (i, inset, y) => {
    const a = (i / 12 - .5) * Math.PI;
    return at((2.87 - inset) * Math.cos(a), y, (2.26 - inset) * Math.sin(a));
  };
  const center = at(0, 0, 0);
  let last;
  for (let i = 0; i <= 12; i++) {
    const [x, y, z] = rim(i, .24, 0);
    // Bury the footing past the coarser triangles at the top of the bank.
    const foot = ctx.height(x, z) - y - 1.38;
    const row = [rim(i, .24, foot), rim(i, .19, -.49), rim(i, .07, -.32),
      rim(i, .07, -.19), rim(i, 0, -.15), rim(i, 0, -.022), rim(i, .03, 0)];
    if (last) {
      const colors = [choose(r, grey), 0x827677, 0x544f60, 0x494556, 0xb7a496, 0xd3bba2];
      b.skin([last, row], (_, j) => colors[j], false, false);
      b.face(choose(r, [0x958883, 0x9c8b82, 0xa8978a]), center, last.at(-1), row.at(-1));
    }
    last = row;
    if (i % 2) continue;
    b.rod(rim(i, .15, -.04), rim(i, .15, .79), .046, iron, 5);
    b.profile(rim(i, .15, .78), [[0, .072], [.055, .072], [.105, .016]], brass, 5);
    if (i) {
      b.rod(rim(i - 2, .15, .76), rim(i, .15, .76), .032, iron, 4);
      b.rod(rim(i - 2, .15, .36), rim(i, .15, .36), .018, iron, 4);
    }
  }
  // The straight side meets the grass. Only the exposed edge needs a lip.
  b.face(0x897775, rim(0, .03, 0), rim(12, .03, 0), rim(12, .03, -.4), rim(0, .03, -.4));
}

// A few broad strokes over the linen. Leave raw canvas showing through
// at the bottom, as though the painter has only just begun on the water.
function seascape(b, at) {
  const p = (x, y, layer) => at(x, 1.39 + y, .03 - .11 * y + layer * .004);
  const dab = (color, layer, points, light = .077) => {
    b.face(glow(color, light), ...points.map(([x, y]) => p(x, y, layer)));
  };
  const ground = [[-.75, -.51], [.75, -.51], [.75, .51], [-.75, .51]];
  b.skin([-12, 0].map((layer) => ground.map(([x, y]) => p(x, y, layer))), 0xeed7b8, true);
  const sky = [0x5362a0, 0x9873b5, 0xe9868c, 0xffb474, 0xc46784, 0x956298, 0x425780];
  const rows = [[.482, .485], [.39, .28], [.238, .18], [.13, .096],
    [.021, .018], [-.08, -.056], [-.22, -.203], [-.452, -.351]];
  b.skin(rows.map(([a, z]) => [p(-.715, a, 1), p(.715, z, 1)]),
    i => glow(sky[i], .11), false, false);
  dab(0x3d4567, 2, [[-.714, .043], [-.18, -.14], [.044, -.322], [-.714, -.313]]);
  dab(0x254254, 3, [[-.715, -.044], [-.418, -.08], [-.028, -.333], [-.714, -.41]]);
  // Reflected light trails down through the last patch of unpainted sea.
  const r = seeds(39);
  for (let i = 0; i < 13; i++) {
    const x = .28 + .13 * r(), y = -.02 - .032 * i, w = .045 + .12 * r();
    dab(i % 3 ? 0xffad78 : 0xffdf9e, 3, [[x - w, y], [x + w, y + .02], [x + w * .5, y - .01]]);
  }
  const moon = (i) => p(.36 + .083 * Math.cos(i * tau / 9), .208 + .083 * Math.sin(i * tau / 9), 4);
  for (let i = 0; i < 9; i++) b.face(glow(0xffedbc, .29), p(.36, .208, 4), moon(i), moon(i + 1));
  const tower = (i, side) => p(-.324 + side * (.094 - .009 * i), -.114 + i * .091, 5);
  b.skin(Array.from({ length: 5 }, (_, i) => sides.map(e => tower(i, e))),
    i => glow(i % 2 ? 0xc3423e : 0xffeac4, .163), false, false);
  dab(0x262d4b, 6, [[-.411, .25], [-.23, .25], [-.25, .345], [-.394, .345]]);
  dab(0xffd082, 7, [[-.372, .267], [-.274, .267], [-.274, .325], [-.372, .325]], .36);
  dab(0x63363f, 7, [[-.422, .346], [-.321, .415], [-.218, .346]]);
}

function easel(b, at, yaw) {
  const box = (x, y, z, w, h, d, paint) => b.box(at(x, y, z), [w, h, d], paint, yaw);
  for (const side of sides) {
    b.rod(at(side * .582, 0, .092), at(side * .185, 1.82, -.139), .062, oak, 4, .048);
    b.rod(at(side * .53, .232, .061), at(0, .232, -.664), .016, iron, 4);
  }
  b.rod(at(0, 0, -.79), at(0, 1.736, -.17), .06, walnut, 4);
  b.rod(at(0, .54, -.03), at(0, 2.146, -.153), .069, oak, 4, .053, true);
  seascape(b, at);
  box(0, .842, .092, 1.41, .077, .327, oak);
  box(0, .877, .248, 1.41, .061, .027, walnut);
  box(0, 1.91, -.039, .283, .071, .176, walnut);
  // A hooded brass clip light. Its shade stays below the horizon.
  b.rod(at(0, 2.109, -.137), at(0, 2.109, .174), .019, brass, 5);
  box(0, 2.063, .158, .44, .095, .15, iron);
  box(0, 2.013, .163, .388, .016, .123, glow(0xffda8b, .58));
  // The last colours mixed for the tower are still out on the tray.
  for (const [i, c] of [0xd44535, 0xffca76, 0xf6dfcb, 0x598c95, 0x343764].entries())
    b.profile(at(-.354 + i * .148, .879, .158), [[0, .059, .04], [.039, .048, .027]], c, 5);
  const jar = .614;
  b.profile(at(jar, .877, .151), [[0, .075], [.174, .084], [.183, .088]], i => i ? brass : iron, 7);
  for (let i = -1; i < 3; i++) {
    const angle = (i - .3) * .09, tip = 1.325 - .053 * Math.abs(i);
    b.rod(at(jar, .931, .15), at(jar + angle, tip, .15), .014, i ? oak : brass, 4);
    b.rod(at(jar + angle, tip, .15), at(jar + angle * 1.2, tip + .084, .15), .024, 0xf0dfbb, 4, .009);
  }
}

export function watch(ctx) {
  const b = workshop(), { x, y, z, yaw } = ctx.road.at(3580, 3.12);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (u, v, w) => [x + c * u + s * w, y + .092 + v, z - s * u + c * w];
  ledge(ctx, b, at);
  // Turn the canvas a little towards the driver, just inside the rail.
  const angle = -.406, a = Math.cos(angle), d = Math.sin(angle);
  const studio = (u, v, w) => at(1.433 + a * u + d * w, v, -.347 - d * u + a * w);
  easel(b, studio, yaw + angle);
  // A folding stool, a red canvas seat and two crossed ash legs at each end.
  for (const e of sides) for (const f of sides)
    b.rod(studio(.183 + e * .204, .013, 1 + f * .192), studio(.183 + e * .204, .499, 1 - f * .184), .024, oak, 4);
  for (const e of sides) b.rod(studio(-.072, .489, 1 + e * .182), studio(.435, .489, 1 + e * .182), .028, brass, 5);
  b.skin([-.18, 0, .18].map(w => sides.map(e => studio(.183 + e * .236, w ? .515 : .481, 1 + w))),
    0xc7573c, false, false);
  ctx.solids?.add({ m: 'wall', at: at(1.42, -.59, 0), w: 2.08, d: 2.68, h: 2.52, ax: [c, 0, -s] });
  ctx.display('The unfinished lighthouse', b, 75, false);
}
