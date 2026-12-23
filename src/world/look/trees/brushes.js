// The brushes for plants. One stroke leaves many small marks: ten leaves, a hanging birch twig, a fan of needles.
// Same kind of picture as ../brushes.js: 4 x 8 strokes, slope of the paint, streaks of a second color, and how much paint there is.

/** Where each kind starts, and how many variants it has. A row holds four. When a stroke is very wide on the screen it falls apart, and its parts take any brush of the same row. */
export const MARK = { long: [0, 1], flick: [1, 1], leaf: [2, 2], loaded: [4, 2], dry: [6, 2], dab: [8, 4], leaves: [12, 2], spray: [14, 2], hanging: [16, 4], needles: [20, 4], tuft: [24, 4], twigs: [28, 2], haze: [30, 2] };

/** Draws height (red), how much paint there is (green) and the share of the second color (blue). x runs along a stroke, y across it. */
export const LEAF_SHAPE = /* glsl */`
varying vec2 vUv;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float k = i.x + i.y * 57.; return mix(mix(h1(k), h1(k + 1.), f.x), mix(h1(k + 57.), h1(k + 58.), f.x), f.y); }

vec3 paint = vec3(0.);                                   /* height, cover, second color */
/* Lays one mark over what is there. d: distance inside its outline. */
void lay(float d, float height, float second) {
  float cover = clamp(.45 + d * 22., 0., 1.), on = smoothstep(.25, .6, cover);
  paint.xz = mix(paint.xz, vec2(height * smoothstep(-.01, .05, d), second), on);
  paint.y = max(paint.y, cover);
}
/* A dab or a needle from a to b, w: half its width. fat 1: widest in the middle, 0: widest at the foot. */
void leaf(vec2 p, vec2 a, vec2 b, float w, float fat, float id) {
  vec2 e = b - a; float l = length(e); e /= l; vec2 q = vec2(dot(p - a, e) / l, dot(p - a, vec2(-e.y, e.x)) / w); float t = clamp(q.x, 0., 1.);
  q.y += fat * (h1(id * 6.7) - .5) * .9 * (t * t - .3);                                       /* no two dabs are straight */
  float open = mix(1. - t, pow(max(sin(3.1416 * pow(t, .72 + .3 * h1(id * 8.3))), 0.), .55) + .22 * (n1(t * 4. + id * 7. + step(0., q.y) * 9.) - .5), fat), side = (open - abs(q.y)) * w;
  float hair = n1(q.y * 3. + id * 31.) * .5 + n1(q.y * 8. + q.x * 1.5 + id * 57.) * .5;
  lay(min(side, min(q.x, 1. - q.x - .12 * fat * hair) * l * .8 + .004), .30 + .45 * hair + q.y * (h1(id * 5.1) - .5) * .5 + .3 * h1(id * 9.7), clamp(h1(id * 3.3) * .8 + hair * .35, 0., 1.));
}
/* A thin branch from a to b that gets thinner. */
void twig(vec2 p, vec2 a, vec2 b, float w0, float w1, float id) {
  vec2 e = b - a; float t = clamp(dot(p - a, e) / dot(e, e), 0., 1.); lay(mix(w0, w1, t) - length(p - a - e * t), .6, h1(id * 2.3) * .7);
}
/* One pull with a bristle brush, 4 widths long. wet: how closed it stays. taper: how pointed it ends. round_: how round its ends are. */
void bristles(vec2 p, float s, float wet, float taper, float round_) {
  float x = p.x * 4., y = p.y * 2., t = p.x; y += (h1(s * 3.) - .5) * .5 * ((t * 2. - 1.) * (t * 2. - 1.) - .33) + .03 * sin(x * 2. + s);
  float hair = n1(y * 9. + s * 31. + .3 * sin(x)) * .5 + n1(y * 23. + s * 57.) * .5, streak = n2(vec2(x * 1.7 + s * 9., y * 14. + s));
  float open = .76 * (1. - taper * smoothstep(.1, 1., t)), side = open - abs(y) + .09 * (n1(x * 1.7 + sign(y) * 7. + s * 13.) - .5);
  float from = x - .16 - round_ * y * y - .15 * n1(y * 5. + s), to = 3.84 - round_ * y * y - (1. - wet) * 1.3 * pow(n1(y * 9. + s * 17.), 1.4) - x;
  float d = min(side, min(from, to) * .7), rough = smoothstep(.12, .62, hair * .6 + streak * .4), dry = clamp((1. - wet) * (.25 + t * 1.3), 0., 1.);
  float cover = smoothstep(-.03, .16, d); cover *= mix(1., rough, dry);
  float over = (side - .13) / .08, rim = exp(-over * over);
  paint = vec3(smoothstep(0., .22, d) * (.35 + .7 * (hair - .3) + .4 * rim) * (.5 + .5 * wet) * smoothstep(.12, .5, cover), cover, clamp(hair * .7 + streak * .4 - .05, 0., 1.));
}
/* One broad leaf with a point, or a petal, 1.4 widths long. Its veins are cut into the paint. */
void broad(vec2 p, float s) {
  float t = clamp((p.x - .02) / .96, 0., 1.), y = p.y - (h1(s) - .5) * .5 * (t * t - .3), side = .47 * pow(max(sin(3.1416 * pow(t, .66)), 0.), .8) - abs(y) + .03 * (n1(p.x * 11. + step(0., y) * 5. + s * 7.) - .5);
  float hair = n1(y * 17. + s * 31. + p.x * 2.) * .6 + n1(y * 41. + s * 57.) * .4, ribs = abs(fract(p.x * 4.5 - abs(y) * 3.2) - .5), vein = max(1. - smoothstep(0., .022, abs(y)), .6 - .6 * smoothstep(.03, .12, ribs));
  paint = vec3(smoothstep(0., .16, side) * (.4 + .5 * hair) * (1. - .6 * vein), smoothstep(-.01, .05, side), clamp(hair * .7 + .4 * vein, 0., 1.));
}

void main() {
  vec2 g = vUv * vec2(4., 8.), id = floor(g), q = fract(g), p = vec2(q.x, q.y - .5); float row = id.y, s = id.x + row * 4. + 1.;
  if (row < 1.) { if (id.x < 1.) bristles(p, s, .55, .25, .2); else if (id.x < 2.) bristles(p, s, .85, .95, .3); else broad(p, s); }
  else if (row < 2.) { if (id.x < 2.) bristles(p, s, .92, 0., .35); else bristles(p, s, .08, 0., .3); }
  else if (row < 3.) bristles(p, s, .9, .15, 1.);
  else if (row < 4.) {                                   /* leaves: a loose handful, pointing away from the twig. spray: many tiny ones with air between them. 1.5 widths long */
    bool tiny = id.x > 1.; float many = tiny ? 20. : 15.; vec2 wide = tiny ? vec2(.55, .35) : vec2(.55, .34); p.x *= 1.5;
    for (float i = 0.; i < many; i++) {
      float a = h1(s * 7. + i * 1.7), b = h1(s * 11. + i * 2.9), turn = i * 2.4 + s, far = sqrt((i + .5) / many), big = tiny ? .13 + .19 * b : .22 + .16 * b;
      vec2 at = vec2(.75, 0.) + vec2(cos(turn), sin(turn)) * wide * far + (tiny ? .20 : 0.) * (vec2(h1(s * 5. + i * 4.3), h1(s * 3. + i * 5.9)) - .5); float way = at.y * 1.6 + (a - .5) * (tiny ? 2.4 : 1.5); vec2 e = vec2(cos(way), sin(way)) * big * .5;
      leaf(p, at - e, at + e, tiny ? .026 + .28 * big : .075 + .045 * a, 1., s * 13. + i);
    }
  }
  else if (row < 5.) {                                   /* hanging: a birch twig with small leaves. 3 widths long */
    p.x *= 3.; float wave = .12 * (h1(s) - .5);
    lay(min(.016 - .004 * p.x - abs(p.y - wave * sin(p.x * 1.7 + s)), 2.7 - p.x), .5, .9);
    for (float i = 0.; i < 26.; i++) {
      float a = h1(s * 5. + i * 3.1), b = h1(s + i * 7.), x = .10 + i * .098 + .12 * (b - .5), side = h1(s * 9. + i * 1.3) < .5 ? -1. : 1., way = side * (.10 + .85 * a), big = .20 + .15 * b;
      vec2 foot = vec2(x, wave * sin(x * 1.7 + s) + side * .05 * a); leaf(p, foot, foot + vec2(cos(way), sin(way)) * big, .055 + .035 * a, 1., s * 17. + i);
    }
  }
  else if (row < 6.) {                                   /* needles: the end of a spruce branch, like a feather. 2.2 widths long */
    p.x *= 2.2; float bend = (h1(s) - .5) * .16, y0 = bend * p.x * p.x * .25;
    for (float i = 0.; i < 64.; i++) {
      float t = i / 64., side = mod(i, 2.) * 2. - 1., a = h1(s * 3. + i * 1.3), x = .02 + t * 1.75, way = side * (.95 - .55 * t + (a - .5) * .5), big = (.50 - .20 * t) * (.75 + .5 * h1(s + i * 2.1)) * smoothstep(-.12, .22, t);
      vec2 foot = vec2(x, bend * x * x * .25); leaf(p, foot, foot + vec2(cos(way), sin(way)) * big, .030, .45, s * 19. + i);
    }
    lay(.05 * (1. - p.x / 2.) - abs(p.y - y0), .75, .3);
    paint.y *= smoothstep(.5, .48, abs(p.y));
  }
  else if (row < 7.) {                                   /* tuft: pine needles or grass from one point. 1.3 widths long */
    p.x *= 1.3;
    for (float i = 0.; i < 34.; i++) {
      float a = h1(s * 3. + i * 1.3), way = (fract(i * .618 + s * .21) - .5) * 2.1, big = (.80 + .42 * a) * (1. - .28 * abs(way));
      vec2 foot = vec2(.03 + .10 * h1(i + s), way * .05), tip = foot + vec2(cos(way), sin(way) * .62) * big; leaf(p, foot, tip, .026, .4, s * 23. + i);
    }
    paint.y *= smoothstep(.5, .48, abs(p.y)) * smoothstep(1.3, 1.27, p.x);
  }
  else if (id.x > 1.) {                                  /* haze: a net of the finest twigs. The film between its lines is too thin to be seen, only from far away, where both melt into one, it makes a veil. 1.8 widths long */
    p.x *= 1.8;
    for (float k = 0.; k < 5.; k++) {
      float r = h1(s * 3. + k * 2.3), y0 = (k - 2.) * .07; vec2 a = vec2(.02 + .16 * r, y0), e = normalize(vec2(1., (k - 2.) * .17 + .12 * (r - .5))); twig(p, a, a + e * (1.1 + .5 * r), .013, .005, s + k);
      for (float i = 0.; i < 8.; i++) {
        float q = h1(s * 7. + k * 5. + i * 1.7), z = h1(s * 9. + k * 3. + i * 2.9), side = z < .5 ? 1. : -1.; vec2 c = a + e * (.10 + .13 * i + .10 * q), f = normalize(e + vec2(0., side * (.25 + .5 * q))); twig(p, c, c + f * (.14 + .30 * z * z), .009, .004, s * 5. + i + k);
      }
    }
    float film = smoothstep(.5, .2, abs(p.y) + .16 * n2(p * 9. + s)) * smoothstep(1.75, 1.1, p.x) * smoothstep(0., .3, p.x);
    paint.y = max(paint.y * smoothstep(.5, .47, abs(p.y)) * smoothstep(1.8, 1.76, p.x), .27 * film);
  }
  else {                                                 /* twigs: the end of a bare branch. 1.8 widths long */
    p.x *= 1.8; vec2 a = vec2(0., 0.), way = vec2(1., (h1(s) - .5) * .25);
    for (float i = 0.; i < 8.; i++) {
      vec2 b = a + normalize(way) * .215; twig(p, a, b, .019 - i * .0017, .0175 - i * .0017, s + i);
      float side = mod(i, 2.) * 2. - 1., r = h1(s * 7. + i), l = (.46 - .035 * i) * (.7 + .5 * r); vec2 e = normalize(way + vec2(0., side * (.75 + .5 * r))), c = a + e * l;
      twig(p, a, c, .013, .006, s * 3. + i); vec2 m = a + e * l * .45; twig(p, m, m + normalize(e + vec2(.7, -side * .35)) * l * .55, .009, .005, s * 5. + i);
      m = a + e * l * .7; twig(p, m, m + normalize(e + vec2(.2, side * .8)) * l * .35, .008, .005, s * 9. + i);
      a = b; way += vec2(0., (h1(s * 3. + i * 1.9) - .5) * .5 - a.y * .8);
    }
    paint.y *= smoothstep(.5, .48, abs(p.y));
  }
  gl_FragColor = vec4(paint, 1.);
}`;
