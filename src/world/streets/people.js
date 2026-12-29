// A drawing in space. Hold each palm and shoe on its mark, then solve for
// the shoulders, elbows and knees. The same joints can follow the pedals,
// a parcel or a school friend's hand, even when the film is scrubbed.
import * as T from 'three';
import { PI, pair, vary, smooth } from './kit.js';
import { bicycle, dark, black, red, gold, blue, iron } from './goods.js';
import { bodice, costume, head, soft } from './wardrobe.js';

export const wave = (t) => Math.sin(PI * Math.min(1, Math.max(0, t)));
const zero = () => 0;
const up = new T.Vector3(0, 1, 0);
const axis = new T.Vector3(),
  along = new T.Vector3(),
  bend = new T.Vector3();

// Project the elbow towards the outside of the sleeve and the knee
// towards the toe. The arc flattens naturally as the limb straightens.
function joint(root, tip, pivot, guide, span) {
  along.subVectors(tip, root);
  const gap = along.length();
  along.divideScalar(Math.max(0.0001, gap));
  bend.copy(guide).addScaledVector(along, -guide.dot(along)).normalize();
  const reach = Math.max(0.015, span * span - gap * gap);
  pivot.lerpVectors(root, tip, 0.51).addScaledVector(bend, 0.492 * Math.sqrt(reach));
}

function section(k, top, bottom, draw) {
  k.hinge(
    0,
    0,
    0,
    0,
    (o) => {
      axis.subVectors(top, bottom);
      o.position.lerpVectors(top, bottom, 0.5);
      o.scale.y = Math.max(0.002, axis.length());
      o.quaternion.setFromUnitVectors(up, axis.normalize());
    },
    draw,
  );
}

function arm(k, c, side, pose, opts) {
  const cloth = c.cloth,
    skin = c.skin,
    weight = c.build;
  const b = (...p) => soft(k, ...p);
  const top = new T.Vector3(side * 0.19 * weight, 0.399, 0.012),
    elbow = new T.Vector3(),
    palm = new T.Vector3(),
    guide = new T.Vector3(side * 0.64, -0.85, -0.29);
  let lift = 0;
  const carried = opts.carry && side === 1;
  const gesture = opts.gesture ?? zero;
  function place(t) {
    const raising = side === 1 ? gesture(t) : 0;
    lift = opts.reach ? 0.97 : raising - 0.34 * side * pose.stride;
    const coasting = Math.max(0, Math.sin(lift));
    palm.set(
      side * (0.272 + 0.033 * coasting),
      0.4 - 0.472 * Math.cos(lift) + 0.135 * Math.sin(lift),
      0.025 + 0.485 * Math.sin(lift) + 0.133 * Math.cos(lift),
    );
    if (side < 0 && !opts.reach && !opts.stride) {
      palm.x += 0.017 * c.side;
      palm.y += 0.012 * Math.cos(pose.step);
      palm.z += 0.029 * Math.sin(pose.step);
    }
    if (c.seated && side < 0 && !opts.reach) palm.set(-0.129, 0.086, 0.281);
    if (opts.calling && side > 0) palm.set(0.213, 0.595, 0.158);
    if (c.role === 'watcher' && side < 0) palm.set(-0.106, 0.111, 0.278);
    if (c.role === 'traveler' && side < 0) palm.set(-0.157, 0.465, 0.342);
    if (c.role === 'doctor' || c.role === 'reader') {
      if (c.seated) palm.set(side * 0.129, 0.148 + 0.016 * Math.sin(pose.step + side), 0.334);
    }
    // A fixed point is specified in the coordinate system of the scene.
    // Convert through the body pose, including its lean and breathing.
    if (opts.grip && opts.grip(side, t, palm)) {
      palm.sub(pose.at).applyAxisAngle(up, -pose.yaw).divideScalar(pose.height);
      palm.sub(pose.hips).applyQuaternion(pose.inverse);
    }
    if (opts.ride) {
      palm
        .set(side * 0.26, 1.014, 0.489)
        .sub(pose.hips)
        .applyQuaternion(pose.inverse);
    }
    joint(top, palm, elbow, guide, 0.552);
  }
  // The pivot is also the update point for both linked sleeves.
  k.hinge(
    top.x,
    top.y,
    top.z,
    0,
    (_, t) => place(t),
    () => {
      b(0, 0.002, 0, 0.09 * weight, 0.087, 0.094, cloth, 0.072);
    },
  );
  section(k, top, elbow, () => {
    k.turn(0, 0, 0, 0.09 * weight, 1.137, 0.091, cloth);
    if (c.cut === 'polo' || c.cut === 'stripe' || c.role === 'courier') {
      k.turn(0, -0.221, 0, 0.097 * weight, 0.114, 0.099, c.accent);
    }
    b(0, -0.483, 0, 0.072 * weight, 0.26, 0.07, cloth);
  });
  section(k, elbow, palm, () => {
    k.turn(0, 0.079, 0, 0.077 * weight, 0.886, 0.076, cloth);
    k.turn(0, -0.313, 0, 0.068 * weight, 0.173, 0.068, c.coat ? c.shirt : vary(cloth, 0.81));
    b(0, -0.44, 0, 0.046, 0.163, 0.045, skin);
  });
  k.hinge(
    0,
    0,
    0,
    0,
    (o) => {
      o.position.copy(palm);
      o.rotation.x = opts.calling ? -0.31 : opts.ride ? -0.73 : -lift;
      o.rotation.z = side * 0.134;
    },
    () => {
      b(0, -0.004, 0.004, 0.052, 0.074, 0.059, skin, 0.067, 0, -side * 0.182);
      b(-side * 0.047, 0.012, 0.021, 0.024, 0.049, 0.031, vary(skin, 1.041), 0.197, 0, side * 0.649);
      if (side > 0 && (c.role === 'friend' || c.role === 'analyst' || c.role === 'operator')) {
        b(-0.004, -0.087, 0.035, 0.019, 0.056, 0.021, skin, -0.164);
      }
      if (carried) {
        const edge = c.role === 'sales' ? -0.116 : c.role === 'optimist' ? -0.082 : -0.057;
        k.at(edge, 0.474, -0.161, 0, () => opts.carry(k, 1));
        if (c.role === 'sales') b(-0.015, 0.003, 0.069, 0.055, 0.021, 0.019, skin, 0.184, 0.27, 0.065);
      }
    },
  );
}

