"""The next island, and the bridge that leads there. They are not built yet, so they are only a drawing: light lines over the sea, seen in the last picture.

    python next.py                 writes build/world/next.json
    python next.py look.png        also a picture of the lines as one sees them from the last camera

The file is a list of lines in the order in which a hand would draw them: { weight, begin, points: [x, y, z, ...] } in the coordinates of the browser.
Weight 1 is an outline, .4 an inner line. begin says when the pen starts, from 0 to 1. Nothing is filled, so what would be hidden is left out here.
"""
import json, math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SEEN_FROM = np.array([120., -90., 120.])               # the camera of the last picture, see LAST in src/world/overview.js
DECK, OUT, TOP = np.array([-109., 52.]), np.array([-.88659, .46256]), 38.25                                         # where the bridge of the summit begins (chapters/places/observatory.py), its direction and its height
MIDDLE = DECK + OUT * 262                              # of the next island
K = 2.3                                                # it was drawn at the size of a village, and is so many times as large: from the last camera it is half a kilometer away
AWAY = MIDDLE - SEEN_FROM[:2]; AWAY = AWAY / np.linalg.norm(AWAY); RIGHT = np.array([AWAY[1], -AWAY[0]])
small = lambda p: np.array([*(MIDDLE + (np.asarray(p, float)[:2] - MIDDLE) / K), p[2] / K])                           # from the world into the drawing, and back
large = lambda p: np.array([*(MIDDLE + (np.asarray(p, float)[:2] - MIDDLE) * K), p[2] * K])
EYE = small(SEEN_FROM)
SHARE = .34                                            # this part of the time belongs to the bridge, the rest to the island

def spline(P, step):
    """An even curve through points (Catmull-Rom), and the meters along it."""
    P = np.asarray(P, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); Q = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        for u in np.linspace(0, 1, 60, endpoint=False): Q.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    Q = np.vstack([Q, P[-2]]); S = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; at = np.linspace(0, S[-1], max(2, int(round(S[-1] / step)) + 1))
    return np.stack([np.interp(at, S, Q[:, k]) for k in range(Q.shape[1])], 1), at

LONG, WIDE = 33., 13.                                  # half its length and half its width
LINES, SOLID = [], []


# ---------- the land ----------
def height(u, v):
    """The ground of the island. u: meters to the right of its middle, v: meters away from us."""
    low = np.clip(1 - (np.abs(u) / LONG) ** 2.2 - (v / WIDE) ** 2, 0, None) ** .62 * 3.1; hill = 9.2 * math.exp(-((u - 9) / (11.5 if u < 9 else 7.5)) ** 2 - ((v - 1) / 7.5) ** 2); knoll = 2.6 * math.exp(-((u + 17) / 6) ** 2 - ((v - 2) / 6) ** 2)
    return float(low + (hill + knoll) * min(1, low / 1.2))

def place(u, v, z=None): p = MIDDLE + RIGHT * u + AWAY * v; return np.array([p[0], p[1], height(u, v) if z is None else z])
def seen(u, v, margin=.25):
    """Is this point of the ground in front of the hill?"""
    p = place(u, v)
    for t in np.linspace(.90, .995, 36):
        q = EYE + (p - EYE) * t; d = q[:2] - MIDDLE; a, b = d @ RIGHT, d @ AWAY
        if abs(a) < LONG and abs(b) < WIDE and height(a, b) > q[2] + margin: return False
    return True

def flat(p): d = np.asarray(p, float) - EYE; w = d[:2] @ AWAY; return np.array([d[:2] @ RIGHT / w, d[2] / w])       # where a point is in the picture
def inside(q, shape):
    a, b = shape, np.roll(shape, -1, 0); cross = (a[:, 1] > q[1]) != (b[:, 1] > q[1]); return bool((cross & (q[0] < (b[:, 0] - a[:, 0]) * (q[1] - a[:, 1]) / np.where(cross, b[:, 1] - a[:, 1], 1) + a[:, 0])).sum() % 2)

