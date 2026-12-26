"""Soft sculpting for things without straight edges: animals, boulders and deep snow.

Clay: shapes that melt into each other. `Clay.mesh()` finds the skin around them, keeps it light and gives every
corner the true direction of the surface, so that few triangles still look smooth. `Cap` is the snow that lies on it.
Blanket: deep snow over the ground, with drifts, banks and paths.
"""
from kit import *


# ---------- clay ----------
class Clay:
    """A lump of shapes. Call it with points to learn how far each one is from the surface (negative inside)."""
    def __init__(self, floor=None): self.shapes, self.floor, self.frame = [], floor, Matrix()

    @contextmanager
    def turn(self, at, rot=(0, 0, 0), k=1):
        """Sculpt in a moved, turned (degrees) and scaled frame: a head on a neck, for example."""
        old = self.frame; self.frame = old @ Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((k, k, k, 1))
        try: yield self
        finally: self.frame = old

    def _go(self, p): return np.array(self.frame @ Vector(p))

    def limb(self, points, melt=.04, side=(1, 0, 0), both=False, dig=False, bend=0):
        """A rounded chain through (x, y, z, radius) points. A fifth number is the half width along `side`, for slim or flat parts.
        melt: how softly it flows into what is already there. both: the same again on the other side. dig: take it away instead. bend: links per point, for a smooth curve."""
        P0 = [np.array(p if len(p) > 4 else (*p, p[3]), float) for p in points]; P0 = ease(P0, k=bend) if bend else P0
        for s in ((1, -1) if both else (1,)):
            P = P0; f = self.frame.to_scale().x; n = np.array(self.frame.to_3x3() @ Vector((side[0] * s, side[1], side[2]))); n /= np.linalg.norm(n)
            P = [np.r_[self._go((p[0] * s, p[1], p[2])), p[3] * f, p[4] * f] for p in P]; self.shapes += [('limb', a, b, n, (melt * f if i == 0 else None), dig) for i, (a, b) in enumerate(zip(P, P[1:] or P))]
        return self

    def egg(self, at, r, rot=(0, 0, 0), melt=.04, both=False, dig=False):
        """A ball with its own radius along x, y and z, turned by `rot` degrees."""
        R3 = self.frame.to_3x3(); f = R3.to_scale().x
        for s in ((1, -1) if both else (1,)):
            R = np.array(R3 * (1 / f) @ Euler([math.radians(a) for a in (rot[0], rot[1] * s, rot[2] * s)]).to_matrix()); self.shapes.append(('egg', self._go((at[0] * s, at[1], at[2])), np.array(r, float) * np.ones(3) * f, R, melt * f, dig))
        return self

    def stone(self, at, r, k=(1, 1, .8), n=14, seed=1, melt=.02, dig=False):
        """A boulder: a lump cut by n crooked planes, with worn edges. r: about its radius, k: stretched along x, y and z."""
        q = random.Random(seed); N = []
        for i in range(n): z = 1 - 2 * (i + .5) / n; a = i * 2.39996 + q.uniform(-.5, .5); w = math.sqrt(1 - z * z); N.append((w * math.cos(a), w * math.sin(a), z))
        self.shapes.append(('stone', self._go(at), (np.array(N), np.array([q.uniform(.74, 1) for _ in N])), np.array(k, float) * r, melt, dig)); return self

    def __call__(self, P):
        P = np.asarray(P, float); out = np.full(len(P), 9.); chain = None
        for kind, a, b, c, melt, dig in self.shapes:                      # the links of one chain join plainly, whole chains melt
            d = dict(limb=_limb, egg=_egg, stone=_stone)[kind](P, a, b, c)
            if melt is None: chain[0] = np.minimum(chain[0], d); continue
            if chain: out = _melt(out, *chain)
            chain = [d, melt, dig]
        out = _melt(out, *chain); return out if self.floor is None else np.maximum(out, self.floor - P[:, 2])

    def slope(self, P, e=8e-4):
        """The direction away from the surface at some points."""
        P = np.asarray(P, float); g = np.stack([self(P + d) - self(P - d) for d in np.eye(3) * e], 1); return g / (np.linalg.norm(g, axis=1)[:, None] + 1e-12)

    def settle(self, P, times=3):
        """Move points onto the surface."""
        for _ in range(times): P = P - np.clip(self(P), -.02, .02)[:, None] * self.slope(P)
        return P

    def mesh(self, faces, step=.01):
        """About `faces` triangles around the clay: corners and triangles. step: the size of the net that catches it, smaller for thin parts."""
        V, Q = net(self, *self.reach(), step); me = bpy.data.meshes.new('n'); me.from_pydata(self.settle(V, 2).tolist(), [], Q.tolist()); o = bpy.data.objects.new('n', me); SCENE.collection.objects.link(o)
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio, d.use_collapse_triangulate = min(1, faces / (2 * len(Q))), True
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles(); V = np.array([v.co[:] for v in ev.vertices]); T = np.array([t.vertices[:] for t in ev.loop_triangles]); bpy.data.objects.remove(o, do_unlink=True)
        return self.settle(V), T

    def reach(self, room=.03):
        """The corners of a box that holds everything."""
        lo, hi = [], []
        for kind, a, b, c, _, dig in self.shapes:
            if dig: continue
            p, r = (np.array([a[:3], b[:3]]), max(a[3:].max(), b[3:].max())) if kind == 'limb' else (a[None], b.max() if kind == 'egg' else c * 1.1); lo.append(p.min(0) - r); hi.append(p.max(0) + r)
        return np.min(lo, 0) - room, np.max(hi, 0) + room

