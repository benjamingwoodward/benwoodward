"""The waterfront of the winter town: a crooked row of shore warehouses, the quay, jetties and boats, and the bridge.

    python art/places/river.py          writes build/river.npz

The first half is a toolbox for old timber, rough stone, snow and ice. places/west.py uses it too.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from parts import *
from island import ground, mix, road_at, smooth


# ---------- color ----------
def tone(col, j=0., q=rng, warm=.4):
    """A palette color as linear light, a little lighter or darker and warmer or colder every time."""
    c = lin(col) if isinstance(col, str) else np.asarray(col, float); s, t = q.uniform(-j, j) * 2, q.uniform(-j, j) * warm
    return np.clip(c * (1 + s) * [1 + t, 1, 1 - t], 0, 1)

def mottle(P, size=1., seed=0):
    """Slow blotches, about -1 to 1, at points P."""
    q = np.random.RandomState(seed); out = 0
    for _ in range(5): d = q.normal(size=3); out = out + np.sin(P @ (d / np.linalg.norm(d)) * q.uniform(1.4, 3.8) / size + q.uniform(0, 6.28))
    return (out / 2.4)[:, None]

def old_paint(z0, z1, seed=0, bare='driftwood', wear=.30):
    """Weathered boards: blotchy, darker and damp at the foot, worn through to gray wood here and there, a little darker under the eaves."""
    def shade(P, C):
        t = np.clip((P[:, 2:3] - z0) / (z1 - z0), 0, 1); n, f = mottle(P, 1.1, seed), mottle(P * [1, 1, .45], .33, seed + 9); C = C * (1 + .13 * n)
        k = wear * np.clip(f * .9 + .55 - t * 1.5, 0, 1) + wear * .35 * np.clip(f - .35, 0, 1); C = C * (1 - k) + lin(bare) * .62 * k
        return C * (.66 + .34 * smooth(0, .20, t)) * (1 - .22 * smooth(.82, 1, t))
    return shade

def tidemark(P, C):
    """Stone and timber that stands in water: dark and wet below, a pale line of frost just above."""
    z = P[:, 2:3] + .05 * mottle(P, .5, 4); wet, frost = 1 - smooth(.14, .40, z), smooth(.16, .30, z) * (1 - smooth(.34, .62, z)); C = C * (1 - .66 * wet) * [1, 1, 1]
    return C * (1 - .42 * frost) + lin('ice') * .42 * frost


# ---------- drawing many small faces at once ----------
class Pile:
    """Collects small faces and draws them as one mesh per material: much quicker than one Blender object per board, and every piece has its own color.
    Corners run counterclockwise seen from outside."""
    def __init__(self, k, shade=None): self.k, self.shade, self.groups = k, shade, {}
    def __enter__(self): return self
    def __exit__(self, *error): error[0] or self.draw()

    def put(self, verts, faces, col, m='wood', smooth=35, gloss=0, glow=0):
        """col: a palette name, linear light, or a list with one color per face."""
        V, F, C = self.groups.setdefault((m, smooth, gloss, glow), ([], [], [])); n = len(V); col = lin(col) if isinstance(col, str) else col
        V += [tuple(v) for v in verts]; F += [tuple(n + i for i in f) for f in faces]; C += list(col) if isinstance(col, list) else [col] * len(faces)

    def draw(self):
        for (m, smooth_, gloss, glow), (V, F, C) in self.groups.items():
            tint = np.repeat(np.array([lin(c) if isinstance(c, str) else c for c in C]), [3 * (len(f) - 2) for f in F], axis=0)
            self.k.mesh(V, F, m=m, smooth=smooth_, gloss=gloss, glow=glow, keep=True, grad=lambda P, _: np.clip(self.shade(P, tint) if self.shade else tint, 0, 1))
        self.groups = {}

    def grid(self, rows, col, m='snow', smooth=180, wrap=False, **kw):
        """A sheet through rows of points. Seen from outside, points run to the right and rows run up."""
        n = len(rows[0]); V = [p for r in rows for p in r]; J = range(n if wrap else n - 1)
        self.put(V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rows) - 1) for j in J], col, m, smooth, **kw)

    def beam(self, a, b, w, h, col, m='wood', c=0., n=1, up=(0, 0, 1), caps=(1, 1), k2=1., **kw):
        """A squared timber from a to b, w wide and h high. c planes its long edges off. k2 narrows the far end."""
        t, s, u, L = along(a, b, up); x, y = w / 2, h / 2; R = [(x, -y), (x, y), (-x, y), (-x, -y)] if not c else [(x, c - y), (x, y - c), (x - c, y), (c - x, y), (-x, y - c), (-x, c - y), (c - x, -y), (x - c, -y)]
        self._bar(a, t, s, u, L, R, col, col, m, 35, n, caps, k2, **kw)

    def log(self, a, b, r, col, end=None, m='wood', n=8, segs=1, k2=1., caps=(1, 1), up=(0, 0, 1), smooth=60, **kw):
        """A round piece: post, rope, oar, firewood."""
        t, s, u, L = along(a, b, up); self._bar(a, t, s, u, L, [(r * math.cos(q), r * math.sin(q)) for q in (i * math.tau / n for i in range(n))], col, col if end is None else end, m, smooth, segs, caps, k2, **kw)

    def _bar(self, a, t, s, u, L, R, col, end, m, smooth, n, caps, k2, **kw):
        a = Vector(a); e = len(R); col, end = (lin(q) if isinstance(q, str) else q for q in (col, end)); V = [a + t * (L * i / n) + (s * x + u * y) * (1 + (k2 - 1) * i / n) for i in range(n + 1) for x, y in R]
        F = [(i * e + j, (i + 1) * e + j, (i + 1) * e + (j + 1) % e, i * e + (j + 1) % e) for i in range(n) for j in range(e)]; C = [col] * len(F)
        if caps[0]: F.append(tuple(range(e))); C.append(end)
        if caps[1]: F.append(tuple(range(n * e, (n + 1) * e))[::-1]); C.append(end)
        self.put(V, F, C, m, smooth, **kw)

    def box(self, x0, x1, y0, y1, z0, z1, col, m='wood', c=0., n=1, **kw): self.beam(((x0 + x1) / 2, (y0 + y1) / 2, z0), ((x0 + x1) / 2, (y0 + y1) / 2, z1), y1 - y0, x1 - x0, col, m, c, n, **kw)

    def rope(self, points, r, col='hay', n=5, m='cloth', round=True, closed=False, up=(0, 0, 1), **kw):
        """A thin line through points, with a soft curve. r may be a list, one radius per point (with round=False). up: across the plane of a ring that stands upright."""
        P = [Vector(p) for p in points]; P = ease(P, closed, 4) if round and len(P) > 2 else P; e = len(P); rows = []
        for i, p in enumerate(P):
            a, b = (P[i - 1], P[(i + 1) % e]) if closed else (P[max(i - 1, 0)], P[min(i + 1, e - 1)]); _, s, u, _ = along(a, b, up); rr = r[i] if isinstance(r, (list, tuple)) else r; rows.append([p + (s * math.cos(q) - u * math.sin(q)) * rr for q in (j * math.tau / n for j in range(n))])
        self.grid(rows + rows[:1] if closed else rows, col, m, 80, True, **kw)

    def rail(self, points, w, h, col, m='wood', c=0., caps=(1, 1), smooth=35, up=(0, 0, 1), **kw):
        """A squared strip that follows points: handrails, gunwales, runners, arches."""
        P = [Vector(p) for p in points]; x, y = w / 2, h / 2; R = [(x, -y), (-x, -y), (-x, y), (x, y)] if not c else [(x - c, -y), (c - x, -y), (-x, c - y), (-x, y - c), (c - x, y), (x - c, y), (x, y - c), (x, c - y)]; rows = []
        for i, p in enumerate(P): _, s, u, _ = along(P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)], up); rows.append([p + s * a + u * b for a, b in R])
        self.grid(rows, col, m, smooth, True, **kw); e = len(R)
        if caps[0]: self.put(rows[0], [tuple(range(e))[::-1]], col, m, smooth, **kw)
        if caps[1]: self.put(rows[-1], [tuple(range(e))], col, m, smooth, **kw)

    def drift(self, x, y, z, w, d, t, rz=0, seed=0, n=14, sharp=2.6, lump=.2, on=None, col='snow', m='snow', thin=False):
        """Soft snow: a heap on the ground or a cushion on something. sharp: 2 is an oval, 5 almost a rectangle. on(x, y): the ground it lies on. thin: a flat patch with fewer faces."""
        q = random.Random(seed); p1, p2, p3, p4 = (q.uniform(0, 6.3) for _ in range(4)); cr, sr = math.cos(math.radians(rz)), math.sin(math.radians(rz)); rows = []
        def at(px, py, h): X, Y = x + px * cr - py * sr, y + px * sr + py * cr; return (X, Y, (on(X, Y) if on else 0) + z + h)
        for f, hh in ((1., 0), (.80, .8), (.42, 1.)) if thin else ((1., -.04 if on else 0), (.985, .30), (.90, .66), (.68, .90), (.34, 1.)):
            row = []
            for i in range(n):
                a = i * math.tau / n; ca, sa = math.cos(a), math.sin(a); r = f * (abs(ca) ** sharp + abs(sa) ** sharp) ** (-1 / sharp) * (1 + lump * .35 * (math.sin(2 * a + p1) + math.sin(3 * a + p2)) * (1 if sharp < 3.5 else .3)); px, py = ca * r * w / 2, sa * r * d / 2
                row.append(at(px, py, t * hh * (1 + lump * math.sin(5 * px / w + p3) * math.cos(5 * py / d + p4))))
            rows.append(row)
        self.grid(rows, col, m, wrap=True); self.put(rows[-1] + [at(0, 0, t * (1.02 + lump * math.sin(p3) * math.cos(p4)))], [(i, (i + 1) % n, n) for i in range(n)], col, m, 180)

    def cushion(self, x0, x1, y0, y1, z, t=.06, seed=0, step=.26, col='snow', m='snow'):
        """Snow on a ledge that runs along x and sticks out toward -y (y0 is the free edge, y1 the wall)."""
        q = random.Random(seed); n = max(2, round((x1 - x0) / step)); a = q.uniform(0, 6.3); rows = []
        for i in range(n + 1): e = .45 if i in (0, n) else 1 + .22 * math.sin(i * 2.1 + a); x = x0 + (x1 - x0) * i / n; rows.append([(x, y0 + .012, z - .004), (x, y0 - .012 * e, z + t * .5 * e), (x, y0 + (y1 - y0) * .35, z + t * e), (x, y1, z + t * e * 1.05)])
        self.grid(list(zip(*rows)), col, m); self.put(rows[0] + rows[-1], [(3, 2, 1, 0), (4, 5, 6, 7)], col, m, 180)

    def bank(self, path, w, h, seed=0, on=None, step=.32, lump=.35, col='snow'):
        """A shovelled ridge of snow along a path of (x, y) or (x, y, z)."""
        q = random.Random(seed); P = [Vector((*p, 0)) if len(p) == 2 else Vector(p) for p in path]; P = ease(P, k=5) if len(P) > 2 else P; S = [0.]
        for a, b in zip(P, P[1:]): S.append(S[-1] + (b - a).length)
        n = max(3, round(S[-1] / step)); ph = [q.uniform(0, 6.3) for _ in range(4)]; rows = []
        for i in range(n + 1):
            s = S[-1] * i / n; j = max(min(sum(v <= s for v in S) - 1, len(P) - 2), 0); f = (s - S[j]) / (S[j + 1] - S[j] + 1e-9); c = P[j].lerp(P[j + 1], f); t = (P[j + 1] - P[j]).normalized(); side = Vector((t.y, -t.x, 0)); e = min(1, i / 1.6, (n - i) / 1.6) ** .5 if 0 < i < n else 0
            hh = h * e * (1 + lump * (math.sin(s * 2.7 + ph[0]) * .6 + math.sin(s * 6.1 + ph[1]) * .4)); ww = w * (.35 + .65 * e) * (1 + lump * .5 * math.sin(s * 1.9 + ph[2])); row = []
            for u, v in ((-.5, -.12), (-.43, .34), (-.24, .84), (0, 1.), (.22, .80), (.42, .30), (.5, -.12)): g = c + side * (u * ww + .05 * math.sin(s * 4 + ph[3])); row.append((g.x, g.y, (on(g.x, g.y) if on else c.z) + max(hh * v, -.05)))
            rows.append(row[::-1])
        self.grid(rows[::-1], col, 'snow')

    def icicles(self, a, b, per=5., long=.38, seed=0):
        """A fringe of ice between two points, in clusters of long and short."""
        q = random.Random(seed); a, b = Vector(a), Vector(b); L = (b - a).length; n = int(L * per); p1, p2 = q.uniform(0, 6), q.uniform(0, 6); ring = lambda c, r, m: [c + Vector((r * math.cos(i * math.tau / m), r * math.sin(i * math.tau / m), 0)) for i in range(m)]
        for i in range(n):
            s = (i + q.uniform(.1, .9)) / max(n, 1); c = .5 + .5 * math.sin(s * L * 2.3 + p1) * math.sin(s * L * .9 + p2)
            if q.random() > .35 + .65 * c: continue
            l = long * (.16 + .84 * c * q.uniform(.35, 1)); r = .010 + .020 * l / long * (long / .38) ** .5; o = a.lerp(b, s); tip = o + Vector((q.uniform(-.02, .02), q.uniform(-.02, .02), -l)); e = 3 if l < long * .45 else 4
            if e == 4: m = o.lerp(tip, .42); self.grid([ring(m, r * .62, e), ring(o, r, e)], 'ice', 'ice', wrap=True, gloss=.7); o, r = m, r * .62
            self.put(ring(o, r, e) + [tip], [((j + 1) % e, j, e) for j in range(e)], 'ice', 'ice', 180, gloss=.7)

    def ridge(self, points, w, h, seed=0, col='snow'):
        """Snow that lies along a rail through points."""
        q = random.Random(seed); P = [Vector(v) for v in points]; rows = []
        for i, c in enumerate(P): t, s, _, _ = along(P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)]); e = .35 if i in (0, len(P) - 1) else q.uniform(.75, 1.25); rows.append([c + s * (x * w * (.7 + .3 * min(e, 1))) + Vector((0, 0, z * h * e)) for x, z in ((.5, -.05), (.40, .72), (0, 1), (-.40, .72), (-.5, -.05))])
        self.grid(rows, col)

def along(a, b, up=(0, 0, 1)):
    """Directions for a long piece from a to b: along it, to its right, upward, and its length."""
    t = Vector(b) - Vector(a); L = t.length; t.normalize(); s = t.cross(Vector(up)); s = s if s.length > 1e-3 else t.cross(Vector((1, 0, 0))); s.normalize(); return t, s, s.cross(t), L


# ---------- old timber ----------
def plank(p, x0, x1, z0, za, zb, y, d0, d1, col, step=.6, m='wood', sides=True):
    """One upright board on a wall that faces -y. za, zb: its top at the left and right edge. d0, d1: how far those edges stand out."""
    n = max(1, round((max(za, zb) - z0) / step)); V = [q for i in range(n + 1) for q in ((x0, y - d0, z0 + (za - z0) * i / n), (x1, y - d1, z0 + (zb - z0) * i / n))]; F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]
    if sides: e = len(V); V += [(x0, y, z0), (x0, y, za), (x1, y, z0), (x1, y, zb)]; F += [(e, *range(0, e, 2), e + 1), (1, e + 2, e + 3, *range(e - 1, 1, -2)), (0, e, e + 2, 1)]
    p.put(V, F, col, m)

def cladding(p, w, top, z0=0., y=0., style='batten', col='falu', seed=0, holes=(), step=.6, j=.06, x0=None):
    """Upright boards from x = -w/2 to w/2. top(x): height of the wall's upper edge. holes: (x0, x1, z0, z1) where doors hide the wall.
    style: 'batten' (wide boards, thin strips over the joints), 'lap' (boards laid over boards), 'butt' (uneven old boards side by side)."""
    q = random.Random(seed); x, W = (-w / 2 if x0 is None else x0), (w / 2 if x0 is None else x0 + w); rows, n = [], 0
    while x < W - .01:
        if style == 'lap': v, d = (q.uniform(.055, .085), .010) if n % 2 == 0 else (q.uniform(.10, .15), .034 + q.uniform(-.004, .006))
        elif style == 'batten': v, d = q.uniform(.14, .21), .012 + q.uniform(-.003, .005)
        else: v, d = q.uniform(.09, .21), q.uniform(.010, .030)
        e = W if W - x - v < .05 else x + v; rows.append((x, e, d)); x = e; n += 1
    if style == 'batten': rows += [(r[1] - .018, r[1] + .018, .038) for r in rows[:-1]]
    for a, b, d in rows:
        c = tone(col, j, q); lift = [d + q.uniform(-.004, .004) for _ in 'ab']; za, zb = top(a), top(b); foot = z0 + q.uniform(-.02, .02); spans = [(foot, za, zb)]
        for u, v, lo, hi in holes:
            if u < (a + b) / 2 < v: spans = ([(foot, lo, lo)] if lo > z0 + .08 else []) + [(hi, za, zb)]
        for s0, sa, sb in spans:
            if max(sa, sb) - s0 > .04: plank(p, a, b, s0, max(sa, s0 + .01), max(sb, s0 + .01), y, *lift, c, step, sides=style == 'butt' or d > .025)

def log_wall(p, w, top, z0=0., y=0., col='#8d8982', seed=0, out=.13):
    """Hewn logs laid on each other, their ends sticking out past the corners."""
    q = random.Random(seed); z = z0; n = 0
    while z < top(0) - .06:
        h = q.uniform(.19, .25); half = w / 2 + out; c = tone(col, .09, q); e = half if n % 2 == seed % 2 else w / 2 - .02
        zc = z + h / 2; bow = q.uniform(-.012, .012); R = [(-.5, 0.), (-.34, .055), (0, .075), (.34, .055), (.5, 0.)]; m = max(2, round(w / .8))
        rows = [[(-e + 2 * e * i / m, y - d - bow * math.sin(math.pi * i / m), min(zc + v * h, top(-e + 2 * e * i / m))) for i in range(m + 1)] for v, d in R]; p.grid(rows, c, 'wood', 50)
        for s in (-1, 1): V = [(s * e, y - d, zc + v * h) for v, d in R] + [(s * e, y + .14, zc + h / 2), (s * e, y + .14, zc - h / 2)]; p.put(V, [tuple(range(7)) if s > 0 else tuple(range(7))[::-1]], tone('#a8a196', .08, q))
        z += h; n += 1

def plank_door(k, x, z, w, h, y, col='falu2', trim='white', seed=0, hinge=-1, turn=0, brace='z', frame=True, iron='black', inside=None):
    """A door of upright planks with ledges, a brace and long strap hinges. hinge: -1 left, 1 right. turn: how far it stands open. inside: the room you then see."""
    q = random.Random(seed); d = .045
    if frame:
        with Pile(k) as p:
            for s in (-1, 1): p.box(x + s * (w / 2 + .045) - .045, x + s * (w / 2 + .045) + .045, y - .07, y + .01, z, z + h + .02, tone(trim, .03, q), c=.008)
            p.box(x - w / 2 - .13, x + w / 2 + .13, y - .085, y + .01, z + h + .02, z + h + .13, tone(trim, .03, q), c=.010)
    if inside: k.window(x, z + .01, w, h, y - .004, inside, 1, spill=1.2)
    with k.at(x + hinge * w / 2, y - .012, z, rz=hinge * turn), Pile(k, old_paint(k.point(0, 0)[2], k.point(0, 0, h)[2], seed, wear=.22)) as p, k.small():
        e = 0.; sg = -hinge; X = lambda v: v * sg                                       # v runs from the hinge to the lock
        while e < w - .01: v = q.uniform(.10, .17); f = w if w - e - v < .06 else e + v; a, b = sorted((X(e), X(f))); plank(p, a + .003, b - .003, .012, h - .01, h - .01, 0, d * q.uniform(.55, .75), d * q.uniform(.55, .75), tone(col, .07, q), .7); e = f
        f0, t0 = d * .65, lin(trim)
        if brace:
            ends = sorted((X(.03), X(w - .03)))
            for zz in (h * .13, h * .84): p.box(*ends, -f0 - .026, -f0, zz - .055, zz + .055, tone(trim, .04, q), c=.006)
            A, B = Vector((X(.05), -f0 - .013, h * .13 + .05)), Vector((X(w - .05), -f0 - .013, h * .84 - .05)); A, B = (A, B) if brace == 'z' else (Vector((B.x, B.y, A.z)), Vector((A.x, A.y, B.z))); p.beam(A, B, .022, .095, tone(trim, .04, q), c=.005)
        for zz in (h * .13, h * .84):
            a, b = sorted((X(-.02), X(w * .62))); y1 = -f0 - .036 if brace else -f0 - .008; p.put([(a, y1, zz - .020), (b, y1, zz - .020), (b, y1, zz + .020), (a, y1, zz + .020)], [(0, 1, 2, 3)], iron, 'metal', gloss=.2)
        p.log((X(w - .09), -f0 - .012, h * .47), (X(w - .09), -f0 - .055, h * .47), .020, iron, m='metal'); p.box(*sorted((X(w - .115), X(w - .065))), -f0 - .012, -f0, h * .42, h * .56, iron, 'metal')

def pane(k, x, z, w=.6, h=.9, nx=2, nz=3, y=0., room='home', lit=1, frame='white', cap=True, snow=True, sill=True, fw=.078, spill=1, bow=False, seed=0):
    """A small-paned window in a planed frame, with snow on its sill. bow: seven candles in it, as in every window here in December."""
    k.window(x, z, w, h, y - .012, room, lit, spill=spill); q = random.Random(seed + int(x * 90) + int(z * 70)); ring = lambda o, d: [(x + sx * (w / 2 + o), y - d, z + h / 2 + sz * (h / 2 + o)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; c = tone(frame, .03, q)
    with Pile(k) as p:
        p.grid([ring(fw, -.03), ring(fw, .040), ring(fw - .012, .054), ring(.012, .054), ring(0, .042), ring(0, .008)], c, 'wood', 30, True)
        for i in range(1, nx): u = x - w / 2 + w * i / nx; p.box(u - .014, u + .014, y - .040, y - .012, z, z + h, c, caps=(0, 0))
        for i in range(1, nz): v = z + h * i / nz; p.beam((x - w / 2, y - .025, v), (x + w / 2, y - .025, v), .026, .026, c, caps=(0, 0))
        e = w / 2 + fw
        if sill: p.box(x - e - .05, x + e + .05, y - .135, y + .01, z - fw - .045, z - fw, c)
        if cap: p.beam((x - e - .07, y - .055, z + h + fw + .030), (x + e + .07, y - .055, z + h + fw + .030), .13, .060, c, c=.012)
        if snow and sill: p.cushion(x - e - .03, x + e + .03, y - .125, y - .04, z - fw - .002, .062, q.randrange(99))
        if snow and cap: p.cushion(x - e - .05, x + e + .05, y - .112, y - .0, z + h + fw + .058, .058, q.randrange(99))
    if bow:
        with k.small(), Pile(k) as p:
            n, W, H = 7, w * .74, min(h * .34, w * .52); p.box(x - W / 2 - .02, x + W / 2 + .02, y - .036, y - .014, z + .012, z + .034, 'oak'); T = [(x + W * (i / (n - 1) - .5), z + .04 + H * (1 - abs(2 * i / (n - 1) - 1))) for i in range(n)]
            p.beam((T[0][0], y - .024, T[0][1]), (T[3][0], y - .024, T[3][1]), .014, .014, 'oak'); p.beam((T[3][0], y - .024, T[3][1]), (T[6][0], y - .024, T[6][1]), .014, .014, 'oak')
            for u, v in T: p.log((u, y - .024, v), (u, y - .024, v + .045), .008, 'paper', n=4); p.log((u, y - .024, v + .045), (u, y - .024, v + .085), .012, 'candle', n=5, k2=.3, m='led', glow=1)

def corner_boards(p, w, d, h, col, z0=0., wide=.115, th=.030, seed=0):
    """Two boards on every corner of the walls."""
    q = random.Random(seed)
    for sx in (-1, 1):
        for sy in (-1, 1):
            X, Y = sx * (w / 2 + .038), sy * (d / 2 + .038); p.box(*sorted((X, X - sx * wide)), *sorted((Y, Y + sy * th)), z0, h, tone(col, .03, q), n=4); p.box(*sorted((X, X + sx * th)), *sorted((Y + sy * th, Y - sy * wide)), z0, h, tone(col, .03, q), n=4)


# ---------- roofs ----------
def old_roof(k, w, d, h, pitch, over=.24, front=.34, back=.24, sag=.05, trim='white', col='char', m='shingle', snow=.25, seed=0, slid=(0., 0.), hang=.12, ice=1.):
    """Two slopes with the ridge along y, a little sunk in the middle, under thick snow. slid: how much of the left and right slope is bare again."""
    q = random.Random(seed); T, X, y0, y1, th = math.tan(math.radians(pitch)), w / 2 + over, -d / 2 - front, d / 2 + back, .07; c = math.cos(math.radians(pitch)); n = max(4, round((y1 - y0) / .5))
    dip = lambda y: sag * math.sin(math.pi * min(max((y - y0) / (y1 - y0), 0), 1)); under = lambda x, y: h + (w / 2 - abs(x)) * T - dip(y) * (1 - .45 * abs(x) / X); top = lambda x, y: under(x, y) + th / c; Y = [y0 + (y1 - y0) * i / n for i in range(n + 1)]
    with Pile(k) as p:
        wood = tone('walnut', .05, q) * .8
        for s in (-1, 1):
            xs = [s * X, 0] if s < 0 else [0, s * X]; p.grid([[(x, yy, under(x, yy)) for x in xs] for yy in Y[::-1]], wood, 'wood', 35)                              # boarding seen from below
            p.grid([[(s * X, yy, z(s * X, yy)) for yy in (Y if s > 0 else Y[::-1])] for z in (under, top)], wood, 'wood', 35)
            bare = slid[0 if s < 0 else 1]
            if bare:                                                                         # the part where the snow has slid off
                u = [1 - bare - .10 + (bare + .10) * i / 4 for i in range(5)]; u = [-v for v in u[::-1]] if s < 0 else u; p.grid([[(v * X, yy, top(v * X, yy)) for v in u] for yy in Y], tone(col, .03, q), m, 35)
                for i in range(1, 2 * n): yy = y0 + (y1 - y0) * i / (2 * n); p.beam((s * X * (1 - bare - .1), yy, top(s * X * (1 - bare - .1), yy) + .012), (s * X, yy, top(s * X, yy) + .012), .022, .035, col, 'metal' if m == 'metal' else m)
            for yy, f in ((y0, -1), (y1, 1)):                                                # bargeboards, with a thinner strip along their upper edge
                a, b = Vector((-s * .02, yy + f * .012, under(0, yy) + th * .4)), Vector((s * (X + .03), yy + f * .012, under(X, yy) + th * .4 - .03 * T)); p.beam(a, b, .034, .185, tone(trim, .03, q), n=4, c=.006); o = Vector((0, f * .028, .055)); p.beam(a + o, b + o, .028, .07, tone(trim, .03, q), n=3)
        with k.small(), Pile(k) as r:
            m_ = max(3, round(d / .55))
            for s in (-1, 1):
                for i in range(m_ + 1): yy = -d / 2 + .06 + (d - .12) * i / m_; r.beam((s * (w / 2 - .04), yy, under(w / 2 - .04, yy) - .045), (s * (X - .03), yy, under(X - .03, yy) - .045), .055, .085, wood * q.uniform(.8, 1.1))
                for f in (.30, .72):                                                         # purlin ends carry the overhang at the gable
                    for ya, yb in ((-d / 2, y0 + .05), (d / 2, y1 - .05)): r.beam((s * w / 2 * f, ya, under(w / 2 * f, ya) - .06), (s * w / 2 * f, yb, under(w / 2 * f, yb) - .06), .075, .10, wood)
    with Pile(k) as p: snow_roof(p, X, y0, y1, top, snow, seed, hang, [1 - v for v in slid], c)
    if ice:
        with k.small(), Pile(k) as p:
            for i, s in enumerate((-1, 1)):
                e = X * (1 - slid[i]) + (hang * .8 if not slid[i] else 0)
                if not slid[i]: p.icicles((s * e, y0 + .05, top(X, y0) - .10), (s * e, y1 - .05, top(X, y1) - .10), 6 * ice, .42, seed + s)
                else: p.icicles((s * X, y0 + .05, under(X, y0)), (s * X, y1 - .05, under(X, y1)), 4 * ice, .30, seed + s)
            for s in (-1, 1): p.icicles((s * X * .97, y0 - .03, under(X * .97, y0) - .08), (s * X * .45, y0 - .03, under(X * .45, y0) - .08), 3.2 * ice, .20, seed + 5 + s)
    return under

def snow_roof(p, X, y0, y1, top, t, seed=0, hang=.12, reach=(1., 1.), c=.75):
    """One thick blanket over both slopes. top(x, y) is the roof under it, X half its width. It bulges at the gables and hangs over at the eaves. reach: how far down each slope it lies."""
    q = random.Random(seed + 77); ph = [q.uniform(0, 6.3) for _ in range(8)]; n = max(4, round((y1 - y0 - .4) / .36))
    ends = [(0, 0.), (-.05, .24), (-.075, .52), (-.05, .80), (.05, .97)]; Y = [(y0 + a, e) for a, e in ends] + [(y0 + .22 + (y1 - y0 - .44) * i / n, 1.) for i in range(n + 1)] + [(y1 - a, e) for a, e in ends[::-1]]
    def depth(x, y): u = abs(x) / X; return t * (.74 + .34 * u) * (1 + .13 * math.sin(2.1 * x + 1.3 * y + ph[0]) + .10 * math.sin(3.4 * y - 1.7 * x + ph[1]) + .05 * math.sin(7 * y + ph[2]))
    rows = []
    for y, e in Y:
        yy = min(max(y, y0), y1); row = []
        for s, R in ((-1, reach[0]), (1, reach[1])):
            E = X * R; over = hang * (.72 + .30 * math.sin(2.6 * yy + ph[3 + (s > 0)]) + .22 * math.sin(6.3 * yy + ph[5 + (s > 0)])) if R > .99 else 0; half = []
            for u in (0, .10, .28, .48, .68, .84, .94): x = s * E * u; r = 1 - .30 * math.exp(-(u * X / .16) ** 2); half.append((x, y, top(x, yy) + e * depth(x, yy) * r / c))
            z, g = top(E, yy), e * depth(E, yy) / c
            half += [(s * (E + over * .45), y, z + g * .86 - over * .10), (s * (E + over * .95), y, z + g * .52 - over * .3), (s * (E + over), y, z + g * .16 - over * .6 - .02 * e), (s * (E + over * .55), y, z - .055 * e - over * .55), (s * (E - .02), y, z - (.03 if R > .99 else 0.) * e)]
            row += half[::-1] if s < 0 else half[1:]
        rows.append(row)
    p.grid(rows, 'snow', 'snow')


# ---------- stone ----------
GRANITE = ('#8f8a85', '#a19a92', '#78757a', '#aaa39b', '#9c8479', '#83868b', '#6f6a68', '#a58f84')
def masonry(p, a, b, z0, z1, seed=0, course=(.24, .44), long=(.34, .98), out=.06, lean=0., cols=GRANITE, seam=.013):
    """Rough blocks from a to b (left to right seen from outside): courses that wander, joints that lean, a few stones split in two. lean: how far the top leans back."""
    q = random.Random(seed); a, b = Vector((*a[:2], 0)), Vector((*b[:2], 0)); t, s, _, L = along(a, b); H = z1 - z0; hs = []
    while sum(hs) < H - .05: hs.append(q.uniform(*course))
    Z = [z0]
    for h in hs: Z.append(Z[-1] + h * H / sum(hs))
    ph = [(q.uniform(0, 6.3), q.uniform(0, 6.3)) for _ in Z]; line = lambda j, u: Z[j] + (.035 * math.sin(2.3 * u + ph[j][0]) + .022 * math.sin(5.3 * u + ph[j][1]) if 0 < j < len(hs) else 0); at = lambda u, z, o: a + t * u + s * (o - lean * (z - z0) / H) + Vector((0, 0, z))
    n = max(1, round(L / .9)); p.grid([[at(L * i / n, zz, -.045) for i in range(n + 1)] for zz in (z0, z1)], lin('stone2') * .16, 'stone', 35); J = lambda v=.016: q.uniform(-v, v)
    def block(A, B, C, D, c):                                                                # corners (along, height) from the lower left, counterclockwise
        wide = (B[0] + C[0] - A[0] - D[0]) / 2; i = min(.032, wide * .2); o = out * q.uniform(.2, 1.35); R = (A, B, C, D); V = [at(*v, -.04) for v in R]; mx, mz = sum(v[0] for v in R) / 4, sum(v[1] for v in R) / 4
        V += [at(u + (i if u < mx else -i) + J(), z + (i if z < mz else -i) + J(), o + J()) for u, z in R]
        if wide < .5: V.append(at(mx + J(.05), mz + J(.04), o + .030)); F = [(4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)]; E = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        else:
            x = mx + J(.10); V += [at(x + J(.05), (A[1] + B[1]) / 2 + i, o + J(.022)), at(x + J(.05), (C[1] + D[1]) / 2 - i, o + J(.022)), at(mx - wide * .24, mz + J(.05), o + .026 + J()), at(mx + wide * .24, mz + J(.05), o + .026 + J())]
            F = [(4, 8, 10), (8, 9, 10), (9, 7, 10), (7, 4, 10), (8, 5, 11), (5, 6, 11), (6, 9, 11), (9, 8, 11)]; E = [(0, 1, 5, 8, 4), (1, 2, 6, 5), (2, 3, 7, 9, 6), (3, 0, 4, 7)]
        p.put(V, F + E, [c * q.uniform(.94, 1.06) for _ in F] + [c * .8] * 4, 'stone', 28)
    for j in range(len(hs)):
        u = -q.uniform(0, long[0]); lo = hi = max(u, 0)
        while u < L - .02:
            u += q.uniform(*long); end = u >= L - .12; lo1, hi1 = (L, L) if end else (max(u + J(.05), lo + .1), max(u + J(.05), hi + .1)); u = L if end else u
            if min(lo1 - lo, hi1 - hi) > .09:
                A, B, C, D = (lo + seam, line(j, lo) + seam), (lo1 - seam, line(j, lo1) + seam), (hi1 - seam, line(j + 1, hi1) - seam), (hi + seam, line(j + 1, hi) - seam); c = tone(q.choice(cols), .07, q)
                if q.random() < .13 and Z[j + 1] - Z[j] > .30: f = q.uniform(.38, .62); g = lambda P, Q, e: (P[0] + (Q[0] - P[0]) * f, P[1] + (Q[1] - P[1]) * f + e); block(A, B, g(B, C, -seam), g(A, D, -seam), c); block(g(A, D, seam), g(B, C, seam), C, D, tone(q.choice(cols), .07, q))
                else: block(A, B, C, D, c)
            lo, hi = lo1, hi1


# ---------- the warehouses ----------
def warehouse(k, w, d, h, pitch, col, style='batten', seed=0, trim='white', drop=0., quay=0., boards='fb', roof={}, doors={}, low=0.):
    """The shell of one shore warehouse. Its front gable faces -y, the floor is at z = 0.
    drop: how far the front wall carries on below the floor, out over the water, back to the quay wall at y = quay.
    boards: walls that get real boards (f front, b back, l left, r right), the others are plain. doors: openings per wall."""
    T = math.tan(math.radians(pitch)); rise = T * w / 2; dark = lin(col) * .16; hole = lambda s: doors.get(s, ()); base = k.point(0, 0)[2]
    with Pile(k) as p:                                                                       # a dark core behind the boards, a little lower than the roof
        W, D, s = w / 2 - .002, d / 2 - .002, .10; O = [(-W, 0), (W, 0), (W, h - s), (0, h + rise - s), (-W, h - s)]; V = [(x, y, z) for y in (-D, D) for x, z in O]
        p.put(V, [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (4, 9, 5, 0)], dark, 'plain')
        if drop: p.put([(x, y, z) for y in (-D, quay) for x in (-W, W) for z in (-drop, 0)], [(0, 2, 3, 1), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2)], dark, 'plain')
    paint = old_paint(base - drop, base + h + rise * .8, seed); gable_top = lambda x: h - .02 + (w / 2 - abs(x)) * T
    for key, turn, W, D, top, z0 in (('f', 0, w, d, gable_top, -drop), ('b', 180, w, d, gable_top, -low), ('l', -90, d, w, lambda x: h - .04, -low), ('r', 90, d, w, lambda x: h - .04, -low)):
        with k.at(rz=turn), Pile(k, paint) as p:
            if key in boards: cladding(p, W, top, z0, -D / 2, style, col, seed * 7 + ord(key), hole(key))
            else: q = random.Random(seed + ord(key)); n = max(2, round(W / .7)); p.grid([[(-W / 2 + W * i / n, -D / 2 - .02, z0 + (top(-W / 2 + W * i / n) - z0) * j / 4) for i in range(n + 1)] for j in range(5)], tone(col, .03, q), 'boards', 35)
    if drop:                                                                                 # the short side walls of the part that hangs over the water
        for s in (-1, 1):
            l = quay + d / 2
            with k.at(s * w / 2, (quay - d / 2) / 2, 0, rz=90 * s), Pile(k, paint) as p: cladding(p, l, lambda x: 0, -drop, 0, style, col, seed + s)
    with Pile(k, old_paint(base - drop - .4, base + h + rise, seed + 3, wear=.18)) as p: corner_boards(p, w, d, h - .03, trim, seed=seed)
    if drop:
        with Pile(k, old_paint(base - drop - .4, base + h, seed + 3, wear=.18)) as p:
            for s in (-1, 1): X, Y = s * (w / 2 + .038), -d / 2 - .038; p.box(*sorted((X, X - s * .115)), Y - .030, Y, -drop, 0, trim, n=2); p.box(*sorted((X, X + s * .030)), Y - .030, Y + .115, -drop, 0, trim, n=2)
            p.box(-w / 2 - .05, w / 2 + .05, -d / 2 - .075, -d / 2 - .03, -.09, .07, trim, n=1)
    return old_roof(k, w, d, h, pitch, trim=trim, seed=seed, **roof)


# ---------- boats ----------
class Hull:
    """The shape of a clinker-built boat. at(t, u): a point on its right side, t from stern (0) to bow (1), u from keel (0) to rail (1)."""
    def __init__(self, L, B, H, stern=.5, sheer=.20, rake=.30, full=.8): self.L, self.B, self.H, self.stern, self.sheer, self.rake, self.full = L, B, H, stern, sheer, rake, full
    def rail_z(self, t): return self.H + self.sheer * (2 * t - 1) ** 2 * (1.25 if t > .5 else .75)
    def at(self, t, u, out=0.):
        wide = self.stern + (1 - self.stern) * math.sin(math.pi / 2 * min(t / .46, 1)) if t < .46 else max(math.cos(math.pi / 2 * ((t - .46) / .54) ** 1.8), 0); sharp = max(0, (t - .55) / .45); e = self.full + sharp * .7
        keel = self.H * (.30 * max(0, (t - .74) / .26) ** 2 + .16 * max(0, (.18 - t) / .18) ** 2); top = self.rail_z(t); g = lambda v: (self.B / 2 * wide * math.sin(math.pi / 2 * v) ** e, keel + (top - keel) * (1 - math.cos(math.pi / 2 * v)) ** (1.05 - .35 * sharp))
        y, z = g(u); a, b = g(max(u - .02, 0)), g(min(u + .02, 1)); n = math.hypot(b[0] - a[0], b[1] - a[1]) + 1e-9; dy, dz = (b[1] - a[1]) / n, -(b[0] - a[0]) / n
        x = self.L * (t - .5) + self.rake * (u ** 1.1 * max(0, (t - .70) / .30) ** 1.6 - .5 * u * max(0, (.15 - t) / .15)); return Vector((x, -(y + .012 + dy * out), z + dz * out))

def clinker(p, hull, col, inside='oak', rail='walnut', strakes=6, stations=11, lap=.013, bottom=None, m='wood', j=.05, seed=0):
    """Overlapping planks outside, a smooth lining inside, keel, stems, rail and transom."""
    q = random.Random(seed); T = [(i / (stations - 1)) ** .92 for i in range(stations)]; U = [(i / strakes) ** .86 for i in range(strakes + 1)]; flip = lambda P: [Vector((v.x, -v.y, v.z)) for v in P]
    for i in range(strakes):
        c = tone(bottom if bottom and U[i + 1] < bottom[1] else col, j, q) if not isinstance(bottom, tuple) else tone(bottom[0] if U[i] < bottom[1] else col, j, q); low = [hull.at(t, U[i], lap) for t in T]; high = [hull.at(t, U[i + 1], 0) for t in T]; nxt = [hull.at(t, U[i + 1], lap) for t in T]
        for A in ([low, high, nxt] if i < strakes - 1 else [low, high],): p.grid(A, c, m, 30); p.grid([flip(r)[::-1] for r in A], c, m, 30)
    lining = [[hull.at(t, u, -.016) for t in T] for u in (0, .3, .6, 1.)]; c = tone(inside, .03, q) * .85; p.grid(lining[::-1], c, m, 50); p.grid([flip(r)[::-1] for r in lining[::-1]], c, m, 50)
    for f in (lambda P: P, flip): p.rail([v + Vector((0, 0, .006)) for v in f([hull.at(t, 1, -.004) for t in T])], .042, .034, tone(rail, .03, q), m)
    k0 = [hull.at(t, 0) for t in T]; p.rail([Vector((v.x, 0, v.z - .012)) for v in k0], .030, .055, tone(rail, .03, q), m)
    for t, o in ((1, .02), (0, -.012)): p.rail([Vector((v.x + o, 0, v.z)) for v in (hull.at(t, u) for u in (0, .3, .6, .85, 1.))] + [Vector((hull.at(t, 1).x + o * 1.6, 0, hull.rail_z(t) + .05))], .040, .045, tone(rail, .03, q), m, up=(1, 0, 0))
    e = [hull.at(0, u) for u in U]; p.put(e + flip(e), [tuple(range(len(e), 2 * len(e)))[::-1] + tuple(range(len(e)))], tone(col, .04, q), m)

def rowing_boat(k, hull, col='pine', inside='oak', rail='walnut', seed=0, oars=True, bottom=None, snow=True):
    """A Finnish rowing boat with ribs, three thwarts and its oars shipped."""
    q = random.Random(seed)
    with Pile(k) as p:
        clinker(p, hull, col, inside, rail, 5, 10, bottom=bottom, seed=seed)
        for t in (.24, .48, .72): a = hull.at(t, .74); p.box(a.x - .085, a.x + .085, a.y + .02, -a.y - .02, a.z, a.z + .024, tone(inside, .06, q))
        for t in (.14, .34, .58): p.box(hull.at(t, .1).x - .16, hull.at(t, .1).x + .16, -hull.B * .16, hull.B * .16, hull.H * .10, hull.H * .10 + .02, tone(inside, .08, q) * .8)
    with k.small(), Pile(k) as p:
        for t in (.12, .24, .36, .48, .60, .72, .84): R = [hull.at(t, u, -.024) for u in (1, .75, .5, .25, 0)]; p.rail(R + [Vector((v.x, -v.y, v.z)) for v in R[-2::-1]], .022, .020, tone(inside, .05, q) * .75, up=(1, 0, 0))
        if oars:
            for s in (-1, 1): a, b = Vector((hull.L * .30, s * hull.B * .10, hull.H * .92)), Vector((-hull.L * .40, s * hull.B * .24, hull.H * .98)); p.log(a, b, .018, tone('pine', .05, q), n=6); d = (b - a).normalized(); p.beam(b - d * .05, b + d * .42, .014, .10, tone('pine', .05, q), up=(0, s * .5, 1), k2=1.15)
        if snow: v = hull.at(.84, .8); p.drift(v.x - .05, 0, hull.H * .80, .42, .20, .09, seed=seed + 3, sharp=2.2); p.drift(-hull.L * .40, 0, hull.H * .60, .30, .34, .09, seed=seed + 4)

def boat_on_trestles(k, hull, col='pine', rail='walnut', seed=0, high=.38, bottom=None, snow=.13):
    """Laid up for the winter: upside down on two trestles, snow along its keel."""
    q = random.Random(seed); z = high + hull.rail_z(.5) + .05
    with k.at(0, 0, z, rx=180), Pile(k) as p: clinker(p, hull, col, 'walnut', rail, 6, 10, bottom=bottom, seed=seed)
    with Pile(k) as p:
        for x in (-hull.L * .24, hull.L * .22):
            p.beam((x, -hull.B * .56, high), (x, hull.B * .56, high), .09, .08, tone('driftwood', .06, q), c=.01)
            for s in (-1, 1):
                for f in (-1, 1): p.beam((x + f * .02, s * hull.B * .40, high - .03), (x + f * .17, s * hull.B * .46, -.03), .055, .05, tone('driftwood', .08, q))
        rows = []; T = [.03, .05, .12, .25, .42, .60, .75, .88, .96, .98]; ph = q.uniform(0, 6)
        for i, t in enumerate(T):
            e = (0, .55, .85, 1, 1, 1, 1, .8, .5, 0)[i]; row = []
            for u in (.82, .80, .66, .46, .24, 0): v = hull.at(t, u); w = hull.at(t, u, snow * e * (1.12 - (u / .82) ** 4 if u < .81 else 0) * (1 + .15 * math.sin(t * 9 + ph)) + .016); row.append((w.x, w.y, z - w.z))
            rows.append(row + [(a, -b, c) for a, b, c in row[-2::-1]])
        p.grid([r[::-1] for r in rows], 'snow', 'snow')


# ---------- things on the quay ----------
def barn_lamp(k, x, y, z, out=.36, p=.75, r=5.5, shade='teal', color='lamp'):
    """A small enamel lamp on a bent pipe, on a wall that faces -y."""
    with Pile(k) as s:
        s.log((x, y + .01, z), (x, y - .03, z), .045, 'char', m='metal'); s.rope([(x, y, z), (x, y - out * .45, z + .13), (x, y - out * .95, z + .10), (x, y - out, z - .02)], .013, 'char', 6, 'metal')
        o = Vector((x, y - out, z - .02)); ring = lambda r_, h: [o + Vector((r_ * math.cos(i * math.tau / 12), r_ * math.sin(i * math.tau / 12), h)) for i in range(12)]
        s.grid([ring(.135, -.10), ring(.12, -.045), ring(.05, .0), ring(.028, .03)], shade, 'metal', 50, True, gloss=.4); s.grid([ring(.115, -.05), ring(.133, -.10)], 'white', 'metal', 50, True)
    k.ball(.042, (o.x, o.y, o.z - .075), col=color, n=1, glow=1, m='led'); k.lamp(o.x, o.y, o.z - .13, r, color, p, .07, .8, down=1)

def small_lantern(k, v, s=1., p=.8, r=7., color='lamp', down=1):
    """A glazed six-sided iron lantern with a cap of snow, its foot at v."""
    with k.at(*v, k=s):
        with Pile(k) as q:
            ring = lambda r_, z: [(r_ * math.cos(a), r_ * math.sin(a), z) for a in (i * math.tau / 6 + .26 for i in range(6))]
            q.grid([ring(.05, 0), ring(.085, .02), ring(.085, .045)], 'char', 'metal', 30, True, gloss=.3); q.grid([ring(.062, .045), ring(.098, .27)], 'lamp', 'led', 20, True, glow=1); q.grid([ring(.125, .262), ring(.115, .30), ring(.045, .39), ring(.018, .44), ring(.012, .50)], 'char', 'metal', 30, True, gloss=.3); q.put(ring(.125, .262), [tuple(range(6))[::-1]], 'char', 'metal')
            for a in ring(1, 0): q.beam((a[0] * .066, a[1] * .066, .04), (a[0] * .102, a[1] * .102, .275), .012, .012, 'char', 'metal')
            q.drift(0, 0, .30, .24, .24, .13, n=9, sharp=2)
        k.lamp(0, 0, .16, r, color, p, .10, down)

def bracket_lantern(k, x, y, z, s=.8, p=.5, r=4.5):
    """An iron lantern hanging from a bracket on a wall that faces -y."""
    with Pile(k) as w: w.rope([(x, y, z), (x, y - .20, z + .02), (x, y - .30, z - .02), (x, y - .30, z - .06)], .011, 'char', 5, 'metal'); w.rope([(x, y, z - .16), (x, y - .12, z - .10), (x, y - .22, z + .01)], .009, 'char', 5, 'metal')
    small_lantern(k, (x, y - .30, z - .04 - .50 * s), s, p, r)

def stairs(p, a, b, w, col='driftwood', seed=0, rail=0, snow=True, m='wood'):
    """Open wooden steps down from a to b. rail: 1 a handrail on the right going down, -1 on the left, 2 both."""
    q = random.Random(seed); a, b = Vector(a), Vector(b); n = max(2, round((a.z - b.z) / .19)); flat = Vector((b.x - a.x, b.y - a.y, 0)); t = flat.normalized(); s = Vector((t.y, -t.x, 0)); run = flat.length / n
    for e in (-1, 1): p.beam(a + s * e * (w / 2 - .02) + Vector((0, 0, -.12)), b + s * e * (w / 2 - .02) + Vector((0, 0, .02)), .05, .17, tone(col, .06, q), m, n=3)
    for i in range(1, n):
        c = a.lerp(b, i / n); c.z += .0; f = c + t * run * .5; p.beam(f - s * w / 2, f + s * w / 2, run * .98, .04, tone(col, .09, q), m, n=2)
        if snow: e = q.choice((-1, 1)); d = f + s * e * w * .20; p.drift(d.x, d.y, d.z + .016, w * q.uniform(.45, .62), run * .95, .030 + q.uniform(0, .015), math.degrees(math.atan2(s.y, s.x)), seed + i, 10, 5)
    for e in ((-1, 1) if rail == 2 else (rail,) if rail else ()):
        o = s * e * (w / 2 + .01); P = [a + o - t * .02, a.lerp(b, .5) + o, b + o + t * .04]
        for c in P: p.beam(c + Vector((0, 0, -.10)), c + Vector((0, 0, .82)), .065, .065, tone(col, .06, q), m, c=.008)
        p.beam(P[0] + Vector((0, 0, .80)), P[2] + Vector((0, 0, .80)), .055, .07, tone(col, .06, q), m, c=.01, n=3); p.beam(P[0] + Vector((0, 0, .42)), P[2] + Vector((0, 0, .42)), .03, .06, tone(col, .06, q), m, n=2)

def ladder(p, a, b, w=.38, col='driftwood', seed=0):
    q = random.Random(seed); a, b = Vector(a), Vector(b); t, s, u, L = along(a, b); n = round(L / .24)
    for e in (-1, 1): p.beam(a + s * e * w / 2, b + s * e * w / 2, .045, .06, tone(col, .06, q), c=.008, n=2)
    for i in range(1, n): c = a.lerp(b, i / n); p.log(c - s * w / 2, c + s * w / 2, .016, tone(col, .08, q), n=6)

def railing(p, points, h=.85, col='white', seed=0, gap=1.1, mid=1, snow=True, post=.075, m='wood'):
    """Posts and rails through points (x, y, z), with snow lying along the top."""
    q = random.Random(seed); P = [Vector(v) for v in points]; up = Vector((0, 0, 1))
    for a, b in zip(P, P[1:]):
        n = max(1, round((b - a).length / gap)); Q = [a.lerp(b, i / n) for i in range(n + 1)]
        for v in Q[(0 if a is P[0] else 1):]: p.beam(v - up * .05, v + up * h, post, post, tone(col, .04, q), m, c=.008)
        p.beam(a + up * (h - .03), b + up * (h - .03), .055, .07, tone(col, .04, q), m, c=.01, n=n)
        for i in range(mid): z = h * (1 - (i + 1) / (mid + 1)); p.beam(a + up * z, b + up * z, .03, .075, tone(col, .04, q), m, n=n)
        if snow: d = b - a; c = (a + b) / 2; p.ridge([a.lerp(b, .01 + .98 * i / max(2, round(d.length / .3))) + up * (h + .003) for i in range(max(2, round(d.length / .3)) + 1)], .085, .055, seed) if abs(d.z) < .05 else None

def jetty(k, x0, x1, y0, y1, z, seed=0, run='y', posts=1.7, tall=(), col='driftwood', snow=.8):
    """Planks on two beams on posts, low over the water. run: the way you walk along it. tall: posts (index along, side) that stand high enough to moor a boat."""
    q = random.Random(seed); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; L, W = (y1 - y0, x1 - x0) if run == 'y' else (x1 - x0, y1 - y0); n = max(1, round(L / posts)); g = min(ground(x0, y0), ground(x1, y1)); foot = max(min(g, -.4) - .3, -1.6) - z
    with k.at(cx, cy, z, rz=0 if run == 'y' else -90):
        with Pile(k, old_paint(z - .3, z + .25, seed, wear=.1)) as p:
            v = -L / 2
            while v < L / 2 - .05: e = min(v + q.uniform(.15, .23), L / 2); a, b = -W / 2 + q.uniform(-.03, .03), W / 2 + q.uniform(-.03, .03); h = q.uniform(-.006, .006); p.beam((a, (v + e) / 2, h - .022), (b, (v + e) / 2, h - .022 + q.uniform(-.005, .005)), e - v - .016, .044, tone('pine' if q.random() < .06 else col, .10, q), n=max(2, round(W / .7)), caps=(1, 1)); v = e
        with Pile(k, tidemark) as p:
            for s in (-1, 1):
                p.beam((s * (W / 2 - .14), -L / 2 + .02, -.12), (s * (W / 2 - .14), L / 2 - .02, -.12), .11, .15, tone(col, .05, q) * .8, n=max(2, round(L / .8)))
                for i in range(n + 1):
                    y = -L / 2 + .10 + (L - .20) * i / n; t = .62 + q.uniform(-.08, .1) if (i, s) in tall else q.uniform(.06, .16); x = s * (W / 2 + .035); lean = q.uniform(-.03, .03); p.log((x - lean, y + q.uniform(-.04, .04), foot), (x + lean * .3, y, t), .078 + q.uniform(-.01, .012), tone('bark', .10, q), tone('driftwood', .1, q), n=7, segs=3)
        with Pile(k) as p:
            for s in (-1, 1):
                for i in range(n + 1): y = -L / 2 + .10 + (L - .20) * i / n; t = .62 if (i, s) in tall else .11; p.drift(s * (W / 2 + .035), y, t + (.03 if t > .5 else .02), .20, .20, .09, seed=seed + i, n=7, sharp=2, thin=True); p.drift(s * (W / 2 + .035), y, -z - .01, .44 + q.uniform(-.08, .1), .40, .05, seed=seed + i + 9, n=8, sharp=2, col=tone('ice', .05, q), m='ice', thin=True)
            v = -L / 2 + .2                                                                 # snow that nobody has swept, along one side or the other
            while v < L / 2 - .3:
                l = q.uniform(.7, 1.8); s = q.choice((-1, 1, 1) if seed % 2 else (-1, -1, 1))
                if q.random() < snow: ww = W * q.uniform(.30, .52); p.drift(s * (W / 2 - ww * .42), min(v + l / 2, L / 2 - l / 2 + .1), 0, ww, l * 1.1, q.uniform(.06, .12), seed=q.randrange(999), n=14, sharp=2.4, lump=.3)
                v += l * q.uniform(.7, 1.1)

def firewood(k, w, h, deep=.34, seed=0, snow=.11, r=.058):
    """A stack of round and split logs seen from the front (-y), its foot at z = 0."""
    q = random.Random(seed)
    with Pile(k) as p:
        p.box(-w / 2 + .03, w / 2 - .03, .04, deep, .03, h - .05, lin('bark') * .16, 'plain'); z, row = r * .95, 0
        while z < h - r * .4:
            x = -w / 2 + r + (r if row % 2 else 0) + q.uniform(0, .02)
            while x < w / 2 - r * .6:
                rr = r * q.uniform(.86, 1.10); kind = q.random(); a0 = q.uniform(0, 6.28); f = -q.uniform(0, .05)
                if kind < .42: A = [(rr * math.cos(a0 + i * math.tau / 7), rr * math.sin(a0 + i * math.tau / 7)) for i in range(7)]
                elif kind < .75: A = [(rr * 1.1 * math.cos(a0 + i * math.pi / 4), rr * 1.1 * math.sin(a0 + i * math.pi / 4)) for i in range(5)]; m = Vector((math.cos(a0 + math.pi / 2), math.sin(a0 + math.pi / 2))) * rr * .45; A = [(u - m.x, v - m.y) for u, v in A]
                else: A = [(0, 0)] + [(rr * 1.7 * math.cos(a0 + i * .52), rr * 1.7 * math.sin(a0 + i * .52)) for i in range(4)]; m = Vector((math.cos(a0 + .78), math.sin(a0 + .78))) * rr; A = [(u - m.x, v - m.y) for u, v in A]
                e = len(A); V = [(x + u, f, z + v) for u, v in A] + [(x + u, .10, z + v) for u, v in A]; bark, cut = tone('bark', .14, q), tone(q.choice(('pine', 'pine', 'oak', 'hay')), .10, q) * .9; p.put(V, [tuple(range(e))] + [(i, i + e, (i + 1) % e + e, (i + 1) % e) for i in range(e)], [cut] + [bark] * e, 'wood', 40); x += r * 2.02 + q.uniform(-.004, .012)
            z += r * 1.76; row += 1
        if snow: p.drift(0, deep * .45, h - .06, w * 1.02, deep * 1.5, snow + .05, seed=seed, n=18, sharp=5, lump=.22)

def crate(p, x, y, z, w=.5, d=.4, h=.34, rz=0, col='driftwood', seed=0, slats=3, full=None, snow=0):
    """An open slatted box. full: something heaped in it (a palette name)."""
    q = random.Random(seed); c, s = math.cos(math.radians(rz)), math.sin(math.radians(rz)); T = lambda u, v, t: Vector((x + u * c - v * s, y + u * s + v * c, z + t)); u = h / slats; X = (c, s, 0)
    for i in range(slats):
        zz = u * (i + .5)
        for e in (-1, 1): p.beam(T(-w / 2, e * (d / 2 - .01), zz), T(w / 2, e * (d / 2 - .01), zz), .018, u - .016, tone(col, .09, q)); p.beam(T(e * (w / 2 - .01), -d / 2 + .02, zz), T(e * (w / 2 - .01), d / 2 - .02, zz), .018, u - .016, tone(col, .09, q))
    for a in (-1, 1):
        for b in (-1, 1): p.beam(T(a * (w / 2 - .035), b * (d / 2 - .035), 0), T(a * (w / 2 - .035), b * (d / 2 - .035), h), .035, .035, tone(col, .07, q))
    p.put([T(-w / 2 + .02, -d / 2 + .02, .03), T(w / 2 - .02, -d / 2 + .02, .03), T(w / 2 - .02, d / 2 - .02, .03), T(-w / 2 + .02, d / 2 - .02, .03)], [(0, 1, 2, 3)], lin(col) * .5)
    if full: g = T(0, 0, h * .55); p.drift(g.x, g.y, g.z, w - .05, d - .05, h * .42, rz, seed, 12, 4, .35, None, tone(full, .05, q), 'cloth')
    if snow: g = T(0, 0, h - .02 if not full else h * .85); p.drift(g.x, g.y, g.z, w * 1.0, d * 1.0, snow, rz, seed + 1, 12, 4.5)

def net(p, a, b, drop=.8, seed=0, col='#4d5a4c', floats='mustard'):
    """A fishing net hung up to dry between a and b: heavy folds, with floats along the top line."""
    q = random.Random(seed); a, b = Vector(a), Vector(b); L = (b - a).length; n = max(8, round(L / .09)); t = (b - a).normalized(); s = Vector((t.y, -t.x, 0)); sag = lambda f: -.10 * L * 4 * f * (1 - f) * .5; ph = [q.uniform(0, 6.3) for _ in range(3)]; rows = []
    for j in range(6):
        v = j / 5; rows.append([a.lerp(b, i / n) + Vector((0, 0, sag(i / n) - drop * v * (.82 + .18 * math.sin(i / n * 5 + ph[0])))) + s * (.03 + (.028 + .05 * v) * math.sin(i * 1.9 + ph[1]) + .02 * math.sin(i * .7 + v * 3 + ph[2])) for i in range(n + 1)])
    p.grid(rows[::-1], tone(col, .05, q), 'cloth', 60); p.grid([[c - s * .02 for c in r][::-1] for r in rows[::-1]], lin(col) * .6, 'cloth', 60)
    for i in range(1, n, 2): c = a.lerp(b, i / n) + Vector((0, 0, sag(i / n))) + s * .05; p.log(c - t * .032, c + t * .032, .026, tone(floats, .10, q), n=6)

def oars_leaning(p, x, y, z, seed=0, n=2, col='pine'):
    q = random.Random(seed)
    for i in range(n): a = Vector((x + i * .16 + q.uniform(-.02, .02), y - .30, z)); b = Vector((x + i * .12 + q.uniform(-.12, .06), y - .05, z + 1.95)); d = (b - a).normalized(); p.log(a, b, .019, tone(col, .08, q), n=6); p.beam(b - d * .48, b + d * .02, .014, .11, tone(col, .08, q), up=(.0, -1, .1))

def rope_coil(p, x, y, z, r=.17, turns=3, seed=0, col='hay'):
    q = random.Random(seed)
    for i in range(turns): rr = r * (1 - .10 * i) + q.uniform(-.01, .01); p.rope([(x + rr * math.cos(a) + q.uniform(-.006, .006), y + rr * math.sin(a), z + .022 + i * .036 + q.uniform(-.004, .004)) for a in (j * math.tau / 11 for j in range(11))], .021, tone(col, .06, q) * .85, 5, round=False, closed=True)

def bollard(k, x, y, z, rope=True, seed=0):
    k.lathe([(0, 0), (.13, 0), (.13, .03), (.085, .06), (.075, .24), (.12, .29), (.125, .34), (.08, .385), (0, .39)], (x, y, z), col='char', m='metal', n=12, smooth=45, gloss=.25)
    with Pile(k) as p:
        p.drift(x, y, z + .365, .23, .23, .09, seed=seed, n=9, sharp=2)
        if rope: [p.rope([(x + .098 * math.cos(a), y + .098 * math.sin(a), z + .10 + i * .036 + .010 * math.sin(a)) for a in (j * math.tau / 10 for j in range(10))], .019, tone('hay', .05) * .85, 5, round=False, closed=True) for i in range(3)]

def kicksled(k, col='falu', seed=0, blanket=None):
    """A potkukelkka: a chair on long steel runners. You stand on them and kick. It points to +x."""
    q = random.Random(seed); wood = lambda: tone(col, .04, q)
    with Pile(k) as p:
        for s in (-.17, .17):
            p.rail([(-.92, s, .018), (-.3, s, .012), (.35, s, .012), (.52, s, .03), (.62, s, .10), (.60, s, .19), (.50, s, .235)], .014, .030, 'steel', 'metal', gloss=.6)
            p.rail([(.02, s, .02), (.015, s, .35), (-.02, s, .60), (-.06, s, .80)], .032, .030, wood(), c=.006, up=(1, 0, 0)); p.beam((.40, s, .02), (.42, s, .35), .030, .030, wood(), c=.006, up=(1, 0, 0)); p.beam((.0, s, .335), (.50, s, .335), .028, .035, wood(), c=.006)
        for i in range(4): x = .10 + i * .115; p.beam((x, -.21, .362), (x, .21, .362), .085, .018, wood())
        for z, x in ((.52, -.012), (.66, -.034)): p.beam((x, -.17, z), (x, .17, z), .018, .07, wood())
        p.log((-.06, -.27, .80), (-.06, .27, .80), .019, wood(), n=8); p.beam((.41, -.17, .12), (.41, .17, .12), .02, .03, wood()); p.beam((.015, -.17, .15), (.015, .17, .15), .02, .03, wood())
        for s in (-1, 1): p.log((-.06, s * .19, .80), (-.06, s * .28, .80), .024, 'char', n=8, m='cloth')
        if blanket: p.drift(.27, 0, .37, .44, .40, .09, seed=seed, sharp=4, col=tone(blanket), m='cloth')

def milk_churn(k, x, y, z, s=1., col='steel', snow=True):
    with k.at(x, y, z, k=s):
        k.lathe([(0, 0), (.13, 0), (.135, .03), (.135, .33), (.12, .39), (.075, .45), (.075, .50), (.10, .51), (.10, .55), (0, .57)], col=col, m='metal', n=14, smooth=45, gloss=.5)
        with Pile(k) as p: [p.rope([(e * .135, 0, .36), (e * .18, 0, .38), (e * .17, 0, .30), (e * .135, 0, .28)], .010, col, 5, 'metal', gloss=.5) for e in (-1, 1)]; p.drift(0, 0, .56, .19, .19, .06, n=8, sharp=2) if snow else None

def buoys(p, x, y, z, n=4, seed=0):
    """A bunch of floats on a peg."""
    q = random.Random(seed); cols = ('orange', 'white', 'mustard', 'teal', 'falu2')
    for i in range(n):
        c = Vector((x + q.uniform(-.13, .13), y - .07 - q.uniform(0, .05), z - .16 - q.uniform(0, .42))); r = q.uniform(.052, .075); m = 8; col = tone(cols[(i + seed) % len(cols)], .06, q); p.rope([(x, y - .03, z), (c.x, c.y, c.z + r)], .006, 'hay', 4, round=False)
        rows = [[c + Vector((r * math.sin(b) * math.cos(a), r * math.sin(b) * math.sin(a), -r * math.cos(b) * 1.15)) for a in (j * math.tau / m for j in range(m))] for b in (.15, .8, 1.57, 2.35, 3.0)]; p.grid(rows, col, 'plain', wrap=True, gloss=.3)

def hoist(k, name, z, y, out=.8, drop=1.6, load='crate', seed=0):
    """A beam that sticks out of the gable (a wall facing -y), with a wheel, a rope and a load that can swing (its own node)."""
    with Pile(k) as p:
        p.beam((0, y + .1, z), (0, y - out, z), .12, .14, 'walnut', c=.015, n=2); p.box(-.075, .075, y - out + .10, y - out + .14, z - .08, z + .08, 'char', 'metal'); p.beam((0, y - .02, z - .42), (0, y - out * .55, z - .08), .07, .07, 'walnut', c=.01, up=(1, 0, 0)); p.drift(0, y - out + .19, z + .068, .13, .30, .07, seed=seed, n=9, sharp=4)
        p.log((-.028, y - out + .10, z - .20), (.028, y - out + .10, z - .20), .082, 'iron', m='metal', n=12, up=(0, 1, 0)); p.box(-.045, -.033, y - out + .08, y - out + .12, z - .22, z - .06, 'char', 'metal'); p.box(.033, .045, y - out + .08, y - out + .12, z - .22, z - .06, 'char', 'metal')
    a = k.point(0, y - out + .10 - .08, z - .20); turn = math.degrees(math.atan2(k.direction(1, 0)[1], k.direction(1, 0)[0]))
    with k.node(name, a, (0, 0, turn)), Pile(k) as p:
        p.log((0, 0, 0), (0, 0, -drop), .012, 'hay', n=5, m='cloth'); p.rope([(0, 0, -drop), (.035, 0, -drop - .05), (.02, 0, -drop - .12), (-.03, 0, -drop - .11), (-.04, 0, -drop - .06)], .012, 'char', 5, 'metal')
        if load == 'crate':
            z1 = -drop - .10
            for sx in (-1, 1):
                for sy in (-1, 1): p.rope([(0, 0, z1), (sx * .22, sy * .17, z1 - .34)], .008, 'hay', 4, round=False)
            crate(p, 0, 0, z1 - .66, .46, .36, .32, 0, 'driftwood', seed, full='hay', snow=.05)
        elif load == 'sack': p.drift(0, 0, -drop - .62, .34, .30, .46, seed=seed, sharp=2.4, n=12, col=tone('hay') * .8, m='cloth'); p.log((0, 0, -drop - .20), (0, 0, -drop - .10), .035, tone('hay') * .7, n=6, m='cloth')

def harbor_boat(k):
    """An old wooden fishing boat, lived in for the winter: wheelhouse, stove, furled sail and lights in the rigging. The water is at z = 0."""
    hull, low = Hull(6.4, 2.0, 1.02, stern=.46, sheer=.40, rake=.55, full=.62), -.40; deck = lambda t: hull.rail_z(t) - .16; q = random.Random(5); T = [i / 12 for i in range(13)]
    with k.at(0, 0, low):
        with Pile(k, lambda P, C: C * (1 - .10 * np.clip(mottle(P, .8, 3), 0, 1))) as p: clinker(p, hull, '#e6dfd0', 'oak', 'teal', 8, 15, .016, ('falu2', .52), j=.03, seed=2)
        with Pile(k) as p:
            for s in (1, -1): p.rail([Vector((v.x, s * v.y, v.z)) for v in (hull.at(t, .84, .03) for t in T)], .045, .06, tone('teal', .03, q), c=.01)
            for i in range(9):                                                                # deck planks
                f0, f1 = -1 + 2 * i / 9, -1 + 2 * (i + 1) / 9; p.grid([[(hull.at(t, .92).x, -hull.at(t, .92).y * f * .985, deck(t)) for t in T] for f in (f0 + .008, f1 - .008)], tone('driftwood', .07, q), 'wood', 35)
            p.drift(hull.L * .34, 0, deck(.84) - .02, 1.35, .80, .16, seed=4, sharp=2.1); p.drift(-hull.L * .42, .10, deck(.08) - .02, .60, .85, .12, seed=6, sharp=2.3)
            z0, z1 = deck(.4) - .04, deck(.4) + 1.12; x0, x1, w = -2.05, -.55, .60               # the wheelhouse
            for i in range(10): u = x0 + (x1 - x0) * i / 10; [p.box(u + .004, u + .146, *sorted((s * w, s * (w - .05))), z0, z1, tone('oak', .06, q), n=2) for s in (1, -1)]
            for i in range(8): u = -w + 2 * w * i / 8; [p.box(x - .025, x + .025, u + .004, u + 2 * w / 8 - .004, z0, z1, tone('oak', .06, q), n=2) for x in (x0, x1)]
            p.box(x0, x1, -w, w, z1 - .03, z1 + .04, 'cream')
            for sx in (x0, x1):
                for s in (1, -1): p.beam((sx, s * w, z0), (sx, s * w, z1), .08, .08, 'cream', c=.012, n=2)
            R = [(-1.0, .0), (-.72, .055), (-.36, .085), (0, .095), (.36, .085), (.72, .055), (1.0, .0)]; X = [x0 - .22, (x0 + x1) / 2, x1 + .30]
            p.grid([[(x, v * (w + .13), z1 + h) for x in X] for v, h in R], 'teal', 'wood', 60)
            p.rail([(X[2], v * (w + .13), z1 + h - .02) for v, h in R], .03, .06, 'cream', up=(1, 0, 0)); p.rail([(X[0], v * (w + .13), z1 + h - .02) for v, h in R], .03, .06, 'cream', up=(1, 0, 0)); [p.beam((X[0], s * (w + .13), z1 - .02), (X[2], s * (w + .13), z1 - .02), .03, .06, 'cream') for s in (1, -1)]
            p.drift((X[0] + X[2]) / 2, 0, z1 + .02, X[2] - X[0] + .06, 2 * w + .28, .24, seed=8, n=20, sharp=4.5, lump=.14)
            p.box(.15, 1.55, -.46, .46, deck(.6) - .05, deck(.6) + .30, 'cream', c=.03, n=2); p.box(.10, 1.60, -.51, .51, deck(.6) + .30, deck(.6) + .35, 'teal', c=.01); p.drift(.85, 0, deck(.6) + .34, 1.46, .98, .15, seed=9, n=16, sharp=4.5)
            m, top = -.10, 5.35; p.log((m, 0, deck(.5) - .1), (m - .10, 0, top), .070, tone('pine', .03, q), n=8, segs=5, k2=.6); p.log((m, 0, deck(.5) + 1.62), (-2.75, 0, deck(.4) + 1.50), .042, 'pine', n=7, segs=2)
            sail = [(m - .10 - 2.35 * i / 9, .012 * math.sin(i * 2.1), deck(.4) + 1.71 - .012 * i + .02 * math.sin(i * 1.7)) for i in range(10)]; p.rope(sail, [.05, .095, .115, .12, .125, .118, .115, .10, .085, .05], tone('terracotta', .02, q) * .75, 8, 'cloth', round=False)
            for i in (1, 3, 5, 7): v = sail[i]; p.rope([(v[0] + .01, v[1] + .135 * math.cos(a), v[2] - .02 + .135 * math.sin(a)) for a in (j * math.tau / 9 for j in range(9))], .010, 'cream', 4, round=False, closed=True, up=(1, 0, 0))
            p.bank([(v[0], v[1], v[2] + .075) for v in sail[1:]], .23, .085, 3, lump=.2)
            bow, stern, head = hull.at(1, 1), hull.at(0, 1), (m - .10, 0, top - .12)
            for s in (1, -1): [p.rope([(x, s * hull.B * .47, hull.rail_z(.5) - .02), head], .009, 'char', 4, round=False) for x in (-.05, -.50)]
            p.log((-1.55, .34, z1 + .05), (-1.55, .34, z1 + .55), .045, 'char', m='metal', n=8); p.log((-1.55, .34, z1 + .58), (-1.55, .34, z1 + .66), .075, 'char', m='metal', n=8, k2=.35)
            for x, s in ((-1.9, -1), (.3, -1), (-.8, 1), (1.5, 1), (-2.3, 1)):                  # worn tires as fenders
                y = s * (hull.B * .50 + .05) * (1 if abs(x) < 1.2 else .93); p.rope([(x + .15 * math.cos(a), y, .72 + .15 * math.sin(a)) for a in (j * math.tau / 12 for j in range(12))], .048, 'rubber', 6, 'plain', round=False, closed=True, up=(0, 1, 0)); p.rope([(x, y, .86), (x, y - s * .06, 1.04)], .010, 'hay', 4, round=False)
            c = Vector((-1.30, -w - .045, z0 + .33)); ring = [(c.x + .15 * math.cos(a), c.y, c.z + .15 * math.sin(a)) for a in (j * math.tau / 16 for j in range(16))]
            for i in range(4): p.rope([ring[(i * 4 + j) % 16] for j in range(5)], .038, 'orange' if i % 2 else 'white', 6, 'plain', round=False, up=(0, 1, 0))
        for s in (0, 180):
            with k.at((x0 + x1) / 2, 0, 0, rz=s):
                for e in (-1, 1): window(k, e * .37, z0 + .56, .50, .42, 2, 1, y=-w - .004, frame='cream', room='home', lit=1, sill=False, fw=.045, deep=.05)
        with k.at(x1 + .025, 0, 0, rz=90): [window(k, e * .27, z0 + .58, .40, .38, 1, 1, y=0, frame='cream', room='home', lit=1, sill=False, fw=.04, deep=.05) for e in (-1, 1)]
        with k.at(x0 - .025, 0, 0, rz=-90): plank_door(k, 0, z0 + .06, .52, .98, 0, 'teal', 'cream', seed=3, brace=None)
        for s in (1, -1):
            for x in (.52, 1.15): k.cyl(.075, .02, (x, s * .465, deck(.6) + .13), (90, 0, 0), 'candle', n=12, b=0, mid=True, glow=.9, m='led'); k.lathe([(.075, 0), (.10, 0), (.10, .03), (.075, .03)], (x, s * .455, deck(.6) + .13), (90 * s, 0, 0), 'gold', n=12, m='metal', gloss=.6)
        k.lamp((x0 + x1) / 2, 0, z0 + .85, 3.2, 'lamp', .35, .08, 0); k.spot('smoke', -1.55, .34, z1 + .72)
        string_lights(k, (bow.x + .02, 0, bow.z + .05), head, .22, 11, every=4, p=.09); string_lights(k, head, (stern.x - .02, 0, stern.z + .55), .30, 11, every=4, p=.09)
        with Pile(k) as p: p.beam((stern.x + .02, 0, stern.z - .1), (stern.x - .03, 0, stern.z + .62), .04, .04, 'white', c=.006)


# ---------- ice, reeds ----------
def broken_ice(p, seeds, cover, snowy=.45, seed=0, z=.022):
    """Thin ice that has cracked into plates. seeds: points (x, y); cover(x, y): 1 whole ice, 0 open water."""
    from scipy.spatial import Voronoi
    q = random.Random(seed); S = np.array(seeds); V = Voronoi(S); dark = lin('#3c5564')
    for i, (x, y) in enumerate(S):
        r = V.regions[V.point_region[i]]; c = cover(x, y)
        if -1 in r or len(r) < 3 or c <= 0 or q.random() > c * 1.5: continue
        P = V.vertices[r]; m = P.mean(0); P = P[np.argsort(np.arctan2(P[:, 1] - m[1], P[:, 0] - m[0]))]
        if np.abs(P - m).max() > 2: continue
        loose = min(max(1.1 - c, 0), 1); k = .985 - .26 * loose * q.uniform(.3, 1); t = q.uniform(-.5, .5) * loose; R = np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]]); D = (P - m) @ R.T * k; m = m + np.array([q.uniform(-.16, .16), q.uniform(-.16, .16)]) * loose; n = len(D); h = z + q.uniform(-.004, .006) * (1 + loose)
        tilt = np.array([q.uniform(-.02, .02), q.uniform(-.02, .02)]) * loose; face = mix(dark, lin('ice'), q.uniform(.05, .55)) if q.random() > snowy * c else tone('snow', .04, q); at = lambda u, v, o: (m[0] + u, m[1] + v, h + u * tilt[0] + v * tilt[1] + o)
        A = [at(u, v, -.06) for u, v in D] + [at(u, v, 0) for u, v in D] + [at(0, 0, .002)]; J = [(j, (j + 1) % n) for j in range(n)]; p.put(A, [(a, b, b + n, a + n) for a, b in J] + [(a + n, b + n, 2 * n) for a, b in J], [mix(lin('ice'), lin('snow'), .4)] * n + [face] * n, 'ice', 30, gloss=.6)
        if q.random() < snowy and min(np.ptp(D[:, 0]), np.ptp(D[:, 1])) > .35:                 # drifted snow on part of the plate
            o = q.uniform(-.06, .06); p.drift(m[0] + o, m[1] - o, h, np.ptp(D[:, 0]) * q.uniform(.45, .78), np.ptp(D[:, 1]) * q.uniform(.45, .78), q.uniform(.03, .06), q.uniform(0, 90), q.randrange(999), 9, 2.2, .3, thin=True)

def ice_seeds(x0, x1, y0, y1, area, seed=0):
    """Scattered points, some close together and some far apart, about one per `area`."""
    q = random.Random(seed); S = []
    while len(S) < (x1 - x0) * (y1 - y0) / area:
        c = (q.uniform(x0, x1), q.uniform(y0, y1))
        if all((c[0] - a) ** 2 + (c[1] - b) ** 2 > area * .12 for a, b in S): S.append(c)
        if q.random() < .30: S += [(c[0] + q.uniform(-.4, .4), c[1] + q.uniform(-.4, .4)) for _ in range(2)]
    return S

def reeds(p, x, y, w, d, n, seed=0, tall=1.25, z=-.05, lean=(.10, .05)):
    """Dry winter reeds in a loose stand: thin stems with a drooping plume and a leaf or two."""
    q = random.Random(seed)
    for i in range(n):
        a, r = q.uniform(0, 6.28), math.sqrt(q.random()); X, Y = x + math.cos(a) * r * w / 2, y + math.sin(a) * r * d / 2; h = tall * q.uniform(.55, 1.08) * (1.1 - .35 * r); dx, dy = lean[0] * h + q.gauss(0, .09), lean[1] * h + q.gauss(0, .09); c = tone(q.choice(('hay', 'hay', '#b99a63', '#a98a5a')), .10, q); s = .0075
        A, B, C = Vector((X, Y, z)), Vector((X + dx * .4, Y + dy * .4, z + h * .55)), Vector((X + dx, Y + dy, z + h)); tri = lambda c, r: [c + Vector((r * math.cos(k * 2.094), r * math.sin(k * 2.094), 0)) for k in range(3)]; p.grid([tri(A, s), tri(B, s * .85), tri(C, s * .5)], c, 'leaf', wrap=True)
        if q.random() < .72: d_ = Vector((dx, dy, 0)); d_ = d_.normalized() if d_.length > .01 else Vector((1, 0, 0)); u = Vector((-d_.y, d_.x, 0)); t = C + d_ * .10 + Vector((0, 0, .05)); m = C + d_ * .035 + Vector((0, 0, .055)); b = C - Vector((0, 0, .10)); g = tone('#9b7f63', .12, q); W = .024; p.put([b, m + u * W, t, m - u * W, m - d_ * .02 + Vector((0, 0, .022)), m + d_ * .02 - Vector((0, 0, .010))], [(1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4), (0, 1, 5), (1, 2, 5), (2, 3, 5), (3, 0, 5)], g, 'leaf', 180)
        if q.random() < .55: b = A.lerp(C, q.uniform(.25, .6)); a2 = q.uniform(0, 6.28); u = Vector((math.cos(a2), math.sin(a2), 0)); L = q.uniform(.22, .42); v = Vector((-u.y, u.x, 0)) * .010; e = b + u * L + Vector((0, 0, L * q.uniform(-.1, .5))); m = b.lerp(e, .5) + Vector((0, 0, L * .22)); [p.put([b - v * f, b + v * f, m + v * f, m - v * f, e], [(0, 1, 2, 3), (3, 2, 4)], c * .95, 'leaf', 180) for f in (1, -1)]


# ---------- the bridge ----------
DECK = (281.7, 298.7)                                  # road meters where the deck begins and ends
def deck_at(s, side=0., up=0.):
    """A point on the bridge, s road meters along and `side` to the driver's right. The deck has a slightly fuller hump than the road line."""
    x, y, z, _ = road_at(s, side); t = min(max((s - DECK[0]) / (DECK[1] - DECK[0]), 0), 1); return Vector((x, y, z + .03 + .20 * math.sin(math.pi * t) ** 1.5 + up))

