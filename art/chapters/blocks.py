"""Whole towns out of large, clear pieces: fronts with rows of windows, floors that follow the ground, letters as tall as a person. Give it the place first: use(K, seed)."""
import math, random
from contextlib import contextmanager
import numpy as np
from kit import Node, Vector
from mathutils import geometry
from island import ground
PANE, WARM = '#4d6880', '#ffbf5e'
K = None; dice = random.Random(1)
def use(place, seed=1):
    global K; K = place; dice.seed(seed)

@contextmanager
def lit(name):
    """What is drawn in here shines, and an act can turn it up and down: K.act(name, 'keys', keys=[{'t': 0, 'light': .3}, ...])."""
    old, K.cur = K.cur, K.nodes.setdefault(name, Node(name))
    try: yield
    finally: K.cur = old

# ---------------------------------------------------------------- fronts. All of them face -y
def quads(R, y, col, **kw):
    """Flat panes on a front: (left, bottom, width, height)."""
    V, F = [], []
    for a, b, c, e in R: k = len(V); V += [(a, y, b), (a + c, y, b), (a + c, y, b + e), (a, y, b + e)]; F.append((k, k + 1, k + 2, k + 3))
    if F: K.mesh(V, F, col=col, smooth=0, keep=True, **kw)
def panes(w, h, cols, rows, z0, y, pw=.56, ph=.6, light=None, share=.3, dark=PANE, warm=WARM, frame=None, x=0):
    """Rows of windows, some of them lit. light: the name of the part that holds those. frame: the color of a rim around each."""
    u, v, A, B = w / cols, h / rows, [], []
    for i in range(cols):
        for j in range(rows): (B if light and dice.random() < share else A).append((x - w / 2 + u * (i + .5 - pw / 2), z0 + v * (j + .5 - ph / 2), u * pw, v * ph))
    if frame: quads([(a - .09, b - .09, c + .18, e + .18) for a, b, c, e in A + B], y - .02, frame)
    quads(A, y - .04, dark)
    if B:
        with lit(light): quads(B, y - .045, warm, glow=.42)
def sides(w, d):
    """The four fronts of a block, each facing -y once: width, distance of the wall, turn."""
    for rz, a, b in ((0, w, d), (90, d, w), (180, w, d), (270, d, w)):
        with K.at(rz=rz): yield a, -b / 2, rz
def solid(w, d, h=9, x=0, y=0): K.solid(x, y, w, d, h=h)
def gabled(w, d, h, up, col, roof, over=.25, m='shingle', wall='boards'):
    """A house with a gable to the front and the back. Its foot is at z = 0, its front at y = 0."""
    K.slab([(-w / 2, 0), (w / 2, 0), (w / 2, h), (0, h + up), (-w / 2, h)], d, at=(0, d / 2, 0), col=col, b=0, m=wall); l = math.hypot(w / 2 + over, up * (1 + 2 * over / w)); a = math.degrees(math.atan2(up, w / 2))
    for s in (1, -1): K.box(l, d + 2 * over, .16, at=(s * (w / 4 + over / 2), d / 2, h + up / 2 - over * up / w + .1), rot=(0, s * a, 0), col=roof, b=0, m=m, mid=True)
def pitched(w, d, h, up, col, roof, over=.25, m='shingle', wall='brick', end=None):
    """A house whose roof falls to the front and to the back."""
    K.box(w, d, h, at=(0, d / 2, 0), col=col, b=0, m=wall); l = math.hypot(d / 2 + over, up * (1 + 2 * over / d)); a = math.degrees(math.atan2(up, d / 2))
    for s in (1, -1): K.slab([(-d / 2, 0), (d / 2, 0), (0, up)], .1, at=(s * (w / 2 - .05), d / 2, h), rot=(0, 0, 90), col=end or col, b=0, m=wall); K.box(w + .1, l, .16, at=(0, d / 2 + s * (d / 4 + over / 2), h + up / 2 - over * up / d + .1), rot=(-s * a, 0, 0), col=roof, b=0, m=m, mid=True)