def _melt(a, d, k, dig):
    k = max(k, 1e-6)
    if dig: h = np.clip(.5 - .5 * (d + a) / k, 0, 1); return a + (-d - a) * h + k * h * (1 - h)
    h = np.clip(.5 + .5 * (d - a) / k, 0, 1); return d + (a - d) * h - k * h * (1 - h)

def _limb(P, a, b, n):
    ab, q = b[:3] - a[:3], P - a[:3]; t = np.clip(q @ ab / max(ab @ ab, 1e-9), 0, 1); q = q - t[:, None] * ab; r, w = a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t
    if np.allclose(a[3], a[4]) and np.allclose(b[3], b[4]): return np.linalg.norm(q, axis=1) - r
    u = q @ n; u2, v2 = u * u, (q * q).sum(1) - u * u; k0, k1 = np.sqrt(u2 / w ** 2 + v2 / r ** 2), np.sqrt(u2 / w ** 4 + v2 / r ** 4); return np.where(k1 < 1e-6, -np.minimum(r, w), k0 * (k0 - 1) / np.maximum(k1, 1e-6))

def _egg(P, at, r, R): q = (P - at) @ R; k0, k1 = np.linalg.norm(q / r, axis=1), np.linalg.norm(q / r ** 2, axis=1); return np.where(k1 < 1e-6, -r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-6))

def _stone(P, at, planes, k):
    N, D = planes; d = ((P - at) / k) @ N.T - D; top = d.max(1); return (top + np.log(np.exp((d - top[:, None]) * 30).sum(1)) / 30) * k.min()

class Cap(Clay):
    """The snow that lies on something sculpted: `deep` on top, down to the height `line`, with a soft rim."""
    def __init__(self, under, deep=.15, line=0., rim=.08, seed=1): self.under, self.deep, self.line, self.rim, self.seed = under, deep, line, rim, seed
    def __call__(self, P): P = np.asarray(P, float); x, y, z = P.T; line = self.line + self.rim * .5 * (np.sin(x * 5 + self.seed) + np.sin(y * 4.3 + self.seed * 2.3)); return -_melt(.02 - self.under(P - [0, 0, self.deep]), z - line, self.rim, False)
    def reach(self, room=.03): lo, hi = self.under.reach(room); return np.r_[lo[:2] - .03, max(lo[2], self.line - 3 * self.rim)], hi + [.03, .03, self.deep + .03]