def prism(p, outline, z0, z1, col, m='stone', smooth=35, bottom=False):
    """A flat shape pulled upward. outline: (x, y) counterclockwise seen from above."""
    n = len(outline); V = [(x, y, z) for z in (z0, z1) for x, y in outline]; p.put(V, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [tuple(range(n, 2 * n))] + ([tuple(range(n))[::-1]] if bottom else []), col, m, smooth)

def bridge(k):
    """Three short spans on two granite piers: planks on timber beams, iron arches under them, white railings."""
    from scipy.spatial import cKDTree
    q = random.Random(21); W, rail = 2.70, 2.56; a, b = DECK; piers = (287.35, 293.05); ends = (283.75, 296.55); foot = 1.40; iron = tone('teal') * .55
    line = np.array([road_at(v)[:2] for v in np.arange(a - 6, b + 6, .1)]); tree = cKDTree(line)
    def swept(P, C):                                                                         # frost and trodden snow, less of it where the wheels run
        d, _ = tree.query(P[:, :2]); d = d[:, None]; n = mottle(P * [1, 1, 0], .55, 2); f = np.clip(smooth(1.35, 2.05, d + .22 * n) * .9 + smooth(.55, .15, d + .2 * n) * .34 + .16 * np.clip(n - .4, 0, 1), 0, 1); return C * (1 - f) + lin('snow') * f
    with Pile(k, swept) as p:
        n = round((b - a) / .205); X = [-W, -1.85, -1.05, 0, 1.05, 1.85, W]
        for i in range(n):
            s0, s1 = a + (b - a) * i / n + .010, a + (b - a) * (i + 1) / n - .010; h, j = q.uniform(-.004, .005), q.uniform(-.05, .05); R = [[deck_at(s, v + j, up + h) for v in X] for s, up in ((s0, -.075), (s0, 0), (s1, 0), (s1, -.075))]; c = tone('driftwood' if q.random() > .1 else 'plank', .10, q)
            p.grid(R, c, 'wood', 35); p.put([R[i_][-1] for i_ in (0, 3, 2, 1)], [(0, 1, 2, 3)], c * .9); p.put([R[i_][0] for i_ in (0, 1, 2, 3)], [(0, 1, 2, 3)], c * .9)
    path = lambda side, up, s0=a, s1=b, n=18: [deck_at(s0 + (s1 - s0) * i / n, side, up) for i in range(n + 1)]
    with Pile(k) as p:
        for e in (-1, 1): p.bank(path(e * 2.15, -.01), .66, .19, 5 + e, step=.30, lump=.32)
        p.grid([path(side, -.085) for side in (-W, 0, W)], tone('walnut') * .4, 'wood')         # the deck seen from below
    with Pile(k, lambda P, C: C * (1 - .12 * np.clip(mottle(P, .7, 6), 0, 1))) as p:
        for e in (-1, 1): p.rail(path(e * (W - .05), -.24), .15, .30, tone('walnut', .02, q) * .75); p.rail(path(e * (W + .02), -.105), .07, .07, 'white')
        for e in (-1.35, 0, 1.35): p.rail(path(e, -.22), .14, .26, tone('walnut', .02, q) * .55)
        for s0, s1 in zip((ends[0],) + piers, piers + (ends[1],)):                             # iron arches, with posts up to the beam and rings in the corners
            def arch(t, side): v = deck_at(s0 + (s1 - s0) * t, side, -.42); f = 1 - abs(2 * t - 1) ** 2.1; v.z = foot + .05 + (v.z - foot - .05) * f; return v
            for e in (-1, 0, 1):
                side = e * (W - .10); p.rail([arch(i / 14, side) for i in range(15)], .09 if e else .12, .13, iron, 'metal', gloss=.25)
                for t in (.10, .20, .31, .69, .80, .90) if e else (): v = arch(t, side); u = deck_at(s0 + (s1 - s0) * t, side, -.37); p.beam(v, u, .045, .045, iron, 'metal')
                for t0, t1 in ((.10, .20), (.80, .90)) if e else ():
                    v0, v1, u = arch(t0, side), arch(t1, side), deck_at(s0 + (s1 - s0) * (t0 + t1) / 2, side, -.39); r = min((v1 - v0).to_2d().length / 2 - .02, (u.z - max(v0.z, v1.z)) / 2 - .02); c = Vector((u.x, u.y, u.z - r - .01)); d = (v1 - v0); d.z = 0; d.normalize()
                    if r > .06: p.rope([c + d * (r * math.cos(w)) + Vector((0, 0, r * math.sin(w))) for w in (i * math.tau / 10 for i in range(10))], .020, iron, 4, 'metal', round=False, closed=True, up=tuple(Vector((d.y, -d.x, 0))), gloss=.25)
            for t in (.22, .5, .78): p.beam(arch(t, 1 - W), arch(t, W - 1), .06, .08, iron, 'metal'); p.beam(arch(t, .1 - W), arch(t, 1 - W), .06, .08, iron, 'metal'); p.beam(arch(t, W - 1), arch(t, W - .1), .06, .08, iron, 'metal')
    # granite: two piers with pointed noses, and the walls where the deck meets the land
    with Pile(k, tidemark) as p:
        for i, s in enumerate(piers):
            x, y, _, turn = road_at(s); c, t = Vector((x, y, 0)), math.radians(turn); along_, right = Vector((-math.sin(t), math.cos(t), 0)), Vector((math.cos(t), math.sin(t), 0)); at = lambda u, v: c + right * u + along_ * v; O = [at(-3.65, 0), at(-2.85, -.52), at(2.85, -.52), at(3.65, 0), at(2.85, .52), at(-2.85, .52)]
            for j in range(6): masonry(p, O[j], O[(j + 1) % 6], -.8, foot - .14, 30 + 6 * i + j, (.34, .46), (.5, 1.1), .04, .05)
            G = [c + (v - c) * 1.05 for v in O]; prism(p, [(v.x, v.y) for v in G], foot - .16, foot, tone('granite', .04, q) * .8)
            for u, w_ in ((-3.05, .9), (3.05, .9)): v = at(u, 0); p.drift(v.x, v.y, foot - .01, w_, .86, .20, turn, i, 12, 2.4)
            for e in (-1, 1): p.beam(at(e * (W - .1), 0) + Vector((0, 0, foot)), deck_at(s, e * (W - .1), -.38), .16, .16, iron, 'metal')
            R = [at((3.65 + .45) * math.cos(w) * (1 + .06 * math.sin(3 * w + i)), (.52 + .42) * math.sin(w) * (1 + .22 * math.sin(4 * w + 2 * i))) for w in (j * math.tau / 22 for j in range(22))]; p.put([(v.x, v.y, h) for h in (-.05, .035) for v in R], [(j, (j + 1) % 22, (j + 1) % 22 + 22, j + 22) for j in range(22)] + [tuple(range(22, 44))], mix(lin('ice'), lin('snow'), .4), 'ice', 30, gloss=.4)
        for s, seed in ((ends[0], 60), (ends[1], 70)):                                         # the land walls and their wings
            L, R, top = deck_at(s, -3.05), deck_at(s, 3.05), 2.32
            if seed == 60: walls = ((R, L), (L, (-54.75, L.y + 1.5)), ((-54.75, R.y - 1.5), R))
            else: walls = ((L, R), ((-41.0, -18.95), L), (R, (-40.35, R.y - 1.9)))
            for i, (u, v) in enumerate(walls): masonry(p, u, v, -.8, top - .03 * i, seed + i, (.36, .50), (.6, 1.3), .05, .05)
    # railings: posts, a rail to lean on, crosses between
    for e in (-1, 1):
        n = 12; S = [a + .28 + (b - a - .56) * i / n for i in range(n + 1)]; tall = (0, 6, 12)
        with Pile(k, lambda P, C: C * (1 - .10 * np.clip(mottle(P, .45, 8), 0, 1))) as p:
            for i, s in enumerate(S): v = deck_at(s, e * rail); h = 1.72 if i in tall else 1.0; t = .135 if i in tall else .115; p.beam(v + Vector((0, 0, -.30)), v + Vector((0, 0, h)), t, t, tone('white', .02, q), c=.012, n=3); p.beam(v + Vector((0, 0, h)), v + Vector((0, 0, h + .045)), t + .055, t + .055, tone('white', .02, q), c=.012)
            p.rail([deck_at(a + .28 + (b - a - .56) * i / 24, e * rail, .90) for i in range(25)], .085, .10, 'white', c=.014); p.rail([deck_at(a + .28 + (b - a - .56) * i / 24, e * rail, .17) for i in range(25)], .05, .08, 'white')
            for s0, s1 in zip(S, S[1:]):
                for u, v in ((.21, .85), (.85, .21)): p.beam(deck_at(s0 + .05, e * rail, u), deck_at(s1 - .05, e * rail, v), .035, .062, tone('white', .02, q), n=2)
        with Pile(k) as p:
            for s0, s1 in zip(S, S[1:]): p.ridge([deck_at(s0 + .07 + (s1 - s0 - .14) * i / 5, e * rail, .948) for i in range(6)], .105, .062, int(s0 * 9))
            for i, s in enumerate(S):
                if i not in tall: v = deck_at(s, e * rail, 1.04); p.drift(v.x, v.y, v.z, .18, .18, .10, seed=i, n=8, sharp=3, thin=True)
        with k.small(), Pile(k) as p:
            for s0, s1 in zip(S, S[1:]): p.icicles(deck_at(s0, e * (W + .02), -.38), deck_at(s1, e * (W + .02), -.38), 3.4, .46, int(s0 * 7) + e)
        for i in tall: small_lantern(k, deck_at(S[i], e * rail, 1.76), p=.75)
    # what the car stands on and what stops it
    m = 9
    for i in range(m):
        s0, s1 = a - .3 + (b - a + .6) * i / m, a - .3 + (b - a + .6) * (i + 1) / m; u, v = deck_at(s0), deck_at(s1); c = (u + v) / 2; d = v - u; L = d.to_2d().length; turn = math.degrees(math.atan2(d.y, d.x)) - 90; k.floor(c.x, c.y, c.z, 5.0, round(L + .12, 3), turn, round(d.z / L, 4))
        for e in (-1, 1):
            u, v = deck_at(s0, e * rail), deck_at(s1, e * rail); c = (u + v) / 2; d = v - u
            with k.at(c.x, c.y, c.z, rz=math.degrees(math.atan2(d.y, d.x)) - 90): k.solid(0, 0, .16, d.to_2d().length + .05, 1.0)


