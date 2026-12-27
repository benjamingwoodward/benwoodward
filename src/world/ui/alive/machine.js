// The sheet of the child, and how its machine stands up from it. All points of the drawing are pixels of the photo, see data/childhood-drawing.ts.
import { band, chance, clamp, ctx, fill, glow, line, mix, over, part, put, soft, X, Y } from './pen.js';
import { FIRES, LIT, STANDS, TOUCHES } from './times.js';

const { cos, hypot, max, min, PI, sin, sqrt } = Math;
export const CHALK = '#cfe3ff', WARM = '#ffc766', HOT = '#fff3d6', LAND = '#2a62c8', PAPER = '#132c66';
const SCALE = 22 / 46;                                 // one square of the child's paper is 46 pixels of the photo
const FOOT = [612, 778];                               // here stands the machine: below its muzzle
const BROAD = 40, ROUND = 58;                          // half of its breadth, and how far from the edge it is as broad as that
export const MUZZLE = [6, 297];                        // from the foot: ahead and up
const COIL = [[508, 62], [526, 58], [543, 52], [559, 44], [574, 35], [588, 26]], AXIS = 480;          // where its rings stand, and how large they are
const BODY = ['398 776 395 759 388 727 381 693 373 662 365 631 360 606 359 584 371 559 367 515 374 470 399 451 443 460 482 454', '359 584 421 602 424 656 431 731 424 773 398 776 388 727 373 662', '482 454 487 493 506 521 524 549 527 596 531 637 520 651 571 649 574 609 567 568 581 540 593 523'];
const CELL = [[523, 980], [808, 985], [809, 1122], [525, 1134]], THICK = 74;          // the battery and how high it is
const WIRES = [[[326, 892], [306, 862], [306, 826], [336, 796], [388, 779]], [[246, 892], [206, 838], [204, 786], [254, 752], [330, 752]]];          // what the child has left out
const INSIDE = [[396, 770], [388, 700], [380, 630], [392, 566], [440, 510], [492, 482], [508, 480], [590, 480]];          // how the current goes on in the machine

const pairs = text => text.split(' ').map(Number).reduce((all, v, i) => (i % 2 ? all[all.length - 1].push(v) : all.push([v]), all), []);