def draw(points, weight=1, begin=0., solid=False, road=False):
    """Keeps a line for later. solid: it is the outline of something that hides what is behind it. begin: from 0 to 1 within the island, or within the road."""
    begin = begin * SHARE if road else SHARE + begin * (1 - SHARE); P = [np.asarray(p, float) for p in points]; v = float(np.mean([(p[:2] - MIDDLE) @ AWAY for p in P])); LINES.append((begin, weight, v, P))
    if solid: SOLID.append((v, np.array([flat(p) for p in P])))

def finished():
    """All lines without the parts that are behind a house or a tree."""
    out = []
    for begin, weight, v, P in sorted(LINES, key=lambda l: l[0]):
        front = [shape for w, shape in SOLID if w < v - .4]; run = []; runs = [run]; hidden = lambda p: any(inside(flat(p), shape) for shape in front)
        for a, b in zip(P, P[1:]):
            T = np.linspace(0, 1, max(2, int(np.linalg.norm(b - a) / .15))); H = [hidden(a + (b - a) * t) for t in T]
            for i, (t, h) in enumerate(zip(T, H)):
                if h: run = [] if run else run; runs.append(run) if runs[-1] is not run else None; continue
                if not run or i in (0, len(T) - 1) or H[i + 1]:
                    p = a + (b - a) * t
                    if not run or np.linalg.norm(run[-1] - p) > .02: run.append(p)
        out += [dict(weight=weight, begin=round(begin, 3), points=[round(float(c), 2) for x, y, z in map(large, r) for c in (x, z, -y)]) for r in runs if len(r) > 1 and sum(np.linalg.norm(q - p) for p, q in zip(r, r[1:])) > .5]
    return out
def smooth(P, step=1.):
    """An even curve through (u, v) points."""
    Q, _ = spline(np.array(P, float), .25); return Q[::int(step / .25)].tolist() + [Q[-1].tolist()]

def shore(f=1., wave=0): return [(LONG * f * math.cos(a) + .9 * math.sin(3 * a + wave), -WIDE * f * abs(math.sin(a)) ** .8 * (1 + .10 * math.sin(5 * a + wave))) for a in np.linspace(math.pi, 0, 34)]
def skyline():
    """The highest ground one sees in every direction, from one end of the shore to the other."""
    return [place(-LONG, 0, .32)] + [max((place(u, v) for v in np.linspace(-WIDE, WIDE, 80)), key=lambda p: flat(p)[1]) for u in np.linspace(-LONG + 1.6, LONG - 1.6, 40)] + [place(LONG, 0, .32)]


# ---------- what stands on it ----------
def house(u, v, w=5.2, deep=4.2, wall=2.7, roof=2.3, begin=.5, gable=False, turn=0, chimney=True):
    """The front of a house, its roof, a door and a window."""
    z = height(u, v) - .1; c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn)); p = lambda a, b, h: place(u + a * c - b * s, v + a * s + b * c, z + h); a = w / 2
    if gable: draw([p(-a, 0, 0), p(-a, 0, wall), p(0, 0, wall + roof), p(a, 0, wall), p(a, 0, 0), p(-a, 0, 0)], 1, begin, True); draw([p(0, 0, wall + roof), p(1.4, .02, wall + roof), p(a + 1.4, .02, wall), p(a, 0, wall)], 1, begin + .02, True)
    else: draw([p(-a, 0, 0), p(-a, 0, wall), p(a, 0, wall), p(a, 0, 0), p(-a, 0, 0)], 1, begin, True); draw([p(-a - .3, -.3, wall - .2), p(-a + .2, deep / 2, wall + roof), p(a - .2, deep / 2, wall + roof), p(a + .3, -.3, wall - .2)], 1, begin + .02, True)
    d = -.18 * w; draw([p(d - .45, 0, 0), p(d - .45, 0, 1.9), p(d + .45, 0, 1.9), p(d + .45, 0, 0)], .4, begin + .04); e = .2 * w; draw([p(e - .5, 0, 1.0), p(e - .5, 0, 1.9), p(e + .5, 0, 1.9), p(e + .5, 0, 1.0), p(e - .5, 0, 1.0)], .4, begin + .05)
    if chimney: x, h = (.40 * w, wall + roof * .92) if gable else (-.22 * w, wall + roof); draw([p(x - .3, deep / 2, h), p(x - .3, deep / 2, h + 1.1), p(x + .3, deep / 2, h + 1.1), p(x + .3, deep / 2, h)], 1, begin + .06)

