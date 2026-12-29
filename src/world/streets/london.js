// The mews. A customer is looking at the loaves on one side. On the other
// side of the very same building there is another job to do before morning.
import { PI, pair, block, lit } from './kit.js';
import { black, green, red, iron, pine, wood, dark, brass, paper, cart, sack, bicycle, bench, lamp, flowers, chair } from './goods.js';
import { detailing, gardens, square } from './terrace.js';
import { person } from './people.js';
import { address, arch, door, roof, nameplate } from './houses.js';
import { lane, bed, fence, tree } from './lane.js';

const brick = 0x9b5040,
  slate = 0x384b5b,
  bottle = 0x144d46,
  velvet = 0x813339,
  cream = 0xf2dac0;

function passage(k, w) {
  const { box, at, beam, pole, solid } = k;
  const a = w * 0.5,
    r = a - 0.392,
    y = 1.658;
  // Through passage under the top floor. Narrow voussoirs follow the curve
  // all the way into the courtyard. The wagon can enter from either end.
  box(0, -0.146, -3.779, w, 0.279, 8.676, 0x956b5b);
  for (const s of pair) {
    box((a - 0.17) * s, y * 0.5, -2.222, 0.339, y, 4.393, brick);
    solid((a - 0.182) * s, -0.072, -2.22, 0.347, 4.371, 3.267, 'stone');
    lamp(k, s * (a - 0.398), 1.741, 0.421);
  }
  for (let n = 0; n < 15; n++) {
    const u = ((n + 0.5) * PI) / 15,
      x = (r + 0.16) * Math.cos(u),
      roofY = y + (r + 0.161) * Math.sin(u);
    box(x, roofY, -2.222, 0.278, ((r + 0.293) * PI) / 15, 4.378, 0x734739, 0, 0, u);
    const q = ((r + 0.305) * 2) / 15,
      v = (n - 7) * q,
      edge = y + Math.sqrt(Math.max(0, (r + 0.154) ** 2 - v ** 2));
    box(v, (edge + 3.9) / 2, -2.222, q + 0.003, 3.9 - edge, 4.331, brick);
  }
  arch(k, 0, y, 0.052, r, 0.331, cream, 0.231);
  at(0, 0, -4.436, PI, () => arch(k, 0, y, 0, r, 0.276, cream));
  box(0, 4.773, -2.225, w, 1.872, 4.39, brick);
  box(0, 3.789, 0.057, w + 0.038, 0.316, 0.164, green);
  nameplate(k, 'BAKEHOUSE', 0, 3.795, 0.153, 0.172);
  for (const s of pair) {
    const x = s * 0.995;
    box(x, 4.866, 0.014, 1.071, 1.273, 0.122, cream);
    box(x, 4.866, 0.071, 0.955, 1.169, 0.071, lit(0xffc579, 0.29));
    for (const t of pair) box(x + 0.19 * t, 4.864, 0.117, 0.046, 1.171, 0.054, cream);
    box(x, 4.836, 0.11, 0.96, 0.04, 0.086, cream);
    flowers(k, x, 4.212, 0.195, 1.091, red);
  }
  roof(k, w, 4.391, 5.699, brick, 'brick', 1);
  // The wall behind the wagon: a loading door, two spare sacks and a capstan.
  box(0, 1.616, -7.869, w + 2.948, 3.465, 0.248, 0x975442);
  box(0, 3.289, -7.762, w + 3.121, 0.166, 1.241, slate, -0.21);
  for (const d of pair) {
    box(d * 0.715, 1.227, -7.697, 1.372, 2.591, 0.114, green);
    beam([0.097 * d, 0.154, -7.607], [1.352 * d, 2.213, -7.607], 0.104, 0x3a7867);
    for (const v of [0.21, 2.312]) box(0.72 * d, v, -7.601, 1.349, 0.097, 0.065, 0x397869);
    sack(k, 1.86 * d, -0.017, -7.27);
  }
  solid(0, -0.17, -7.846, w + 3, 0.28, 3.36, 'stone');
  lamp(k, 0, 2.892, -7.332);
  cart(k, -0.312, 0, -4.887, -0.637, true);
  person(k, 0.993, -0.02, -4.915, -0.634, {
    apron: true,
    skin: 1,
    hat: paper,
    shirt: 0xa36445,
    gesture: (f) => 0.85 + 0.184 * Math.sin(f.time * 2),
    nod: (f) => -0.43 + 0.29 * Math.cos(f.time),
  });
  for (const s of pair) pole(0.419 * s, 2.663, -2.175, 0.047, 0.44, iron);
  box(0, 2.552, -2.171, 1.069, 0.106, 0.352, lit(0xffc466, 0.74));
}

