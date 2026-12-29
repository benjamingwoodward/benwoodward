// The enamel plaque occupying the portrait panel in art/chapters/places/hackathon.py.
// Keep the lettering on the surrounding board clear even in an oblique view.
import { Shape, ShapeGeometry, Vector2 } from 'three';
import { clay, lit } from './clay.js';

const midnight = '#142039', bronze = lit('#65411e', 1), gold = lit('#9e6222', 1), glint = lit('#d6a85c', 1);
const cut = (points) => new ShapeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))));

function plaque(root, part) {
  // The Blender panel is 2.7 x 3.3 m, set 32 cm proud of the board's axis.
  root.position.set(1.65, 34.4 + 2.45, .58);
  const b = part(root);
  // The base extends past the projecting white brush tips on the old panel.
  b.box([0, 0, -.164], [3.21, 3.56, .328], midnight);
  for (const s of [-1, 1]) {
    b.box([1.344 * s, 0, .01], [.032, 3.25, .02], bronze);
    b.box([0, 1.61 * s, .01], [2.69, .032, .02], bronze);
  }

  // Paired leaves in two shades, each following the tangent of the bough.
  const leaf = cut([[0, 0], [.086, .065], [.19, .068], [.30, 0], [.16, -.06], [.08, -.05]]);
  for (const s of [-1, 1]) {
    const branch = (a) => [s * 1.045 * Math.cos(a), 1.17 * Math.sin(a) - .04, .047];
    b.wire(Array.from({ length: 11 }, (_, i) => branch(-1.7 + .22 * i)), .024, bronze, 4);
    for (let i = 0; i < 8; i++) {
      const a = -1.42 + .244 * i;
      const tilt = Math.atan2(1.17 * Math.cos(a), -s * 1.045 * Math.sin(a));
      for (const side of [-1, 1]) {
        b.add(leaf, side > 0 ? glint : gold, branch(a), [1, 1, 1], [0, 0, tilt + side * s * .53]);
      }
    }
    // Cast handles, tucked just behind the flared bowl.
    b.wire([[.38, .56], [.69, .61], [.73, .39], [.56, .16], [.28, .03]]
      .map(([x, y]) => [s * x, y, .096]), .053, gold, 6);
  }
  b.box([0, -.77, .079], [.84, .18, .132], bronze);
  b.box([0, -.675, .079], [.76, .05, .14], gold);
  b.loft([[-.65, .29, .08], [-.56, .23, .07], [-.48, .087, .05], [-.20, .087, .05],
    [-.11, .20, .088], [.01, .31, .11], [.21, .412, .125], [.67, .49, .14]], gold, 14, [0, 0, .143]);
  b.box([0, .706, .155], [1.074, .088, .307], glint);
  b.box([0, -.25, .143], [.286, .075, .158], glint);
  b.add(cut([[-.357, .606], [-.236, .606], [-.16, .035], [-.245, .128]]), glint, [0, 0, .274]);
  b.add(cut([[.36, .59], [.39, .59], [.32, .184], [.15, -.02]]), bronze, [0, 0, .271]);
  const star = cut(Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI * i / 5, r = i % 2 ? .113 : .273;
    return [Math.sin(a) * r, Math.cos(a) * r];
  }));
  b.add(star, glint, [0, 1.137, .057]);
}

export function mountAward(world) {
  // Parent to the actual animated mesh. Its visibility keys, occlusion and
  // camera layers also apply to the emblem when seeking in either direction.
  const parent = world.place.nodes.winner?.children.find(child => child.isMesh);
  if (!parent) return;
  const { root } = clay(world, 'First place', plaque, { parent, warmth: .35 });
  for (const mesh of root.children) {
    mesh.layers = parent.layers;
    mesh.userData.shadow = false;
  }
}
