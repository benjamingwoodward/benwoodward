// From above the harbour we see the other side of the old lane. The shop
// and two grey brick houses face the road. Their kitchens face the water.
import { glow, mix, move, sides, workshop } from './studio.js';

const tile = 0x334559, plaster = 0xe0cdb1, timber = 0x754532, lacquer = 0xa73c2f;
const pine = 0x386a68, shadow = 0x293646, slate = 0x56606c, stone = 0xb7a592;
const amber = glow(0xffbc65, .46), cream = glow(0xffde96, .32), blue = 0x588193;

// The solid gives the centre and axis of each existing wall, including
// the little turn between the two houses. z is outwards from the brick.
function wall(b, { at, ax: [c, , s], w, d }, side = 0) {
  const nx = side ? side * c : s, nz = side ? side * s : -c;
  const offset = side ? w / 2 : d / 2, width = side ? d : w;
  const yaw = Math.atan2(-nx, -nz);
  const p = (x, y, z) => move(at, nx * (offset + z) - nz * x, y, nz * (offset + z) + nx * x);
  const box = (x, y, z, w, h, d, color) => b.box(p(x, y, z), [w, h, d], color, yaw);
  const pane = (x, y, z, w, h, color) => {
    const a = w / 2, k = h / 2;
    b.face(color, p(x - a, y - k, z), p(x + a, y - k, z), p(x + a, y + k, z), p(x - a, y + k, z));
  };
  return { box, pane, p, width };
}

function casement({ box, pane }, x, y, color, w = 1.08, h = 1.28, shutters = false) {
  box(x, y, .048, w + .19, h + .2, .135, plaster);
  pane(x, y, .132, w + .035, h + .046, shadow);
  for (const s of sides) {
    pane(x + s * w / 4, y + h * .342, .151, w / 2 - .079, h * .21, color === blue ? 0x82a6a6 : cream);
    pane(x + s * w / 4, y - h * .14, .151, w / 2 - .079, h * .621, color);
    if (shutters) {
      const u = x + s * (w / 2 + .218);
      box(u, y, .142, .306, h + .078, .07, pine);
      for (const end of sides) pane(u, y + end * h * .36, .184, .3, .089, tile);
    }
  }
  box(x, y - h / 2 - .088, .117, w + .34, .123, .331, stone);
}

function door({ box, pane }, x, color) {
  box(x, 1.17, .048, 1.46, 2.34, .144, plaster);
  pane(x, 1.109, .138, 1.205, 2.218, shadow);
  for (const s of sides) {
    pane(x + s * .286, .931, .156, .529, 1.824, color);
    pane(x + s * .286, 2.024, .156, .503, .226, amber);
    pane(x + s * .124, .904, .172, .09, .139, 0xd8a759);
  }
  box(x, 2.399, .176, 1.773, .162, .54, tile);
}

// Lift each end of the eaves with the baked tile roof. The ridge is
// .95 m above the wall and the original corners turn up by .28 m.
function roof(b, house, rear, h, chimney) {
  const { p, box, width } = rear, ridge = -house.d / 2;
  const beam = (a, end, radius, color) => b.rod(p(...a), p(...end), radius, color, 4);
  box(0, h - .189, .081, width, .185, .21, timber);
  for (const side of sides) {
    const end = (width / 2 + .5) * side, cap = (width / 2 - .3) * side;
    beam([0, h - .075, .49], [end, h + .205, .49], .112, tile);
    beam([0, h + .923, ridge], [cap, h + 1.002, ridge], .102, tile);
    beam([cap, h + .95, ridge], [end, h + .31, .5], .086, slate);
    for (const u of [.14, .32, .5, .68, .86]) {
      beam([cap * u, h + .89 + .08 * u, ridge], [end * u, h + .02 + .28 * u, .5], .04, tile);
    }
  }
  if (chimney) {
    box(chimney, h + .831, ridge + .95, .57, .99, .482, 0x885340);
    box(chimney, h + 1.331, ridge + .95, .73, .143, .611, stone);
    box(chimney, h + 1.412, ridge + .95, .474, .053, .338, shadow);
  }
}