function railing(k, w, room) {
  for (const s of pair) {
    const width = w * 0.5 - 0.658;
    const x = s * (width * 0.5 + 0.615);
    fence(k, x, 0, 0.682, width, iron, 0.692);
    flowers(k, x, 0.429, 0.366, width * 0.849, room ? red : 0xe3af32);
  }
  k.box(0, 0.025, 0.478, 1.185, 0.074, 0.397, 0xc3ada2);
}
function garden(k, w, type) {
  const { box, ball, at } = k;
  box(0, -0.264, -5.793, w, 0.521, 3.021, 0x738043);
  for (const s of pair) at(s * (w * 0.5 - 0.04), 0, -5.856, PI / 2, () => fence(k, 0, 0, 0, 2.757, dark, 0.871));
  box(0, 0.14, -7.216, w, 0.364, 0.144, brick);
  if (type % 2 === 0) {
    tree(k, 0.837, 0, -6.156, 0.737);
    bed(k, -0.377, 0.037, -6.99, 2.92);
  } else {
    box(-0.091, 0.753, -5.952, 0.932, 0.076, 0.665, wood);
    box(-0.091, 0.339, -5.952, 0.12, 0.713, 0.121, wood);
    for (const s of pair) chair(k, 0.867 * s, 0, -5.892, (-s * PI) / 2);
    k.pole(-0.062, 0.889, -5.825, 0.069, 0.124, paper);
    ball(0.141, 0.886, -5.723, 0.071, 0.071, 0.076, red);
    for (const i of [-1, 1]) k.pole(1.434 * i, 1.178, -6.816, 0.04, 2.39, dark);
    k.line(
      [
        [-1.43, 2.346, -6.813],
        [0, 2.14, -6.819],
        [1.43, 2.346, -6.813],
      ],
      0.011,
      iron,
    );
    for (let i = -2; i <= 2; i++)
      k.hinge(
        i * 0.494,
        2.159 + 0.063 * Math.abs(i),
        -6.817,
        0,
        (o, f) => {
          o.rotation.x = 0.152 + 0.171 * Math.sin(f.time * 1.621 + i * 0.8);
        },
        () => {
          box(0, -0.324, 0, 0.414, 0.656, 0.024, i % 2 ? paper : 0x94b7c9);
          for (const s of pair) box(s * 0.156, 0, 0, 0.021, 0.079, 0.046, pine);
        },
      );
  }
}

function pillar(k) {
  const { pole, box, ball } = k;
  pole(0, 0.58, 0, 0.206, 1.157, 0xb72826);
  for (const h of [0.116, 0.985, 1.117]) pole(0, h, 0, 0.237, 0.071, h === 0.116 ? black : 0xc83828);
  ball(0, 1.174, 0, 0.251, 0.13, 0.252, red);
  box(0, 0.912, 0.191, 0.202, 0.062, 0.061, black);
  box(0, 0.679, 0.199, 0.126, 0.177, 0.028, paper);
  box(0, 0.697, 0.214, 0.086, 0.02, 0.011, red);
}