function leg(k, c, s, pose, opts) {
  const hip = new T.Vector3(),
    knee = new T.Vector3(),
    ankle = new T.Vector3(),
    guide = new T.Vector3(s * 0.089, 0, 1),
    trouser = c.trousers;
  let ankleTilt = 0;
  const trainer = c.child || opts.ride || c.role === 'swimmer';
  const shoe = trainer ? 0xf5d6a9 : 0x573631;
  const b = (...p) => soft(k, ...p);
  k.hinge(
    0,
    0,
    0,
    0,
    (o, t) => {
      hip.set(s * 0.096 * c.build, 0, 0).add(pose.hips);
      const heel = Math.max(0, pose.lift * s);
      // The planted foot moves evenly backwards relative to the torso.
      // The returning shoe takes the lighter, faster arc through the air.
      const pace = heel ? pose.stride : (2 / PI) * Math.asin(Math.min(1, Math.max(-1, pose.stride)));
      const strideLength = c.child ? 0.371 : 0.317;
      ankle.set(s * 0.114, 0.087 + heel * 0.128, 0.043 * pose.balance * s + pace * s * strideLength);
      ankleTilt = heel * (0.128 - 0.168 * s * pose.stride);
      if (c.seated) {
        ankle.set(s * 0.112, 0.094, 0.401 + 0.049 * s * c.side);
        ankleTilt = 0;
      }
      if (opts.ride) {
        const a = crank(t, s);
        ankle.set(s * 0.139, 0.411 + 0.164 * Math.sin(a), 0.068 + 0.164 * Math.cos(a));
        ankleTilt = 0.081 * Math.sin(a);
      }
      if (c.role === 'driver') ankle.set(s * 0.147, 0.201, 0.439);
      joint(hip, ankle, knee, guide, 0.778);
      o.position.copy(knee);
    },
    () => {
      b(0, 0, 0, 0.075, 0.079, 0.084, trouser);
    },
  );
  section(k, hip, knee, () => {
    k.turn(0, 0, 0, 0.101 * c.build, 1.04, 0.102, trouser);
    b(0, 0.377, -0.02, 0.102 * c.build, 0.251, 0.108, trouser);
  });
  section(k, knee, ankle, () => {
    k.turn(0, 0.029, 0, 0.077, 0.994, 0.079, vary(trouser, 0.939));
    k.turn(0, -0.346, 0, 0.073, 0.126, 0.08, vary(trouser, 1.23));
  });
  k.hinge(
    0,
    0,
    0,
    0,
    (o) => {
      o.position.copy(ankle);
      o.rotation.y = s * 0.102;
      o.rotation.x = ankleTilt;
    },
    () => {
      b(0, -0.047, 0.044, 0.083, 0.039, 0.157, dark);
      b(0, -0.013, 0.054, 0.078, 0.061, 0.152, shoe, 0.114);
      b(0, 0.006, -0.011, 0.068, 0.077, 0.082, shoe);
      if (trainer) b(0, 0.029, 0.117, 0.072, 0.015, 0.027, red, 0.171);
    },
  );
}

function handset(k, ebonite = 0x192e39) {
  k.line(
    [
      [0.124, 0.661, 0.042],
      [0.203, 0.653, 0.066],
      [0.217, 0.576, 0.143],
      [0.201, 0.517, 0.219],
      [0.116, 0.511, 0.223],
    ],
    0.026,
    ebonite,
  );
  soft(k, 0.147, 0.676, 0.047, 0.055, 0.064, 0.06, ebonite);
  soft(k, 0.13, 0.512, 0.211, 0.059, 0.05, 0.064, ebonite);
}