# ---------- the quay ----------
QUAY = -41.0                                           # the face of the quay wall
@contextmanager
def stand(k, south, north, front, back, base, skew=0., lean=(0., 0.)):
    """Stand in a warehouse whose front gable looks west over the river: x runs south, y runs in from the front (centered), z = 0 is its floor."""
    with k.at((front + back) / 2, (south + north) / 2, base, rz=-90 + skew), k.at(rx=lean[0], ry=lean[1]): yield north - south, back - front

def footing(k, w, d, base, seed=0, sides='frl', out=.05, bottom=-.8):
    """Rough blocks under a warehouse, down into the water. Drawn where the floor is z = 0 and the front faces -y."""
    x, y, z0 = w / 2 + .06, d / 2 + .06, bottom - base; walls = dict(f=((-x, -y), (x, -y)), r=((x, -y), (x, y)), l=((-x, y), (-x, -y)), b=((x, y), (-x, y)))
    with Pile(k, tidemark) as p:
        for i, c in enumerate(sides): masonry(p, *walls[c], z0 if c == 'f' else max(z0, -2.0), -.02, seed + i, (.32, .48), (.5, 1.15), out)

def under_floor(k, w, d, base, drop, quay, seed=0, n=4):
    """Posts and braces that carry a front built out over the water, standing on a low stone sill."""
    q = random.Random(seed); y, z0, z1 = -d / 2 + .10, .16 - base, -drop
    with Pile(k, tidemark) as p:
        for i in range(n): x = -w / 2 + .12 + (w - .24) * i / (n - 1); p.log((x + q.uniform(-.05, .05), y - .03, z0 - .5), (x, y, z1), .092, tone('bark', .1, q) * .9, n=8, segs=4); p.log((x, y + .75, z0 - .5), (x, y + .75, z1), .085, tone('bark', .1, q) * .7, n=6, segs=2)
        for i in range(n - 1):
            x0, x1 = (-w / 2 + .12 + (w - .24) * j / (n - 1) for j in (i, i + 1))
            if i % 2 == 0: p.beam((x0, y - .10, z0 + .18), (x1, y - .10, z1 - .10), .045, .10, tone('driftwood', .08, q), n=2); p.beam((x1, y - .13, z0 + .18), (x0, y - .13, z1 - .10), .045, .10, tone('driftwood', .08, q), n=2)
        masonry(p, (-w / 2 - .12, y - .22), (w / 2 + .12, y - .22), -.8 - base, z0 + .02, seed, (.3, .42), (.5, 1.1), .06); masonry(p, (w / 2 + .12, y - .22), (w / 2 + .12, quay), -.8 - base, z0 + .02, seed + 1); masonry(p, (-w / 2 - .12, quay), (-w / 2 - .12, y - .22), -.8 - base, z0 + .02, seed + 2)
        p.box(-w / 2 - .06, w / 2 + .06, y - .24, quay, z0 - .10, z0 + .02, tone('stone2') * .7, 'stone', n=1); p.box(-w / 2 - .02, w / 2 + .02, y - .10, y + .10, z1 - .16, z1, tone('walnut') * .8)
    with Pile(k) as p: p.drift(-w * .22, y - .06, z0 + .01, w * .5, .30, .10, seed=seed, n=16, sharp=3.5); p.drift(w * .30, y - .06, z0 + .01, w * .30, .26, .08, seed=seed + 1, n=12, sharp=3.5)