function landing(b, { p, box }) {
  box(.914, 2.897, .477, 3.97, .194, 1.024, timber);
  box(.914, 3.741, .972, 4.02, .119, .124, lacquer);
  box(.914, 3.137, .972, 3.89, .086, .092, lacquer);
  for (let i = 0; i <= 12; i++) {
    const x = -1.014 + .321 * i;
    box(x, 3.355, .976, i % 3 ? .061 : .112, .754, .096, lacquer);
    if (i % 6 === 0) {
      box(x, 3.741, .464, .106, .119, .954, lacquer);
      b.rod(p(x, 1.957, 0), p(x, 2.82, .916), .106, timber, 4);
    }
  }
  // Herbs catch the light on the outside of the rail.
  box(1.814, 3.527, 1.119, 1.527, .306, .326, 0xb14d34);
  for (let j = 0; j < 5; j++) {
    b.profile(p(1.209 + .304 * j, 3.679, 1.125),
      [[-.065, .128], [.152, .236], [.294 + .122 * Math.sin(j * 4.12), .103]], j % 2 ? 0x5d793f : 0x84a148, 5);
  }
}

// The line sags between two hooks over the service lane. Leave the
// cloth just above the first floor band, clear of the doors below.
function washing(b, from, to) {
  const line = t => move(mix(from, to, t), 0, -.316 * Math.sin(t * Math.PI), 0);
  const colors = [0xf1e3c6, 0x467894, 0xf5b82a, 0xde8066];
  let a = from;
  for (let i = 1; i <= 8; i++) {
    const next = line(i / 8);
    b.rod(a, next, .022, timber, 3);
    a = next;
  }
  colors.forEach((color, i) => {
    const t = .18 + .211 * i;
    const cloth = [-1, 0, 1].map(side => {
      const point = line(t + .084 * side);
      return [point, move(point, .049 * side, -.764 - .173 * Math.sin(4 * i), .189 + .141 * side * side)];
    });
    b.skin(cloth, color, false, false);
  });
}

function shanghai(b, entry) {
  const find = (width, depth) => entry.solids.find(s => s.w === width && s.d === depth);
  const shop = find(6.8, 4.8), east = find(5, 5), west = find(5.2, 5);
  if (!shop || !east || !west) return;
  const rear = wall(b, shop);
  // The shop is built on the slope. The road side sits level while
  // the loading entrance needs four steps down to the cobbled lane.
  rear.box(0, -.423, -2.4, 6.96, 1.008, 4.895, slate);
  for (let j = 0; j < 4; j++) rear.box(-2.1, -.444 - .08 * j, .25 + .301 * j, 1.935, .921 - .16 * j, .343, stone);
  door(rear, -2.1, pine);
  casement(rear, -2.1, 4.041, cream, 1.023, 1.307, true);
  casement(rear, -.198, 1.332, blue);
  casement(rear, 1.939, 1.332, amber);
  casement(rear, -.097, 4.05, amber, 1.29, 1.876);
  casement(rear, 1.912, 4.05, blue, 1.29, 1.876);
  landing(b, rear);
  roof(b, shop, rear, 5.6, -1.971);
  for (const side of sides) {
    const end = wall(b, shop, side);
    end.box(0, 2.991, .092, 4.817, .184, .232, plaster);
    for (const s of sides) {
      casement(end, s * 1.116, 1.582, s === side ? blue : cream, 1.26, 1.26);
      casement(end, s * 1.116, 4.094, s === side ? amber : blue, 1.024, 1.27, side > 0);
    }
  }
  for (const house of [east, west]) {
    const back = wall(b, house), low = house === east;
    const h = low ? 5.2 : 6, s = low ? 1 : -1;
    door(back, s * 1.128, low ? lacquer : pine);
    back.box(0, 2.726, .052, house.w + .084, .158, .214, plaster);
    casement(back, -s * .97, 1.476, low ? cream : blue, 1.405, 1.363);
    casement(back, 1.183, h - 1.462, low ? blue : amber, 1.123, 1.351, !low);
    casement(back, -1.183, h - 1.462, low ? amber : blue, 1.123, 1.351, !low);
    roof(b, house, back, h, low ? 0 : 1.617);
    const end = wall(b, house, s);
    casement(end, 1.021, h - 1.462, cream);
    casement(end, -1.021, h - 1.462, blue);
    casement(end, .113, 1.434, blue, 1.312, 1.234);
  }
  washing(b, rear.p(-3.159, 4.383, .014), wall(b, east).p(2.209, 4.502, .013));
}

