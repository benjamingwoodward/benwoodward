"""Ben's car: a gloss black Defender 130, built like a collector's model and painted like everything else.

It is a few smooth surfaces (the ring around the car, the glass above it, hood, roof), and every panel is cut out of them
like sheet metal, with a bold dark groove to its neighbor. A panel is split along straight lines where it bends, because the
painter gives every face one direction: long pulls along the doors, one along the shoulder, short ones around the arches.

Front is +y, the middle of the wheelbase is the origin, the floor is z = 0. x > 0 is the passenger side.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from kit import *
from mathutils.geometry import delaunay_2d_cdt
from scipy.interpolate import BSpline, CubicSpline, PchipInterpolator, RectBivariateSpline
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

AXLE, RADIUS, TIRE, TRACK = 1.275, .42, .28, .775       # half the wheelbase, wheel radius, tire width, half the track
GAP, ROLL = .018, .006                                  # groove between two panels, radius of a panel's edge
PAINT = dict(col='black', m='carpaint', gloss=.95)
GLASS = dict(col='glass', m='glass', gloss=1)
RUBBER = dict(col='rubber', m='plain', gloss=.1)
SATIN = dict(col='char', m='plain', gloss=.45)
STEEL = dict(col='#33343a', m='metal', gloss=.7)
DARK = dict(col='#060608', m='plain', gloss=0)


# ---------- curves ----------
def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def smooth(x, a=0., b=1.): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def through(xs, ys): return PchipInterpolator(xs, ys, extrapolate=True)

def hug(points, n=600, degree=3):
    """A soft curve that hugs its control points without touching them."""
    P = np.asarray(points, float); m = len(P); knots = np.concatenate([np.zeros(degree), np.linspace(0, 1, m - degree + 1), np.ones(degree)])
    return BSpline(knots, P, degree)(np.linspace(0, 1, n))

def lengths(P): return np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])

def fine(P, step=.03, closed=True):
    """More points along a line, corners kept."""
    P = np.asarray(P, float); Q = np.vstack([P, P[:1]]) if closed else P; out = []
    for a, b in zip(Q, Q[1:]): n = max(1, math.ceil(np.linalg.norm(b - a) / step - 1e-6)); out += [a + (b - a) * i / n for i in range(n)]
    return np.array(out if closed else out + [Q[-1]])

def rounded(points, r=.03, n=3, step=.05):
    """A closed outline with rounded corners. A point may carry its own radius: (u, v, r)."""
    P = [np.array(p[:2], float) for p in points]; R = [p[2] if len(p) > 2 else r for p in points]; out = []; m = len(P)
    for i, (p, q) in enumerate(zip(P, R)):
        a, b = P[i - 1] - p, P[(i + 1) % m] - p; la, lb = np.linalg.norm(a), np.linalg.norm(b); a, b = a / la, b / lb; half = math.acos(np.clip(a @ b, -1, 1)) / 2
        if q <= 1e-6 or half > 1.52: out.append(p); continue
        d = min(q / math.tan(half), la * .49, lb * .49); q = d * math.tan(half); mid = p + unit(a + b) * q / math.sin(half); s, e = p + a * d - mid, p + b * d - mid; turn = math.pi - 2 * half; sign = 1 if s[0] * e[1] - s[1] * e[0] > 0 else -1; k = max(2, round(n * turn / 1.57) + 1)
        for j in range(k + 1): t = sign * turn * j / k; out.append(mid + [s[0] * math.cos(t) - s[1] * math.sin(t), s[0] * math.sin(t) + s[1] * math.cos(t)])
    return fine(np.array(out), step)

def oval(u, v, ru, rv, p=4, n=32):
    """An outline between an ellipse (p=2) and a rectangle (large p)."""
    a = np.arange(n) * math.tau / n; r = (np.abs(np.cos(a)) ** p + np.abs(np.sin(a)) ** p) ** (-1 / p); return np.stack([u + ru * r * np.cos(a), v + rv * r * np.sin(a)], 1)

def area(P): x, y = P[:, 0], P[:, 1]; return .5 * float(np.sum(x * np.roll(y, -1) - y * np.roll(x, -1)))

def inside(poly, Q):
    a, b = poly, np.roll(poly, -1, 0); hit = np.zeros(len(Q), int)
    for (x0, y0), (x1, y1) in zip(a, b):
        if y0 == y1: continue
        c = (Q[:, 1] >= min(y0, y1)) & (Q[:, 1] < max(y0, y1)); hit += c & (Q[:, 0] < x0 + (Q[:, 1] - y0) / (y1 - y0) * (x1 - x0))
    return hit % 2 == 1

def inset(P, d):
    """Move a closed outline inward by d."""
    if not d: return P
    s = 1 if area(P) > 0 else -1; a, b = unit(P - np.roll(P, 1, 0)), unit(np.roll(P, -1, 0) - P); na, nb = np.stack([-a[:, 1], a[:, 0]], 1), np.stack([-b[:, 1], b[:, 0]], 1); m = unit(na + nb)
    return P + m * (s * d / np.clip((m * na).sum(1), .5, 1))[:, None]


# ---------- surfaces ----------
class Sheet:
    """A smooth surface P(u, v). `face` says which side is out: +1 if u x v points outward, else -1."""
    def __init__(self, f, face=1): self.f, self.face = f, face
    def __call__(self, u, v): return self.f(np.asarray(u, float), np.asarray(v, float))
    def normal(self, u, v, h=2e-4): return self.face * unit(np.cross(self(u + h, v) - self(u - h, v), self(u, v + h) - self(u, v - h)))
    def moved(self, d):
        """The same surface, d further out."""
        return Sheet(lambda u, v: self(u, v) + self.normal(u, v) * d, self.face)

class Car(Kit):
    """The kit plus sheet metal."""
    @contextmanager
    def flip(self, s=1):
        """s=-1 draws on the driver side."""
        self.stack.append(self.stack[-1] @ Matrix.Diagonal((s, 1, 1, 1)))
        try: yield self
        finally: self.stack.pop()

    @contextmanager
    def on(self, sheet, u, v, turn=0, lift=0, up=(0, 0, 1)):
        """Draw something standing on a surface: its front (-y) looks outward, its z points as far up as the surface allows."""
        u, v = np.array([u], float), np.array([v], float); p, n = sheet(u, v)[0], Vector(sheet.normal(u, v)[0]); z = Vector(up); z = (z - n * z.dot(n)).normalized(); x = (-n).cross(z)
        m = Matrix((x, -n, z)).transposed().to_4x4(); m.translation = Vector(p) + n * lift
        self.stack.append(self.stack[-1] @ m @ Matrix.Rotation(math.radians(turn), 4, 'Y'))
        try: yield self
        finally: self.stack.pop()

    def emit(self, P, N, T, col, m='plain', gloss=0, glow=0):
        """Triangles T with their own normals."""
        if not len(T): return
        W = np.array(self.stack[-1]); R = np.linalg.inv(W[:3, :3]).T; p = (P @ W[:3, :3].T + W[:3, 3])[T]; n = unit(N @ R.T)[T]
        if np.linalg.det(W[:3, :3]) < 0: p, n = p[:, ::-1], n[:, ::-1]
        keep = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) > 1e-9; p, n = p[keep].reshape(-1, 3), n[keep].reshape(-1, 3)
        c = lin(col) if isinstance(col, str) else np.array(col); C = np.tile(c, (len(p), 1)) if c.ndim == 1 else c[T][keep].reshape(-1, 3); u = self.cur; full = lambda v, t='f': np.full(len(p), v, t)
        u.P.append(p.astype('f')); u.N.append(n.astype('f')); u.C.append(C.astype('f')); u.gloss.append(full(gloss)); u.glow.append(full(glow)); u.mat.append(full(MATERIALS[m], 'u1')); u.small.append(full(self.is_small, '?'))

    def cut(self, sheet, outline, holes=(), creases=(), step=(.12, .08), gap=GAP, roll=ROLL, lip=.010, turns=2, sides=(1, -1), hem=True, lift=0, depth=None, **mat):
        """A panel cut out of a surface along `outline`, with a rolled edge that disappears into the groove.
        holes: outlines left open; their edges roll in as well, `depth` deep. creases: lines that split the panel into faces of their own."""
        mat = {**PAINT, **mat}; sheet = sheet.moved(lift) if lift else sheet; loops = [inset(outline, gap / 2 + roll)] + [inset(h, -(gap / 2 + roll)) for h in holes]; loops = [q if area(q) * (1 if i == 0 else -1) > 0 else q[::-1] for i, q in enumerate(loops)]
        flat, back, (nu, nv) = self.spread(sheet, loops[0].min(0), loops[0].max(0), step); loops = [self.refine(q, flat) for q in loops]; L = [flat(q) for q in loops]; folds = [flat(self.refine(np.asarray(c, float), flat, False)) for c in creases]
        gu, gv = np.meshgrid(np.arange(math.ceil(nu)) + .5, np.arange(math.ceil(nv)) + .5); gu = (gu + (np.arange(gv.shape[0]) % 2 - .5)[:, None] * .5) * nu / math.ceil(nu); Q = np.stack([gu.ravel(), gv.ravel() * nv / math.ceil(nv)], 1)
        within = lambda q: inside(L[0], q) & ~np.any([inside(h, q) for h in L[1:]] or [np.zeros(len(q), bool)], axis=0); Q = Q[within(Q)]
        if len(Q): Q = Q[cKDTree(np.vstack(L + [fine(f, .3, False) for f in folds])).query(Q)[0] > .42]
        edges, k = [], 0
        for q in L: m = len(q); edges += [(k + i, k + (i + 1) % m) for i in range(m)]; k += m
        for f in folds: m = len(f); edges += [(k + i, k + i + 1) for i in range(m - 1)]; k += m
        V, E, F, _, own, _ = delaunay_2d_cdt([Vector(p) for p in np.vstack(L + folds + [Q])], edges, [], 0, 1e-6); V = np.array([(v.x, v.y) for v in V]); F = np.array([f for f in F if len(f) == 3]); F = F[within(V[F].mean(1))]; V = back(V)
        part = self.regions(F, {tuple(sorted(e)) for e, o in zip(E, own) if o}); P, N = sheet(V[:, 0], V[:, 1]), sheet.normal(V[:, 0], V[:, 1]); T = unit(np.cross(N, [.31, .23, .92])); B = np.cross(N, T); parts = []
        for i in range(part.max() + 1): a = i * 2.4; parts.append((P, unit(N + (T * math.cos(a) + B * math.sin(a)) * .014 * (i > 0)), F[part == i] if sheet.face > 0 else F[part == i][:, ::-1], mat))      # a hair's turn of the light keeps neighboring faces apart
        if hem: parts += [(*self.hem(sheet, q, roll, lip if i == 0 or depth is None else depth, turns), mat) for i, q in enumerate(loops)]
        for s in sides:
            with self.flip(s):
                for p, n, f, m in parts: self.emit(p, n, f, **m)
        return self

    def regions(self, F, walls):
        """Numbers the parts of a panel that lie between its creases."""
        seen, a, b = {}, [], []
        for i, f in enumerate(F.tolist()):
            for e in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
                e = tuple(sorted(e))
                if e in walls: continue
                if e in seen: a.append(seen[e]); b.append(i)
                else: seen[e] = i
        return connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(len(F), len(F))), directed=False)[1]

    def floor_of(self, sheet, hole, deep, step=(.09, .09), sides=(1, -1), **mat):
        """The bottom of a recess behind a hole in a panel."""
        return self.cut(sheet.moved(-deep), hole, step=step, gap=-.03, roll=0, hem=False, sides=sides, **{**DARK, **mat})

    def spread(self, sheet, lo, hi, step, bend=.15, n=40):
        """Point density for a panel: `step` apart where it is flat, closer where it bends. Returns a map to a plane where points are 1 apart, the way back, and the size of that plane."""
        ax = [np.linspace(lo[i], hi[i], n) for i in (0, 1)]; gu, gv = np.meshgrid(*ax, indexing='ij'); N = np.nan_to_num(sheet.normal(gu.ravel(), gv.ravel())).reshape(n, n, 3); C = []
        for i in (0, 1): turn = np.linalg.norm(np.diff(N, axis=i), axis=2); rate = np.percentile(turn, 85, axis=1 - i) / bend; C.append(np.concatenate([[0], np.cumsum(np.maximum((hi[i] - lo[i]) / (n - 1) / step[i], rate))]))
        return lambda q: np.stack([np.interp(q[:, i], ax[i], C[i]) for i in (0, 1)], 1), lambda q: np.stack([np.interp(q[:, i], C[i], ax[i]) for i in (0, 1)], 1), (C[0][-1], C[1][-1])

    def refine(self, q, flat, closed=True):
        """More points on a line wherever two neighbors lie more than one step apart."""
        w = flat(q); n = len(q); out = []
        for i in range(n if closed else n - 1): a, b = q[i], q[(i + 1) % n]; m = max(1, math.ceil(np.linalg.norm(w[(i + 1) % n] - w[i]) / 1.15)); out += [a + (b - a) * j / m for j in range(m)]
        return np.array(out if closed else out + [q[-1]])

    def hem(self, sheet, q, roll, lip, turns):
        """The rounded edge of a panel, and the flange behind it."""
        P, N = sheet(q[:, 0], q[:, 1]), sheet.normal(q[:, 0], q[:, 1]); T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); B = unit(np.cross(T, N)) * sheet.face; rings = []
        for j in range(turns + 1): a = math.pi / 2 * j / turns; rings.append((P + B * roll * math.sin(a) - N * roll * (1 - math.cos(a)), N * math.cos(a) + B * math.sin(a)))
        rings.append((rings[-1][0] - N * lip, B)); m = len(q); i = np.arange(m); j = (i + 1) % m; F = []
        for r in range(len(rings) - 1): a, b = r * m, (r + 1) * m; F += [np.stack([i + a, i + b, j + b], 1), np.stack([i + a, j + b, j + a], 1)]
        F = np.concatenate(F); return np.concatenate([r[0] for r in rings]), np.concatenate([r[1] for r in rings]), F if sheet.face > 0 else F[:, ::-1]

    def bead(self, sheet, line, w=.012, h=.006, r=None, closed=False, sides=(1, -1), sink=.012, shift=0, lift=0, step=.03, arc=2, **mat):
        """A strip of trim with a rounded back, laid on a surface along `line`: seals, frames, arch lips."""
        r = min(w / 2, h) * .95 if r is None else r; q = fine(line, step, closed); P, N = sheet(q[:, 0], q[:, 1]), sheet.normal(q[:, 0], q[:, 1]); prof = [(-w / 2, -sink, -1, 0)]
        prof += [(-w / 2 + r - r * math.cos(a), h - r + r * math.sin(a), -math.cos(a), math.sin(a)) for a in np.linspace(0, math.pi / 2, arc + 1)]; prof += [(w / 2 - r + r * math.sin(a), h - r + r * math.cos(a), math.sin(a), math.cos(a)) for a in np.linspace(0, math.pi / 2, arc + 1)] + [(w / 2, -sink, 1, 0)]
        self.sweep(P + N * lift, N, prof, closed, sides, shift, **{**PAINT, **mat}); return self

    def seam(self, sheet, line, closed=False, sides=(1, -1), w=.036, deep=.012):
        """The dark bottom of a groove."""
        q = fine(line, .05, closed); self.sweep(sheet(q[:, 0], q[:, 1]), sheet.normal(q[:, 0], q[:, 1]), [(-w / 2, -deep, 0, 1), (w / 2, -deep, 0, 1)], closed, sides, cap=False, **DARK); return self

    def dish(self, sheet, u, v, ru, rv, deep, floor=.02, p=4, n=28, rings=5, sides=(1, -1), **mat):
        """A hollow behind a hole in a panel: `floor` below the surface at its rim, `deep` further in the middle."""
        a = np.arange(n) * math.tau / n; r = (np.abs(np.cos(a)) ** p + np.abs(np.sin(a)) ** p) ** (-1 / p); q = np.linspace(0, 1, rings + 1)[:, None]; U, V = u + ru * q * r * np.cos(a), v + rv * q * r * np.sin(a)
        bowl = Sheet(lambda x, y: sheet(x, y) - sheet.normal(x, y) * (floor + deep * (1 - np.clip(((np.abs((x - u) / ru)) ** p + (np.abs((y - v) / rv)) ** p) ** (2 / p), 0, 1.2)))[..., None], sheet.face)
        i, j = np.meshgrid(np.arange(rings), np.arange(n), indexing='ij'); a, b, c, d = (i * n + j).ravel(), (i * n + (j + 1) % n).ravel(), ((i + 1) * n + (j + 1) % n).ravel(), ((i + 1) * n + j).ravel(); F = np.concatenate([np.stack([a, d, c], 1), np.stack([a, c, b], 1)]); F = F if sheet.face > 0 else F[:, ::-1]
        for s in sides:
            with self.flip(s): self.emit(bowl(U, V).reshape(-1, 3), bowl.normal(U, V).reshape(-1, 3), F, **{**PAINT, **mat})
        return self

    def sweep(self, P, N, prof, closed=False, sides=(1, -1), shift=0, cap=True, **mat):
        """Pull a profile along a line in space. prof: (across, up, normal across, normal up)."""
        n = len(P); T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else unit(np.gradient(P, axis=0)); B = unit(np.cross(T, N)); N = unit(np.cross(B, T)); prof = np.array(prof, float); m = len(prof)
        V = P[:, None] + B[:, None] * (prof[None, :, 0:1] + shift) + N[:, None] * prof[None, :, 1:2]; M = unit(B[:, None] * prof[None, :, 2:3] + N[:, None] * prof[None, :, 3:4]); F = []
        for i in range(n if closed else n - 1):
            a, b = i * m, ((i + 1) % n) * m
            for j in range(m - 1): F += [(a + j, b + j + 1, b + j), (a + j, a + j + 1, b + j + 1)]
        V, M, F = V.reshape(-1, 3), M.reshape(-1, 3), np.array(F); parts = [(V, M, F)]
        if cap and not closed:
            for i, s in ((0, -1), (n - 1, 1)): v = V[i * m:(i + 1) * m]; f = np.array([(0, j, j + 1) for j in range(1, m - 1)]); parts.append((v, np.tile(T[i] * s, (m, 1)), f if s > 0 else f[:, ::-1]))
        for s in sides:
            with self.flip(s):
                for v, nn, f in parts: self.emit(v, nn, f, **mat)
        return self

    def loft(self, G, closed=True, caps=True, sides=(1,), crisp=40, **mat):
        """Skin over rows of points (rows x points x 3). Edges sharper than `crisp` degrees stay sharp."""
        G = np.asarray(G, float); n, m = G.shape[:2]; V = [tuple(p) for p in G.reshape(-1, 3)]; F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m if closed else m - 1)]
        if caps and closed: F += [tuple(range(m)), tuple(range((n - 1) * m, n * m))]
        for s in sides:
            with self.flip(s): self.mesh(V, F, smooth=crisp, **{**PAINT, **mat})
        return self


# ---------- the ring: everything below the windows, once around the car ----------
class Ring:
    """A plan curve from the nose along the passenger side to the tail. Length along it is t; the driver side is its mirror image."""
    def __init__(self, points):
        P = hug(points, 4000); s = lengths(P); self.L = s[-1]; t = np.linspace(0, self.L, 1600); P = np.stack([np.interp(t, s, P[:, i]) for i in (0, 1)], 1); self.t, self.P = t, P
        self.c = CubicSpline(t, P, bc_type=(((1, (1., 0.)), (1, (-1., 0.))))); i = int(np.argmax(P[:, 0])); self.wide = t[i]; self.i = i
    def side(self, y): i = np.argsort(self.P[:, 1]); return np.interp(y, self.P[i, 1], self.t[i])                  # t beside the car at y
    def nose(self, x): return np.interp(x, self.P[:self.i, 0], self.t[:self.i])                                     # t at the front at x
    def tail(self, x): return np.interp(-np.asarray(x, float), -self.P[self.i:, 0], self.t[self.i:])                # t at the back at x
    def turned(self, deg): """Where the plan curve faces `deg` degrees away from the side, + toward the front."""; o = self.out(self.t); return float(np.interp(-deg, -np.degrees(np.arctan2(o[:, 1], o[:, 0])), self.t))
    def out(self, t): d = self.c(t, 1); return unit(np.stack([-d[..., 1], d[..., 0]], -1))
    def place(self, t, f):
        """f(t, point, outward) for the passenger side, mirrored for the rest of the way around."""
        q = np.mod(t + self.L, 2 * self.L) - self.L; s = np.where(q < 0, -1., 1.); q = np.abs(q); P = f(q, self.c(q), self.out(q)); return P * np.stack([s, np.ones_like(s), np.ones_like(s)], -1)


# ---------- the hood: a raised middle, a shallow valley on each side, and a soft nose ----------
_hood = hug([(.50, 1.236), (.70, 1.246), (.95, 1.256), (1.2, 1.262), (1.427, 1.260), (1.594, 1.250), (1.719, 1.236), (1.813, 1.210), (1.867, 1.170), (1.888, 1.115), (1.890, 1.060), (1.886, 1.000), (1.882, .95)], 3000); _hs = lengths(_hood)
_nose = through([0, .25, .38, .50, .60, .70, .78, .86], [1.889, 1.885, 1.873, 1.833, 1.794, 1.751, 1.701, 1.615])       # how far forward the nose reaches at x
_shut = through([.60, .735, 1.0, 1.275, 1.51, 1.72, 1.95], [.808, .803, .790, .777, .772, .772, .772])                    # half the width of the hood at y
_edge = through([.60, .735, 1.0, 1.275, 1.51, 1.656, 1.95], [.010, .022, .066, .100, .128, .142, .150])                    # how much lower the hood is there than in the middle
_dip = through([.60, .735, 1.0, 1.275, 1.51, 1.656, 1.95], [.008, .012, .030, .042, .050, .054, .056])                     # depth of the valley

def hood(x, s):
    a = np.abs(x); y0, z0 = np.interp(s, _hs, _hood[:, 0]), np.interp(s, _hs, _hood[:, 1]); y = y0 - (1.889 - _nose(a)) * smooth(y0, 1.22, 1.87); ridge, soft = .335 + .05 * smooth(y, .9, 1.6), .032 + .13 * smooth(y, 1.47, 1.76)
    step = smooth(a, ridge - soft, ridge + soft); q = np.clip((a - .60) / (_shut(y) - .60), 0, None); return np.stack([x, y, z0 - .008 * np.minimum(a / .33, 1) ** 2 - (_dip(y) - .008) * step - (_edge(y) - _dip(y)) * q ** 2.2], -1)
HOOD = Sheet(hood)

def hood_s(x, y): """Length along the hood at which it passes y."""; s = np.linspace(0, _hs[-1], 1500); return np.interp(y, np.maximum.accumulate(hood(np.full_like(s, x), s)[:, 1] + s * 1e-7), s)
def brow(x): """Lower edge of the hood: lower in the middle, higher over the lamps."""; return 1.012 + .052 * smooth(np.abs(x), .36, .70)
def hood_drop(x):
    s = np.linspace(_hs[-1] * .55, _hs[-1], 1500); z = hood(np.full_like(s, x), s)[:, 2]; return np.interp(-brow(x), -z, s)
def _shut_line():
    """The gap around the hood, from the cowl along the fender, around the corner and across the nose."""
    side = [(float(_shut(y)), hood_s(float(_shut(y)), y)) for y in np.linspace(.70, 1.600, 40)]; front = [(x, hood_drop(x)) for x in np.linspace(.700, 0, 40)]; a, b = np.array(side[-1]), np.array(front[0]); c = np.array([a[0] - .002, b[1] + .004]); t = np.linspace(0, 1, 16)[1:-1, None]
    return np.vstack([side, (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b, front])
SHUT = _shut_line()


# ---------- the ring ----------
RING = Ring([(0, 1.930), (.14, 1.930), (.30, 1.926), (.44, 1.909), (.60, 1.863), (.74, 1.808), (.842, 1.750), (.892, 1.667), (.908, 1.552), (.909, 1.385), (.906, 1.15), (.903, .80), (.902, .40), (.902, 0), (.902, -.50), (.901, -1.0),
             (.898, -1.40), (.892, -1.70), (.884, -1.88), (.878, -1.965), (.868, -2.022), (.838, -2.052), (.78, -2.063), (.62, -2.068), (.30, -2.072), (.12, -2.073), (0, -2.073)])
_door = [(-.085, .372), (-.034, .382), (.008, .424), (.021, .484), (.020, .545), (.008, .602), (-.004, .655)]           # from the sill up: (outward, height)
_bump = [(-.20, .392), (-.13, .398), (-.062, .430), (-.020, .490), (-.002, .555), (0, .615), (-.004, .675)]
_back = [(-.16, .500), (-.08, .502), (-.022, .520), (0, .560), (.004, .605), (.002, .650), (0, .690)]

def _ring_net():
    """Sections all the way around, blended into one soft surface. Returns outward offset and height over (t, w); w is the length up the section, about equal to the height."""
    side, nose, tail = RING.side, RING.nose, RING.tail; at = [0, nose(.42), nose(.62), nose(.80), side(1.636), side(1.275), side(1.0), side(.70), side(-.2), side(-1.2), side(-1.75), side(-1.95), tail(.80), tail(.60), RING.L]
    low = [_bump, _bump, _bump, _bump, _bump, _door, _door, _door, _door, _door, _door, _back, _back, _back, _back]; lean = [-.050, -.052, -.058, -.058, -.040, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]          # the lamps sit further back than the bumper
    start = [.80, .80, .80, .82, .86, .90, .98, 1.085, 1.095, 1.095, 1.095, 1.09, 1.08, 1.08, 1.08]; slope = [80, 80, 78, 66, 50, 30, 32, 34, 34, 34, 34, 44, 72, 76, 78]                                  # where the shoulder starts to turn in, and how steep it still is at the top
    P = HOOD(SHUT[:, 0], SHUT[:, 1]); d = np.linalg.norm(P[:, None, :2] - RING.P[None], axis=2); i = d.argmin(1); o = ((P[:, :2] - RING.P[i]) * RING.out(RING.t[i])).sum(1); k = np.argsort(RING.t[i]); tt, oo, zz = RING.t[i][k], o[k], P[k, 2]; tt = tt + np.arange(len(tt)) * 1e-7
    t = np.concatenate([np.linspace(0, side(.70), 260), np.linspace(side(.70), side(-1.9), 120)[1:], np.linspace(side(-1.9), RING.L, 120)[1:]]); belt = through([side(.62), side(.2), side(-1.9), tail(.80), tail(.70), RING.L], [1.258, 1.262, 1.262, 1.262, 1.262, 1.262]); inn = through([side(.62), side(.2), side(-1.7), side(-1.93), tail(.80), tail(.74), RING.L], [-.089, -.088, -.086, -.078, -.026, -.014, -.012])
    front = t <= side(.735); end_o, end_z = np.where(front, np.interp(t, tt, oo), inn(t)), np.where(front, np.interp(t, tt, zz), belt(t)); blend = smooth(t, side(.80), side(.70)); end_o, end_z = end_o * (1 - blend) + inn(t) * blend, end_z * (1 - blend) + belt(t) * blend
    f = lambda v: through(at, v)(t); lows = np.stack([np.stack([f([q[j][c] for q in low]) for c in (0, 1)], -1) for j in range(7)], 1); ln, st, sl = f(lean), f(start), np.radians(f(slope)); st = np.minimum(st, end_z - .05); h = end_z - st
    a = np.stack([ln, st], -1); e = np.stack([end_o, end_z], -1); b = a + np.stack([0 * h, h * .55], -1); c = e - np.stack([-np.cos(sl), np.sin(sl)], -1) * (np.minimum(h, .16) * .50)[:, None]; q = np.linspace(0, 1, 7)[None, :, None]; roll = (1 - q) ** 3 * a[:, None] + 3 * q * (1 - q) ** 2 * b[:, None] + 3 * q * q * (1 - q) * c[:, None] + q ** 3 * e[:, None]
    mid = np.stack([np.stack([ln * smooth(z, .70, .90) - .002 * (1 - smooth(z, .66, .80)), .70 + (st - .70) * z0], -1) for z0, z in ((.12, .72), (.5, .80))], 1); net = np.concatenate([lows, mid, roll], 1); m = net.shape[1]
    knots = np.concatenate([np.zeros(3), np.linspace(0, 1, m - 2), np.ones(3)]); B = BSpline(knots, np.eye(m), 3)(np.linspace(0, 1, 420)); G = np.einsum('vj,tjc->tvc', B, net); s = np.concatenate([np.zeros((len(t), 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2), 1)], 1)
    w = np.linspace(.30, 1.36, 460); O, Z = np.empty((len(t), len(w))), np.empty((len(t), len(w))); top = np.empty(len(t))
    for i in range(len(t)):
        z0 = np.interp(.80, G[i, :, 1], s[i]); ww = s[i] - z0 + .80; top[i] = ww[-1]; k = 60; ends = [(ww[0], G[i, 0], G[i, 0] - G[i, 1]), (ww[-1], G[i, -1], G[i, -1] - G[i, -2])]       # run straight on past both ends, so that neighbors can tuck under
        more = [np.concatenate([[ends[0][1] + ends[0][2] / np.linalg.norm(ends[0][2]) * .4], G[i], [ends[1][1] + ends[1][2] / np.linalg.norm(ends[1][2]) * .4]]), np.concatenate([[ww[0] - .4], ww, [ww[-1] + .4]])]; O[i], Z[i] = np.interp(w, more[1], more[0][:, 0]), np.interp(w, more[1], more[0][:, 1])
    return RectBivariateSpline(t, w, O), RectBivariateSpline(t, w, Z), through(t[::3], top[::3])
_O, _Z, TOP = _ring_net()

def arch(dy, z, rear):
    """1 on the edge of a wheel opening, larger outside it: a square arch with soft corners, open further toward the bumper."""
    ahead = dy * (-1 if rear else 1); wide = .478 + (.030 if rear else -.014) * smooth(ahead, -.15, .35); h = np.clip(z - .40, 0, None); return ((np.abs(dy) / wide) ** 3.0 + (h / .516) ** 3.0) ** (1 / 3.0)
def flare(y, z):
    """The fenders swell out around the wheels."""
    out = 0.
    for c, rear in ((AXLE, False), (-AXLE, True)): q = arch(y - c, z, rear); k = 1 - smooth(q, 1.10, 1.56); out = out + .030 * k * (1 - .5 * smooth(z, .62, .44) * (q > 0))
    return out
def ring(t, w):
    def f(q, c, n): o, z = _O.ev(q, w), _Z.ev(q, w); o = o + flare(c[..., 1], z) * smooth(c[..., 0], .74, .87); return np.stack([c[..., 0] + n[..., 0] * o, c[..., 1] + n[..., 1] * o, z], -1)
    return RING.place(t, f)
BODY = Sheet(ring, -1)

def up_to(t, z):
    """w at which the ring passes height z."""
    t = np.asarray(t, float); q = np.abs(np.mod(t + RING.L, 2 * RING.L) - RING.L); w = np.asarray(z, float) + 0 * t
    for _ in range(12): w = np.clip(w + np.clip((z - _Z.ev(q, w)) / np.maximum(_Z.ev(q, w, dy=1), .25), -.05, .05), .31, 1.35)
    return w
def beside(points): """(y, z) beside the car to places on the ring."""; P = np.asarray(points, float)[:, :2]; t = RING.side(P[:, 0]); return np.stack([t, up_to(t, P[:, 1])], 1)
def _across(points, t):
    """(x, z) seen from the front or the back to places on the ring."""
    out = []
    for x, z in np.asarray(points, float)[:, :2]:
        w = up_to(t, np.full_like(t, z)); q = BODY(t, w)[:, 0]; q = np.interp(abs(x), q, t) if q[-1] > q[0] else np.interp(-abs(x), -q, t); out.append((q, float(up_to(q, z))))
    return np.array(out)
def before(points): P = np.asarray(points, float); Q = _across(P, np.linspace(0, RING.side(1.60), 300)); Q[:, 0] *= np.where(P[:, 0] < 0, -1, 1); return Q
def behind(points): P = np.asarray(points, float); Q = _across(P, np.linspace(RING.side(-1.99), RING.L, 300)); Q[:, 0] = np.where(P[:, 0] < 0, 2 * RING.L - Q[:, 0], Q[:, 0]); return Q


# ---------- above the belt: side glass and tail glass lean in, the roof floats on top ----------
CABIN = Ring([(0, 1.02), (.3, 1.02), (.66, 1.01), (.775, .98), (.804, .90), (.808, .70), (.812, .35), (.813, -.1), (.812, -.7), (.809, -1.3), (.802, -1.70), (.796, -1.88), (.788, -1.97), (.772, -2.020), (.735, -2.042), (.66, -2.050), (.40, -2.056), (.15, -2.058), (0, -2.058)])
BELT, GUTTER = 1.285, 1.718
def _lean(t): return through([0, CABIN.side(-1.75), CABIN.side(-1.93), CABIN.tail(.74), CABIN.tail(.60), CABIN.L], [.216, .216, .200, .142, .128, .126])(t)
def cabin(t, z): return CABIN.place(t, lambda q, c, n: (lambda o: np.stack([c[..., 0] + n[..., 0] * o, c[..., 1] + n[..., 1] * o, z + 0 * q], -1))(-(z - BELT) * _lean(q) + .16 * (z - BELT + .06) * (GUTTER + .06 - z)))
HOUSE = Sheet(cabin, -1)
def over(points): """(y, z) beside the cabin."""; P = np.asarray(points, float); return np.stack([CABIN.side(P[:, 0]), P[:, 1]], 1)
def over_tail(points): """(x, z) on the tail glass."""; P = np.asarray(points, float); o = -(P[:, 1] - BELT) * _lean(CABIN.tail(np.abs(P[:, 0]))); return np.stack([np.where(P[:, 0] >= 0, CABIN.tail(np.abs(P[:, 0])), 2 * CABIN.L - CABIN.tail(np.abs(P[:, 0]))), P[:, 1]], 1)

_rs = hug([(.7215, 1.690), (.7215, 1.715), (.724, 1.738), (.722, 1.762), (.711, 1.785), (.688, 1.804), (.645, 1.818), (.57, 1.826), (.40, 1.8315), (.20, 1.8345), (.06, 1.835), (0, 1.835)], 1500)[::-1]; _ra = lengths(_rs); ROOF_W = _ra[-1]
_rise = through([-2.16, -2.09, -2.02, -1.93, -1.82, -1.65, -1.4, -.9, -.45, -.18, .02, .16, .27, .345, .385, .42], [.16, .42, .67, .85, .945, .985, 1, 1.02, 1, .945, .845, .72, .56, .38, .235, .05])
_slim = through([-2.1, -1.9, -1.4, -.4, .2, .4], [.700, .7085, .7195, .7225, .7185, .714])                                        # the roof is a little narrower at both ends
def roof(y, a):
    q = np.abs(a); x, z = np.interp(q, _ra, _rs[:, 0]), np.interp(q, _ra, _rs[:, 1]); x = x * _slim(y) / .7225; return np.stack([x * np.sign(a), y - .088 * (x / .70) ** 2.4 * smooth(y, -.35, .385), 1.715 + (z - 1.715) * np.where(z > 1.715, _rise(y), 1)], -1)
ROOF = Sheet(roof, -1)

def shield(a, h):
    """The windshield: a from edge to edge (-1..1), h from the cowl (0) to the roof (1)."""
    x = a * (.706 - .078 * h); y = (.775 - .086 * np.abs(a) ** 2.2) * (1 - h) + (.372 - .080 * np.abs(a) ** 2.2) * h; k = .014 * 4 * h * (1 - h); return np.stack([x, y + .74 * k, 1.258 + (1.724 - 1.258) * h + .67 * k], -1)
SHIELD = Sheet(shield, -1)
def pillar(c, h):
    """The front pillar: rolls from the edge of the windshield (c = 0) around to the front edge of the door (c = 1)."""
    A = shield(np.ones_like(h), h); z = A[..., 2]; y = .700 - .412 * h; B = cabin(CABIN.side(y), z); ax = unit(shield(np.ones_like(h), h) - shield(np.full_like(h, .98), h)); k = .60 * np.linalg.norm(B - A, axis=-1, keepdims=True); c = c[..., None]
    return (1 - c) ** 3 * A + 3 * c * (1 - c) ** 2 * (A + ax * k) + 3 * c * c * (1 - c) * (B + np.array([.012, 1, 0]) * k) + c ** 3 * B
PILLAR = Sheet(pillar, -1)


# ---------- where one panel ends and the next begins: y at height z ----------
def lines(f, z0, z1, n=14): z = np.linspace(z0, z1, n); return np.stack([f(z), z], 1)
def sharp(P): return [(*p[:2], 0) for p in P]                                                                           # points whose corners must not be rounded
CUT_A = .718                                                                                                             # fender | front door
CUT_B = through([.36, .50, .70, .95, 1.14, 1.20, 1.262, 1.72], [-.206, -.210, -.232, -.246, -.238, -.240, -.264, -.287])      # front door | rear door
CUT_C = through([.80, .95, 1.09, 1.17, 1.262, 1.72], [-1.146, -1.146, -1.128, -1.116, -1.146, -1.130])                        # rear door | quarter
CUT_D = -1.905                                                                                                           # quarter | corner
CREASE, SILL, WAIST = .652, .386, 1.258
GATE = through([.70, .727, 1.262, 1.72], [.6235, .622, .593, .4945])                                                      # half the width of the tailgate at z
LIP = 1.075                                                                                                              # width of the lip around the wheel openings

def arch_line(q, rear, n=44, foot=.385):
    """The outline of a wheel opening, from its rear foot over the wheel to its front foot. q > 1 lies further out."""
    c = -AXLE if rear else AXLE; a = np.linspace(math.pi, 0, n); lo, hi = np.zeros(n), np.full(n, 2.)
    for _ in range(40): r = (lo + hi) / 2; big = arch(r * np.cos(a), .40 + r * np.sin(a), rear) > q; hi, lo = np.where(big, r, hi), np.where(big, lo, r)
    P = np.stack([c + r * np.cos(a), .40 + r * np.sin(a)], 1); return np.vstack([[P[0, 0], foot], P, [P[-1, 0], foot]])
def between(P, axis, lo, hi): return P[(P[:, axis] > lo) & (P[:, axis] < hi)]
FRONT, REAR = arch_line(LIP, False), arch_line(LIP, True)
def at_z(P, z): """Where a rising line passes height z."""; i = np.argsort(P[:, 1]); return float(np.interp(z, P[i, 1], P[i, 0]))
_ahead, _behind = FRONT[FRONT[:, 0] > AXLE + .3], REAR[REAR[:, 0] < -AXLE - .3]                                          # the sides of the openings that face the bumpers

LAMP = (.600, .990)                                                                                                      # middle of the headlights (x, z)
EYE = before([(.770, 1.046), (.702, .856)])                                                                              # outer edge of the headlight glass, where the fender ends
JOIN = beside([(at_z(_ahead, .79), .79)])[0]                                                                             # where fender and bumper meet at the wheel


# ---------- sheet metal ----------
def doors(k):
    b = lines(CUT_B, CREASE, WAIST); low = lines(CUT_B, SILL, CREASE, 6); foot = dict(lift=.005, gap=.003, roll=.007)
    k.cut(BODY, beside(rounded([(CUT_A, CREASE, .006), (CUT_A, WAIST, .012), *sharp(b[::-1])], .006)), holes=[handle_hole(HANDLES[0])], step=(.075, .035)); k.cut(BODY, beside(rounded([(CUT_A, SILL), (CUT_A, CREASE), *sharp(low[::-1])], .006)), step=(.075, .03), **foot)
    r = REAR[(REAR[:, 0] > -1.146) & (np.arange(len(REAR)) > len(REAR) // 2)]; up, down = r[r[:, 1] > CREASE], r[r[:, 1] <= CREASE]; knee = (at_z(r, CREASE), CREASE, 0); c = lines(CUT_C, float(up[0, 1]) + .02, WAIST, 10)
    k.cut(BODY, beside(rounded([*sharp(b), *sharp(c[::-1]), *sharp(up), knee], 0)), holes=[handle_hole(HANDLES[1])], step=(.075, .035)); k.cut(BODY, beside(rounded([*sharp(low), knee, *sharp(down[:-1]), (down[-1, 0], SILL, 0)], 0)), step=(.075, .03), **foot)
    for line in (lines(CUT_B, SILL + .03, WAIST), lines(CUT_C, .93, WAIST, 8), [(CUT_A, SILL + .03), (CUT_A, WAIST)], [(CUT_A + .06, CREASE), (at_z(r, CREASE), CREASE)]): k.seam(BODY, beside(line))

def quarters(k):
    r = REAR[(REAR[:, 0] < -1.146) & (np.arange(len(REAR)) < len(REAR) * .7) & (REAR[:, 1] > .725)]; c = lines(CUT_C, float(r[-1, 1]) + .02, WAIST, 10); line = beside(rounded([*sharp(c), (CUT_D, WAIST, .012), (CUT_D, .725, .012), *sharp(r)], .012))
    flap = beside(rounded([(-1.473, 1.027), (-1.270, 1.027), (-1.270, 1.170), (-1.473, 1.170)], .032, 6, .02)); k.cut(BODY, line, holes=[flap], step=(.06, .035), sides=(1,)); k.cut(BODY, flap, step=(.05, .04), gap=.005, roll=.004, sides=(1,)); k.seam(BODY, flap, True, sides=(1,))
    k.cut(BODY, line, step=(.06, .035), sides=(-1,)); k.seam(BODY, beside([(CUT_D, .74), (CUT_D, WAIST)]))

def fenders(k):
    t0 = float(RING.side(CUT_A)); t = np.linspace(t0, EYE[0, 0], 44)[1:-1]; top = np.stack([t, TOP(t) - .002], 1); r = FRONT[FRONT[:, 1] > CREASE]; r = r[(r[:, 0] < AXLE) | (r[:, 1] > .80)]
    k.cut(BODY, rounded([(t0, up_to(t0, CREASE), .006), (t0, float(TOP(t0)) - .004, .012), *sharp(top), (*EYE[0], .008), (*EYE[1], .008), (*JOIN, 0), *sharp(beside(r)[::-1]), (*beside([(at_z(FRONT[:len(FRONT) // 2], CREASE), CREASE)])[0], 0)], .006), holes=[beside(VENT)], step=(.05, .035), depth=.012)
    d = FRONT[: len(FRONT) // 2]; d = d[d[:, 1] < CREASE]; k.cut(BODY, beside(rounded([(CUT_A, SILL), (CUT_A, CREASE), (at_z(FRONT[:len(FRONT) // 2], CREASE), CREASE, 0), *sharp(d[::-1][:-1]), (d[0, 0], SILL)], .006)), step=(.05, .03), lift=.005, gap=.003, roll=.007)
    k.seam(BODY, [(t0, 1.1), (t0, float(TOP(t0)))]); k.seam(BODY, np.vstack([top[:, :], EYE, [JOIN]]), w=.04)

def lips(k):
    """The flat band around each wheel opening, turned in toward the wheel."""
    for rear in (False, True):
        a, b = arch_line(1.0, rear), arch_line(LIP, rear); k.cut(BODY, beside(np.vstack([a, b[::-1]])), step=(.05, .05), gap=.003, roll=.010, lip=.05, turns=4, lift=.004); k.seam(BODY, beside(b), w=.035)

def wells(k):
    """Dark hollows for the wheels."""
    for rear in (False, True):
        c = -AXLE if rear else AXLE; L = arch_line(1.0, rear, 30, .40); q = beside(L); rim = BODY(q[:, 0], q[:, 1]) - BODY.normal(q[:, 0], q[:, 1]) * .035; deep = lambda x, g: np.stack([np.full(len(L), x), c + (L[:, 0] - c) * g, .42 + (L[:, 1] - .42) * g], 1); rows = [rim, deep(.80, 1.03), deep(.66, 1.04), deep(.50, 1.04), deep(.48, 1.0)]; P = np.concatenate(rows); m = len(L)
        mid = np.array([0, c, .42]); N = unit((mid - P) * [0, 1, 1]); i, j = np.meshgrid(np.arange(len(rows) - 1), np.arange(m - 1), indexing='ij'); a = (i * m + j).ravel(); F = np.concatenate([np.stack([a, a + m + 1, a + 1], 1), np.stack([a, a + m, a + m + 1], 1)])
        for s in (1, -1):
            with k.flip(s): k.emit(P, N, F, **DARK); w = np.vstack([rows[-1], [[.48, c, .42]]]); k.emit(w, np.tile([1., 0, 0], (m + 1, 1)), np.array([(m, j + 1, j) for j in range(m - 1)] + [(m, j, j + 1) for j in range(m - 1)]), **DARK)

def hood_and_roof(k):
    loop = np.vstack([SHUT, (SHUT * [-1, 1])[::-1][1:]]); y = lambda x: .935 - .185 * (abs(x) / .80) ** 2.2; back = [(x, hood_s(x, y(x))) for x in np.linspace(-.785, .785, 24)]; keep = hood(loop[:, 0], loop[:, 1])[:, 1] > .762; k.cut(HOOD, rounded([*sharp(loop[keep]), *sharp(back)], 0), step=(.07, .06), sides=(1,))
    w = ROOF_W - .024; k.cut(ROOF, rounded([(-2.10, -w, .06), (.385, -w, .02), (.385, w, .02), (-2.10, w, .06)], .02), step=(.07, .05), sides=(1,), lip=.02)
    x = np.linspace(-.68, .68, 15); A = roof(np.full(15, -2.09), x) - [0, 0, .022]; B = np.stack([x * .97, np.full(15, -1.96), np.full(15, 1.748)], 1); P = np.vstack([A, B]); k.emit(P, np.tile([0, 0, -1.], (30, 1)), np.array([f for i in range(14) for f in ((i, i + 15, i + 16), (i, i + 16, i + 1))]), **DARK)      # underside of the overhang
    # the black trough between hood and windshield
    x = np.linspace(-.765, .765, 21); h = np.array([hood(np.array([q]), np.array([hood_s(q, y(q) + .004)]))[0] for q in x]); g = shield(x / .706, np.full(21, .0)); rows = [h - [0, 0, .012], h * .7 + g * .3 - [0, 0, .030], h * .25 + g * .75 - [0, 0, .026], g + [0, -.012, -.004]]; P = np.concatenate(rows); F = np.array([f for r in range(3) for i in range(20) for f in ((r * 21 + i, r * 21 + 22 + i, r * 21 + 1 + i), (r * 21 + i, r * 21 + 21 + i, r * 21 + 22 + i))]); N = np.tile(unit(np.array([0, .25, 1.])), (len(P), 1)); k.emit(P, N, F, **SATIN)

def cabin_panels(k):
    """Window frames, glass and pillars. All of it is black and flush, so the roof seems to float."""
    top, low = GUTTER - .006, 1.272; pane = dict(step=(.12, .08), lift=-.004, gap=-.012, roll=.002, **GLASS); b, c = lines(CUT_B, low, top, 6), lines(CUT_C, low, top, 6); diag = [(.700 - .412 * h, 1.258 + .466 * h) for h in (.03, .985)]
    w = over(rounded([(-.205, 1.293), (.425, 1.293), (.425, 1.455), (.238, 1.672), (-.218, 1.672)], .022)); k.cut(HOUSE, over(rounded([*sharp(b[::-1]), (*diag[0], .01), (*diag[1], .01)], .01)), holes=[w], step=(.08, .06)); k.cut(HOUSE, w, **pane)
    w = [over(rounded(q, .02)) for q in ([(-.790, 1.293), (-.800, 1.672), (-.366, 1.672), (-.350, 1.293)], [(-1.030, 1.293), (-1.030, 1.672), (-.842, 1.672), (-.835, 1.293)])]; k.cut(HOUSE, over(rounded([*sharp(b), *sharp(c[::-1])], 0)), holes=w, step=(.08, .06))
    for q in w: k.cut(HOUSE, q, **pane)
    k.cut(HOUSE, over(rounded([*sharp(c), (-1.900, top, .015), (-1.915, low, .015)], .015)), step=(.10, .08), **GLASS)
    q = np.vstack([over([(-1.925, low), (-1.910, top)]), over_tail([(.507, top), (.598, low)])]); k.cut(HOUSE, rounded(q, .012), step=(.04, .08), **GLASS)                        # the glass runs around the corner
    k.cut(HOUSE.moved(-.026), np.array([(CABIN.side(.66), 1.235), (CABIN.side(.265), 1.745), (2 * CABIN.L - CABIN.side(.265), 1.745), (2 * CABIN.L - CABIN.side(.66), 1.235)]), hem=False, step=(.16, .25), sides=(1,), **DARK)
    k.cut(SHIELD, rounded([(-.985, .005), (.985, .005), (.985, .985), (-.985, .985)], .03), step=(.12, .10), sides=(1,), gap=.002, roll=.004, **GLASS)
    k.cut(PILLAR, rounded([(.02, -.10), (.985, -.10), (.985, .985), (.02, .985)], 0, step=.05), step=(.12, .10), gap=.002, roll=.004)
    line = np.vstack([over([(.665, 1.266), (CUT_D, 1.266)]), over_tail([(.80, 1.266), (.602, 1.266)])]); k.bead(HOUSE, line, w=.018, h=.004, sink=.02, **SATIN)               # the strip below the windows


# ---------- the face ----------
_block = hug([(1.78, .926), (1.862, .922), (1.888, .917), (1.940, .892), (1.955, .876), (1.960, .85), (1.961, .78), (1.964, .70), (1.963, .60), (1.951, .53), (1.922, .465), (1.87, .418), (1.78, .398), (1.66, .392)], 1200); _bl = lengths(_block)
BLOCK = Sheet(lambda x, s: np.stack([x, np.interp(s, _bl, _block[:, 0]) - .022 * (np.abs(x) / .42) ** 2.2, np.interp(s, _bl, _block[:, 1])], -1))
def ahead(points): """(x, z) on the thick middle of the bumper."""; P = np.asarray(points, float)[:, :2]; return np.stack([P[:, 0], np.interp(-P[:, 1], -_block[:, 1], _bl)], 1)

def housing():
    """The square opening of the right headlight (x, z)."""
    x = np.linspace(.470, .752, 8); return rounded([(.470, .872), (.693, .872), *[(a, brow(a) - .029, .014 if i in (0, 7) else 0) for i, a in reversed(list(enumerate(x)))]], .016, 4)

def face(k):
    t = np.linspace(-EYE[0, 0], EYE[0, 0], 41); top = np.stack([t, TOP(np.abs(t)) - .002], 1)[1:-1]; low = before([(x, .856) for x in np.linspace(.66, 0, 9)]); flipped = lambda P: P * [-1, 1]; eye = before(housing()); grille = before(rounded([(-.400, .929), (.400, .929), (.400, .986), (-.400, .986)], .012, 4))
    k.cut(BODY, rounded([*sharp(flipped(low[:-1])), (*flipped(EYE)[1], .006), (*flipped(EYE)[0], .008), *sharp(top), (*EYE[0], .008), (*EYE[1], .006), *sharp(low)][::-1], .006), holes=[eye, flipped(eye), grille], step=(.06, .045), sides=(1,), depth=.062)
    k.floor_of(BODY, eye, .066, **SATIN); k.floor_of(BODY, grille, .066, sides=(1,)); k.bead(BODY, before([(x, .958) for x in np.linspace(-.40, .40, 17)]), w=.016, h=.002, sink=.03, sides=(1,))
    # the lower bumper on both sides of the block
    x = np.linspace(.70, .40, 9); a = _ahead[_ahead[:, 1] < .785]; under = before([(q, float(np.interp(q, [.40, .55, .70, .84], [.412, .428, .436, .402]))) for q in np.linspace(.79, .40, 12)]); net = before(rounded([(.448, .484), (.612, .484), (.650, .522), (.664, .732), (.448, .742)], .012, 4))
    k.cut(BODY, rounded([*sharp(before([(q, .856) for q in x[::-1]])), (*JOIN, 0), *sharp(beside(a)), *sharp(under)], .006), holes=[net], step=(.045, .035), depth=.03); k.floor_of(BODY, net, .034); k.seam(BODY, np.vstack([low[::-1], EYE[1:], [JOIN]]), w=.04)
    # the block
    slot, intake = ahead(rounded([(-.385, .835), (.385, .835), (.385, .857), (-.385, .857)], .009, 4)), ahead(rounded([(-.372, .622), (.372, .622), (.372, .720), (-.372, .720)], .018, 4))
    k.cut(BLOCK, rounded([(-.426, .02), (.426, .02), (.426, _bl[-1] - .02), (-.426, _bl[-1] - .02)], .03), holes=[slot, intake], step=(.06, .03), roll=.018, gap=0, lip=.09, depth=.045, turns=4, sides=(1,))
    for q in (slot, intake): k.floor_of(BLOCK, q, .048, sides=(1,))


# ---------- the tail ----------
_tub = hug([(-.052, .57), (-.052, .63), (-.052, .678), (-.046, .698), (-.030, .705), (-.012, .696), (-.002, .668), (.003, .60), (-.002, .54), (-.016, .49), (-.060, .447), (-.16, .425)], 1000); _tl = lengths(_tub); _rim = int(np.argmax(_tub[:, 1]))
STERN = Ring([(0, -1.94), (.40, -1.94), (.57, -1.94), (.603, -1.96), (.603, -2.03), (.603, -2.13), (.602, -2.19), (.590, -2.232), (.555, -2.248), (.44, -2.255), (.20, -2.262), (0, -2.262)])
TUB = Sheet(lambda t, s: STERN.place(t, lambda q, c, n: (lambda o: np.stack([c[..., 0] + n[..., 0] * o, c[..., 1] + n[..., 1] * o, np.interp(s, _tl, _tub[:, 1])], -1))(np.interp(s, _tl, _tub[:, 0]))))
def astern(points): """(x, z) on the back of the bumper."""; P = np.asarray(points, float)[:, :2]; t = STERN.tail(np.abs(P[:, 0])); return np.stack([np.where(P[:, 0] < 0, 2 * STERN.L - t, t), np.interp(-P[:, 1], -_tub[_rim:, 1], _tl[_rim:])], 1)
CAP = Sheet(lambda t, w: BODY(t, w) + BODY.normal(t, w) * (.006 + .020 * smooth(np.minimum(t, 2 * RING.L - t), RING.side(-1.93), RING.tail(.80)))[..., None], -1)

def tail(k):
    low, seam = .735, .772; a = behind([(seam, z) for z in np.linspace(low, WAIST - .002, 5)]); g = lines(GATE, low, WAIST - .002, 8); e = behind(g)
    k.cut(BODY, rounded([(*beside([(CUT_D, low)])[0], .012), *sharp(a), (*beside([(CUT_D, WAIST)])[0], .012)][::1], .012), step=(.035, .05)); slot = behind(rounded([(.648, .800), (.744, .800), (.744, 1.195), (.648, 1.195)], .020, 5))
    k.cut(BODY, rounded([*sharp(a), *sharp(e[::-1])], 0), holes=[slot], step=(.04, .06), depth=.03); k.floor_of(BODY, slot, .034, **SATIN); k.seam(BODY, a); k.seam(BODY, e, w=.06, deep=.034)
    r = _behind[(_behind[:, 1] < .715) & (_behind[:, 1] > .53)]; t = np.linspace(RING.side(at_z(_behind, .715)), behind([(.615, .6)])[0, 0], 26); k.cut(CAP, rounded([*sharp(np.stack([t, up_to(t, .718)], 1)), *sharp(np.stack([t, up_to(t, .512)], 1)[::-1]), *sharp(beside(r))], 0), step=(.05, .05), roll=.012)
    a = float(STERN.side(-2.045)); b = 2 * STERN.L - a; k.cut(TUB, rounded([(a, .01), (b, .01), (b, _tl[-1] - .02), (a, _tl[-1] - .02)], 0), step=(.10, .04), hem=False, sides=(1,))
    with k.at(0, 0, 0): k.box(1.17, .15, .02, (0, -2.13, .580), col='#0b0b0d', m='cloth', b=0); k.box(1.18, .02, .30, (0, -2.052, .44), col='#0b0b0d', m='cloth', b=0)       # the deep shelf in the bumper
    with tailgate(k):
        k.cut(BODY, rounded([*sharp(e), *sharp((e * [-1, 1] + [2 * RING.L, 0])[::-1])], 0), step=(.07, .06), sides=(1,))
        up = lines(GATE, 1.272, 1.712, 6); line = [*sharp(over_tail(up)), *sharp(over_tail([(.445, 1.741), (.25, 1.752), (0, 1.755), (-.25, 1.752), (-.445, 1.741)])), *sharp(over_tail(up * [-1, 1])[::-1])]; k.cut(HOUSE, rounded(line, 0), step=(.10, .08), sides=(1,), **GLASS)

HINGE = (.604, -2.050, 0)
@contextmanager
def tailgate(k):
    """Everything that swings with the tailgate. It turns around its right edge, seen from behind."""
    with k.node('tailgate', at=HINGE), k.at(*[-v for v in HINGE]): yield


# ---------- on the roof ----------
def crown(x, y): """Height of the roof."""; a = np.interp(np.abs(x) / _slim(y) * .7225, _rs[:, 0][:int(np.argmax(_rs[:, 0]))], _ra[:int(np.argmax(_rs[:, 0]))]); return float(roof(np.array([y]), np.array([a]))[0, 2])

def wing(k):
    """A thin blade between two raised horns, over the tail window."""
    #        x      top    under  front  back
    S = [(0, 1.846, 1.826, -1.985, -2.135), (.14, 1.846, 1.826, -1.985, -2.135), (.27, 1.844, 1.823, -1.975, -2.135), (.310, 1.843, 1.800, -1.93, -2.135), (.335, 1.843, 1.772, -1.88, -2.137), (.362, 1.848, 1.768, -1.84, -2.140), (.388, 1.862, 1.768, -1.81, -2.143), (.412, 1.876, 1.776, -1.79, -2.146), (.450, 1.876, 1.796, -1.77, -2.146),
         (.52, 1.867, 1.800, -1.76, -2.144), (.58, 1.850, 1.792, -1.76, -2.138), (.625, 1.822, 1.775, -1.77, -2.128), (.655, 1.784, 1.750, -1.79, -2.112), (.672, 1.752, 1.732, -1.82, -2.095)]
    S = np.array(S); x = np.concatenate([np.linspace(0, .27, 5), np.linspace(.29, .672, 24)]); f = [through(S[:, 0], S[:, i])(x) for i in range(1, 5)]; G = []
    for q, top, under, y0, y1 in zip(x, *f):
        base = lambda y: crown(q, y) - .012; m = 9; ys = np.linspace(y0, y1 + .012, m); rise = smooth(np.linspace(0, 1, m), -.15, .80); up = [(y, base(y0) * (1 - r) + top * r) for y, r in zip(ys, rise)]; thick = min(.012, (top - under) * .45); thin = under > crown(q, -2.0) + .006 or q < .30
        back = [(y1, top - thick), (y1 + .002, under + thick * .8), (y1 + .016, under)]; low = [(y1 + .06, under + .004), (y0 + .02, (top - .016) if thin else base(y0) - .01)] if thin else [(y1 + .06, under - .004), (y0 + .02, base(y0) - .02)]; G.append([(q, *p) for p in up + back + low])
    G = np.array(G); k.loft(np.concatenate([(G * [-1, 1, 1])[::-1], G[1:]]), crisp=38)
    # shark fin
    z = crown(0, -1.76); n = 9; G = []
    for i, h in enumerate(np.linspace(0, 1, n)): y0, y1 = -1.655 - .118 * h ** .80, -1.838 - .004 * h; w = .030 * (1 - h) ** .7 + .003; a = np.arange(14) * math.tau / 14; c = (y0 + y1) / 2; G.append(np.stack([w * np.sin(a) * (1 - .35 * np.cos(a)), c + (y0 - y1) / 2 * np.cos(a), np.full(14, z - .006 + .118 * h)], 1))
    k.loft(G, crisp=50)

def rails(k):
    y = np.concatenate([np.linspace(-.165, -.235, 5), np.linspace(-.30, -1.60, 12), np.linspace(-1.66, -1.80, 4)]); lift = np.interp(y, [-1.80, -1.72, -.24, -.165], [.020, .024, .024, .002]); P = np.array([(.618 * _slim(q) / .7225, q, crown(.618, q) + h) for q, h in zip(y, lift)]); N = np.tile([0, 0, 1.], (len(y), 1))
    prof = [(-.015, -.034, -1, 0), (-.015, -.008, -1, 0), (-.012, -.002, -.7, .7), (-.006, 0, 0, 1), (.006, 0, 0, 1), (.012, -.002, .7, .7), (.015, -.008, 1, 0), (.015, -.034, 1, 0)]; k.sweep(P, N, prof, **{**PAINT, 'gloss': .8})


# ---------- doors: handles and the vent behind the front wheel ----------
HANDLES = [(-.049, 1.117), (-.829, 1.117)]
VENT = rounded([(.733, .800, .006), (.733, 1.150, .006), (.866, 1.150, .014), (.866, .846, .012), (.850, .828, .02)], .01, 4)
def handle_hole(c): y, z = c; t, w = beside([(y, z)])[0]; return oval(t, w, .052, .058, 4.5)

def handles(k):
    for y, z in HANDLES:
        t, w = beside([(y, z)])[0]; k.dish(BODY, t, w, .056, .062, .030, .012, p=4.5)
        line = [(t + a, w) for a in np.linspace(-.095, .095, 9)]; k.bead(BODY, line, w=.030, h=.024, r=.009, sink=-.004, arc=3); k.bead(BODY, [(t + a, w) for a in (-.094, -.066)], w=.022, h=.010, sink=.01); k.bead(BODY, [(t + a, w) for a in (.066, .094)], w=.022, h=.010, sink=.01)

def vents(k):
    q = beside(rounded([(.758, .850), (.758, 1.128), (.846, 1.128), (.846, .868), (.838, .856)], .008, 3)); k.cut(BODY, beside(VENT), holes=[q], step=(.05, .06), gap=.004, roll=.004, lift=-.002, depth=.02); k.floor_of(BODY, q, .024); k.seam(BODY, beside(VENT), True, w=.03, deep=.02)
    with k.small():
        for z in np.linspace(.872, 1.116, 14): k.bead(BODY, beside([(.762, z), (.843, z)]), w=.0055, h=-.004, r=.002, sink=.018, arc=1, **SATIN)
        for y in (.783, .803, .823): k.bead(BODY, beside([(y, .858), (y, 1.124)]), w=.006, h=-.003, r=.002, sink=.016, step=.1, arc=1, **SATIN)


# ---------- lights ----------
def headlights(k):
    t, w = before([LAMP])[0]; tube = [(.082, -.062), (.100, -.062), (.100, -.026), (.097, -.021), (.090, -.019), (.084, -.021), (.082, -.028)]
    for s in (1, -1):
        with k.flip(s), k.on(BODY, t, w): k.lathe([(0, -.062), (.076, -.062), (.082, -.044), (.082, -.028)], rot=(90, 0, 0), n=40, col='#1a1b1f', m='metal', gloss=.7); k.lathe([(.030, -.062), (.058, -.046), (.064, -.034), (.060, -.032), (.046, -.048), (.030, -.056)], rot=(90, 0, 0), n=32, col='silver', m='metal', gloss=.9)
    with k.node('head'):
        for s in (1, -1):
            with k.flip(s), k.on(BODY, t, w): k.lathe([*tube, tube[0]], rot=(90, 0, 0), n=48, col='#f6f8ff', m='led', glow=1, gloss=.6); k.lathe([(0, -.024), (.018, -.026), (.032, -.034), (.036, -.046), (.036, -.058)], rot=(90, 0, 0), n=24, col='#eef3ff', m='led', glow=.9, gloss=.9)
    for s, side in ((1, 'r'), (-1, 'l')): p = BODY(np.array([t]), np.array([w]))[0]; k.spot('head_' + side, s * p[0], p[1], p[2])

def taillights(k):
    square = lambda r: oval(0, 0, r, r * 1.14, 5, 32)
    def frame(k, w, h, r, up, bar, **mat):
        """A rounded square ring standing out of the surface."""
        a = oval(0, 0, w / 2 - bar / 2, h / 2 - bar / 2, 5.5, 36); P = np.stack([a[:, 0], np.zeros(len(a)), a[:, 1]], 1); prof = [(-bar / 2, -.02, -1, 0), (-bar / 2, up * .6, -1, .1), (-bar * .3, up * .95, -.7, .7), (0, up, 0, 1), (bar * .3, up * .95, .7, .7), (bar / 2, up * .6, 1, .1), (bar / 2, -.02, 1, 0)]; k.sweep(P, np.tile([0, -1., 0], (len(a), 1)), prof, True, (1,), **mat)
    red = dict(col='tail', m='led', gloss=.8); clear = dict(col='#dfe4ea', m='led', gloss=.9)
    for z in (1.092, .909):
        t, w = behind([(.696, z)])[0]
        for s in (1, -1):
            with k.flip(s), k.on(BODY, t, w): k.plate(.102, .118, .012, (0, 0, 0), col='#3a0b0b', gloss=.6, r=.024) if False else None
        with k.node('brake'):
            for s in (1, -1):
                with k.flip(s), k.on(BODY, t, w): frame(k, .118, .130, .03, .022, .016, glow=.55, **red); k.lathe([(0, .002), (.030, .001), (.040, -.004), (.046, -.012), (.047, -.02)], rot=(90, 0, 0), n=28, glow=1, **red)
    for z, node in ((.944, 'blink'), (.872, 'reverse')):
        t, w = behind([(.812, z)])[0]
        for s in (1, -1):
            with k.node('brake'), k.flip(s), k.on(BODY, t, w): frame(k, .066, .066, .02, .010, .010, glow=.35, **red)
            with k.node(f'blink_{"r" if s > 0 else "l"}' if node == 'blink' else node), k.flip(s), k.on(BODY, t, w): k.lathe([(0, .002), (.018, .001), (.025, -.003), (.026, -.01)], rot=(90, 0, 0), n=20, glow=.6, **({**clear, 'col': '#ffb14a'} if node == 'blink' else clear))
    p = BODY(*[np.array([v]) for v in behind([(.696, 1.0)])[0]])[0]
    for s, side in ((1, 'r'), (-1, 'l')): k.spot('tail_' + side, s * p[0], p[1], p[2], 180)


# ---------- the spare wheel ----------
SPARE = (.085, -2.070, 1.062)
def spare(k):
    with k.node('spare', at=[a - b for a, b in zip(SPARE, HINGE)], parent='tailgate'):
        q = dict(rot=(90, 0, 0), n=72); k.lathe([(0, .040), (.33, .040), (.372, .060), (.388, .095), (.392, .18), (.391, .262), (.384, .284), (.372, .294), (.362, .296), (.352, .291), (.340, .284), (.30, .279), (.20, .276), (0, .275)], col='#3b3c40', m='metal', gloss=.62, **q)
        k.lathe([(.12, 0), (.12, .06)], col='char', rot=(90, 0, 0), n=20)


# ---------- wheels ----------
def wheel(k):
    """One wheel around its axle, outer face toward +x."""
    with k.node('wheel'):
        q = dict(rot=(0, 90, 0), n=64); k.lathe([(.27, -.11), (.30, -.135), (.345, -.138), (.385, -.125), (.402, -.105), (.405, -.06), (.405, .06), (.402, .105), (.385, .125), (.345, .138), (.312, .136), (.300, .126), (.296, .110)], smooth=50, **RUBBER, **q)
        k.lathe([(.296, .110), (.300, .122), (.294, .124), (.286, .112), (.282, .06), (.27, -.11), (.0, -.10)], col='char', m='metal', gloss=.6, **q)
        for i in range(20):
            with k.at(rx=i * 18): k.box(.022, .010, .20, (.095, 0, .088), col='black', m='metal', gloss=.7, b=.003, seg=1)
        k.lathe([(0, .10), (.03, .108), (.04, .104), (.085, .096), (.09, .106), (.094, .096)], col='char', m='metal', gloss=.7, rot=(0, 90, 0), n=32)


def under(k):
    dark = dict(col='#0b0b0d', m='cloth', b=.02, seg=1); k.box(.94, 3.2, .10, (0, -.12, .38), **dark); k.box(1.70, 1.46, .05, (0, -.02, .385), **dark)
    for y in (AXLE, -AXLE): k.cyl(.035, 1.2, (0, y, RADIUS), (0, 90, 0), mid=True, n=10, col='#101013'); k.ball(.10, (.05, y, RADIUS), k=(1.1, 1, .9), n=2, col='#101013')


if __name__ == '__main__':
    k = Car('defender', alone=True)
    for part in (doors, quarters, fenders, lips, wells, hood_and_roof, cabin_panels, face, tail, wing, rails, handles, vents, headlights, taillights, spare, wheel, under): part(k)
    for name, x, y in (('fr', TRACK, AXLE), ('fl', -TRACK, AXLE), ('rr', TRACK, -AXLE), ('rl', -TRACK, -AXLE)): k.spot('wheel_' + name, x, y, RADIUS)
    k.save()