def landing(k, x0, x1, y, deep=.95, z=-.03, rail='flr', gap=None, col='driftwood', trim='white', posts=None, seed=0):
    """A small platform in front of a door: planks on brackets or on posts down to height `posts`, with a railing. rail: which sides have one. gap: (x0, x1) left open at the front."""
    q = random.Random(seed)
    with Pile(k) as p:
        n = round((x1 - x0) / .17)
        for i in range(n): a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; h = q.uniform(-.005, .005); p.beam(((a + b) / 2, y, z - .022 + h), ((a + b) / 2, y - deep + q.uniform(-.02, .02), z - .022 + h), b - a - .012, .044, tone(col, .09, q), n=2)
        p.box(x0, x1, y - deep + .06, y - deep + .15, z - .16, z - .044, tone(col, .05, q) * .8, n=3)
        for x in (x0 + .08, x1 - .08):
            if posts is None: p.beam((x, y + .02, z - .62), (x, y - deep + .12, z - .10), .075, .085, tone(col, .06, q) * .85, up=(1, 0, 0), c=.01); p.beam((x, y, z - .10), (x, y - deep + .05, z - .10), .07, .10, tone(col, .06, q) * .85)
            else: p.beam((x, y - deep + .10, posts), (x, y - deep + .10, z - .04), .10, .10, tone(col, .07, q) * .85, c=.012, n=3)
        A, B, C, D = (x0 + .04, y - .02, z), (x0 + .04, y - deep + .04, z), (x1 - .04, y - deep + .04, z), (x1 - .04, y - .02, z)
        if 'l' in rail: railing(p, [A, B], .82, trim, seed)
        if 'r' in rail: railing(p, [D, C], .82, trim, seed + 1)
        if 'f' in rail:
            for a, b in (((x0 + .04, gap[0]), (gap[1], x1 - .04)) if gap else ((x0 + .04, x1 - .04),)):
                if b - a > .15: railing(p, [(a, y - deep + .04, z), (b, y - deep + .04, z)], .82, trim, seed + 2)
        p.drift(x0 + (x1 - x0) * .2, y - deep * .62, z, (x1 - x0) * .42, deep * .62, .09, seed=seed, n=13, sharp=2.6); p.drift(x1 - (x1 - x0) * .12, y - deep * .4, z, (x1 - x0) * .24, deep * .75, .12, seed=seed + 1, n=12, sharp=2.6)
    with k.small(), Pile(k) as p: p.icicles((x0 + .05, y - deep + .05, z - .15), (x1 - .05, y - deep + .05, z - .15), 4, .26, seed)