def spruce(u, v, tall, begin):
    z = height(u, v); half = tall * .21; left = [(-.12, .0), (-.12, .12), (-1, .14), (-.42, .40), (-.76, .42), (-.28, .68), (-.46, .70), (0, 1)]
    draw([place(u + a * half, v, z + b * tall) for a, b in left + [(-a, b) for a, b in left[-2::-1]]], 1, begin, True)

def pine(u, v, tall, begin, lean=.6):
    """A bare trunk, bent by the wind, and a crown like a small cloud."""
    z = height(u, v); top = z + tall * .74; draw([place(u, v, z), place(u + lean * .25, v, z + tall * .40), place(u + lean * .85, v, top)], 1, begin)
    crown = [(-.42, .02), (-.52, .12), (-.36, .22), (-.24, .20), (-.14, .34), (.10, .36), (.20, .22), (.40, .24), (.52, .12), (.38, .0), (.10, .03), (-.12, -.02), (-.42, .02)]; draw([place(u + lean + a * tall * .72, v, top + b * tall * .72) for a, b in crown], 1, begin + .015, True)


# ---------- in the order of the hand ----------
draw([place(u, v, .32) for u, v in shore()], 1, 0)
draw(skyline(), 1, .10)
for level, begin in ((3.4, .24), (6.0, .27), (8.6, .30)):                        # height lines on the front of the hill
    ring = []
    for a in np.linspace(math.pi * 1.04, math.pi * 1.98, 30):
        r = next((r for r in np.arange(14, .5, -.1) if height(9 + r * 1.25 * math.cos(a), 1 + r * math.sin(a)) >= level), None)
        if r: ring.append((9 + r * 1.25 * math.cos(a), 1 + r * math.sin(a)))
    ring = [p for p in ring if seen(*p)]
    if len(ring) > 3: draw([place(*p, level) for p in ring[::2]], .4, begin)
road = smooth([(-22.0, -9.2), (-14, -8.4), (-6, -8.4), (3, -9.2), (12, -8.6), (17.2, -6.6), (15.6, -4.9), (8, -5.6), (2.6, -4.9), (3.6, -3.4), (9, -2.6), (11.6, -1.6), (10, -.4)]); draw([place(*p) + (0, 0, .06) for p in road], 1, .34)
house(-15.2, -5.2, begin=.50); house(-7.2, -5.0, w=3.8, wall=3.0, roof=2.5, begin=.56, gable=True); house(21.0, -4.4, w=4.4, begin=.62, turn=-8)
for i, (u, v, tall) in enumerate(((-21.0, -3.0, 5.6), (-18.9, -1.5, 7.2), (-2.6, -4.6, 6.4), (25.6, -2.4, 5.4))): spruce(u, v, tall, .68 + i * .03)
pine(7.6, .8, 6.6, .80, 1.2); pine(12.8, 1.2, 4.6, .83, .7)
a, b = place(-23.0, -8.6, .9), place(-33.5, -17, .9); side = np.r_[RIGHT * .8 - AWAY * 1.9, 0]; draw([a, b, b + side, a + side], 1, .86)          # a jetty, and a boat that is on its way there from here
for t in (.35, .68, 1.): p = a + (b - a) * t + side; draw([p, p * (1, 1, 0) + (0, 0, .1)], .4, .88)
o = place(-42, -27, 0); boat = lambda x, z: o + (*RIGHT * x, z); draw([boat(-2.1, .9), boat(-1.5, .3), boat(1.4, .3), boat(2.2, .9), boat(-2.1, .9)], 1, .90); draw([boat(-.1, .9), boat(-.1, 5.6), boat(-2.0, 1.4), boat(-.1, 1.4)], 1, .92); draw([boat(.2, 5.0), boat(1.9, 1.4), boat(.2, 1.4), boat(.2, 5.0)], 1, .93)
for f, begin, gaps in ((1.10, .94, ((2, 13), (16, 31))), (1.24, .96, ((5, 11), (14, 20), (24, 30)))):                                  # the sea around it, as on old charts
    P = shore(f, .7)
    for i, j in gaps: draw([place(u, v, .06) for u, v in P[i:j]], .4, begin)


