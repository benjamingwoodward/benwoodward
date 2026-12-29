// Two different ends of the same street. On one side are the fanlights,
// tea room and clipped shrubs of the large houses, opposite them a family
// with boxes, an evening paper, and its supper laid out in a back garden.
import { PI, pair, lit, stone, vary } from './kit.js';
import { brass, iron, paper, black, green, dark, parcel, bench } from './goods.js';
import { bay, mansard, pediment, projecting, sandwich, hangingBaskets } from './fronts.js';
import { urn, vine, wall, hedge, verge } from './edges.js';
import { sash, nameplate } from './houses.js';
import { tree, lane, fence } from './lane.js';
import { person } from './people.js';

const trim = 0xe1c19a,
  darkTeal = 0x20474b,
  pillarRed = 0xb62524,
  cranberry = 0xa02f44;

function fannedDoor(k, accent) {
  const { box, pole, beam } = k;
  // Half circle over the entrance, leaded in seven panes.
  pole(0, 2.112, 0.089, 0.491, 0.144, accent, PI / 2);
  pole(0, 2.112, 0.188, 0.438, 0.068, lit(0xffca77, 0.214), PI / 2);
  for (let i = 0; i <= 7; i++) {
    const a = (i * PI) / 7;
    beam([0, 2.116, 0.234], [0.436 * Math.cos(a), 2.117 + 0.436 * Math.sin(a), 0.236], 0.033, trim);
  }
  box(0, 1.899, 0.245, 1.036, 0.429, 0.056, accent);
  box(0, 2.105, 0.235, 1.21, 0.078, 0.103, trim);
  for (const s of pair) {
    box(s * 0.613, 1.162, 0.156, 0.153, 2.269, 0.161, trim);
    box(s * 0.623, 2.114, 0.184, 0.211, 0.144, 0.239, paper);
    box(s * 0.615, 0.185, 0.214, 0.249, 0.358, 0.291, trim);
  }
  box(0, 2.622, 0.284, 1.773, 0.112, 0.547, trim);
  box(0, 2.713, 0.277, 1.926, 0.101, 0.613, accent);
  for (const s of pair) urn(k, 0.569 * s, 0.076, 0.463, cranberry, 0x71604e, 0.643);
}