// Across the road the last hotel has a sunburst in the end wall. Carry
// the white eyebrows round from the arcade just above the louvres.
function palms(b, hotel) {
  const { p, box, pane } = wall(b, hotel, 1);
  const ivory = 0xfff3d2, teal = 0x197785, coral = 0xe15342;
  box(0, .231, .03, 5.637, .486, .102, teal);
  box(0, 2.866, .165, 5.669, .204, .436, ivory);
  for (const x of [-1.616, 0, 1.616]) {
    box(x, 1.563, .042, 1.328, 1.702, .121, ivory);
    pane(x, 1.563, .119, 1.071, 1.451, tile);
    for (let j = 0; j < 5; j++) {
      const y = 1.113 + .251 * j;
      b.face(blue, p(x - .534, y, .136), p(x + .534, y, .136), p(x + .534, y - .194, .214), p(x - .534, y - .194, .214));
    }
  }
  const horizon = 4.449;
  const sun = (i, r, z) => p(r * Math.cos(i * Math.PI / 20), horizon + r * Math.sin(i * Math.PI / 20), z);
  const centre = p(0, horizon, .052);
  for (let i = 0; i < 20; i++) {
    b.face(coral, centre, sun(i, 1.137, .052), sun(i + 1, 1.137, .052));
    b.face(ivory, sun(i, 1.137, .052), sun(i + 1, 1.137, .052), sun(i + 1, 1.326, .034), sun(i, 1.326, .034));
  }
  for (let i = 2; i < 20; i += 2) {
    const reach = i % 4 ? 2.473 : 2.005;
    b.face(ivory, sun(i - .43, 1.468, .033), sun(i + .43, 1.468, .033), sun(i + .258, reach, .091), sun(i - .258, reach, .091));
  }
  for (let j = 0; j < 3; j++) {
    box(0, horizon - .113 - j * .333, .062, 4.833 - j * .854, .217, .184, teal);
    pane(0, horizon - .113 - j * .333, .162, .994 - j * .257, .218, ivory);
  }
}

// Three lancets under one pointed arch. The sill begins above the foot
// of the wheel and the transom lines up with the windows on the long side.
function parliament(b, hall) {
  const { p, box, pane } = wall(b, hall, 1);
  const glass = 0x4d6880, gold = 0xc2a268, pale = 0xead3a2;
  for (const i of [-1, 0, 1]) {
    const x = i * .72, top = i ? 3.841 : 4.327;
    pane(x, 1.6, .047, .508, 1.8, glass);
    pane(x, (2.733 + top) / 2, .047, .508, top - 2.733, glass);
    b.face(glass, p(x - .254, top, .047), p(x + .254, top, .047), p(x, top + .382, .047));
  }
  box(0, .595, .074, 2.787, .21, .234, gold);
  box(0, 2.611, .069, 2.43, .222, .212, gold);
  for (const s of sides) {
    box(s * .36, 2.468, .068, .166, 3.546, .157, pale);
    const arch = [[1.196, .594], [1.196, 3.479], [1.077, 4.127], [.731, 4.684], [0, 5.238]];
    b.skin(arch.map(([x, y]) => {
      const rise = Math.max(0, y - 3.479) * .077;
      return [p(s * x * .917, y - rise, .154), p(s * x * 1.083, y + rise, .154), p(s * x * 1.083, y + rise, 0)];
    }), pale, false, false);
  }
}

export function waterfront(ctx, places) {
  const lane = places?.find(place => place.name === 'ch_shanghai');
  if (!lane) return;
  const b = workshop();
  shanghai(b, lane.entry);
  const london = places.find(place => place.name === 'ch_london')?.entry.solids;
  const hotel = london?.find(s => s.w === 4.7 && s.d === 5.6);
  if (hotel) palms(b, hotel);
  const hall = london?.find(s => s.w === 7.6 && s.d === 3.4);
  if (hall) parliament(b, hall);
  ctx.display('The harbour façades', b, 97);
}
