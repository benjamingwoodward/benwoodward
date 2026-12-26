"""Things of the Finnish winter that the forest and the sauna share: logs, hides, lanterns, pole fences, boulders under snow.

They stand on z = 0 and face -y, like the rest of the kit. Everything is a little bolder than in life, because it is seen
from a moving car and painted with a brush.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from sculpt import *
from parts import *

BARK, BIRCH, WOOD, CUT, TAR = '#5b4133', '#e9e2d3', '#b98549', '#e6bd84', '#3d2f2b'


# ---------- places and shapes ----------
def area(points, smooth_=True):
    """A piece of land inside a closed curve through (x, y) points. Gives a function: meters to its edge, negative outside."""
    P = np.array([p[:2] for p in (ease([Vector((*p, 0)) for p in points], True, 5) if smooth_ else [Vector((*p, 0)) for p in points])]); A, B = P, np.roll(P, -1, 0)
    def inside(x, y):
        X, Y = np.asarray(x, float), np.asarray(y, float); d = np.full(X.shape, 1e9); odd = np.zeros(X.shape, bool)
        for (ax, ay), (bx, by) in zip(A, B):
            ux, uy = bx - ax, by - ay; t = np.clip(((X - ax) * ux + (Y - ay) * uy) / max(ux * ux + uy * uy, 1e-9), 0, 1); d = np.minimum(d, np.hypot(X - ax - t * ux, Y - ay - t * uy))
            if ay != by: odd ^= ((ay > Y) != (by > Y)) & (X < ux * (Y - ay) / uy + ax)
        return np.where(odd, d, -d)
    inside.line = P; return inside

def part(k, name, at=(0, 0, 0), rot=(0, 0, 0)):
    """A piece that can move on its own, placed where we are drawing right now."""
    M = k.stack[-1] @ Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4(); return k.node(name, tuple(M.to_translation()), tuple(math.degrees(a) for a in M.to_3x3().normalized().to_euler()))

def loft(k, rings, cap=True, **kw):
    """A skin over rings that all have the same number of points."""
    n = len(rings[0]); V = [tuple(p) for r in rings for p in r]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rings) - 1) for j in range(n)]
    return k.mesh(V, F + ([tuple(range(n)), tuple(range(len(V) - n, len(V)))] if cap else []), **kw)

def sheet(k, rows, out=None, **kw):
    """A thin face over rows of points: cloth, paper, a track in the snow. out: a point on the side it is seen from."""
    n = len(rows[0]); V = [Vector(p) for r in rows for p in r]; F = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(len(rows) - 1) for j in range(n - 1)]; f = F[len(F) // 2]; a, b, c = (V[f[i]] for i in range(3))
    if (b - a).cross(c - a).dot(Vector(out or (0, 0, 99)) - a) < 0: F = [q[::-1] for q in F]
    return k.mesh([tuple(v) for v in V], F, keep=True, **kw)

def branch(k, points, radii, bend=3, **kw):
    """A curved stick or pole that gets thinner on its way through the points."""
    P = ease([Vector((*p, r)) for p, r in zip(points, radii)], k=bend); k.tube([p[:3] for p in P], [p[3] for p in P], round=False, **{'col': BARK, 'm': 'wood', 'n': 6, **kw})

def shine(k, f):
    """Lets what was drawn last glow by itself. f: takes points in the current frame, says how much (0 to 1)."""
    M = np.linalg.inv(np.array(k.stack[-1])); k.cur.glow[-1] = np.asarray(f(k.cur.P[-1] @ M[:3, :3].T + M[:3, 3]), 'f')

def pillow(k, w, d, t=.16, at=(0, 0, 0), rz=0, seed=1, col='snow', m='snow', nx=7, ny=5):
    """A soft cushion: the snow on a roof or a bench, or a real pillow."""
    q = random.Random(seed); a, b = q.uniform(0, 6), q.uniform(0, 6); rows = []
    for j in range(ny + 1):
        v = -1 + 2 * j / ny; row = []
        for i in range(nx + 1):
            u = -1 + 2 * i / nx; e = max(abs(u), abs(v)); lift = max(0, (1 - abs(u) ** 5) * (1 - abs(v) ** 5)) ** .45; pull = 1 - .05 * abs(u * v) ** 2; row.append((u * w / 2 * pull, v * d / 2 * pull, t * lift * (1 + .14 * math.sin(u * 2.6 + a) * math.cos(v * 2.2 + b)) - (.04 if e > .99 else 0)))
        rows.append(row)
    with k.at(*at, rz=rz): return sheet(k, rows, col=col, m=m, smooth=70)


# ---------- wood ----------
def log(k, a, b, r=.12, col=BARK, end=CUT, n=9, taper=.92):
    """A round log from a to b with light ends."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); k.tube([a, b], [r, r * taper], col=col, m='wood', n=n, round=False)
    for p, s, rr in ((a, -1, r), (b, 1, r * taper)): turn = (d * s).to_track_quat('Z', 'Y').to_euler(); k.cyl(rr * .90, .012, tuple(p), tuple(math.degrees(v) for v in turn), end, n=n, b=0, m='wood')
    return k