export function detailing(k, w, h, side, index, shop, accent, paint) {
  const { box, at } = k;
  if (!shop && ((index + side) % 3 === 0 || index === 0)) fannedDoor(k, accent);
  if (index === 0 || index === 1 || (index === 5 && side < 0) || index === 7) mansard(k, w, 4.43, h, trim, index);
  if (index === 0 || index === 4 || (index === 6 && side > 0)) {
    bay(k, index % 2 === 0 ? 0.166 : -0.166, 3.024, w * 0.591, 1.478, accent, trim, index % 4 === 0);
    box(0, 2.83, 0.13, w, 0.121, 0.338, trim);
    box(0, 2.732, 0.131, w - 0.052, 0.046, 0.414, 0x987569);
  } else if (!shop) {
    for (const s of pair) {
      for (let j = 0; j < 3; j++)
        box(w * 0.31 * s + (j - 1) * 0.211, 2.045, 0.097, 0.186, 0.147, 0.169, j === 1 ? trim : 0xc68d71, 0, 0, -0.13 * (j - 1));
      box(s * w * 0.31, 0.637, 0.119, w * 0.259, 0.081, 0.262, 0xf7d7b8);
    }
  }
  if (index === 0 || index === 5 || index === 7)
    for (const s of pair)
      for (let j = 0; j < 9; j++)
        box((w * 0.5 - 0.163) * s, 0.326 + 0.538 * j, 0.126, j % 2 ? 0.241 : 0.358, 0.262, 0.139, vary(trim, j % 2 ? 0.91 : 1));
  if (index === 0) {
    // The large projecting bay turns round to face the harbour.
    at(side * w * 0.5, 0, -2.151, side * PI * 0.5, () => {
      bay(k, 0, 0.586, 2.806, 1.642, side === 1 ? darkTeal : 0x9c5541, trim, true);
      bay(k, 0.074, 2.971, 2.618, 1.716, accent, trim, side < 0);
      pediment(k, 3.039, 4.911, paint, trim, 0.481);
      for (const a of pair) {
        vine(k, 1.743 * a, 0.024, 0.213, a === side ? 5.214 : 2.581, -a, 0x5b7135, cranberry);
        if (h > 7) sash(k, a * 0.714, 5.795, 0.097, 0.874, 1.122, trim, 'landing', a === 1, 3);
      }
      box(0, -0.191, 0.424, 4.366, 0.586, 0.899, stone(0x7c6f67));
      hedge(k, 0.084, 0.149, 0.502, 2.874, 0.467, 0x53713d, 0xe69a79);
    });
  }
  if (shop) {
    const face = shop[0] === 'bread' ? 'loaf' : shop[0] === 'papers' ? 'post' : shop[0] === 'books' ? 'book' : 'tea';
    projecting(k, w * 0.377 * side, 3.284, face, accent);
    if (face === 'tea' || face === 'book') {
      sandwich(k, 0.96, -0.009, 0.671, face === 'tea' ? 'TEA' : 'BOOKS', side * 0.46, accent);
      urn(k, -0.88, 0.041, 0.438, cranberry, 0x80640f, 0.927);
    }
  } else if (index === 1 || index === 3 || index === 6) {
    const u = w * 0.41 * side;
    box(u, 2.954, 0.417, 0.041, 0.057, 0.818, iron);
    hangingBaskets(k, u, 2.419, 0.786, index === 1 ? cranberry : 0xed7854);
  }
  if (!shop && index % 2 === 1) vine(k, w * 0.427 * side, 0.189, 0.193, 3.336, -side, 0x466237, 0xe88a66);
  if (index === 5 && side < 0) {
    // An iron balcony and a parent leaning out to call someone inside.
    box(0.03, 2.826, 0.421, w * 0.682, 0.147, 1.031, trim);
    fence(k, 0, 2.91, 0.865, w * 0.627, iron, 0.737);
    person(k, 0.47, 2.87, 0.383, 0.467, {
      role: 'balcony',
      shirt: paper,
      coat: darkTeal,
      height: 0.901,
      nod: (t) => -0.363 - 0.217 * Math.sin(t.time),
      gesture: (t) => 1.22 + 0.531 * Math.sin(2.553 * t.time),
    });
  }
}

function kiosk(k) {
  const { box, ball, at } = k,
    c = pillarRed;
  k.solid(0, -0.11, 0, 1.013, 0.961, 2.446, 'iron');
  box(0, 0.084, 0, 1.13, 0.178, 1.102, 0x5c4949);
  box(0, 1.246, 0, 0.996, 2.284, 0.986, c);
  box(0, 2.344, 0, 1.106, 0.103, 1.072, 0x7e1e1f);
  box(0, 2.43, 0, 1.172, 0.092, 1.143, 0xbf2727);
  ball(0, 2.482, 0, 0.669, 0.194, 0.609, c);
  for (let j = 0; j < 4; j++)
    at(0, 0, 0, (j * PI) / 2, () => {
      box(0, 1.239, 0.509, 0.792, 1.618, 0.051, 0x6c4129);
      box(0, 1.237, 0.539, 0.714, 1.52, 0.046, lit(0xe89151, 0.178));
      for (let n = 0; n < 3; n++) box((n - 1) * 0.306, 1.236, 0.572, 0.031, 1.571, 0.036, c);
      for (let n = 0; n < 8; n++) box(0, 0.477 + n * 0.217, 0.581, 0.767, 0.047, 0.052, c);
      box(0, 2.182, 0.527, 0.913, 0.184, 0.028, lit(paper, 0.351));
      nameplate(k, 'TELEPHONE', 0, 2.188, 0.548, 0.077, black);
      if (!j) box(0.363, 0.913, 0.581, 0.041, 0.317, 0.057, brass);
    });
  k.gleam(0, 2.05, 0.41, 0.78);
}

