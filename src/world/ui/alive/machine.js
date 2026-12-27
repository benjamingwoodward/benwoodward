// The sheet of the child, and how its machine stands up from it. All points of the drawing are pixels of the photo, see data/childhood-drawing.ts.
import { CHALK, EMBER, HOT, K, LAND, PAPER, WARM, X, Y, band, chance, clamp, ctx, curve, fill, glow, halo, line, mix, over, part, put, quick, rough, shape, shining, soft, sparks, spot } from './pen.js';
import { EACH, FIRES, FLOWS, HOLDS, LIGHTS, STANDS, TOUCHES, near } from './times.js';

const { cos, exp, floor, hypot, max, min, PI, sin, sqrt } = Math;
const SCALE = 22 / 46;                                 // one square of the child's paper is 46 pixels of the photo
const FOOT = [612, 778];                               // here stands the machine: below its muzzle
const BROAD = 42, ROUND = 58;                          // half of its breadth, and how far from the edge it is as broad as that
const MUZZLE = [8, 298];                               // from the foot: ahead and up
const COIL = [[506, 64], [522, 61], [538, 55], [554, 47], [570, 38], [585, 28]], AXIS = 480;          // where its rings stand, and how large they are
const BODY = ['398 776 395 759 388 727 381 693 373 662 365 631 360 606 359 584 371 559 367 515 374 470 399 451 443 460 482 454', '359 584 421 602 424 656 431 731 424 773 398 776 388 727 373 662', '482 454 487 493 506 521 524 549 527 596 531 637 520 651 571 649 574 609 567 568 581 540 593 523'];
const CELL = [[523, 980], [808, 985], [809, 1122], [525, 1134]], THICK = 74;          // the battery and how high it is
const WIRES = [[[326, 892], [304, 862], [303, 826], [334, 796], [392, 779]], [[246, 892], [208, 838], [208, 786], [262, 756], [352, 762]]];          // what the child has left out
const INSIDE = [[394, 772], [386, 700], [380, 630], [394, 566], [440, 508], [492, 482], [590, 480]];          // how the current goes on in the machine

const pairs = text => text.split(' ').map(Number).reduce((all, v, i) => (i % 2 ? all[all.length - 1].push(v) : all.push([v]), all), []);