export function person(k, x, y, z, angle, opts = {}) {
  const c = costume(opts),
    a = opts.height ?? 1,
    seed = 1.397 * x + 1.823 * z + c.expression * 1.671;
  const pose = {
    at: new T.Vector3(x, y, z),
    yaw: angle,
    height: a,
    hips: new T.Vector3(),
    inverse: new T.Quaternion(),
    stride: 0,
    lift: 0,
    step: 0,
    balance: 0,
  };
  const stride = opts.stride ?? zero,
    lift = opts.lift ?? zero,
    nod = opts.nod ?? zero;
  function figure() {
    k.hinge(
      0,
      0,
      0,
      0,
      (o, t) => {
        o.scale.setScalar(a);
        pose.stride = stride(t);
        pose.lift = lift(t);
        pose.step = t.time * 1.817 + seed;
        pose.balance = 0.66 * c.side + 0.31 * Math.sin(pose.step * 0.536);
        const bob = 0.027 * Math.abs(pose.stride);
        const y = opts.ride ? 1.023 : c.seated ? 0.532 : 0.855 - bob;
        const x = c.seated || opts.ride ? 0 : pose.balance * 0.025 - 0.021 * pose.lift;
        pose.hips.set(x, y, 0);
      },
      () =>
        k.shade(0.966, 0.393, () => {
          k.hinge(
            0,
            0,
            0,
            0,
            (o, t) => {
              o.position.copy(pose.hips);
              const lean = opts.ride ? 0.358 : c.role === 'driver' ? 0.213 : opts.reach ? 0.128 : c.seated ? 0.102 : 0.047;
              o.rotation.set(
                lean + 0.014 * Math.sin(pose.step) + 0.041 * Math.abs(pose.stride),
                -0.092 * pose.stride + 0.071 * nod(t),
                -0.046 * pose.balance - 0.047 * pose.stride,
                'YXZ',
              );
              pose.inverse.copy(o.quaternion).invert();
            },
            () => {
              bodice(k, c);
              if (opts.calling) handset(k, opts.receiver);
              k.hinge(
                0,
                0.52,
                0.041,
                0,
                (o, t) => {
                  const size = 1 + (1 - a) * 0.54;
                  o.scale.setScalar(size);
                  const tilt = opts.ride ? -0.46 : c.role === 'watcher' ? -0.132 : opts.reach ? 0.202 : opts.calling ? 0.062 : 0.042;
                  const turn = opts.calling ? 0.031 : 0.131;
                  o.rotation.set(
                    tilt + 0.039 * Math.sin(pose.step * 0.993),
                    nod(t) + turn * Math.cos(pose.step * 0.619),
                    0.043 * c.side + 0.043 * Math.sin(pose.step * 0.818),
                    'YXZ',
                  );
                },
                () => head(k, c),
              );
              for (const side of pair) arm(k, c, side, pose, opts);
            },
          );
          for (const side of pair) leg(k, c, side, pose, opts);
        }),
    );
  }
  if (opts.walk) k.hinge(x, y, z, angle, opts.walk, figure);
  else k.at(x, y, z, angle, figure);
}

// One turn every four metres. Each ankle is tied to its own pedal through
// the whole cycle, including when the rider brakes at the foot of the ramp.
const travelled = ({ s }) => {
  const m = Math.min(943, Math.max(835, s + 9));
  return m - 3.48 * smooth(934, 943, m);
};
const crank = (t, s) => -travelled(t) * PI * 0.5 + (s > 0 ? 0 : PI);
export function courier(k, route) {
  k.hinge(
    0,
    0,
    0,
    0,
    (o, t) => {
      const p = route(t);
      o.position.set(p.x, p.y + 0.032, p.z);
      o.rotation.y = p.yaw + PI / 2;
      o.rotation.z = p.slope;
    },
    () => {
      bicycle(k, 0, 0, 0, red, true, (t) => -travelled(t) / 0.341);
      person(k, -0.181, 0, 0, PI / 2, {
        role: 'courier',
        shirt: blue,
        hat: gold,
        ride: true,
        nod: (t) => 0.131 * Math.sin(0.873 * t.time),
      });
      for (const s of pair) {
        k.hinge(
          -0.05,
          0.312,
          -s * 0.119,
          0,
          (o, t) => (o.rotation.z = crank(t, s)),
          () => {
            k.box(0.082, 0, 0, 0.184, 0.033, 0.035, iron);
            k.hinge(
              0.164,
              0,
              -s * 0.023,
              0,
              (o, t) => (o.rotation.z = -crank(t, s)),
              () => {
                k.box(0, 0, 0, 0.127, 0.037, 0.1, black);
              },
            );
          },
        );
      }
    },
  );
}