def shape(rings, col, close=True, **kw):
    """A skin over outlines that lie one above the other, each a list of (x, y, z). For towers that turn, taper or bulge."""
    n, m = len(rings[0]), len(rings); F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)]
    K.mesh([p for r in rings for p in r], F + ([tuple(range((m - 1) * n, m * n))] if close else []), col=col, **{'smooth': 0, **kw})

# ---------------------------------------------------------------- floors
def inside(p, O):
    x, y = p; c = False
    for (x0, y0), (x1, y1) in zip(O, O[1:] + O[:1]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0: c = not c
    return c
def pave(O, col, up=.05, step=2.6, m='stone', at=ground):
    """A thin floor that follows the ground, for any outline."""
    O = [(float(a), float(b)) for a, b in O]; B = []
    for a, b in zip(O, O[1:] + O[:1]): n = max(1, round(math.dist(a, b) / step)); B += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    xs, ys = [p[0] for p in B], [p[1] for p in B]; I = [(x, y) for x in np.arange(min(xs), max(xs), step) for y in np.arange(min(ys), max(ys), step) if inside((x, y), B) and min(math.dist((x, y), b) for b in B) > step * .45]
    V, _, T, *_ = geometry.delaunay_2d_cdt([Vector(p) for p in B + I], [(i, (i + 1) % len(B)) for i in range(len(B))], [], 1, 1e-4)
    F = [f if (V[f[1]] - V[f[0]]).cross(V[f[2]] - V[f[0]]) > 0 else f[::-1] for f in T if inside((sum(V[i].x for i in f) / 3, sum(V[i].y for i in f) / 3), B)]
    K.mesh([(v.x, v.y, float(at(v.x, v.y)) + up) for v in V], F, col=col, m=m, smooth=0, keep=True)

# ---------------------------------------------------------------- what stands around
def post(h=3.4, col='#2f3b3a', light=None, p=1, r=8):
    """A plain street lamp, a fifth of the triangles of parts.lamppost."""
    K.cyl(.13, .5, col=col, n=6, b=0, r2=.08); K.cyl(.055, h - .5, at=(0, 0, .45), col=col, n=5, b=0); K.cyl(.2, .1, at=(0, 0, h + .3), col=col, n=6, b=0, r2=.05); K.solid(0, 0, .22, h=3)
    with lit(light) if light else K.at(): K.cyl(.12, .34, at=(0, 0, h - .04), col='lamp', n=6, b=0, r2=.17, glow=1, m='led'); K.lamp(0, 0, h + .1, r, p=p, size=.13)
def ruts(points, apart=1.5, w=.30, col='#5d4836', up=.05, seed=1, gaps=.16):
    """What a car leaves that has gone the same way again and again: two worn tracks along these points of the plan. Every piece is about as long as a stroke of the brush, and here and there the ground shows."""
    r = random.Random(seed); q = [np.array(p[:2], float) for p in points]; d = np.r_[0, np.cumsum([np.linalg.norm(b - a) for a, b in zip(q, q[1:])])]; X, Y = (np.array([p[i] for p in q]) for i in (0, 1))
    def at(s): s = min(max(s, 0), d[-1]); e = .3; a, b = (np.array([np.interp(t, d, X), np.interp(t, d, Y)]) for t in (max(s - e, 0), min(s + e, d[-1]))); v = (b - a) / (np.linalg.norm(b - a) or 1); return (a + b) / 2, np.array([-v[1], v[0]])
    V, F = [], []
    for side in (1, -1):
        s = r.uniform(0, .5)
        while s < d[-1] - .5:
            l = min(r.uniform(1.3, 2.9), d[-1] - s); n = max(2, int(l / .55)); k = w * r.uniform(.78, 1.12); base = len(V)
            for i in range(n + 1):
                p, v = at(s + l * i / n); u = i / n; half = k / 2 * min(1, .35 + 2.6 * min(u, 1 - u)); mid = side * apart / 2 + .035 * math.sin(s * 1.7 + i)
                for h in (half, -half): x, y = p + v * (mid + h); V.append((x, y, float(ground(x, y)) + up))
                if i: j = base + i * 2; F.append((j - 2, j - 1, j + 1, j))
            s += l + (r.uniform(.1, .5) if r.random() < .7 else gaps * 6)
    K.mesh(V, F, col=col, m='plain', keep=True)
def drips(points, r=(.05, .15), col='#37323d', n=9, up=.055, seed=2):
    """Drops of oil on the way of a machine that is not quite tight yet."""
    q = random.Random(seed)
    for i in range(n):
        u = (i + q.uniform(.1, .8)) / n * (len(points) - 1); j = min(int(u), len(points) - 2); a, b = points[j], points[j + 1]; x, y = a[0] + (b[0] - a[0]) * (u - j) + q.uniform(-.12, .12), a[1] + (b[1] - a[1]) * (u - j) + q.uniform(-.12, .12); R = q.uniform(*r)
        K.mesh([(x + math.cos(t) * R * (1 + .18 * math.sin(3 * t + i)), y + math.sin(t) * R * (1 + .18 * math.cos(2 * t + i)), float(ground(x, y)) + up) for t in (k * math.tau / 9 for k in range(9))], [tuple(range(9))], col=col, m='plain', keep=True)
def rail(points, h=.95, col='#2f3b3a', r=.035, every=1):
    """A railing through points of the ground."""
    for z in (h, h * .5): K.tube([(x, y, q + z) for x, y, q in points], r, col=col, n=4, round=False)
    for x, y, q in points[::every]: K.box(.07, .07, h, at=(x, y, q), col=col, b=0)
def letters(word, size=1.55, col='white', foot='#f4efe6', d=.42, font='wide', space=1.12, plinth=True):
    """The name of a city, letters as tall as a person. They stand in every city, and everybody has a picture taken in front of them."""
    K.text(word, size * 1.42, d, at=(0, 0, .3 + size / 2), col=col, font=font, space=space); w = 0
    P = np.concatenate(K.cur.P[-1:]); M = np.linalg.inv(np.array(K.stack[-1])); x = (P @ M[:3, :3].T + M[:3, 3])[:, 0]; w = float(x.max() - x.min())
    if plinth: K.box(w + .5, d + .5, .3, at=(float(x.max() + x.min()) / 2, 0, 0), col=foot, b=0, m='stone')
    K.solid(float(x.max() + x.min()) / 2, 0, w, d + .2, h=size); return w
YELLOW = '#ffc42e'
YOU = dict(top='parka', col=YELLOW, trim='#e8a626', hair='side', color='brown', skin='light', trousers='#3f5878', shoes='#efe9dd', sole='#c9bfae')
def you(k=1, kid=0, turn=0, holds=(), **more):
    """The one in yellow. In every chapter there is one, a little older each time."""
    with K.at(rz=turn): return K.figure(0, 0, z=0, k=k, holds=holds, kid=kid, **{**YOU, **more})
def tripod(flash, k=.66):
    """The camera on its wooden legs, set to ten seconds. Low, because the one in the picture is not tall."""
    with K.at(k=k):
        for a in (20, 140, 260): K.tube([(0, 0, 1.03), (.31 * math.cos(math.radians(a)), .31 * math.sin(math.radians(a)), 0)], .022, col='#a8743f', n=5, round=False)
        K.box(.32, .17, .21, at=(0, -.03, 1.02), col='#8a4a32', b=0); K.box(.32, .175, .035, at=(0, -.03, 1.23), col='#d4cdc0', b=0); K.cyl(.08, .11, at=(0, .10, 1.13), rot=(90, 0, 0), col='#6a5450', n=10, b=0, mid=True); K.cyl(.06, .05, at=(0, .17, 1.13), rot=(90, 0, 0), col='#d8a545', n=10, b=0, mid=True)
        K.cyl(.12, .03, at=(.25, .02, 1.30), rot=(90, 0, 0), col='silver', n=12, b=0, mid=True); K.box(.03, .03, .22, at=(.25, 0, 1.06), col='#6a5450', b=0); K.spot(flash, .25, .12, 1.30)