// As the road swings to the right the clock at the end of the mews stays
// on the old sightline. Its face is repeated towards the harbour.
function clockHouse(k) {
  const { box, ball, pole, grade, at } = k;
  const copper = 0x367367,
    stone = 0xdeaf78;
  k.solid(0, -0.568, 0, 4.424, 4.424, 11.591, 'stone');
  grade(2, () => {
    box(0, 2.576, 0, 4.326, 6.648, 4.326, brick);
    box(0, 5.666, 0, 4.534, 0.411, 4.534, stone);
    box(0, 5.92, 0, 4.617, 0.224, 4.617, slate);
    box(0, 7.697, 0, 3.666, 3.533, 3.666, stone);
    box(0, 9.45, 0, 4.176, 0.274, 4.176, slate);
    // A stepped copper cap. Thin ribs carry the eye up into a lantern.
    for (let i = 0; i < 7; i++) {
      const sides = 4.041 - i * 0.397;
      box(0, 9.619 + i * 0.192, 0, sides, 0.202, sides, i % 2 ? copper : 0x3e736a);
    }
    pole(0, 11.161, 0, 0.663, 0.755, stone);
    pole(0, 11.596, 0, 0.793, 0.187, copper);
    ball(0, 11.742, 0, 0.722, 0.543, 0.722, copper);
    pole(0, 12.431, 0, 0.054, 0.983, brass);
    ball(0, 12.944, 0, 0.164, 0.185, 0.164, brass);
  });
  for (let j = 0; j < 4; j++)
    at(0, 0, 0, (j * PI) / 2, () => {
      grade(2, () => {
        pole(0, 7.702, 1.853, 1.493, 0.161, bottle, PI / 2);
        pole(0, 7.702, 1.96, 1.349, 0.078, brass, PI / 2);
        pole(0, 7.702, 2.013, 1.24, 0.073, lit(0xffdfab, 0.39), PI / 2);
        box(-0.366, 7.886, 2.128, 0.852, 0.12, 0.062, black, 0, 0, -0.44);
        box(0.241, 8.12, 2.091, 0.112, 0.998, 0.067, black, 0, 0, -0.541);
      });
      // The face on the axis of the mews is visible from the very first
      // bend. Keep its windows, door and lights with the tower silhouette.
      grade(j === 0 ? 2 : 1, () => {
        pole(0, 7.702, 2.193, 0.103, 0.057, brass, PI / 2);
        for (let i = 0; i < 12; i++)
          box(
            1.083 * Math.sin((i * PI) / 6),
            7.702 + 1.083 * Math.cos((i * PI) / 6),
            2.069,
            0.069,
            0.183,
            0.05,
            slate,
            0,
            0,
            (-i * PI) / 6,
          );
        for (const s of pair) {
          box(1.743 * s, 7.697, 1.824, 0.158, 3.471, 0.33, cream);
          box(2.007 * s, 2.679, 2.173, 0.246, 5.447, 0.196, stone);
          box(1.766 * s, 9.75, 1.754, 0.294, 0.894, 0.291, stone);
          ball(1.766 * s, 10.228, 1.754, 0.221, 0.217, 0.225, brass);
          box(1.35 * s, 1.314, 2.171, 0.631, 2.801, 0.082, bottle);
          for (let i = 0; i < 8; i++) box(1.35 * s, 0.924 + i * 0.191, 2.256, 0.576, 0.086, 0.122, 0x4a755f, 0.418);
          lamp(k, 1.449 * s, 2.73, 2.492);
        }
        for (let i = -1; i <= 1; i++) {
          const x = i * 1.173;
          box(x, 3.988, 2.202, 0.849, 1.731, 0.123, cream);
          box(x, 3.988, 2.28, 0.721, 1.598, 0.089, i ? slate : lit(0xffc46c, 0.437));
          box(x, 3.988, 2.342, 0.066, 1.602, 0.054, cream);
          box(x, 4.199, 2.342, 0.724, 0.058, 0.065, cream);
          arch(k, x, 4.769, 2.244, 0.347, 0.116, stone);
        }
        door(k, 0, 2.261, bottle, 1.327, 0, true);
        arch(k, 0, 1.997, 2.297, 0.811, 0.197, cream, 0.182);
        box(0, 2.987, 2.149, 4.234, 0.133, 0.276, cream);
      });
    });
}

