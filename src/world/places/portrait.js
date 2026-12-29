// The oil portraits use the same axes as the animated clay heads. The
// skull sits at the chin, +z faces forward, measurements are millimetres.
import * as T from 'three';
import { smooth } from './motion.js';
import { facePlanes } from './face-planes.js';
import { oilLight, sitter, eyelids } from './portrait-paint.js';

const { cos, sin, PI, max, exp } = Math;
const mix = T.MathUtils.lerp;
function section(table, y) {
  let i = 1;
  while (i < table.length - 1 && y > table[i][0]) i++;
  const a = table[i - 1],
    b = table[i];
  return a.slice(1).map((x, j) => mix(x, b[j + 1], T.MathUtils.clamp((y - a[0]) / (b[0] - a[0]), 0, 1)));
}

const colour = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const white = [1, 1, 1];
const childScale = 0.906;
function likeness({ role, style, child, glasses, hair: pigment }) {
  const kid = role === 'harbor' || role === 'sketch',
    young = child || kid,
    elder = style === 'elder';
  const bun = style === 'bun' || style === 'wave',
    long = style === 'long';
  const crop = role === 'clerk' || role === 'pupil',
    curl = style === 'curl' || role === 'runner' || kid;
  const hair = colour(pigment).map((c) => c * (elder ? 0.93 : 0.84));
  const seed = role?.length ?? 0;
  const pos = [],
    colouring = [],
    parts = [],
    index = [];
  const point = (x, y, z, base, w, layer) => {
    // Lower the features, ears and spectacles together on a young head.
    // Blend out through the forehead so the crown still meets the hair.
    const scale = young && layer !== 3 ? mix(childScale, 1, smooth(135, 220, y)) : 1;
    pos.push(x, y * scale, z);
    colouring.push(...base, w);
    parts.push(layer);
  };
  function grid(n, m, fn) {
    const base = pos.length / 3;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i < n; i++) {
        const a = (2 * PI * i) / n;
        fn(sin(a), cos(a), j / m, a, i);
        if (j) {
          const l = base + (j - 1) * n + i,
            r = base + (j - 1) * n + ((i + 1) % n);
          index.push(l, r, l + n, r, r + n, l + n);
        }
      }
  }
  const w = young ? 0.95 : bun || long ? 0.934 : 1;
  facePlanes(
    index,
    (x, y, z) => {
      const shade = 1 - 0.13 * smooth(5, -70, z) - 0.09 * smooth(15, -2, y);
      point(x, y, z, white, shade, 1);
    },
    { young, slim: bun || long, elder },
  );
  // The outer ear folds towards the cheek. The bowl is recessed and
  // its rim has its own return, visible in profile and from behind.
  for (const k of [-1, 1]) {
    grid(22, 11, (s, c, t) => {
      const h = sin(PI * t),
        v = c * h,
        u = s * h + 0.21 * v - 0.076;
      const curl = 6 * exp(-(((t - 0.33) / 0.078) ** 2)) - 3 * exp(-((t / 0.135) ** 2));
      const offset = cos(PI * t) * 6 + curl;
      point(
        k * (w * 84 - u * 12 + offset + 4 * v),
        86 + 26 * v,
        -11 + 22 * u + 0.47 * offset,
        white,
        0.89 + (0.08 * curl) / 6,
        2,
      );
    });
  }
  // Sweep elliptical bundles of strands along a transported frame.
  function lock(path, tint, light = 1, depth = 0.57, n = 7, m = 12, style = 3) {
    const curve = new T.CatmullRomCurve3(
      path.map(([x, y, z]) => new T.Vector3(x, y, z)),
      false,
      'catmullrom',
      0.46,
    );
    const axis = new T.Vector3(1, 0, 0),
      cross = new T.Vector3(),
      p = new T.Vector3(),
      d = new T.Vector3(),
      q = new T.Vector3();
    const radii = path.map((v, j) => [j / (path.length - 1), v[3]]);
    let radius;
    // Begin with the spread across the curl. This keeps the wide part
    // tangent to the forehead even when a lock runs sideways.
    const guide = new T.Vector3();
    grid(n, m, (s, c, t, _a, i) => {
      if (!i) {
        curve.getPoint(t, p);
        curve.getTangent(t, d);
        if (t === 0 && style === 3) {
          guide.set(p.x, p.y - 142, p.z).normalize();
          axis.crossVectors(guide, d);
        }
        axis.addScaledVector(d, -axis.dot(d));
        if (axis.lengthSq() < 0.001) axis.set(0, 1, 0).addScaledVector(d, -d.y);
        axis.normalize();
        cross.crossVectors(d, axis);
        radius = section(radii, t)[0];
      }
      q.copy(p)
        .addScaledVector(axis, c * radius)
        .addScaledVector(cross, s * radius * depth);
      point(q.x, q.y, q.z, tint, light * (0.82 + 0.24 * sin(t * PI) + 0.13 * c), style);
    });
  }

  const scalp = (a, t) => {
    const c = cos(a),
      s = sin(a);
    const brow =
      (crop ? 193 : elder ? 215 : bun ? 193 : long ? 194 : 179) + (kid ? 19 : 10) * sin(a * 4) + 5 * sin(a * 8 + seed);
    const edge = long ? -69 + 12 * sin(5 * a) : mix(crop ? 60 : 28, 128 + 12 * sin(4 * a), smooth(-0.8, 0.21, c));
    const start = mix(edge, brow, long ? smooth(0.23, 0.8, c) : smooth(0.09, 0.85, c));
    const height = crop ? 263 : kid ? 261 : young ? 270 : 271;
    const y = mix(start, height, t);
    const broad = Math.sqrt(max(0.0001, 1 - max(0, (y - 148) / (height - 148)) ** 2));
    const wave = sin(17 * a + 4 * t) + 0.54 * cos(29 * a - 5 * t) + 0.35 * sin(11 * a - 11 * t);
    const width = broad * (1 - (long ? 0.028 : 0.115) * smooth(116, -21, y));
    const fall = long ? smooth(154, -58, y) : 0;
    const x =
      s *
      width *
      ((long ? 115 : crop ? 95 : kid ? 109 : 105) * w + (curl ? 3 : 2.4) * wave + fall * 10 * sin(0.045 * y + 2 * a));
    const z = c * width * ((kid ? 122 : crop ? 120 : 125) + 0.9 * wave * 3) - 5 + fall * 16;
    return [x, y, z];
  };
  function scalpPoint(x, y, z, shade) {
    point(x, y, z, hair, shade, 3);
  }
  grid(70, 23, (_s, c, t, a) => scalpPoint(...scalp(a, t), 0.72 + 0.29 * smooth(0.02, 0.68, t) + 0.055 * c));
  grid(70, 4, (_s, _c, t, a) => {
    const [x, y, z] = scalp(a, 0);
    scalpPoint(x * (1 - 0.56 * t), y + 27 * t, z * (1 - 0.56 * t), 0.7 - 0.28 * t);
  });
  // The wind catches the tips at the temple and the nape. The smaller
  // loops for the short curls stay near the scalp.
  const count = crop ? 41 : long ? 32 : 25;
  for (let j = 0; j < count; j++) {
    const a = (2 * PI * (j + 0.23 * sin(j * 13 + seed))) / count,
      side = sin(a),
      front = cos(a);
    const len = style === 'wave' && front < 0.48 ? 26 : 0;
    const path = [];
    for (let i = 0; i < 6; i++) {
      const t = i / 5,
        ang = a + 0.4 * side * (t - 0.5) + 0.14 * sin(t * 5 + j);
      const [x, y, z] = scalp(ang, (0.94 - (0.32 * (j % 3)) / 2) * (1 - t));
      const swoop = (curl ? 6 : 3) * sin(8 * t + j) + 2;
      const breadth = (crop ? 8 : long ? 22 : 14) * (1 + 0.28 * sin(j * 5));
      path.push([
        x + swoop * sin(ang) + len * 0.15 * sin(t * 6 + j) * t,
        y - t ** 3 * (len + 7 + 6 * sin(j)),
        z + swoop * cos(ang) + len * 0.22 * t,
        breadth * sin(PI * t) ** 0.67 + 0.13,
      ]);
    }
    lock(path, hair, 0.86 + 0.25 * sin(j * 2.3), 0.58, 7, 11);
  }
  if (kid) {
    // Measured splines from the raincoat study. The longest falls past
    // his left brow, with two slighter strands turning at the part.
    const fringe = [
      [
        [41, 218, 67, 1],
        [22, 216, 91, 13],
        [1, 190, 114, 15],
        [-23, 159, 123, 11],
        [-48, 143, 117, 4],
        [-60, 141, 109, 0.2],
      ],
      [
        [36, 222, 65, 1],
        [21, 223, 91, 12],
        [2, 210, 111, 18],
        [-20, 196, 115, 18],
        [-55, 197, 106, 13],
        [-84, 218, 78, 0.2],
      ],
      [
        [26, 227, 56, 2],
        [12, 210, 88, 13],
        [-25, 202, 104, 18],
        [-70, 176, 101, 17],
        [-93, 152, 77, 11],
        [-114, 145, 58, 4],
        [-126, 149, 51, 0.2],
      ],
      [
        [-17, 201, 96, 1],
        [-50, 189, 109, 11],
        [-68, 160, 112, 14],
        [-84, 138, 94, 10],
        [-95, 130, 79, 4],
        [-113, 134, 45, 0.2],
      ],
      [
        [13, 192, 92, 1],
        [-28, 166, 112, 8],
        [-57, 141, 112, 5],
        [-83, 137, 93, 0.2],
      ],
      [
        [31, 200, 91, 1],
        [43, 197, 108, 6],
        [44, 177, 113, 5],
        [36, 160, 117, 3],
        [36, 145, 109, 0.2],
      ],
      [
        [19, 222, 76, 1],
        [49, 215, 92, 13],
        [65, 187, 102, 15],
        [75, 166, 93, 9],
        [77, 141, 68, 0.1],
      ],
      [
        [37, 215, 68, 1],
        [67, 215, 82, 12],
        [87, 199, 79, 17],
        [99, 169, 60, 10],
        [110, 153, 44, 5],
        [123, 156, 33, 0.2],
      ],
      [
        [-11, 238, 28, 1],
        [-38, 230, 66, 15],
        [-64, 216, 81, 11],
        [-90, 237, 54, 6],
        [-105, 238, 26, 2],
        [-112, 218, 23, 0.2],
      ],
    ];
    fringe.forEach((path, i) => lock(path, hair, 1.08 + 0.18 * sin(i * 4), 0.41, 10, 19));
  }
  if (long) {
    // A side part swept into a continuous curtain of hair. The turns
    // around her ear fall over the raised collar and rest on the coat.
    for (const k of [-1, 1])
      for (let j = 0; j < 8; j++) {
        const r = 13 + 2 * cos(j * 2),
          u = j / 7;
        lock(
          [
            [24, 254, 26, 1],
            [k * (43 + j), 241 + 11 * u, 73 - 34 * u, r * 0.75],
            [k * (75 + 29 * u), 189 + 20 * u, 98 - 63 * u, r],
            [k * (94 + 18 * u), 135, 71 - 84 * u, r * 1.1],
            [k * (89 + 29 * u), 75, 73 - 96 * u, 1.24 * r],
            [k * (106 + 22 * u), 17, 58 - 89 * u, r],
            [k * (101 + 17 * u), -46 + 9 * sin(j), 63 - 104 * u, r * 0.74],
            [k * (85 + 11 * u), -83 + 13 * sin(j), 87 - 121 * u, 0.35],
          ],
          hair,
          1.04 + 0.17 * sin(1.72 * j),
          0.59,
          9,
          23,
        );
      }
  }
  if (crop) {
    // Small, close spirals break up the temple, the hairline and crown.
    for (let j = 0; j < 86; j++) {
      const a = j * 2.4,
        r = 6 + 2.4 * cos(7 * j),
        t = (j + 0.5) / 86;
      const [x, y, z] = scalp(a, t);
      const path = [];
      for (let i = 0; i <= 7; i++) {
        const b = i * 1.03 + j,
          dr = r * (0.4 + sin((PI * i) / 7));
        path.push([
          x + cos(a) * r * sin(b) + sin(a) * dr,
          y + r * cos(b),
          z - sin(a) * r * sin(b) + cos(a) * dr,
          1 + sin((PI * i) / 7) * r * 0.91,
        ]);
      }
      lock(path, hair, 0.9 + 0.23 * sin(12 * j), 0.81, 6, 10);
    }
  }
  if (!kid && !bun && !long && !crop) {
    const part = elder ? 61 : role === 'father' ? 42 : 29;
    for (let j = 0; j < 7; j++) {
      const u = j / 6,
        h = elder ? 31 : 0,
        toss = curl ? sin(j * 2) * 14 : 0;
      lock(
        [
          [part, 217, 37, 1],
          [part + 3 * u, 236 + 11 * u, 68, 10],
          [-14 + 23 * u, 239 - 28 * u + toss, 93 + 22 * u, 14],
          [-69 + 34 * u, 215 - 43 * u + h, 87 + 25 * u, 13],
          [-91 + 24 * u, 205 - 49 * u + h + toss, 64 + 30 * u, 7],
          [-101 + 18 * u, 196 - 44 * u + h + toss, 31 + 41 * u, 0.12],
        ],
        hair,
        0.9 + 0.29 * u,
        0.47,
        9,
        17,
      );
    }
  }
  if (bun) {
    const high = role === 'caller' || role === 'next';
    const cy = high ? 238 : 162,
      cz = high ? -82 : -123;
    grid(42, 17, (s, c, t, a) => {
      const r = (46 + 3 * sin(12 * a + 8 * t)) * sin(PI * t);
      scalpPoint(s * r + 6, cy - 47 * cos(PI * t), cz + c * r, 0.88 + 0.11 * sin(a * 5 + 6 * t));
    });
  }
  for (const k of [-1, 1]) {
    if (long || crop) continue;
    const end = bun ? 51 : kid ? 93 : 121;
    for (let j = 0; j < 5; j++) {
      const r = bun ? 2 : kid ? 7 : 4;
      lock(
        [
          [k * (63 + j), 214, 41, 1],
          [k * (74 + 3 * j), 184, 77, r + 1],
          [k * (80 + 4 * j), 149, 62, r],
          [k * (78 + j), 126, 38 + j * 4, r * 0.71],
          [k * (81 + j * 2), end + 7 * j, 36 + 3 * j, 0.08],
        ],
        hair,
        0.9 + 0.13 * j,
      );
    }
  }
  if (glasses) {
    const rim = colour('#4a3031'),
      metal = colour('#d8a56a');
    for (const k of [-1, 1]) {
      const line = [];
      for (let i = 0; i <= 27; i++) {
        const a = (2 * PI * i) / 27,
          s = sin(a),
          c = cos(a);
        line.push([k * (39 + 30 * s), 110 + 27 * c, 116 - 8.5 * s, 1.72]);
      }
      lock(line, rim, 1, 1, 6, 36, 4);
      lock(
        [
          [k * 68, 113, 108, 1.95],
          [k * 87, 113, 74, 1.65],
          [k * 94, 112, 9, 1.65],
          [k * 91, 103, -17, 1.2],
        ],
        rim,
        1,
        1,
        6,
        10,
        4,
      );
      lock(
        [
          [k * 66, 113, 110, 1.45],
          [k * 71, 113, 110, 2.55],
          [k * 74, 113, 106, 1.3],
        ],
        metal,
        1,
        1,
        6,
        6,
        4,
      );
    }
    lock(
      [
        [-11, 111, 124, 1.95],
        [0, 116, 128, 1.83],
        [11, 111, 124, 1.95],
      ],
      rim,
      1,
      1,
      6,
      10,
      4,
    );
  }
  const g = new T.BufferGeometry();
  for (const [key, data, n] of [
    ['position', pos, 3],
    ['pigment', colouring, 4],
    ['part', parts, 1],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(data, n));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const vertexShader = /* glsl */ `
 uniform vec4 expression;
 attribute vec4 pigment;
 attribute float part;
 varying vec4 vTint;
 varying vec3 vN,vPoint;
 varying float vPart;
 void main(){
  vN=normal; vPoint=position; vTint=pigment;
  // Keep the painted eyes on their original landmarks.
  if(part<1.5) vPoint.y/=mix(1.,${childScale},expression.w);
  vPart=part;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader = /* glsl */ `
 uniform vec3 skin,brow,character;
 uniform vec4 expression;
 uniform float closed;
 varying vec4 vTint;
 varying vec3 vN,vPoint;
 varying float vPart;
 ${oilLight}
 void main(){
   vec3 N=angledNormal(normalize(vN),vPoint,vPart<1.5?.32:.49);
   float aa=clamp(length(fwidth(vPoint.xy))*.4,.86,3.5);
   vec3 c=vTint.rgb;
   if(vPart<1.5){
     vec3 face=features(vPoint.xy,skin,brow,expression,character,closed,aa);
     c=mix(skin,face,smoothstep(-12.,42.,vPoint.z));
   } else if(vPart<2.5) c=skin*vec3(1.,.82,.78);
   else if(vPart<3.5){
      float wave=atan(vPoint.x,vPoint.z)*19.+.074*vPoint.y;
      c*=1.+.055*sin(wave)+.035*sin(2.1*wave);
   }
   vec3 key=normalize(vec3(-.44,.58,.74));
   gl_FragColor=vec4(oilFinish(c*vTint.w,N,vPoint,key),1.);
 }`;

export function portrait(part, options) {
  const { role, skin, hair, style, child } = options;
  const uniforms = sitter(options);
  const head = new T.Mesh(
    likeness(options),
    new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: T.DoubleSide }),
  );
  head.scale.setScalar(0.001);
  head.name = 'Oil portrait • ' + role;
  head.userData.moves = true;
  part.attach(head);
  const phase =
    (parseInt(hair.slice(3, 5), 16) + style.length * 23 + parseInt(skin.slice(5, 7), 16) + (child ? 137 : 0)) % 241;
  return eyelids(uniforms, phase / 241);
}
