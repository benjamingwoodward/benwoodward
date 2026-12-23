"""The cathedral on its hill above the town, after Porvoo Cathedral: a white nave with a very steep shingle roof and
brick patterns in the gables, the separate bell tower, and the churchyard with its walls, gate, stairs and candles.

The first half is a small kit for old masonry (rough walls, bricks, shingles, lying snow, dry stone) that market.py and finish.py use too.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from parts import *
from island import ground, noise as bumps, road_at
from mathutils import geometry, noise as perlin

PARTS = ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small')


# ---------- outlines: (x, z) points, counterclockwise seen from the front ----------
def arch(w, h, x=0, z=0, n=8):
    r = w / 2; return [(x - r, z), (x + r, z)] + [(x + r * math.cos(a), z + h - r + r * math.sin(a)) for a in (math.pi * i / n for i in range(n + 1))]

def circle(r, x=0, z=0, n=20): return [(x + r * math.cos(math.tau * i / n), z + r * math.sin(math.tau * i / n)) for i in range(n)]

def cross(h, w, t, x=0, z=0, up=.62):
    a, b, c = t / 2, w / 2, z + h * up
    return [(x - a, z), (x + a, z), (x + a, c - a), (x + b, c - a), (x + b, c + a), (x + a, c + a), (x + a, z + h), (x - a, z + h), (x - a, c + a), (x - b, c + a), (x - b, c - a), (x - a, c - a)]

def resample(P, step, closed=True):
    """Cut long sides so that no piece is longer than step."""
    out = []
    for a, b in zip(P, P[1:] + (P[:1] if closed else [])):
        n = max(1, math.ceil(math.dist(a, b) / step - 1e-6)); out += [tuple(p + (q - p) * i / n for p, q in zip(a, b)) for i in range(n)]
    return out if closed else out + [P[-1]]

def grow(P, e):
    """Push an outline outward by e (inward if negative)."""
    out = []
    for a, b, c in zip(P[-1:] + P[:-1], P, P[1:] + P[:1]):
        l, r = math.dist(a, b) or 1, math.dist(b, c) or 1; n, o = ((b[1] - a[1]) / l, (a[0] - b[0]) / l), ((c[1] - b[1]) / r, (b[0] - c[0]) / r); s = max(1 + n[0] * o[0] + n[1] * o[1], .35)
        out.append((b[0] + (n[0] + o[0]) / s * e, b[1] + (n[1] + o[1]) / s * e))
    return out

def within(X, Z, poly):
    """Which points lie inside an outline."""
    odd = np.zeros(np.shape(X), bool)
    for (a, b), (c, d) in zip(poly, poly[1:] + poly[:1]): odd ^= ((b > Z) != (d > Z)) & (X < (c - a) * (Z - b) / ((d - b) or 1e-9) + a)
    return odd

def edge_distance(X, Z, poly):
    out = np.full(np.shape(X), 99.)
    for (a, b), (c, d) in zip(poly, poly[1:] + poly[:1]):
        u, v = c - a, d - b; t = np.clip(((X - a) * u + (Z - b) * v) / (u * u + v * v + 1e-12), 0, 1); out = np.minimum(out, np.hypot(X - a - u * t, Z - b - v * t))
    return out


# ---------- many copies of small things ----------
def triangles(k, P, N, C, m='plain', gloss=0, glow=0):
    """Hand finished triangles to the kit. P, N, C: one row per corner, in the current space."""
    W = np.array(k.stack[-1]); n = N @ np.linalg.inv(W[:3, :3]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9; u = k.cur; full = lambda v, t='f': np.full(len(P), v, t)
    for key, v in zip(PARTS, (P @ W[:3, :3].T + W[:3, 3], n, np.clip(C, 0, 1), full(gloss), full(glow), full(MATERIALS[m], 'u1'), full(k.is_small, '?'))): getattr(u, key).append(v.astype('f') if key in 'PNC' else v)

def flat(k, P, C, m, **kw):
    """Triangles with hard edges. P: (n, 3 corners, 3)."""
    N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); triangles(k, P.reshape(-1, 3), np.repeat(N, 3, 0), np.repeat(C, 3, 0), m, **kw)

def capture(k, draw):
    """Draw something once and keep its triangles, to put many copies down with stamp()."""
    old, stack = k.cur, k.stack; k.cur, k.stack = Node('part'), [Matrix()]
    try: draw(); part = {a: np.concatenate(getattr(k.cur, a)) for a in PARTS}
    finally: k.cur, k.stack = old, stack
    return part

def turned(at, size=(1, 1, 1), rot=(0, 0, 0)):
    return np.array(Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1)))

def stamp(k, part, places, tones=None):
    """Copies of a captured part. places: 4x4 matrices from turned(). tones: a brightness or a color factor per copy."""
    W = np.array(k.stack[-1]); u = k.cur; L = len(part['P'])
    if not len(places): return
    T = W @ np.array(places); R = np.linalg.inv(T[:, :3, :3]); P = np.einsum('lj,nij->nli', part['P'], T[:, :3, :3]) + T[:, None, :3, 3]; N = np.einsum('lj,nji->nli', part['N'], R); N /= np.linalg.norm(N, axis=2)[..., None] + 1e-9
    tone = np.ones((len(T), 1, 1)) if tones is None else np.reshape(tones, (len(T), 1, -1)); C = np.clip(part['C'][None] * tone, 0, 1); many = lambda a: np.tile(part[a], len(T))
    for key, v in zip(PARTS, (P.reshape(-1, 3), N.reshape(-1, 3), np.broadcast_to(C, (len(T), L, 3)).reshape(-1, 3), many('gloss'), many('glow'), many('mat'), many('small') | k.is_small)): getattr(u, key).append(v.astype('f') if key in 'PNC' else v)

def chunk(k, seed, col='granite', m='stone', wild=.13, b=.15, back=True):
    """A roughly squared stone, one unit big. back=False leaves out the side that sits in the wall (toward +y)."""
    q = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co += Vector([q.uniform(-wild, wild) for _ in range(3)])
    part = capture(k, lambda: k.add(k.object(bm, b, 1, 60), col, m=m))
    if not back: P = part['P'].reshape(-1, 3, 3); n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); seen = np.repeat(n[:, 1] < np.linalg.norm(n, axis=1) * .5, 3); part = {a: v[seen] for a, v in part.items()}
    return part


# ---------- old walls ----------
def aged(amount=.07, seed=0, foot=None, dirt='#8d8578', reach=1.1):
    """Uneven color like old limewash: lighter and darker patches, and dirt that climbs up from the ground at height `foot`."""
    def f(P, C):
        a, z = P[:, 0] + P[:, 1] * .73, P[:, 2]; C = C * (1 + amount * bumps(a, z, 2.3, seed % 99, 3) + amount * .7 * bumps(a, z, .55, seed % 99 + 4, 2))[:, None]
        if foot is not None: t = np.clip(1 - (z - foot) / reach + bumps(a, z, .8, seed % 99 + 9, 3) * .55, 0, 1)[:, None] ** 1.6 * .62; C = C * (1 - t) + lin(dirt) * t
        return np.clip(C, 0, 1)
    return f

def wall(k, outline, holes=(), cell=.38, rough=.022, seed=0, col='white', m='plaster', lip=.03, calm=.3, tint=None, back=None):
    """A hand-plastered wall at y = 0 that faces -y, with niches, windows and doors sunk into it. It is never quite flat and has soft edges.
    holes: (outline, depth, how much narrower it gets inside, color of its back or None to leave it open)."""
    O = resample(outline, cell); H = [resample(h[0], cell * .7) for h in holes]; ring = [grow(h, lip) for h in H]
    lift = lambda x, z: rough * (perlin.noise(Vector((x * .8 + seed * 5.3, z * .8, seed))) * 1.3 + perlin.noise(Vector((x * 2.6, z * 2.6 + seed, seed * 2.))) * .5) * min(1, float(edge_distance(x, z, outline)) / calm)
    def fill(border, inner, cell):
        """Even triangles inside an outline, around the inner outlines."""
        a = np.array(border); lo, hi = a.min(0), a.max(0); nx, nz = (max(2, int(v / cell) + 1) for v in hi - lo); X, Z = np.meshgrid(np.linspace(lo[0], hi[0], nx + 1), np.linspace(lo[1], hi[1], nz + 1)); X = X + (np.arange(nz + 1)[:, None] % 2) * cell * .5; X, Z = X.ravel(), Z.ravel()
        ok = within(X, Z, border) & (edge_distance(X, Z, border) > cell * .42)
        for h in inner: ok &= ~within(X, Z, h) & (edge_distance(X, Z, h) > cell * .34)
        P, E = [], []
        for loop in [border, *inner]: n = len(P); P += loop; E += [(n + i, n + (i + 1) % len(loop)) for i in range(len(loop))]
        P += list(zip(X[ok], Z[ok])); v, _, F, *_ = geometry.delaunay_2d_cdt([Vector(p) for p in P], E, [], 0, 1e-6); c = np.array([[sum(v[i][j] for i in f) / len(f) for j in (0, 1)] for f in F]); ok = within(c[:, 0], c[:, 1], border)
        for h in inner: ok &= ~within(c[:, 0], c[:, 1], h)
        return v, [f for f, o in zip(F, ok) if o]
    v, F = fill(O, ring, cell); V = [(p[0], -lift(p[0], p[1]), p[1]) for p in v]; F = [tuple(f) for f in F]
    for (_, depth, splay, _), h, r in zip(holes, H, ring):
        n = len(h); i0 = len(V); V += [(x, -lift(x, z), z) for x, z in r] + [(x, -lift(x, z) + lip, z) for x, z in h] + [(x, depth, z) for x, z in grow(h, -splay)]
        for j in range(2): F += [(i0 + j * n + i, i0 + j * n + (i + 1) % n, i0 + (j + 1) * n + (i + 1) % n, i0 + (j + 1) * n + i) for i in range(n)]
    k.mesh(V, F, col=col, m=m, keep=True, smooth=52, grad=tint)
    for (_, depth, splay, c), h in zip(holes, H):
        if c: v, F = fill(grow(h, -splay), [], cell * .8); k.mesh([(p[0], depth, p[1]) for p in v], F, col=c, m=m, keep=True, smooth=0, grad=tint)

BRICKS = [lin(c) for c in ('#9c5140', '#8a4433', '#a65d47', '#7b3c2e')]

def bricks(k, spots, out=.05, seed=0):
    """Bare red bricks standing out of a white wall. spots: (x, z, turn, length, height)."""
    if not spots: return
    q = np.random.RandomState(seed % 9973); S = np.array(spots, float); n = len(S); a = np.radians(S[:, 2] + q.uniform(-1.6, 1.6, n)); l, h, d = S[:, 3] / 2, S[:, 4] / 2, out * q.uniform(.72, 1.15, n)
    c = np.array([(-1, 1, -1), (1, 1, -1), (1, 1, 1), (-1, 1, 1), (-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], float); u, v = c[:, 0] * l[:, None], c[:, 2] * h[:, None]
    P = np.stack([S[:, :1] + u * np.cos(a)[:, None] - v * np.sin(a)[:, None], -c[:, 1] * d[:, None], S[:, 1:2] + u * np.sin(a)[:, None] + v * np.cos(a)[:, None]], -1)
    F = np.array([(0, 1, 2), (0, 2, 3), (3, 2, 6), (3, 6, 7), (4, 5, 1), (4, 1, 0), (1, 5, 6), (1, 6, 2), (4, 0, 3), (4, 3, 7)]); C = np.array(BRICKS)[q.randint(0, 4, n)] * q.uniform(.82, 1.18, n)[:, None]
    flat(k, P[:, F].reshape(-1, 3, 3), np.repeat(C, len(F), 0), 'brick')

def follow(outline, e=.05, length=.19, height=.085, gap=.014, closed=True, radial=False, skip=0):
    """Spots for bricks that trace an outline at a distance e. radial=True stands them up like the stones of an arch. skip: leave out this much at both ends."""
    P = grow(outline, e + (length if radial else height) / 2) if closed else outline; P = P + P[:1] if closed else P; s = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(P, P[1:])])]; P = np.array(P); step = (height if radial else length) + gap
    n = max(1, round((s[-1] - 2 * skip) / step)); at = lambda d: np.array([np.interp(d, s, P[:, i]) for i in (0, 1)]); out = []
    for i in range(n):
        d = skip + (i + .5) * (s[-1] - 2 * skip) / n; a, b = at(d - step * .3), at(d + step * .3); t = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); w = (s[-1] - 2 * skip) / n - gap; out.append((*at(d), t + (90 if radial else 0), *((length, w) if radial else (w, height))))
    return out

def band(k, x0, x1, z, seed=0, teeth=True, h=.075):
    """A brick band across a wall: a course, a row of teeth, a course."""
    n = max(1, round((x1 - x0) / .21)); w = (x1 - x0) / n; rows = (z, z + h * 2.55) if teeth else (z,); bricks(k, [(x0 + (i + .5 + (.5 if j and i < n - 1 else 0)) * w, y, 0, w - .014, h) for j, y in enumerate(rows) for i in range(n - (1 if j else 0))], .055, seed)
    if teeth:
        m = max(1, round((x1 - x0) / .135)); w = (x1 - x0) / m; q = np.random.RandomState((seed + 5) % 9973); x = x0 + (np.arange(m) + .5) * w; a, b = z + h * .62, z + h * 1.93; o = np.zeros(m); L, R, T = ([np.stack([x + s * w * .46, o - d, o + y], -1) for y in (a, b)] for s, d in ((-1, 0), (1, 0), (0, .07)))
        F = [(L[0], T[0], T[1]), (L[0], T[1], L[1]), (T[0], R[0], R[1]), (T[0], R[1], T[1]), (L[1], T[1], R[1]), (L[0], R[0], T[0])]; C = np.array(BRICKS)[q.randint(0, 4, m)] * q.uniform(.85, 1.15, m)[:, None]
        for f in F: flat(k, np.stack(f, 1), C, 'brick')


# ---------- shingles and snow ----------
def shingles(k, rows, w=.30, t=.035, col='#2b2826', seed=0, cover=None, frost=.06):
    """Split shingles with clipped corners. rows: (upper left, upper right, lower left, lower right) seen from outside. cover(points): snow depth there; what lies deep under snow is left out."""
    q = np.random.RandomState(seed % 9973); base, pale = lin(col), lin('#8790a0')
    for A, B, C, D in rows:
        A, B, C, D = (np.array(p, float) for p in (A, B, C, D)); up = np.cross((C + D) / 2 - (A + B) / 2, D - C + B - A); up /= np.linalg.norm(up) + 1e-9; n = max(1, round(max(np.linalg.norm(B - A), np.linalg.norm(D - C)) / w)); i = np.arange(n); g = .02
        u0, u1 = ((i + g) / n)[:, None], ((i + 1 - g) / n)[:, None]; long = q.uniform(.98, 1.14, n)[:, None]; hi = (t * q.uniform(.75, 1.35, n))[:, None] * up; top = lambda u: A + (B - A) * u + up * .004; low = lambda u, f=1.: top(u) + (C + (D - C) * u - A - (B - A) * u) * long * f + hi * f
        m = u0 * .5 + u1 * .5; c = .26
        if cover is not None:
            keep = cover((A + (B - A) * m + C + (D - C) * m) / 2) < t + .02
            if not keep.any(): continue
            u0, u1, m, long, hi, n = u0[keep], u1[keep], m[keep], long[keep], hi[keep], int(keep.sum())
        a0, a1, b0, b1, c0, c1 = top(u0), top(u1), low(u0, .78), low(u1, .78), low(u0 + (u1 - u0) * c), low(u1 - (u1 - u0) * c); dn = -up * t * 1.25; F = [(a0, b0, c0), (a0, c0, c1), (a0, c1, b1), (a0, b1, a1)]
        F += [(c0, c0 + dn, c1 + dn), (c0, c1 + dn, c1)]
        tone = base * q.uniform(.62, 1.5, n)[:, None]; f = (q.rand(n) < frost)[:, None] * q.uniform(.15, .45, n)[:, None]; tone = tone * (1 - f) + pale * f; flat(k, np.stack([np.stack(x, 1) for x in F], 1).reshape(-1, 3, 3), np.repeat(tone, len(F), 0), 'shingle')

def drift(k, surf, nu, nv, depth, lip=.14, seed=0):
    """Snow lying on a slope. surf(u, v): a point and its normal, u from 0 at the top to 1 at the lower edge (and a little beyond), v across from 0 to 1.
    depth(u, v): how thick it lies there, 0 where the roof is bare. lip: how far it hangs over the lower edge."""
    q = random.Random(seed); ph = [q.uniform(0, 6.28) for _ in range(3)]; hang = lambda v: lip * (.62 + .38 * math.sin(v * nv * .55 + ph[0]) * math.sin(v * nv * .23 + ph[1])) + lip * .12 * math.sin(v * nv * 1.7 + ph[2]); U = [(0, -1), *((i / nu, 1) for i in range(nu + 1))]
    if lip: U += [(1, .92, .55), (1, .5, 1.), (1, -.35, .8), (1, -.6, .1)]
    else: U += [(1, -1)]
    V, wet = [], []
    for u, f, *over in U:
        for j in range(-1, nv + 2):
            v = min(max(j, 0), nv) / nv; h = depth(u, v); p, n = surf(u, v); p, n = Vector(p), Vector(n); out = j < 0 or j > nv
            if over: a, _ = surf(1 - 1 / nu, v); p = p + (p - Vector(a)).normalized() * hang(v) * over[0] * min(1, h / .08)
            V.append(tuple(p + n * (-.03 if h < .012 or out or f == -1 else (h * f if f > 0 else f * .1)))); wet.append(h > .012)
    m = nv + 3; F = []
    for i in range(len(U) - 1):
        for j in range(m - 1):
            a = i * m + j
            if wet[a] or wet[a + 1] or wet[a + m] or wet[a + m + 1]: F.append((a, a + m, a + m + 1, a + 1))
    used = sorted({i for f in F for i in f}); new = {o: i for i, o in enumerate(used)}
    if F: k.mesh([V[i] for i in used], [tuple(new[i] for i in f) for f in F], col='snow', m='snow', keep=True, smooth=80)

def cap(k, w, d, t, at=(0, 0, 0), rz=0, seed=0, cell=.3, round=False):
    """Fresh snow on something flat: full in the middle, rounded at the rim, never quite even."""
    rim = (1, .93, .74) if max(w, d) > .8 else (1, .76); e = rim[-1]; X, Y = (sorted({s * r for s in (-1, 1) for r in rim} | {-e + 2 * e * i / n for n in [max(1, math.ceil(v * e / cell))] for i in range(n + 1)}) for v in (w, d)); V, F, n, q = [], [], len(Y), seed * 3.1
    for x in X:
        for y in Y:
            a, b = (x * math.sqrt(1 - y * y / 2), y * math.sqrt(1 - x * x / 2)) if round else (x, y); r = max(abs(x), abs(y)); f = 0 if r >= .999 else (.62 if r > .9 else 1); z = t * f * (1 + .22 * perlin.noise(Vector((a * w * 1.3 + q, b * d * 1.3, q)))); V.append((a * w / 2, b * d / 2, z if f else -.012))
    F = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(X) - 1) for j in range(n - 1)]; k.mesh(V, F, at, (0, 0, rz), 'snow', m='snow', keep=True, smooth=75)

def mantle(k, P, w, t, seed=0, sag=.12):
    """A long roll of snow along the top of a wall or a rail. P: points along its foot, w wide, t thick."""
    P = [Vector(p) for p in P]; L = 0; V, F, prof = [], [], ((-.5, -.04), (-.545, .30), (-.40, .80), (0, 1.), (.40, .82), (.545, .32), (.5, -.04)); n = len(prof)
    for i, p in enumerate(P):
        a, b = P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)]; s = Vector((b - a).to_2d().to_tuple() + (0,)).normalized().cross(Vector((0, 0, 1))); L += (p - P[i - 1]).length if i else 0; f = 1 + .30 * perlin.noise(Vector((L * 1.1, seed * 3.7, 0))) + sag * perlin.noise(Vector((L * 3.3, seed, 4))); e = .55 if i in (0, len(P) - 1) else 1
        V += [tuple(p + s * x * w * (.94 + .06 * f) + Vector((0, 0, z * t * f * e))) for x, z in prof]
    for i in range(len(P) - 1): F += [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for j in range(n - 1)]
    F += [tuple(range(n))[::-1], tuple(range((len(P) - 1) * n, len(P) * n))]; k.mesh(V, F, col='snow', m='snow', smooth=75)


# ---------- dry stone ----------
def masonry(k, L, H, size=(.62, .36), deep=.34, seed=0, tone=.16, col='granite', foot=None, top=None):
    """A wall of roughly squared stones, L long and H high, that faces -y at y = 0. foot(x), top(x): no stones below or above this height."""
    q = random.Random(seed); T, tones, z = [[] for _ in range(4)], [[] for _ in range(4)], 0
    while z < H - .06:
        h = min(size[1] * q.uniform(.78, 1.28), H - z); h = H - z if H - z - h < size[1] * .45 else h; x = -L / 2 - q.uniform(0, .25)
        while x < L / 2 - .05:
            w = size[0] * q.uniform(.6, 1.5); a, b = max(x, -L / 2), min(x + w, L / 2); x += w
            if b - a < .09 or (foot and z + h < foot((a + b) / 2) - .1) or (top and z + h * .5 > top((a + b) / 2)): continue
            i = q.randrange(4); T[i].append(turned(((a + b) / 2, deep / 2 - q.uniform(0, .05), z + h / 2), ((b - a) * .97, deep, h * .95), (q.uniform(-2, 2), q.uniform(-1.6, 1.6), q.uniform(-2, 2)))); v = 1 + q.uniform(-tone, tone) * 1.7; w_ = q.uniform(-.05, .05); tones[i].append((v * (1 + w_), v, v * (1 - w_)))
        z += h
    for i in range(4): stamp(k, chunk(k, i + seed % 7, col, wild=.10, b=.13, back=False), T[i], tones[i])

def yard_wall(k, P, h=.72, th=.46, seed=0, z=ground, snow=.17, col='#9d968d', solid=True):
    """A low dry stone wall through points on the ground, two or three courses of boulders with snow on top."""
    q = random.Random(seed); L = [0]; [L.append(L[-1] + math.dist(a, b)) for a, b in zip(P, P[1:])]; at = lambda s: tuple(float(np.interp(s, L, [p[i] for p in P])) for i in (0, 1)); foot = lambda s: z(*at(s)); T, tones = [[] for _ in range(4)], [[] for _ in range(4)]; courses = max(2, round(h / .29))
    for c in range(courses):
        s = -q.uniform(0, .3)
        while s < L[-1]:
            w = q.uniform(.42, 1.05); a, b = max(s, 0), min(s + w, L[-1]); s += w * .97
            if b - a < .1: continue
            (x0, y0), (x1, y1) = at(a), at(b); hh = h / courses; i = q.randrange(4); T[i].append(turned(((x0 + x1) / 2, (y0 + y1) / 2, foot((a + b) / 2) - .06 + hh * (c + .5)), ((b - a) * 1.04, th * q.uniform(.86, 1.06), hh * 1.12), (q.uniform(-3, 3), q.uniform(-3, 3), math.degrees(math.atan2(y1 - y0, x1 - x0)) + q.uniform(-3, 3)))); v = 1 + q.uniform(-.3, .26); tones[i].append(v)
    for i in range(4): stamp(k, chunk(k, i + 20 + seed % 5, col, wild=.14, b=.2), T[i], tones[i])
    n = max(2, round(L[-1] / .34)); mantle(k, [(*at(L[-1] * i / n), foot(L[-1] * i / n) + h - .05) for i in range(n + 1)], th * 1.02, snow, seed)
    if solid:
        for a, b in zip(P, P[1:]):
            with k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))): k.solid(0, 0, math.dist(a, b), th, h=h)


def candle_lamp(k, at=(0, 0, 0), s=1., r=4.6, p=.62, color='candle', col='iron', snow=True, halo=.7):
    """A square iron lantern with a candle, standing or hanging. Its base is at `at`."""
    with k.at(*at, k=s):
        k.box(.21, .21, .035, col=col, m='metal', b=0); k.box(.14, .14, .20, (0, 0, .035), col=color, m='led', b=0, glow=.9); k.cyl(.165, .10, (0, 0, .235), (0, 0, 45), col, r2=.045, n=4, b=0, m='metal'); k.tube([(-.035, 0, .33), (0, 0, .40), (.035, 0, .33)], .008, col=col, m='metal', n=4, round=False)
        for x, y in ((1, 1), (1, -1), (-1, 1), (-1, -1)): k.box(.022, .022, .20, (x * .083, y * .083, .035), col=col, m='metal', b=0)
        if snow: cap(k, .25, .25, .05, (0, 0, .325), seed=at[0], cell=.5, round=True)
        k.lamp(0, 0, .16, r, color, p, .06, halo)


# ================================================================ the cathedral ================================================================
HILL = 8.1                                             # height of the churchyard
AT, TURN = (-29.8, 19.6), -10                          # the nave: its great gable looks down the lane and across the river
W, D, H, RISE = 6.2, 9.0, 3.1, 5.59                    # width, length, height of the walls, height of the gable
TOWER = (-24.2, 14.3)
STONE, OAK, TAR = '#b9b4ab', '#5b3d28', '#3a2a20'; ROCK = '#9d968d'

def lit(k, w, h, x=0, z=0, y=.34, bars=(2, 4), seed=None, spill=1.):
    """Old leaded glass at the bottom of a window niche."""
    k.window(x, z, w + .06, h + .04, y, 'church', .97, seed, spill)
    with k.small():
        for i in range(1, bars[0] + 1): k.box(.022, .022, h, (x - w / 2 + w * i / (bars[0] + 1), y - .02, z), col='iron', m='metal', b=0)
        for i in range(1, bars[1] + 1): k.box(w + .04, .022, .022, (x, y - .02, z + h * i / (bars[1] + 1)), col='iron', m='metal', b=0)

def sill(k, w, x, z, y=0, t=.07, seed=0): cap(k, w, .30, t, (x, y + .09, z - .01), seed=seed)

def saddle(k, prof, D, seed=0, row=.30, w=.27, t=.036, snow=.14, bare=.5, sag=.06, trim=TAR, tight=1., foot=.13):
    """A shingled saddle roof with its ridge along y. prof: (x, z) from the ridge down to the eaves. bare: how far down from the ridge the snow has slid off (0 to 1). It lies on along the flatter eaves and in a few patches."""
    s_ = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(prof, prof[1:])])]; L = float(s_[-1]); X, Z = [p[0] for p in prof], [p[1] for p in prof]
    def side(s):
        def surf(u, v):
            d = u * L; e = .12; q = lambda c: tuple(float(np.interp(c, s_, a)) for a in (X, Z)); (x, z), a, b = q(min(d, L)), q(max(d - e, 0)), q(min(d + e, L)); n = np.array([a[1] - b[1], b[0] - a[0]]); n /= np.hypot(*n); y = v - .5; z += -sag * (1 - 4 * y * y) + .012 * math.sin(v * 19 + u * 5 + seed)
            return (s * x, s * y * D, z), (s * n[0], 0, n[1])
        def depth(u, v):
            a, b = v * D + seed * 9.7 + s * 31, u * L; f = lambda i, j, c: perlin.noise(Vector((a * i, b * j, seed + c))); edge = bare + .30 * f(.62, .12, 0) + .13 * f(1.7, .35, 5); left = f(.9, .55, 9) - .18
            d = min(max((u - edge) / .07, (.055 + .05 * f(1.2, 0, 3) - u) / .03, left / .12, 0), 1); return snow * math.sqrt(d * (2 - d)) * (.72 + .55 * u) if d > .02 else 0
        return surf, depth
    for s in (1, -1):
        surf, depth = side(s); nu, nv = max(2, round(L / row)), max(1, round(D / 1.3)); G = [[surf(i / nu, j / nv) for j in range(nv + 1)] for i in range(nu + 1)]; at = lambda i, j, o: tuple(np.array(G[i][j][0]) + np.array(G[i][j][1]) * o)
        k.mesh([at(i, j, -.01) for i in range(nu + 1) for j in range(nv + 1)], [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)], col='#1f1b19', m='boards', keep=True, mods=[thicken(.11, -1)])
        cover = lambda P: np.array([depth(float(np.interp(-p[2], [-z for z in Z], s_)) / L, s * p[1] / D + .5) for p in P])
        for j in range(nv): shingles(k, [(at(i, j, 0), at(i, j + 1, 0), at(i + 1, j, 0), at(i + 1, j + 1, 0)) for i in range(nu)], w, t, seed=seed * 10 + j + (50 if s < 0 else 0), cover=cover if snow else None)
        if snow: drift(k, surf, max(4, round(L / .27)), max(4, round(D / .28)), depth, foot, seed + s)
        if trim:
            for q in (1, -1): inner = [(x * .985 - .02, z - .27) for x, z in prof]; k.slab([(s * x, z + .01) for x, z in prof] + [(s * x, z) for x, z in inner[::-1]], .055, (0, q * (D / 2 + .02), 0), col=trim, m='wood', b=.012, seg=1)
    if snow: mantle(k, [(0, (i / 14 - .5) * (D - .02), Z[0] - sag * (1 - 4 * (i / 14 - .5) ** 2) - .05) for i in range(15)], .34 * tight, .17 * tight + snow * .3, seed)

def smooth_step(a, b, x): t = min(max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t)

def buttress(k, w=.62, h=2.65, out=.78, seed=0, foot=1.2):
    """A stepped support, its back on the wall at y = 0, facing -y, with snow on its slopes."""
    side = [(0, -foot), (out + .06, -foot), (out, h * .48), (out * .62, h * .63), (out * .56, h * .80), (0, h)]
    def worn(bm):
        split(bm, .8)
        for v in bm.verts: v.co += Vector(perlin.noise_vector(v.co * 1.7 + Vector((seed, 0, 0)))) * .022
    with k.at(rz=-90): k.slab(side, w, col='white', m='plaster', b=.035, seg=1, taper=worn, grad=aged(.06, seed, k.point(0, 0)[2]))
    for (a, b), (c, d), t in (((out, h * .48), (out * .62, h * .63), .09), ((out * .56, h * .80), (.0, h), .10)): r = math.degrees(math.atan2(d - b, a - c)); L = math.dist((a, b), (c, d)); k.stack.append(k.stack[-1] @ Matrix.Translation((0, -(a + c) / 2, (b + d) / 2)) @ Euler((math.radians(r), 0, 0)).to_matrix().to_4x4()); cap(k, w + .05, L + .06, t, seed=seed); k.stack.pop()

def boulders(k, L, h=.36, seed=0, door=0):
    """Field stones where the whitewash has come off at the foot of a wall: a low course, and a few higher up. door: width that stays free in the middle."""
    q = random.Random(seed); T, tones = [[] for _ in range(4)], [[] for _ in range(4)]; spots, x = [], -L / 2
    while x < L / 2 - .12: w = q.uniform(.34, .95); spots.append((min(x + w / 2, L / 2 - w / 2), h * q.uniform(.12, .34), w, h * q.uniform(.75, 1.2))); x += w * .93
    for _ in range(round(L * .8)): spots.append((q.uniform(-L / 2 + .3, L / 2 - .3), h * q.uniform(.85, 1.7), q.uniform(.22, .5), q.uniform(.16, .27)))
    for x, z, w, hh in spots:
        if abs(x) < door / 2 + w / 2: continue
        i = q.randrange(4); T[i].append(turned((x, .085, z), (w, .26, hh), (q.uniform(-3, 3), q.uniform(-7, 7), q.uniform(-3, 3)))); tones[i].append(q.uniform(.66, 1.0))
    for i in range(4): stamp(k, chunk(k, i + 40, STONE, wild=.13, b=.26, back=False), T[i], tones[i])

def great_gable(k, seed=0, front=True):
    """The patterned gable: bands and teeth, a row of blind arches that climb with the roof, a cross between two rosettes."""
    slope = RISE / (W / 2); half = lambda z: W / 2 - (z - H) / slope; holes, red, spots = [], [], lambda *a, **kw: red.extend(follow(*a, **kw)); fine = 8 if front else 5
    for i, h in enumerate((.60, .92, 1.16, 1.28, 1.16, .92, .60)):
        x = (i - 3) * .66
        if i == 3 and front: a = arch(.42, h, x, H + .46); holes.append((a, .30, .05, None)); lit(k, .32, h - .04, x, H + .46, .28, (1, 4), .2, 1.2)
        else: a = arch(.40, h, x, H + .46, fine); holes.append((a, .13, .02, 'white'))
        spots(a, .012, .18 if front else .30, .08)
    c = cross(1.78, 1.18, .30, 0, H + 2.30); holes.append((c, .13, .015, 'white')); spots(c, .012, .17, .08)
    for s in (1, -1):
        x, z = s * .87, H + 2.64; holes.append((circle(.33, x, z), .12, .02, 'white')); red += follow(circle(.33, x, z), .012, .13, .085, radial=True)
        with k.at(0, .12, 0): bricks(k, [(x + .15 * math.cos(a), z + .15 * math.sin(a), math.degrees(a), .20, .075) for a in (math.radians(30 + 60 * i) for i in range(6))], .05, seed + 3); bricks(k, [(x, z, 45, .12, .12)], .07, seed)
        rake = [(s * (half(H + .30) - .20), H + .30), (s * .10, H + RISE - .48)]; red += follow(rake, length=.20, height=.075, closed=False)
        n = 17 if front else 0
        for i in range(n): t = (i + .5) / n; x, z = (a + (b - a) * t for a, b in zip(*rake)); red.append((x - s * .115, z - .03, s * -math.degrees(math.atan(slope)) + 90, .15, .085))
    holes.append((circle(.13, 0, H + 4.52), .16, .02, '#5c5a5c')); red += follow(circle(.13, 0, H + 4.52), .01, .10, .07, radial=True)
    band(k, -half(H + .3) + .30, half(H + .3) - .30, H + .08, seed, front); band(k, -half(H + 2.1) + .36, half(H + 2.1) - .36, H + 1.84, seed + 1, front); band(k, -.42, .42, H + 4.18, seed + 2, teeth=False)
    if front:
        holes.append((arch(1.26, 2.12, 0, 0, 12), .50, .10, None)); red += follow(grow(arch(1.26, 2.12, 0, 0, 14), .13)[2:], length=.22, height=.095, closed=False, radial=True); red += follow(grow(arch(1.26, 2.12, 0, 0, 14), .29)[2:], length=.20, height=.07, closed=False)
        for s in (1, -1):
            a = arch(.56, 1.38, s * 1.86, .98); holes.append((a, .36, .08, None)); lit(k, .42, 1.30, s * 1.86, 1.02, .345); red += follow(grow(a, .11)[2:], length=.19, height=.085, closed=False, radial=True); sill(k, .60, s * 1.86, .98, seed=seed + s)
    else: a = arch(.80, 2.0, 0, .75); holes.append((a, .40, .10, None)); lit(k, .62, 1.92, 0, .79, .38, (3, 6)); red += follow(grow(a, .12)[2:], length=.21, height=.09, closed=False, radial=True); sill(k, .84, 0, .75, seed=seed)
    wall(k, [(-W / 2, -1.0 if front else -3.9), (W / 2, -1.0 if front else -3.9), (W / 2, H), (0, H + RISE), (-W / 2, H)], holes, .36 if front else .6, .028, seed, tint=aged(.055, seed, HILL)); bricks(k, red, .055, seed)

def portal(k):
    """The doors under the great gable: straight leaves, a beam, and a half round window with spokes."""
    oak_door(k, 1.10, 1.46, .40, round=False); k.box(1.14, .12, .10, (0, .40, 1.44), col=OAK, m='wood', b=.015, seg=1); k.window(0, 1.54, 1.1, .56, .455, 'church', .97, .3, 1.2)
    with k.small():
        for a in (30, 60, 90, 120, 150): k.box(.50, .03, .026, (.27 * math.cos(math.radians(a)), .435, 1.55 + .27 * math.sin(math.radians(a))), (0, -a, 0), OAK, m='wood', b=0, mid=True)
        k.tube([(.24 * math.cos(math.radians(a)), .43, 1.55 + .24 * math.sin(math.radians(a))) for a in range(0, 181, 20)], .014, col=OAK, m='wood', n=4, round=False)

def oak_door(k, w, h, y=.42, col=OAK, round=True, fine=True):
    """Two leaves of old oak with long iron hinges. fine: hinges that end in a fork, and rings to pull."""
    k.slab(arch(w, h, 0, 0, 12) if round else [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], .06, (0, y, 0), col=col, m='boards', b=.01, seg=1); k.box(.03, .03, h - .04, (0, y - .035, 0), col='#2a1c14', b=0)
    with k.small():
        for s in (1, -1):
            for z in (h * .16, h * .60):
                k.box(w * .40, .02, .055, (s * w * .27, y - .045, z), col='iron', m='metal', b=0)
                for a in (-1, 1) if fine else (): k.box(.13, .016, .03, (s * w * .12, y - .045, z + .028 + a * .035), (0, a * s * 38, 0), 'iron', m='metal', b=0, mid=True)
            if fine: k.lathe([(0, 0), (.035, 0), (.035, .015), (0, .02)], (s * .09, y - .04, h * .44), (90, 0, 0), 'iron', n=8, m='metal'); k.tube([(s * .09 + .04 * math.cos(a), y - .062, h * .42 + .04 * math.sin(a)) for a in (i * math.tau / 8 for i in range(8))], .008, col='iron', n=4, closed=True, round=False, m='metal')

def iron_cross(k, h=1., at=(0, 0, 0), rz=0, r=.016, wheel=True, col='iron', snow=True):
    """A wrought iron cross with a ring, as they stand in old Finnish churchyards."""
    with k.at(*at, rz=rz):
        c = h * .70; a = h * .27; k.tube([(0, 0, -.1), (0, 0, h)], r, col=col, m='metal', n=5, round=False); k.tube([(-a, 0, c), (a, 0, c)], r, col=col, m='metal', n=5, round=False)
        if wheel: k.tube([(h * .15 * math.cos(t), 0, c + h * .15 * math.sin(t)) for t in (i * math.tau / 12 for i in range(12))], r * .8, col=col, m='metal', n=4, closed=True, round=False)
        for p in ((-a, c), (a, c), (0, h)): k.ball(r * 2.3, (p[0], 0, p[1]), col=col, m='metal', n=1)
        if snow: k.tube([(-a * .95, 0, c + r * 1.5), (0, 0, c + r * 2), (a * .95, 0, c + r * 1.5)], [r * 1.1, r * 1.5, r * 1.1], col='snow', m='snow', n=5, round=False)

def nave(k):
    with k.at(*AT, HILL, TURN):
        with k.at(0, -D / 2): great_gable(k, 1); portal(k); boulders(k, W, .42, seed=3, door=1.7)
        with k.at(0, D / 2, rz=180): great_gable(k, 2, False); masonry_foot(k, W, 2.8, 6)
        for side, rz, wins in ((1, 90, (-3.05, -.85, 3.35)), (-1, -90, (3.05, .55))):
            with k.at(side * W / 2, 0, rz=rz):
                holes = []
                for i, x in enumerate(wins): a = arch(.62, 1.50, x, .92); holes.append((a, .40, .09, None)); lit(k, .46, 1.42, x, .96, .385); bricks(k, follow(grow(a, .115)[2:], length=.20, height=.09, closed=False, radial=True), .05, i); sill(k, .66, x, .92, seed=i)
                wall(k, [(-D / 2, -.5), (D / 2, -.5), (D / 2, H + .12), (-D / 2, H + .12)], holes, .36, .03, 5 + side, tint=aged(.055, 7 + side, HILL)); boulders(k, D, seed=8 + side, door=2.6 if side > 0 else 0)
                for i, x in enumerate((-4.18, -1.95, 4.18) if side > 0 else (-4.18, 1.80, 4.18)):
                    with k.at(x, 0): buttress(k, seed=i + 3 * side, foot=1.2 if side > 0 or x > 0 else 3.6)
        for s in (1, -1):
            with k.at(s * (W / 2 - .34), -D / 2): buttress(k, .60, 2.5, .62, seed=9 + s)
            with k.at(s * (W / 2 - .34), D / 2, rz=180): buttress(k, .60, 2.5, .62, seed=12 + s, foot=4)
        saddle(k, [(0, H + RISE + .17), (2.72, H + RISE + .17 - 2.72 * 1.80), (3.16, 3.36), (3.62, 2.95)], D + .50, 4, .32, .30, .042, .15, .56, .09)
        iron_cross(k, 1.0, (0, -D / 2 - .1, H + RISE + .15), r=.028, col='gold', snow=False)
        with k.at(0, D / 2 + .1, H + RISE + .15): k.tube([(0, 0, 0), (0, 0, .75)], .022, col='iron', n=5, round=False, m='metal'); weathercock(k, .7)
        k.solid(0, 0, W + .8, D + .8)
        porch(k); sacristy(k)

def masonry_foot(k, L, H, seed):
    """Bare foundation where the wall runs down the slope to the stream."""
    with k.at(0, -.10, -H): masonry(k, L + .3, H - .15, (1.25, .66), .3, seed, col=STONE)

def weathercock(k, z, s=1.):
    """A cockerel cut from sheet copper."""
    P = [(-.30, .10), (-.24, .02), (-.10, -.02), (.06, .0), (.14, .08), (.20, .17), (.27, .18), (.20, .24), (.19, .31), (.13, .30), (.09, .20), (.0, .13), (-.10, .14), (-.17, .24), (-.28, .30), (-.36, .24), (-.35, .15)]
    with k.at(0, 0, z, rz=25, k=s): k.slab([(x, a) for x, a in P], .02, col='gold', m='metal', b=.004, seg=1, gloss=.6); k.tube([(0, 0, -.12), (0, 0, .02)], .012, col='iron', n=5, round=False, m='metal'); k.ball(.045, (0, 0, -.13), col='gold', n=2, m='metal', gloss=.6)

def porch(k):
    w, d, h, rise = 2.3, 1.65, 1.78, 1.86
    with k.at(W / 2, 1.05, 0, 90):
        with k.at(0, -d):
            a = arch(1.18, 1.72, 0, 0, 12); c = cross(.62, .46, .13, 0, h + .36); holes = [(a, .34, .05, None), (c, .09, .01, 'white')]; red = follow(grow(a, .115)[2:], length=.20, height=.09, closed=False, radial=True) + follow(c, .01, .13, .06)
            for s in (1, -1): b = arch(.24, .46, s * .56, h + .26, 6); holes.append((b, .09, .02, 'white')); red += follow(b, .01, .13, .06); rake = [(s * (w / 2 - .22), h + .16), (s * .08, h + rise - .34)]; red += follow(rake, length=.17, height=.065, closed=False)
            wall(k, [(-w / 2, -1), (w / 2, -1), (w / 2, h), (0, h + rise), (-w / 2, h)], holes, .3, .02, 21, tint=aged(.05, 21, HILL)); bricks(k, red, .045, 21); band(k, -.92, .92, h + .02, 22, h=.06); boulders(k, w, .30, seed=22, door=1.6)
        for s in (1, -1):
            with k.at(s * w / 2, -d / 2, rz=90 * s): wall(k, [(-d / 2, -1), (d / 2, -1), (d / 2, h + .1), (-d / 2, h + .1)], [], .34, .02, 23 + s, tint=aged(.05, 23, HILL)); boulders(k, d, .30, seed=24 + s)
            k.box(.30, d - .3, h + .1, (s * (w / 2 - .17), -d / 2 + .15, 0), col='white', m='plaster', b=0, sub=.4); k.box(.30, d - .45, .07, (s * (w / 2 - .46), -d / 2 + .16, .40), col='oak', m='wood', b=.012, seg=1)
        k.box(w - .1, d + .5, .16, (0, -d / 2 - .2, -.10), col=STONE, m='stone', b=.03, sub=.5); oak_door(k, 1.1, 1.85, -.02); bricks(k, follow(grow(arch(1.1, 1.85, 0, 0, 12), .12)[2:], length=.2, height=.09, closed=False, radial=True), .05, 25)
        with k.at(0, -d / 2 - .06): saddle(k, [(0, h + rise + .12), (.92, h + rise + .12 - .92 * 1.62), (1.24, 1.80), (1.52, 1.62)], d + .30, 6, .27, .25, .034, .15, .22, .02, tight=.8)
        candle_lamp(k, (0, -d + .16, 1.18), .8, 5.5, 1.15, 'lamp', snow=False)

def sacristy(k):
    w, d = 2.7, 1.7
    with k.at(-W / 2, 2.55, 0, -90):
        with k.at(0, -d): a = arch(.46, .84, -.35, .56); wall(k, [(-w / 2, -2.4), (w / 2, -2.4), (w / 2, 1.62), (-w / 2, 1.62)], [(a, .30, .06, None)], .34, .03, 31, tint=aged(.06, 31, HILL)); lit(k, .36, .78, -.35, .59, .285, (1, 2)); sill(k, .5, -.35, .56); boulders(k, w, .34, seed=33)
        for s in (1, -1):
            with k.at(s * w / 2, -d / 2, rz=90 * s): wall(k, [(-d / 2, -2.4), (d / 2, -2.4), (d / 2, 2.62), (-d / 2, 1.62)] if s > 0 else [(-d / 2, -2.4), (d / 2, -2.4), (d / 2, 1.62), (-d / 2, 2.62)], [(arch(.66, 1.42, 0, 0, 10), .22, .03, None)] if s > 0 else [], .34, .025, 32 + s, tint=aged(.06, 32, HILL))
        with k.at(w / 2, -d / 2, rz=90): oak_door(k, .60, 1.38, .18, '#6b2f22', fine=False); k.box(.9, .5, .15, (0, -.24, -.13), col=STONE, m='stone', b=.03)
        r = math.degrees(math.atan2(1.0, d)); L = math.hypot(1., d) + .32
        with k.at(0, 0, 2.70):
            c, s_ = math.cos(math.radians(r)), math.sin(math.radians(r)); at = lambda a, x, o=0: (x, -a * c - o * s_, -a * s_ + o * c)
            k.mesh([at(a, x, 0) for a in (0, L) for x in (-w / 2 - .17, w / 2 + .17)], [(0, 2, 3, 1)], col='#1f1b19', m='boards', keep=True, mods=[thicken(.09, -1)]); n = 7
            shingles(k, [(at(L * i / n, -w / 2 - .17), at(L * i / n, w / 2 + .17), at(L * (i + 1) / n, -w / 2 - .17), at(L * (i + 1) / n, w / 2 + .17)) for i in range(n - 2, n)], .26, .034, seed=34)
            drift(k, lambda u, v: (at(L * u, (v - .5) * (w + .34)), (0, -s_, c)), 9, 13, lambda u, v: .19 * (.8 + .4 * perlin.noise(Vector((v * 4, u * 3, 3)))), .16, 35)
        chimney(k, .82, -.42, 2.2, 1.25, .44, smoke='smoke', snow=.10)


# ---------- the bell tower ----------
def skirt(k, prof, sides=4, w=.26, row=.27, t=.032, seed=0, snow=None, col='#2b2826', under=True):
    """A shingled roof around a tower. prof: (half width, z) from the top down. snow(d, a): depth at distance d down the slope and across (0 to 1) of each side."""
    c = math.tan(math.pi / sides); s_ = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(prof, prof[1:])])]; L = float(s_[-1]); n = max(2, round(L / row)); at = lambda d: tuple(float(np.interp(d, s_, [p[i] for p in prof])) for i in (0, 1))
    for i in range(sides):
        with k.at(rz=360 / sides * i):
            def surf(u, v): d = min(u, 1) * L; (r, z), (r0, z0), (r1, z1) = at(d), at(max(d - .1, 0)), at(min(d + .1, L)); m = np.array([z0 - z1, r1 - r0]); m /= np.hypot(*m); return ((2 * v - 1) * r * c, -r, z), (0, -m[0], m[1])
            f = (lambda u, v, i=i: snow(u * L, v, i)) if snow else None; R = [[surf(j / n, v)[0] for v in (0, 1)] for j in range(n + 1)]
            if under: k.mesh([p for q in R for p in q], [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(n)], col='#1f1b19', m='boards', keep=True, smooth=60)
            shingles(k, [(*R[j], *R[j + 1]) for j in range(n)], w, t, col, seed + i, cover=(lambda P: np.array([f(min(max(float(np.interp(-p[2], [-q[1] for q in prof], s_)) / L, 0), 1), min(max(p[0] / (2 * c * max(-p[1], .01)) + .5, 0), 1)) for p in P])) if f else None, frost=.10)
            if f: drift(k, surf, max(4, round(L / .18)), max(4, round(2 * prof[-1][0] * c / .20)), f, .10, seed + i)
    k.mesh([(prof[-1][0] * x / math.cos(math.pi / sides), prof[-1][0] * y / math.cos(math.pi / sides), prof[-1][1] - .01) for x, y in ((math.cos(a), math.sin(a)) for a in (-math.pi / 2 + math.pi / sides * (2 * i + 1) for i in range(sides)))], [tuple(range(sides))[::-1]], col='#1f1b19', m='boards', keep=True)

def bell_tower(k):
    foot, top, zb = 1.56, 1.36, -2.0; hs = 3.80; lean = math.degrees(math.atan((foot - top) / (hs - zb)))
    with k.at(*TOWER, HILL, -7):
        for i, (rz, wins) in enumerate(((0, 'door'), (90, 'road'), (180, 'slit'), (270, 'slit'))):
            with k.at(rz=rz), k.at(0, -foot, zb, rx=-lean):
                holes, red = [], []
                if wins == 'door': a = arch(.86, 1.62, 0, -zb - .92, 10); holes.append((a, .34, .05, None)); red += follow(grow(a, .11)[2:], length=.19, height=.085, closed=False, radial=True)
                if wins == 'road':
                    c = cross(1.05, .74, .19, 0, -zb + .95); holes.append((c, .11, .015, 'white')); red += follow(c, .01, .16, .075)
                z = -zb + 2.35; a = arch(.26, .78, 0, z, 6); holes.append((a, .34, .03, None)); lit(k, .20, .74, 0, z + .02, .325, (1, 3), .4, 1.3); red += follow(grow(a, .09)[2:], length=.15, height=.075, closed=False, radial=True); sill(k, .3, 0, z, t=.05)
                wall(k, [(-foot, 0), (foot, 0), (top, hs - zb), (-top, hs - zb)], holes, .36, .03, 41 + i, tint=aged(.06, 41 + i, HILL - .5)); bricks(k, red, .05, 41 + i); band(k, -top + .10, top - .10, hs - zb - .30, 44 + i)
                if wins == 'door': 
                    with k.at(0, 0, -zb - .92): oak_door(k, .80, 1.56, .28, fine=False); k.box(1.25, .56, .30, (0, -.25, -.31), col=STONE, m='stone', b=.03, sub=.5); cap(k, .34, .5, .06, (-.45, -.25, -.01), seed=4); bracket_lamp(k, (.78, -.02, 1.45), r=7, p=.95)
        quoins(k, foot, top, zb, hs)
        shaft = lambda d, a, i: .10 * (1 + .3 * perlin.noise(Vector((a * 3 + i * 7, d * 4, 1)))) * (1 if d > .22 or perlin.noise(Vector((a * 4, i * 3., 0))) > -.1 else 0)
        skirt(k, [(1.24, hs + .62), (1.44, hs + .22), (1.72, hs - .02)], 4, .25, .22, seed=60, snow=shaft)
        belfry(k, hs + .50)
        roof_snow = lambda d, a, i: .13 * smooth_step(1.05, 1.5, d + .5 * perlin.noise(Vector((a * 5 + i * 11, d * 1.3, 2)))) + .10 * smooth_step(.12, .45, perlin.noise(Vector((a * 4 + i * 5, d * 1.6, 8)))) * smooth_step(.2, .5, d)
        skirt(k, [(.50, 8.36), (.56, 7.98), (.76, 7.48), (1.10, 7.02), (1.46, 6.72), (1.76, 6.56)], 4, .25, .25, seed=70, snow=lambda d, a, i: v if (v := roof_snow(d, a, i)) > .03 else 0)
        # the lantern: eight little arches with light behind them
        for i in range(8):
            with k.at(rz=45 * i):
                with k.at(0, -.43, 8.30): wall(k, [(-.178, 0), (.178, 0), (.178, .92), (-.178, .92)], [(arch(.21, .56, 0, .20, 6), .05, 0, None)], .3, 0, col=OAK, m='wood', lip=.01); k.window(0, .18, .26, .60, .06, 'church', 1, .1, .55)
                k.box(.05, .05, .92, (.178, -.445, 8.30), (0, 0, 22.5), TAR, m='wood', b=.008, seg=1)
        k.lamp(0, 0, 8.75, 4.5, p=.6, size=.2, halo=1.3); k.cyl(.50, .07, (0, 0, 8.26), col=TAR, m='wood', n=8, rot=(0, 0, 22.5), b=.012)
        skirt(k, [(.05, 11.45), (.10, 10.75), (.19, 10.10), (.34, 9.62), (.54, 9.32), (.68, 9.20)], 8, .15, .19, .024, 80, lambda d, a, i: .07 if d > 2.05 and perlin.noise(Vector((i * 3.3, a * 2, 5))) > -.25 else 0)
        k.lathe([(.05, 11.40), (.06, 11.5), (.03, 11.56), (.03, 11.60), (.10, 11.66), (.125, 11.75), (.10, 11.84), (.02, 11.90)], col='gold', m='metal', n=12, gloss=.6); iron_cross(k, .72, (0, 0, 11.85), r=.022, col='gold', wheel=False, snow=False)
        k.solid(0, 0, 3.2, 3.2)

def quoins(k, foot, top, z0, z1, size=(.52, .30)):
    """Big gray corner stones, long and short in turn, as in the old stone foot of the tower."""
    q = random.Random(5); T, tones = [[] for _ in range(4)], [[] for _ in range(4)]; n = round((z1 - .34 - z0) / size[1])
    for a in range(4):
        for i in range(n):
            z = z0 + (i + .5) * size[1]; r = foot + (top - foot) * (z - z0) / (z1 - z0); w, d = (size[0], .34) if (i + a) % 2 else (.34, size[0])
            if q.random() < .34: continue
            m = np.array(Euler((0, 0, math.radians(90 * a))).to_matrix().to_4x4()) @ turned((r - w / 2 + .022, -r + d / 2 - .022, z), (w * q.uniform(.85, 1.1), d * q.uniform(.85, 1.1), size[1] * .93), (q.uniform(-1.5, 1.5), q.uniform(-1.5, 1.5), q.uniform(-2, 2))); j = q.randrange(4); T[j].append(m); tones[j].append(q.uniform(.72, 1.06))
    for j in range(4): stamp(k, chunk(k, j + 60, '#c9c3b8', wild=.12, b=.17), T[j], tones[j])

def belfry(k, z0):
    """The dark timber room where the bell hangs. Its arches are open, the bell is lit from below."""
    r, h = 1.22, 2.30; z1 = z0 + h; grain = aged(.16, 51); opening = [arch(.72, 1.22, s * .47, .66, 7) for s in (1, -1)]
    for i in range(4):
        with k.at(rz=90 * i), k.at(0, -r, z0):
            for y, turn, c in ((0, 0, TAR), (.08, 180, '#9a6a40')):
                with k.at(0, y, 0, turn): wall(k, [(-r, 0), (r, 0), (r, h), (-r, h)], [(o, .04, 0, None) for o in opening], .34 if not turn else .7, .004, 52 + i, c, 'boards', .012, tint=grain)
            for s in (1, -1): k.tube([(x, -.03, z) for x, z in grow(opening[s > 0], .035)[1:]], .032, col=OAK, m='wood', n=5, round=False)
            with k.small():
                for x in (-r + (j + .5) * r / 7 for j in range(14)):
                    for z, l in ((.05, .52), (1.92, .34)) if abs(abs(x) - .47) < .40 else ((.05, h - .1),): k.box(.028, .03, l, (x, -.016, z), col='#2c201a', m='wood', b=0)
            k.box(2 * r + .12, .10, .13, (0, -.02, .50), col=OAK, m='wood', b=.015, seg=1); k.box(2 * r + .20, .13, .15, (0, -.03, h - .10), col=OAK, m='wood', b=.015, seg=1); cap(k, 2 * r + .1, .13, .05, (0, -.03, .63), seed=i)
            k.box(.16, .16, h, (r - .03, .03, 0), col=OAK, m='wood', b=.015, seg=1)
            for s in (-.94, -.47, 0, .47, .94): k.box(.09, .30, .10, (s, -.14, h - .24), col=OAK, m='wood', b=0)
    k.box(2 * r - .1, 2 * r - .1, .08, (0, 0, z0 + .42), col='plank', m='boards', b=0, sub=.4); axle = z0 + 1.98
    for s in (1, -1):
        for t in (1, -1): k.box(.10, .10, 1.62, (s * .66, t * .30, z0 + .44), (t * 11, 0, 0), OAK, m='wood', b=.012, seg=1)
        k.box(.12, .52, .12, (s * .66, 0, axle - .10), col=OAK, m='wood', b=.012, seg=1)
    k.lamp(0, -.1, z0 + .72, 5.5, p=2.2, size=.16, halo=1.); k.lamp(0, .3, z0 + 1.95, 3.6, p=.9, size=.12, halo=0)
    at, turn = k.point(0, 0, axle), math.degrees(math.atan2(*k.direction(1, 0)[1::-1]))
    with k.node('bell', at, (0, 0, turn)):
        k.box(1.42, .16, .18, (0, 0, -.04), col=OAK, m='wood', b=.02); k.box(.5, .13, .20, (0, 0, .12), col=OAK, m='wood', b=.02); [k.cyl(.035, .16, (s * .74, 0, .02), (0, 90, 0), 'iron', n=8, mid=True, m='metal') for s in (1, -1)]; [k.box(.05, .20, .24, (s * .16, 0, -.06), col='iron', m='metal', b=.008, seg=1) for s in (1, -1)]
        k.lathe([(0, -.16), (.09, -.16), (.17, -.19), (.215, -.26), (.235, -.40), (.26, -.56), (.31, -.70), (.38, -.80), (.415, -.86), (.405, -.90), (.35, -.89), (.27, -.74), (.21, -.55), (0, -.40)], col='#a87b3a', m='metal', n=20, gloss=.55); k.tube([(0, 0, -.3), (0, .03, -.84)], .018, col='iron', n=5, round=False, m='metal'); k.ball(.055, (0, .03, -.88), col='iron', n=2, m='metal')
        for z, r_ in ((-.29, .222), (-.72, .322)): k.lathe([(r_, z - .012), (r_ + .012, z), (r_, z + .012)], col='#8f6428', m='metal', n=20, gloss=.55)


# ---------- the churchyard ----------
SOUTH, WEST = 13.5, -35.9                              # the edges of the hill that carry a wall

def snow_ground(k, x0, x1, y0, y1, z, cell=.5, sink=.25):
    """A patch of snow over ground that needs filling up. z(x, y): its height. The rim dips into the ground around it."""
    nx, ny = round((x1 - x0) / cell), round((y1 - y0) / cell); V = []
    for i in range(nx + 1):
        for j in range(ny + 1): x, y = x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny; V.append((x, y, z(x, y) + .05 * perlin.noise(Vector((x * .8, y * .8, 2))) - (sink if i in (0, nx) or j == ny else 0)))
    k.mesh(V, [(i * (ny + 1) + j, (i + 1) * (ny + 1) + j, (i + 1) * (ny + 1) + j + 1, i * (ny + 1) + j + 1) for i in range(nx) for j in range(ny)], col='snow', m='snow', keep=True, smooth=80)

def terrace(k):
    """The granite wall that holds up the churchyard above the river lane, with stairs along its face."""
    x0, x1 = -36.1, -25.85; mid, L = (x0 + x1) / 2, x1 - x0; zb = 4.3; low = lambda x: ground(x + mid, SOUTH - .45) - zb
    with k.at(mid, SOUTH, zb): masonry(k, L, HILL - zb + .02, (.86, .47), .36, 5, col=ROCK, foot=low); k.box(L, .3, HILL - zb - .1, (0, .32, 0), col='#4a4744', m='stone', b=0)
    with k.at(x0 + .05, SOUTH + .9, zb, rz=-90): masonry(k, 1.8, HILL - zb + .02, (.8, .47), .36, 6, col=ROCK)
    snow_ground(k, x0 + .1, x1 + .2, SOUTH + .25, 16.4, lambda x, y: HILL + .02)
    yard_wall(k, [(WEST, SOUTH + .12), (-31.05, SOUTH + .12)], .62, .44, 11, lambda x, y: HILL, solid=False); yard_wall(k, [(-29.75, SOUTH + .12), (-26.0, SOUTH + .12)], .62, .44, 12, lambda x, y: HILL, solid=False); k.solid(mid, SOUTH + .1, L, .6, h=5)
    # the stairs: from the lane at the foot of the tower up to the doors under the gable
    n, run, rise, sx, sz, w = 12, .335, .172, -26.35, HILL - 12 * .172, .95; top = lambda x: sz + rise * min(max((sx - x) / run + .2, 0), n)
    with k.at(sx - n * run / 2, SOUTH - w, zb): masonry(k, n * run + .1, HILL - zb, (.62, .36), .3, 7, col=ROCK, foot=lambda x: ground(x + sx - n * run / 2, SOUTH - w - .1) - zb, top=lambda x: top(x + sx - n * run / 2) - zb - .10)
    with k.at(sx - n * run - .02, SOUTH - w / 2, zb, rz=-90): masonry(k, w, HILL - zb - .1, (.5, .4), .3, 8, col=ROCK, foot=lambda x: ground(sx - n * run - .2, SOUTH - .5) - zb)
    q = random.Random(4)
    for i in range(n): x, z = sx - (i + .5) * run, sz + i * rise; k.box(run + .05, w + .06, rise + .05, (x, SOUTH - w / 2, z - .05), (0, 0, q.uniform(-1, 1)), 'granite', m='stone', b=.02, seg=1, j=.05); cap(k, run * .8, .34, .05, (x, SOUTH - .20 - q.uniform(0, .06), z + rise - .01), seed=i, cell=.5)
    P = [(sx - .1 - run * i, SOUTH - w + .06, sz + rise * (i + .9)) for i in (0, 4, 8, 11.6)]; rail = [(x, y, z + .86) for x, y, z in P]; k.tube(rail, .022, col='iron', m='metal', n=6, round=False); mantle(k, resample([tuple(p) for p in rail], .4, False), .07, .045, 3)
    for p, r in zip(P, rail): k.tube([p, r], .018, col='iron', m='metal', n=5, round=False)
    k.solid(sx - n * run / 2, SOUTH - w / 2, n * run, w, h=3); bracket_lamp(k, (-25.95, SOUTH - .02, 8.15)); bracket_lamp(k, (-31.4, SOUTH - .02, 7.55)); icicles(k, 3.4, (-33.6, SOUTH - .10, HILL - .04), seed=3, long=.5)

def bracket_lamp(k, at, rz=0, r=6, p=.8):
    """A small iron lantern on a wall that faces -y."""
    with k.at(*at, rz=rz): k.tube([(0, 0, .30), (0, -.20, .36), (0, -.34, .30)], .014, col='iron', m='metal', n=5); k.tube([(0, 0, .08), (0, -.22, .33)], .010, col='iron', m='metal', n=4, round=False); candle_lamp(k, (0, -.34, -.12), .95, r, p, 'lamp')

def grave_candle(k, at, h=.14, r=.036, col='white'):
    """A candle in a cup, burning."""
    with k.at(*at): k.lathe([(0, 0), (r, 0), (r * 1.05, h), (r * .75, h), (r * .7, h * .86), (0, h * .86)], col=col, m='glass', n=8, glow=.35, gloss=.5); k.lathe([(0, h * .86), (r * .34, h * 1.0), (r * .22, h * 1.18), (0, h * 1.42)], col='candle', m='led', n=6, glow=1)

def snow_lantern(k, at, s=1., seed=0):
    """Snowballs piled into a little tower around a candle, as children build them before Christmas."""
    q = random.Random(seed); ball = capture(k, lambda: k.lathe([(0, -.095), (.067, -.067), (.095, 0), (.067, .067), (0, .095)], col='snow', m='snow', n=7, smooth=180)); T = []
    for j, (n, r) in enumerate(((8, .27), (7, .22), (6, .165), (4, .10), (1, 0))):
        for i in range(n): a = math.tau * (i + .5 * (j % 2)) / n + .2 * j; T.append(turned((r * math.cos(a), r * math.sin(a), .075 + j * .142), [q.uniform(.92, 1.08)] * 3))
    with k.at(*at, k=s): stamp(k, ball, T); k.ball(.10, (0, 0, .16), k=(1, 1, 1.5), col='candle', m='led', n=1, glow=1); k.lamp(0, 0, .30, 3.4, 'candle', .55, .10, .7)

def gate(k, x, y, turn):
    """The arched gate of the churchyard, with a shingled roof of its own."""
    w, h, th = 2.5, 2.42, .52; z = ground(x, y) - .02; opening = arch(1.42, 2.02, 0, 0, 12)
    with k.at(x, y, z, turn):
        for a in (0, 180):
            with k.at(rz=a), k.at(0, -th / 2): wall(k, [(-w / 2, -.4), (w / 2, -.4), (w / 2, h), (-w / 2, h)], [(opening, th / 2, 0, None)], .32, .02, 61 + a, tint=aged(.06, 61, z)); bricks(k, follow(grow(opening, .12)[2:], length=.21, height=.09, closed=False, radial=True), .05, 62 + a); boulders(k, w, .30, 63 + a, 1.6)
        for s in (1, -1):
            with k.at(s * w / 2, 0, rz=90 * s): wall(k, [(-th / 2, -.4), (th / 2, -.4), (th / 2, h), (-th / 2, h)], [], .3, .01, 64)
        with k.at(rz=90): saddle(k, [(0, h + .74), (.62, h + .02), (.80, h - .10)], w + .46, 9, .24, .24, .032, .15, .12, .03, tight=.75); k.slab([(-.62, h - .02), (.62, h - .02), (0, h + .66)], w - .06, col='white', m='plaster', b=.01, seg=1)
        with k.small(): [k.box(.09, .09, .5, (s * .84, q * .40, h - .42), (q * 24, 0, 0), OAK, m='wood', b=.01, seg=1) for s in (1, -1) for q in (1, -1)]
        candle_lamp(k, (0, 0, 1.48), .85, 5, .9, 'lamp', snow=False)
        for s in (1, -1):                              # wrought iron leaves, standing open toward the yard
            with k.at(s * .68, th / 2 - .06, 0, rz=s * 74 if s > 0 else -74):
                a = -s; k.tube([(0, 0, .10), (a * .66, 0, .10)], .014, col='iron', m='metal', n=4, round=False); k.tube([(0, 0, 1.02), (a * .66, 0, 1.18)], .014, col='iron', m='metal', n=4, round=False)
                for i in range(6): k.tube([(a * .66 * i / 5, 0, .06), (a * .66 * i / 5, 0, 1.12 + .16 * i / 5)], .011, col='iron', m='metal', n=4, round=False)
                k.tube([(a * (.33 + .16 * math.cos(t)), 0, .62 + .16 * math.sin(t)) for t in (i * math.tau / 10 for i in range(10))], .010, col='iron', m='metal', n=4, closed=True, round=False)
            k.solid(s * .98, 0, .55, .55, h=2.5)

def resting_places(k):
    """A few old iron crosses with candles in the snow in front of them. No names."""
    q = random.Random(8)
    for x, y, h, wheel, n in ((-21.7, 21.5, 1.05, True, 3), (-22.9, 22.6, 1.25, True, 2), (-21.4, 23.0, .95, False, 2), (-23.6, 21.2, .90, False, 3), (-25.1, 21.9, 1.10, True, 2)):
        with k.at(x, y, ground(x, y), rz=42 + q.uniform(-8, 8)):
            cap(k, .62, .46, .16, (0, 0, -.02), seed=n, round=True); iron_cross(k, h, (0, .02, .08), wheel=wheel, r=.021); cap(k, 1.0, 1.1, .10, (0, -.62, -.03), seed=n + 5, round=True)
            for i in range(n): grave_candle(k, ((i - (n - 1) / 2) * .20 + q.uniform(-.04, .04), -.46 - q.uniform(0, .22), .06), q.uniform(.11, .19), col=('white', 'cream', '#b8402f')[(i + n) % 3])
            k.lamp(0, -.55, .34, 3.2, 'candle', .22 * n, .05, .5); fir_twigs(k, (.22, -.36, .06), q.uniform(0, 90))

def fir_twigs(k, at, rz=0, n=4, s=1.):
    """A small bundle of fir laid down on the snow."""
    with k.small(), k.at(*at, rz=rz, k=s):
        for i in range(n):
            with k.at(rz=i * 23 - 30, rx=3 * i):
                k.tube([(0, 0, .02), (.32, 0, .04)], .007, col='bark', m='wood', n=4, round=False)
                for j in range(6): x = .04 + j * .05; l = .09 * (1 - j * .1); k.mesh([(x, 0, .035), (x + .03, l, .03), (x + .07, 0, .045), (x + .03, -l, .03)], [(0, 3, 2), (0, 2, 1)], col='spruce', m='leaf', keep=True, smooth=0, j=.1)

def kick_sled(k, at, rz=0, col='#b5452f', snow=True):
    """A potkukelkka, the chair on runners that everybody in a Finnish town goes shopping with."""
    with k.at(*at, rz=rz):
        for s in (.19, -.19):
            k.tube([(s, 1.15, .02), (s, -.45, .02), (s, -.66, .07), (s, -.79, .19), (s, -.76, .31), (s, -.64, .33)], .012, col='steel', m='metal', n=4, round=False); k.tube([(s, -.42, .02), (s, -.30, .45)], .016, col=col, m='wood', n=5, round=False)
            k.tube([(s, .16, .02), (s, .10, .45), (s, .15, .75), (s * 1.05, .23, .98)], .016, col=col, m='wood', n=5, round=False)
        k.tube([(-.24, .23, .98), (.24, .23, .98)], .02, col='char', m='wood', n=6, round=False)
        for i in range(5): k.box(.44, .065, .022, (0, -.30 + i * .095, .44), col='pine', m='wood', b=0, j=.05)
        for i in range(3): k.box(.40, .02, .05, (0, .125 + i * .02, .58 + i * .11), col='pine', m='wood', b=0, j=.05)
        if snow: cap(k, .40, .40, .05, (0, -.12, .46), seed=3)

def wooden_stair(k):
    """Climbs from the quay to the churchyard in two flights on posts, a lantern at every turn."""
    rail = lambda P, seed: (k.tube(P, .034, col='driftwood', m='wood', n=6, round=False), mantle(k, [(x, y, z + .025) for x, y, z in resample(P, .5, False)], .085, .05, seed))
    def flight(a, b, seed):
        (x0, y0, z0), (x1, y1, z1) = a, b; run = math.hypot(x1 - x0, y1 - y0); n = round((z1 - z0) / .19); turn = math.degrees(math.atan2(y1 - y0, x1 - x0)) - 90; r = math.degrees(math.atan2(z1 - z0, run)); q = random.Random(seed)
        with k.at(x0, y0, z0, turn):
            for i in range(n): y, z = run * (i + .5) / n, (z1 - z0) * (i + 1) / n; k.box(.90, run / n + .03, .045, (0, y, z - .045), (0, 0, q.uniform(-.8, .8)), 'plank', m='wood', b=0, j=.08); s = q.choice((1, -1)); k.box(q.uniform(.22, .5), run / n - .03, .035, (s * .26, y, z), col='snow', m='snow', b=0)
            for s in (1, -1):
                k.box(.06, math.hypot(run, z1 - z0) + .2, .20, (s * .42, run / 2, (z1 - z0) / 2 - .10), (r, 0, 0), 'driftwood', m='wood', b=.01, seg=1, mid=True); rail([(s * .44, .05, .92), (s * .44, run - .05, z1 - z0 + .92)], seed + s)
                for i in range(4):
                    y = .06 + (run - .12) * i / 3; z = (z1 - z0) * y / run; X, Y, Z = k.point(s * .44, y, z); deep = min(Z - ground(X, Y) + .4, 5.5) if s < 0 or seed == 1 else .5; k.box(.09, .09, deep + .92, (s * .44, y, z - deep), (0, 0, q.uniform(-4, 4)), 'driftwood', m='wood', b=.012, seg=1, j=.06)
    flight((-38.9, 12.6, 1.8), (-38.6, 17.4, 4.9), 1); flight((-37.4, 17.4, 4.9), (-36.8, 13.6, 8.1), 2)
    for i in range(6): k.box(2.2, .19, .05, (-38.1, 17.52 + i * .2, 4.85), col='plank', m='wood', b=.008, seg=1, j=.08)
    cap(k, 1.5, .8, .07, (-38.0, 18.15, 4.89), seed=6); rail([(-39.15, 17.45, 5.82), (-39.15, 18.6, 5.82), (-37.05, 18.6, 5.82), (-37.05, 17.45, 5.82)], 5)
    for x, y in ((-39.15, 17.5), (-39.15, 18.6), (-37.05, 18.6)): z = ground(x, y) - .3; k.box(.11, .11, 5.95 - z, (x, y, z), col='driftwood', m='wood', b=.014, seg=1)
    for i in range(3): k.box(.95, .24, .05, (-36.35, 13.72 + i * .27, 8.08), col='plank', m='wood', b=.008, seg=1, j=.08)
    for x, y, z in ((-39.36, 12.68, 2.72), (-39.15, 18.6, 5.95), (-37.28, 15.6, 7.32), (-36.35, 13.45, 8.95)): candle_lamp(k, (x, y, z), .9)

def churchyard(k):
    terrace(k); wooden_stair(k); hill = lambda x, y: min(HILL, max(ground(x, y), HILL - 1.2))
    yard_wall(k, [(WEST, 15.0), (WEST, 21.6), (-34.9, 22.8), (-33.2, 23.4)], seed=13, z=hill); yard_wall(k, [(-22.5, 15.75), (-22.15, 17.55)], seed=14); yard_wall(k, [(-20.75, 19.85), (-20.1, 21.7), (-20.5, 23.5), (-22.2, 24.35), (-24.9, 24.35)], seed=15, z=hill)
    gate(k, -21.45, 18.7, 55); resting_places(k)
    for i, (P, seed) in enumerate(((((-22.6, 18.1), (-23.6, 18.75), (-24.7, 18.95)), 3), (((-21.75, 20.0), (-23.2, 20.55), (-24.6, 20.75)), 4))): mantle(k, [(x, y, ground(x, y) - .02) for x, y in resample(list(P), .35, False)], .55, .26, seed, sag=.3)      # shovelled snow beside the path
    snow_lantern(k, (-22.15, 20.45, ground(-22.15, 20.45)), 1., 1); snow_lantern(k, (-31.95, 14.55, HILL + .02), 1., 2)
    kick_sled(k, (-21.9, 16.7, ground(-21.9, 16.7) + .02), 205); snow_heap(k, .55, (-22.9, 17.2, ground(-22.9, 17.2) - .05), seed=4); shovel(k, (-22.75, 17.15, ground(-22.9, 17.2) + .15), 20)
    for x, y in ((-31.9, 14.3), (-29.4, 14.1)): k.lamp(x, y, HILL + .45, 8.5, p=.9, size=.05, halo=0)                                              # small floodlights hidden behind the wall
    k.spot('tree_bare', -35.1, 14.7, HILL); k.spot('tree_bare', -24.3, 22.4, HILL); k.spot('bell', *TOWER, HILL + 5)

def shovel(k, at, rz=0):
    """A snow pusher, left standing in the heap."""
    with k.at(*at, rz=rz, rx=-14): k.box(.52, .03, .36, (0, 0, -.12), (8, 0, 0), '#3f6d8c', m='metal', b=.01, seg=1); k.tube([(0, 0, .2), (0, 0, 1.25)], .016, col='pine', m='wood', n=6, round=False); k.tube([(-.10, 0, 1.25), (.10, 0, 1.25)], .016, col='char', m='wood', n=6, round=False)


if __name__ == '__main__': k = Kit('church'); nave(k); bell_tower(k); churchyard(k); k.save()
