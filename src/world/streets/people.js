// Small figures handling something, hurrying to school, pushing a bicycle.
// Heads, feet and hands each have their own pivot. They are instances in the
// same batches as everything else that moves on their street.
import { PI, pair } from './kit.js';
import { bicycle, dark, black, paper, red, green, gold, blue } from './goods.js';

const skins = [0xf1b38d, 0xb47050, 0xd48e69, 0xffcaa2],
  hair = [0x643d32, 0x352d39, 0xac593b, 0xbf8955];
export const wave = (t) => Math.sin(PI * Math.min(1, Math.max(0, t)));
const zero = () => 0;

export function person(k, x, y, z, angle, opts = {}) {
  const { box, pole, ball, hinge } = k;
  const {
    height: a = 1,
    shirt = green,
    coat = 0,
    skin = 0,
    hat = 0,
    apron = false,
    bag = false,
    reach = false,
    seated = false,
    stride = zero,
    nod = zero,
    gesture = zero,
    walk,
    carry,
  } = opts;
  const eyes = skins[skin],
    locks = hair[skin];
  function figure() {
    const legHeight = seated ? 0.54 : 0.854;
    // The hips and shoulders move as one on each footfall.
    hinge(
      0,
      legHeight * a,
      0,
      0,
      (o, t) => {
        o.position.y = (legHeight + 0.034 * Math.abs(stride(t))) * a;
        o.rotation.y = 0.076 * stride(t);
      },
      () => {
        k.shade(0.95, 0.42, () => {
          const cloth = coat || shirt;
          ball(0, 0.226 * a, 0.018 * a, 0.242 * a, 0.359 * a, 0.179 * a, cloth);
          box(0, 0.174 * a, 0.014 * a, 0.353 * a, 0.359 * a, 0.253 * a, cloth);
          if (coat) {
            box(0, 0.252 * a, 0.148 * a, 0.168 * a, 0.392 * a, 0.047 * a, shirt);
            for (const s of pair) box(s * 0.091 * a, 0.283 * a, 0.172 * a, 0.041 * a, 0.341 * a, 0.034 * a, coat, -0.086, 0, -s * 0.122);
          }
          if (apron) {
            box(0, 0.142 * a, 0.173 * a, 0.305 * a, 0.471 * a, 0.038 * a, paper);
            box(0, 0.113 * a, 0.195 * a, 0.201 * a, 0.113 * a, 0.037 * a, 0xdbae82);
            for (const s of pair) k.beam([0.089 * a * s, 0.358 * a, 0.163 * a], [0.118 * a * s, 0.49 * a, 0.011 * a], 0.036 * a, paper);
          }
          if (bag) {
            box(0, 0.196 * a, -0.183 * a, 0.341 * a, 0.411 * a, 0.184 * a, red);
            box(0, 0.122 * a, -0.261 * a, 0.279 * a, 0.189 * a, 0.101 * a, gold);
            for (const s of pair) box(s * 0.136 * a, 0.37 * a, 0, 0.051 * a, 0.144 * a, 0.287 * a, red);
          }
          pole(0, 0.526 * a, 0.037 * a, 0.06 * a, 0.156 * a, eyes);
          hinge(
            0,
            0.517 * a,
            0.068 * a,
            0,
            (o, t) => {
              o.rotation.y = nod(t);
              o.rotation.x = 0.112 + Math.cos(t.time * 2.1 + x) * 0.043;
            },
            () => {
              const scale = a + (1 - a) * 0.29;
              const head = (x, y, z, w, h, d, c) => ball(x * scale, y * scale, z * scale, w * scale, h * scale, d * scale, c);
              head(0, 0.13, 0.006, 0.119, 0.157, 0.123, eyes);
              head(0, 0.183, -0.061, 0.133, 0.169, 0.109, locks);
              head(0, 0.245, 0.017, 0.143, 0.085, 0.126, locks);
              for (const s of pair) {
                head(0.093 * s, 0.173, -0.018, 0.037, 0.089, 0.105, locks);
                head(0.046 * s, 0.141, 0.103, 0.011, 0.019, 0.012, 0x392c33);
                head(0.095 * s, 0.113, 0.011, 0.027, 0.035, 0.03, eyes);
              }
              head(0, 0.115, 0.116, 0.021, 0.018, 0.021, 0xdf9066);
              if (hat) {
                pole(0, 0.263 * scale, 0.009 * scale, 0.154 * scale, 0.054 * scale, hat);
                head(0, 0.306, -0.007, 0.145, 0.101, 0.139, hat);
                if (apron) head(0.015, 0.349, 0.007, 0.182, 0.126, 0.156, paper);
                else box(0, 0.251 * scale, 0.141 * scale, 0.22 * scale, 0.03, 0.107 * scale, hat);
              }
            },
          );
          for (const s of pair) {
            if (opts.calling && s === 1) {
              // A handset tucked into the cheek, elbow supported on the desk.
              k.beam([0.195, 0.414, 0.017], [0.315, 0.292, 0.272], 0.132, cloth);
              ball(0.312, 0.292, 0.263, 0.084, 0.088, 0.079, cloth);
              k.beam([0.312, 0.291, 0.277], [0.219, 0.612, 0.176], 0.128, cloth);
              ball(0.213, 0.608, 0.149, 0.061, 0.089, 0.058, eyes);
              k.line(
                [
                  [0.128, 0.651, 0.038],
                  [0.227, 0.657, 0.061],
                  [0.211, 0.529, 0.212],
                  [0.138, 0.487, 0.212],
                ],
                0.038,
                0x203944,
              );
              ball(0.159, 0.662, 0.042, 0.055, 0.064, 0.059, black);
              ball(0.139, 0.489, 0.213, 0.061, 0.059, 0.053, black);
            } else
              hinge(
                0.195 * s * a,
                0.414 * a,
                0.017 * a,
                0,
                (o, t) => {
                  o.rotation.z = 0.16 * s;
                  o.rotation.x = reach ? -0.97 : 0.049 + s * 0.33 * stride(t) - (s > 0 ? gesture(t) : 0);
                },
                () => {
                  box(0, -0.124 * a, 0.006 * a, 0.129 * a, 0.307 * a, 0.141 * a, cloth);
                  ball(0, -0.243 * a, 0.014 * a, 0.073 * a, 0.084 * a, 0.082 * a, cloth);
                  box(0, -0.343 * a, 0.086 * a, 0.111 * a, 0.266 * a, 0.124 * a, cloth, -0.49);
                  ball(0, -0.474 * a, 0.161 * a, 0.068 * a, 0.082 * a, 0.079 * a, eyes);
                  if (carry && s === 1) carry(k, a);
                },
              );
            hinge(
              s * 0.087 * a,
              0,
              0,
              0,
              (o, t) => {
                o.rotation.x = seated ? -PI / 2 : -0.493 * s * stride(t);
              },
              () => {
                box(0, -0.205 * a, 0, 0.143 * a, 0.449 * a, 0.152 * a, 0x394459);
                hinge(
                  0,
                  -0.421 * a,
                  0,
                  0,
                  (o, t) => {
                    o.rotation.x = seated ? PI / 2 : 0.32 * Math.abs(stride(t));
                  },
                  () => {
                    box(0, -0.191 * a, 0, 0.123 * a, 0.38 * a, 0.135 * a, 0x374058);
                    box(0, -0.364 * a, 0.031 * a, 0.144 * a, 0.126 * a, 0.255 * a, dark);
                    box(0, -0.418 * a, 0.041 * a, 0.143 * a, 0.027 * a, 0.257 * a, black);
                  },
                );
              },
            );
          }
        });
      },
    );
  }
  if (walk) hinge(x, y, z, angle, walk, figure);
  else k.at(x, y, z, angle, figure);
}

