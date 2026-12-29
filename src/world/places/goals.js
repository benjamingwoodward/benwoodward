import { PlaneGeometry } from 'three';
import { location } from '../route.js';
import { clay } from './clay.js';
import { smooth } from './motion.js';

// In the margin beside the pencil, the same fork as on the road.
// One path runs between the towers and the other goes to a front door.
function sketch(root, part) {
  // Follow the six-degree rise of the right page in crossroads.py, just
  // clear of the raised paint on the sheet.
  root.position.fromArray(location(718, [-6.097, 20.733, 77.25]));
  root.rotation.z = Math.PI / 30;
  const b = part(), nib = new PlaneGeometry();
  const graphite = '#33334a', soft = '#696071';
  function trace(points, width = .014, ink = graphite) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [u, v] = points[i];
      const angle = Math.atan2(v - z, u - x), length = Math.hypot(u - x, v - z);
      b.add(nib, ink, [(x + u) / 2, 0, (z + v) / 2], [length + width * .54, width, 1], [-Math.PI / 2, -angle, 0]);
    }
  }

  trace([[-.232, .269], [-.183, .196], [-.17, .157], [-.176, .096], [-.198, .011], [-.195, -.04], [-.157, -.116]]);
  trace([[-.151, .269], [-.118, .175], [-.119, .117], [-.14, .035], [-.131, -.008], [-.084, -.05], [-.02, -.074], [.007, -.121]]);
  trace([[-.155, -.044], [-.128, -.11]]);
  trace([[-.155, -.044], [-.087, -.078], [-.058, -.114]]);
  for (const [x, z] of [[-.169, .22], [-.146, .153], [-.158, .074], [-.171, .007]])
    trace([[x, z], [x + .001, z - .031]], .007, soft);

  // A skyline in two strokes, one aerial, a few floors.
  trace([[-.237, -.144], [-.237, -.223], [-.19, -.222], [-.19, -.282], [-.127, -.285], [-.124, -.251], [-.084, -.251], [-.085, -.146]]);
  trace([[-.247, -.145], [-.169, -.14], [-.074, -.143]], .01);
  trace([[-.158, -.287], [-.158, -.32]], .008);
  trace([[-.19, -.223], [-.19, -.143]], .008);
  for (let i = 0; i < 4; i++) trace([[-.171, -.245 + .023 * i], [-.132, -.245 + .023 * i]], .008, soft);

  trace([[-.053, -.224], [.005, -.282], [.024, -.281], [.086, -.227]], .015);
  trace([[-.038, -.234], [-.04, -.14], [.074, -.144], [.072, -.229]]);
  trace([[-.01, -.144], [-.01, -.204], [.028, -.205], [.028, -.145]], .009);
  trace([[.038, -.256], [.04, -.297], [.063, -.296], [.062, -.25]], .009);
  trace([[.122, -.244], [.145, -.212], [.19, -.279], [.218, -.312]], .018, '#b74729');
  nib.dispose();
}

export function makeGoals(world) {
  const { root } = clay(world, 'Two pencilled roads', sketch, { range: 9, warmth: .55, sky: .78 });
  const ink = root.children[0], line = ink.geometry;
  ink.visible = false;
  let time = 0;
  return (dt, ready) => {
    if (ready ? time === 2.64 : !time) return;
    time = ready ? Math.min(2.64, time + dt) : 0;
    // Reveal complete strokes in drawing order, keeping the check for last.
    const share = world.calm ? 1 : smooth(0, 2.64, time);
    ink.visible = ready;
    line.setDrawRange(0, 6 * Math.floor(share * line.index.count / 6));
  };
}