def pretzel(k, x, y, z, s=.075, r=.022, col='gold'):
    """The sign of every baker and cafe."""
    with Pile(k) as p: p.rope([(x + s * (3.3 - .4 * t * t) * math.sin(t), y - .012 * math.cos(t * 1.5), z + s * (2.5 - .3 * t * t) * math.cos(t)) for t in (-4 + 8 * i / 36 for i in range(37))], r, col, 6, 'metal', round=False, up=(0, 1, 0), gloss=.6)

def hanging_sign(k, x, y, z, kind='pretzel', out=.62):
    """An iron arm with a small sign that hangs across the street, on a wall that faces -y: a pretzel for the cafe, a cup of cocoa for the chocolate shop."""
    with Pile(k) as p:
        p.rope([(x, y, z), (x, y - out - .06, z)], .014, 'char', 6, 'metal', round=False); p.rope([(x, y, z - .30), (x, y - .10, z - .12), (x, y - .30, z - .02)], .010, 'char', 5, 'metal'); p.rope([(x, y - out - .06, z), (x, y - out - .11, z + .04), (x, y - out - .07, z + .07), (x, y - out - .04, z + .03)], .010, 'char', 5, 'metal')
        for f in (.45, .95): p.rope([(x, y - out * f, z), (x, y - out * f, z - .09)], .006, 'char', 4, 'metal', round=False)
        p.ridge([(x, y - out * f, z + .010) for f in (.05, .25, .45, .65, .85, 1.0)], .06, .042, 3)
    with k.at(x, y - out * .70, z - .09, rz=90):
        if kind == 'pretzel': pretzel(k, 0, 0, -.19); return
        k.plate(.42, .42, .035, .05, (0, 0, -.22), col='#4a2f27', m='wood', b=.008, seg=1)
        for turn in (0, 180):
            with k.at(rz=turn), Pile(k) as p:
                cup = [(-.095, -.03), (-.085, -.095), (-.055, -.135), (.055, -.135), (.085, -.095), (.095, -.03)]; p.put([(u, -.022, -.19 + v) for u, v in cup], [tuple(range(6))], 'cream'); p.put([(u, -.022, -.19 + v) for u, v in ((-.13, -.150), (.13, -.150), (.10, -.170), (-.10, -.170))], [(3, 2, 1, 0)], 'cream')
                p.rope([(.09, -.022, -.225), (.135, -.022, -.235), (.135, -.022, -.285), (.082, -.022, -.29)], .009, 'cream', 4, 'wood', up=(0, 1, 0))
                for u in (-.045, 0, .045): p.rope([(u, -.022, -.185), (u + .016, -.022, -.155), (u - .010, -.022, -.125), (u + .008, -.022, -.095)], .006, 'gold', 4, 'wood', up=(0, 1, 0))