export function london(ctx) {
  // Each terrace can now share one set of batches. The fittings on
  // a distant shop resolve independently of the doors we are passing.
  block(ctx, 'Baker’s mews', (k) => {
    const { plot, parcel: lot, light } = lane(k, ctx);
    const paint = [0xa75843, 0xaa7761, 0x855846, 0xbf8160, 0x956248, 0xb58e72, 0xba8059, 0x8b3f30];
    for (const [i, s] of [145.4, 149.86, 154.34, 158.85, 163.32, 167.82, 172.32].entries()) {
      plot(s, -1, 4.461, (w) => {
        if (i === 3) {
          passage(k, w);
          return;
        }
        const shop = i === 2 ? ['bread', 'BAKERY', bottle] : i === 4 ? ['bottles', 'TEA', velvet] : null;
        address(k, w, {
          customRoof: i === 0 || i === 1 || i === 5,
          corner: i === 6,
          style: i + 1,
          type: 'brick',
          paint: paint[i],
          trade: shop?.[0],
          label: shop?.[1],
          accent: shop?.[2] ?? [bottle, velvet, slate][i % 3],
          height: i === 2 ? 5.874 : i % 3 ? 7.351 : 5.572,
          striped: i === 2,
          trim: cream,
          rear: true,
        });
        detailing(k, w, i === 2 ? 5.874 : i % 3 ? 7.351 : 5.572, -1, i, shop, shop?.[2] ?? [bottle, velvet, slate][i % 3], paint[i]);
        if (!shop) railing(k, w, i % 2);
        if (i < 2 || i > 4) garden(k, w, i);
        if (i === 2) {
          person(k, -0.563, 0.067, 0.523, PI * 0.771, {
            height: 0.982,
            skin: 3,
            coat: red,
            shirt: cream,
            hat: velvet,
            gesture: (f) => 0.68 + 0.29 * Math.cos(f.time * 1.7),
          });
          sack(k, -0.331, 0.017, -5.082);
        }
      });
    }
    for (const [i, s] of [145.1, 149.75, 154.35, 158.97, 163.58, 168.15, 172.76, 177.36].entries()) {
      plot(s, 1, 4.538, (w) => {
        if (i === 2) {
          bed(k, 0, 0, -0.106, 2.188, red);
          tree(k, 0.968, 0, -1.999);
          bicycle(k, -0.17, 0, 0.459, slate);
          fence(k, 0, 0, -3.33, w);
          return;
        }
        const shop = i === 4 ? ['books', 'BOOKS'] : i === 5 ? ['papers', 'PAPERS'] : null;
        address(k, w, {
          customRoof: i === 0 || i === 1 || i === 7,
          corner: i === 1 || i === 3 || i === 7,
          style: i + 3,
          type: 'brick',
          paint: paint[7 - i],
          trade: shop?.[0],
          label: shop?.[1],
          accent: [bottle, slate, velvet][i % 3],
          height: i === 7 ? 5.241 : i % 2 ? 5.851 : 7.12,
          striped: i === 5,
          trim: cream,
          room: i === 6 ? 'office' : 'home',
        });
        detailing(k, w, i === 7 ? 5.241 : i % 2 ? 5.851 : 7.12, 1, i, shop, [bottle, slate, velvet][i % 3], paint[7 - i]);
        if (!shop) railing(k, w, i % 2);
      });
    }
    lot(143.55, 1, 0.362, () => pillar(k));
    lot(177.48, -1, 2.813, () => {
      tree(k, -0.866, 0, -1.7, 1.221);
      bench(k, 0.112, 0, 1.116);
      bed(k, -1.412, 0, 0.781, 0.814);
    });
    lot(182.15, -1, 1.116, () => {
      fence(k, 0, 0, 0, 5.114, iron, 1.02);
      tree(k, 0.336, 0, -1.405, 0.841);
    });
    for (const [s, side] of [
      [147.47, -1],
      [151.783, 1],
      [160.99, -1],
      [170.23, 1],
      [175.33, -1],
      [182, 1],
    ])
      light(s, side, 3.735);
    if (ctx.phone) plaza(k);
  });
  if (!ctx.phone) block(ctx, 'Clock square', plaza);
  function plaza(k) {
    const { walks, pave } = lane(k, ctx);
    walks(142.5, 186.5, 0xa79c92, 1.43);
    pave(142.5, 176.01, -1, 3.24, 0x927e73, 5.5);
    gardens(ctx, k);
    if (ctx.phone) clock(k);
  }
  if (!ctx.phone) block(ctx, 'Copper clock', clock);
  function clock(k) {
    lane(k, ctx).parcel(191, -1, 3.471, () =>
      k.at(0, 0, 0, -0.862, () => {
        clockHouse(k);
        square(k);
      }),
    );
  }
}
