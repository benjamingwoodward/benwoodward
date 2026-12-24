"""Ben's car: a gloss black Defender 130, built like a collector's model and painted like everything else.

It is a few smooth surfaces (the ring around the car, the glass above it, hood, roof), and every panel is cut out of them
like sheet metal, with a dark groove to its neighbor. The painter lays strokes only on the roof, which is split into flat
faces for that. All other panels stay in one piece, so that reflections run over them without a break. A dark skin behind
the panels closes all gaps, and what nobody can see is thrown away.

Front is +y, the middle of the wheelbase is the origin, the floor is z = 0. x > 0 is the passenger side.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from kit import *
from lighter import lighten
from mathutils.geometry import delaunay_2d_cdt, tessellate_polygon
from scipy.interpolate import BSpline, CubicSpline, PchipInterpolator, RectBivariateSpline
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

AXLE, RADIUS, TRACK = 1.275, .42, .775                  # half the wheelbase, wheel radius, half the track
GAP = .020                                              # groove between two panels
PAINT = dict(col='black', m='carpaint', gloss=.95)
GLASS = dict(col='glass', m='glass', gloss=1)
SATIN = dict(col='#1b1c22', m='plain', gloss=.45)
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

def few(E, way, closed=True, hold=()):
    """The fewest points of a fine line that still tell its shape: on the straight way between two of them nothing is off by more than 1.
    E: points x things x 3, each thing divided by how far off it may be. way: distance along the line, 1 is the longest step. hold: points that stay in any case."""
    m = len(E); hold = sorted(set(hold) | (set() if closed else {0, m - 1}))
    if closed: hold = hold or [int(np.argmax(np.linalg.norm(np.roll(E, 1, 0) + np.roll(E, -1, 0) - 2 * E, axis=2).max(1)))]; E = np.concatenate([E, E]); way = np.concatenate([way[:-1], way + way[-1]]); hold = hold + [hold[0] + m]
    def steps(a, b, s):
        out = [a]
        while out[-1] < b:
            i = out[-1]; j = i + 1
            while j < b:
                t = (way[i + 1:j + 1] - way[i]) / (way[j + 1] - way[i])
                if way[j + 1] - way[i] > 1 or np.linalg.norm(E[i] + (E[j + 1] - E[i]) * t[:, None, None] - E[i + 1:j + 1], axis=2).max() > s: break
                j += 1
            out.append(j)
        return out[1:]
    keep = [hold[0]]
    for a, b in zip(hold, hold[1:]):
        lo, hi, best = 0., 1., steps(a, b, 1.)
        for _ in range(7):          # the same number of steps, but none much worse than the others
            s = (lo + hi) / 2; one = steps(a, b, s)
            if len(one) == len(best): hi, best = s, one
            else: lo = s
        keep += best
    return np.array(keep[:-1] if closed else keep) % m

def settle(i, V, way, closed=True, hold=()):
    """The values V of a fine line at its few points i, moved a little so that the straight ways between them lie as much on one side of the line as on the other."""
    V = np.asarray(V, float); m, n = len(V), len(i); shape = V.shape; V = V.reshape(m, -1); o = np.argsort(i); i = i[o]; at = np.arange(m); j = np.searchsorted(i, at, side='right') - 1
    a, b = i[j % n], i[(j + 1) % n] if closed else i[np.minimum(j + 1, n - 1)]; total = way[-1]; L = np.where(b > a, way[b] - way[a], way[b] + total - way[a]) if closed else way[b] - way[a]; t = np.where(L > 0, ((way[at] - way[a]) % total if closed else way[at] - way[a]) / np.maximum(L, 1e-12), 0)
    W = np.zeros((m, n)); W[at, j % n] += 1 - t; W[at, (j + 1) % n if closed else np.minimum(j + 1, n - 1)] += t; firm = np.where(np.isin(i, list(hold)) | (~closed & np.isin(np.arange(n), (0, n - 1))), 1e4, .5); D = np.linalg.solve(W.T @ W + np.diag(firm), W.T @ (V - W @ V[i])); out = V[i] + D * .85; return out[np.argsort(o)].reshape((n,) + shape[1:])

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

def clipped(line, lo, hi, over=.02):
    """The part of a line that crosses a box, and a little more."""
    lo, hi = lo - (hi - lo) * over, hi + (hi - lo) * over; line = np.asarray(line, float); out = []
    for a, b in zip(line, line[1:]):
        d = np.where(np.abs(b - a) < 1e-12, 1e-12, b - a); p, q = (lo - a) / d, (hi - a) / d; t0, t1 = max(0, np.minimum(p, q).max()), min(1, np.maximum(p, q).min())
        if t0 < t1: s, e = a + (b - a) * t0, a + (b - a) * t1; out += [e] if out and np.allclose(out[-1], s) else [s, e]
    return np.array(out)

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
    def rest(self, node=None):
        """While light is baked, the wheel lies flat in free air: then its shade is the same all the way around, and it can spin."""
        return Matrix.Translation((0, 9, 2)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y') if (node or self.cur).name == 'wheel' else super().rest(node)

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

    def spin(self, profile, n=32, crisp=38, below=None, tones=None, **mat):
        """Turned around the local z axis. profile: (radius, height) from the middle of the front outward and then back; the outside is on its left. A third number is the count of sides from there on, twice as many or half as many as before.
        below(x): what lies higher than that is left out. tones: a color for every point of the profile, they blend into each other."""
        P = np.array([p[:2] for p in profile], float); d = unit(np.diff(P, axis=0)); out = np.stack([-d[:, 1], d[:, 0]], 1); sides = [n]; [sides.append(p[2] if len(p) > 2 else sides[-1]) for p in profile[1:]]
        for i, m in enumerate(out):
            ends = [unit(m + out[j]) if 0 <= j < len(out) and m @ out[j] > math.cos(math.radians(crisp)) else m for j in (i - 1, i + 1)]; a, b = sides[i], sides[i + 1]; w = max(a, b); e = np.arange(w)
            around = lambda q, n: np.stack([q[0] * np.cos(np.arange(n) * math.tau / n), q[0] * np.sin(np.arange(n) * math.tau / n), np.full(n, q[1])], 1); V, N = np.concatenate([around(P[i], a), around(P[i + 1], b)]), np.concatenate([around(ends[0], a), around(ends[1], b)])
            p, q = lambda e: (e * a // w) % a, lambda e: a + (e * b // w) % b; F = np.concatenate([np.stack([p(e), q(e), q(e + 1)], 1), np.stack([p(e), q(e + 1), p(e + 1)], 1)]); t = V[F]; c = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); F = F if (c * N[F].sum(1)).sum() > 0 else F[:, ::-1]; mid = t.mean(1)
            if tones: mat['col'] = np.concatenate([np.tile(lin(tones[i]), (a, 1)), np.tile(lin(tones[i + 1]), (b, 1))])
            self.emit(V, N, F if below is None else F[mid[:, 1] < below(mid[:, 0])], **mat)
        return self

    def band(self, A, B, a, b, sides=(1, -1), **mat):
        """A band between two lines in space, with a normal of its own at every point of both."""
        n = len(A); i = np.arange(n - 1); V, N = np.concatenate([A, B]), unit(np.concatenate([a, b])); F = np.concatenate([np.stack([i, i + n, i + n + 1], 1), np.stack([i, i + n + 1, i + 1], 1)]); t = V[F]; back = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * N[F].sum(1)).sum(1) < 0; F[back] = F[back][:, ::-1]
        for s in sides:
            with self.flip(s): self.emit(V, N, F, **{**PAINT, **mat})
        return self

    def strip(self, A, B, up=(0, 0, 1), sides=(1, -1), **mat):
        """A band between two lines in space that faces `up` (one direction, or one per point)."""
        A, B = np.asarray(A, float), np.asarray(B, float); n = len(A); V = np.concatenate([A, B]); up = np.broadcast_to(np.array(up, float), (n, 3)); F = np.array([f for i in range(n - 1) for f in ((i, i + 1, n + i + 1), (i, n + i + 1, n + i))]); t = V[F]; c = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        back = (c * up[np.arange(len(F)) // 2]).sum(1) < 0; F[back] = F[back][:, ::-1]; c[back] *= -1; N = np.zeros_like(V); [np.add.at(N, F[:, i], c) for i in range(3)]
        for s in sides:
            with self.flip(s): self.emit(V, unit(N), F, **{**DARK, **mat})
        return self

    def skin(self, P, out, skip=None, sides=(1, -1), **mat):
        """A coarse layer over a grid of points (rows x columns x 3). out: which way it faces at each of them. skip: which parts to leave open."""
        n, m = P.shape[:2]; a = (np.arange(n - 1)[:, None] * m + np.arange(m - 1)).ravel(); F = np.concatenate([np.stack([a, a + m, a + m + 1], 1), np.stack([a, a + m + 1, a + 1], 1)]); P, out = P.reshape(-1, 3), out.reshape(-1, 3)
        if skip: F = F[~skip(P[F].mean(1))]
        t = P[F]; back = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * out[F[:, 0]]).sum(1) < 0; F[back] = F[back][:, ::-1]
        for s in sides:
            with self.flip(s): self.emit(P, out, F, **{**DARK, **mat})
        return self

    def emit(self, P, N, T, col, m='plain', gloss=0, glow=0):
        """Triangles T with their own normals."""
        if not len(T): return
        W = np.array(self.stack[-1]); R = np.linalg.inv(W[:3, :3]).T; p = (P @ W[:3, :3].T + W[:3, 3])[T]; n = unit(N @ R.T)[T]
        if np.linalg.det(W[:3, :3]) < 0: p, n = p[:, ::-1], n[:, ::-1]
        keep = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) > 1e-9; p, n = p[keep].reshape(-1, 3), n[keep].reshape(-1, 3)
        c = lin(col) if isinstance(col, str) else np.array(col); C = np.tile(c, (len(p), 1)) if c.ndim == 1 else c[T][keep].reshape(-1, 3); u = self.cur; full = lambda v, t='f': np.full(len(p), v, t)
        u.P.append(p.astype('f')); u.N.append(n.astype('f')); u.C.append(C.astype('f')); u.gloss.append(full(gloss)); u.glow.append(full(glow)); u.mat.append(full(MATERIALS[m], 'u1')); u.small.append(full(self.is_small, '?'))

    def cut(self, sheet, outline, holes=(), creases=(), apart=False, step=(.12, .08), gap=GAP, roll=0, lip=.014, sides=(1, -1), hem=True, lift=0, depth=None, **mat):
        """A panel cut out of a surface along `outline`, with a dark flange that disappears into the groove. A crisp edge stays calm from far away,
        so only thick parts get a `roll`: the radius of their edge. holes: outlines left open, `depth` deep. creases: lines that the mesh follows, where the panel bends. apart: they split it into faces of their own."""
        mat = {**PAINT, **mat}; sheet = sheet.moved(lift) if lift else sheet; loops = [inset(outline, gap / 2 + roll)] + [inset(h, -(gap / 2 + roll)) for h in holes]; loops = [q if area(q) * (1 if i == 0 else -1) > 0 else q[::-1] for i, q in enumerate(loops)]
        flat, back, (nu, nv) = self.spread(sheet, loops[0].min(0), loops[0].max(0), step); loops = [self.thin(q, sheet, off=.0028 if hem else .0035, turn=.02 if hem else .07) for q in loops]; L = [flat(q) for q in loops]; box = loops[0].min(0), loops[0].max(0); folds = [flat(self.refine(q, flat, False)) for q in (clipped(c, *box) for c in creases) if len(q)]
        gu, gv = np.meshgrid(np.arange(math.ceil(nu)) + .5, np.arange(math.ceil(nv)) + .5); gu = (gu + (np.arange(gv.shape[0]) % 2 - .5)[:, None] * .5) * nu / math.ceil(nu); Q = np.stack([gu.ravel(), gv.ravel() * nv / math.ceil(nv)], 1)
        within = lambda q: inside(L[0], q) & ~np.any([inside(h, q) for h in L[1:]] or [np.zeros(len(q), bool)], axis=0); Q = Q[within(Q)]
        if len(Q): Q = Q[cKDTree(np.vstack(L + [fine(f, .3, False) for f in folds])).query(Q)[0] > .42]
        edges, k = [], 0
        for q in L: m = len(q); edges += [(k + i, k + (i + 1) % m) for i in range(m)]; k += m
        for f in folds: m = len(f); edges += [(k + i, k + i + 1) for i in range(m - 1)]; k += m
        V, E, F, _, own, _ = delaunay_2d_cdt([Vector(p) for p in np.vstack(L + folds + [Q])], edges, [], 0, 1e-6); V = np.array([(v.x, v.y) for v in V]); F = np.array([f for f in F if len(f) == 3]); F = F[within(V[F].mean(1))]; V = back(V)
        part, turn = self.regions(F, {tuple(sorted(e)) for e, o in zip(E, own) if o}) if apart else (np.zeros(len(F), int), [0]); P, N = sheet(V[:, 0], V[:, 1]), sheet.normal(V[:, 0], V[:, 1]); T = unit(np.cross(N, [.31, .23, .92])); B = np.cross(N, T); parts = []
        for i in range(part.max() + 1): a = turn[i] * math.tau / 5; parts.append((P, unit(N + (T * math.cos(a) + B * math.sin(a)) * .014 * (a > 0)), F[part == i] if sheet.face > 0 else F[part == i][:, ::-1], mat))      # a hair's turn of the light keeps neighboring faces apart
        for i, q in enumerate(loops if hem else []): parts += self.hem(sheet, q, roll, lip if i == 0 or depth is None else depth, gap / 2 + .007 if i == 0 and gap > .01 else 0, mat)
        for s in sides:
            with self.flip(s):
                for p, n, f, m in parts: self.emit(p, n, f, **m)
        return self

    def regions(self, F, walls):
        """Numbers the faces of a panel that lie between its creases, and gives each of them a small number that nobody has who shares a corner with it."""
        seen, a, b = {}, [], []
        for i, f in enumerate(F.tolist()):
            for e in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
                e = tuple(sorted(e))
                if e in walls: continue
                if e in seen: a.append(seen[e]); b.append(i)
                else: seen[e] = i
        part = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(len(F), len(F))), directed=False)[1]; at = {}; small = []
        for f, p in zip(F.tolist(), part.tolist()): [at.setdefault(v, set()).add(p) for v in f]
        for i in range(part.max() + 1): small.append(min(set(range(i + 1)) - {small[j] for s in at.values() if i in s for j in s if j < i}))
        return part, small

    def floor_of(self, sheet, hole, deep, step=(.09, .09), sides=(1, -1), **mat):
        """The bottom of a recess behind a hole in a panel."""
        return self.cut(sheet.moved(-deep), hole, step=step, gap=-.03, hem=False, sides=sides, **{**DARK, **mat})

    def spread(self, sheet, lo, hi, step, bend=.15, n=40):
        """Point density for a panel: `step` apart where it is flat, closer where it bends. Returns a map to a plane where points are 1 apart, the way back, and the size of that plane."""
        ax = [np.linspace(lo[i], hi[i], n) for i in (0, 1)]; gu, gv = np.meshgrid(*ax, indexing='ij'); N = np.nan_to_num(sheet.normal(gu.ravel(), gv.ravel())).reshape(n, n, 3); C = []
        for i in (0, 1): turn = np.linalg.norm(np.diff(N, axis=i), axis=2); rate = np.percentile(turn, 85, axis=1 - i) / bend; C.append(np.concatenate([[0], np.cumsum(np.maximum((hi[i] - lo[i]) / (n - 1) / step[i], rate))]))
        return lambda q: np.stack([np.interp(q[:, i], ax[i], C[i]) for i in (0, 1)], 1), lambda q: np.stack([np.interp(q[:, i], C[i], ax[i]) for i in (0, 1)], 1), (C[0][-1], C[1][-1])

    def thin(self, q, sheet, closed=True, off=.0032, turn=.07, far=.24):
        """A line on a surface with as few points as its shape needs."""
        q = np.asarray(q, float)[:, :2]; r = np.vstack([q, q[:1]]) if closed else q; P = sheet(r[:, 0], r[:, 1]); d = unit(np.diff(P, axis=0)); n = np.maximum(1, np.ceil(np.linalg.norm(np.diff(P, axis=0), axis=1) / .012).astype(int)); at = np.concatenate([[0], np.cumsum(n)]); fold = np.flatnonzero((d * np.roll(d, 1, 0)).sum(1) < .82); fold = fold if closed else fold[fold > 0]
        q = np.concatenate([a + (b - a) * (np.arange(k) / k)[:, None] for a, b, k in zip(r, r[1:], n)] + ([] if closed else [q[-1:]])); P, N = sheet(q[:, 0], q[:, 1]), sheet.normal(q[:, 0], q[:, 1]); way = lengths(np.vstack([P, P[:1]]) if closed else P) / far; hold = at[fold].tolist()
        i = few(np.stack([P / off, N / turn], 1), way, closed, hold); return settle(i, q, way, closed, hold)

    def refine(self, q, flat, closed=True):
        """More points on a line wherever two neighbors lie more than one step apart."""
        w = flat(q); n = len(q); out = []
        for i in range(n if closed else n - 1): a, b = q[i], q[(i + 1) % n]; m = max(1, math.ceil(np.linalg.norm(w[(i + 1) % n] - w[i]) / 1.15)); out += [a + (b - a) * j / m for j in range(m)]
        return np.array(out if closed else out + [q[-1]])

    def hem(self, sheet, q, roll, lip, reach, mat):
        """The edge of a panel: a round one if it has a `roll`, and behind it a dark flange. The flange reaches below the neighbor and crosses the flange that comes from there, so nobody looks through between them."""
        P, N = sheet(q[:, 0], q[:, 1]), sheet.normal(q[:, 0], q[:, 1]); T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); B = unit(np.cross(T, N)) * sheet.face; m = len(q); i = np.arange(m); j = (i + 1) % m; F = np.concatenate([np.stack([i, i + m, j + m], 1), np.stack([i, j + m, j], 1)]); F = F if sheet.face > 0 else F[:, ::-1]
        rings = [(P, N), (P + (B * .634 - N * .366) * roll, unit(N + B)), (P + (B - N) * roll, B)] if roll else [(P, N)]; edge = rings[-1][0]; foot = edge - N * lip + B * reach * (P[:, 2:] > .42)          # the edges above the road have no neighbor
        return [(np.concatenate([a[0], b[0]]), np.concatenate([a[1], b[1]]), F, mat) for a, b in zip(rings, rings[1:])] + [(np.concatenate([edge, foot]), np.concatenate([B, B]), F, DARK)]

    def bead(self, sheet, line, w=.012, h=.006, r=None, closed=False, sides=(1, -1), sink=.012, shift=0, lift=0, step=.03, arc=2, **mat):
        """A strip of trim with a rounded back, laid on a surface along `line`: seals, frames, arch lips."""
        r = max(min(w / 2, h), .003) * .95 if r is None else r; q = self.thin(line, sheet, closed, .0025, .05, .5); P, N = sheet(q[:, 0], q[:, 1]), sheet.normal(q[:, 0], q[:, 1]); prof = [(-w / 2, -sink, -1, 0)]
        prof += [(-w / 2 + r - r * math.cos(a), h - r + r * math.sin(a), -math.cos(a), math.sin(a)) for a in np.linspace(0, math.pi / 2, arc + 1)]; prof += [(w / 2 - r + r * math.sin(a), h - r + r * math.cos(a), math.sin(a), math.cos(a)) for a in np.linspace(0, math.pi / 2, arc + 1)] + [(w / 2, -sink, 1, 0)]
        self.sweep(P + N * lift, N, prof, closed, sides, shift, **{**PAINT, **mat}); return self

    def seam(self, sheet, line, closed=False, sides=(1, -1), w=.036, deep=.012):
        """The dark bottom of a groove."""
        q = fine(line, .05, closed); self.sweep(sheet(q[:, 0], q[:, 1]), sheet.normal(q[:, 0], q[:, 1]), [(-w / 2, -deep, 0, 1), (w / 2, -deep, 0, 1)], closed, sides, cap=False, **DARK); return self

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
    step = smooth(a, ridge - soft, ridge + soft); q = np.clip((a - .60) / (_shut(y) - .60), 0, None); return np.stack([x, y, z0 - .008 * smooth(a, 0, .44) - (_dip(y) - .008) * step - (_edge(y) - _dip(y)) * q ** 2.2], -1)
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
_door = [(-.085, .372), (-.030, .382), (.014, .420), (.026, .500), (.026, .598), (.017, .632), (-.003, .652)]           # from the sill up: (outward, height)
_bump = [(-.110, .372), (-.064, .378), (-.032, .392), (-.012, .430), (-.003, .500), (0, .590), (-.004, .675)]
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
    return RectBivariateSpline(t, w, O), RectBivariateSpline(t, w, Z), through(t[::3], top[::3]), through(at, start)
_O, _Z, TOP, TURN = _ring_net()                                                                                          # outward offset, height, upper end, and where the shoulder starts to turn in

def arch(dy, z, rear):
    """1 on the edge of a wheel opening, larger outside it: a square arch with soft corners. The one in front leans back toward the top."""
    ahead = dy * (-1 if rear else 1); wide = .478 + (.030 if rear else -.026) * smooth(ahead, -.15, .35); h = np.clip(z - .40, 0, None); dy = dy + (0 if rear else .15) * h * (1 - smooth(h, .30, .55)) * smooth(dy, .1, .3); return ((np.abs(dy) / wide) ** 3.0 + (h / .516) ** 3.0) ** (1 / 3.0)
def flare(y, z):
    """The fenders swell out around the wheels."""
    out = 0.
    for c, rear in ((AXLE, False), (-AXLE, True)): q = arch(y - c, z, rear); k = 1 - smooth(q, 1.10, 1.56); out = out + .030 * k * (1 - .5 * smooth(z, .62, .44) * (q > 0))
    return out
_end = float(RING.side(-1.93)); _ew = np.linspace(.31, 1.35, 300); _eo, _ez = _O.ev(np.full(300, _end), _ew), _Z.ev(np.full(300, _end), _ew)      # the section of the side just before the rear corner
def ring(t, w):
    """At the back the side runs straight on, shoulder and all, until the flat tail cuts it off with a rounded edge."""
    def f(q, c, n):
        o, z = _O.ev(q, w), _Z.ev(q, w); out = flare(c[..., 1], z) * smooth(c[..., 0], .74, .87); back = smooth(q, _end - .10, _end); shift = np.interp(z, _ez, _eo) * smooth(c[..., 0], .42, .80); lean = _O.ev(np.maximum(q, RING.tail(.70)), w)
        return np.stack([c[..., 0] + n[..., 0] * out + n[..., 0] * o * (1 - back) + shift * back, c[..., 1] + n[..., 1] * (out + o * (1 - back) + lean * back), z], -1)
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
def cabin(t, z):
    """The sides lean in, the tail leans in a little less, and the corner between them keeps its radius all the way up."""
    def f(q, c, n):
        up, belly = z - BELT, .16 * (z - BELT + .06) * (GUTTER + .06 - z); back = smooth(q, CABIN.side(-1.70), CABIN.side(-1.86)); side, tail = belly - .216 * up, belly - .128 * up
        return np.stack([c[..., 0] + side * (n[..., 0] * (1 - back) + smooth(c[..., 0], .40, .74) * back), c[..., 1] + n[..., 1] * (side * (1 - back) + tail * back), z + 0 * q], -1)
    return CABIN.place(t, f)
HOUSE = Sheet(cabin, -1)
def over(points): """(y, z) beside the cabin."""; P = np.asarray(points, float)[:, :2]; return np.stack([CABIN.side(P[:, 0]), P[:, 1]], 1)
def over_tail(points): """(x, z) on the tail glass."""; P = np.asarray(points, float)[:, :2]; t = CABIN.tail(np.abs(P[:, 0])); return np.stack([np.where(P[:, 0] >= 0, t, 2 * CABIN.L - t), P[:, 1]], 1)

_rs = hug([(.7215, 1.690), (.7215, 1.715), (.724, 1.738), (.722, 1.762), (.711, 1.785), (.688, 1.804), (.645, 1.818), (.57, 1.826), (.40, 1.8315), (.20, 1.8345), (.06, 1.835), (0, 1.835)], 1500)[::-1]; _ra = lengths(_rs); EAVES = _ra[-1] - .024
_spine = hug([(-2.018, .001), (-2.018, .026), (-2.018, .050), (-2.010, .076), (-1.985, .097), (-1.94, .108), (-1.86, .1145), (-1.70, .1185), (-1.40, .120), (-.90, .1222), (-.45, .120), (-.18, .1134), (.02, .1015), (.16, .0865), (.27, .067), (.345, .0455), (.385, .028), (.42, .006)], 2000); _sl = lengths(_spine)       # (y, height above the gutter)
_slim = through([-2.018, -2.0, -1.975, -1.94, -1.88, -1.4, -.4, .2, .4], [.686, .700, .710, .715, .718, .7205, .7225, .7185, .714])       # the roof is a little narrower at both ends
def roof(u, a):
    """u runs along the middle from the tail to the windshield, a from the middle to the eaves."""
    y, h, q = np.interp(u, _sl, _spine[:, 0]), np.interp(u, _sl, _spine[:, 1]), np.abs(a); x, z = np.interp(q, _ra, _rs[:, 0]) * _slim(y) / .7225, np.interp(q, _ra, _rs[:, 1]); return np.stack([x * np.sign(a), y - .088 * (x / .70) ** 2.4 * smooth(y, -.35, .385) + .030 * (x / .68) ** 8 * smooth(-y, 1.88, 2.01), 1.715 + (z - 1.715) * np.where(z > 1.715, h / .120, 1)], -1)
ROOF = Sheet(roof, -1)
def along(y): return np.interp(y, _spine[:, 0] + np.arange(len(_spine)) * 1e-9, _sl)
def across(x): """a at a distance x from the middle, on the flat part."""; n = int(np.argmax(_rs[:, 0])); return np.interp(np.abs(x), _rs[:n, 0], _ra[:n]) * np.sign(x)
def crown(x, y): """Height of the roof."""; return float(roof(np.array([along(y)]), np.array([across(x / _slim(y) * .7225)]))[0, 2])

def shield(a, h):
    """The windshield: a from edge to edge (-1..1), h from the cowl (0) to the roof (1)."""
    x = a * (.706 - .078 * h); y = (.775 - .086 * np.abs(a) ** 2.2) * (1 - h) + (.372 - .080 * np.abs(a) ** 2.2) * h; k = .014 * 4 * h * (1 - h); return np.stack([x, y + .74 * k, 1.258 + (1.724 - 1.258) * h + .67 * k], -1)
SHIELD = Sheet(shield, -1)
def front_edge(h): """(y, z) of the front edge of the door frame, beside the windshield at h."""; h = np.asarray(h, float); return np.stack([.645 - .392 * h, 1.258 + .466 * h], -1)
def pillar(c, h):
    """The front pillar: rolls from the edge of the windshield (c = 0) around to the front edge of the door (c = 1)."""
    one = np.ones_like(h); A = shield(one, h); y, z = front_edge(h)[..., 0], A[..., 2]; B = cabin(CABIN.side(y), z); a, b = unit(A - shield(one * .98, h)), unit(cabin(CABIN.side(y + .01), z) - B); d = B - A; det = b[..., 0] * a[..., 1] - a[..., 0] * b[..., 1]          # both surfaces run on until they meet: that is where the corner points
    s, r = (np.clip(v / det, .004, .2)[..., None] * .62 for v in (b[..., 0] * d[..., 1] - b[..., 1] * d[..., 0], a[..., 0] * d[..., 1] - a[..., 1] * d[..., 0])); c = c[..., None]
    return (1 - c) ** 3 * A + 3 * c * (1 - c) ** 2 * (A + a * s) + 3 * c * c * (1 - c) * (B + b * r) + c ** 3 * B
PILLAR = Sheet(pillar, -1)


# ---------- where one panel ends and the next begins: y at height z ----------
def lines(f, z0, z1, n=9): z = np.linspace(z0, z1, n); return np.stack([f(z), z], 1)
def sharp(P): return [(*p[:2], 0) for p in P]                                                                           # points whose corners must not be rounded
CUT_A = .718                                                                                                             # fender | front door
CUT_B = through([.36, .50, .70, .95, 1.14, 1.20, 1.262, 1.72], [-.206, -.210, -.232, -.246, -.238, -.240, -.264, -.287])      # front door | rear door
CUT_C = through([.80, .95, 1.09, 1.17, 1.262, 1.72], [-1.146, -1.146, -1.128, -1.116, -1.146, -1.130])                        # rear door | quarter
GATE = through([.70, .727, 1.262, 1.72], [.6235, .622, .593, .4945])                                                      # half the width of the tailgate at z
LEDGE, CREASE, SILL, WAIST, HEEL, STRIP = .612, .656, .390, 1.250, .735, .748                                                          # heights: the ledge along the doors, sill, top and bottom of the panels; x where the tail lamp strip begins
BESIDE_LAMPS = lines(lambda z: STRIP + 0 * z, HEEL, WAIST, 10)                                                            # rear quarter | lamp strip
LIP = 1.078                                                                                                              # width of the lip around the wheel openings

def arch_line(q, rear, n=44, foot=.385):
    """The outline of a wheel opening, from its rear foot over the wheel to its front foot. q > 1 lies further out."""
    c = -AXLE if rear else AXLE; a = np.linspace(math.pi, 0, n); lo, hi = np.zeros(n), np.full(n, 2.)
    for _ in range(40): r = (lo + hi) / 2; big = arch(r * np.cos(a), .40 + r * np.sin(a), rear) > q; hi, lo = np.where(big, r, hi), np.where(big, lo, r)
    P = np.stack([c + r * np.cos(a), .40 + r * np.sin(a)], 1); return np.vstack([[P[0, 0], foot], P, [P[-1, 0], foot]])
FRONT, REAR = arch_line(LIP, False), arch_line(LIP, True)
def at_z(P, z): """Where a rising line passes height z."""; i = np.argsort(P[:, 1]); return float(np.interp(z, P[i, 1], P[i, 0]))
_half = len(FRONT) // 2; F_AHEAD, R_BACK, R_AHEAD = FRONT[_half:], REAR[:_half], REAR[_half:]                            # each opening has a side toward the front and one toward the back

LAMP = (.600, .985)                                                                                                      # middle of the headlights (x, z)
EYE = before([(.772, 1.046), (.704, .850)])                                                                              # outer edge of the headlight glass, where the fender ends
JOIN = beside([(at_z(F_AHEAD, .785), .785)])[0]                                                                          # where fender and bumper meet at the wheel
def level(w, a=-1., b=9.): return [(a, w), (b, w)]                                                                       # creases on the ring: one height, or one place around the car
def upright(t, a=.2, b=1.5): return [(t, a), (t, b)]
SHOULDER = [level(LEDGE), level(CREASE), level(1.125), level(1.195)]


# ---------- sheet metal ----------
def doors(k):
    b, low = lines(CUT_B, SILL, WAIST), .006; k.cut(BODY, beside(rounded([(CUT_A, SILL), (CUT_A, WAIST, .012), *sharp(b[::-1])], low)), creases=SHOULDER)
    r = R_AHEAD[R_AHEAD[:, 0] > -1.146]; c = lines(CUT_C, float(r[0, 1]) + .02, WAIST, 7); k.cut(BODY, beside(rounded([*sharp(b), *sharp(c[::-1]), *sharp(r[:-1]), (r[-1, 0], SILL, 0)], 0)), creases=SHOULDER)
    for line in (b, c, [(CUT_A, SILL), (CUT_A, WAIST)]): k.seam(BODY, beside(line))

def quarters(k):
    """From the rear door around the corner to the tail lamps, in one piece."""
    r = REAR[(REAR[:, 0] < -1.146) & (np.arange(len(REAR)) < len(REAR) * .7) & (REAR[:, 1] > HEEL)]; c = lines(CUT_C, float(r[-1, 1]) + .02, WAIST, 7); a = behind(BESIDE_LAMPS); c1, c2 = RING.turned(-28), RING.turned(-62)
    k.cut(BODY, rounded([*sharp(beside(c)), (*a[-1], .012), *sharp(a[-2:0:-1]), (*a[0], .012), *sharp(beside(r))], .012), creases=[level(1.125, b=c2), level(1.195, b=c2), upright(c1), upright(c2)], step=(.07, .05)); k.seam(BODY, a)

def fenders(k):
    t0 = float(RING.side(CUT_A)); t = np.linspace(t0, EYE[0, 0], 30)[1:-1]; top = np.stack([t, TOP(t) - .002], 1); r = FRONT[(FRONT[:, 1] > SILL) & ((FRONT[:, 0] < AXLE) | (FRONT[:, 1] > .795))]; q = np.linspace(t0 + .1, .2, 30); rise = [np.stack([q, TURN(q) + d], 1) for d in (.045, .135)]
    k.cut(BODY, rounded([(t0, up_to(t0, SILL), .006), (t0, float(TOP(t0)) - .012, .012), *sharp(top), (*EYE[0], .008), (*EYE[1], .008), (*JOIN, 0), *sharp(beside(r)[::-1]), (*beside([(r[0, 0], SILL)])[0], 0)], .006), holes=[beside(VENT)], creases=[level(LEDGE, b=RING.side(1.0)), level(CREASE, b=RING.side(1.0)), *rise, upright(RING.turned(32))], step=(.09, .07))
    k.seam(BODY, np.vstack([top, EYE, [JOIN]]))

def lips(k):
    """The round lip along each wheel opening: a flat back between two soft edges. The one at the back ends where the bumper does."""
    for rear in (False, True):
        a, b = arch_line(1.0, rear, 60), arch_line(LIP, rear, 60)
        if rear: a, b = (np.vstack([[at_z(q[:len(q) // 2], .515), .515], q[(q[:, 1] > .53) | (q[:, 0] > -AXLE)]]) for q in (a, b))
        n = min(len(a), len(b)); (A, N), (B, M) = ((BODY(*q), BODY.normal(*q)) for q in (beside(p[-n:]).T for p in (a, b))); W = unit(B - A)
        rows = [(A + W * .002 - N * .006, -W), (A + W * .014 + N * .006, N), (B - W * .014 + M * .006, M), (B - W * .006 + M * .0036, M * .766 + W * .643), (B - W * .002 - M * .006, W)]          # lifted by 6 mm, and round by 12
        way = lengths(rows[1][0]) / .24; i = few(np.stack([p / .0018 for p, _ in rows] + [u / .05 for _, u in rows], 1), way, False); rows = [(settle(i, p, way, False), u[i]) for p, u in rows]; B, N, M, W = (settle(i, q, way, False) if q is B else q[i] for q in (B, N, M, W))
        for (p, u), (q, v) in zip(rows, rows[1:]): k.band(p, q, u, v)
        k.band(rows[4][0], B + W * .015 - M * .020, W, W, **DARK); k.band(rows[0][0] - N * .050, rows[0][0], -W, -W, **DARK)

def wells(k):
    """Dark hollows for the wheels."""
    for rear in (False, True):
        c = -AXLE if rear else AXLE; L = arch_line(1.0, rear, 22, .445); q = beside(arch_line(1.035, rear, 22, .445)); rim = BODY(q[:, 0], q[:, 1]) - BODY.normal(q[:, 0], q[:, 1]) * .035; deep = lambda x, g: np.stack([np.full(len(L), x), c + (L[:, 0] - c) * g, .42 + (L[:, 1] - .42) * g], 1); rows = [rim, deep(.70, 1.03), deep(.50, 1.03)]; P = np.concatenate(rows); m = len(L)
        mid = np.array([0, c, .42]); N = unit((mid - P) * [0, 1, 1]); i, j = np.meshgrid(np.arange(len(rows) - 1), np.arange(m - 1), indexing='ij'); a = (i * m + j).ravel(); F = np.concatenate([np.stack([a, a + m + 1, a + 1], 1), np.stack([a, a + m, a + m + 1], 1)]); wall = np.vstack([rows[-1], [[.50, c, .42]]])
        for s in (1, -1):
            with k.flip(s): k.emit(P, N, F, **DARK); k.emit(wall, np.tile([1., 0, 0], (m + 1, 1)), np.array([(m, j + 1, j) for j in range(m - 1)]), **DARK)

def bonnet(k):
    """The hood: its raised middle and the two valleys are faces of their own. Then the vents in the valleys and the trough with the wipers."""
    loop = np.vstack([SHUT, (SHUT * [-1, 1])[::-1][1:]]); cowl = lambda x: .935 - .185 * (abs(x) / .80) ** 2.2; back = [(x, hood_s(x, cowl(x))) for x in np.linspace(-.785, .785, 17)]; keep = hood(loop[:, 0], loop[:, 1])[:, 1] > .770; y = np.linspace(.6, 1.72, 14); ridge = np.array([(.335 + .05 * smooth(q, .9, 1.6), hood_s(.36, q)) for q in y]); nose = [[(x, hood_s(0, q)) for x in (-1, 1)] for q in (1.74,)]
    k.cut(HOOD, rounded([*sharp(loop[keep]), *sharp(back)], 0), creases=[ridge, ridge * [-1, 1], *nose], step=(.10, .09), sides=(1,)); k.seam(HOOD, SHUT[SHUT[:, 1] > hood_s(.8, .80)])
    x = np.linspace(-.80, .80, 17); h = np.array([hood(np.array([q]), np.array([hood_s(q, cowl(q) + .030)]))[0] for q in x]); g = shield(x / .706, np.zeros(17)); rows = [h - [0, 0, .014], h * .5 + g * .5 - [0, 0, .034], g + [0, -.012, -.004]]; P = np.concatenate(rows); F = np.array([f for r in range(2) for i in range(16) for f in ((r * 17 + i, r * 17 + 18 + i, r * 17 + 1 + i), (r * 17 + i, r * 17 + 17 + i, r * 17 + 18 + i))]); k.emit(P, np.tile(unit(np.array([0, .25, 1.])), (len(P), 1)), F, **DARK)
    sq = lambda x0, x1, y0, y1: np.array([(x, hood_s(.5, v)) for x, v in rounded([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], .02)])
    k.cut(HOOD.moved(.004), sq(.385, .655, .825, 1.165), step=(.12, .12), lip=.004, gap=0, col='#26272c', m='metal', gloss=.6); vent = sq(.415, .640, 1.215, 1.500); k.cut(HOOD.moved(.003), vent, hem=False, **DARK)
    for y in np.linspace(1.245, 1.470, 5): k.bead(HOOD, [(.420, hood_s(.5, y)), (.635, hood_s(.5, y + .012))], w=.026, h=.016, **SATIN)

def top(k):
    a = across(.60), *(_ra[int(np.argmin(np.abs(_rs[:, 1] - z)))] for z in (1.811, 1.792, 1.772, 1.748)); ends = [along(v) for v in (-1.955, -.06, .20)]; panes = [np.array([(along(q[0]), q[1]) for q in rounded([(y0, -w), (y1, -w), (y1, w), (y0, w)], .05)]) for y0, y1, w in ((-.52, .215, .50), (-1.52, -.70, .50))]
    c, d = across(.45), across(.54); k.cut(ROOF, rounded([(.003, -EAVES, .004), (_sl[-1] - .035, -EAVES, .02), (_sl[-1] - .035, EAVES, .02), (.003, EAVES, .004), (.003, d, .02), (.066, c, .02), (.066, -c, .02), (.003, -d, .02)], .02), holes=panes, creases=[[(-1, s * q), (9, s * q)] for q in a for s in (1, -1)] + [[(u, -2), (u, 2)] for u in ends], apart=True, step=(.16, .12), gap=0, sides=(1,))
    for q in panes: k.cut(ROOF, q, step=(.16, .12), gap=.012, sides=(1,), **GLASS); k.seam(ROOF, q, True, sides=(1,), w=.030)
    line = np.array([(q, 1.7125) for q in np.concatenate([CABIN.side(np.linspace(.25, -1.9, 12)), CABIN.tail(np.linspace(.74, .5, 6))])]); k.seam(HOUSE, line, w=.05, deep=.010)

def belt(k, t, sides=(1, -1)):
    """The dark groove between the metal and the windows."""
    A = BODY(t, up_to(np.minimum(t, 2 * RING.L - t), 1.205)); Q = np.concatenate([CABIN.P, (CABIN.P * [-1, 1])[::-1]]); q = np.concatenate([CABIN.t, 2 * CABIN.L - CABIN.t[::-1]]); u = q[cKDTree(Q).query(A[:, :2])[1]]; B = HOUSE(u, np.full(len(t), 1.292)); n = BODY.normal(t, np.full(len(t), 1.0)); k.strip(A - n * .030, B - HOUSE.normal(u, B[:, 2]) * .010, up=n + [0, 0, .4], sides=sides)

def cabin_panels(k):
    """Window frames, glass and pillars. All of it is black and flush, so the roof seems to float."""
    belt(k, np.concatenate([np.linspace(RING.side(.655), RING.side(-1.92), 14), np.linspace(RING.side(-1.94), RING.tail(.60), 10)]))
    top, low = GUTTER - .006, 1.272; pane = dict(step=(.2, .14), lift=-.005, gap=-.024, hem=False, **GLASS); b, c = lines(CUT_B, low, top, 6), lines(CUT_C, low, top, 6); diag = front_edge([.03, .985])
    w = over(rounded([(-.205, 1.296), (.425, 1.296), (.425, 1.455), (.238, 1.668), (-.218, 1.668)], .022)); k.cut(HOUSE, over(rounded([*sharp(b[::-1]), (*diag[0], .01), (*diag[1], .01)], .01)), holes=[w]); k.cut(HOUSE, w, **pane)
    w = [over(rounded(q, .02)) for q in ([(-.782, 1.296), (-.792, 1.668), (-.366, 1.668), (-.350, 1.296)], [(-1.030, 1.296), (-1.030, 1.668), (-.846, 1.668), (-.838, 1.296)])]; k.cut(HOUSE, over(rounded([*sharp(b), *sharp(c[::-1])], 0)), holes=w)
    for q in w: k.cut(HOUSE, q, **pane)
    k.cut(HOUSE, over(rounded([*sharp(c), (-1.900, top, .015), (-1.915, low, .015)], .015)), step=(.16, .14), **GLASS); q = np.vstack([over([(-1.915, low), (-1.900, top)]), over_tail(lines(GATE, low, top, 5)[::-1])]); k.cut(HOUSE, rounded(q, .012), step=(.06, .14), **GLASS)       # the glass runs around the corner
    for line in (b, c, [(-1.915, low), (-1.900, top)]): k.seam(HOUSE, over(line))
    k.seam(HOUSE, over_tail(lines(GATE, low, 1.79, 5)))
    k.seam(SHIELD, [(.992, -.02), (.992, 1)], w=.06, deep=.014); k.seam(SHIELD, [(-1, .995), (1, .995)], sides=(1,), w=.07, deep=.014); k.seam(HOUSE, over(front_edge([-.02, .5, 1])), w=.05)
    k.cut(SHIELD, rounded([(-.985, .005), (.985, .005), (.985, .985), (-.985, .985)], .03), step=(.2, .2), sides=(1,), gap=.010, **GLASS); k.cut(PILLAR, rounded([(.02, -.10), (.985, -.10), (.985, .985), (.02, .985)], 0, step=.05), creases=[[(.5, -1), (.5, 2)]], step=(.16, .20), gap=.010)
    k.bead(HOUSE, np.vstack([over([(.640, 1.263), (-1.915, 1.263)]), over_tail([(.80, 1.263), (.602, 1.263)])]), w=.026, h=.006, sink=.028, step=.10, arc=1, **SATIN)          # the strip below the windows
    for x0, x1, y in ((-.02, .56, .10), (-.60, -.10, .13)): k.bead(SHIELD, [(x0 / .7, .035), (x1 / .7, y)], w=.022, h=.030, sink=0, sides=(1,), step=.1, **SATIN)          # wipers


# ---------- the face ----------
_block = hug([(1.78, .926), (1.862, .922), (1.888, .917), (1.940, .892), (1.955, .876), (1.960, .85), (1.961, .78), (1.964, .70), (1.963, .60), (1.954, .53), (1.936, .465), (1.905, .416), (1.86, .394), (1.76, .388), (1.66, .386)], 1200); _bl = lengths(_block)
BLOCK = Sheet(lambda x, s: np.stack([x, np.interp(s, _bl, _block[:, 0]) - .022 * (np.abs(x) / .42) ** 2.2, np.interp(s, _bl, _block[:, 1])], -1))
def ahead(points): """(x, z) on the thick middle of the bumper."""; P = np.asarray(points, float)[:, :2]; return np.stack([P[:, 0], np.interp(-P[:, 1], -_block[:, 1], _bl)], 1)
def box_of(x0, x1, z0, z1, r=.012): return rounded([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], r)

def housing():
    """The square opening of the right headlight (x, z)."""
    x = np.linspace(.462, .752, 7); return rounded([(.462, .866), (.692, .866), *[(a, brow(a) - .028, .014 if i in (0, 6) else 0) for i, a in reversed(list(enumerate(x)))]], .016)

def face(k):
    t = np.linspace(-EYE[0, 0], EYE[0, 0], 33); top = np.stack([t, TOP(np.abs(t)) - .002], 1)[1:-1]; low = before([(x, .850) for x in np.linspace(.66, 0, 7)]); other = lambda P: P * [-1, 1]; eye = before(housing()); grille = [before(box_of(-.400, .400, *z)) for z in ((.918, .950), (.966, .990))]; side = before([(.43, .95)])[0, 0]
    k.cut(BODY, rounded([*sharp(other(low[:-1])), (*other(EYE)[1], .006), (*other(EYE)[0], .008), *sharp(top), (*EYE[0], .008), (*EYE[1], .006), *sharp(low)][::-1], .006), holes=[eye, other(eye), *grille], creases=[upright(side), upright(-side)], step=(.09, .07), gap=.012, sides=(1,), depth=.050)
    k.floor_of(BODY, eye, .066); [k.floor_of(BODY, q, .05, sides=(1,)) for q in grille]
    # the lower bumper on both sides of the block
    x = np.linspace(.70, .40, 7); a = F_AHEAD[F_AHEAD[:, 1] < .78]; foot = lambda x: float(np.interp(x, [.40, .55, .70, .84], [.408, .412, .412, .400])); under = before([(q, foot(q)) for q in np.linspace(.79, .40, 9)]); net = before(rounded([(.452, .505), (.625, .511), (.672, .556), (.704, .604), (.710, .735), (.452, .726)], .014))
    q = np.linspace(low[0, 0] - .35, RING.side(1.45), 24); ledge = [np.stack([q, up_to(q, z)], 1) for z in (.694, .784)]
    k.cut(BODY, rounded([*sharp(before([(q, .850) for q in x[::-1]])), (*JOIN, 0), *sharp(beside(a)), *sharp(under)], .006), holes=[net], creases=[upright(RING.turned(58)), upright(RING.turned(28)), *ledge], step=(.08, .07), gap=.012, depth=.035); k.floor_of(BODY, net, .036); k.seam(BODY, np.vstack([low[::-1], EYE[1:], [JOIN]]))
    q = before([(v, foot(v)) for v in np.linspace(.80, .36, 7)]); A = BODY(q[:, 0], q[:, 1]) - BODY.normal(q[:, 0], q[:, 1]) * .014 + [0, 0, .012]; k.strip(A, np.stack([A[:, 0] * .97, np.minimum(A[:, 1] - .02, 1.765), A[:, 2] + .03], 1), up=(0, 0, -1))
    for up in ((.6, .8, 0), (-.6, -.8, 0)): k.strip([(.828, 1.722, .425), (.812, 1.742, .425), (.780, 1.764, .425), (.730, 1.786, .425)], [(.826, 1.722, .392), (.808, 1.741, .350), (.776, 1.763, .362), (.730, 1.785, .396)], up=up, **SATIN)          # a rubber flap in front of the tire
    for z in (.556, .614, .672): k.bead(BODY, before([(.458, z), (.58, z), (float(np.interp(z, [.55, .60, .70], [.660, .694, .704])), z)]), w=.018, h=-.010, sink=.03, arc=1, **SATIN)
    k.cut(BODY.moved(.004), before(oval(.780, .597, .047, .025, 2.5, 20)), step=(.05, .05), gap=0, lip=.004, col='#c9d0d8', m='plain', gloss=.9)
    # the block
    slot, intake = ahead(box_of(-.385, .385, .834, .858, .009)), ahead(box_of(-.372, .372, .600, .706, .018))
    k.cut(BLOCK, rounded([(-.428, .02), (.428, .02), (.428, _bl[-1] - .02), (-.428, _bl[-1] - .02)], .03), holes=[slot, intake], creases=[[(-1, v), (1, v)] for v in ahead([(0, .902), (0, .505), (0, .425)])[:, 1]], step=(.12, .07), roll=.018, gap=0, lip=.08, depth=.045, sides=(1,))
    for q in (slot, intake): k.floor_of(BLOCK, q, .046, sides=(1,))
    for z in (.627, .653, .679): k.bead(BLOCK, ahead([(-.372, z), (0, z), (.372, z)]), w=.012, h=-.014, sink=.035, sides=(1,), arc=1, **SATIN)
    k.cut(BLOCK.moved(.004), ahead(rounded([(-.26, .425), (.26, .425), (.31, .525), (-.31, .525)], .02)), step=(.2, .1), lip=.004, gap=0, sides=(1,), **SATIN)
    plate(k, 'front', .775, .235, .112)

def plate(k, side, z, w, h, x=0, y=1.982):
    """A holder for the number plate. The browser writes on the panel."""
    turn = 180 if side == 'front' else 0
    with k.at(x, y, z, rz=turn): k.plate(w + .030, h + .030, .030, at=(0, .010, 0), r=.014, seg=1, **SATIN); k.panel('plate', w, h, (0, -.012, 0), side=side)


# ---------- the tail: lamp strips, tailgate, bumper ----------
_tub = hug([(-.066, .60), (-.066, .66), (-.066, .694), (-.054, .707), (-.032, .709), (-.010, .700), (0, .672), (.004, .60), (.001, .54), (-.012, .49), (-.052, .450), (-.15, .425)], 1000); _tl = lengths(_tub); _rim = int(np.argmax(_tub[:, 1]))
STERN = Ring([(0, -1.94), (.40, -1.94), (.57, -1.94), (.603, -1.96), (.603, -2.03), (.603, -2.13), (.602, -2.19), (.590, -2.232), (.555, -2.248), (.44, -2.255), (.20, -2.262), (0, -2.262)])
TUB = Sheet(lambda t, s: STERN.place(t, lambda q, c, n: (lambda o: np.stack([c[..., 0] + n[..., 0] * o, c[..., 1] + n[..., 1] * o, np.interp(s, _tl, _tub[:, 1])], -1))(np.interp(s, _tl, _tub[:, 0]))))
def down_tub(z): return float(np.interp(-z, -_tub[_rim:, 1], _tl[_rim:]))                                              # place on the bumper's section at height z, on its outside
CAP = Sheet(lambda t, w: BODY(t, w) + BODY.normal(t, w) * (.006 + .060 * smooth(np.minimum(t, 2 * RING.L - t), RING.side(-1.86), RING.tail(.80)))[..., None], -1)     # the ends of the bumper stand out like steps
SLOT = box_of(.640, .718, .796, 1.180, .018)                                                                             # the hollow behind the red lamps (x, z)
HINGE = (.604, -2.050, 0)

@contextmanager
def tailgate(k):
    """Everything that swings with the tailgate. It turns around its right edge, seen from behind."""
    with k.node('tailgate', at=HINGE), k.at(*[-v for v in HINGE]): yield

def tail(k):
    a, e = behind(BESIDE_LAMPS), behind(lines(GATE, HEEL, WAIST, 10)); slot = behind(SLOT)
    k.cut(BODY, rounded([*sharp(a), *sharp(e[::-1])], 0), holes=[slot], depth=.03); k.floor_of(BODY, slot, .028); k.seam(BODY, e)
    # the ends of the bumper, with a step on top
    r = REAR[(REAR[:, 0] < -AXLE) & (REAR[:, 1] < .712) & (REAR[:, 1] > .515)]; t = np.linspace(RING.side(at_z(R_BACK, .712)), behind([(.592, .6)])[0, 0], 20); high, low = np.stack([t, up_to(t, .712)], 1), np.stack([t, up_to(t, .505)], 1); c = [upright(RING.turned(d)) for d in (-28, -62)]
    k.cut(CAP, rounded([*sharp(high), *sharp(low[::-1]), *sharp(beside(r))], 0), creases=c, step=(.12, .10), gap=.004, roll=.014)
    q = up_to(t, .736); k.strip(BODY(t, q) - BODY.normal(t, q) * .04, CAP(high[:, 0], high[:, 1] - .002) - CAP.normal(high[:, 0], high[:, 1]) * .013, **SATIN); k.seam(BODY, np.stack([t, up_to(t, .748)], 1), w=.05, deep=.02); A = CAP(t, up_to(t, .508)) - CAP.normal(t, up_to(t, .508)) * .014 + [0, 0, .012]; k.strip(A, np.stack([A[:, 0] * .90, np.maximum(A[:, 1] + .02, -1.80), A[:, 2] + .03], 1), up=(0, 0, -1))
    k.bead(CAP, np.stack([np.linspace(*behind([(.838, .6), (.628, .6)])[:, 0], 5), np.full(5, .592)], 1), w=.044, h=.010, arc=1, col='#d3202a', gloss=.8, m='plain')          # red reflectors
    # the thick middle, open on top like a tray
    a = float(STERN.side(-2.045)); b = 2 * STERN.L - a; c = STERN.tail(.596); k.cut(TUB, np.array([(a, .01), (b, .01), (b, _tl[-1] - .02), (a, _tl[-1] - .02)]), creases=[[(c, -1), (c, 2)], [(2 * STERN.L - c, -1), (2 * STERN.L - c, 2)], *[[(a - 1, down_tub(z)), (b + 1, down_tub(z))] for z in (.700, .670, .500)]], step=(.16, .06), hem=False, sides=(1,))
    k.strip([(-.62, -2.035, .66), (.62, -2.035, .66)], [(-.62, -2.035, .80), (.62, -2.035, .80)], up=(0, -1, 0), sides=(1,)); k.strip([(-.57, -2.205, .672), (.57, -2.205, .672)], [(-.57, -2.03, .676), (.57, -2.03, .676)], sides=(1,), col='#1d1d21', m='plain')          # the tray, and what closes it toward the car
    k.strip([(-.56, -2.14, .455), (.56, -2.14, .455)], [(-.52, -1.98, .350), (.52, -1.98, .350)], up=(0, -1, -.6), sides=(1,), **SATIN)
    plate(k, 'rear', .582, .290, .140, 0, -2.284)
    for s in (1, -1):
        for x, y, z, inner, outer, deep, tip in ((.430, -2.250, .632, .022, .042, .010, .032), (.470, -2.130, .418, .026, .040, -.020, .054)):          # tow eyes and exhausts
            with k.at(s * x, y, z, rx=90): k.spin([(inner, deep), (inner, tip), (outer, tip), (outer, -.06)], 12, **{**STEEL, 'col': '#6a6d76'}); k.spin([(0, deep), (inner, deep)], 12, **DARK)
    with tailgate(k):
        belt(k, np.linspace(RING.tail(.60), 2 * RING.L - RING.tail(.60), 8), (1,))
        cup = behind(box_of(-.562, -.420, .916, 1.060, .035)); other = (e * [-1, 1] + [2 * RING.L, 0])[::-1]; k.cut(BODY, rounded([*sharp(e), *sharp(other)], 0), holes=[cup], step=(.16, .12), sides=(1,), depth=.03); k.floor_of(BODY, cup, .028, sides=(1,))
        k.bead(BODY, behind([(-.491, z) for z in (.866, .95, 1.03, 1.112)]), w=.046, h=.036, sink=.02, sides=(1,))
        up = lines(GATE, 1.272, 1.735, 5); line = [*sharp(over_tail(up)), *sharp(over_tail([(.44, 1.790), (0, 1.793), (-.44, 1.790)])), *sharp(over_tail(up * [-1, 1])[::-1])]; k.cut(HOUSE, rounded(line, 0), step=(.2, .15), sides=(1,), **GLASS)


# ---------- on the roof ----------
def wing(k):
    """The wing over the tail window: a thin blade between two raised ends."""
    #              x     top   under  front   back
    S = np.array([(0,    1.839, 1.817, -1.995, -2.088), (.14,  1.839, 1.817, -1.995, -2.088), (.24,  1.838, 1.816, -1.985, -2.088), (.275, 1.838, 1.803, -1.95, -2.089), (.305, 1.843, 1.796, -1.91, -2.090), (.335, 1.859, 1.797, -1.88, -2.092), (.362, 1.874, 1.808, -1.86, -2.094),
                  (.390, 1.881, 1.815, -1.845, -2.095), (.440, 1.877, 1.810, -1.83, -2.095), (.50, 1.867, 1.801, -1.82, -2.093), (.56, 1.852, 1.787, -1.815, -2.088), (.600, 1.830, 1.772, -1.82, -2.080), (.628, 1.799, 1.755, -1.83, -2.068), (.645, 1.765, 1.738, -1.85, -2.054), (.660, 1.741, 1.724, -1.87, -2.038), (.692, 1.722, 1.708, -1.88, -2.006)])          # down to a tip at the corner of the roof
    x = S[:, 0]; f = [S[:, i] for i in range(1, 5)]; G = []
    for q, top, under, y0, y1 in zip(x, *f):
        thin = q < .25; base = lambda y: top - .014 if thin else crown(q, y) - .012; m = 6; ys = np.linspace(y0, y1 + .010, m); rise = smooth(np.linspace(0, 1, m), -.15, .70); up = [(y, base(y0) * (1 - r) + top * r) for y, r in zip(ys, rise)]
        low = [(y1, top - .010), (y1 + .004, under), (y1 + .06, under + (.002 if thin else -.006)), (y0 + .02, under + .004 if thin else base(y0) - .02)]; G.append([(q, *p) for p in up + low])
    G = np.array(G); k.loft(np.concatenate([(G * [-1, 1, 1])[::-1], G[1:]]), crisp=34)
    z = crown(0, -1.76); G = []                                                                                          # the shark fin antenna
    for h in np.linspace(0, 1, 6): y0, y1 = -1.655 - .118 * h ** .80, -1.838 - .004 * h; w = .034 * (1 - h) ** .7 + .004; a = np.arange(8) * math.tau / 8; G.append(np.stack([w * np.sin(a), (y0 + y1) / 2 + (y0 - y1) / 2 * np.cos(a), np.full(8, z - .006 + .125 * h)], 1))
    k.loft(G, crisp=50)

def rails(k):
    y = np.array([-.165, -.20, -.26, -.55, -.90, -1.25, -1.60, -1.74, -1.79]); lift = np.interp(y, [-1.79, -1.74, -.26, -.20, -.165], [.004, .034, .036, .030, .002]); P = np.array([(.612 * _slim(q) / .7225, q, crown(.612, q) + h) for q, h in zip(y, lift)])
    k.sweep(P, np.tile([0, 0, 1.], (len(y), 1)), [(-.021, -.044, -1, 0), (-.021, -.008, -1, 0), (-.013, 0, 0, 1), (.013, 0, 0, 1), (.021, -.008, 1, 0), (.021, -.044, 1, 0)], **{**PAINT, 'col': '#1c1d22', 'gloss': .8})


# ---------- along the sides ----------
VENT = rounded([(.758, .820, .006), (.758, 1.150, .006), (.876, 1.150, .014), (.876, .915, .02), (.796, .820, .012)], .01, 2)
def handles(k):
    for y in (-.049, -.829):
        t, w = beside([(y, 1.117)])[0]; k.cut(BODY.moved(.002), oval(t, w - .002, .062, .048, 4, 20), hem=False, **DARK); k.bead(BODY, [(t + a, w) for a in np.linspace(-.105, .105, 5)], w=.036, h=.030, r=.010, sink=-.002, arc=1)

def vents(k):
    """The upright vent behind the front wheel."""
    k.floor_of(BODY, beside(VENT), .016)
    for z in np.linspace(.880, 1.115, 6): k.bead(BODY, beside([(.750, z), (float(np.interp(z, [.820, .915], [.804, .884])), z + .006)]), w=.026, h=.001, sink=.016, arc=1, **SATIN)

def mirrors(k):
    for s in (1, -1):
        with k.flip(s):
            k.tube([(.79, .585, 1.268), (.865, .52, 1.282), (.925, .45, 1.315)], .034, n=6, round=False, **PAINT)
            k.box(.210, .150, .176, (.988, .425, 1.366), (0, 0, -6), b=.042, seg=3, top=(.94, .86), mid=True, **PAINT)
            with k.at(.982, .345, 1.364, rz=-6): k.plate(.168, .134, .008, at=(0, 0, 0), r=.022, col='#8ea4bd', m='plain', gloss=.9, b=0)

def steps(k):
    """The side steps: a dark beam with two wide pads."""
    for s in (1, -1):
        with k.flip(s):
            k.tube([(.80, .705, .375), (.920, .640, .368), (.925, .10, .368), (.925, -.60, .368), (.80, -.745, .375)], .030, n=6, round=False, **SATIN)
            for y0, y1 in ((-.690, -.255), (-.075, .360)): k.box(.165, y1 - y0, .038, (.930, (y0 + y1) / 2, .374), b=.010, seg=1, **SATIN); k.box(.118, y1 - y0 - .05, .010, (.934, (y0 + y1) / 2, .396), col='#8b8e96', m='metal', gloss=.62, b=0)

def markers(k):
    """The amber lamps in front of the front wheels."""
    for s, node in ((1, 'blink_r'), (-1, 'blink_l')):
        with k.node(node): q = arch_line(1.038, False)[_half:]; k.bead(BODY, beside([(at_z(q, z), z) for z in np.linspace(.655, .820, 4)]), w=.040, h=.018, sink=.0, sides=(s,), arc=1, col='#ff8a1c', m='led', gloss=.7, glow=.5)


# ---------- lamps ----------
def tile(k, w, h, bar, out, **mat):
    """The frame of a square lamp: four bars with soft corners, standing `out` out of the surface."""
    i24 = np.array([2, 3, 4, 8, 9, 10, 14, 15, 16, 20, 21, 22]); n = 12; a, b = oval(0, 0, w / 2, h / 2, 6, 24)[i24], oval(0, 0, w / 2 - bar, h / 2 - bar, 7, 24)[i24]; at = lambda q, y: np.stack([q[:, 0], np.full(n, y), q[:, 1]], 1); rows = [at(a, .02), at(a, -out), at(b, -out), at(b, .004)]; V, N, F = [], [], []; mid = np.array([0, -1, 0])
    for r in range(3):
        for i in range(n):
            j = (i + 1) % n; q = np.array([rows[r][i], rows[r][j], rows[r + 1][j], rows[r + 1][i]]); m = unit(np.cross(q[1] - q[0], q[3] - q[0])); c = q.mean(0) * [1, 0, 1]; m = m * (1 if m @ (mid if r == 1 else c * (1 if r == 0 else -1)) > 0 else -1); side = int(((i24[i] + .5) / 6 + .5) % 4) % 2
            f = np.arange(4) + len(V); V += list(q); N += [unit(m + np.array([.014, 0, 0]) * side * (r == 1))] * 4; F += [f[[0, 1, 2]], f[[0, 2, 3]]] if np.cross(q[1] - q[0], q[3] - q[0]) @ m > 0 else [f[[0, 2, 1]], f[[0, 3, 2]]]
    k.emit(np.array(V), np.array(N), np.array(F), **mat)

def taillights(k):
    red, white = dict(col='#e0202a', m='led', gloss=.8), dict(col='#f2f4f7', m='led', gloss=.9)
    for z in (1.090, .902):                                                                                              # two large red ones on each side
        t, w = behind([(.679, z)])[0]
        for s in (1, -1):
            with k.flip(s), k.on(BODY, t, w): k.plate(.104, .126, .010, at=(0, .012, 0), r=.02, col='#4a0b10', m='plain', gloss=.7, b=0)
            with k.node('brake'), k.flip(s), k.on(BODY, t, w): tile(k, .118, .140, .023, .016, glow=.30, **red); k.plate(.058, .080, .014, at=(0, .001, 0), r=.018, col='#ff4a3d', m='led', gloss=.8, glow=.75, b=.004, seg=1)
    for s in (1, -1):
        with k.flip(s), k.on(BODY, *behind([(.679, .996)])[0]): k.plate(.068, .026, .012, at=(0, .004, 0), r=.006, col='#b9bec9', gloss=.8, b=0)          # a clear strip between them
    for z in (.942, .869):                                                                                               # two small white ones further out
        t, w = behind([(.824, z)])[0]
        for s in (1, -1):
            with k.node('brake'), k.flip(s), k.on(BODY, t, w): tile(k, .072, .063, .0130, .010, glow=.25, **red)
            with k.node('reverse'), k.flip(s), k.on(BODY, t, w): k.plate(.045, .036, .010, at=(0, -.001, 0), r=.009, glow=.25, b=0, **white)
    p = BODY(*[np.array([v]) for v in behind([(.679, 1.003)])[0]])[0]
    for s, side in ((1, 'r'), (-1, 'l')): k.spot('tail_' + side, s * p[0], p[1], p[2], 180)

def headlights(k):
    """A round lamp with a ring of daylight in a square housing. The edge of the hood cuts off its top."""
    t, w = before([LAMP])[0]; p = BODY(np.array([t]), np.array([w]))[0]; under = lambda x: brow(LAMP[0] - .93 * x) - LAMP[1] - .020
    for s, side in ((1, 'r'), (-1, 'l')):
        with k.flip(s), k.on(BODY, t, w), k.at(rx=90): k.spin([(.036, -.050), (.074, -.030)], 24, col='#4d525e', m='metal', gloss=.9)
        with k.node('head'), k.flip(s), k.on(BODY, t, w), k.at(rx=90):
            k.spin([(.073, -.040), (.073, -.018), (.101, -.018), (.101, -.050)], 24, below=under, col='#f8faff', m='led', gloss=.6, glow=1); k.spin([(0, -.030), (.028, -.032), (.036, -.050)], 16, col='#9fb2cc', m='led', gloss=.9, glow=.15)
        k.spot('head_' + side, s * p[0], p[1], p[2])


# ---------- letters ----------
def letters(k, words, sheet, middle, height, pitch, font='wide', right=1, up=1, col='#a9aeb8', **kw):
    """Flat letters that follow a curved surface. middle: place on the sheet. pitch: from one letter to the next. right, up: which way the sheet counts, seen by the reader."""
    if font not in LETTERS: LETTERS[font] = bpy.data.fonts.load(os.path.join(HERE, 'font', f'archivo-{font}.ttf'))
    for i, one in enumerate(words):
        cu = bpy.data.curves.new('letter', 'FONT'); cu.body, cu.font, cu.size, cu.resolution_u = one, LETTERS[font], 1, 2; o = bpy.data.objects.new('letter', cu); SCENE.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.calc_loop_triangles()
        V = np.array([v.co[:2] for v in me.vertices]); F = np.array([t.vertices[:] for t in me.loop_triangles]); lo, hi = V.min(0), V.max(0); V = (V - (lo + hi) / 2) * height / (hi[1] - lo[1]); u, v = middle[0] + right * (V[:, 0] + (i - (len(words) - 1) / 2) * pitch), middle[1] + up * V[:, 1]
        P, N = sheet(u, v), sheet.normal(u, v); t = P[F]; turned = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * N[F[:, 0]]).sum(1) < 0; F[turned] = F[turned][:, ::-1]; k.emit(P, N, F, **{**dict(col=col, m='sign', gloss=.5), **kw}); bpy.data.objects.remove(o); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)

def names(k):
    """The name on the nose, and the number of the long model on the tailgate."""
    s = float(np.interp(-1.104, -_hood[:, 1], _hs)); letters(k, 'DEFENDER', HOOD.moved(.004), (0, s), .054, .098, right=-1, up=-1)
    with tailgate(k): t, w = behind([(-.500, .800)])[0]; letters(k, '130', BODY.moved(.004), (t, w), .056, .058, right=-1)


# ---------- the spare wheel ----------
SPARE, COVER = (.062, -2.075, 1.072), dict(col='#24252b', m='metal', gloss=.7)
def spare(k):
    """The spare wheel under its smooth round cover: brushed metal, a little lighter than the paint, with a soft ring of light toward its edge."""
    with k.node('spare', at=[a - b for a, b in zip(SPARE, HINGE)], parent='tailgate'), k.at(rx=90, k=1.03):
        k.spin([(0, .291), (.08, .2905), (.16, .2885), (.23, .2850), (.265, .2824), (.30, .2798, 48), (.345, .2750), (.372, .271), (.383, .275), (.392, .272), (.397, .264)], 24,
               tones=['#3a3d45', '#3a3d45', '#3b3e46', '#41444d', '#4b4f59', '#5d616c', '#6c707b', '#575b65', '#969ba7', '#5a5e68', '#4c505a'], **COVER)          # a raised line runs around its edge and catches the light
        k.spin([(.397, .264), (.412, .252), (.421, .234), (.425, .210)], 48, tones=['#4c505a', '#3f424b', '#34363e', '#2b2d34'], **COVER); k.spin([(.425, .210), (.425, .085), (.418, .070)], 48, col='#2b2c31', m='plain', gloss=.25); k.spin([(.418, .070), (.10, .062, 24), (.10, 0)], 48, **DARK)


# ---------- the wheel ----------
def blocks(k, S, faces, end=(), shades=None, **mat):
    """Tread blocks and spokes. S: blocks x section points x 2 ends x 3. Only what shows is made: `faces` between two points of the section each, and the outline of both ends. shades: a color for every face."""
    V, N, F, C = [], [], [], []
    for b in np.asarray(S, float):
        mid = b.mean((0, 1))
        for i, q in enumerate([b[[i, i, j, j], [0, 1, 1, 0]] for i, j in faces] + [b[list(end), e] for e in (0, 1) if end]):
            c = unit(np.cross(q[1] - q[0], q[2] - q[0]) + np.cross(q[2] - q[0], q[-1] - q[0])); f = np.array([(0, i, i + 1) for i in range(1, len(q) - 1)]) + len(V); out = c @ (q.mean(0) - mid) > 0; V += list(q); N += [c if out else -c] * len(q); F += list(f if out else f[:, ::-1])
            if shades: C += [lin(shades[i])] * len(q)
    if shades: mat['col'] = np.array(C)
    k.emit(np.array(V), np.array(N), np.array(F), **mat)

def wheel(k):
    """One wheel around its axle, outer face toward +x: a tall tire with thick blocks, twenty spokes with one light edge each, a light cap."""
    tire, hub = dict(col='#181c25', m='plain', gloss=.12), dict(col='#15161b', m='metal', gloss=.85); rim = {**hub, 'col': '#33353d', 'glow': .03}          # the painter darkens every narrow face, except those with a trace of glow
    gap = {**DARK, 'm': 'metal'}; turn = lambda x, r, a: np.array([x, r * math.sin(a), r * math.cos(a)]); step = math.tau / 30
    with k.node('wheel'):
        with k.at(ry=90):
            k.spin([(.352, .134), (.396, .112), (.396, -.112), (0, -.105)], 30, **{**tire, 'col': '#0e1016'}); k.spin([(.292, .122), (.300, .131), (.352, .134)], 30, **tire)
            k.spin([(.266, .112), (.272, .124), (.288, .126), (.292, .122)], 30, **rim); k.spin([(0, .036), (.258, .040), (.266, .112, 30)], 15, **gap); k.spin([(.188, .066), (.190, .1055), (.201, .1065), (.203, .066)], 20, **rim)
            k.spin([(.050, .096), (.083, .094)], 16, **hub); k.spin([(.082, .101), (.097, .100), (.099, .060)], 16, **{**STEEL, 'col': '#43464f'}); k.spin([(0, .112), (.028, .111), (.037, .107), (.040, .092)], 12, col='#c4c9d2', m='metal', gloss=.7)
        spokes, outer, inner, middle = [], [], [], []
        for i in range(20):
            a = i * math.tau / 20; e = np.array([0, math.cos(a), -math.sin(a)]); foot, tip = turn(.088, .080, a), turn(.112, .272, a); spokes.append([[foot + e * w * .0075 - [d, 0, 0], tip + e * w * .0115 - [d, 0, 0]] for w, d in ((-1, .032), (-1, 0), (.45, 0), (1, .003), (1, .032))])
        for i in range(30):          # the outer blocks reach down the side of the tire
            a, w, low = i * step, step * .37, .345 if i % 2 else .358; outer.append([[turn(x, r, a - w * g), turn(x, r, a + w * g)] for x, r, g in ((.066, RADIUS, .96), (.118, RADIUS - .001, .96), (.141, .394, .96), (.145, low, .90), (.100, 1.02 - 2 * low, .90))])
            a += .5 * step; inner.append([[turn(-x, r, a - w), turn(-x, r, a + w)] for x, r in ((.066, RADIUS), (.118, RADIUS - .001), (.141, .394), (.108, .3878), (.066, .380))])
            for s in (1, -1): a = (i + (.02 if s < 0 else .52)) * step; w = step * .39; middle.append([[turn(s * x, r, a - w), turn(s * x, r, a + w)] for x, r in ((.006, RADIUS), (.050, RADIUS), (.0526, .386), (.0034, .386))])
        blocks(k, spokes, ((0, 1), (1, 2), (2, 3), (3, 4)), shades=['#0c0d10', '#33353d', '#757984', '#0c0d10'], **rim); side = (0, 1), (1, 2), (2, 3)
        blocks(k, outer, (*side, (3, 4)), (0, 1, 2, 3, 4), **tire); blocks(k, inner, (*side, (4, 0)), (0, 1, 2, 4), **tire); blocks(k, middle[::2], side[:2], (0, 1, 2, 3), **tire); blocks(k, middle[1::2], side[:1], (0, 1, 2, 3), **tire)

def under(k):
    """What shows below the car: a dark floor between the wheels, sides only."""
    for w, y0, y1, z in ((.60, -1.97, 1.62, .345), (.80, -.70, .70, .372)):
        P = np.array([(x, y, h) for x, y in ((-w, y0), (w, y0), (w, y1), (-w, y1)) for h in (z, .50)]); N = np.zeros((16, 3)); Q, F = [], []
        for i, n in enumerate(((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))): j = (i + 1) % 4; Q += [P[i * 2], P[j * 2], P[j * 2 + 1], P[i * 2 + 1]]; N[i * 4:i * 4 + 4] = n; F += [(i * 4, i * 4 + 1, i * 4 + 2), (i * 4, i * 4 + 2, i * 4 + 3)]
        k.emit(np.array(Q), N, np.array(F), **DARK)

def shell(k):
    """A coarse dark skin close behind all panels. Whoever looks through a gap sees it, and never the inside of the car."""
    inner = lambda sheet, u, v, deep=.030: (sheet(u, v) - sheet.normal(u, v) * np.expand_dims(deep, -1), sheet.normal(u, v)); grid = lambda a, b: np.meshgrid(a, b, indexing='ij')
    t, r = grid(np.linspace(0, RING.L, 46), np.linspace(0, 1, 7)); w = .43 + r * (np.minimum(1.22, TOP(t) - .02) - .43); wheel = lambda P: (np.abs(P[:, 0]) > .55) & np.any([arch(P[:, 1] - c, P[:, 2], c < 0) < 1.14 for c in (AXLE, -AXLE)], axis=0)
    k.skin(*inner(BODY, t, w, .090 - .045 * smooth(t, RING.side(1.72), RING.side(1.50))), skip=wheel)                     # deeper at the front, behind the headlights
    q, r = grid(np.linspace(0, 1, 20), np.linspace(0, 1, 5)); t = CABIN.side(front_edge(np.clip(r * 1.12 - .08, 0, 1))[..., 0]); t = t + (CABIN.L - t) * q; z = 1.22 + r * (.502 + .058 * smooth(-CABIN.c(t)[..., 1], -.1, .3)); k.skin(*inner(HOUSE, t, z))
    k.skin(*inner(SHIELD, *grid(np.linspace(-1, 1, 9), np.linspace(-.05, 1, 4))), sides=(1,)); k.skin(*inner(ROOF, *grid(np.linspace(.05, _sl[-1] - .05, 10), np.linspace(.03 - EAVES, EAVES - .03, 13))), sides=(1,))
    h = np.linspace(-.05, 1, 4); e = front_edge(h); k.strip(inner(HOUSE, CABIN.side(e[:, 0]), e[:, 1])[0], inner(SHIELD, np.ones(4), h)[0], up=(.7, .7, .1))

def lining(k):
    """A dark lining close behind all panels."""
    grid = lambda a, b: np.meshgrid(a, b, indexing='ij'); inner = lambda sheet, u, v, deep=.016: (sheet(u, v) - sheet.normal(u, v) * deep, sheet.normal(u, v))
    t, r = grid(np.linspace(0, RING.L, 100), np.linspace(0, 1, 15)); w = .39 + r * (np.minimum(1.245, TOP(t) - .004) - .39); k.skin(*inner(BODY, t, w))
    q, r = grid(np.linspace(0, 1, 58), np.linspace(0, 1, 10)); t = CABIN.side(front_edge(np.clip(r * 1.12 - .08, 0, 1))[..., 0]); t = t + (CABIN.L - t) * q; z = 1.235 + r * (.485 + .058 * smooth(-CABIN.c(t)[..., 1], -.1, .3)); k.skin(*inner(HOUSE, t, z))
    k.skin(*inner(SHIELD, *grid(np.linspace(-1, 1, 25), np.linspace(-.03, 1, 9))), sides=(1,)); k.skin(*inner(ROOF, *grid(np.linspace(.02, _sl[-1] - .03, 40), np.linspace(.01 - EAVES, EAVES - .01, 31))), sides=(1,))
    x, s = grid(np.linspace(-.80, .80, 27), np.linspace(hood_s(0, .72), _hs[-1], 24)); k.skin(*inner(HOOD, x, s), sides=(1,)); k.skin(*inner(PILLAR, *grid(np.linspace(0, 1, 5), np.linspace(-.1, 1, 12)), .012))
    k.skin(*inner(BLOCK, *grid(np.linspace(-.44, .44, 23), np.linspace(.02, _bl[-1] - .02, 20))), sides=(1,)); a = float(STERN.side(-2.045)); k.skin(*inner(TUB, *grid(np.linspace(a, 2 * STERN.L - a, 40), np.linspace(.02, _tl[-1] - .03, 20))), sides=(1,))

def core(k):
    """Dark walls inside of the car, lengthwise and across."""
    def wall(P, n):
        P = np.array(P, float); F = np.array(tessellate_polygon([[Vector(p) for p in P]]))
        for s in (1, -1): k.emit(P, np.tile(np.array(n, float) * s, (len(P), 1)), F if (np.cross(P[F[0, 1]] - P[F[0, 0]], P[F[0, 2]] - P[F[0, 0]]) @ n) * s > 0 else F[:, ::-1], **DARK)
    wall([(0, y, z) for y, z in ((1.80, .42), (1.80, .92), (1.78, 1.06), (1.62, 1.20), (.74, 1.20), (.33, 1.68), (.10, 1.74), (-.30, 1.79), (-1.88, 1.78), (-1.97, 1.68), (-2.02, 1.20), (-2.02, .42))], (1, 0, 0))
    for y, w in ((.60, (.42, .56, .70, .95, 1.08, 1.16, 1.21)), (-.26, (.42, .56, .70, .95, 1.08, 1.16, 1.21)), (-1.14, (.96, 1.08, 1.16, 1.21)), (-1.84, (.55, .70, .95, 1.08, 1.16, 1.21))):
        w = np.array(w); n = len(w); t = np.full(n, RING.side(y)); P = BODY(t, w) - BODY.normal(t, w) * .022; z = np.array([1.31, 1.50, 1.69]) if y < 0 else np.array([]); Q = HOUSE(np.full(len(z), CABIN.side(y)), z) - [.016, 0, 0]; P = np.vstack([P, Q]) if len(z) else P; P[:, 1] = y; wall(np.vstack([P, P[::-1] * [-1, 1, 1]]), (0, 1, 0))
    wall([(x * s, y, 1.21) for s, o in ((1, 1), (-1, -1)) for x, y in ((.80, -1.95), (.835, -1.6), (.845, .5), (.77, .72))[::o]], (0, 0, 1))

def facts(k):
    """Points the game asks for."""
    for name, x, y in (('fr', TRACK, AXLE), ('fl', -TRACK, AXLE), ('rr', TRACK, -AXLE), ('rl', -TRACK, -AXLE)): k.spot('wheel_' + name, x, y, RADIUS)
    for name in ('exhaust', 'smoke'): k.spot(name, .47, -2.19, .42, 180)
    k.spot('roof', 0, -.80, crown(0, -.80)); k.spot('hood', 0, 1.30, float(hood(np.array([0.]), np.array([hood_s(0, 1.30)]))[0, 2]))


if __name__ == '__main__':
    k = Car('defender', alone=True)
    for part in (doors, quarters, fenders, lips, wells, bonnet, top, cabin_panels, face, tail, wing, rails, handles, vents, mirrors, steps, markers, headlights, taillights, names, spare, wheel, under, facts): part(k)
    lighten(k, shell, lining, core)
