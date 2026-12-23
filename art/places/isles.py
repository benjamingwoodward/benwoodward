"""The archipelago: islets and skerries around the island, so that every bend of the road has a horizon.

    python places/isles.py          writes build/isles.npz

All of them are backs of granite that the ice slid over from the north-west: a long gentle side, a broken end in the south-east.
From the road one sees them low over the water, so what counts is the outline. At the end of the visit one sees them from high above, all around the island:
there the near ones show a dark wet edge with foam, pale bare granite, and a cap of grass and heather or of snow.
Near ones carry trees as spots, far ones a dark crown.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0] + '/places')
from stone import *

k = Kit('isles')
ROSE, GRAY = [lin(c) for c in ('#c9a493', '#b7948a', '#d8bba6', '#a58a88')], [lin(c) for c in ('#9a94a6', '#b3a3a6', '#86839a', '#a59aa3')]
GREEN = dict(spring=('#8fae55', '#a8b85a'), summer=('#9aa04c', '#b7a850'), autumn=('#b9803a', '#9c5a35'), winter=('#eef3fb', '#eef3fb'))
SPRUCE = ('#27443f', '#2f5148', '#20393c', '#365a4a')


# ---------- an islet close by ----------
PALE = dict(spring=('#d9c0ae', '#cdb3a4', '#e3cfbc', '#c4aca6'), summer=('#d6bfa8', '#c9b09c', '#e0ccb4', '#bfa89c'), autumn=('#cbb5ac', '#bca5a2', '#d6c2b4', '#b09ea2'), winter=('#c3bac6', '#b2a9bb', '#d0c6cc', '#a59db2'))
CAP = dict(spring=('#8fae55', '#a8b85a', '#7f9e4e', '#8d7382'), summer=('#9aa04c', '#b7a850', '#86944a', '#8a6876'), autumn=('#b9903f', '#a8743a', '#8f8246', '#7b5662'), winter=('#eef3fb', '#e6edf8', '#f3f6fc', '#c9b98f'))      # the last one is heather, or straw that looks out of the snow
WET, FOAM = ('#655c66', '#70646a', '#5a5462'), '#c6d6de'

def dome(x, y, long, wide, high, season, seed, turn=-38., cap=.62):
    """A smooth back of granite that slopes into the water on all sides. Rings of rock from the wet edge up, so that every color ends in one clean line,
    and on top a cap in irregular patches. cap: how far down the grass or the snow comes, 0 for bare rock. Returns the function that gives the height at a point."""
    q = np.random.default_rng(seed); n = int(10 + (long + wide) * .42); way = np.linspace(0, 2 * np.pi, n, endpoint=False) + q.uniform(-.4, .4, n) / n; f = q.uniform(0, 6.28, 5); d, s = heading(turn)[:2], heading(turn + 90)[:2]
    wave = lambda a, *parts: sum(size * np.sin(often * a + f[i]) for i, (often, size) in enumerate(parts))
    def at(u, a, lift=0.):
        """Points of the back. u: 0 on top, 1 at the water. a: in which direction. The top lies toward the end where the ice broke the rock."""
        shore = (1 + wave(a, (2, .07), (3, .11), (5, .06), (7, .035)))[:, None] * (np.cos(a)[:, None] * d * long / 2 + np.sin(a)[:, None] * s * wide / 2); u = np.broadcast_to(u, len(a))
        return np.c_[np.array([x, y]) + d * long * .13 * (1 - u)[:, None] + shore * u[:, None], np.where(u > 1, -.7, high * (1 - np.minimum(u, 1) ** 2.1) + lift)]
    ring = lambda u, lift=0.: at(u, way, lift); V, C, M = [], [], []
    wet = (1 - (.36 + wave(way, (3, .10), (5, .08))) / high) ** (1 / 2.1); line = np.clip((cap or .5) * (1 + wave(way, (2, .16), (3, .14), (5, .12))), .2, wet - .12); hump = high * wave(way, (3, .05), (5, .04))
    rock, soft = [lin(c) for c in PALE[season]], [lin(c) for c in CAP[season]]; m = 'snow' if season == 'winter' else 'leaf'
    def face(corners, color, what): V.extend(corners); C.extend([color * q.uniform(.95, 1.05)] * 3); M.append(what)
    def band(low, up, color, what):
        """The faces between two rings."""
        for i in range(n): o = (i + 1) % n; c = color(i, (low[i] + up[o]) / 2); face((low[i], low[o], up[o]), c, what); face((low[i], up[o], up[i]), c, what)
    granite = lambda j: lambda i, _: rock[(i * 2 // 5 + j) % 4]
    band(ring(1.12), ring(wet), lambda *_: lin(WET[int(q.integers(3))]), 'stone'); band(ring(wet), ring((wet + line) / 2, hump * .7), granite(0), 'stone'); band(ring((wet + line) / 2, hump * .7), ring(line, hump), granite(1), 'stone')
    if cap:
        top = ring(line * .96, hump + .16); far = lambda a: np.interp(a, way, line, period=2 * np.pi); swell = lambda a, u: np.interp(a, way, hump, period=2 * np.pi) * u / far(a) + .16
        a = q.uniform(0, 6.28, 7); patch = at(far(a) * np.sqrt(q.uniform(.05, .95, 7)), a)[:, :2]; growth = lambda _, p: soft[(3, 0, 1, 2, 3 if m == 'leaf' else 0, 0, 1)[int(np.hypot(*(patch - p[:2]).T).argmin())]]      # what grows here spreads from seven points
        many = max(3, int(long * wide * cap * cap * .085)); i = np.arange(many); a = i * 2.39996 + f[4]; u = np.sqrt((i + .45) / many) * .80 * far(a); P = np.vstack([top, at(u, a, swell(a, u) + q.uniform(-.12, .16, many))])
        band(ring(line, hump), top, growth, m)
        for t in delaunay_2d_cdt([Vector(p[:2]) for p in P], [], [list(range(n))], 1, 1e-6)[2]:
            c = P[list(t)]; face(c if np.cross(c[1] - c[0], c[2] - c[0])[2] > 0 else c[::-1], growth(0, c.mean(0)), m)
    else: band(ring(line, hump), ring(0.), granite(2), 'stone')
    V, C, M = np.array(V), np.array(C), np.repeat(M, 3); U, T = np.unique(np.round(V, 3), axis=0, return_inverse=True); T = T.reshape(-1, 3); full = np.linalg.norm(np.cross(U[T[:, 1]] - U[T[:, 0]], U[T[:, 2]] - U[T[:, 0]]), axis=1) > 1e-4; T, C, M = T[full], C[np.repeat(full, 3)], M[np.repeat(full, 3)]; N = smooth_normals(U, T, 50)
    for what in ('stone', m): lay(k, U[T].reshape(-1, 3)[M == what], N[M == what], C[M == what], what)
    P, edge = [], ring(1.)[:, :2]; surf = np.clip(wave(way, (3, .34), (2, .20), (5, .22)) - .10, 0, .42); away = np.array([unit(p - (x, y)) for p in edge])          # a little foam, in a few arcs that swell and end again
    for i in np.flatnonzero(surf + np.roll(surf, -1) > .10):
        o = (i + 1) % n; corner = [np.r_[v, .08] for v in (edge[i] - away[i] * .2, edge[i] + away[i] * surf[i], edge[o] + away[o] * surf[o], edge[o] - away[o] * .2)]; P += [corner[j] for j in (0, 1, 2, 0, 2, 3)]
    if P: lay(k, np.array(P), np.tile((0., 0, 1), (len(P), 1)), np.tile(lin(FOAM), (len(P), 1)), 'snow')
    return Heights(U, T)


def group(x, y, long, wide, high, season, seed, beside=((.60, .42, .40), (-.62, -.30, .30)), turn=-38., cap=.62):
    """An islet and the small ones that belong to it. beside: how far along and across from the middle, and their size, all as shares of the big one."""
    d, s = heading(turn)[:2], heading(turn + 90)[:2]
    for i, (along, across, size) in enumerate(beside): p = np.array([x, y]) + d * along * long + s * across * wide * 1.5; dome(*p, long * size, wide * size * 1.1, max(high * size, .7), season, seed + 100 + i, turn + 12 * (-1) ** i, .5 if long * size > 11 else 0)
    return dome(x, y, long, wide, high, season, seed, turn, cap)


# ---------- one islet farther out ----------
def isle(x, y, long, wide, high, season, seed, parts=4, turn=-38., cap=.75, stones=0):
    """Several backs of rock grown together, with moss or snow where it can hold on. Returns a function that gives the height at a point."""
    q = np.random.default_rng(seed); d, s = heading(turn)[:2], heading(turn + 90)[:2]; rocks, tops, spots = [], [], []
    for i in range(parts):                             # the first is the highest, the others lean on it
        a = 0 if i == 0 else q.uniform(-.42, .40); b = 0 if i == 0 else q.uniform(-.5, .5) * (1 - abs(a)); f = 1 if i == 0 else q.uniform(.42, .78); p = np.array([x, y]) + d * a * long + s * b * wide
        L, W, H, t = long * f, wide * f * q.uniform(.85, 1.15), high * (f if i else 1) * q.uniform(.85, 1.05), turn + q.normal() * 5; rocks.append(whaleback(*p, L, W, H, q, t, z=0, sides=5 if L > 9 else 4)); spots.append((p, L, W, H))
        if cap and q.random() < cap + .3 * (i == 0):   # snow lies almost everywhere, moss only high up
            f, c, g = (q.uniform(.84, .92), .02, 1.13) if season == 'winter' else (q.uniform(.60, .72), .05, 1.06); c = p - d * L * c; tops.append(whaleback(*c, L * f, W * f * q.uniform(.95, 1.05), H * g + .08, q, t + q.normal() * 4, z=0, sides=5))
    rocks += [boulder(*(np.array([x, y]) + d * long * q.uniform(-.3, .3) + s * wide * q.uniform(-.18, .18)), q.uniform(.5, 1.15), q, z=high * q.uniform(.6, .9), sides=6) for _ in range(stones)]
    wet = lambda P: P[:, 2] > -.35; V, F = join(rocks); V, T, of = triangulate(V, F, 7., wet); hues = ROSE if season in ('spring', 'summer') else GRAY; C = np.array([hues[int(q.integers(4))] * q.uniform(.88, 1.12) for _ in F])[of]; N = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N /= np.linalg.norm(N, axis=1)[:, None]
    lay(k, V[T].reshape(-1, 3), np.repeat(N, 3, 0), np.repeat(C, 3, 0)); height = Heights(V, T)
    if tops:
        W_, F_ = join(tops, rocks); W_, T_, of = triangulate(W_, F_, 7., wet); g = [lin(c) for c in GREEN[season]]; lay(k, W_[T_].reshape(-1, 3), smooth_normals(W_, T_, 42), np.repeat(np.array([g[int(q.integers(2))] for _ in F_])[of], 3, 0), 'snow' if season == 'winter' else 'leaf'); height = Heights(np.concatenate([V, W_]), np.concatenate([T, T_ + len(V)]))
    return height

class Heights:
    """The top of an islet at a plan point."""
    def __init__(self, V, T):
        import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector; self.mesh = trimesh.Trimesh(V, T, process=False); self.ray = RayMeshIntersector(self.mesh)
    def __call__(self, x, y): p, _, _ = self.ray.intersects_location([[x, y, 60.]], [[0, 0, -1.]], multiple_hits=False); return float(p[0, 2]) if len(p) else 0.

def grove(h, x, y, n, along, across, kinds, seed, turn=-38., room=2.6):
    """Trees in a loose group along the back of an islet, as spots for whoever paints the trees."""
    q = np.random.default_rng(seed); d, s = heading(turn)[:2], heading(turn + 90)[:2]; done = []
    for _ in range(200):
        p = np.array([x, y]) + d * q.normal() * along + s * q.normal() * across; z = h(*p)
        if len(done) == n: break
        if z > 1.2 and all(np.hypot(*(p - o)) > room for o in done): done.append(p); k.spot('tree_' + kinds[len(done) % len(kinds)], p[0], p[1], z - .1, q.uniform(0, 360))

def forest(h, x, y, n, along, across, tall, seed, snow=False, turn=-38.):
    """The dark crown of a far islet: pointed spruces, highest in the middle, four faces each."""
    q = np.random.default_rng(seed); d, s = heading(turn)[:2], heading(turn + 90)[:2]; P, C = [], []
    for i in range(n):
        u = q.uniform(-1, 1); p = np.array([x, y]) + d * u * along + s * q.uniform(-1, 1) * across * (1 - .5 * abs(u)); z = h(*p)
        if z < .8: continue
        t = tall * (1 - .45 * u * u) * q.uniform(.62, 1.12); r = t * q.uniform(.20, .27); a = q.uniform(0, 1.6); ring = [np.array([p[0] + r * math.cos(a + j * 1.5708), p[1] + r * math.sin(a + j * 1.5708), z - .4]) for j in range(4)]; tip = np.array([*p, z + t]); c = lin(SPRUCE[int(q.integers(4))])
        for j in range(4): P += [ring[j], ring[(j + 1) % 4], tip]; C += [c, c, c * (1.0 if not snow else 1.6)]
    P = np.array(P); T = P.reshape(-1, 3, 3); N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); N /= np.linalg.norm(N, axis=1)[:, None]; lay(k, P, np.repeat(N, 3, 0), np.array(C), 'leaf')


# ---------- what people put there ----------
def faces(quads, col, m, **kw):
    """Flat faces that need no backs. quads: lists of corners, counterclockwise from outside."""
    k.mesh([v for q in quads for v in q], [[sum(map(len, quads[:i])) + j for j in range(len(q))] for i, q in enumerate(quads)], col=col, m=m, keep=True, smooth=0, **kw)

def hut(x, y, z, rz, w=4.4, d=3.4, h=2.3, up=1.75, snow=True):
    """A red summer cabin that somebody still heats in winter. A second lit window looks out of the gable. Its red is bright, so that it is still red in the shade and from far away."""
    with k.at(x, y, z, rz=rz):
        a, b = w / 2, d / 2; faces([[(-a, -b, -.6), (a, -b, -.6), (a, -b, h), (-a, -b, h)], [(a, b, -.6), (-a, b, -.6), (-a, b, h), (a, b, h)], [(a, -b, -.6), (a, b, -.6), (a, b, h), (a, 0, h + up), (a, -b, h)], [(-a, b, -.6), (-a, -b, -.6), (-a, -b, h), (-a, 0, h + up), (-a, b, h)]], '#bd4530', 'boards')
        for s in (-1, 1):
            slope = math.hypot(b + .45, up * (b + .45) / b); lean = (-s * math.degrees(math.atan2(up, b)), 0, 0); on = (s * (b + .45) / 2, h + up - up * (b + .45) / b / 2 + .05); k.box(w + .8, slope, .26, (0, *on), lean, col='snow' if snow else '#c4624a', m='snow' if snow else 'shingle', b=.1 if snow else 0, seg=1, mid=True)
            if not snow: [k.box(.22, slope + .05, .34, (e * (a + .42), *on), lean, col='white', m='wood', b=0, mid=True) for e in (-1, 1)]
        for s in (-1, 1): k.box(.16, .16, h + .3, (s * a, -b, -.3), col='white', m='wood', b=0)
        k.box(.62, .62, 1.7, (-.9, .55, h + up * .4), col='brick', m='brick', b=0); k.box(.78, .78, .22, (-.9, .55, h + up * .4 + 1.7), col='snow' if snow else 'char', m='snow' if snow else 'metal', b=.06, seg=1); k.spot('smoke', -.9, .55, h + up * .4 + 1.95)
        k.window(.75, .85, 1.15, 1.05, -b - .03, room='home', lit=1, seed=.4, spill=1.4); k.box(.95, .10, 1.95, (-1.05, -b - .02, -.05), col='white', m='wood', b=0)
        for u, v, bw, bh in ((.75, .72, 1.5, .16), (.75, 1.90, 1.5, .16), (.08, .72, .16, 1.3), (1.42, .72, .16, 1.3)): k.box(bw, .08, bh, (u, -b - .05, v), col='white', m='wood', b=0)
        with k.at(-a, 0, 0, rz=-90): k.window(0, .85, 1.0, 1.05, -.03, room='home', lit=1, seed=.7, spill=1.2); [k.box(bw, .08, bh, (u, -.05, v), col='white', m='wood', b=0) for u, v, bw, bh in ((0, .72, 1.3, .16), (0, 1.90, 1.3, .16), (-.6, .72, .16, 1.3), (.6, .72, .16, 1.3))]
        k.lamp(-.2, -b - .5, 2.0, 7, p=.9, size=.12, halo=1)

def jetty(a, b, z=.75):
    """Planks on poles, from a on the shore to b over the water."""
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)); rz = math.degrees(math.atan2(*(b - a)[::-1]))
    with k.at(*a, z, rz=rz):
        k.box(L, 1.5, .16, (L / 2, 0, 0), col='driftwood', m='boards', b=0); k.box(L * .96, 1.3, .12, (L / 2, 0, .14), col='snow', m='snow', b=.04, seg=1)
        for u in np.linspace(.35, 1, 3): [k.cyl(.10, 2.3, (L * u - .1, s * .7, -1.4), col='bark', m='wood', n=5, b=0) for s in (-1, 1)]

def sea_mark(x, y, z):
    """A white timber mark that tells ships where the channel is."""
    with k.at(x, y, z, rz=20):
        c = lambda r, h: [(r, -r, h), (r, r, h), (-r, r, h), (-r, -r, h)]; lo, hi = c(1.5, -.5), c(.55, 4.6); faces([[lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]] for i in range(4)], 'white', 'boards'); lo, hi = c(1.17, 1.5), c(.90, 2.9)
        faces([[tuple(np.array(v) * (1.03, 1.03, 1)) for v in (lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i])] for i in range(4)], 'red', 'boards'); k.cyl(.09, 2.2, (0, 0, 4.5), col='char', m='metal', n=5, b=0); k.ball(.75, (0, 0, 7.0), col='white', n=1, m='boards')

def bent_pine(x, y, z, tall, lean):
    """The pine with the flat crown that the wind has bent, as a spot. lean: the compass angle it bends to."""
    k.spot('tree_pine', x, y, z - .1); k.meta['spots'][-1].update(h=tall, n=1, turn=round(math.radians(lean), 3))

def seal(x, y, z, rz, long=2.2, col='#77717d'):
    """A gray seal that dries in the sun, with its head and its tail up."""
    with k.at(x, y, z, rz=rz, k=long / 2.2):
        k.tube([(-1.05, 0, .46), (-.88, 0, .30), (-.45, 0, .27), (.1, 0, .33), (.52, 0, .40), (.76, 0, .66), (.98, 0, .74), (1.14, 0, .70)], [.05, .12, .30, .38, .29, .17, .16, .06], col=col, n=6, m='plain', round=False)
        for s in (-1, 1): k.box(.36, .13, .05, (-1.12, s * .10, .50), (0, 24, s * 24), col, b=0, mid=True); k.box(.34, .14, .06, (.42, s * .38, .10), (0, 0, s * 50), col, b=0, mid=True)

def lighthouse(x, y, z, tall=13):
    """A small white lighthouse, far out. The node `beacon` holds the lens: turn it slowly around z."""
    with k.at(x, y, z):
        k.lathe([(2.1, -.8), (2.0, .8), (1.75, .9), (1.45, tall * .42)], col='white', m='plaster', n=10); k.lathe([(1.45, tall * .42), (1.25, tall * .64)], col='red', m='plaster', n=10); k.lathe([(1.25, tall * .64), (1.1, tall * .82), (1.75, tall * .84), (1.75, tall * .87), (0, tall * .87)], col='white', m='plaster', n=10)
        k.lathe([(1.0, tall * .87), (1.0, tall * .99)], col='lamp', m='led', n=8, glow=.9); k.lathe([(1.35, tall * .985), (.9, tall * 1.06), (.12, tall * 1.10), (0, tall * 1.17)], col='red', m='metal', n=8); k.lamp(0, 0, tall * .93, 26, p=2.2, size=.7, halo=3)
        for i in range(8): a = i * .785; k.cyl(.05, .9, (1.7 * math.cos(a), 1.7 * math.sin(a), tall * .87), col='char', m='metal', n=4, b=0)
    with k.node('beacon', (x, y, z + tall * .93)): k.box(1.5, .34, .8, (0, 0, 0), col='#fff1cf', m='led', b=0, mid=True, glow=1.)


# ---------- where they lie ----------
# South-east and east: spring. Low rose backs with fresh green, and far out the lighthouse one sees from the start.
h = group(118, -66, 38, 18, 4.4, 'spring', 3); grove(h, 114, -63, 4, 6, 2, ('pine', 'birch'), 1)
dome(93, -84, 13, 7, 1.7, 'spring', 5, cap=0)
h = isle(205, -92, 34, 16, 4.6, 'spring', 8, 4, cap=.4); lighthouse(202, -90, h(202, -90) - .2, 14)
h = isle(214, -22, 96, 30, 8.5, 'spring', 11, 5); forest(h, 206, -16, 46, 30, 8, 9.5, 2)
# East and north-east: summer
h = group(120, 26, 31, 15, 4.2, 'summer', 21, ((-.66, .30, .36),)); grove(h, 117, 28, 4, 5, 2, ('birch', 'pine'), 4)
h = group(150, 78, 46, 21, 6., 'summer', 23); grove(h, 146, 81, 6, 8, 3, ('pine',), 5)
dome(92, 58, 10, 6, 1.4, 'summer', 25, cap=0); group(96, 98, 20, 10, 2.6, 'summer', 27, ((.72, -.3, .4),))
# North: autumn, then the first snow. The white mark stands where the road bends to the west. Between the two isles before it the water stays empty: there the next island is drawn, see next.py.
h = group(-6, 126, 40, 19, 5.4, 'autumn', 31); grove(h, -10, 129, 6, 7, 3, ('birch', 'pine', 'birch'), 7)
h = group(-46, 106, 24, 12, 3.6, 'winter', 33, ((.70, .3, .36),)); sea_mark(-48, 107.5, h(-48, 107.5))
h = isle(-34, 212, 104, 32, 9., 'winter', 35, 5); forest(h, -42, 218, 48, 33, 9, 10, 8, True)
# West: snow, low sun behind dark trees
h = group(-116, 44, 36, 17, 4.8, 'winter', 41); grove(h, -119, 46, 5, 6, 2.5, ('spruce', 'pine', 'spruce'), 9)
dome(-97, 14, 11, 6, 1.6, 'winter', 43, cap=.5); h = isle(-196, 30, 90, 30, 8.5, 'winter', 45, 5); forest(h, -203, 36, 44, 28, 8, 9.5, 10, True)
# South-west, opposite the west bank: the cabin with one lit window
h = group(-98, -66, 30, 15, 3.4, 'winter', 51, ((.62, -.42, .36),)); c, go = np.array([-98, -64.5]), heading(52)[:2]; hut(*c, h(*c) - .05, 142); r = next(r for r in np.arange(2, 14, .25) if h(*(c + go * r)) < 1.1); jetty(c + go * (r - .8), c + go * (r + 7.5), 1.05); grove(h, -103, -61, 3, 3, 2, ('pine', 'spruce'), 11)
h = isle(-126, -158, 84, 28, 8., 'winter', 53, 5); forest(h, -132, -152, 40, 26, 7, 9, 12, True)
# South, close to the start and right below the island in the last picture: the seals' islet with its mark, and somebody's summer house between two bent pines
h = group(-22, -112, 27, 14, 3.0, 'autumn', 55, ((.66, .44, .34), (-.64, .1, .26))); sea_mark(-24, -110.5, h(-24, -110.5))
for x, y, turn, long, col in ((-13.4, -113.6, 128, 2.7, '#4d4855'), (-11.9, -116.6, 84, 2.4, '#6b6572'), (-13.4, -121.1, 158, 2.1, '#3f3a46')): seal(x, y, h(x, y) - .04, turn, long, col)
h = group(52, -128, 29, 16, 3.2, 'spring', 57, ((.64, -.40, .38), (-.62, .36, .28))); hut(50.5, -127, h(50.5, -127) - .05, -65, 4.2, 3.2, 2.1, 1.5, snow=False)
for x, y, tall, lean in ((56.8, -129.8, 7.2, -30), (45.4, -123.6, 5.4, -18)): bent_pine(x, y, h(x, y), tall, lean)
peel(k, lambda x, y: 0 * x)
k.save()