def name_board(k, words, x, y, z, w, h=.25, col='falu2', ink='cream', size=None):
    """A painted board with solid letters above a shop door, on a wall that faces -y."""
    k.box(w, .035, h, (x, y - .018, z), col=ink, m='wood', b=.008, seg=1); k.box(w - .05, .02, h - .05, (x, y - .040, z + .025), col=col, m='wood', b=.004, seg=1); k.text(words, size or h * .62, .014, (x, y - .056, z + h / 2), col=ink, font='wide', space=1.12)
    with Pile(k) as p: p.drift(x, y - .03, z + h - .006, w + .02, .085, .05, seed=len(words), n=18, sharp=6, lump=.3)

def quay_wall(k):
    """Granite blocks with a coping, snow on it, iron rings, and the strip of ground behind it."""
    q = random.Random(12)
    with Pile(k, tidemark) as p:
        for a, b, s in ((11.2, 10.0, 1), (6.5, 2.35, 2), (-1.55, -4.70, 3), (-5.90, -10.3, 4), (-10.3, -14.0, 5), (-17.3, -18.98, 6)): masonry(p, (QUAY, a), (QUAY, b), -.8, 2.34, 80 + s, (.36, .52), (.55, 1.3), .06, .05)
        masonry(p, (-38.9, 11.2), (QUAY, 11.2), .1, 2.34, 90, (.36, .52), (.55, 1.2), .06, .05)
    with Pile(k) as p:
        for a, b in ((11.2, 9.9), (6.4, 2.3), (-1.4, -1.85), (-10.2, -13.95), (-17.35, -18.95)):
            y = a
            while y > b + .1: e = max(y - q.uniform(.7, 1.3), b); p.beam((QUAY + .20 + q.uniform(-.02, .02), y - .008, 2.41), (QUAY + .20 + q.uniform(-.02, .02), e + .008, 2.41 + q.uniform(-.012, .012)), .56, .16, tone('granite', .07, q) * .72, 'stone', c=.022, n=2); y = e
        top = lambda x, y: max(ground(x, y), 2.40 + .06 * (x + 41) / 2) + .03 + .015 * math.sin(x * 5 + y * 3.1); X = (-40.60, -40.2, -39.8, -39.3, -38.8, -38.3, -37.8)     # packed snow between the coping and the lane
        for a, b in ((-18.95, -5.85), (-4.66, 11.2)): n = round((b - a) / .5); p.grid([[(x, a + (b - a) * i / n, top(x, a + (b - a) * i / n)) for x in X] for i in range(n + 1)], 'snow', 'snow', 180)
    for y in (-12.9, -11.3, 4.4, -18.2): 
        with Pile(k) as p: c = Vector((QUAY - .10, y, 1.62)); p.rope([c + Vector((-.03 - .02 * math.sin(w), .11 * math.cos(w), .11 * math.sin(w) - .11)) for w in (i * math.tau / 12 for i in range(12))], .017, 'iron', 5, 'metal', round=False, closed=True, up=(1, 0, 0), gloss=.2); p.log(c + Vector((.08, 0, .01)), c + Vector((-.05, 0, .01)), .028, 'iron', m='metal', n=6)

def alley_steps(k, y0=-5.86, y1=-4.66, x0=-39.55, x1=-41.75, z0=2.46, z1=.52):
    """Granite steps down to the jetties, between two warehouses."""
    q = random.Random(31); n = 10
    with Pile(k, tidemark) as p:
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; z = z0 + (z1 - z0) * (i + 1) / n; p.box(b, a + .06, y0 - .1, y1 + .1, z - .28, z + q.uniform(-.008, .008), tone(q.choice(GRANITE), .05, q), 'stone', c=.015, n=1)
        for y, f in ((y0 - .02, 1), (y1 + .02, -1)): A, B = ((x1, y), (x0, y)); masonry(p, *((B, A) if f > 0 else (A, B)), -.5, 2.44, 95 + f, (.34, .48), (.5, 1.0), .03)
    with Pile(k) as p:
        for i in range(n): a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; z = z0 + (z1 - z0) * (i + 1) / n; [p.drift((a + b) / 2, y0 + .16 if e else y1 - .18, z - .005, .22, q.uniform(.25, .45), .07, seed=i * 2 + e, n=9, sharp=3.5) for e in (0, 1)]
        p.rope([(x0 + .1, y1 + .02, z0 + .84), ((x0 + x1) / 2, y1 + .02, (z0 + z1) / 2 + .80), (x1 + .1, y1 + .02, z1 + .86)], .018, 'iron', 6, 'metal', gloss=.3)
        for f in (.05, .5, .95): v = Vector((x0 + (x1 - x0) * f, y1 + .02, z0 + (z1 - z0) * f)); p.log(v, v + Vector((0, 0, .82)), .014, 'iron', n=6, m='metal')


# ---------- the row, from the bridge to the north ----------
FADED, RUST, TAR, GRAY, OCHRE = '#9c4c3a', '#93402e', '#322d2b', '#8d8982', '#c28f42'