def net(f, lo, hi, step):
    """Catch the surface f = 0 in a net: one corner in every cell that it passes through, one face for every edge that crosses it."""
    wide = 4; n = (np.ceil((hi - lo) / step / wide).astype(int) + 1) * wide; at = lambda i: lo + i * step
    rough = np.stack(np.meshgrid(*[np.arange(0, m + 1, wide) for m in n], indexing='ij'), -1); d = f(at(rough).reshape(-1, 3)).reshape(rough.shape[:3])       # first look with wide steps, then only near the surface
    close = np.abs(d) < step * wide * 1.9; near = np.zeros(np.array(d.shape) - 1, bool)
    for i in range(8): near |= close[(slice(i & 1, None if i & 1 else -1), slice(i >> 1 & 1, None if i >> 1 & 1 else -1), slice(i >> 2, None if i >> 2 else -1))]
    grow = lambda a: np.repeat(np.repeat(np.repeat(a, wide, 0), wide, 1), wide, 2); D = grow(d[:-1, :-1, :-1]); on = np.argwhere(grow(near)); D[tuple(on.T)] = np.concatenate([f(at(q)) for q in np.array_split(on, max(1, len(on) // 60000))])
    inside = D < 0; total, count, crossings = np.zeros((*D.shape, 3)), np.zeros(D.shape), []; E = np.eye(3, dtype=int)
    for ax in range(3):
        s, e = [slice(None)] * 3, [slice(None)] * 3; s[ax], e[ax] = slice(0, -1), slice(1, None); i = np.argwhere(inside[tuple(s)] != inside[tuple(e)]); u, v = E[(ax + 1) % 3], E[(ax + 2) % 3]; i = i[(i @ u > 0) & (i @ v > 0)]
        a, b = D[tuple(i.T)], D[tuple((i + E[ax]).T)]; p = i + E[ax] * (a / (a - b))[:, None]; around = [i, i - u, i - u - v, i - v]; crossings.append((around, inside[tuple(i.T)]))
        for q in around: np.add.at(total, tuple(q.T), p); np.add.at(count, tuple(q.T), 1)
    full = np.argwhere(count > 0); cell = np.full(D.shape, -1); cell[tuple(full.T)] = np.arange(len(full)); faces = []
    for around, out in crossings: q = np.stack([cell[tuple(c.T)] for c in around], 1); q[~out] = q[~out][:, ::-1]; faces.append(q)
    return at(total[tuple(full.T)] / count[tuple(full.T)][:, None]), np.concatenate(faces)


# ---------- deep snow ----------
def ramp(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)

class Blanket:
    """Deep, soft snow over the ground. Heaps are put on it, paths and hollows pressed into it. Call it with x, y to learn how high it lies."""
    def __init__(self, ground, inside, bumps, deep=.3, least=.08):
        """ground(x, y): the height below. inside(x, y): meters to the edge of the blanket, negative outside. bumps(x, y, size, seed): soft noise from -1 to 1."""
        self.ground, self.inside, self.bumps, self.deep, self.least, self.marks = ground, inside, bumps, deep, least, []

    def _near(self, x, y, r, f):
        """Change the depth with f(x, y, depth), only within r of a point."""
        def mark(X, Y, h):
            on = (np.abs(X - x) < r) & (np.abs(Y - y) < r)
            if on.any(): h = h.copy(); h[on] = f(X[on], Y[on], h[on])
            return h
        self.marks.append(mark); return self

    def heap(self, x, y, r, high, long=1., turn=0):
        """A soft hill (or a hollow, if high is negative) of radius r, stretched along `turn` degrees."""
        c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        return self._near(x, y, r * max(1, long), lambda X, Y, h: h + high * ramp(1.1 - 1.1 * np.hypot(((X - x) * c + (Y - y) * s) / long, (Y - y) * c - (X - x) * s) / r))

    def ring(self, x, y, r, wide, high, gap=None, half=30):
        """Snow banked up around something round. gap: the direction (degrees) that stays free, half: how far to each side."""
        def f(X, Y, h):
            t = ramp(1 - np.abs(np.hypot(X - x, Y - y) - r) / wide)
            if gap is not None: t = t * ramp((np.abs((np.degrees(np.arctan2(Y - y, X - x)) - gap + 180) % 360 - 180) - half) / 18)
            return h + high * t
        return self._near(x, y, r + wide, f)

    def level(self, x, y, r, z, soft=.5):
        """Trodden or shovelled flat, at the height z."""
        def f(X, Y, h): return h + (z - self.ground(X, Y) - h) * ramp((r + soft - np.hypot(X - x, Y - y)) / soft)
        return self._near(x, y, r + soft, f)

    def press(self, line, wide, deep):
        """A path: a curve through (x, y) points, pressed in with a low rim on both sides. `wide` to each side."""
        P = np.array([p[:2] for p in ease([Vector((*p, 0)) for p in line], k=4)])
        def f(X, Y, h):
            d = np.full(len(X), 99.)
            for a, b in zip(P, P[1:]): ab = b - a; t = np.clip(((X - a[0]) * ab[0] + (Y - a[1]) * ab[1]) / max(ab @ ab, 1e-9), 0, 1); d = np.minimum(d, np.hypot(X - a[0] - t * ab[0], Y - a[1] - t * ab[1]))
            return h - deep * ramp((1.15 - d / wide) * 2) + deep * .3 * ramp(1 - np.abs(d / wide - 1.5) / .6)
        mid = (P.max(0) + P.min(0)) / 2; return self._near(*mid, float(np.max(P.max(0) - mid)) + 2.2 * wide, f)

    def __call__(self, x, y):
        X, Y = np.atleast_1d(np.asarray(x, float)).ravel(), np.atleast_1d(np.asarray(y, float)).ravel(); g, e = self.ground(X, Y), self.inside(X, Y); t = ramp(e / .9); h = self.deep * (1 + .55 * self.bumps(X, Y, 4.2, 1) + .15 * self.bumps(X, Y, 1.5, 2)) * t
        for mark in self.marks: h = mark(X, Y, h)
        z = g + np.maximum(h, self.least * t) - .12 * (1 - ramp(e / .35 + .5)); return float(z[0]) if np.ndim(x) == 0 else z.reshape(np.shape(x))

    def slope(self, x, y, e=.03): N = np.stack([self(x - e, y) - self(x + e, y), self(x, y - e) - self(x, y + e), np.full(len(x), 2 * e)], 1); return N / np.linalg.norm(N, axis=1)[:, None]

    def mesh(self, k, x, y, faces, fine=None):
        """Draws the piece over a grid of points (x and y as 2D arrays). faces: about how many triangles its shape gets. fine(x, y): the longest edge allowed at a point,
        so that light from lamps has corners to fall on."""
        n, m = x.shape; z = self(x, y); near_ = self.inside(x.ravel(), y.ravel()) > -.2; q = np.arange(n * m).reshape(n, m); F = np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:], q[:-1, 1:]], -1).reshape(-1, 4); F = F[near_[F].all(1)]
        if not len(F): return
        used, inv = np.unique(F, return_inverse=True); P = np.stack([x.ravel(), y.ravel(), z.ravel()], 1)[used]; F = inv.reshape(-1, 4); a, b, c = (P[F[0, i]] for i in range(3)); F = F if np.cross(b - a, c - a)[2] > 0 else F[:, ::-1]
        me = bpy.data.meshes.new('b'); me.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('b', me); SCENE.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio, d.use_collapse_triangulate = min(1, faces / (2 * len(F))), True
        bm = bmesh.new(); bm.from_object(o, bpy.context.evaluated_depsgraph_get()); bpy.data.objects.remove(o, do_unlink=True)
        for _ in range(5 if fine else 0):
            mid = np.array([((e.verts[0].co + e.verts[1].co) / 2)[:2] for e in bm.edges]); long = np.array([e.calc_length() for e in bm.edges]) > fine(*mid.T)
            if not long.any(): break
            bmesh.ops.subdivide_edges(bm, edges=[e for e, l in zip(bm.edges, long) if l], cuts=1); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
        bm.verts.index_update(); V = np.array([v.co[:] for v in bm.verts]); T = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); V[:, 2] = self(V[:, 0], V[:, 1]); a, b, c = (V[T[:, i]] for i in range(3)); T = T[np.cross(b - a, c - a)[:, 2] > 1e-5].tolist()      # nothing may lie on its back
        me = bpy.data.meshes.new('b'); me.from_pydata(V.tolist(), [], T); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); me.normals_split_custom_set_from_vertices(self.slope(V[:, 0], V[:, 1]).tolist()); o = bpy.data.objects.new('b', me); SCENE.collection.objects.link(o); k.add(o, 'snow', m='snow', j=.004)      # j: neighboring pieces must not share their corners, so that each is painted as one