/** strokes: [group, strength, points of the photo]. place: where its foot is on the sheet. */
export function makeMachine(strokes, [x0, y0]) {
  const flat = ([u, v]) => [x0 + (u - FOOT[0]) * SCALE, y0 + (v - FOOT[1]) * SCALE], own = ([u, v]) => [u - FOOT[0], FOOT[1] - v];
  const crest = strokes.find(([of]) => of === 'v1')[2], middle = [430, 590];
  const depth = p => BROAD * sqrt(clamp(min(...crest.map(q => hypot(p[0] - q[0], p[1] - q[1]))) / ROUND));
  let n = 0;
  const all = strokes.map(([of, strong, points]) => {
    const inCoil = of === 'v1' && points.every(([u, v]) => u >= 500 && v <= 540), label = of === 'v1' && points.every(([u, v]) => u > 500 && v > 670), stands = of === 'v1' && !label && !inCoil;
    const one = line(points.flatMap(p => [...flat(p), 0])), far = hypot(points[0][0] - middle[0], points[0][1] - middle[1]);
    const begins = of === 'v1' && !label ? .02 + .5 * (n++ / 40) ** .8 : .34 + .42 * clamp(far / 800);
    return { of, strong, line: one, begins, takes: mix(.14, .5, clamp(one.long / 330)), stands, inCoil, solid: stands && points.map(p => [...own(p), depth(p)]) };
  });

  // what the machine gets when it stands: ribs, rings and a grip with an inside
  const ribs = [];
  for (let i = 2; i < crest.length - 2; i += 2) {
    const [a, b] = [crest[i - 2], crest[i + 2]], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d;
    ribs.push(Array.from({ length: 13 }, (_, k) => { const s = (k - 6) / 6, in_ = ROUND * .8 * s * s; return [...own([crest[i][0] - nx * in_ * -1, crest[i][1] - ny * in_ * -1]), Math.sign(s) * BROAD * sqrt(in_ / ROUND)]; }));
  }
  const rings = COIL.map(([u, r]) => Array.from({ length: 33 }, (_, i) => { const w = i / 32 * 2 * PI * 1.03 - 1; return [u - FOOT[0], FOOT[1] - AXIS + r * cos(w), r * sin(w)]; }));
  const bodies = BODY.map(text => pairs(text)).map((points, i) => (i ? points : [...crest, ...points])).map(points => points.map(p => [...own(p), depth(p)]));

  // the wires, up to the machine
  const wires = all.filter(({ of }) => of === 'wires').map((wire, i) => ({ ...wire, more: line(WIRES[i].flatMap(p => [...flat(p), 0])) }));
  const way = [...strokes.filter(([of]) => of === 'wires')[0][2], ...WIRES[0].slice(1)];

  let rise = 0, turn = 0, kick = 0;                    // how much of it stands: its breadth, and its angle
  const stand = ([a, b, c]) => { const s = sin(turn), k = cos(turn); a -= kick; c *= rise; return [x0 + a * SCALE, y0 - b * SCALE * k + c * SCALE * s, max(b * SCALE * s + c * SCALE * k, 0)]; };
  const lineOf = points => line(points.flatMap(stand));
  const hung = p => { const s = p.way, l = p.long; return { ...p, p: p.p.map((v, i) => i % 3 === 2 ? v : v) }; };

  return {
    muzzle: () => stand([MUZZLE[0], MUZZLE[1], 0]),
    draw(t, { wide }) {
      turn = PI / 2 * over(part(t, ...STANDS)); rise = over(part(t, STANDS[0] + .12, STANDS[1] + .12));
      kick = t > FIRES ? 26 * Math.exp(-(t - FIRES) * 9) * cos((t - FIRES) * 22) : 0;
      const up = soft(part(t, STANDS[0] - .02, STANDS[0] + .1)), trace = mix(1, .3, soft(part(t, STANDS[0], STANDS[1])));
      const power = part(t, ...LIT), spent = t > FIRES ? Math.exp(-(t - FIRES) * 5) : 1, lit = soft(power) * spent;

      // the sheet as the child has drawn it
      for (const strength of [.95, .75, .55, .4]) fill(CHALK, strength * mix(1, .8, lit), () => {
        for (const { strong, line: one, begins, takes, stands, of } of all) if (strong <= strength + .001 && strong > strength - .2 && !stands && of !== 'battery') band(one, wide * (.7 + strong * .7), 0, one.long * soft((t - begins) / takes), 7);
      });
      fill(CHALK, .8 * trace, () => { for (const { strong, line: one, begins, takes, stands, of } of all) if (stands || of === 'battery') band(one, wide * (.7 + strong * .7), 0, one.long * soft((t - begins) / takes), 7); });

      // the battery
      const high = THICK * SCALE * over(part(t, STANDS[0] + .1, STANDS[1])), corner = CELL.map(flat);
      if (up > 0) {
        for (const [a, b] of [[3, 2], [0, 3]]) fill(PAPER, .75 * up, () => { for (const [i, z] of [[a, 0], [b, 0], [b, high], [a, high]]) { put(corner[i][0], corner[i][1], z); ctx.lineTo(X, Y); } });
        fill(PAPER, .75 * up, () => { for (const [x, y] of corner) { put(x, y, high); ctx.lineTo(X, Y); } });
        fill(LAND, .3 * up, () => { for (const [x, y] of corner) { put(x, y, high); ctx.lineTo(X, Y); } });
        fill(CHALK, .9 * up, () => {
          for (const { line: one, of } of all) if (of === 'battery') band({ ...one, p: one.p.map((v, i) => i % 3 === 2 ? high : v) }, wide * 1.3, 0, one.long, 7);
          for (const [x, y] of corner) band(line([x, y, 0, x, y, high * 1.12]), wide * 1.1);
        });
      }

      // the wires. The rest of them is only drawn now, and as soon as one of them touches the machine the current runs
      fill(CHALK, .85, () => { for (const { more } of wires) band(more, wide * 1.2, 0, more.long * soft(part(t, TOUCHES - .4, TOUCHES)), 5); });

      // the machine
      if (up > 0) {
        const solid = all.filter(({ stands }) => stands), sides = [-1, 1].map(side => solid.map(({ solid, strong }) => [lineOf(solid.map(([a, b, c]) => [a, b, c * side])), strong]));
        const loops = rings.map(lineOf), arcs = ribs.map(lineOf);
        fill(CHALK, .34 * up, () => { for (const [one, strong] of sides[0]) band(one, wide * strong, 0, one.long, 6); for (const one of loops) band(one, wide * .8, one.long * .5, one.long, 0); });
        for (const points of bodies) for (const [color, strong] of [[PAPER, .55], [LAND, .26]]) fill(color, strong * up, () => { for (const p of points) { put(...stand(p)); ctx.lineTo(X, Y); } });
        fill(CHALK, .5 * up * rise, () => { for (const one of arcs) band(one, wide * .7, 0, one.long * part(t, STANDS[0] + .15, STANDS[1] + .1), 5); });
        fill(CHALK, .95 * up, () => { for (const [one, strong] of sides[1]) band(one, wide * (.75 + strong * .75), 0, one.long, 6); });
        // the current
        const path = lineOf([...INSIDE.map(p => [...own(p), 0])]), wire = line(way.flatMap(p => [...flat(p), 1])), whole = wire.long + path.long, front = whole * power;
        loops.forEach((one, i) => {
          const on = soft(part(front, whole - (loops.length - i) * 22 - 20, whole - (loops.length - i) * 22 + 20)) * spent, pulse = .85 + .15 * sin(t * 40 + i * 1.7);
          fill(PAPER, .5 * up, () => { for (let k = 0; k < 33; k++) { put(...stand(rings[i][k])); ctx.lineTo(X, Y); } });
          fill(on > .5 ? WARM : CHALK, up, () => band(one, wide * mix(1.3, 2.1, on), 0, one.long));
          if (on > .01) {
            ctx.globalCompositeOperation = 'lighter';
            for (const [w, s] of [[12, .1], [6, .2]]) fill(WARM, s * on * pulse, () => band(one, wide * w));
            ctx.globalCompositeOperation = 'source-over';
          }
        });
        if (power > 0 && spent > .02) {
          ctx.globalCompositeOperation = 'lighter';
          for (const [w, s, c] of [[9, .12, WARM], [4, .3, WARM], [1.7, 1, HOT]]) fill(c, s * spent, () => { band(wire, wide * w, 0, front); band(path, wide * w, 0, front - wire.long); });
          ctx.globalCompositeOperation = 'source-over';
          const m = stand([-40, FOOT[1] - AXIS, 0]);
          glow(...m, 150, .5 * lit * lit); glow(...stand([MUZZLE[0], MUZZLE[1], 0]), 60, .7 * lit ** 4, 1, 1);
        }
      }
    },
  };
}