def cafe(k):
    """The first house after the bridge: a cafe with a terrace over the water."""
    with stand(k, -17.35, -13.85, -41.25, -37.95, 2.55, 1.0, (.4, -.6)) as (w, d):
        f, b, r = -d / 2 - .038, -d / 2 - .038, -w / 2 - .038
        warehouse(k, w, d, 2.45, 45, 'falu', 'batten', 1, boards='fbr', doors=dict(f=[(-.45, .45, 0, 1.85)], b=[(-1.15, -.20, 0, 1.9), (.2, 1.3, .7, 1.8)]), roof=dict(snow=.27, front=.36, sag=.05)); footing(k, w, d, 2.55, 3, 'fr')
        door(k, 0, .84, 1.80, f, 0, 'teal', glass=True, step=False, room='shop')
        for x in (-1.12, 1.12): pane(k, x, .74, .62, .98, 2, 3, f, room='shop', lit=1)
        pane(k, 0, 2.72, .62, .72, 2, 2, f, room='home', lit=1); barn_lamp(k, 0, f, 2.42, p=.8); landing(k, -.98, 1.62, f, 1.0, posts=.55 - 2.55, rail='fr', seed=4)
        with k.at(rz=90):                                                                    # the side you see from the bridge
            for x in (-.92, .72): pane(k, x, .74, .66, .98, 2, 3, r, room='shop', lit=1)
            barn_lamp(k, -.10, r, 2.02, p=.7)
        with k.at(rz=180):                                                                   # the lane side
            door(k, -.68, .86, 1.86, b, 0, 'teal', room='shop'); pane(k, .74, .70, 1.06, 1.06, 3, 3, b, room='shop', lit=1); name_board(k, 'KAHVILA', .10, b - .01, 2.06, 1.95); barn_lamp(k, .10, b, 2.62, .30, .7); hanging_sign(k, -1.52, b, 2.52, 'pretzel'); pane(k, 0, 2.98, .5, .56, 2, 2, b, room='home', lit=1, cap=False)
        chimney(k, .55, .35, 3.2, 1.25, .46, smoke='smoke', snow=.12)

def net_shed(k):
    """Small and black with tar, set back from the edge."""
    with stand(k, -13.25, -10.65, -40.20, -37.65, 2.5, -2.0, (.8, 1.0)) as (w, d):
        f = -d / 2 - .036; warehouse(k, w, d, 2.0, 41, TAR, 'lap', 2, trim='#4a423d', boards='fb', doors=dict(f=[(-.75, .10, 0, 1.6)]), roof=dict(snow=.24, front=.30, over=.20, sag=.06)); footing(k, w, d, 2.5, 13, 'f', bottom=2.2)
        plank_door(k, -.32, .02, .80, 1.55, f, '#5a3a2e', 'driftwood', 3); pane(k, .66, .78, .48, .54, 2, 2, f, room='shed', lit=1, cap=False); pane(k, 0, 2.12, .40, .44, 2, 2, f, room='shed', lit=1, cap=False); bracket_lantern(k, .24, f, 1.78)
        with Pile(k) as p: net(p, (.35, f - .02, 1.98), (1.25, f - .02, 1.90), .62, 3); oars_leaning(p, 1.02, f + .02, 0, 5)
        with k.at(rz=180):
            plank_door(k, .35, .05, .74, 1.5, f, '#5a3a2e', 'driftwood', 5, 1); pane(k, -.62, .85, .42, .46, 2, 2, f, room='shed', lit=.5, cap=False)
            with k.small(), Pile(k) as p: buoys(p, 1.05, f, 1.62, 6, 2)

def great_store(k):
    """The biggest one: built out over the water, with a loading door, a loft hatch and a crate on the hoist."""
    base, drop = 2.5, 1.32
    with stand(k, -10.20, -5.88, -42.0, -37.6, base, .6, (-.5, .5)) as (w, d):
        f, quay = -d / 2 - .038, QUAY + 39.8; warehouse(k, w, d, 2.85, 40, 'falu2', 'batten', 3, drop=drop, quay=quay, boards='fbl', doors=dict(f=[(-.85, .85, 0, 1.9), (-.45, .45, 2.62, 3.6)], b=[(-.4, 1.2, 0, 1.9)]), roof=dict(snow=.30, front=.40, over=.28, sag=.07)); under_floor(k, w, d, base, drop, quay, 23)
        for s in (-1, 1): plank_door(k, s * .43, 0, .84, 1.88, f, 'falu', 'white', 6 + s, s, brace='z', frame=False)
        with Pile(k) as p:
            for s in (-1, 1): p.box(s * .92 - .05, s * .92 + .05, f - .06, f + .01, 0, 1.92, 'white', c=.008)
            p.box(-1.02, 1.02, f - .075, f + .01, 1.92, 2.04, 'white', c=.01); p.drift(0, f - .03, 2.035, 2.0, .10, .05, seed=2, n=16, sharp=6)
        k.window(0, 2.64, .84, .92, f - .004, 'shed', 1, spill=1.2)                                # the loft stands open
        for s in (-1, 1):
            plank_door(k, s * .43, 2.64, .42, .92, f, 'falu', 'white', 8 + s, s, 118 + 12 * s, None, False)
        with Pile(k) as p: [p.box(x - .04, x + .04, f - .05, f + .01, 2.60, 3.62, 'white', c=.006) for x in (-.46, .46)]; p.box(-.54, .54, f - .06, f + .01, 3.58, 3.68, 'white', c=.008); p.box(-.54, .54, f - .09, f + .01, 2.54, 2.62, 'white', c=.008)
        for x in (-1.58, 1.58): pane(k, x, .92, .52, .68, 2, 2, f, room='shed', lit=1); pane(k, x, -.92, .40, .34, 2, 1, f, room='dark', sill=False, cap=False, fw=.06)
        hoist(k, 'hoist1', 4.18, f, .95, 1.75, 'crate', 4); barn_lamp(k, 0, f, 2.34, .34, .85); landing(k, -1.32, 1.32, f, 1.05, rail='lr', posts=.5 - base, seed=6)
        with k.at(rz=180):                                                                   # the lane side
            for s in (-1, 1): plank_door(k, .4 + s * .40, 0, .78, 1.84, f, 'falu', 'white', 10 + s, s, frame=False)
            with Pile(k) as p: [p.box(.4 + s * .86 - .05, .4 + s * .86 + .05, f - .06, f + .01, 0, 1.88, 'white', c=.008) for s in (-1, 1)]; p.box(-.56, 1.36, f - .075, f + .01, 1.88, 2.0, 'white', c=.01); ladder(p, (-1.95, f - .10, 2.42), (-.25, f - .10, 2.46), .30, seed=2)
            pane(k, -1.35, .95, .56, .72, 2, 2, f, room='shed', lit=1); pane(k, 0, 3.05, .56, .66, 2, 2, f, room='shed', lit=1, cap=False); barn_lamp(k, .4, f, 2.36, .30, .7)

def chocolate_shop(k):
    """The ochre one, steep and neat, with a shop on the lane."""
    with stand(k, -4.62, -1.62, -41.22, -38.10, 2.5, -1.2, (.3, -.9)) as (w, d):
        f = -d / 2 - .038; warehouse(k, w, d, 2.55, 48, OCHRE, 'lap', 4, boards='fbr', doors=dict(b=[(.28, 1.15, 0, 1.9), (-1.2, .05, .6, 1.7)]), roof=dict(snow=.25, front=.32, sag=.04)); footing(k, w, d, 2.5, 33, 'f')
        for x in (-.72, .72): pane(k, x, .72, .64, 1.04, 2, 3, f, room='home', lit=1)
        pane(k, 0, 2.62, .58, .82, 2, 3, f, room='home', lit=1); barn_lamp(k, 0, f, 2.16, .32, .7)
        with Pile(k) as p:                                                                   # a flower box with spruce twigs for the winter
            for x in (-.72, .72): p.box(x - .36, x + .36, f - .26, f - .08, .40, .57, 'falu2', c=.012)
        with k.small(), Pile(k) as p:
            q = random.Random(4)
            for x in (-.72, .72): [p.beam((x + q.uniform(-.30, .30), f - .17 + q.uniform(-.05, .05), .55), (x + q.uniform(-.40, .40), f - .17 + q.uniform(-.14, .08), .55 + q.uniform(.10, .24)), .05, .025, tone('spruce', .12, q), 'leaf', k2=.2) for _ in range(22)]
        with k.at(rz=180):
            door(k, .72, .82, 1.84, f, 0, 'falu2', room='shop'); pane(k, -.55, .62, 1.14, 1.12, 3, 3, f, room='shop', lit=1); name_board(k, 'SUKLAA', 0, f - .01, 2.10, 1.65, col='#4a2f27', ink='gold'); hanging_sign(k, 1.30, f, 2.56, 'cup', .60); barn_lamp(k, -.1, f, 2.70, .28, .7); pane(k, 0, 2.95, .50, .62, 2, 2, f, room='home', lit=1, cap=False)
        chimney(k, -.5, .2, 3.1, 1.3, .44, smoke='smoke', snow=.12)

def boat_store(k):
    """Low, wide and faded; the snow has slid off one side of the roof."""
    base, drop = 2.5, .72
    with stand(k, -1.27, 2.42, -41.38, -37.70, base, 1.8, (.2, 1.1)) as (w, d):
        f, quay = -d / 2 - .034, QUAY + 39.54; warehouse(k, w, d, 2.05, 37, FADED, 'butt', 5, trim='#b9b2a6', drop=drop, quay=quay, boards='fbl', doors=dict(f=[(-1.25, .25, 0, 1.75)], b=[(-.45, .45, 0, 1.7)]), roof=dict(snow=.25, front=.34, sag=.08, col='#6a4a3e', m='metal', slid=(0, .42)))
        footing(k, w - .3, d - .35, base - .72, 43, 'f')
        for s in (-1, 1): plank_door(k, -.5 + s * .37, 0, .72, 1.72, f, '#7c4133', '#b9b2a6', 12 + s, s, brace='z', frame=False)
        with Pile(k) as p: [p.box(-.5 + s * .79 - .045, -.5 + s * .79 + .045, f - .055, f + .01, 0, 1.76, '#b9b2a6', c=.008) for s in (-1, 1)]; p.box(-1.38, .38, f - .07, f + .01, 1.76, 1.87, '#b9b2a6', c=.01); net(p, (.55, f - .02, 1.86), (1.68, f - .02, 1.74), .72, 6, '#58604f', 'orange')
        pane(k, .02, 2.18, .50, .50, 2, 2, f, room='shed', lit=1, frame='#d8d1c4', cap=False); pane(k, 1.12, .62, .54, .56, 2, 2, f, room='shed', lit=1, frame='#d8d1c4', cap=False); bracket_lantern(k, -1.52, f, 1.92); landing(k, -1.45, .45, f, .72, rail='', seed=9)
        with k.at(rz=180):
            plank_door(k, 0, 0, .86, 1.68, f, '#7c4133', '#b9b2a6', 15); pane(k, -1.15, .80, .54, .60, 2, 2, f, room='shed', lit=1, frame='#d8d1c4', cap=False)
            with Pile(k) as p: oars_leaning(p, 1.05, f + .02, 0, 9, 3)

def log_store(k):
    """A gray log storehouse on corner stones, older than all the others."""
    base = 2.78
    with stand(k, 3.16, 5.84, -40.38, -37.75, base, -2.5, (-.6, -.8)) as (w, d):
        h, pitch, T = 1.86, 35, math.tan(math.radians(35)); q = random.Random(6); paint = old_paint(base, base + 3, 6, 'driftwood', .2)
        with Pile(k) as p:
            W, D, rise = w / 2 - .01, d / 2 - .01, T * w / 2; O = [(-W, 0), (W, 0), (W, h - .1), (0, h + rise - .12), (-W, h - .1)]; p.put([(x, y, z) for y in (-D, D) for x, z in O], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (4, 9, 5, 0)], lin(GRAY) * .14, 'plain')
            for sx in (-1, 0, 1):
                for sy in (-1, 1): p.box(sx * (w / 2 - .16) - .19, sx * (w / 2 - .16) + .19, sy * (d / 2 - .16) - .19, sy * (d / 2 - .16) + .19, -.52, -.01, tone(q.choice(GRANITE), .06, q) * .8, 'stone', c=.04)
        for turn, W, D, s in ((0, w, d, 0), (180, w, d, 0), (90, d, w, 1), (-90, d, w, 1)):
            with k.at(rz=turn), Pile(k, paint) as p:
                log_wall(p, W, lambda x: h, 0, -D / 2, GRAY, s)
                if not s: cladding(p, w, lambda x: h + (w / 2 - abs(x)) * T, h, -D / 2 - .02, 'butt', '#827d76', 7 + turn)
        old_roof(k, w, d, h, pitch, over=.28, front=.46, back=.30, sag=.07, trim='#6f6a64', col='#5b554f', snow=.26, seed=6); f = -d / 2 - .085
        plank_door(k, .38, .10, .72, 1.42, f, '#77726b', '#8f8a82', 17, brace=None); pane(k, -.62, .72, .40, .42, 2, 2, f, room='shed', lit=1, frame='#a39d93', cap=False); bracket_lantern(k, -.16, f + .02, 1.72)
        with k.at(rz=180): pane(k, .2, .70, .46, .46, 2, 2, f, room='shed', lit=.4, frame='#a39d93', cap=False)
        with Pile(k) as p: p.box(.02, .78, f - .42, f - .02, -.30, -.10, tone('stone2') * .8, 'stone', c=.03)

def tall_house(k):
    """Someone lives here now: warm windows on two floors and a walkway over the water."""
    base, drop = 2.78, 1.12
    with stand(k, 6.28, 10.06, -41.72, -37.55, base, .8, (.4, -.6)) as (w, d):
        f, quay = -d / 2 - .038, QUAY + 39.635; warehouse(k, w, d, 3.02, 44, 'falu', 'batten', 7, drop=drop, quay=quay, boards='fbrl', doors=dict(f=[(.72, 1.55, 0, 1.85)], b=[(-.45, .45, 0, 1.9)]), roof=dict(snow=.28, front=.38, over=.26, sag=.05)); under_floor(k, w, d, base, drop, quay, 53)
        for x in (-1.22, -.12): pane(k, x, .66, .66, 1.02, 2, 3, f, room='home', lit=1)
        door(k, 1.13, .78, 1.82, f, 0, 'duck', step=False)
        for x in (-.78, .78): pane(k, x, 2.36, .60, .90, 2, 3, f, room='home', lit=1)
        pane(k, 0, 3.72, .44, .52, 2, 2, f, room='home', lit=1, cap=False); barn_lamp(k, 1.13, f, 2.16, .32, .65); landing(k, -1.84, 1.84, f, .92, rail='flr', seed=12)
        with k.at(rz=90): pane(k, -1.1, .70, .56, .90, 2, 3, -w / 2 - .038, lit=1); pane(k, .5, 2.0, .50, .72, 2, 2, -w / 2 - .038, lit=1, cap=False)
        with k.at(rz=180):
            door(k, 0, .84, 1.84, f, .42, 'duck'); pane(k, -1.22, .95, .62, .96, 2, 3, f, lit=1); pane(k, 1.22, .95, .62, .96, 2, 3, f, lit=1); pane(k, 0, 3.05, .60, .84, 2, 3, f, lit=1); barn_lamp(k, .0, f, 2.62, .30, .65)
        chimney(k, .5, .4, 4.0, 1.3, .48, smoke='smoke', snow=.13)

def little_store(k):
    """Past the end of the quay, lower down, on the natural bank."""
    with stand(k, 11.48, 14.26, -41.22, -38.15, 1.75, 3.0, (.7, .9)) as (w, d):
        f = -d / 2 - .036; warehouse(k, w, d, 1.95, 42, RUST, 'lap', 8, boards='frb', doors=dict(f=[(-.85, 0, 0, 1.65)]), roof=dict(snow=.25, front=.32, sag=.06)); footing(k, w, d, 1.75, 63, 'frl')
        plank_door(k, -.42, 0, .80, 1.60, f, 'falu2', 'white', 19); pane(k, .70, .72, .52, .66, 2, 2, f, room='shed', lit=1); pane(k, 0, 2.18, .44, .46, 2, 2, f, room='shed', lit=1, cap=False); bracket_lantern(k, .14, f, 1.78); landing(k, -1.0, .30, f, .80, rail='r', posts=.2 - 1.75, seed=14)
        with k.at(rz=90): pane(k, -.5, .75, .50, .62, 2, 2, -w / 2 - .036, room='shed', lit=1, cap=False)

def boathouse(k):
    """Doors down to the ice, one of them ajar, and a slip for hauling boats."""
    with stand(k, 15.52, 18.50, -41.32, -38.15, .95, -3.0, (.3, -.7)) as (w, d):
        f = -d / 2 - .034; warehouse(k, w, d, 2.0, 39, '#6b3a2f', 'butt', 9, trim='#a59d92', boards='fr', doors=dict(f=[(-1.02, 1.02, 0, 1.82)]), roof=dict(snow=.27, front=.42, sag=.08)); footing(k, w, d, .95, 73, 'frl'); k.window(0, .02, 1.96, 1.76, f - .002, 'shed', 1, spill=1.4)
        for s, turn in ((-1, 62), (1, 0)): plank_door(k, s * .50, 0, .98, 1.78, f - .012, '#6d4a3d', '#a59d92', 21 + s, s, turn, frame=False)
        with Pile(k) as p: [p.box(s * 1.06 - .05, s * 1.06 + .05, f - .06, f + .01, 0, 1.82, '#a59d92', c=.008) for s in (-1, 1)]; p.box(-1.16, 1.16, f - .075, f + .01, 1.82, 1.94, '#a59d92', c=.01)
        pane(k, 0, 2.28, .42, .40, 2, 2, f, room='shed', lit=1, frame='#c9c1b4', cap=False); bracket_lantern(k, 1.28, f, 1.72)
        with Pile(k, tidemark) as p:                                                         # the slip
            q = random.Random(9); a, b = Vector((0, f + .02, -.04)), Vector((0, f - 2.35, -1.02)); n = 13
            for s in (-.62, .62): p.beam(a + Vector((s, 0, -.04)), b + Vector((s, 0, -.04)), .12, .14, tone('driftwood', .06, q), n=3)
            for i in range(n): c = a.lerp(b, (i + .5) / n); p.beam(c - Vector((.82, 0, 0)), c + Vector((.82, 0, 0)), .11, .05, tone('driftwood', .10, q), n=2)