# ---------- cutting and painting ----------
def cut(V, T, g, clay=None, snap=.16):
    """Split triangles along the line where g(points) = 0, so that a color or a joint can end there cleanly."""
    if hasattr(g, 'middle'): V, T = cut(V, T, g.middle, clay)               # a thin band needs corners inside it first
    d = g(V).astype(float); V = V.copy(); E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
    share = lambda: (lambda a, b: np.where(a * b < 0, a / np.where(a == b, 1, a - b), -1))(d[E[:, 0]], d[E[:, 1]]); t = share()        # where along each edge the line crosses, -1 if it does not
    for i, near in ((0, (t > 0) & (t < snap)), (1, t > 1 - snap)): e = E[near]; q = V[e[:, 0]] + (V[e[:, 1]] - V[e[:, 0]]) * t[near][:, None]; V[e[:, i]] = clay.settle(q, 1) if clay and len(q) else q; d[e[:, i]] = 0        # corners close to the line move onto it: no slivers
    t = share(); on = t > 0; e = E[on]; new = V[e[:, 0]] + (V[e[:, 1]] - V[e[:, 0]]) * t[on][:, None]; new = clay.settle(new, 1) if clay and len(new) else new
    key = {(int(p), int(q)): len(V) + i for i, (p, q) in enumerate(e)}; V = np.concatenate([V, new]); out = []
    for tri in T.tolist():
        m = [key.get((min(p, q), max(p, q))) for p, q in zip(tri, tri[1:] + tri[:1])]; k = sum(x is not None for x in m)
        if k == 0: out.append(tri)
        elif k == 1: i = next(i for i in range(3) if m[i] is not None); p, q, r = tri[i], tri[i - 2], tri[i - 1]; out += [[p, m[i], r], [m[i], q, r]]
        else: i = next(i for i in range(3) if m[i] is None); p, q, r = tri[i], tri[i - 2], tri[i - 1]; a, b = m[i - 2], m[i - 1]; out += [[p, q, a], [p, a, b], [b, a, r]]
    T = np.array(out); return V, T[np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1) > 1e-9]