def stump(k, r=.26, h=.42, snow=.16, seed=1, col=BARK):
    """What is left of a tree. snow: 0 for a clean top, to put something on it."""
    q = random.Random(seed); n = 10; wob = [q.uniform(.92, 1.10) for _ in range(n)]; ring = lambda s, z, k_=1: [(math.cos(i * math.tau / n) * r * s * (1 + (wob[i] - 1) * k_), math.sin(i * math.tau / n) * r * s * (1 + (wob[i] - 1) * k_), z) for i in range(n)]
    loft(k, [ring(1.5, -.12, 3), ring(1.12, h * .3, 2), ring(1, h)], cap=False, col=col, m='wood', smooth=50); k.mesh(ring(1, h), [tuple(range(n))], col=CUT, m='wood')
    if snow: k.lathe([(r * 1.10, h - .05), (r * 1.18, h + snow * .30), (r * .92, h + snow * .85), (0, h + snow)], (r * .06, 0, 0), col='snow', m='snow', n=12, smooth=75)

def hide(k, w=1.0, d=1.1, R=.24, at=(0, 0, 0), rz=0, fur='#6f5747', edge='#eadfcb', seed=1):
    """A reindeer hide with its pale rim, thrown over something round of radius R (a log), or lying nearly flat if R is large."""
    q = random.Random(seed); n = 18; turn = q.uniform(-.2, .2); out = [1 + .15 * math.cos(4 * (a + .78)) + .05 * math.sin(3 * a + turn * 9) for a in (i * math.tau / n for i in range(n))]
    def place(i, s):
        a = i * math.tau / n; u, v = w / 2 * out[i % n] * s * math.cos(a), d / 2 * out[i % n] * s * math.sin(a); f = max(-1.5, min(1.5, v / R)); return (u, R * math.sin(f), R * math.cos(f) - (abs(v) - 1.5 * R if abs(v) > 1.5 * R else 0) - R)
    with k.at(*at, rz=rz):
        rows = lambda S: [[place(i, s) for i in range(n + 1)] for s in S]; sheet(k, rows((.02, .4, .74)), (0, 0, 9), col=fur, m='cloth', smooth=70); sheet(k, rows((.74, 1)), (0, 0, 9), col=edge, m='cloth', smooth=70)

def wood_stack(k, w=1.5, h=.9, d=.42, seed=1):
    """Split birch, stacked between two posts, seen from the end of the logs."""
    q = random.Random(seed); s = .15; rows = round(h / s)
    for s_ in (1, -1): k.box(.08, .08, h + .24, (s_ * (w / 2 + .05), 0, 0), (0, s_ * 2, 0), BARK, m='wood', b=0)
    for j in range(rows):
        n = round(w / s); y = q.uniform(-.02, .02)
        for i in range(n):
            if j == rows - 1 and q.random() < .35: continue
            x, z, r = -w / 2 + (i + .5) * w / n, (j + .5) * s, s * q.uniform(.47, .53); turn = q.uniform(0, 6.28); sides = 7 if q.random() < .4 else 3; P = [(x + r * math.cos(turn + p * math.tau / sides), z + r * math.sin(turn + p * math.tau / sides)) for p in range(sides)]
            y0 = -d / 2 + y + q.uniform(-.03, .03); k.mesh([(a, y0, b) for a, b in P], [tuple(range(sides))], col=q.choice((CUT, '#dcae72', '#eccb98')), m='wood')
    k.box(w, d - .10, h - s * .7, (0, .03, 0), col='#54392d', m='wood', b=0)                    # the dark between them

