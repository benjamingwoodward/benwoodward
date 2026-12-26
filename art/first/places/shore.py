"""Old timber, rough stone, snow, ice and boats: what the waterfront is built from. River, bridge and west bank share it.

Everything is made for a painter, who covers each face with brush strokes that follow it. So a wall is one face, a board is one long
face, colors are clear and flat, edges are not rounded, and sides that nobody can see are left out.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from parts import *
from island import from_road, ground, mix, road_at, smooth

RED, DEEP, WARM, FADED, OLD = '#a23a28', '#872b22', '#b4462f', '#b95a41', '#7b3029'           # the falu reds, each house has its own
TAR, OCHRE, SILVER, TRIM, WORN = '#2f2b34', '#d9993a', '#98a0ab', '#f6f0e4', '#dccfb8'
TIMBER, POST, RAFTER = '#b48a5c', '#4b3b3d', '#4a3730'                                         # planks, posts, and boarding seen from below
STONE, WET, ROCKS = '#7a829c', '#38415a', ('#a98c93', '#98a3b8', '#5e6883', '#bda79c', '#8890a6')
# What stands in a lit window follows from one number between 0 and 1, see paintWindows in src/world/look/windows.js. Homes have curtains, sheds do not, and candles stand in about every second window of both.
# Shops and open gates are plain, so that one sees the goods and the light. No plants anywhere, from across the river they look like dark spots.
CURTAINS, SILL = lambda n: n * 13 % 1 > .25, lambda n: 'candles' if n * 57 % 1 < .42 else 'plant' if n * 57 % 1 < .75 else None
HOME, SHED, PLAIN = ([n for n in (i / 1000 for i in range(40, 960)) if CURTAINS(n) == curtains and SILL(n) in on_it] for curtains, on_it in ((True, ('candles', None)), (False, ('candles', None)), (False, (None,))))

def g(x, y): return float(ground(x, y))

def seen_from(x, y): return np.maximum(ground(x, y), -.25)                                     # for peel(): nobody looks deeper into the water than a hand

def tone(color, j=.05, q=rng):
    """A color, a little lighter or darker and warmer or colder every time, so that neighbors stay separate."""
    c = lin(color) if isinstance(color, str) else np.asarray(color, float); s, t = q.uniform(-j, j) * 2, q.uniform(-j, j) * .5; return np.clip(c * (1 + s) * [1 + t, 1, 1 - t], 0, 1)


# ---------- shapes ----------
class Shapes:
    """Collects faces and hands them to the kit in one go. Corners run counterclockwise seen from outside."""
    def __init__(self, k): self.k, self.groups = k, {}
    def __enter__(self): return self
    def __exit__(self, *error): error[0] or self.draw()

    def put(self, corners, faces, col, m='wood', smooth=35, gloss=0, glow=0):
        """col: a color, or one per face."""
        V, F, C = self.groups.setdefault((m, smooth, gloss, glow), ([], [], [])); n = len(V); V += [tuple(v) for v in corners]; F += [tuple(n + i for i in f) for f in faces]
        C += [lin(c) if isinstance(c, str) else c for c in (col if isinstance(col, list) else [col] * len(faces))]

    def draw(self):
        for (m, smooth_, gloss, glow), (V, F, C) in self.groups.items():
            colors = np.repeat(np.array(C), [3 * (len(f) - 2) for f in F], axis=0); self.k.mesh(V, F, m=m, smooth=smooth_, gloss=gloss, glow=glow, keep=True, grad=lambda P, _: colors)
        self.groups = {}

    def grid(self, rows, col, m='snow', smooth=180, wrap=False, **kw):
        """A sheet through rows of points: points run to the right, rows run up."""
        n = len(rows[0]); J = range(n if wrap else n - 1)
        self.put([p for r in rows for p in r], [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rows) - 1) for j in J], col, m, smooth, **kw)

    def flat(self, outline, at, col, m='boards', holes=(), step=.85, **kw):
        """One flat face. outline: a convex shape of (u, v) points, counterclockwise. at(u, v) puts a point in space. holes: (u0, u1, v0, v1).
        It is cut into cells so that light can vary along it, but all cells share their corners."""
        def lines(i):
            a, b = min(p[i] for p in outline), max(p[i] for p in outline); L = sorted({a, b, *(min(max(h[2 * i + e], a), b) for h in holes for e in (0, 1))}); out = []
            for s, e in zip(L, L[1:]): n = max(1, math.ceil((e - s) / step - .2)); out += [s + (e - s) * j / n for j in range(n)]
            return out + [b]
        U, W, index, V, F = lines(0), lines(1), {}, [], []
        for u0, u1 in zip(U, U[1:]):
            for w0, w1 in zip(W, W[1:]):
                cu, cw = (u0 + u1) / 2, (w0 + w1) / 2; cell = [(u0, w0), (u1, w0), (u1, w1), (u0, w1)]
                if any(h[0] < cu < h[1] and h[2] < cw < h[3] for h in holes): continue
                for a, b in zip(outline, outline[1:] + outline[:1]):                             # cut the cell along each side of the outline
                    side = lambda p: (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); out = []
                    for p, r in zip(cell, cell[1:] + cell[:1]):
                        s, t = side(p), side(r)
                        if s >= -1e-9: out.append(p)
                        if s * t < -1e-12: f = s / (s - t); out.append((p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f))
                    cell = out
                    if len(cell) < 3: break
                cell = [p for p, r in zip(cell, cell[1:] + cell[:1]) if math.hypot(p[0] - r[0], p[1] - r[1]) > 1e-5]
                if len(cell) > 2: f = tuple(index.setdefault((round(u, 4), round(w, 4)), len(index)) for u, w in cell); F += [f]
        self.put([at(u, w) for u, w in index], F, col, m, **kw)

    def board(self, a, b, w, t, out, col, m='wood', ends=(1, 1), edges='lr', **kw):
        """A board from a to b, w wide and t thick, whose face looks along `out`. edges: l and r for its left and right side, seen with b on top, b for its back."""
        a, b, n = Vector(a), Vector(b), Vector(out); d = (b - a).normalized(); n = (n - d * n.dot(d)).normalized(); s = d.cross(n) * w / 2
        k = max(1, round((b - a).length / 1.5)); P = [a.lerp(b, i / k) for i in range(k + 1)]; f = n * t
        V = [v for p in P for v in (p - s, p - s + f, p + s + f, p + s)]; F = []
        for i in range(k):
            j = 4 * i
            F += [(j + 1, j + 2, j + 6, j + 5)] + ([(j, j + 1, j + 5, j + 4)] if 'l' in edges else []) + ([(j + 2, j + 3, j + 7, j + 6)] if 'r' in edges else []) + ([(j + 3, j, j + 4, j + 7)] if 'b' in edges else [])
        if ends[0]: F.append((0, 3, 2, 1))
        if ends[1]: j = 4 * k; F.append((j + 3, j, j + 1, j + 2))
        self.put(V, F, col, m, **kw)

    def box(self, x0, x1, y0, y1, z0, z1, col, m='wood', skip='u', **kw):
        """skip: sides nobody can see (f front, b back, l left, r right, t top, u underside)."""
        V = [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
        F = dict(f=(0, 1, 5, 4), r=(1, 2, 6, 5), b=(2, 3, 7, 6), l=(3, 0, 4, 7), t=(4, 5, 6, 7), u=(3, 2, 1, 0))
        self.put(V, [f for s, f in F.items() if s not in skip], col, m, **kw)

    def log(self, a, b, r, col, end=None, m='wood', n=6, segs=1, k2=1., caps=(0, 1), **kw):
        """A post, pole or roller. k2 makes the far end thinner. end: the color of the cut wood."""
        a, b = Vector(a), Vector(b); _, s, u = frame(a, b)
        V = [a.lerp(b, i / segs) + (s * math.cos(q) + u * math.sin(q)) * r * (1 + (k2 - 1) * i / segs) for i in range(segs + 1) for q in ((j + .5) * math.tau / n for j in range(n))]
        F = [(i * n + (j + 1) % n, i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n) for i in range(segs) for j in range(n)]; C = [col] * len(F)
        for e, f in ((0, tuple(range(n))), (1, tuple(range(segs * n, segs * n + n))[::-1])):
            if caps[e]: F.append(f); C.append(col if end is None else end)
        self.put(V, F, C, m, 35, **kw)

    def beam(self, a, b, w, h, col, m='wood', caps=(1, 1), **kw):
        """A squared timber that can lie at any angle."""
        a, b = Vector(a), Vector(b); _, s, u = frame(a, b); V = [p + s * x * w / 2 + u * y * h / 2 for p in (a, b) for x, y in ((1, -1), (1, 1), (-1, 1), (-1, -1))]
        self.put(V, [(j, j + 4, (j + 1) % 4 + 4, (j + 1) % 4) for j in range(4)] + ([(0, 1, 2, 3)] if caps[0] else []) + ([(7, 6, 5, 4)] if caps[1] else []), col, m, **kw)

    def rope(self, points, r, col='hay', n=3, m='cloth', curve=2, closed=False, up=(0, 0, 1), **kw):
        """A thin line through points. r may be a list. curve: how finely it is rounded (0 not at all). up: across the plane of a ring that stands upright."""
        P = [Vector(p) for p in points]; P = ease(P, closed, curve) if curve and len(P) > 2 else P; e = len(P); rows = []
        for i, p in enumerate(P):
            a, b = (P[i - 1], P[(i + 1) % e]) if closed else (P[max(i - 1, 0)], P[min(i + 1, e - 1)]); _, s, u = frame(a, b, up)
            rows.append([p + (s * math.cos(q) - u * math.sin(q)) * (r[i] if isinstance(r, (list, tuple)) else r) for q in (j * math.tau / n for j in range(n))])
        self.grid(rows + rows[:1] if closed else rows, col, m, 50, True, **kw)

    def rail(self, points, w, h, col, m='wood', sides='tlru', up=(0, 0, 1), **kw):
        """A squared strip that follows points: handrails, gunwales, runners, arches."""
        P = [Vector(p) for p in points]; R = {'t': ((-1, 1), (1, 1)), 'l': ((-1, -1), (-1, 1)), 'u': ((1, -1), (-1, -1)), 'r': ((1, 1), (1, -1))}
        F = [frame(P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)], up) for i in range(len(P))]; at = lambda i, c: P[i] + F[i][1] * c[0] * w / 2 + F[i][2] * c[1] * h / 2
        for s in sides: self.grid([[at(i, c) for c in R[s]] for i in range(len(P))], col, m, 35, **kw)
        for i, order in ((0, 1), (-1, -1)): self.put([at(i % len(P), c) for c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)[::order]], col, m, **kw)

    # snow and ice
    def drift(self, x, y, z, w, d, t, rz=0, seed=0, n=10, sharp=2.6, on=None, col='snow', m='snow', thin=False):
        """A soft heap or cushion. sharp: 2 is an oval, 5 almost a rectangle. on(x, y): the ground it lies on. thin: hardly any height."""
        q = random.Random(seed); p1, p2, p3 = (q.uniform(0, 6.3) for _ in range(3)); cr, sr = math.cos(math.radians(rz)), math.sin(math.radians(rz)); rows = []
        def at(px, py, h): X, Y = x + px * cr - py * sr, y + px * sr + py * cr; return (X, Y, (on(X, Y) if on else 0) + z + h)
        # what lies on a thing has a wider level top and a narrow round edge: broad strokes lie flat on the top, on the edge they would stick out
        for f, h in ((1., -.05 if on else 0.), (.72, .9)) if thin else ((1., -.06 if on else 0.), (.93, .55), (.62 if on else .76, .93)):
            row = []
            for i in range(n):
                a = i * math.tau / n; c, s = math.cos(a), math.sin(a)
                r = f * (abs(c) ** sharp + abs(s) ** sharp) ** (-1 / sharp) * (1 + .16 * (.5 * math.sin(2 * a + p1) + .5 * math.sin(3 * a + p2)) * (1 if sharp < 3.5 else .35))
                row.append(at(c * r * w / 2, s * r * d / 2, t * h * (1 + .16 * math.sin(a + p3) if h > 0 else 1)))
            rows.append(row)
        self.grid(rows, col, m, wrap=True); self.put(rows[-1] + [at(0, 0, t)], [(i, (i + 1) % n, n) for i in range(n)], col, m, 180)

    def ridge(self, points, w, h, seed=0):
        """Snow that lies along a rail, a branch or a gutter."""
        q = random.Random(seed); P = [Vector(v) for v in points]; rows = []
        for i, c in enumerate(P):
            _, s, _ = frame(P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)]); e = .45 if i in (0, len(P) - 1) else q.uniform(.8, 1.2)
            rows.append([c + s * x * w * (.75 + .25 * min(e, 1)) + Vector((0, 0, z * h * e)) for x, z in ((-.5, 0), (-.36, .85), (.36, .85), (.5, 0))])
        self.grid(rows, 'snow'); self.put(rows[0], [(3, 2, 1, 0)], 'snow', 'snow', 180); self.put(rows[-1], [(0, 1, 2, 3)], 'snow', 'snow', 180)

    def bank(self, path, w, h, seed=0, on=None, wall=False, col='snow', glow=0):
        """A shovelled ridge of snow along a path of (x, y) or (x, y, z). on(x, y): height of the ground. wall: the path is the foot of a wall on its left, and the snow only lies on the right."""
        q = random.Random(seed); P = [Vector((*p, 0)) if len(p) == 2 else Vector(p) for p in path]; P = ease(P, k=5) if len(P) > 2 else P; S = [0.]; a1, a2 = q.uniform(0, 6), q.uniform(0, 6)
        for a, b in zip(P, P[1:]): S.append(S[-1] + (b - a).length)
        n = max(3, round(S[-1] / .55)); rows = []; blunt = min(.12, S[-1] / 8)                    # the ends are steep, so that only they stand in the dark ground
        across = ((0, -.10), (0, 1.), (.20, .92), (.48, .50), (.72, -.10)) if wall else ((-.5, -.10), (-.34, .62), (0, 1.), (.34, .62), (.5, -.10))
        for s in [0, blunt] + [S[-1] * i / n for i in range(1, n)] + [S[-1] - blunt, S[-1]]:
            j = max(min(sum(v <= s for v in S) - 1, len(P) - 2), 0); c = P[j].lerp(P[j + 1], (s - S[j]) / (S[j + 1] - S[j] + 1e-9))
            d = (P[j + 1] - P[j]).normalized(); side = Vector((d.y, -d.x, 0)); e = min(1, max(0, min(s, S[-1] - s)) / (2 * S[-1] / n)) ** .45
            hh, ww = h * e * (1 + .28 * math.sin(s * 2.4 + a1) + .12 * math.sin(s * 5.7 + a2)), w * (.4 + .6 * e) * (1 + .16 * math.sin(s * 1.7 + a2)); row = []
            for u, v in across: p = c + side * u * ww; row.append((p.x, p.y, (on(p.x, p.y) if on else c.z) + max(hh * v, -.06)))
            rows.append(row)
        self.grid(rows, col, 'snow', glow=glow)

    def icicles(self, a, b, per=4., long=.45, seed=0):
        """A fringe of ice between two points, in clusters of long and short."""
        q = random.Random(seed); a, b = Vector(a), Vector(b); L = (b - a).length; n = int(L * per); p1, p2 = q.uniform(0, 6), q.uniform(0, 6)
        for i in range(n):
            s = (i + q.uniform(.15, .85)) / n; c = .5 + .5 * math.sin(s * L * 2.1 + p1) * math.sin(s * L * .8 + p2); l = long * (.25 + .75 * c * q.uniform(.4, 1))
            o = a.lerp(b, s); r = .016 + .022 * l / .45; w = q.uniform(0, 2)
            if q.random() < .30 + .70 * c:
                top = [o + Vector((r * math.cos(w + j * 2.0944), r * math.sin(w + j * 2.0944), 0)) for j in range(3)]; tip = o + Vector((q.uniform(-.02, .02), q.uniform(-.02, .02), -l))
                self.put(top + [tip], [(1, 0, 3), (2, 1, 3), (0, 2, 3)], 'ice', 'ice', 180, gloss=.6)

def frame(a, b, up=(0, 0, 1)):
    """Three directions for a long piece from a to b: along it, to its right, upward."""
    t = (Vector(b) - Vector(a)).normalized(); s = t.cross(Vector(up)); s = s if s.length > 1e-3 else t.cross(Vector((1, 0, 0))); s.normalize(); return t, s, s.cross(t)


# ---------- houses ----------
def walls(k, w, d, h, pitch, col, doors={}, drop=0., quay=0., low=0.):
    """Four plain walls under a gable roof, the front gable facing -y and the floor at z = 0. doors: openings per side, as (x0, x1, z0, z1), measured as one stands in front of that side.
    drop: how far the front goes on below the floor, out over the water, back to the quay wall at y = quay. low: how far the other walls go below the floor."""
    rise = math.tan(math.radians(pitch)) * w / 2; foot = 0 if drop else -low
    gable_ = lambda z: [(-w / 2, z), (w / 2, z), (w / 2, h), (0, h + rise), (-w / 2, h)]; side = [(-d / 2, foot), (d / 2, foot), (d / 2, h), (-d / 2, h)]
    with Shapes(k) as p:
        for s, shape, at in (('f', gable_(-drop), lambda u, v: (u, -d / 2, v)), ('b', gable_(-low), lambda u, v: (-u, d / 2, v)),
                             ('r', side, lambda u, v: (w / 2, u, v)), ('l', side, lambda u, v: (-w / 2, -u, v))):
            p.flat(shape, at, tone(col, .03), 'boards', doors.get(s, ()))
        if drop:                                                                               # the short side walls that hang over the water
            e = quay + d / 2; p.flat([(0, -drop), (e, -drop), (e, 0), (0, 0)], lambda u, v: (w / 2, -d / 2 + u, v), tone(col, .03), 'boards')
            p.flat([(-e, -drop), (0, -drop), (0, 0), (-e, 0)], lambda u, v: (-w / 2, -d / 2 - u, v), tone(col, .03), 'boards')
            p.box(-w / 2, w / 2, -d / 2, quay, -drop, -drop + .02, RAFTER, skip='fblrt')

def corner_boards(k, w, d, h, col=TRIM, front=0., back=0.):
    """Boards on the corners of the walls. front, back: height of their lower ends."""
    with Shapes(k) as p:
        for sx in (-1, 1):
            for sy, z in ((-1, front), (1, back)):
                X, Y = sx * w / 2, sy * d / 2
                p.board((X - sx * .03, Y, z), (X - sx * .03, Y, h), .15, .045, (0, sy, 0), tone(col, .03), ends=(0, 0))
                p.board((X, Y - sy * .075, z), (X, Y - sy * .075, h), .15, .045, (sx, 0, 0), tone(col, .03), ends=(0, 0))

def roof(k, w, d, h, pitch, over=.34, front=.46, back=.32, snow=.28, sag=.06, trim=TRIM, seed=0, bare=(0., 0.)):
    """A gable roof (ridge along y) under a thick blanket of snow that bulges over the edges. bare: how much of the left and right slope is free of snow again. Returns the height of its underside at (x, y)."""
    q = random.Random(seed); T, X, y0, y1, th = math.tan(math.radians(pitch)), w / 2 + over, -d / 2 - front, d / 2 + back, .08; c = math.cos(math.radians(pitch))
    n = max(2, round((y1 - y0) / 1.1)); Y = [y0 + (y1 - y0) * i / n for i in range(n + 1)]
    dip = lambda y: sag * math.sin(math.pi * min(max((y - y0) / (y1 - y0), 0), 1)); under = lambda x, y: h + (w / 2 - abs(x)) * T - dip(y) * (1 - .5 * abs(x) / X); top = lambda x, y: under(x, y) + th / c
    with Shapes(k) as p:
        for s in (-1, 1):
            order = (lambda r: r) if s > 0 else (lambda r: r[::-1])
            p.grid([[(x, y, under(x, y)) for x in order([s * (w / 2 - .05), s * X])] for y in Y[::-1]], RAFTER, 'boards', 35)                       # boarding seen from below, at the eaves and at both gables
            for a, b in ((y0, -d / 2 + .05), (d / 2 - .05, y1)): p.grid([[(x, y, under(x, y)) for x in order([0, s * w / 4, s * (w / 2 - .05)])] for y in (b, a)], RAFTER, 'boards', 35)
            p.board((s * X, y0, under(X, y0) + .02), (s * X, y1, under(X, y1) + .02), .14, .03, (s, 0, 0), tone(trim, .04, q), edges='lrb')                      # along the eaves
            for y, f in ((y0, -1), (y1, 1)): p.board((-s * .02, y, under(0, y) - .02), (s * (X + .05), y, under(X, y) - .02 - .05 * T), .21, .05, (0, f, 0), tone(trim, .04, q), edges='lrb')
            for i in range(m := max(2, round(d / .8))):
                y = -d / 2 + d * (i + .5) / m
                p.board((s * (w / 2), y, under(w / 2, y) - .07), (s * (X - .02), y, under(X - .02, y) - .07), .08, .10, (0, 0, -1), tone(RAFTER, .06, q) * 1.5, ends=(0, 1), edges='lrb')
            b = bare[s > 0]
            if b:
                p.grid([[(s * X * u, y, top(X * u, y)) for u in order([1 - b - .15, 1 - b / 2, 1])] for y in Y], '#7a4a3e', 'metal', 35)
                [p.board((s * X * (1 - b - .12), y, top(X * (1 - b - .12), y)), (s * X, y, top(X, y)), .035, .04, (s * T, 0, 1), tone('#7a4a3e', .05, q) * .8) for y in np.linspace(y0 + .1, y1 - .1, max(3, round((y1 - y0) / .55)))]
        snow_blanket(p, X, y0, y1, top, snow, c, seed, [1 - v for v in bare])
    with Shapes(k) as p:
        for i, s in enumerate((-1, 1)):
            e = X + (.10 if not bare[i] else .0)
            p.icicles((s * e, y0 + .1, under(X, y0) - .02), (s * e, y1 - .1, under(X, y1) - .02), 4, .55 if not bare[i] else .30, seed + s)
    return under

def snow_blanket(p, X, y0, y1, top, t, c, seed=0, reach=(1., 1.)):
    """Snow over two slopes. top(x, y) is the roof under it, X half its width, c the cosine of its pitch."""
    q = random.Random(seed + 77); ph = [q.uniform(0, 6.3) for _ in range(6)]; t *= 1.3; n = max(2, round((y1 - y0 - .5) / .7))
    wave = lambda y, i: .5 + .5 * math.sin(2.3 * y + ph[i]) * math.cos(.9 * y + ph[i + 1])
    ends = [(-.02, 0.), (-.13, .30), (-.15, .66), (.0, .95)]
    Y = [(y0 + a, e) for a, e in ends] + [(y0 + .25 + (y1 - y0 - .5) * i / n, 1.) for i in range(n + 1)] + [(y1 - a, e) for a, e in ends[::-1]]; rows = []
    for y, e in Y:
        v = min(max(y, y0), y1); depth = t * (1 + .16 * math.sin(1.7 * v + ph[4])); row = []
        for s, R in ((-1, reach[0]), (1, reach[1])):
            E = X * R; f = min(1, e * 2.5) * (R > .99); o = .02 + (.08 + .15 * wave(v, 0 if s < 0 else 2)) * f; z = top(E, v); h = depth / c * e
            half = [(0, y, top(0, v) + h * .80), (s * .17, y, top(.17, v) + h * .90)] + [(s * E * u, y, top(E * u, v) + h * (.96 + .10 * u)) for u in (.45, .75)]
            half += [(s * (E + .02), y, z + h * .92), (s * (E + o), y, z + h * .50 - .03 * f), (s * (E + o - .01), y, z + h * .04 - .08 * f), (s * (E - .03), y, z - .05 * f)]
            row += half[::-1] if s < 0 else half[1:]
        rows.append(row)
    p.grid(rows, 'snow')

def glass(k, x, z, w, h, y, room='home', spill=1):
    """A pane with light behind it, its bottom at z. In a shed, what is wider than .85 is a gate."""
    inside = HOME if room == 'home' else PLAIN if room == 'shop' or w > .85 else SHED; k.window(x, z, w, h, y, room, 1, random.Random(str(k.point(x, y, z))).choice(inside), spill)

def pane(k, x, z, w=.6, h=.9, nx=2, nz=2, y=0., room='home', trim=TRIM, cap=True, snow=True, sill=True, fw=.10):
    """A window in a wall that faces -y: the glass, a bold frame, bars, and snow on its ledges. The bottom of the glass is at z."""
    q = random.Random(int(x * 90) + int(z * 70)); e = w / 2 + fw; glass(k, x, z, w, h, y - .015, room)
    with Shapes(k) as p:
        for s in (-1, 1): p.board((x + s * (w + fw) / 2, y, z - .01), (x + s * (w + fw) / 2, y, z + h + .01), fw, .05, (0, -1, 0), tone(trim, .03, q), ends=(0, 0))
        p.board((x - e, y, z - fw / 2), (x + e, y, z - fw / 2), fw, .055, (0, -1, 0), tone(trim, .03, q))
        p.board((x - e - .03, y, z + h + fw / 2), (x + e + .03, y, z + h + fw / 2), fw, .06, (0, -1, 0), tone(trim, .03, q))
        for i in range(1, nx): u = x - w / 2 + w * i / nx; p.board((u, y - .02, z), (u, y - .02, z + h), .042, .02, (0, -1, 0), tone(trim, .02, q), ends=(0, 0), edges='')
        for i in range(1, nz): v = z + h * i / nz; p.board((x - w / 2, y - .018, v), (x + w / 2, y - .018, v), .042, .02, (0, -1, 0), tone(trim, .02, q), ends=(0, 0), edges='')
        if sill: p.box(x - e - .05, x + e + .05, y - .15, y, z - fw - .05, z - fw, tone(trim, .03, q), skip='b')
        if cap: p.box(x - e - .08, x + e + .08, y - .13, y, z + h + fw, z + h + fw + .05, tone(trim, .03, q), skip='b')
        for on, zz, d in ((snow and sill, z - fw, .13), (snow and cap, z + h + fw + .05, .115)):
            if on: p.ridge([(x + (e + .02) * u, y - d / 2 + .012, zz) for u in (-1, -.35, .35, 1)], d, .075, q.randrange(99))

def plank_door(k, x, z, w, h, y, col=DEEP, trim=TRIM, hinge=-1, turn=0, brace=True, posts=True, seed=0):
    """A door of upright planks with a Z of boards on it. hinge: -1 left, 1 right. turn: how far it stands open."""
    q = random.Random(seed)
    if posts:
        with Shapes(k) as p:
            for s in (-1, 1): p.board((x + s * (w / 2 + .055), y, z), (x + s * (w / 2 + .055), y, z + h), .11, .07, (0, -1, 0), tone(trim, .03, q), ends=(0, 0))
            p.board((x - w / 2 - .15, y, z + h + .06), (x + w / 2 + .15, y, z + h + .06), .12, .085, (0, -1, 0), tone(trim, .03, q))
    if not turn:
        with Shapes(k) as p:
            p.put([(x - w / 2 - .02, y + .02, z), (x + w / 2 + .02, y + .02, z), (x + w / 2 + .02, y + .02, z + h + .02), (x - w / 2 - .02, y + .02, z + h + .02)], [(0, 1, 2, 3)], tone(col, .02, q) * .25)
    with k.at(x + hinge * w / 2, y - .02, z, rz=hinge * turn), Shapes(k) as p:
        a, b = sorted((0, -hinge * w)); p.box(a + .01, b - .01, -.03, .01, .02, h, tone(col, .04, q), 'boards', skip='' if turn else 'blrtu'); f = (0, -1, 0)
        if brace:
            lo, hi = h * .13, h * .86; [p.board((a + .04, -.03, v), (b - .04, -.03, v), .11, .035, f, tone(trim, .04, q)) for v in (lo, hi)]
            u0, u1 = (a + .12, b - .12) if hinge < 0 else (b - .12, a + .12)
            p.board((u0, -.03, lo + .06), (u1, -.03, hi - .06), .10, .03, f, tone(trim, .04, q), ends=(0, 0))
        else: [p.board((a + .02, -.03, h * v), (b - .02, -.03, h * v), .06, .02, f, 'char', 'metal') for v in (.15, .84)]
        u = -hinge * (w - .10); p.board((u, -.03, h * .43), (u, -.03, h * .55), .05, .04, f, 'char', 'metal')

def house_door(k, x, w, h, y, z=0., col='teal', room='home', step=.16, seed=0):
    """A painted door with a pane in its upper half."""
    q = random.Random(seed)
    with Shapes(k) as p:
        p.box(x - w / 2, x + w / 2, y - .03, y, z, z + h, tone(col, .03, q), 'boards', skip='blrtu')
        for s in (-1, 1): p.board((x + s * (w / 2 + .055), y, z), (x + s * (w / 2 + .055), y, z + h), .11, .08, (0, -1, 0), tone(TRIM, .03, q), ends=(0, 0))
        p.board((x - w / 2 - .15, y, z + h + .06), (x + w / 2 + .15, y, z + h + .06), .13, .10, (0, -1, 0), tone(TRIM, .03, q))
        p.ridge([(x + (w / 2 + .13) * u, y - .05, z + h + .12) for u in (-1, -.3, .4, 1)], .11, .07, seed)
        p.board((x - w * .30, y - .03, z + h * .25), (x + w * .30, y - .03, z + h * .25), h * .26, .02, (0, -1, 0), tone(col, .03, q) * 1.35, 'boards')
        p.board((x + w * .39, y - .03, z + h * .44), (x + w * .39, y - .03, z + h * .54), .05, .05, (0, -1, 0), 'gold', 'metal')
        u, v0, v1, frame = w * .31, z + h * .50, z + h * .88, tone(col, .03, q) * 1.35                # a frame and a bar in front of the glass
        for s in (-1, 1): p.board((x + s * (u + .02), y - .03, v0 - .045), (x + s * (u + .02), y - .03, v1 + .045), .05, .05, (0, -1, 0), frame, ends=(0, 0))
        for v, wide in ((v0 - .02, .05), ((v0 + v1) / 2, .035), (v1 + .02, .05)): p.board((x - u, y - .03, v), (x + u, y - .03, v), wide, .045, (0, -1, 0), frame, ends=(0, 0))
        if step:
            # pale granite. It keeps clear of the wall, because corners inside a wall get no light
            p.box(x - w / 2 - .25, x + w / 2 + .25, y - .55, y - .02, z - step - .5, z - .01, tone('#b4b6c8', .05, q), 'stone', skip='bu')
            p.drift(x - w / 2 - .02, y - .3, z - .01, .34, .42, .10, seed=seed, n=8)
    glass(k, x, z + h * .50, w * .62, h * .38, y - .035, room, spill=.6)

def chimney(k, x, y, z, h=1.2, w=.5, seed=0):
    with Shapes(k) as p:
        e = w / 2; p.box(x - e, x + e, y - e, y + e, z, z + h, '#a5533c', 'brick', skip='tu')
        p.box(x - e - .07, x + e + .07, y - e - .07, y + e + .07, z + h, z + h + .12, '#5d5668', 'stone', skip='')
        p.drift(x, y, z + h + .12, w + .12, w + .12, .16, n=9, sharp=4, seed=seed)
    k.spot('smoke', x, y, z + h + .4)

def footing(k, w, d, base, sides='f', seed=0, bottom=-.7):
    """Stone under a house, down into the water. Drawn where the floor is z = 0 and the front faces -y."""
    x, y = w / 2 + .07, d / 2 + .07; lines = dict(f=((-x, -y), (x, -y)), r=((x, -y), (x, y)), l=((-x, y), (-x, -y)), b=((x, y), (-x, y)))
    with Shapes(k) as p: [stonework(p, *lines[s], bottom - base, 0, seed + i, wet=.30 - base, laid=True) for i, s in enumerate(sides)]

def under_floor(k, w, d, base, drop, quay, seed=0):
    """Posts and braces that carry a front built out over the water, on a low sill of stone."""
    q = random.Random(seed); y, z0, z1 = -d / 2 + .12, .14 - base, -drop; X = [-w / 2 + .14 + (w - .28) * i / 3 for i in range(4)]
    with Shapes(k) as p:
        for x in X: p.log((x + q.uniform(-.06, .06), y, z0 - .5), (x, y, z1), .105, tone(POST, .08, q), caps=(0, 0)); p.log((x, y + .8, z0 - .5), (x, y + .8, z1), .10, tone(POST, .08, q) * .7, caps=(0, 0), n=5)
        for a, b in zip(X[::2], X[1::2]):
            p.board((a, y - .10, z0 + .15), (b, y - .10, z1 - .10), .12, .05, (0, -1, 0), tone(TIMBER, .06, q))
            p.board((b, y - .15, z0 + .15), (a, y - .15, z1 - .10), .12, .05, (0, -1, 0), tone(TIMBER, .06, q))
        p.box(-w / 2 - .12, w / 2 + .12, y - .26, quay, -.7 - base, z0, tone(WET, .05, q), 'stone', skip='bu')
        p.drift(-w * .22, y - .10, z0, w * .5, .34, .13, seed=seed, n=9, sharp=3.5); p.drift(w * .30, y - .10, z0, w * .34, .30, .10, seed=seed + 1, n=9, sharp=3.5)
        p.board((-w / 2, y - .10, z1 + .02), (w / 2, y - .10, z1 + .02), .17, .05, (0, -1, 0), tone(TIMBER, .04, q) * .8)


# ---------- stone ----------
def stonework(p, a, b, z0, z1, seed=0, wet=.30, rocks=.55, laid=False):
    """A rough wall from a to b (left to right seen from outside) with a dark wet foot: one face with single blocks that stand out, rocks of them per square meter,
    or laid: rows of big uneven blocks, for the walls of houses that one sees up close."""
    q = random.Random(seed); a, b = Vector((*a[:2], 0)), Vector((*b[:2], 0)); L = (b - a).length; t = (b - a) / L; n = Vector((t.y, -t.x, 0))
    at = lambda u, v, o=0.: a + t * u + n * o + Vector((0, 0, v))
    bump = lambda u, v: .022 * math.sin(u * 2.1 + v * 1.3 + seed) + .016 * math.sin(u * 4.3 - v * 2.7 + seed * 2)
    foot = min(max(wet, z0), z1)
    if laid:
        rows, rocks = max(1, round((z1 - foot) / .42)), 0; H = [foot - .04] + [foot + (z1 - foot) * (i + q.uniform(-.14, .14)) / rows for i in range(1, rows)] + [z1]
        for low, high in zip(H, H[1:]):
            U = [(0, 0)]
            while L - U[-1][0] > 1.2: u = U[-1][0] + q.uniform(.48, .95); U.append((u, u + q.uniform(-.06, .06)))
            for (a0, a1), (b0, b1) in zip(U, U[1:] + [(L, L)]): p.put([at(a0, low), at(b0, low), at(b1, high), at(a1, high)], [(0, 1, 2, 3)], tone((lin(STONE) + lin(q.choice(ROCKS))) / 2, .06, q), 'stone')
    elif foot < z1 - .05: p.flat([(0, foot - .04), (L, foot - .04), (L, z1), (0, z1)], lambda u, v: at(u, v, bump(u, v)), tone(STONE, .04, q), 'stone', step=1.0)
    if foot > z0 + .05:
        p.flat([(-.05, z0), (L + .05, z0), (L + .05, foot), (-.05, foot)], lambda u, v: at(u, v, .06 + bump(u, v)), WET, 'stone', step=1.3)
        p.board(at(0, foot, .035), at(L, foot, .035), .07, .004, (0, 0, 1), tone('ice', .04, q), 'ice', ends=(0, 0), edges='')
    for _ in range(round(L * max(z1 - foot, 0) * rocks)):
        w, h = q.uniform(.42, .85), q.uniform(.26, .44); u, v = q.uniform(w / 2, max(L - w / 2, w / 2)), q.uniform(foot + h / 2, max(z1 - h / 2, foot + h / 2))
        if L > w: p.board(at(u, v - h / 2, -.03), at(u + q.uniform(-.03, .03), v + h / 2, -.03), w, .08 * q.uniform(.7, 1.3) + .03, n, tone(q.choice(ROCKS), .05, q), 'stone')

def boulder(p, x, y, z, r, seed=0, snow=True):
    """A rounded rock with a few clear planes and a cap of snow."""
    flat = .62; q = random.Random(seed); n = 7; c = tone(q.choice(ROCKS), .06, q); w = q.uniform(0, 6); R = [(1 + .16 * q.uniform(-1, 1)) for _ in range(n)]
    ring = lambda f, h, o=0.: [(x + r * f * R[j] * math.cos(w + (j + o) * math.tau / n), y + r * f * R[j] * .86 * math.sin(w + (j + o) * math.tau / n), z + r * flat * h * (1 + .10 * math.sin(j * 2.4 + w))) for j in range(n)]
    A = ring(1.0, -.25), ring(1.04, .32), ring(.70, .86); p.grid(A, c, 'stone', 30, True); p.put([*A[2], (x, y, z + r * flat * .98)], [(j, (j + 1) % n, n) for j in range(n)], c, 'stone', 30)
    if snow: p.drift(x, y, z + r * flat * .80, r * 1.5, r * 1.3, r * .34, math.degrees(w), seed, 9)


# ---------- light ----------
def small_lantern(k, v, s=1., p=.8, r=7., down=1):
    """A glazed six-sided iron lantern with a cap of snow, its foot at v."""
    ring = lambda q, z: [(q * math.cos(a), q * math.sin(a), z) for a in (i * math.tau / 6 + .26 for i in range(6))]
    with k.at(*v, k=s):
        with Shapes(k) as p_:
            p_.put(ring(.09, .0), [tuple(range(6))[::-1]], 'char', 'metal'); p_.grid([ring(.09, 0), ring(.09, .06)], 'char', 'metal', 30, True)
            p_.grid([ring(.075, .05), ring(.115, .30)], 'lamp', 'led', 20, True, glow=1)
            p_.grid([ring(.15, .29), ring(.12, .36), ring(.03, .48)], 'char', 'metal', 30, True); p_.put(ring(.15, .29), [tuple(range(6))[::-1]], 'char', 'metal')
            p_.drift(0, 0, .35, .27, .27, .17, n=7, sharp=2)
        k.lamp(0, 0, .18, r, 'lamp', p, .11, 1, down)

def bracket_lantern(k, x, y, z, s=.9, p=.55, r=4.5):
    """A lantern on an iron bracket, on a wall that faces -y."""
    out = .34
    with Shapes(k) as w:
        w.board((x, y, z - .22), (x, y, z + .08), .06, .02, (0, -1, 0), 'char', 'metal')
        w.rope([(x, y, z), (x, y - out * .6, z + .05), (x, y - out, z), (x, y - out, z - .06)], .018, 'char', 3, 'metal')
        w.rope([(x, y, z - .18), (x, y - out * .55, z + .03)], .014, 'char', 3, 'metal', 0)
    small_lantern(k, (x, y - out, z - .05 - .50 * s), s, p, r)

def barn_lamp(k, x, y, z, out=.42, p=.75, r=5.5, shade='teal'):
    """An enamel lamp on a bent pipe, on a wall that faces -y."""
    o = Vector((x, y - out, z - .02)); ring = lambda q, h: [o + Vector((q * math.cos(i * math.tau / 8), q * math.sin(i * math.tau / 8), h)) for i in range(8)]
    with Shapes(k) as s:
        s.rope([(x, y, z), (x, y - out * .45, z + .15), (x, y - out * .95, z + .12), o], .018, 'char', 3, 'metal')
        s.grid([ring(.17, -.12), ring(.13, -.04), ring(.04, .03)], shade, 'metal', 50, True); s.put(ring(.168, -.118), [tuple(range(8))[::-1]], '#ffd58c', 'led', glow=1)
    k.ball(.075, (o.x, o.y, o.z - .12), col='lamp', n=1, glow=1, m='led'); k.lamp(o.x, o.y, o.z - .16, r, 'lamp', p, .08, .8, down=1)

def lamp_post(k, x, y, z):
    """A cast iron street lamp."""
    h = 3.1
    with Shapes(k) as s:
        s.log((x, y, z - .2), (x, y, z + .55), .11, 'char', m='metal', n=6, k2=.75); s.log((x, y, z + .55), (x, y, z + h), .055, 'char', m='metal', n=6, segs=2)
        s.beam((x - .24, y, z + h - .32), (x + .24, y, z + h - .32), .04, .05, 'char', 'metal'); s.drift(x, y, z, .7, .6, .16, seed=int(y * 9), n=9)
    small_lantern(k, (x, y, z + h), 1.35, .95, 8., down=0); k.solid(x, y, .22, h=3)

def lights_on_a_line(k, a, b, sag=.45, n=None, every=4):
    """Warm bulbs on a wire. Every few bulbs one really lights its surroundings."""
    a, b = Vector(a), Vector(b); n = n or max(4, round((b - a).length / .5)); P = [a.lerp(b, i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]
    with Shapes(k) as s: s.rope(P, .011, 'char', 3, 'metal', 0)
    for i, v in enumerate(P[1:-1]):
        k.ball(.055, (v.x, v.y, v.z - .055), k=(1, 1, 1.2), col='lamp', n=1, glow=1, m='led')
        if i % every == every // 2: k.lamp(v.x, v.y, v.z - .055, 3.6, 'lamp', .30, .055, .5)

def ice_lantern(k, x, y, z, s=1.):
    """A bucket of water left out overnight and turned over, with a candle in it: cold ice at the foot and the rim, honey where the flame is. It does not light its surroundings."""
    ring = lambda r, h: [(r * math.cos(i * math.tau / 8), r * math.sin(i * math.tau / 8), h) for i in range(8)]
    with k.at(x, y, z, k=s), Shapes(k) as p:
        for low, high, honey, glow in ((ring(.19, -.03), ring(.21, .07), .3, .08), (ring(.21, .07), ring(.20, .26), .9, .36), (ring(.20, .26), ring(.11, .33), .1, .08)):
            p.grid([low, high], mix(lin('ice'), lin('#ff9a30'), honey), 'ice', 40, True, glow=glow)
        p.log((0, 0, .29), (0, 0, .43), .06, 'candle', m='led', n=6, k2=.25, glow=1)

def snow_lantern(k, x, y, z, seed=0):
    """Snowballs piled up around a candle, as children do it when the snow is wet. The light comes out between them."""
    q = random.Random(seed)
    with k.at(x, y, z - .05, rz=seed * 50):
        with Shapes(k) as s: s.log((0, 0, 0), (0, 0, .50), .17, 'candle', m='led', n=6, k2=.4, glow=1)
        for row, (n, r) in enumerate(((7, .32), (5, .225), (3, .115), (1, 0))):
            for i in range(n):
                a = math.tau * (i + .5 * (row % 2)) / n + q.uniform(-.06, .06); k.ball(.122 * q.uniform(.90, 1.08), (r * math.cos(a), r * math.sin(a), .10 + .185 * row), (q.uniform(0, 90), q.uniform(0, 90), 0), (1, .94, .9), 'snow', 2, m='snow')
        k.lamp(0, 0, .36, 3.6, 'candle', .6, .10, .8)


# ---------- jetties, steps, railings ----------
def jetty(k, a, b, w, z, seed=0, tall=(), sag=.05):
    """Planks across two beams on posts, from a to b (points on the plan), a little crooked. tall: posts (index, side -1 or 1) that stand high enough to moor a boat.
    Returns at(u, v, h): a point u meters along, v to the right and h above the deck."""
    q = random.Random(seed); a, b = Vector((*a, 0)), Vector((*b, 0)); L = (b - a).length; t = (b - a) / L; s = Vector((t.y, -t.x, 0))
    at = lambda u, v, h=0.: a + t * u + s * v + Vector((0, 0, z + h - sag * math.sin(math.pi * min(max(u / L, 0), 1)))); n = max(1, round(L / 2)); m = round(L / .235)
    with Shapes(k) as p:
        for i in range(m):
            # the planks overlap a little, so nothing shines through
            u0, u1 = L * i / m - .012, L * (i + 1) / m + .012
            h, l, r = .008 * (-1) ** i + q.uniform(-.004, .004), w / 2 + q.uniform(-.05, .06), w / 2 + q.uniform(-.05, .06); c = tone(TIMBER, .09, q)
            V = [at(u0, -l, h), at(u0, r, h), at(u1, r, h), at(u1, -l, h)]; D = Vector((0, 0, .06)); V += [v - D for v in V]
            p.put(V, [(0, 1, 2, 3), (1, 5, 6, 2), (3, 7, 4, 0)] + ([(0, 4, 5, 1)] if i == 0 else []) + ([(2, 6, 7, 3)] if i == m - 1 else []), c)
        for e in (-1, 1): c = [at(L * i / n, e * (w / 2 - .10), -.15) for i in range(n + 1)]; [p.board(c0, c1, .17, .04, s * e, tone(POST, .06, q), ends=(0, 0)) for c0, c1 in zip(c, c[1:])]
        for u, o in ((.05, -t), (L - .05, t)): p.board(at(u, -w / 2 + .06, -.15), at(u, w / 2 - .06, -.15), .17, .04, o, tone(POST, .06, q))
        for e in (-1, 1):
            for i in range(n + 1):
                u = .12 + (L - .24) * i / n; h = .72 + q.uniform(-.08, .12) if (i, e) in tall else q.uniform(.10, .30); v = e * (w / 2 + .07); x, y = at(u, v).xy
                low = max(min(g(x, y), -.3) - .3, -1.4)
                p.log(at(u + q.uniform(-.07, .07), v + q.uniform(-.06, .06), low - z), at(u, v, h), .10 + q.uniform(-.012, .015), tone(POST, .10, q), tone(TIMBER, .1, q), segs=2)
                c = at(u, v, h); p.drift(c.x, c.y, c.z - .01, .27, .27, .13, n=7, sharp=2, seed=i)
                if z < 1.2 and low < 0: p.drift(x, y, .0, .52 + q.uniform(-.1, .1), .48, .055, n=7, sharp=2, seed=i + 9, col='ice', m='ice', thin=True)
        u = q.uniform(.1, .5)
        while u < L - .5:                                                                       # snow that nobody has swept, along one side or the other
            l = q.uniform(.8, 1.9); e = q.choice((-1, 1)); f = w * q.uniform(.34, .55)
            if q.random() < .7:
                c = at(min(u + l / 2, L - l / 2 + .1), e * (w / 2 - f * .42))
                p.drift(c.x, c.y, c.z - .01, f, l * 1.1, q.uniform(.09, .16), math.degrees(math.atan2(t.y, t.x)) - 90, q.randrange(999), 9, 2.5)
            u += l * q.uniform(.8, 1.2)
    return at

def steps(k, a, b, w, seed=0, rail='', snow=True):
    """Wooden steps down from a to b. rail: a handrail on the left or right side (l, r) going down."""
    q = random.Random(seed); a, b = Vector(a), Vector(b); n = max(2, round((a.z - b.z) / .21)); flat = Vector((b.x - a.x, b.y - a.y, 0)); t = flat.normalized(); s = Vector((t.y, -t.x, 0)); run = flat.length / n
    with Shapes(k) as p:
        for e in (-1, 1): p.beam(a + s * e * w / 2 + Vector((0, 0, -.12)), b + s * e * w / 2 + Vector((0, 0, .02)), .05, .22, tone(POST, .06, q))
        for i in range(1, n):
            c = a.lerp(b, i / n) + t * run * .5
            V = [c - s * w / 2 - t * run * .5, c - s * w / 2 + t * run * .5, c + s * w / 2 + t * run * .5, c + s * w / 2 - t * run * .5]
            p.put([v + Vector((0, 0, h)) for h in (0, -.06) for v in V], [(3, 2, 1, 0), (1, 2, 6, 5)], tone(TIMBER, .08, q))
            if snow: e = q.choice((-1, 1)); d = c + s * e * w * .20; p.drift(d.x, d.y, d.z - .005, w * q.uniform(.5, .7), run * .95, .07, math.degrees(math.atan2(s.y, s.x)), seed + i, 8, 4)
        for e in [dict(l=-1, r=1)[c] for c in rail]:
            o = s * e * (w / 2 + .02)
            for f in (0, .5, 1): c = a.lerp(b, f) + o; p.log(c + Vector((0, 0, -.1)), c + Vector((0, 0, .86)), .045, tone(TIMBER, .06, q), n=4)
            p.beam(a + o + Vector((0, 0, .84)), b + o + Vector((0, 0, .84)), .09, .06, tone(TIMBER, .06, q)); p.beam(a + o + Vector((0, 0, .44)), b + o + Vector((0, 0, .44)), .04, .08, tone(TIMBER, .06, q))

def railing(p, points, h=.90, seed=0, gap=1.2, cross=False, snow=True, post=.10):
    """Posts and rails through points (x, y, z), with snow along the top. cross: an X in every field."""
    q = random.Random(seed); P = [Vector(v) for v in points]; up = Vector((0, 0, 1))
    for a, b in zip(P, P[1:]):
        n = max(1, round((b - a).length / gap)); Q = [a.lerp(b, i / n) for i in range(n + 1)]
        for v in Q[(0 if a is P[0] else 1):]: p.log(v - up * .06, v + up * (h + .05), post * .62, tone(TRIM, .03, q), n=4)
        p.beam(a + up * h, b + up * h, .10, .075, tone(TRIM, .03, q))
        for v, w in zip(Q, Q[1:]):
            if cross: p.beam(v + up * .14, w + up * (h - .10), .035, .07, tone(TRIM, .03, q), caps=(0, 0)); p.beam(v + up * (h - .10), w + up * .14, .035, .07, tone(TRIM, .03, q), caps=(0, 0))
        if not cross: p.beam(a + up * h * .5, b + up * h * .5, .04, .08, tone(TRIM, .03, q), caps=(0, 0))
        if snow: m = max(2, round((b - a).length / .6)); p.ridge([a.lerp(b, .02 + .96 * i / m) + up * (h + .036) for i in range(m + 1)], .13, .085, q.randrange(99))

def ladder(p, a, b, w=.40, seed=0):
    q = random.Random(seed); a, b = Vector(a), Vector(b); _, s, u = frame(a, b); n = round((b - a).length / .30)
    for e in (-1, 1): p.beam(a + s * e * w / 2, b + s * e * w / 2, .06, .07, tone(TIMBER, .06, q))
    for i in range(1, n): c = a.lerp(b, i / n); p.beam(c - s * w / 2, c + s * w / 2, .045, .045, tone(TIMBER, .08, q), caps=(0, 0))


# ---------- things that lie about ----------
def firewood(k, w, h, deep=.42, seed=0):
    """A stack of logs seen from the front (-y), its foot at z = 0, with snow on top."""
    r = .075; q = random.Random(seed)
    with Shapes(k) as p:
        p.box(-w / 2, w / 2, .05, deep, 0, h - .06, '#3a2c2e', skip='bu'); z, row = r, 0
        while z < h - r * .3:
            x = -w / 2 + r + (r if row % 2 else 0)
            while x < w / 2 - r * .4:
                e = r * q.uniform(.86, 1.08); a = q.uniform(0, 1); y = -q.uniform(0, .07)
                V = [(x + e * math.cos(a + j * math.tau / 6), y, z + e * math.sin(a + j * math.tau / 6)) for j in range(6)]
                bark = [(j, j + 6, (j + 1) % 6 + 6, (j + 1) % 6) for j in (0, 1, 2) if row > h / r / 1.75 - 1.6]     # only the top row shows it
                p.put(V + [(u, .06, v) for u, _, v in V], [tuple(range(6))] + bark, [tone(q.choice(('pine', 'oak', 'hay', '#d08a52')), .08, q)] + ['bark'] * len(bark))
                x += r * 2.02
            z += r * 1.75; row += 1
        p.drift(0, deep * .42, h - .07, w * 1.06, deep * 1.55, .24, seed=seed, n=12, sharp=4.5)

def crate(p, x, y, z, w=.55, d=.42, h=.34, rz=0, col=TIMBER, seed=0, snow=.10, full=None):
    """A slatted box, perhaps with something in it."""
    q = random.Random(seed); c, s = math.cos(math.radians(rz)), math.sin(math.radians(rz)); T = lambda u, v, t: Vector((x + u * c - v * s, y + u * s + v * c, z + t))
    V = [T(sx * (w / 2 - .02), sy * (d / 2 - .02), t) for t in (0, h - .03) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    p.put(V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], lin(col) * .32)
    for v in (.17, .50, .83) if h > .3 else (.25, .75):
        for sx, sy, l in ((0, -1, w), (0, 1, w), (1, 0, d), (-1, 0, d)):
            o = T(sx * w / 2, sy * d / 2, h * v) - T(0, 0, h * v); m = T(sx * (w / 2 - .02), sy * (d / 2 - .02), h * v); e = Vector((-o.y, o.x, 0)).normalized() * l / 2
            p.board(m - e, m + e, h / (3.6 if h > .3 else 2.5), .02, o, tone(col, .08, q), edges='', ends=(0, 0))
    v = T(0, 0, h - .05)
    if full: p.drift(v.x, v.y, v.z, w * .92, d * .92, .13, rz, seed, 9, 4, col=full, m='cloth')
    if snow: v = T(0, 0, h - .04 + (.09 if full else 0)); p.drift(v.x, v.y, v.z, w * (1.04 if not full else .7), d * (1.04 if not full else .7), snow, rz, seed + 1, 9, 4)

def barrel(p, x, y, z, r=.25, h=.68, col='#9a6236', seed=0, snow=True):
    q = random.Random(seed); n = 9; ring = lambda e, v: [(x + r * e * math.cos(i * math.tau / n), y + r * e * math.sin(i * math.tau / n), z + h * v) for i in range(n)]
    p.grid([ring(.86, 0), ring(1.04, .5), ring(.86, 1)], tone(col, .05, q), 'boards', 45, True); p.put(ring(.86, 1), [tuple(range(n))], lin(col) * .6)
    for v, e in ((.16, .955), (.80, .965)): p.grid([ring(e + .03, v), ring(e + .03, v + .075)], 'char', 'metal', 45, True)
    if snow: p.drift(x, y, z + h - .01, r * 1.75, r * 1.75, .15, seed=seed, n=9)

def net(p, a, b, drop=.8, seed=0):
    """A fishing net hung up to dry between a and b: it falls in folds, long and short, and has floats along its upper edge."""
    q = random.Random(seed); a, b = Vector(a), Vector(b); L = (b - a).length; n = max(6, round(L / .15)); t = (b - a) / L; s = Vector((t.y, -t.x, 0))
    P = [a.lerp(b, i / n) + s * (.05 + .10 * (i % 2)) - Vector((0, 0, .32 * L * i / n * (1 - i / n))) for i in range(n + 1)]
    for i in range(n):                                                                         # one face per fold, so each becomes one long pull
        l, r = (drop * (.62 + .38 * abs(math.sin(j * .8 + seed))) for j in (i, i + 1))
        p.put([P[i], P[i] - Vector((0, 0, l)), P[i + 1] - Vector((0, 0, r)), P[i + 1]], [(0, 1, 2, 3)], tone('#3f6f6a', .10, q) * (1.25 if i % 2 else .8), 'cloth')
    for i in range(0, n + 1, 2): c = P[i] + s * .06; p.log(c - t * .06, c + t * .06, .05, tone('orange' if i % 4 else TRIM, .05, q), n=5, caps=(1, 1))

def lifebuoy(p, x, y, z, r=.30):
    """A white ring with four red bands, on a wall or a post that faces -y."""
    for i in range(8):
        red = i % 2; turn = [math.tau / 24 * (i // 2 * 6 + 1 + j) for j in ((3.86, 5, 6.14) if red else (0, 2, 4))]
        p.rope([(x + r * math.cos(a), y - .07, z + r * math.sin(a)) for a in turn], r * (.27 if red else .24), '#d8432b' if red else TRIM, 5, 'plain', 0, up=(0, 1, 0))

def oars(p, x, y, z, n=2, seed=0):
    """Oars that lean on a wall that faces -y."""
    q = random.Random(seed)
    for i in range(n):
        a = Vector((x + i * .20, y - .34, z)); b = Vector((x + i * .15 + q.uniform(-.10, .06), y - .06, z + 2.0)); d = (b - a).normalized()
        p.log(a, b, .026, tone('pine', .08, q), n=4); p.board(b - d * .50, b + d * .06, .15, .03, (0, -1, .1), tone('pine', .08, q))

def rope_coil(p, x, y, z, r=.21):
    for i in range(3):
        e = r * (1 - .12 * i)
        p.rope([(x + e * math.cos(a), y + e * math.sin(a), z + .03 + i * .05) for a in (j * math.tau / 8 for j in range(8))], .034, tone('hay', .05) * .9, 4, 'cloth', 0, True)

def bollard(p, x, y, z, seed=0):
    p.log((x, y, z - .05), (x, y, z + .34), .10, 'char', m='metal', n=6, k2=.8); p.log((x, y, z + .32), (x, y, z + .44), .15, 'char', m='metal', n=7, caps=(1, 1))
    p.drift(x, y, z + .43, .30, .30, .13, seed=seed, n=7, sharp=2)

def milk_churn(p, x, y, z, s=1.):
    n = 8; ring = lambda r, h: [(x + s * r * math.cos(i * math.tau / n), y + s * r * math.sin(i * math.tau / n), z + s * h) for i in range(n)]
    p.grid([ring(.15, 0), ring(.155, .38), ring(.085, .50), ring(.085, .56)], '#aeb9cc', 'metal', 40, True, gloss=.5)
    p.grid([ring(.12, .56), ring(.12, .62)], '#aeb9cc', 'metal', 40, True, gloss=.5); p.drift(x, y, z + s * .61, s * .25, s * .25, .10, n=7, sharp=2)

def kicksled(k, col=RED, blanket=None):
    """A potkukelkka: a chair on long steel runners. You stand on them and kick. It points to +x."""
    with Shapes(k) as p:
        for s in (-.18, .18):
            p.rail([(-.95, s, .02), (.42, s, .02), (.60, s, .09), (.63, s, .20), (.52, s, .26)], .03, .035, 'char', 'metal')
            p.beam((.02, s, .03), (-.07, s, .84), .045, .045, col); p.beam((.41, s, .03), (.43, s, .36), .04, .04, col)
            p.beam((0, s, .35), (.50, s, .35), .035, .05, col)
        for i in range(3): p.board((.08 + i * .16, -.22, .375), (.08 + i * .16, .22, .375), .135, .025, (0, 0, 1), tone(col, .05))
        for z, x in ((.55, -.025), (.72, -.045)):
            p.board((x + .02, -.18, z), (x + .02, .18, z), .10, .02, (1, 0, 0), tone(col, .05))
            p.board((x - .02, .18, z), (x - .02, -.18, z), .10, .02, (-1, 0, 0), tone(col, .05))
        p.log((-.07, -.29, .84), (-.07, .29, .84), .030, 'char', n=5, caps=(1, 1))
        if blanket: p.drift(.26, 0, .39, .48, .44, .12, sharp=4, col=blanket, m='cloth', n=9)

def bench(k, w=1.4, col=RED, snow=True):
    """A plain bench with a back. It faces -y and stands at the origin."""
    with Shapes(k) as p:
        for x in (-w / 2 + .14, w / 2 - .14): p.box(x - .035, x + .035, -.20, .20, 0, .40, 'char', 'metal'); p.beam((x, .20, .36), (x, .33, .90), .06, .05, 'char', 'metal')
        for y in (-.14, .06): p.box(-w / 2, w / 2, y - .085, y + .085, .40, .44, tone(col, .05))
        for z, y in ((.62, .235), (.81, .285)):
            p.board((-w / 2, y, z), (w / 2, y, z), .13, .03, (0, -1, .25), tone(col, .05))
            p.board((w / 2, y + .02, z), (-w / 2, y + .02, z), .13, .02, (0, 1, -.25), tone(col, .05), ends=(0, 0))
        if snow: p.drift(-w * .16, -.03, .43, w * .62, .36, .13, seed=3, n=10, sharp=3.6); p.ridge([(-w / 2 + w * i / 3, .31, .875) for i in range(4)], .10, .07, 4)

def skis(p, x, y, z, seed=0):
    """A pair of wooden skis and their poles, leaning on a wall that faces -y."""
    q = random.Random(seed)
    for i in range(2):
        a = Vector((x + i * .14, y - .30, z)); b = Vector((x + i * .11 + q.uniform(-.04, .04), y - .07, z + 1.75)); d = (b - a).normalized()
        p.board(a, b, .09, .02, (0, -1, .1), tone('pine', .06, q)); p.board(b, b + d * .20 + Vector((0, -.12, 0)), .09, .02, (0, -1, .5), tone('pine', .06, q))
    for i in range(2): p.log((x + .36 + i * .13, y - .28, z), (x + .30 + i * .16, y - .05, z + 1.3), .016, tone('hay', .06, q), n=3)

def oat_sheaf(k, x, y, z, h=2.2):
    """A sheaf of oats on a pole, put out for the birds at Christmas, and two bullfinches who found it."""
    q = random.Random(12); c = Vector((x, y, z + h))
    with Shapes(k) as p:
        p.log((x, y, z - .2), c, .045, TIMBER, n=5)
        for i in range(15):
            a = i * 2.4; o = Vector((math.cos(a), math.sin(a), 0)); e = .16 + .16 * (i % 3) / 2
            p.log(c + o * .10 + Vector((0, 0, -.42)), c + o * .045 + Vector((0, 0, -.10)), .024, tone('hay', .10, q), n=3)
            p.log(c + o * .045 + Vector((0, 0, -.10)), c + o * e + Vector((0, 0, .36 - e * .4)), .024, tone('hay', .10, q), n=3, k2=2.0)
        p.grid([[c + Vector((r * math.cos(j * math.tau / 7), r * math.sin(j * math.tau / 7), v)) for j in range(7)] for r, v in ((.09, -.14), (.09, -.06))], RED, 'cloth', 50, True)
        p.drift(x, y, z + h + .20, .34, .34, .12, n=7, sharp=2)
    for dx, v, s in ((.24, .10, 1), (-.27, .16, -1)): bullfinch(k, x + dx, y - .05, z + h + v, s)

def bullfinch(k, x, y, z, way=1):
    """A round red breast, a black cap, a gray back. It looks toward +x (way=1) or -x."""
    with k.at(x, y, z, k=1.5):
        k.ball(.052, (0, 0, .05), (0, -way * 35, 0), (1.18, .95, 1), '#d8452e', n=1)
        k.ball(.046, (-way * .022, 0, .068), (0, -way * 35, 0), (1.2, .92, .9), '#7f8bab', n=1); k.ball(.034, (way * .038, 0, .102), col='black', n=1)
        k.box(.09, .035, .014, (-way * .085, 0, .02), (0, way * 22, 0), 'black', b=0)

def cat(k, x, y, z, rz=0):
    """A cat that sits and looks along +x, its tail around its feet."""
    col = '#d98a3f'
    with k.at(x, y, z, rz=rz):
        with Shapes(k) as p:
            ring = lambda c, r, h, e=1.: [(c + r * math.cos(i * math.tau / 7), r * e * math.sin(i * math.tau / 7), h) for i in range(7)]
            p.grid([ring(-.03, .125, 0), ring(-.03, .130, .09), ring(.005, .095, .20), ring(.035, .060, .28)], col, 'cloth', 60, True)
            p.grid([ring(.05, .045, .27), ring(.06, .080, .32), ring(.06, .078, .37), ring(.05, .035, .42)], col, 'cloth', 60, True)
            p.put(ring(.05, .035, .42), [tuple(range(7))], col, 'cloth')
            for s in (-1, 1):
                p.put([(.03, s * .075, .385), (.08, s * .070, .385), (.055, s * .025, .405), (.05, s * .070, .465)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)] if s < 0 else [(1, 0, 3), (2, 1, 3), (0, 2, 3)], col, 'cloth')
            p.drift(.085, 0, .02, .05, .11, .19, n=7, col=TRIM, m='cloth'); p.rope([(-.13, .05, .035), (-.10, -.13, .03), (.04, -.15, .03), (.13, -.08, .03)], .030, col, 4, 'cloth', 2)


# ---------- boats ----------
class Hull:
    """The shape of a small wooden boat, bow toward +x. at(t, u): a point on its right side, t from stern (0) to bow (1), u from keel (0) to rail (1)."""
    def __init__(self, L, B, H, stern=.5, sheer=.20, rake=.30, full=.8): self.L, self.B, self.H, self.stern, self.sheer, self.rake, self.full = L, B, H, stern, sheer, rake, full
    def rail_z(self, t): return self.H + self.sheer * (2 * t - 1) ** 2 * (1.25 if t > .5 else .75)
    def at(self, t, u, inward=0.):
        wide = self.stern + (1 - self.stern) * math.sin(math.pi / 2 * min(t / .46, 1)) if t < .46 else max(math.cos(math.pi / 2 * ((t - .46) / .54) ** 1.8), 0)
        sharp = max(0, (t - .55) / .45); keel = self.H * (.30 * max(0, (t - .74) / .26) ** 2 + .16 * max(0, (.18 - t) / .18) ** 2)
        y = self.B / 2 * wide * math.sin(math.pi / 2 * u) ** (self.full + sharp * .7) + .012
        z = keel + (self.rail_z(t) - keel) * (1 - math.cos(math.pi / 2 * u)) ** (1.05 - .35 * sharp)
        x = self.L * (t - .5) + self.rake * (u ** 1.1 * max(0, (t - .70) / .30) ** 1.6 - .5 * u * max(0, (.15 - t) / .15))
        return Vector((x - inward * .6 * (t > .9), -max(y - inward, .004), z + inward * .5 * (u < .5)))

def shell(p, hull, bands, inside='oak', floor=.3):
    """A hull in bands of color. bands: (u0, u1, color) from the keel to the rail; the last one is the top plank. floor: where the bottom boards lie, 0 at the keel, 1 at the rail."""
    T = [i / 8 for i in range(9)]; flip = lambda P: [Vector((v.x, -v.y, v.z)) for v in P[::-1]]
    for u0, u1, c in bands: R = [[hull.at(t, u) for t in T] for u in ((u0, (u0 + u1) / 2, u1) if u1 - u0 > .3 else (u0, u1))]; p.grid(R, c, 'wood', 50); p.grid([flip(r) for r in R], c, 'wood', 50)
    R = [[hull.at(t, u, .035 + .05 * max(0, (t - .7) / .3)) for t in T] for u in (1, (1 + floor) / 2, floor)]; p.grid(R, inside, 'wood', 50)
    p.grid([flip(r) for r in R], inside, 'wood', 50)
    p.grid([[Vector((v.x, -v.y, v.z)) for v in R[2]], R[2]][::-1], lin(inside) * .8 if isinstance(inside, str) else inside * .8, 'wood', 50)
    for f in (lambda P: P, lambda P: [Vector((v.x, -v.y, v.z)) for v in P]): p.rail(f([hull.at(t, 1) + Vector((0, 0, .012)) for t in T]), .075, .055, 'walnut', sides='tlr')
    p.rail([Vector((v.x + .015, 0, v.z)) for v in (hull.at(1, u) for u in (0, .5, 1.))] + [Vector((hull.at(1, 1).x + .05, 0, hull.rail_z(1) + .09))], .06, .06, 'walnut', up=(1, 0, 0), sides='tlr')
    E = [hull.at(0, u) for u in (0, .35, .7, 1)]; p.put(E + flip(E), [tuple(range(8))], bands[-1][2]); E = [v + Vector((.05, 0, 0)) for v in E]
    p.put(E + flip(E), [tuple(range(8))[::-1]], inside)
    v = hull.at(0, 1) + Vector((.025, 0, .012)); p.rail([v, (v.x, -v.y, v.z)], .11, .055, 'walnut')      # the board across the stern

def rowing_boat(k, hull, bands, seed=0):
    """A Finnish rowing boat with three thwarts and its oars shipped."""
    q = random.Random(seed)
    with Shapes(k) as p:
        shell(p, hull, bands, 'pine', floor=.66)
        for t in (.22, .47, .72): v = hull.at(t, .84); p.box(v.x - .12, v.x + .12, v.y + .03, -v.y - .03, v.z, v.z + .05, tone('pine', .06, q))
        for s in (-1, 1):
            a, b = Vector((hull.L * .32, s * hull.B * .10, hull.H * 1.0)), Vector((-hull.L * .42, s * hull.B * .25, hull.H * 1.08)); d = (b - a).normalized()
            p.log(a, b, .028, tone('pine', .05, q), n=4); p.board(b - d * .05, b + d * .46, .15, .03, (0, 0, 1), tone('pine', .05, q))
        v = hull.at(.82, .8); p.drift(v.x - .05, 0, hull.H * .74, .62, hull.B * .42, .20, seed=seed, n=9); p.drift(-hull.L * .37, 0, hull.H * .62, .46, hull.B * .45, .17, seed=seed + 1, n=9)

def boat_on_trestles(k, hull, bands, seed=0, high=.42):
    """Laid up for the winter: upside down on two trestles, snow along its keel."""
    snow = .17; q = random.Random(seed); z = high + hull.rail_z(.5) + .05
    with k.at(0, 0, z, rx=180), Shapes(k) as p: shell(p, hull, bands, '#4a3730')
    with Shapes(k) as p:
        for x in (-hull.L * .24, hull.L * .22):
            p.beam((x, -hull.B * .58, high), (x, hull.B * .58, high), .11, .10, tone(TIMBER, .06, q))
            for s in (-1, 1):
                p.beam((x - .10, s * hull.B * .46, high), (x - .16, s * hull.B * .52, -.05), .07, .07, tone(TIMBER, .08, q), caps=(0, 0))
                p.beam((x + .10, s * hull.B * .46, high), (x + .16, s * hull.B * .52, -.05), .07, .07, tone(TIMBER, .08, q), caps=(0, 0))
        T, rows = [.02, .06, .20, .45, .70, .90, .98], []
        for i, t in enumerate(T):
            e = (0, .7, 1, 1, 1, .7, 0)[i]
            row = [(v.x, v.y - snow * e * o, z - v.z + snow * e * h) for u, o, h in ((.70, 0, 0), (.62, .30, .35), (.40, .18, .85), (0, 0, 1)) for v in (hull.at(t, u),)]
            rows.append(row + [(a, -b, c) for a, b, c in row[-2::-1]])
        p.grid([r[::-1] for r in rows], 'snow')


# ---------- ice ----------
def broken_ice(p, seeds, cover, snowy=.45, seed=0):
    """Thin ice that has cracked into plates. seeds: points (x, y); cover(x, y): 1 whole ice, 0 open water."""
    from scipy.spatial import Voronoi
    q = random.Random(seed); S = np.array(seeds); net_ = Voronoi(S)
    for i, (x, y) in enumerate(S):
        r = net_.regions[net_.point_region[i]]; c = cover(x, y)
        if -1 in r or len(r) < 3 or c <= 0 or q.random() > c * 1.5: continue
        P = net_.vertices[r]; m = P.mean(0); P = P[np.argsort(np.arctan2(P[:, 1] - m[1], P[:, 0] - m[0]))]
        if np.abs(P - m).max() > 2.6: continue
        loose = min(max(1.1 - c, 0), 1); a = q.uniform(-.5, .5) * loose
        D = (P - m) @ np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]]) * (.965 - .24 * loose * q.uniform(.3, 1))
        m = m + np.array([q.uniform(-.16, .16), q.uniform(-.16, .16)]) * loose; n = len(D); white = q.random() < snowy * c
        V = [(m[0] + u, m[1] + v, .03 + o) for o in (-.05, (.07 if white else .0)) for u, v in D]
        faces = [tuple(range(n, 2 * n))] + [(j, (j + 1) % n, (j + 1) % n + n, j + n) for j in range(n)]; top = tone('snow' if white else q.choice(('#7fa6c4', '#93b7d0', '#6d93b6', '#a9cade')), .04, q)
        p.put(V, faces, [top] + ['ice'] * n, 'snow' if white else 'ice', 30, gloss=0 if white else .5)

def scatter(x0, x1, y0, y1, area, seed=0):
    """Scattered points, some close together and some far apart, about one per `area`."""
    q = random.Random(seed); S = []
    while len(S) < (x1 - x0) * (y1 - y0) / area:
        c = (q.uniform(x0, x1), q.uniform(y0, y1))
        if all((c[0] - a) ** 2 + (c[1] - b) ** 2 > area * .14 for a, b in S): S.append(c)
        if q.random() < .25: S.append((c[0] + q.uniform(-.5, .5), c[1] + q.uniform(-.5, .5)))
    return S