# ---------- down at the water ----------
def waterside(k):
    """Jetties half a meter above the water, and the ways down to them."""
    q = random.Random(41); jetty(k, -42.95, -41.35, -17.6, -10.9, .50, 1, tall={(1, -1), (3, -1)}); jetty(k, -43.6, -42.15, -10.1, -5.8, .50, 2, tall={(0, -1), (2, -1)}); jetty(k, -43.1, -41.3, -5.75, 3.0, .47, 3, tall={(1, -1), (4, -1)}); jetty(k, -45.6, -41.15, 3.80, 5.02, .50, 4, 'x', tall={(0, -1), (0, 1), (2, 1)}); jetty(k, -43.05, -41.85, 6.95, 10.0, .48, 6, tall={(1, -1)})
    with Pile(k, old_paint(.3, 3.2, 2, wear=.1)) as p:
        stairs(p, (-41.47, -10.98, 2.47), (-41.47, -13.25, .52), .80, seed=3, rail=1)
        for i in range(5): y = -10.92 + i * .145; p.box(-41.92 + q.uniform(-.02, .02), -41.0, y, y + .13, 2.43, 2.472, tone('driftwood', .09, q), n=2)
        for y in (-10.86, -10.34): p.beam((-41.02, y, 1.85), (-41.82, y, 2.36), .07, .08, tone('driftwood', .06, q) * .8, up=(0, 1, 0)); p.beam((-41.0, y, 2.38), (-41.9, y, 2.38), .07, .09, tone('driftwood', .06, q) * .8)
        railing(p, [(-41.88, -10.98, 2.47), (-41.88, -10.28, 2.47)], .82, 'driftwood', 5); p.drift(-41.35, -10.45, 2.47, .8, .34, .10, seed=3, n=11, sharp=3.5)
        ladder(p, (-41.16, 2.80, .30), (-41.10, 2.80, 3.25), .36, seed=8)
    # things left lying about, in groups
    with k.at(-41.98, -3.40, .47, rz=91): boat_on_trestles(k, Hull(3.2, 1.22, .46, sheer=.18), 'duck', 'walnut', 7, .34, ('falu2', .4))
    with Pile(k) as p:
        crate(p, -42.62, -11.55, .50, .56, .42, .30, 6, 'driftwood', 2, full='hay', snow=.05); crate(p, -42.60, -11.52, .81, .52, .40, .28, -9, '#8f7a5f', 3, snow=.07); crate(p, -42.66, -12.16, .50, .54, .40, .28, 14, 'duck', 4, snow=.08)
        rope_coil(p, -42.60, -15.95, .50, .19, 3, 2); rope_coil(p, -42.75, -.4, .47, .18, 4, 3); rope_coil(p, -45.05, 4.05, .50, .16, 3, 4)
        crate(p, -41.75, .85, .47, .60, .44, .30, 88, '#7c8a86', 7, snow=.06); crate(p, -41.72, 1.50, .47, .58, .42, .30, 97, 'driftwood', 8, full='slate', snow=.05); crate(p, -41.74, 1.18, .78, .56, .42, .28, 80, '#8f7a5f', 9, snow=.08)
        for y, x in ((-15.2, -42.98), (-13.1, -42.98), (-1.9, -43.14), (1.35, -43.14)): p.rope([(x, y, .46), (x - .06, y + .02, .30), (x - .05, y, .12)], .010, 'hay', 4); p.log((x - .06, y, .34), (x - .06, y, -.02), .075, tone('white', .05, q), n=8, m='plain', smooth=80, k2=.8)   # fenders
    with k.at(-42.45, -.95, .47): k.lathe([(0, 0), (.19, 0), (.235, .20), (.235, .36), (.20, .56), (.18, .56), (.17, .50), (0, .50)], col='oak', m='wood', n=14, smooth=40)
    with Pile(k) as p: p.drift(-42.45, -.95, .96, .34, .34, .10, n=9); [p.rope([(-42.45 + r * math.cos(a), -.95 + r * math.sin(a), .47 + z) for a in (i * math.tau / 14 for i in range(14))], .012, 'iron', 4, 'metal', round=False, closed=True) for z, r in ((.11, .218), (.45, .222))]
    # lanterns on the tall posts
    for v in ((-43.02, -13.35, 1.14), (-43.67, -5.95, 1.14), (-45.52, 5.05, 1.14), (-43.1, 8.45, 1.12)): small_lantern(k, v, .82, .62, 5.5)

def boats(k):
    """Everything that floats rocks on its own, so each boat is its own node."""
    with k.node('boat1', (-43.72, -14.35, 0), (0, 0, 88)), k.at(0, 0, -.17): rowing_boat(k, Hull(3.7, 1.38, .52, stern=.52, sheer=.22), 'pine', 'oak', 'walnut', 1)
    with k.node('boat2', (-44.45, -8.15, 0), (0, 0, 74)), k.at(0, 0, -.16): rowing_boat(k, Hull(3.3, 1.28, .50, stern=.5, sheer=.20), 'white', 'pine', 'falu2', 2, bottom=('falu2', .5))
    with k.node('boat3', (-44.15, 5.92, 0), (0, 0, 184)), k.at(0, 0, -.16): rowing_boat(k, Hull(3.4, 1.30, .50, stern=.5, sheer=.24), 'teal', 'oak', 'cream', 3)
    with k.node('boat_big', (-44.35, -.75, 0), (0, 0, 90)): harbor_boat(k)
    with Pile(k) as p:                                                                       # mooring lines
        for a, b, s in (((-43.70, -12.50, .52), (-43.0, -13.2, .92), .10), ((-43.75, -16.1, .45), (-43.0, -15.6, .55), .05), ((-44.0, -6.62, .52), (-43.66, -6.0, .95), .08), ((-45.8, 5.80, .55), (-45.5, 5.06, .95), .06), ((-44.35, 2.62, .98), (-43.13, 2.0, .80), .10), ((-44.0, -3.75, .75), (-43.13, -4.0, .95), .08)):
            a, b = Vector(a), Vector(b); p.rope([a, a.lerp(b, .5) - Vector((0, 0, s)), b], .014, 'hay', 5)

def frozen_edges(k):
    """Ice where the current is slow: a closed sheet at the head of the river, broken plates along the banks, open dark water in the middle."""
    shore = lambda y: -54.05 + .25 * math.sin(y * .8)
    def cover(x, y):
        head = smooth(10.2, 15.5, y + 1.1 * math.sin(x * .8) + .5 * math.sin(x * 2.1)); west = 1 - smooth(.5, 2.5 + .7 * math.sin(y * .55) + .4 * math.sin(y * 1.7), x - shore(y)); quay = .62 * (1 - smooth(.1, 1.0 + .5 * math.sin(y * .9), -41.7 - x)) * (1 if y < 11 else 0) * (.4 + .6 * (math.sin(y * .75 + 1) > -.2)); return float(max(head, west, quay)) if ground(x, y) < .12 else 0
    with Pile(k) as p: broken_ice(p, ice_seeds(-54.6, -50.6, -19.5, 13.5, .95, 1), cover, .34, 1); broken_ice(p, ice_seeds(-54.6, -40.6, 11.0, 24.2, 2.1, 2), cover, .50, 2, .026)
    with Pile(k) as p: broken_ice(p, ice_seeds(-43.4, -41.0, -18.6, 11.4, .55, 3), lambda x, y: cover(x, y) if y < 10.8 else 0, .30, 3)
    with k.small(), Pile(k) as p:
        for x, y, w, d, n, h in ((-53.3, 8.6, 1.5, 3.0, 30, 1.25), (-53.4, 2.3, 1.0, 1.9, 16, 1.1), (-53.5, -6.6, 1.1, 2.4, 20, 1.15), (-53.2, -12.2, 1.3, 2.2, 18, 1.2), (-52.7, 14.2, 2.4, 2.6, 34, 1.4), (-47.6, 21.3, 4.0, 1.8, 34, 1.4), (-43.4, 20.2, 1.6, 2.0, 16, 1.25)): reeds(p, x, y, w, d, n, int(y * 7), h)

# ---------- the lane behind the houses ----------
def ice_lantern(k, x, y, z, s=1., p=.55, seed=0):
    """A bucket of water left out overnight, turned over, with a candle in it."""
    q = random.Random(seed)
    with k.at(x, y, z, k=s):
        with Pile(k) as r:
            ring = lambda rr, h: [(rr * math.cos(a) * (1 + .03 * math.sin(3 * a + seed)), rr * math.sin(a), h) for a in (i * math.tau / 11 for i in range(11))]
            r.grid([ring(.165, -.03), ring(.160, .10), ring(.145, .27), ring(.115, .29), ring(.108, .16)], mix(lin('ice'), lin('candle'), .45), 'ice', 60, True, gloss=.7, glow=.38); r.grid([ring(.108, .16), ring(.03, .13)], 'candle', 'led', 60, True, glow=.8); r.log((0, 0, .12), (0, 0, .20), .035, 'paper', n=7); r.log((0, 0, .20), (0, 0, .27), .020, 'candle', n=6, k2=.2, m='led', glow=1)
        k.lamp(0, 0, .34, 3.4, 'candle', p, .09, .8)

def skis(p, x, y, z, seed=0, col='pine', h=1.62):
    """A pair of wooden skis and their poles, leaning on a wall that faces -y."""
    q = random.Random(seed)
    for i in range(2): a = Vector((x + i * .11, y - .26 - .02 * i, z)); b = Vector((x + i * .09 + q.uniform(-.03, .03), y - .06, z + h)); d = (b - a).normalized(); p.rail([a, a.lerp(b, .5), b, b + d * .12 + Vector((0, -.05, 0)), b + d * .19 + Vector((0, -.14, 0))], .072, .016, tone(col, .06, q), c=0, up=(0, -1, .1)); m = a.lerp(b, .45); p.box(m.x - .045, m.x + .045, m.y - .055, m.y - .012, m.z - .05, m.z + .05, 'falu2', 'cloth')
    for i in range(2): a = Vector((x + .30 + i * .10, y - .24, z)); b = Vector((x + .26 + i * .13, y - .04, z + 1.22)); p.log(a, b, .011, tone('hay', .06, q), n=5); c = a.lerp(b, .09); p.rope([c + Vector((.055 * math.cos(t), .055 * math.sin(t), 0)) for t in (j * math.tau / 8 for j in range(8))], .006, 'walnut', 4, round=False, closed=True)

def oat_sheaf(k, x, y, z, h=2.2):
    """A sheaf of oats on a pole, put out for the birds at Christmas, and two bullfinches who found it."""
    q = random.Random(12)
    with Pile(k) as p: p.log((x, y, z - .2), (x + .03, y, z + h), .030, tone('driftwood', .05, q), n=7, segs=2); p.drift(x + .03, y, z + h + .30, .16, .16, .08, n=8)
    with k.small(), Pile(k) as p:
        for i in range(64):
            a, r = q.uniform(0, 6.28), .05 * math.sqrt(q.random()); o = Vector((math.cos(a), math.sin(a), 0)); c = Vector((x + .03, y, z + h - .12)); t = c + o * (.10 + q.uniform(0, .17)) + Vector((0, 0, .30 + q.uniform(-.05, .14))); p.beam(c + o * r - Vector((0, 0, .26)), c + o * r, .010, .010, tone('hay', .10, q), caps=(0, 0)); p.beam(c + o * r, t, .010, .010, tone('hay', .10, q), caps=(0, 0)); p.beam(t, t + o * .05 + Vector((0, 0, -.03)), .028, .020, tone('hay', .10, q) * .9, caps=(1, 1), k2=.3)
        for i in range(2): p.rope([(x + .03 + .062 * math.cos(a), y + .062 * math.sin(a), z + h - .13 + i * .02) for a in (j * math.tau / 9 for j in range(9))], .010, 'falu', 4, round=False, closed=True)
    for dx, dz, s in ((.17, .20, 1), (-.20, .27, -1)): bullfinch(k, x + dx, y - .05, z + h + dz, s)

def bullfinch(k, x, y, z, way=1):
    """Punatulkku: a round red breast, a black cap, a gray back. It looks toward +x (way=1) or -x."""
    with k.small(), k.at(x, y, z, k=1.25):
        k.ball(.052, (0, 0, .05), (0, -way * 35, 0), (1.18, .92, 1), 'red', n=2); k.ball(.050, (-way * .014, 0, .062), (0, -way * 35, 0), (1.2, .96, .9), 'slate', n=2); k.ball(.033, (way * .038, 0, .100), col='black', n=2); k.cyl(.010, .022, (way * .066, 0, .098), (0, way * 90, 0), 'char', r2=.002, n=5, b=0)
        with Pile(k) as p: p.beam((-way * .045, 0, .045), (-way * .125, 0, .012), .028, .010, 'black', k2=.8)

def cat(k, x, y, z, rz=0, col='#5f5a58', white=True):
    """A cat that sits and looks along +x, its tail around its feet."""
    with k.at(x, y, z, rz=rz), k.small():
        k.skin([(-.05, 0, .055), (-.02, 0, .13), (.025, 0, .205), (.05, 0, .27)], [(0, 1), (1, 2), (2, 3)], [.085, .078, .058, .045], col, m='cloth'); k.ball(.055, (.068, 0, .298), k=(1, 1.02, .90), col=col, n=2, m='cloth')
        with Pile(k) as p:
            for s in (-1, 1): p.put([(.065, s * .044, .330), (.062, s * .010, .345), (.045, s * .034, .335), (.058, s * .040, .390)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)] if s > 0 else [(1, 0, 3), (2, 1, 3), (0, 2, 3)], col, 'cloth'); p.log((.045, s * .028, .16), (.058, s * .030, .012), .019, col, 'white' if white else col, 'cloth', 7); p.drift(.072, s * .030, 0, .055, .040, .024, n=7, col='white' if white else col, m='cloth', thin=True)
            p.rope([(-.12, .02, .03), (-.10, -.09, .022), (.0, -.115, .022), (.09, -.07, .022)], [.020, .022, .021, .019, .018, .017, .016, .014, .012, .011, .010, .009, .008][:4], col, 6, 'cloth', round=False)
            if white: p.drift(.075, 0, .15, .05, .06, .075, n=8, col='white', m='cloth')

def lane(k):
    """The back doors: snow shovelled to the walls, benches, kicksleds, milk churns, lamp posts and lights across the street."""
    g = lambda x, y: float(ground(x, y)); q = random.Random(17)
    for x, y, h in ((-38.35, -18.0, 2.9), (-37.72, -5.25, 3.0), (-37.70, 2.78, 3.0), (-36.75, 10.65, 3.0)):
        with k.at(x, y, g(x, y) - .02): lamppost(k, h, p=.95, r=8, snow=True)
    with Pile(k) as p:
        for path, w, h, s in ((((-37.62, -15.95), (-37.60, -15.6)), .40, .22, 1), (((-37.66, -14.15), (-37.68, -13.5), (-37.46, -13.0), (-37.42, -12.45)), .55, .42, 2), (((-37.42, -11.35), (-37.45, -10.75), (-37.46, -9.9), (-37.40, -9.35)), .52, .46, 3), (((-37.44, -7.15), (-37.45, -6.5), (-37.5, -5.9)), .46, .34, 4), (((-37.62, -4.15), (-37.60, -3.75)), .40, .24, 5), (((-37.60, -1.75), (-37.5, -1.35), (-37.43, -.8), (-37.42, -.1)), .50, .44, 6), (((-37.42, 1.15), (-37.43, 1.8), (-37.45, 2.3)), .46, .38, 7), (((-37.42, 3.3), (-37.46, 4.2), (-37.42, 5.3), (-37.30, 6.2), (-37.22, 7.2)), .58, .50, 8), (((-37.05, 9.0), (-36.85, 9.8), (-37.0, 10.5), (-37.8, 11.1)), .75, .52, 9), (((-39.6, -18.45), (-38.9, -18.35)), .5, .28, 10)): p.bank(path, w, h, s, g)
    # the cafe
    ice_lantern(k, -37.60, -16.95, g(-37.6, -16.95), .95, seed=1)
    with k.at(-37.62, -4.62, g(-37.62, -4.62), rz=93): kicksled(k, 'falu', 1, 'mustard')
    with k.at(-37.02, 8.42, g(-37.02, 8.42), rz=84): kicksled(k, 'teal', 2)
    for x, y, s in ((-37.68, -5.62, 1.0), (-37.86, -5.45, .92), (-37.62, -.02, 1.0)): milk_churn(k, x, y, g(x, y) - .01, s)
    for a, b, sag, n in (((-37.56, -6.35, 5.45), (-33.93, -5.25, 5.38), .36, 10), ((-38.02, -3.05, 6.05), (-33.98, -2.35, 5.85), .55, 11), ((-37.64, .60, 5.55), (-33.98, -.85, 5.75), .45, 11), ((-37.48, 7.55, 5.95), (-33.30, 4.05, 5.75), .55, 13)): string_lights(k, a, b, sag, n, every=5, p=.08)

SPRUCES = [(-37.3, 15.6), (-36.9, 18.9), (-38.6, 21.6), (-64.9, 14.6), (-69.0, 12.9), (-70.4, 5.8), (-66.4, 21.0)]
BIRCHES = [(-38.9, 19.9), (-56.6, 13.4), (-65.6, 4.6), (-68.8, -12.6), (-57.4, -15.6), (-39.2, -26.4)]
BARE = [(-36.1, 11.7), (-56.3, 19.5), (-66.7, -17.2)]
def trees(k):
    """Places for the trees, which are made elsewhere."""
    for name, spots in (('tree_spruce', SPRUCES), ('tree_birch', BIRCHES), ('tree_bare', BARE)):
        for i, (x, y) in enumerate(spots): k.spot(name, x, y, float(ground(x, y)) - .03, i * 73 % 360)

HOUSES = (cafe, net_shed, great_store, chocolate_shop, boat_store, log_store, tall_house, little_store, boathouse)
if __name__ == '__main__':
    k = Kit('river')
    for draw in (quay_wall, alley_steps, *HOUSES, waterside, boats, frozen_edges, lane, trees): draw(k)
    k.save()