function family(k) {
  // The first window on this side is a home. A child runs to the corner
  // with a parcel and turns to look back.
  person(k, -0.448, 0.035, 0.106, 0.49, {
    role: 'mother',
    coat: 0x9a3b42,
    shirt: paper,
    height: 0.958,
    gesture: (t) => 0.679 + 0.243 * Math.sin(t.time * 1.173),
    nod: (t) => 0.469 * Math.sin(0.593 * t.time),
  });
  person(k, 0.399, 0.027, 0.211, -0.6, {
    role: 'little',
    shirt: golden,
    hat: green,
    height: 0.674,
    bag: true,
    nod: (t) => -0.392 + 0.238 * Math.sin(2.26 * t.time),
    gesture: (t) => 1.461 + 0.396 * Math.sin(2.791 * t.time),
  });
  parcel(k, -0.892, 0.056, 0.249, 0.426, 0.376, 0.414);
  parcel(k, -0.896, 0.442, 0.259, 0.341, 0.219, 0.311);
}
const golden = 0xd99132;

export function gardens(ctx, k) {
  const { parcel: lot, pave } = lane(k, ctx);
  pave(134.7, 142.57, -1, 1.893, 0x9c8176);
  pave(135.9, 142.56, 1, 1.788, 0xa79582);
  lot(139.727, -1, 1.383, () => k.at(0, 0.024, 0, 0.272, () => kiosk(k)));
  lot(141.392, 1, 1.146, () => family(k));
  for (const s of pair) {
    lot(137.692, s, 2.11, () => {
      wall(k, 4.329, 0.571, 0x995641);
      hedge(k, 0, 0.391, -0.463, 4.53, 0.761, 0x4f682e, 0xcc4933);
      tree(k, 0.73 * s, 0, -1.148, s > 0 ? 0.91 : 1.177, 0x6e8749);
      verge(k, 0, 0, 0.326, 3.947, 0x757f43, 0xffdb7d, 0.311);
    });
  }
  lot(154.512, 1, 1.676, () => {
    urn(k, 0.863, 0.048, 0.806, 0xd2523a);
    urn(k, 1.11, 0.058, 0.543, 0xedc080, 0x524337, 0.775);
  });
  lot(183.374, 1, 1.53, () => {
    wall(k, 5.792, 0.473);
    hedge(k, 0, 0.244, -0.309, 5.227, 0.471, 0x64813a, 0xcd4e39);
    tree(k, -0.529, 0.034, -1.992, 1.124, 0x687f48);
    bench(k, 1.251, 0, 0.368, 0.051, dark);
  });
  // A footway around the clockhouse leading down to the river.
  pave(186.477, 196.739, -1, 1.635, 0xa38b78);
  for (const s of [184.116, 195.965])
    lot(s, -1, 2.371, () => {
      wall(k, 3.244, 0.472);
      hedge(k, 0, 0.257, -0.273, 3.213, 0.596, 0x516e3e, 0xe17654);
      verge(k, 0, 0, 0.207, 2.745, 0x57743b, 0xffc478, 0.341);
    });
}

export function square(k) {
  k.box(0, -0.323, 0, 5.094, 0.664, 5.221, stone(0x947f72));
  for (const a of [-1, 0, 1])
    k.at(0, 0, 0, (a * PI) / 2, () => {
      for (let j = 0; j < 2; j++) k.box(0, -0.017 - j * 0.067, 2.681 + 0.242 * j, 1.762 + j * 0.267, 0.161, 0.284, 0xbaa895);
      for (const s of pair) {
        urn(k, s * 1.288, 0.011, 2.414, 0xc54731, 0x6d5241, 1.144);
        k.pole(s * 1.998, 0.331, 2.433, 0.083, 0.668, iron);
        k.ball(s * 1.998, 0.668, 2.433, 0.089, 0.096, 0.089, brass);
      }
    });
}