def pole_fence(k, points, ground, h=1.05, seed=2, col='#8d7761', snow=True):
    """The old Finnish fence: long thin poles that lean between pairs of stakes."""
    q = random.Random(seed); P = [Vector((*p, 0)) for p in points]; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    def at(s):
        i = max(j for j, v in enumerate(L[:-1]) if v <= s + 1e-6) if s > 0 else 0; t = (s - L[i]) / (L[i + 1] - L[i]); return P[i].lerp(P[i + 1], t), (P[i + 1] - P[i]).normalized()
    s, gap = 0, 1.5
    while s <= L[-1] + .01:
        p, d = at(min(s, L[-1])); o = Vector((-d.y, d.x, 0)); z = ground(p.x, p.y)
        for e in (.09, -.09): f = p + o * e; k.tube([(f.x, f.y, z - .2), (f.x + q.uniform(-.05, .05), f.y + q.uniform(-.05, .05), z + h + q.uniform(.12, .34))], .034, col=TAR, m='wood', n=5, round=False)
        s += gap
    s = -1.5
    while s < L[-1] - .7:
        a, b = max(s, -.15), min(s + 2.9, L[-1] + .25); pa, da = at(max(a, 0)); pb, db = at(min(b, L[-1])); pa, pb = pa + da * min(a, 0), pb + db * max(b - L[-1], 0); rise = lambda v: h * (v - s) / 2.9
        A, B = (pa.x, pa.y, ground(pa.x, pa.y) + .06 + rise(a)), (pb.x, pb.y, ground(pb.x, pb.y) + .06 + rise(b)); k.tube([A, B], [.046, .034], col=col, m='wood', n=5, round=False, j=.05)
        if snow and q.random() < .7: u, v = Vector(A).lerp(Vector(B), .12), Vector(A).lerp(Vector(B), .92); k.tube([u + Vector((0, 0, .05)), v + Vector((0, 0, .05))], [.045, .032], col='snow', m='snow', n=5, round=False)
        s += .42


# ---------- stone and snow ----------
def boulder(k, r=.5, at=(0, 0, 0), kk=(1, .85, .75), col='#8b8fa3', seed=1, snow=.18, line=.42, rz=0, faces=130):
    """A rock with worn planes and the thick snow that lies on it. line: how far up the bare stone shows."""
    c = Clay().stone((0, 0, r * kk[2] * .35), r, kk, seed=seed); top = r * kk[2] * 1.2; V, T = c.mesh(faces, r * .12); low = T[(V[T][:, :, 2].max(1) > -.10) & (V[T][:, :, 2].min(1) < top * line + .16)]
    with k.at(*at, rz=rz):
        flesh(k, c, V, low, col, m='stone', gloss=0, crisp=True)
        if snow: s = Cap(c, snow, top * line, seed=seed); flesh(k, s, *s.mesh(int(faces * .9), r * .12), 'snow', m='snow', gloss=0)

def heap(k, r, at, kk=(1, 1, .5), rz=0, seed=1): boulder(k, r, at, kk, 'snow', seed, 0, 2, rz, 90)


# ---------- light ----------
def ice_lantern(k, at=(0, 0, 0), s=1., p=.55, r=4.):
    """A candle in a bucket of ice, as people put them out in winter: warm around the flame, pale blue at the rim."""
    with k.at(*at, k=s):
        k.lathe([(.17, -.04), (.19, .06), (.195, .20)], col='#ffb765', m='ice', n=10, glow=.34, smooth=50); k.lathe([(.195, .20), (.20, .33), (.185, .37), (.13, .37), (.12, .26)], col='#c6e6f4', m='ice', n=10, glow=.07, smooth=40)
        k.lathe([(.12, .26), (.10, .10), (0, .10)], col='#ff9d45', m='ice', n=10, glow=.45); k.lathe([(0, .11), (.045, .18), (.034, .27), (0, .40)], col='#fff0c0', m='led', n=6, glow=1); k.lamp(0, 0, .46, r, 'candle', p, .08, .7)

def hung_lantern(k, h=1.7, at=(0, 0, 0), rz=0, p=.6, r=5, arm=.42):
    """A lantern that hangs from a bent stick."""
    with k.at(*at, rz=rz):
        k.tube([(0, 0, -.25), (.02, 0, h * .7), (arm * .35, 0, h), (arm, 0, h - .04)], .032, col=TAR, m='wood', n=6); lantern(k, (arm, 0, h - .55), 1.15, r=r, p=p)