def take(V, T, g, clay=None):
    """Cut a piece off: all corners, the triangles where g < 0, and the rest."""
    V, T = cut(V, T, g, clay); on = g(V[T].mean(1)) < 0; return V, T[on], T[~on]

def coat(P, C, layers):
    """Paint corners. layers: (color, g, soft). The color covers where g(points) < 0, with a clean edge (cut there first) or one that is `soft` meters wide."""
    C = np.tile(lin(C), (len(P), 1)); mid = np.repeat(P.reshape(-1, 3, 3).mean(1), 3, 0)
    for color, g, soft in layers: t = np.clip(.5 - g(P) / soft, 0, 1) if soft else (g(mid) < 0).astype(float); C += (lin(color) - C) * (t * t * (3 - 2 * t))[:, None]
    return C

def flesh(k, clay, V, T, col, paint=(), at=(0, 0, 0), m='plain', gloss=.12, crisp=False, **kw):
    """Hand a sculpted piece to the kit, with true normals and painted fur. at: where its node turns. crisp: flat planes with edges, for stone."""
    for color, g, soft in paint:
        if not soft: V, T = cut(V, T, g, clay)
    used, inv = np.unique(T, return_inverse=True); V, T = V[used], inv.reshape(-1, 3); C = coat(V[T].reshape(-1, 3), col, paint)
    me = bpy.data.meshes.new('f'); me.from_pydata((V - np.array(at, float)).tolist(), [], T.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool))
    if crisp: me.set_sharp_from_angle(angle=math.radians(24))
    else: me.normals_split_custom_set_from_vertices(clay.slope(V).tolist())
    o = bpy.data.objects.new('f', me); SCENE.collection.objects.link(o); return k.add(o, col, m=m, gloss=gloss, grad=lambda P, _: C, **kw)

def band(middle, half):
    """A paint region: a stripe on both sides of the line where middle(points) = 0."""
    g = lambda P: np.abs(middle(P)) - half; g.middle = middle; return g

def near(p, r, see=lambda P: P):
    """A paint region: everything closer than r to a point. r may be three radii. see: the frame it is measured in."""
    p, r = np.array(p, float), np.array(r, float) * np.ones(3); return lambda P: (np.linalg.norm((see(P) - p) / r, axis=1) - 1) * r.min()

def seen_from(at, rot=(0, 0, 0)):
    """Turns points into the coordinates of a turned frame: where they are on the head, wherever the head is."""
    R = np.array(Euler([math.radians(a) for a in rot]).to_matrix()); return lambda P: (np.asarray(P) - at) @ R