/** strokes: [group, strength, points of the photo]. place: where its foot is on the sheet. */
export function makeMachine(strokes, [x0, y0]) {
  const flat = ([u, v]) => [x0 + (u - FOOT[0]) * SCALE, y0 + (v - FOOT[1]) * SCALE], own = ([u, v]) => [u - FOOT[0], FOOT[1] - v], onSheet = points => line(points.flatMap(p => [...flat(p), 0]));
  const crest = strokes.find(([of]) => of === 'v1')[2], depth = p => BROAD * sqrt(clamp(min(...crest.map(q => hypot(p[0] - q[0], p[1] - q[1]))) / ROUND));
  let n = 0;
  const all = strokes.map(([of, strong, points]) => {
    const coil = of === 'v1' && points.every(([u, v]) => u >= 500 && v <= 540), label = of === 'v1' && points.every(([u, v]) => u > 500 && v > 670), main = of === 'v1' && !label;
    const one = onSheet(points), far = hypot(points[0][0] - 430, points[0][1] - 590);
    return { of, strong, line: one, begins: main ? .02 + .5 * (n++ / 40) ** .8 : .34 + .42 * clamp(far / 800), takes: mix(.14, .5, clamp(one.long / 330)), stands: main && !coil, solid: main && !coil && [-1, 1].map(side => points.map(p => [...own(p), depth(p) * side])) };
  });

  // what the machine gets when it stands: rings, and strokes that follow the round of its back
  const hatch = [];
  for (let i = 3; i < crest.length - 3; i++) for (const side of [-1, 1]) {
    const [a, b] = [crest[i - 2], crest[i + 2]], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / d, ny = (a[0] - b[0]) / d, reach = mix(.45, 1, chance(i * 2 + side));
    if (i % 2 === 0 || side > 0) hatch.push({ side, points: Array.from({ length: 9 }, (_, k) => { const s = k / 8 * reach, in_ = ROUND * .85 * s * s; return [...own([crest[i][0] + nx * in_, crest[i][1] + ny * in_]), side * BROAD * sqrt(in_ / ROUND)]; }) });
  }
  const rings = COIL.map(([u, r], i) => Array.from({ length: 41 }, (_, k) => { const w = k / 40 * 2 * PI * 1.04 - 1.2 - i; return [u - FOOT[0], FOOT[1] - AXIS + r * cos(w), r * sin(w)]; }));
  const bodies = BODY.map(pairs).map((points, i) => (i ? points : [...crest, ...points]).map(p => [...own(p), depth(p)]));

  const wires = all.filter(({ of }) => of === 'wires').map((_, i) => onSheet(curve(WIRES[i]))), way = onSheet([...strokes.find(([of]) => of === 'wires')[2], ...curve(WIRES[0]).slice(1)]), inside = curve(INSIDE).map(p => [...own(p), 0]);

  let rise = 0, turn = 0, kick = 0, boil = 0;          // how much of it stands: its breadth, and its angle. Twelve times a second each line lies a little different, as if somebody drew every picture anew
  let s = 0, k = 1;                                    // sine and cosine of the angle
  const stand = ([a, b, c], i = 0) => {
    a += 1.3 * rough(i * .23 + b * .013, boil) - kick; b += 1.3 * rough(i * .23 + a * .013, boil + 40); c *= rise;
    return [x0 + a * SCALE, y0 - b * SCALE * k + c * SCALE * s, max(b * SCALE * s + c * SCALE * k, 0)];
  };
  // while nothing of that changes, the lines are kept
  const kept = new Map(), muzzle = () => stand([MUZZLE[0], MUZZLE[1], 0]), lineOf = points => { let one = kept.get(points); if (!one) kept.set(points, one = line(points.flatMap(stand))); return one; };
  let state = '';

  return {
    muzzle,
    /** Draws everything that is chalk, and returns a function that adds the light. */
    draw(t, wide) {
      turn = PI / 2 * over(part(t, ...STANDS)); rise = over(part(t, STANDS[0] + .12, STANDS[1] + .12)); boil = floor(t * 12) * 13;
      kick = t > FIRES ? 30 * exp((FIRES - t) * 8) * cos((t - FIRES) * 20) : 0;
      s = sin(turn); k = cos(turn); if (state !== (state = [turn, rise, kick, boil].join())) kept.clear();
      const up = soft(part(t, STANDS[0] - .02, STANDS[0] + .1)), power = part(t, ...FLOWS), spent = t > FIRES ? exp((FIRES - t) * 6) : 1, lit = part(t, LIGHTS, LIGHTS + COIL.length * EACH) * spent, holds = soft(part(t, HOLDS, FIRES)) * spent;
      const calm = 1 - .45 * holds;                    // before the discharge everything else becomes darker
      // the light of the coil falls onto all lines around it
      let light = null;
      if (lit > .02) {
        put(...stand([-60, FOOT[1] - AXIS, 0]));
        light = ctx.createRadialGradient(X, Y, 0, X, Y, 300 * SCALE * K * mix(1, 1.5, holds));
        for (const i of [0, 1, 2, 3, 4]) light.addColorStop(i / 4, `rgba(255,205,120,${(lit * (1 - i / 4) ** 1.5).toFixed(3)})`);
      }
      const chalk = (strong, draw) => fill(CHALK, strong * calm, draw, light), pen = strong => wide * (.6 + strong * .8);

      // the sheet as the child has drawn it. Where a stroke has just been drawn, the chalk is still fresh
      const done = ({ line: { long }, begins, takes }) => long * soft((t - begins) / takes);
      for (const strength of [.95, .75, .55, .4]) chalk(strength, () => { for (const one of all) if (one.strong <= strength + .001 && one.strong > strength - .2 && !one.stands && one.of !== 'battery') band(one.line, pen(one.strong), 0, done(one), 7); });
      chalk(mix(.95, .26, soft(part(t, ...STANDS))), () => { for (const one of all) if (one.stands || one.of === 'battery') band(one.line, pen(one.strong), 0, done(one), 7); });
      if (t < 1.1) fill('#fff', 1, () => { for (const one of all) { const to = done(one); if (to > 0 && to < one.line.long) band(one.line, pen(one.strong) * 1.2, max(to - 14, 0), to, 8); } });

      // what stands has a shadow
      const [sx, sy] = flat([470, 790]), [bx, by] = flat([670, 1065]); glow([sx, sy, 0], 135, .75 * up * clamp(rise), .34, 2); glow([bx, by, 0], 125, .6 * up, .5, 2);

      // the battery
      const high = THICK * SCALE * over(part(t, STANDS[0] + .1, STANDS[1])), corner = CELL.map(flat);
      if (up > 0) {
        for (const [a, b] of [[3, 2], [0, 3]]) fill(PAPER, .75 * up, () => shape([[a, 0], [b, 0], [b, high], [a, high]].map(([i, z]) => [...corner[i], z])));
        for (const [color, strong] of [[PAPER, .75], [LAND, .3]]) fill(color, strong * up, () => shape(corner.map(p => [...p, high])));
        chalk(.95 * up, () => {
          for (const { line: one, of } of all) if (of === 'battery') band({ ...one, p: one.p.map((v, i) => i % 3 === 2 ? high : v) }, wide * 1.4, 0, one.long, 7);
          for (const [x, y] of corner) band(line([x, y, 0, x, y, high * 1.1]), wide * 1.1, 0, Infinity, 4);
        });
      }

      // the wires. The rest of them is only drawn now, and as soon as one of them touches the machine the current runs
      wires.forEach((one, i) => { const to = one.long * quick(part(t, TOUCHES - .42 - i * .1, TOUCHES - i * .1)); chalk(.95, () => band(one, wide * 1.35, 0, to, 6)); if (to > 0 && to < one.long) fill('#fff', 1, () => band(one, wide * 2, max(to - 14, 0), to, 5)); });

      if (up <= 0) return null;
      // the machine
      const solid = all.filter(({ stands }) => stands), sides = [0, 1].map(side => solid.map(({ solid, strong }) => [lineOf(solid[side]), strong])), loops = rings.map(lineOf);
      chalk(.3 * up, () => { for (const [one, strong] of sides[0]) band(one, wide * strong, 0, one.long, 6); });
      for (const points of bodies) for (const [color, strong] of [[PAPER, .62], [LAND, .28]]) fill(color, strong * up, () => shape(lineOf(points)));
      chalk(.55 * up * clamp(rise), () => { for (const { points, side } of hatch) { const one = lineOf(points); band(one, wide * (side > 0 ? .95 : .7), 0, one.long * soft(part(t, STANDS[0] + .2 + points[0][0] * -.0004, STANDS[1] + .2)), 9); } });
      chalk(up, () => { for (const [one, strong] of sides[1]) band(one, wide * (.8 + strong * .9), 0, one.long, 6); });

      const path = lineOf(inside), whole = way.long + path.long, front = whole * power, lights = loops.map((_, i) => quick(part(t, LIGHTS + i * EACH, LIGHTS + i * EACH + .1)) * spent);
      loops.forEach((one, i) => { fill(PAPER, .42 * up, () => shape(one)); fill(CHALK, up * (1 - lights[i]), () => band(one, wide * 1.5, 0, one.long, 5), light); });

      return () => {
        glow(stand([-60, FOOT[1] - AXIS, 0]), mix(130, 230, holds), .46 * lit); glow([...stand([-60, 0, 0]).slice(0, 2), 0], mix(150, 260, holds), .34 * lit, .4); glow(muzzle(), mix(18, 56, holds), lit * mix(.35, 1, holds), 1, 1);
        // the current: along the wire, up through the grip and around every ring
        const wire = (w, most) => { band(way, wide * w, 0, front, 0, most); band(path, wide * w, 0, front - way.long, 0, most); };
        if (power > 0 && spent > .02) {
          shining(() => { for (const [w, s] of halo(11, .62)) fill(EMBER, s * spent, () => wire(w)); });
          fill(WARM, .95 * spent, () => wire(2.4, 5)); fill(HOT, .95 * spent, () => wire(1.1, 2.4));
        }
        const flicker = i => lights[i] * (.88 + .12 * sin(t * 44 + i * 1.7));
        shining(() => { for (const [w, s] of halo(15, .62)) loops.forEach((one, i) => fill(EMBER, s * flicker(i) * (1 + 1.6 * near(t, LIGHTS + i * EACH + .05, .09)), () => band(one, wide * w))); });
        for (const [w, s, c] of [[2.5, 1, WARM], [2.5, t > FIRES ? exp((FIRES - t) * 5) : 0, HOT], [1.1, .85 * holds, HOT]]) loops.forEach((one, i) => fill(c, s * flicker(i), () => band(one, wide * w)));
        if (power > 0 && power < 1) glow(front < way.long ? spot(way, front) : spot(path, front - way.long), 30, .9, 1, 1);
        // the wire has touched it
        const foot = spot(way, Infinity); if (t > TOUCHES) glow(foot, 46, 1.2 * exp((TOUCHES - t) * 9), 1, 1); sparks(foot, t - TOUCHES, 12, 130, 5);
        // a held breath: the air around the muzzle gathers
        if (holds > 0 && t < FIRES) shining(() => fill(HOT, .9, () => {
          const [x, y, z] = muzzle();
          for (let i = 0; i < 22; i++) {
            const u = (t - HOLDS + chance(i) * .3) / .3 % 1, a = chance(i + .2) * 2 * PI, b = (chance(i + .4) - .35) * 2, r = 74 * (1 - u) ** 1.6, at = r => [x + cos(a) * cos(b) * r, y + sin(a) * cos(b) * r, max(z + sin(b) * r, 1)];
            band(line([...at(r), ...at(r + 10 * (1 - u) + 1)]), 1.5 * u * holds + .3);
          }
        }));
      };
    },
  };
}