// A courier sits over the rear wheel. Both feet turn around the crank centre.
// The side lane stays clear even when the driver backs up under the viaduct.
export function courier(k, route) {
  const { box, ball, hinge } = k;
  hinge(
    0,
    0,
    0,
    0,
    (o, f) => {
      const p = route(f);
      o.position.set(p.x, p.y + 0.032, p.z);
      o.rotation.y = p.yaw + PI / 2;
      o.rotation.z = p.slope;
    },
    () => {
      bicycle(k, 0, 0, 0, red, true);
      k.shade(0.92, 0.32, () => {
        ball(-0.071, 1.201, 0, 0.208, 0.338, 0.221, blue, 0, 0, -0.433);
        box(-0.074, 1.175, 0, 0.282, 0.437, 0.352, blue, 0, 0, -0.462);
        box(-0.049, 1.221, 0, 0.311, 0.082, 0.377, 0xe3c36e, 0, 0, -0.442);
        ball(0.095, 1.618, 0, 0.129, 0.164, 0.118, 0xc57d5e);
        ball(0.074, 1.711, 0, 0.169, 0.123, 0.154, gold);
        for (const s of pair) {
          ball(0.183, 1.627, s * 0.071, 0.014, 0.016, 0.015, black);
          k.line(
            [
              [0.002, 1.352, s * 0.135],
              [0.142, 1.112, s * 0.207],
              [0.29, 1.03, s * 0.247],
            ],
            0.067,
            blue,
          );
          ball(0.301, 1.013, s * 0.26, 0.06, 0.059, 0.062, 0xcd845e);
          // A freewheel at rest. One revolution of the cranks carries
          // the bicycle four metres along the shoulder.
          const pedal = (t) => (Math.min(943, Math.max(835, t.s + 9)) * PI) / 2 + (s * PI) / 2;
          hinge(
            -0.16,
            0.946,
            s * 0.135,
            0,
            (o, t) => {
              o.rotation.z = 0.85 + 0.322 * Math.cos(pedal(t));
            },
            () => {
              box(0, -0.185, 0, 0.141, 0.403, 0.148, black);
              hinge(
                0,
                -0.36,
                0,
                0,
                (o, t) => {
                  o.rotation.z = -1.32 - 0.72 * Math.cos(pedal(t));
                },
                () => {
                  box(0, -0.207, 0, 0.122, 0.428, 0.144, black);
                  box(0.045, -0.428, 0, 0.234, 0.107, 0.133, paper, 0, 0, 0.575);
                },
              );
            },
          );
        }
      });
    },
  );
}
