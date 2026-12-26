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
def boy(k=1, sit=False, hat=None):
    """The same boy in every city, a little taller each time. The red backpack is how one knows him. He looks to -y."""
    with K.at(k=k):
        z = -.42 if sit else 0
        for s in (1, -1):
            if sit: K.box(.15, .5, .16, at=(s * .1, -.2, .36), col='#3f5878', b=0); K.box(.14, .15, .4, at=(s * .1, -.4, 0), col='#3f5878', b=0)
            else: K.box(.15, .18, .72, at=(s * .1, 0, .06), col='#3f5878', b=0)
            K.box(.15, .27, .1, at=(s * .1, -.44 if sit else -.04, 0), col='white', b=0); K.box(.11, .13, .5, at=(s * .28, -.03, .82 + z), rot=(0, s * -9, 0), col='#f0c75a', b=0); K.ball(.07, at=(s * .32, -.05, .82 + z), col='#e3a583', n=1)
        K.box(.42, .25, .58, at=(0, 0, .76 + z), col='#f0c75a', b=.06, seg=1); K.box(.38, .24, .5, at=(0, .23, .82 + z), col='red', b=.07, seg=1); K.box(.28, .1, .22, at=(0, .37, .84 + z), col='#a92b22', b=0)
        K.ball(.19, at=(0, -.01, 1.55 + z), col='#e8b08f', n=2); K.ball(.205, at=(0, .035, 1.6 + z), k=(1, 1, .92), col=hat or '#8a5a34', n=2); K.box(.17, .09, .12, at=(0, -.17, 1.05 + z), col='#2b2a2f', b=0); K.cyl(.045, .06, at=(0, -.24, 1.11 + z), rot=(90, 0, 0), col='silver', n=8, b=0, mid=True)
def tripod():
    """The camera he has set up, with its flash."""
    for a in (20, 140, 260): K.box(.045, .045, 1.05, at=(.2 * math.cos(math.radians(a)), .2 * math.sin(math.radians(a)), 0), rot=(math.sin(math.radians(a)) * 12, -math.cos(math.radians(a)) * 12, 0), col='char', b=0)
    K.box(.3, .2, .22, at=(0, 0, 1.03), col='char', b=0); K.cyl(.07, .14, at=(0, .15, 1.14), rot=(90, 0, 0), col='steel', n=8, b=0, mid=True); K.box(.2, .1, .14, at=(0, 0, 1.27), col='silver', b=0)