# ---------- the way there ----------
def bridge():
    """From the last board of the bridge over the sea: two edges, the dashes between them, a tower with its ropes, and piers in the water. In the meters of the world."""
    begin = DECK + OUT * 20; land = large(place(2.5, -12.4))[:2]
    line, S = spline(np.array([begin, begin + OUT * 24, begin + OUT * 70 - RIGHT * 7, MIDDLE - AWAY * 92 - RIGHT * 9, land]), .5)
    far = S / S[-1]; high = 39.6 + (1.9 - 39.6) * far ** 1.12 + 9 * np.sin(far * math.pi) * (1 - far) ** .6; turn = np.gradient(line, axis=0); turn /= np.linalg.norm(turn, axis=1)[:, None]; right = np.stack([turn[:, 1], -turn[:, 0]], 1)
    def at(s, side=0, up=0): i = min(int(s * 2), len(line) - 1); return np.array([*(line[i] + right[i] * side), high[i] + up])
    pen = lambda points, weight, begin: draw([small(p) for p in points], weight, begin, road=True); wet = lambda p: p * (1, 1, 0) + (0, 0, .05); steps = np.r_[np.arange(0, S[-1], 2.), S[-1]]
    for side in (-2.6, 2.6): pen([at(s, side) for s in steps], 1, .0 if side < 0 else .04)
    s = 4.
    while s < S[-1] - 6: L = 2.4 + s * .02; pen([at(s), at(s + L)], .4, .25 + .55 * s / S[-1]); s += L * 2.1
    tower = 34.
    for side in (-3.3, 3.3):
        head = at(tower, side, 17); pen([wet(at(tower, side)), head], 1, .12)
        for way in (-1, 1): pen([at(tower + way * 30 * u, side, 17 * (1 - u) ** 2 + .4) for u in np.linspace(0, 1, 12)], 1, .2)
        for m in (-20, -13, -7, 7, 13, 20): u = abs(m) / 30; pen([at(tower + m, side, 17 * (1 - u) ** 2 + .4), at(tower + m, side)], .4, .26)
    pen([at(tower, -3.3, 17), at(tower, 3.3, 17)], 1, .16); pen([at(tower, -3.3, 11), at(tower, 3.3, 11)], .4, .18)
    for s in np.arange(tower + 34, S[-1] - 40, 32.):
        for side in (-1.7, 1.7): pen([at(s, side), wet(at(s, side))], .4, .35 + .6 * s / S[-1])
        pen([at(s, -2.6, -.8), at(s, 2.6, -.8)], .4, .37 + .6 * s / S[-1])
bridge()

if __name__ == '__main__':
    out = os.environ.get('NEXT', os.path.join(HERE, 'build', 'world', 'next.json')); lines = finished(); json.dump(lines, open(out, 'w'), separators=(',', ':')); print(len(lines), 'lines,', sum(len(l['points']) // 3 for l in lines), 'points,', os.path.getsize(out), 'bytes')
    if len(sys.argv) > 1:
        from PIL import Image, ImageDraw
        W, H, S = 1500, 760, 2; im = Image.new('RGB', (W * S, H * S), (38, 52, 92)); g = ImageDraw.Draw(im); f = np.r_[AWAY, 0]; r = np.r_[RIGHT, 0]; zoom = W / 2 / math.tan(math.radians(22))
        def at(x, y, z): d = np.array([x, -z, y]) - SEEN_FROM; w = d @ f; return (W / 2 + d @ r / w * zoom) * S, (H * .18 - d[2] / w * zoom) * S
        g.line([0, H * .18 * S, W * S, H * .18 * S], fill=(120, 130, 170), width=S)
        for l in lines: P = np.array(l['points']).reshape(-1, 3); g.line([at(*p) for p in P], fill=(214, 236, 255) if l['weight'] == 1 else (120, 156, 205), width=(4 if l['weight'] == 1 else 2) * S // 2, joint='curve')
        im.resize((W, H), Image.LANCZOS).save(sys.argv[1])
