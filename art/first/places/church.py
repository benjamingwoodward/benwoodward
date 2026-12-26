"""The cathedral on its hill above the town, after Porvoo Cathedral: a white nave with a very steep shingle roof and
brick patterns in the gables, the separate bell tower, and the churchyard with its walls, gate, stairs and candles.

    python places/church.py          writes build/church.npz

The world is painted with visible brush strokes. So the shapes are large and clear: a wall is one face, a brick is one stroke,
and sides that nobody sees are left out. The first half is a small kit for old masonry and snow that market.py and finish.py use too.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from parts import *
from island import ground, road_at
from mathutils import geometry, noise as perlin

PARTS = ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small')
LIME, ROCK, SHINGLE, TAR, OAK, GOLD = '#f1e3cd', '#97877f', '#35282e', '#4b2d20', '#99602f', '#e0a63e'


# ---------- outlines: (x, z) points, counterclockwise seen from the front ----------
def arch(w, h, x=0, z=0, n=8):
    r = w / 2; return [(x - r, z), (x + r, z)] + [(x + r * math.cos(a), z + h - r + r * math.sin(a)) for a in (math.pi * i / n for i in range(n + 1))]

def circle(r, x=0, z=0, n=16): return [(x + r * math.cos(math.tau * i / n), z + r * math.sin(math.tau * i / n)) for i in range(n)]

def cross(h, w, t, x=0, z=0, up=.62):
    a, b, c = t / 2, w / 2, z + h * up
    return [(x - a, z), (x + a, z), (x + a, c - a), (x + b, c - a), (x + b, c + a), (x + a, c + a), (x + a, z + h), (x - a, z + h), (x - a, c + a), (x - b, c + a), (x - b, c - a), (x - a, c - a)]

def rect(w, h, x=0, z=0): return [(x - w / 2, z), (x + w / 2, z), (x + w / 2, z + h), (x - w / 2, z + h)]

def resample(P, step, closed=True):
    """Cut long sides so that no piece is longer than step."""
    out = []
    for a, b in zip(P, P[1:] + (P[:1] if closed else [])):
        n = max(1, math.ceil(math.dist(a, b) / step - 1e-6)); out += [tuple(p + (q - p) * i / n for p, q in zip(a, b)) for i in range(n)]
    return out if closed else out + [P[-1]]

def grow(P, e, closed=True):
    """Push an outline outward by e (inward if negative). closed=False: a line, pushed to its right."""
    out = []
    for i, b in enumerate(P):
        a, c = (P[i - 1], P[(i + 1) % len(P)]) if closed else (P[i - 1] if i else None, P[i + 1] if i + 1 < len(P) else None); a, c = a or (2 * b[0] - c[0], 2 * b[1] - c[1]), c or (2 * b[0] - a[0], 2 * b[1] - a[1])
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

def fill(border, holes=(), cell=.7):
    """Even triangles inside an outline and around the holes in it: points, and corners of each triangle."""
    a = np.array(border); lo, hi = a.min(0), a.max(0); nx, nz = (max(2, int(v / cell) + 1) for v in hi - lo)
    X, Z = np.meshgrid(np.linspace(lo[0], hi[0], nx + 1), np.linspace(lo[1], hi[1], nz + 1)); X = (X + (np.arange(nz + 1)[:, None] % 2) * cell * .5).ravel(); Z = Z.ravel()
    ok = within(X, Z, border) & (edge_distance(X, Z, border) > cell * .42)
    for h in holes: ok &= ~within(X, Z, h) & (edge_distance(X, Z, h) > cell * .34)
    P, E = [], []
    for loop in [border, *holes]: n = len(P); P += loop; E += [(n + i, n + (i + 1) % len(loop)) for i in range(len(loop))]
    v, _, F, *_ = geometry.delaunay_2d_cdt([Vector(p) for p in P + list(zip(X[ok], Z[ok]))], E, [], 0, 1e-6); c = np.array([[sum(v[i][j] for i in f) / len(f) for j in (0, 1)] for f in F])
    ok = within(c[:, 0], c[:, 1], border)
    for h in holes: ok &= ~within(c[:, 0], c[:, 1], h)
    return [tuple(p) for p in v], [tuple(f) for f, o in zip(F, ok) if o]


# ---------- faces, and many copies of small things ----------
def triangles(k, P, N, C, m='plain', gloss=0, glow=0):
    """Hand finished triangles to the kit. P, N, C: one row per corner, in the current space."""
    W = np.array(k.stack[-1]); n = N @ np.linalg.inv(W[:3, :3]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9; u = k.cur; full = lambda v, t='f': np.full(len(P), v, t)
    for key, v in zip(PARTS, (P @ W[:3, :3].T + W[:3, 3], n, np.clip(C, 0, 1), full(gloss), full(glow), full(MATERIALS[m], 'u1'), full(k.is_small, '?'))): getattr(u, key).append(v.astype('f') if key in 'PNC' else v)

def faces(k, Q, col, m='plain', sub=0, **kw):
    """Flat faces with three or four corners, counterclockwise seen from outside. sub: cut them up, so that light can vary along them."""
    P, N, C = [], [], []; long = lambda a, b: float(np.linalg.norm(a - b))
    for i, q in enumerate(Q):
        a, b, c, d = (np.array(p, float) for p in (q if len(q) == 4 else (*q, q[2]))); n = np.cross(c - a, d - b); nu, nv = (max(1, math.ceil(l / sub)) if sub else 1 for l in (max(long(a, b), long(d, c)), max(long(a, d), long(b, c))))
        at = lambda u, v: (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v; tone = lin(col[i % len(col)] if isinstance(col, (list, tuple)) else col)
        for u in range(nu):
            for v in range(nv): p = [at((u + x) / nu, (v + y) / nv) for x, y in ((0, 0), (1, 0), (1, 1), (0, 1))]; T = [p[0], p[1], p[2]] + ([p[0], p[2], p[3]] if long(p[2], p[3]) > 1e-6 else []); P += T; N += [n] * len(T); C += [tone] * len(T)
    if P: triangles(k, np.array(P), np.array(N), np.array(C), m, **kw)

def both(q): return [q, q[::-1]]                       # something thin that is seen from both sides

SIDES = dict(f=(0, 1, 5, 4), r=(1, 2, 6, 5), b=(2, 3, 7, 6), l=(3, 0, 4, 7), t=(4, 5, 6, 7), u=(3, 2, 1, 0))

def block(k, w, d, h, at=(0, 0, 0), rot=(0, 0, 0), col='white', m='plain', hide='u', top=(1, 1), sub=0, mid=False, **kw):
    """A box without the sides that nobody sees. hide: any of f(ront), b(ack), l(eft), r(ight), t(op), u(nder)."""
    x, y = w / 2, d / 2; T = Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
    V = [tuple(T @ Vector((a * x * p, b * y * q, z))) for z, (p, q) in (((-h / 2 if mid else 0), (1, 1)), ((h / 2 if mid else h), top)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    faces(k, [[V[i] for i in F] for s, F in SIDES.items() if s not in hide], col, m, sub, **kw)

def profile(k, side, w, col, m, skip=(), sub=0, ends=(1, -1), **kw):
    """A shape pulled w wide along x. side: how it looks from the side, as (toward the viewer, height) points, counterclockwise. skip: numbers of the edges that get no face."""
    n = len(side); faces(k, [[(-w / 2, -p[0], p[1]), (w / 2, -p[0], p[1]), (w / 2, -q[0], q[1]), (-w / 2, -q[0], q[1])] for i, (p, q) in enumerate(zip(side, side[1:] + side[:1])) if i not in skip], col, m, sub, **kw)
    for s in ends: k.mesh([(s * w / 2, -a, z) for a, z in (side if s < 0 else side[::-1])], [tuple(range(n))], col=col, m=m, keep=True, smooth=0, **kw)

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


# ---------- walls and bricks ----------
def wall(k, outline, holes=(), cell=.75, col=LIME, m='plaster'):
    """A wall at y = 0 that faces -y, with niches, windows and doors sunk into it.
    holes: (outline, depth, color of the back or None to leave it open). cell: how finely it is cut up for the light."""
    V, F = fill(resample(outline, cell), [h[0] for h in holes], cell); k.mesh([(x, 0, z) for x, z in V], F, col=col, m=m, keep=True, smooth=0)
    for hole, deep, back in holes:
        faces(k, [[(*a[:1], 0, a[1]), (b[0], 0, b[1]), (b[0], deep, b[1]), (a[0], deep, a[1])] for a, b in zip(hole, hole[1:] + hole[:1]) if math.dist(a, b) > 1e-6], col, m)
        if back: k.mesh([(x, deep, z) for x, z in hole], [tuple(range(len(hole)))], col=back, m=m, keep=True, smooth=0)

BRICKS = ('#a8432e', '#963a2b', '#b75338', '#8b3a33')

def bricks(k, spots, seed=0, out=.035):
    """Bare red bricks on a white wall, one brush stroke each. spots: (x, z, turn, length, height)."""
    q = random.Random(seed); Q = []
    for x, z, turn, l, h in spots: a = math.radians(turn + q.uniform(-1.5, 1.5)); c, s = math.cos(a), math.sin(a); Q.append([(x + (u * l * c - v * h * s) / 2, -out, z + (u * l * s + v * h * c) / 2) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    faces(k, Q, [q.choice(BRICKS) for _ in Q], 'brick')

def follow(P, e=.02, length=.33, height=.12, gap=.03, closed=False, radial=False):
    """Spots for bricks along a line, at a distance e on its right (outside of an outline). radial=True stands them up like the stones of an arch."""
    P = grow(P, e + (length if radial else height) / 2, closed); P = P + P[:1] if closed else P; s = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(P, P[1:])])]; A = np.array(P); n = max(1, round(s[-1] / ((height if radial else length) + gap))); step = s[-1] / n; out = []
    at = lambda d: np.array([np.interp(d, s, A[:, i]) for i in (0, 1)])
    for i in range(n): d = (i + .5) * step; a, b = at(d - step * .3), at(d + step * .3); t = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); out.append((*at(d), t + 90 * radial, *((length, step - gap) if radial else (step - gap, height))))
    return out

def crown(P): return P[1:]                             # an arch without the line at its foot

def band(k, x0, x1, z, seed=0, teeth=True):
    """A brick band across a wall, its upper edge at z: one row lying, and under it a row of teeth."""
    n = max(1, round((x1 - x0) / .38)); w = (x1 - x0) / n; bricks(k, [(x0 + (i + .5) * w, z - .07, 0, w - .03, .13) for i in range(n)], seed)
    if teeth: n = max(1, round((x1 - x0) / .27)); w = (x1 - x0) / n; bricks(k, [(x0 + (i + .5) * w, z - .25, 90, .18, .12) for i in range(n)], seed + 1)


# ---------- lying snow ----------
EDGE = ((0, -.02), (-.035, .42), (.045, .84), (.17, 1.))                                     # the round edge of a thick blanket: meters inside its outline, share of its height

def weld(o): o.modifiers.new('w', 'WELD').merge_threshold = 1e-4

def blanket(k, surf, outline, t=.22, gaps=(), cell=.95, seed=0):
    """One thick blanket of snow on a slope. surf(a, b): the point of the roof this far across and down (meters), and its normal.
    outline, gaps: closed lines in the same measure. In the gaps the snow has slid off."""
    V, F = [], []; rings = []
    def add(a, b, h): p, n = surf(a, b); V.append(tuple(np.array(p) + np.array(n) * h * t * (1 + (.16 * perlin.noise(Vector((a * .7, b * .7, seed))) if h > .3 else 0))))
    left = lambda P: P if sum(a * d - c * b for (a, b), (c, d) in zip(P, P[1:] + P[:1])) > 0 else P[::-1]              # every line runs counterclockwise
    for sign, loop in [(-1, left(outline)), *((1, left(g)) for g in gaps)]:
        for j, (e, h) in enumerate(EDGE):
            R = grow(loop, sign * e); n = len(R); i0 = len(V); [add(a, b, h) for a, b in R]
            if j: F += [(i0 - n + i, i0 - n + (i + 1) % n, i0 + (i + 1) % n, i0 + i) if sign < 0 else (i0 - n + i, i0 + i, i0 + (i + 1) % n, i0 - n + (i + 1) % n) for i in range(n)]
        rings.append(R)
    P, T = fill(rings[0], rings[1:], cell); i0 = len(V); [add(a, b, 1) for a, b in P]; F += [tuple(i0 + i for i in f) for f in T]
    p, q, r = (np.array(V[i]) for i in F[-1][:3]); up = np.array(surf(*P[T[-1][0]])[1])
    if np.dot(np.cross(q - p, r - p), up) < 0: F = [f[::-1] for f in F]
    k.mesh(V, F, col='snow', m='snow', keep=True, smooth=80, mods=[weld])

def soft(P, n=4): return [tuple(p) for p in ease([Vector(p) for p in P], True, n)]            # a smooth closed line through a few points

def cap(k, w, d, t, at=(0, 0, 0), rz=0, round=False, cell=.9):
    """Fresh snow on something flat: full in the middle, round at the rim."""
    rim = [(0, -.02), (0, .45), (.30 * t, .86), (min(1.1 * t, min(w, d) * .4), 1.)]
    if round:
        n = 10; V = [((w / 2 - e) * math.cos(a), (d / 2 - e) * math.sin(a), h * t) for e, h in rim for a in (math.tau * i / n for i in range(n))]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)] + [tuple(range(3 * n, 4 * n))]
    else:
        line = lambda s: [(-s / 2 + e, h) for e, h in rim] + [(x, 1.) for x in (-s / 2 + rim[-1][0] + (s - 2 * rim[-1][0]) * i / m for m in [math.ceil(s / cell)] for i in range(1, m))] + [(s / 2 - e, h) for e, h in rim[::-1]]; X, Y = line(w), line(d); n = len(Y)
        V = [(x, y, min(a, b) * t) for x, a in X for y, b in Y]; F = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(X) - 1) for j in range(n - 1)]
    k.mesh(V, F, at, (0, 0, rz), 'snow', m='snow', keep=True, smooth=80)

def mantle(k, P, w, t, seed=0, step=.8):
    """A long roll of snow along the top of a wall, a ridge or a rail. P: points along its foot, w wide, t thick."""
    P = [Vector(p) for p in resample([tuple(p) for p in P], step, False)]; V, F, L, prof = [], [], 0, ((-.5, -.05), (-.54, .42), (-.28, .92), (.28, .92), (.54, .42), (.5, -.05)); n = len(prof)
    for i, p in enumerate(P):
        a, b = P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)]; s = Vector((b - a).to_2d().to_tuple() + (0,)).normalized().cross(Vector((0, 0, 1))); L += (p - P[i - 1]).length if i else 0; f = (1 + .30 * perlin.noise(Vector((L * .9, seed * 3.7, 0)))) * (.6 if i in (0, len(P) - 1) else 1)
        V += [tuple(p + s * x * w + Vector((0, 0, z * t * f))) for x, z in prof]
    for i in range(len(P) - 1): F += [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for j in range(n - 1)]
    F += [tuple(range(n))[::-1], tuple(range((len(P) - 1) * n, len(P) * n))]; k.mesh(V, F, col='snow', m='snow', smooth=75)

def heap(k, x, y, r, h=.45, seed=0, z=None):
    """Shovelled snow on the ground."""
    n = 9; q = random.Random(seed); R = [r * q.uniform(.8, 1.15) for _ in range(n)]; z = ground(x, y) if z is None else z; ring = lambda f, u: [(x + R[i] * f * math.cos(math.tau * i / n), y + R[i] * f * math.sin(math.tau * i / n), z + h * u) for i in range(n)]
    V = ring(1.1, -.25) + ring(.92, .30) + ring(.60, .80) + ring(.22, 1.02); k.mesh(V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)] + [tuple(range(3 * n, 4 * n))], col='snow', m='snow', keep=True, smooth=80)


# ---------- roofs ----------
def saddle(k, prof, D, outline, gaps=((), ()), t=.22, sag=.0, trim=TAR, board=.30, seed=0):
    """A shingled roof with its ridge along y under a blanket of snow. prof: (x, z) from the ridge down to the eaves, D: length.
    outline(L): the edge of the snow on a slope L long. gaps: holes in it on the left and on the right side, as (along the ridge, down the slope) points."""
    s_ = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(prof, prof[1:])])]; L = float(s_[-1]); X, Z = np.array(prof).T; low = lambda y: sag * (1 - (2 * y / D) ** 2)
    def slope(s):
        def surf(a, b):
            c = min(max(b, 0), L); x, z = np.interp(c, s_, X), np.interp(c, s_, Z); i = min(int(np.searchsorted(s_, c, 'right')) - 1, len(prof) - 2); d = np.array((X[i + 1] - X[i], Z[i + 1] - Z[i])); d /= np.hypot(*d); over = b - c
            return (s * (x + d[0] * over), a, z + d[1] * over - (1.6 * over * over if over > 0 else 0) - low(a)), (s * -d[1], 0, d[0])
        return surf
    for s, holes in zip((-1, 1), gaps):
        surf = slope(s); at = lambda a, b, o=0.: tuple(np.array(surf(a, b)[0]) + np.array(surf(a, b)[1]) * o); order = lambda q: q if s > 0 else q[::-1]
        def sheet(a0, a1, b0, b1): cuts = sorted({b0, b1, *(float(c) for c in s_ if b0 < c < b1)}); faces(k, [order([at(a0, p), at(a0, q), at(a1, q), at(a1, p)]) for p, q in zip(cuts, cuts[1:])], SHINGLE, 'shingle', 1.1)
        for a0, a1 in ((-D / 2, -D / 2 + .5), (D / 2 - .5, D / 2)): sheet(a0, a1, 0, L)                                # shingles only where they show: along the gables and in the gaps
        for g in holes: A, B = zip(*g); sheet(max(min(A) - .15, -D / 2 + .5), min(max(A) + .15, D / 2 - .5), max(min(B) - .15, 0), min(max(B) + .15, L))
        blanket(k, surf, outline(L), t, holes, seed=seed + s); foot = float(s_[-2]); faces(k, [order([at(-D / 2, L, -.10), at(-D / 2, foot, -.10), at(D / 2, foot, -.10), at(D / 2, L, -.10)])], TAR, 'boards', 1.2)
        faces(k, [order([at(-D / 2, L, -.10), at(D / 2, L, -.10), at(D / 2, L, .02), at(-D / 2, L, .02)])], trim, 'wood', 1.5)
        for q in (1, -1):                              # dark boards along the gable, and the underside that sticks out over it
            y = q * D / 2; P = [(s * x, z - low(y)) for x, z in prof]; turn_ = lambda f: f if s * q < 0 else f[::-1]
            for (x0, z0), (x1, z1) in zip(P, P[1:]): faces(k, [turn_([(x0, y + q * .03, z0 - board), (x1, y + q * .03, z1 - board), (x1, y + q * .03, z1 + .03), (x0, y + q * .03, z0 + .03)]), turn_([(x0, y - q * .4, z0 - board + .1), (x1, y - q * .4, z1 - board + .1), (x1, y + q * .03, z1 - board), (x0, y + q * .03, z0 - board)])], trim, 'wood', 1.4)
    mantle(k, [(0, y, Z[0] - low(y) + t * .55) for y in np.linspace(-D / 2 + .06, D / 2 - .06, max(3, round(D / .8)))], t * 2.3, t * .85, seed)

def snow_edge(D, back=.14, lip=.17, wave=.07, seed=0):
    """The usual edge of snow on a roof: a little inside the gables, hanging over the eaves in slow waves."""
    def f(L):
        a = D / 2 - back; low = lambda y: L + lip + wave * math.sin(y * 1.9 + seed * 2.1) * math.sin(y * .83 + seed); n = max(4, round(2 * a / .55)); Y = [-a + .22 + (2 * a - .44) * i / n for i in range(n + 1)]
        return resample([(-a, 0), (-a, L - .12)], .8, False) + [(-a + .05, low(-a) - .10)] + [(y, low(y)) for y in Y] + [(a - .05, low(a) - .10)] + resample([(a, L - .12), (a, 0)], .8, False)
    return f

def skirt(k, prof, sides=4, until=None, col=SHINGLE):
    """A shingled roof around a tower. prof: (half width, z) from the top down. until: how far down it shows before the snow begins."""
    c = math.tan(math.pi / sides); P = [prof[0]]; d = 0
    for a, b in zip(prof, prof[1:]):
        if until is not None and d >= until: break
        P.append(b); d += math.dist(a, b)
    for i in range(sides):
        with k.at(rz=360 / sides * i): k.mesh([(s * r * c, -r, z) for r, z in P for s in (-1, 1)], [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(len(P) - 1)], col=col, m='shingle', keep=True, smooth=30)

def eaves(k, r, inner, z, sides=4, col=TAR, up=.10):
    """The dark underside and the edge of a tower roof."""
    c = math.tan(math.pi / sides)
    for i in range(sides):
        with k.at(rz=360 / sides * i): faces(k, [[(-inner * c, -inner, z + .04), (inner * c, -inner, z + .04), (r * c, -r, z), (-r * c, -r, z)], [(-r * c, -r, z), (r * c, -r, z), (r * c, -r, z + up), (-r * c, -r, z + up)]], col, 'boards', 1.2)

def hood(k, prof, start, sides=4, t=.17, lip=.12, wave=.10, n=5, seed=0):
    """Snow all around a tower roof. prof: (half width, z) from the top down, start: how far down it begins, in slow waves."""
    c = math.tan(math.pi / sides); s_ = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(prof, prof[1:])])]; L = float(s_[-1]); R, Z = np.array(prof).T; m = max(1, round((L - start) / .6)); rows = [(e, h, 0) for e, h in ((0, -.02), (-.02, .42), (.06, .84), (.18, 1.))] + [(None, 1., i / m) for i in range(1, m + 1)] + [(None, .95, 1 + lip * .7), (None, .45, 1 + lip), (None, -.05, 1 + lip * .8)]; V, N = [], sides * n
    for e, h, f in rows:
        for i in range(sides):
            for j in range(n):
                a = 2 * j / n - 1; w = start + wave * math.sin((i + j / n) * 2.6 + seed) * math.sin((i + j / n) * 1.57 + seed * 1.7); d = w + e if e is not None else (w + .18 + (L - w - .18) * f if f <= 1 else L + f - 1)
                u = min(max(d, 0), L); r, z = np.interp(u, s_, R), np.interp(u, s_, Z); g = min(int(np.searchsorted(s_, u, 'right')) - 1, len(prof) - 2); D_ = np.array((R[g + 1] - R[g], Z[g + 1] - Z[g])); D_ /= np.hypot(*D_); over = d - u; r += D_[0] * over - D_[1] * h * t; z += D_[1] * over + D_[0] * h * t - 1.5 * over * over; p = Vector((a * r * c, -r, z)); p.rotate(Euler((0, 0, math.tau * i / sides))); V.append(tuple(p))
    k.mesh(V, [(q * N + i, (q + 1) * N + i, (q + 1) * N + (i + 1) % N, q * N + (i + 1) % N) for q in range(len(rows) - 1) for i in range(N)], col='snow', m='snow', keep=True, smooth=80)


# ---------- small things of iron, wood and light ----------
def pole(k, P, r=.03, col='iron', m='metal', n=4, **kw):
    """Straight pieces from point to point, so that each of them is painted along its own length."""
    for a, b in zip(P, P[1:]): k.tube([a, b], r, col=col, m=m, n=n, round=False, **kw)

def candle_lamp(k, at=(0, 0, 0), s=1., r=4.6, p=.62, color='candle', col='iron', snow=True, halo=.7):
    """A square iron lantern with a candle, standing or hanging. Its foot is at `at`."""
    with k.at(*at, k=s):
        block(k, .25, .25, .05, col=col, m='metal'); block(k, .16, .16, .23, (0, 0, .05), col=color, m='led', hide='tu', glow=.95); k.cyl(.20, .13, (0, 0, .28), (0, 0, 45), col, r2=.05, n=4, b=0, m='metal')
        for x, y in ((1, 1), (1, -1), (-1, 1), (-1, -1)): block(k, .04, .04, .23, (x * .095, y * .095, .05), col=col, m='metal', hide='tu')
        if snow: cap(k, .28, .28, .09, (0, 0, .36), round=True)
        if p: k.lamp(0, 0, .17, r, color, p, .06, halo)

def bracket_lamp(k, at, rz=0, r=6, p=.8, s=1.):
    """An iron lantern on a wall that faces -y."""
    with k.at(*at, rz=rz): pole(k, [(0, 0, .34), (0, -.24, .42), (0, -.38, .32)], .022); candle_lamp(k, (0, -.38, -.12), s, r, p, 'lamp')

def candle(k, at, h=.20, r=.05, col='white'):
    """A candle in a cup, burning."""
    with k.at(*at): k.cyl(r, h, col=col, m='glass', n=6, b=0, glow=.35); k.lathe([(r * .5, h), (r * .62, h + .05), (0, h + .15)], col='candle', m='led', n=5, glow=1)

def iron_cross(k, h=1., at=(0, 0, 0), rz=0, r=.03, wheel=True, col='iron', snow=True):
    """A wrought iron cross with a ring, as they stand in old Finnish churchyards."""
    with k.at(*at, rz=rz):
        c, a = h * .70, h * .29; pole(k, [(0, 0, -.1), (0, 0, h)], r, col); pole(k, [(-a, 0, c), (a, 0, c)], r, col)
        if wheel: k.tube([(h * .17 * math.cos(t), 0, c + h * .17 * math.sin(t)) for t in (i * math.tau / 8 for i in range(8))], r * .7, col=col, m='metal', n=4, closed=True, round=False)
        if snow: mantle(k, [(-a, 0, c + r * .8), (a, 0, c + r * .8)], .10, .07)

def oak_door(k, w, h, y=.42, col=OAK, round=True):
    """Two leaves of old oak with long iron hinges."""
    k.mesh([(x, y, z) for x, z in (arch(w, h, 0, 0, 10) if round else rect(w, h))], [tuple(range(13 if round else 4))], col=col, m='boards', keep=True, smooth=0); block(k, .05, .04, h - .06, (0, y - .02, 0), col='#3a2015', m='wood', hide='tub')
    for s in (1, -1): [block(k, w * .40, .03, .07, (s * w * .27, y - .015, z), col='iron', m='metal', hide='bu') for z in (h * .16, h * .56)]; k.tube([(s * .10 + .05 * math.cos(a), y - .05, h * .42 + .05 * math.sin(a)) for a in (i * math.tau / 6 for i in range(6))], .014, col='iron', m='metal', n=3, closed=True, round=False)

def lit(k, w, h, x=0, z=0, y=.34, bars=(1, 3), seed=None, spill=1.):
    """Old leaded glass at the back of a window niche."""
    k.window(x, z, w, h, y, 'church', .97, seed, spill)
    for i in range(1, bars[0] + 1): block(k, .05, .04, h, (x - w / 2 + w * i / (bars[0] + 1), y - .03, z), col='iron', m='metal', hide='tub')
    for i in range(1, bars[1] + 1): block(k, w, .04, .045, (x, y - .034, z + h * i / (bars[1] + 1)), col='iron', m='metal', hide='lrub')


# ================================================================ the cathedral ================================================================
HILL = 8.1                                             # height of the churchyard
AT, TURN = (-29.8, 19.6), -10                          # the nave: its great gable looks down the lane and across the river
W, D, H, RISE = 6.2, 9.0, 3.1, 5.59                    # width, length, height of the walls, height of the gable
TOWER = (-24.42, 14.32)

def plinth(k, L, h=.42, below=.9, out=.09, door=0):
    """The foot of a wall: rough granite that keeps the white wall apart from the white ground. door: width that stays free in the middle."""
    for x0, x1 in ((-L / 2, -door / 2), (door / 2, L / 2)) if door else ((-L / 2, L / 2),): faces(k, [[(x0, -out, -below), (x1, -out, -below), (x1, -out, h), (x0, -out, h)], [(x0, -out, h), (x1, -out, h), (x1, 0, h + .05), (x0, 0, h + .05)]], ROCK, 'stone', .8)

def buttress(k, w=.66, h=2.65, out=.80, foot=.9):
    """A stepped support that leans on a wall at y = 0, with snow on its two slopes."""
    side = [(0, -foot), (out, -foot), (out, h * .50), (out * .58, h * .66), (out * .58, h * .80), (0, h)]; profile(k, side, w, LIME, 'plaster', (0, 5), .8)
    for (a, b), (c, d), t in ((side[2], side[3], .15), (side[4], side[5], .17)):
        with k.at(0, -(a + c) / 2, (b + d) / 2, rx=math.degrees(math.atan2(d - b, a - c))): cap(k, w + .06, math.dist((a, b), (c, d)) + .08, t)

def great_gable(k, front=True):
    """The patterned gable: a band with teeth, five blind arches that climb with the roof, a cross between two rosettes."""
    slope = RISE / (W / 2); half = lambda z: W / 2 - (z - H) / slope; holes, red = [], []
    for i, h in enumerate((.74, 1.14, 1.42, 1.14, .74)):
        a = arch(.54, h, (i - 2) * .92, H + .42, 6); window_ = i == 2 and front; holes.append((a, .32 if window_ else .15, None if window_ else LIME)); red += follow(crown(a))
        if window_: lit(k, .54, h, 0, H + .42, .32, (1, 4), .2, 1.4)
    c = cross(1.80, 1.24, .34, 0, H + 2.42); holes.append((c, .15, LIME)); red += follow(c, closed=True)
    for s in (1, -1):
        o = circle(.30, s * .98, H + 2.62, 10); holes.append((o, .14, LIME)); red += follow(o, .01, .30, .13, .02, True); rake = [(s * (half(H + .1) - .17), H + .1), (s * .12, H + RISE - .36)]; red += follow(rake if s > 0 else rake[::-1], -.06, .34, .12)
        with k.at(0, .13): bricks(k, [(s * .98, H + 2.62, a, .46, .11) for a in (0, 60, 120)], 3)
    o = circle(.16, 0, H + 4.66, 8); holes.append((o, .16, '#5b4a55')); red += follow(o, .01, .22, .10, .02, True)
    band(k, -half(H + .1) + .30, half(H + .1) - .30, H + .26, 1, front); band(k, -half(H + 2.2) + .34, half(H + 2.2) - .34, H + 2.26, 2, False)
    if front:
        a = arch(1.34, 2.14, 0, 0, 10); holes.append((a, .50, None)); red += follow(crown(a)[1:], .02, .30, .115, .025, radial=True)
        for s in (1, -1): a = arch(.62, 1.44, s * 1.90, .92, 8); holes.append((a, .36, None)); lit(k, .62, 1.44, s * 1.90, .92, .35, seed=.3 + .1 * s, spill=1.2); red += follow(crown(a)[1:], .02, .27, .10, .025, radial=True); cap(k, .60, .34, .10, (s * 1.90, .17, .91))
    else: a = arch(.92, 2.1, 0, .72, 8); holes.append((a, .40, None)); lit(k, .92, 2.1, 0, .72, .39, (2, 5), .3); red += follow(crown(a)[1:], .02, .28, .11, .025, radial=True)
    foot = [(-W / 2, -.9), (W / 2, -.9)] if front else [(-W / 2, -.6), (0, -1.3), (W / 4, -3.0), (W / 2, -5.6)]         # in the north the hill falls away under the gable, there the white wall goes down into the snow
    wall(k, [*foot, (W / 2, H), (0, H + RISE), (-W / 2, H)], holes); bricks(k, red, 5)
    if front: plinth(k, W, door=1.5)

def portal(k):
    """The doors under the great gable: straight leaves, a beam, and a half round window with spokes."""
    oak_door(k, 1.34, 1.46, .44, round=False); block(k, 1.34, .14, .13, (0, .42, 1.42), col=TAR, m='wood', hide='lru'); k.window(0, 1.54, 1.34, .62, .48, 'church', .97, .3, 1.4)
    for a in (45, 90, 135): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); pole(k, [(.08 * c, .45, 1.55 + .08 * s), (.64 * c, .45, 1.55 + .58 * s)], .022, TAR, 'wood')

def long_wall(k, windows, supports, deep=.9):
    """One long side of the nave. windows, supports: where they stand along it. deep: how far its left end goes down, where the hill falls away."""
    holes, red = [], []
    for i, x in enumerate(windows): a = arch(.70, 1.58, x, .86, 8); holes.append((a, .40, None)); lit(k, .70, 1.58, x, .86, .39, (1, 3), .2 + .2 * i, 1.2); red += follow(crown(a)[1:], .02, .28, .105, .025, radial=True); cap(k, .68, .36, .10, (x, .18, .85))
    wall(k, [(-D / 2, -deep), (-D / 2 + .8, -deep), (-D / 2 + .8, -.9), (D / 2, -.9), (D / 2, H + .15), (-D / 2, H + .15)] if deep > .9 else rect(D, H + 1.05, 0, -.9), holes); bricks(k, red, 7); plinth(k, D)
    for x in supports:
        with k.at(x): buttress(k, foot=deep if x == supports[0] else .9)

def nave(k):
    with k.at(*AT, HILL, TURN):
        with k.at(0, -D / 2): great_gable(k); portal(k)
        with k.at(0, D / 2, rz=180): great_gable(k, False)
        with k.at(W / 2, 0, rz=90): long_wall(k, (-3.05, -.85, 3.35), (-4.12, -1.95, 4.12))
        with k.at(-W / 2, 0, rz=-90): long_wall(k, (3.05, .55), (-4.12, 1.80, 4.12), 5.6)
        for s in (1, -1):
            with k.at(s * (W / 2 - .36), -D / 2): buttress(k, .62, 2.5, .64)
        top = H + RISE + .17; crack = soft([(-3.3, 1.95), (-1.2, 2.5), (1.0, 2.35), (2.9, 1.75), (3.5, 1.35), (1.4, 1.95), (-.9, 2.1), (-2.6, 1.7)], 3); other = soft([(-3.4, 2.9), (-1.7, 3.3), (.2, 3.0), (1.3, 2.5), (-.1, 2.62), (-1.8, 2.85)], 3)
        saddle(k, [(0, top), (2.72, top - 4.90), (3.16, 3.36), (3.66, 2.95)], D + .56, snow_edge(D + .56, .17, .18, .08, 3), ((crack,), (other,)), .25, .10, seed=4)
        iron_cross(k, 1.15, (0, -D / 2 - .1, top), r=.045, col=GOLD, snow=False)
        with k.at(0, D / 2 + .1, top): pole(k, [(0, 0, 0), (0, 0, .80)], .03); weathercock(k, .85)
        for x, y, z, p in ((-2.2, -3.1, .5, 1.5), (2.2, -3.1, .5, 1.5), (0, -3.4, 3.4, 2.1), (0, -3.0, 6.2, 1.7), (0, -2.3, 8.3, .8)): k.lamp(x, y - D / 2, z, 9, 'lamp', p, .05, 0)                   # floodlights, so that the gable glows against the night
        k.solid(0, 0, W + .8, D + .8); porch(k); sacristy(k)

def weathercock(k, z):
    P = [(-.30, .10), (-.10, -.02), (.12, .04), (.20, .17), (.27, .18), (.19, .33), (.09, .20), (-.08, .14), (-.17, .26), (-.36, .28)]
    with k.at(0, 0, z, rz=25, k=1.5): k.slab(P, .03, col=GOLD, m='metal', b=0, gloss=.6)

def porch(k):
    w, d, h, rise = 2.4, 1.65, 1.78, 1.92
    with k.at(W / 2, 1.05, 0, 90):
        with k.at(0, -d):
            a, c = arch(1.22, 1.74, 0, 0, 10), cross(.78, .58, .18, 0, h + .40); holes = [(a, .34, None), (c, .10, LIME)]; red = follow(crown(a)[1:], .02, .28, .11, .025, radial=True) + follow(c, .01, .24, .09, .02, True)
            for s in (1, -1): rake = [(s * (w / 2 - .12), h + .10), (s * .10, h + rise - .26)]; red += follow(rake if s > 0 else rake[::-1], -.05, .30, .10)
            wall(k, [(-w / 2, -.9), (w / 2, -.9), (w / 2, h), (0, h + rise), (-w / 2, h)], holes, .6); bricks(k, red, 21); plinth(k, w, .34, door=1.5)
        for s in (1, -1):
            with k.at(s * w / 2, -d / 2, rz=90 * s): wall(k, rect(d, h + 1., 0, -.9)); plinth(k, d, .34)
            faces(k, [[(s * (w / 2 - .30), -d + .3, 0), (s * (w / 2 - .30), 0, 0), (s * (w / 2 - .30), 0, h), (s * (w / 2 - .30), -d + .3, h)][::s]], LIME, 'plaster', .6)
        block(k, w - .2, d + .5, .18, (0, -d / 2 - .2, -.12), col=ROCK, m='stone', sub=.7); oak_door(k, 1.16, 1.85, -.03); edge = snow_edge(d + .34, .10, .13, .04, 5)
        with k.at(0, -d / 2 - .06): saddle(k, [(0, h + rise + .12), (.95, h + rise + .12 - .95 * 1.62), (1.30, 1.80), (1.60, 1.62)], d + .34, edge, t=.19, board=.20, seed=6)
        candle_lamp(k, (0, -d + .16, 1.10), .95, 5.5, 1.2, 'lamp', snow=False)

def sacristy(k):
    """The low lean-to on the west side, with a warm window, a red door and a smoking chimney. Its north corner stands on the slope, so its walls go down deeper there."""
    w, d = 2.7, 1.7; rise, run = 1.0, 2.06
    with k.at(-W / 2, 2.55, 0, -90):
        with k.at(0, -d): a = arch(.56, .92, -.35, .52, 6); wall(k, [(-w / 2, -5.6), (-.65, -3.2), (.1, -1.2), (w / 2, -.9), (w / 2, 1.6), (-w / 2, 1.6)], [(a, .30, None)], .7); lit(k, .56, .92, -.35, .52, .29, (1, 1), .4); cap(k, .54, .28, .09, (-.35, .14, .51))
        for s in (1, -1):
            with k.at(s * w / 2, -d / 2, rz=90 * s): wall(k, [(-d / 2, -.9), (d / 2, -.9), (d / 2, 2.62), (-d / 2, 1.62)] if s > 0 else [(-d / 2, -3.2), (d / 2, -5.8), (d / 2, 1.62), (-d / 2, 2.62)], [(arch(.70, 1.45, 0, 0, 8), .20, None)] if s > 0 else [], .8)
        with k.at(w / 2, -d / 2, rz=90): oak_door(k, .70, 1.45, .19, '#8b2f22'); block(k, .9, .5, .15, (0, -.24, -.13), col=ROCK, m='stone')
        n = np.array((-rise, d)) / math.hypot(rise, d); surf = lambda a, b: ((a, -b * d / math.hypot(rise, d), 2.72 - b * rise / math.hypot(rise, d) - (1.6 * (b - run) ** 2 if b > run else 0)), (0, n[0], n[1])); x = w / 2 + .2
        faces(k, [[surf(-x, run)[0], surf(x, run)[0], tuple(np.array(surf(x, run)[0]) + (0, .02, -.14)), tuple(np.array(surf(-x, run)[0]) + (0, .02, -.14))][::-1]], TAR, 'wood', 1.2)
        for s in (1, -1): p, q = (np.array(surf(s * x, b)[0]) for b in (0, run)); e = np.array((0, 0, -.22)); faces(k, [[tuple(p + e), tuple(q + e), tuple(q), tuple(p)][::-s]], TAR, 'wood', 1.2)
        blanket(k, surf, [(-x + .10, 0), (-x + .10, 1.0), (-x + .12, run), (-x + .4, run + .12), (-.3, run + .16), (.6, run + .10), (x - .4, run + .14), (x - .12, run), (x - .10, 1.0), (x - .10, 0)], .21, seed=8); chimney(k, .82, -.42, 2.2, 1.35, .48, smoke='smoke', snow=.16)


# ---------- the bell tower ----------
def bell_tower(k):
    foot, top, zb, hs = 1.56, 1.36, -2.0, 3.80; lean = math.degrees(math.atan((foot - top) / (hs - zb)))
    with k.at(*TOWER, HILL, -7):
        for i, kind in enumerate(('window', 'door', 'plain', 'window')):
            with k.at(rz=90 * i), k.at(0, -foot, zb, rx=-lean):
                holes, red = [], []
                if kind == 'door':
                    a, c = arch(.94, 1.70, 0, -zb - .30, 8), cross(1.08, .80, .24, 0, -zb + 1.86); holes += [(a, .34, None), (c, .12, LIME)]; red += follow(crown(a)[1:], .02, .27, .105, .025, radial=True) + follow(c, .01, .27, .10, .025, True)
                    with k.at(0, 0, -zb - .30): oak_door(k, .94, 1.70, .33, '#8b2f22'); block(k, 1.35, .60, .30, (0, -.28, -.31), col=ROCK, m='stone'); cap(k, .42, .54, .10, (-.45, -.28, -.02)); bracket_lamp(k, (.86, 0, 1.35), r=7, p=1.0)
                if kind == 'window': a = arch(.40, 1.0, 0, -zb + 2.20, 6); holes.append((a, .34, None)); lit(k, .40, 1.0, 0, -zb + 2.20, .33, (0, 3), .4, 1.6); red += follow(crown(a)[1:], .02, .25, .10, .025, radial=True); cap(k, .38, .30, .08, (0, .15, -zb + 2.19))
                wall(k, [(-foot, 0), (foot, 0), (top, hs - zb), (-top, hs - zb)], holes); bricks(k, red, 41 + i); band(k, -top + .06, top - .06, hs - zb - .10, 44 + i); quoins(k, foot, top, hs - zb, i)
        lower, upper = [(1.24, hs + .66), (1.46, hs + .22), (1.80, hs - .04)], [(.50, 8.40), (.57, 7.98), (.78, 7.48), (1.13, 7.02), (1.52, 6.72), (1.92, 6.54)]
        skirt(k, lower, until=.3); hood(k, lower, .12, t=.17, lip=.12, wave=.05, seed=2); eaves(k, 1.80, 1.36, hs - .13); belfry(k, hs + .50); skirt(k, upper, until=1.5); hood(k, upper, 1.05, t=.21, lip=.15, wave=.22, seed=5); eaves(k, 1.92, 1.22, 6.44)
        # the lantern: a warm light behind eight posts
        k.cyl(.52, .10, (0, 0, 8.32), (0, 0, 22.5), TAR, n=8, b=0, m='wood'); k.cyl(.36, .86, (0, 0, 8.42), (0, 0, 22.5), 'lamp', n=8, b=0, m='led', glow=.9); [block(k, .10, .10, .90, (.43 * math.cos(a), .43 * math.sin(a), 8.40), (0, 0, math.degrees(a)), TAR, 'wood', hide='tul') for a in (math.radians(22.5 + 45 * i) for i in range(8))]
        k.lamp(0, 0, 8.85, 5, p=.7, size=.2, halo=1.4); spire = [(.04, 11.55), (.10, 10.80), (.20, 10.12), (.36, 9.64), (.58, 9.34), (.76, 9.24)]; skirt(k, spire, 8); hood(k, spire, 2.12, 8, .10, .08, .0, 1); eaves(k, .76, .40, 9.17, 8, up=.08)
        k.ball(.15, (0, 0, 11.74), col=GOLD, m='metal', n=1, gloss=.6); iron_cross(k, .95, (0, 0, 11.85), r=.036, col=GOLD, wheel=False, snow=False); k.solid(0, 0, 3.2, 3.2)
        for x, y, z, p in ((-1.0, -4.2, 1.2, .9), (.4, -4.2, 3.0, .8), (-4.0, .4, 2.2, .9)): k.lamp(x, y, z, 7.5, 'lamp', p, .05, 0)

def quoins(k, foot, top, h, turn):
    """Big gray corner stones, long and short in turn."""
    q = random.Random(turn); n = 15; Q = []
    for i in range(n):
        z0, z1 = h * i / n + .02, h * (i + 1) / n - .02
        if z1 > h - .42: continue
        for s in (1, -1): w = (.56 if (i + (s > 0)) % 2 else .32) * q.uniform(.88, 1.1); x0, x1 = (s * ((foot + (top - foot) * z / h) + .03) for z in (z0, z1)); Q.append([(x0 - s * w, -.03, z0), (x0, -.03, z0), (x1, -.03, z1), (x1 - s * w, -.03, z1)][::s])
    faces(k, Q, [q.choice(('#ab9a90', '#9b8a86', '#b9a898')) for _ in Q], 'stone')

def belfry(k, z0):
    """The dark timber room where the bell hangs. Its arches are open, the bell is lit from below."""
    r, h = 1.22, 2.32; opening = [arch(.76, 1.26, s * .47, .66, 6) for s in (1, -1)]
    for i in range(4):
        with k.at(rz=90 * i), k.at(0, -r, z0):
            wall(k, rect(2 * r, h), [(o, .08, None) for o in opening], .8, TAR, 'boards')
            with k.at(0, .09, rz=180): wall(k, rect(2 * r - .2, h - .4, 0, .4), [([(-x, z) for x, z in o][::-1], 0, None) for o in opening], .8, '#a8703f', 'boards')
            for o in opening: k.tube([(x, -.03, z) for x, z in crown(o)], .045, col=OAK, m='wood', n=4, round=False)
            block(k, 2 * r + .26, .16, .17, (0, -.05, .48), col=OAK, m='wood', hide='b', sub=1.3); mantle(k, [(-r - .1, -.06, .64), (r + .1, -.06, .64)], .17, .09, i); block(k, 2 * r + .30, .17, .18, (0, -.05, h - .12), col=OAK, m='wood', hide='bt', sub=1.3); block(k, .20, .20, h, (r - .03, .03, 0), col=OAK, m='wood', hide='tubl', sub=1.2)
            for s in (-.72, 0, .72): faces(k, [[(s - .06, -.06, h - .62), (s + .06, -.06, h - .62), (s + .06, -.52, h - .06), (s - .06, -.52, h - .06)]], OAK, 'wood')                        # braces under the eaves
    block(k, 2 * r - .1, 2 * r - .1, .08, (0, 0, z0 + .42), col='plank', m='boards', hide='uflrb', sub=.8); axle = z0 + 1.98
    for s in (1, -1): [block(k, .12, .12, 1.62, (s * .66, t * .30, z0 + .48), (t * 11, 0, 0), OAK, 'wood', hide='tu') for t in (1, -1)]; block(k, .14, .56, .14, (s * .66, 0, axle - .12), col=OAK, m='wood')
    k.lamp(0, -.1, z0 + .74, 5.5, p=2.4, size=.16, halo=1.); k.lamp(0, .3, z0 + 1.95, 3.6, p=.9, size=.12, halo=0); at, turn = k.point(0, 0, axle), math.degrees(math.atan2(*k.direction(1, 0)[1::-1]))
    with k.node('bell', at, (0, 0, turn)):
        block(k, 1.42, .17, .19, (0, 0, -.04), col=OAK, m='wood', hide=''); block(k, .54, .14, .22, (0, 0, .15), col=OAK, m='wood')
        k.lathe([(0, -.16), (.12, -.17), (.215, -.26), (.25, -.50), (.31, -.70), (.42, -.86), (.40, -.90), (.30, -.80), (.21, -.50), (0, -.36)], col='#c08a3c', m='metal', n=12, gloss=.55); pole(k, [(0, 0, -.4), (0, .03, -.88)], .025); k.ball(.07, (0, .03, -.90), col='iron', n=1, m='metal')


# ---------- the churchyard ----------
SOUTH, WEST = 13.5, -35.9                              # the edges of the hill that carry a wall

def yard_wall(k, P, h=.74, th=.50, z=ground, snow=.27, seed=0, solid=True):
    """A low dry stone wall through points on the ground, under a roll of snow."""
    P = resample(P, 1.5, False)
    for side in (1, -1):
        E = grow(P, side * th / 2, False); Q = [[(*a, z(*a) - .35), (*b, z(*b) - .35), (*b, z(*b) + h), (*a, z(*a) + h)][::side] for a, b in zip(E, E[1:])]; faces(k, Q, ROCK, 'stone', .9)
    for a, b, s in ((P[0], P[1], 1), (P[-1], P[-2], -1)): e = [grow([P[0], P[1]] if s > 0 else [P[-2], P[-1]], t * th / 2, False)[0 if s > 0 else 1] for t in (1, -1)]; faces(k, [[(*e[1], z(*a) - .3), (*e[0], z(*a) - .3), (*e[0], z(*a) + h), (*e[1], z(*a) + h)][::s]], ROCK, 'stone')
    mantle(k, [(*p, z(*p) + h - .03) for p in P], th * 1.12, snow, seed)
    for a, b in zip(P, P[1:]) if solid else ():
        with k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))): k.solid(0, 0, math.dist(a, b), th, h=h)

def terrace(k):
    """The granite wall that holds up the churchyard above the river lane, with stairs along its face."""
    x0, x1 = -36.1, -25.85; mid, L = (x0 + x1) / 2, x1 - x0; rim, gap = HILL + .62, (-31.05, -29.75); low = lambda x: ground(x, SOUTH - .5) - .4; X = np.linspace(x0, x1, 9)
    with k.at(0, SOUTH): wall(k, [(float(x), low(x)) for x in X] + [(x1, rim), (gap[1], rim), (gap[1], HILL), (gap[0], HILL), (gap[0], rim), (x0, rim)], cell=1.0, col=ROCK, m='stone')
    with k.at(x0, SOUTH + .9, rz=-90): wall(k, rect(1.8, rim - 4, 0, 4), cell=1., col=ROCK, m='stone')
    for a, b in ((x0, gap[0]), (gap[1], x1)):
        faces(k, [[(b, SOUTH + .5, HILL), (a, SOUTH + .5, HILL), (a, SOUTH + .5, rim), (b, SOUTH + .5, rim)]], ROCK, 'stone', 1.); mantle(k, [(a, SOUTH + .25, rim - .03), (b, SOUTH + .25, rim - .03)], .60, .28, 11 + a)
        block(k, b - a, .10, .16, ((a + b) / 2, SOUTH - .04, HILL - .04), col='#b3a196', m='stone', hide='bu', sub=1.4)                                      # a course that sticks out where the yard begins
    faces(k, [[(gap[0], SOUTH, HILL), (gap[1], SOUTH, HILL), (gap[1], SOUTH + .6, HILL), (gap[0], SOUTH + .6, HILL)]], 'snow', 'snow', .7)
    nx, ny = 11, 3; V = [(x0 + .1 + (L - .1) * i / nx, SOUTH + .45 + 2.6 * j / ny, HILL + .02 + .05 * perlin.noise(Vector((i * .7, j * .7, 2))) - (.3 if j == ny or i in (0, nx) else 0)) for i in range(nx + 1) for j in range(ny + 1)]
    k.mesh(V, [(i * (ny + 1) + j, (i + 1) * (ny + 1) + j, (i + 1) * (ny + 1) + j + 1, i * (ny + 1) + j + 1) for i in range(nx) for j in range(ny)], col='snow', m='snow', keep=True, smooth=80); k.solid(mid, SOUTH + .1, L, .6, h=5)
    # the stairs: from the lane at the foot of the tower up to the doors under the gable
    n, run, rise, sx, w = 11, .365, .188, -26.35, 1.0; sz = HILL - n * rise; y = SOUTH - w
    with k.at(0, y): wall(k, [(sx - n * run, ground(sx - n * run, y) - .4), (sx, ground(sx, y) - .4), (sx, sz + .02), (sx - n * run, HILL - .02)], cell=1., col=ROCK, m='stone')
    faces(k, [[(sx - n * run, SOUTH, 5), (sx - n * run, y, 5), (sx - n * run, y, HILL), (sx - n * run, SOUTH, HILL)]], ROCK, 'stone', 1.)
    for i in range(n): x, z = sx - (i + .5) * run, sz + (i + 1) * rise; block(k, run + .02, w + .10, rise + .04, (x, SOUTH - w / 2 - .02, z - rise - .04), col='#cbbbaa', m='stone', hide='ubl'); i % 3 and cap(k, run - .02, .42, .09, (x, SOUTH - .22, z - .01))
    P = [(sx - .1 - run * i, y + .06, sz + rise * (i + 1)) for i in (0, 5, 10.5)]; rail = [(x, y, z + .90) for x, y, z in P]; pole(k, rail, .035); mantle(k, [(x, y, z + .02) for x, y, z in rail], .11, .07, 3); [pole(k, [p, r], .03) for p, r in zip(P, rail)]
    k.solid(sx - n * run / 2, SOUTH - w / 2, n * run, w, h=3); bracket_lamp(k, (-25.95, SOUTH, 8.2)); bracket_lamp(k, (-31.5, SOUTH, 7.6))
    with k.small(): [k.cyl(.045, l, (x, SOUTH - .07, HILL - .03), (180, 0, 0), 'ice', r2=.004, n=4, b=0, m='ice', gloss=.7) for x, l in ((-35.3, .5), (-34.9, .8), (-34.6, .45), (-34.2, .65), (-33.4, .4), (-33.1, .6))]

def snow_lantern(k, at, s=1.):
    """Snowballs piled into a little tower around a candle, as children build them before Christmas."""
    ball = capture(k, lambda: k.ball(.14, col='snow', m='snow', n=1)); T = [turned((r * math.cos(a), r * math.sin(a), .11 + j * .20)) for j, (n, r) in enumerate(((7, .28), (5, .19), (3, .10))) for a in (math.tau * (i + .5 * (j % 2)) / n for i in range(n))]
    with k.at(*at, k=s): stamp(k, ball, T); k.ball(.13, (0, 0, .22), k=(1, 1, 1.7), col='candle', m='led', n=1, glow=1); k.lamp(0, 0, .30, 3.6, 'candle', .65, .10, .8)

def gate(k, x, y, turn):
    """The arched gate of the churchyard, with a snowy roof of its own."""
    w, h, th = 2.6, 2.42, .56; opening = arch(1.46, 2.04, 0, 0, 10)
    with k.at(x, y, ground(x, y) - .02, turn):
        for a in (0, 180):
            with k.at(rz=a), k.at(0, -th / 2): wall(k, rect(w, h + .4, 0, -.4), [(opening, th / 2, None)], .7); bricks(k, follow(crown(opening)[1:], .02, .28, .11, .025, radial=True), 62 + a); plinth(k, w, .34, .4, .06, 1.62)
        for s in (1, -1):
            with k.at(s * w / 2, 0, rz=90 * s): wall(k, rect(th, h + .4, 0, -.4))
            with k.at(s * w / 2, 0, h - .05): k.mesh([(0, -.56, 0), (0, .56, 0), (0, 0, .62)], [(0, 1, 2)[::s]], col=LIME, m='plaster', keep=True, smooth=0)
            with k.at(s * .69, th / 2 - .06, 0, rz=-s * 74 + (180 if s > 0 else 0)):                                             # wrought iron leaves, standing open toward the yard
                pole(k, [(0, 0, .14), (.68, 0, .14)], .022); pole(k, [(0, 0, 1.05), (.68, 0, 1.24)], .022); [pole(k, [(.68 * i / 4, 0, .05), (.68 * i / 4, 0, 1.14 + .19 * i / 4)], .020) for i in range(5)]
        k.solid(0, 0, w, th, h=2.5)                    # the way through it is narrower than the car, which would get stuck there with its nose
        with k.at(rz=90): saddle(k, [(0, h + .74), (.62, h + .02), (.86, h - .12)], w + .5, snow_edge(w + .5, .10, .12, .04, 2), t=.20, board=.16, seed=9)
        candle_lamp(k, (0, 0, 1.44), .95, 5.5, 1., 'lamp', snow=False)

def resting_places(k):
    """A few old iron crosses with candles in the snow in front of them. No names."""
    q = random.Random(8)
    for x, y, h, wheel, n in ((-21.7, 21.5, 1.15, True, 3), (-22.9, 22.6, 1.35, True, 2), (-21.4, 23.0, 1.05, False, 2), (-23.6, 21.2, 1.0, False, 3), (-25.1, 21.9, 1.2, True, 2)):
        with k.at(x, y, ground(x, y), 42 + q.uniform(-8, 8)):
            cap(k, .70, .52, .22, (0, 0, -.03), round=True); iron_cross(k, h, (0, .02, .08), wheel=wheel); cap(k, 1.0, 1.0, .12, (0, -.62, -.04), round=True)
            for i in range(n): candle(k, ((i - (n - 1) / 2) * .24, -.50 - q.uniform(0, .18), .06), q.uniform(.14, .22), col=('white', 'cream', '#b8402f')[(i + n) % 3])
            if n > 2 or h > 1.3: k.lamp(0, -.60, .40, 3.8, 'candle', .75, .05, .6)

def kick_sled(k, at, rz=0, col='#b5342a', snow=True):
    """A potkukelkka, the chair on runners that everybody in a Finnish town goes shopping with."""
    with k.at(*at, rz=rz):
        for s in (.20, -.20): pole(k, [(s, 1.15, .02), (s, -.50, .02), (s, -.74, .10), (s, -.78, .28)], .02, 'steel'); pole(k, [(s, -.42, .02), (s, -.30, .45)], .022, col, 'wood'); pole(k, [(s, .16, .02), (s, .12, .45), (s * 1.05, .23, 1.0)], .024, col, 'wood')
        pole(k, [(-.27, .23, 1.0), (.27, .23, 1.0)], .026, 'char', 'wood'); block(k, .46, .46, .04, (0, -.10, .44), col='pine', m='wood'); block(k, .42, .03, .22, (0, .14, .58), (-8, 0, 0), 'pine', 'wood')
        if snow: cap(k, .42, .42, .09, (0, -.12, .47))

def wooden_stair(k):
    """Climbs from the quay to the churchyard in two flights on posts, with a lantern at every turn."""
    rail = lambda P, seed: (pole(k, P, .04, 'driftwood', 'wood'), mantle(k, [(x, y, z + .03) for x, y, z in P], .12, .08, seed))
    def flight(a, b, seed):
        (x0, y0, z0), (x1, y1, z1) = a, b; run = math.hypot(x1 - x0, y1 - y0); n = round((z1 - z0) / .20); slope = math.degrees(math.atan2(z1 - z0, run))
        with k.at(x0, y0, z0, math.degrees(math.atan2(y1 - y0, x1 - x0)) - 90):
            for i in range(n): y, z = run * (i + .5) / n, (z1 - z0) * (i + 1) / n; block(k, .92, run / n + .04, .06, (0, y, z - .06), col='plank', m='wood'); i % 2 and cap(k, .42, run / n - .02, .07, ((-1) ** (i // 2) * .22, y, z - .01))
            for s in (1, -1):
                block(k, .08, math.hypot(run, z1 - z0) + .2, .24, (s * .46, run / 2, (z1 - z0) / 2 - .10), (slope, 0, 0), 'driftwood', 'wood', mid=True, sub=1.6); rail([(s * .48, .05, .94), (s * .48, run - .05, z1 - z0 + .94)], seed + s)
                for i in range(3): y = .08 + (run - .16) * i / 2; z = (z1 - z0) * y / run; X, Y, Z = k.point(s * .48, y, z); deep = min(Z - ground(X, Y) + .4, 5.5) if s < 0 or seed == 1 else .5; block(k, .11, .11, deep + .94, (s * .48, y, z - deep), col='driftwood', m='wood', hide='tu', sub=1.6)
    flight((-38.9, 12.6, 1.8), (-38.6, 17.4, 4.9), 1); flight((-37.4, 17.4, 4.9), (-36.8, 13.6, 8.1), 2); block(k, 2.2, 1.25, .10, (-38.1, 18.03, 4.80), col='plank', m='boards', hide='', sub=1.)
    cap(k, 1.5, .8, .13, (-38.0, 18.15, 4.89)); rail([(-39.15, 17.45, 5.84), (-39.15, 18.6, 5.84), (-37.05, 18.6, 5.84), (-37.05, 17.45, 5.84)], 5); block(k, .95, .80, .06, (-36.35, 14.0, 8.06), col='plank', m='wood')
    for x, y in ((-39.15, 17.5), (-39.15, 18.6), (-37.05, 18.6)): z = ground(x, y) - .3; block(k, .13, .13, 5.97 - z, (x, y, z), col='driftwood', m='wood', hide='tu', sub=1.6)
    for x, y, z in ((-39.36, 12.68, 2.74), (-39.15, 18.6, 5.97), (-37.28, 15.6, 7.34)): candle_lamp(k, (x, y, z), 1.05, 5.5, .8)

def shovel(k, at, rz=0):
    """A snow pusher, left standing in the heap."""
    with k.at(*at, rz=rz, rx=-14): block(k, .56, .05, .38, (0, 0, -.12), (8, 0, 0), '#2f6d9c', 'metal'); pole(k, [(0, 0, .2), (0, 0, 1.25)], .024, 'pine', 'wood'); pole(k, [(-.12, 0, 1.25), (.12, 0, 1.25)], .024, 'char', 'wood')

def churchyard(k):
    terrace(k); wooden_stair(k); hill = lambda x, y: min(HILL, max(ground(x, y), HILL - 1.2))
    yard_wall(k, [(WEST, 15.0), (WEST, 21.6), (-34.9, 22.8), (-33.2, 23.4)], z=hill, seed=13); yard_wall(k, [(-22.5, 15.75), (-22.15, 17.55)], seed=14); yard_wall(k, [(-20.75, 19.85), (-20.1, 21.7), (-20.5, 23.5), (-22.2, 24.35), (-24.9, 24.35)], z=hill, seed=15)
    gate(k, -21.45, 18.7, 55); resting_places(k); snow_lantern(k, (-22.15, 20.45, ground(-22.15, 20.45))); snow_lantern(k, (-31.95, 14.65, HILL + .02))
    for P, seed in (((-22.6, 18.1), (-23.6, 18.75), (-24.7, 18.95)), 3), (((-21.75, 20.0), (-23.2, 20.55), (-24.6, 20.75)), 4): mantle(k, [(x, y, ground(x, y) - .02) for x, y in P], .62, .30, seed)           # shovelled snow beside the path
    kick_sled(k, (-21.9, 16.7, ground(-21.9, 16.7) + .02), 205); heap(k, -22.9, 17.2, .62, .42, 4); shovel(k, (-22.75, 17.15, ground(-22.9, 17.2) + .15), 20); k.spot('tree_bare', -24.3, 22.4, HILL); k.spot('bell', *TOWER, HILL + 5)


if __name__ == '__main__': k = Kit('church'); nave(k); bell_tower(k); churchyard(k); peel(k, ground); k.save()
