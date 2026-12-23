"""The archipelago: islets and skerries around the island, so that every bend of the road has a horizon.

    python places/isles.py          writes build/isles.npz

All of them are backs of granite that the ice slid over from the north-west: a long gentle side, a broken end in the south-east.
From the road one sees them low over the water, so what counts is the outline. Near ones carry trees as spots, far ones a dark crown.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0] + '/places')
from stone import *

k = Kit('isles')
ROSE, GRAY = [lin(c) for c in ('#c9a493', '#b7948a', '#d8bba6', '#a58a88')], [lin(c) for c in ('#9a94a6', '#b3a3a6', '#86839a', '#a59aa3')]
GREEN = dict(spring=('#8fae55', '#a8b85a'), summer=('#9aa04c', '#b7a850'), autumn=('#b9803a', '#9c5a35'), winter=('#eef3fb', '#eef3fb'))
SPRUCE = ('#27443f', '#2f5148', '#20393c', '#365a4a')


# ---------- one islet ----------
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

def hut(x, y, z, rz, w=4.4, d=3.4, h=2.3, up=1.75):
    """A red summer cabin that somebody still heats in winter."""
    with k.at(x, y, z, rz=rz):
        a, b = w / 2, d / 2; faces([[(-a, -b, -.6), (a, -b, -.6), (a, -b, h), (-a, -b, h)], [(a, b, -.6), (-a, b, -.6), (-a, b, h), (a, b, h)], [(a, -b, -.6), (a, b, -.6), (a, b, h), (a, 0, h + up), (a, -b, h)], [(-a, b, -.6), (-a, -b, -.6), (-a, -b, h), (-a, 0, h + up), (-a, b, h)]], 'falu', 'boards')
        for s in (-1, 1): k.box(w + .8, math.hypot(b + .45, up * (b + .45) / b), .26, (0, s * (b + .45) / 2, h + up - up * (b + .45) / b / 2 + .05), (-s * math.degrees(math.atan2(up, b)), 0, 0), col='snow', m='snow', b=.1, seg=1, mid=True)
        for s in (-1, 1): k.box(.16, .16, h + .3, (s * a, -b, -.3), col='white', m='wood', b=0)
        k.box(.62, .62, 1.7, (-.9, .55, h + up * .4), col='brick', m='brick', b=0); k.box(.78, .78, .22, (-.9, .55, h + up * .4 + 1.7), col='snow', m='snow', b=.06, seg=1); k.spot('smoke', -.9, .55, h + up * .4 + 1.95)
        k.window(.75, .85, 1.15, 1.05, -b - .03, room='home', lit=1, seed=.4, spill=1.4); k.box(.95, .10, 1.95, (-1.05, -b - .02, -.05), col='white', m='wood', b=0)
        for u, v, bw, bh in ((.75, .72, 1.5, .16), (.75, 1.90, 1.5, .16), (.08, .72, .16, 1.3), (1.42, .72, .16, 1.3)): k.box(bw, .08, bh, (u, -b - .05, v), col='white', m='wood', b=0)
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

def lighthouse(x, y, z, tall=13):
    """A small white lighthouse, far out. The node `beacon` holds the lens: turn it slowly around z."""
    with k.at(x, y, z):
        k.lathe([(2.1, -.8), (2.0, .8), (1.75, .9), (1.45, tall * .42)], col='white', m='plaster', n=10); k.lathe([(1.45, tall * .42), (1.25, tall * .64)], col='red', m='plaster', n=10); k.lathe([(1.25, tall * .64), (1.1, tall * .82), (1.75, tall * .84), (1.75, tall * .87), (0, tall * .87)], col='white', m='plaster', n=10)
        k.lathe([(1.0, tall * .87), (1.0, tall * .99)], col='lamp', m='led', n=8, glow=.9); k.lathe([(1.35, tall * .985), (.9, tall * 1.06), (.12, tall * 1.10), (0, tall * 1.17)], col='red', m='metal', n=8); k.lamp(0, 0, tall * .93, 26, p=2.2, size=.7, halo=3)
        for i in range(8): a = i * .785; k.cyl(.05, .9, (1.7 * math.cos(a), 1.7 * math.sin(a), tall * .87), col='char', m='metal', n=4, b=0)
    with k.node('beacon', (x, y, z + tall * .93)): k.box(1.5, .34, .8, (0, 0, 0), col='#fff1cf', m='led', b=0, mid=True, glow=1.)

def drawn(x, y, long, wide, high, seed, turn=-38.):
    """The next island. It is not built yet, so it is only height lines, a survey pole and the outline of a house."""
    q = np.random.default_rng(seed); d, s = heading(turn), heading(turn + 90); o = np.array([x, y, 0.]); wob = [(q.integers(2, 5), q.uniform(0, 6.28), q.uniform(.04, .09)) for _ in range(3)]
    for i, f in enumerate((1, .84, .67, .49, .30)):    # five height lines, smaller and higher
        P = [o + (d * math.cos(a) * long / 2 * (.8 if math.cos(a) > 0 else 1) + s * math.sin(a) * wide / 2) * f * (1 + sum(k_ * math.sin(n * a + p) for n, p, k_ in wob)) - d * long * .06 * i + (0, 0, .35 + high * i / 4.4) for a in np.linspace(0, 6.283, 22, endpoint=False)]; k.tube([tuple(p) for p in P], .13, closed=True, round=False, n=3, col='signal', m='led', glow=.8)
    t = o - d * long * .24 + (0, 0, .35 + high * 4 / 4.4)
    with k.at(*t, rz=turn + 90): W, D, H, R = 2.4, 1.9, 3.0, 5.0; line = lambda *P: k.tube(P, .10, round=False, n=3, col='signal', m='led', glow=.8); [line((-W, v, 0), (-W, v, H), (-W, 0, R), (W, 0, R), (W, v, H), (W, v, 0), (-W, v, 0)) for v in (-D, D)]; [line((u, -D, H), (u, D, H)) for u in (-W, W)]


# ---------- where they lie ----------
# South-east and east: spring. Low rose backs with fresh green, and far out the lighthouse one sees from the start.
h = isle(118, -66, 40, 17, 4.6, 'spring', 3, 5, stones=3); grove(h, 114, -63, 4, 6, 2, ('pine', 'birch'), 1)
isle(93, -84, 13, 6, 1.9, 'spring', 5, 3, cap=0, stones=2)
h = isle(205, -92, 34, 16, 4.6, 'spring', 8, 4, cap=.4); lighthouse(202, -90, h(202, -90) - .2, 14)
h = isle(214, -22, 96, 30, 8.5, 'spring', 11, 5); forest(h, 206, -16, 46, 30, 8, 9.5, 2)
# East and north-east: summer
h = isle(120, 26, 32, 14, 4.4, 'summer', 21, 4, stones=2); grove(h, 117, 28, 4, 5, 2, ('birch', 'pine'), 4)
h = isle(150, 78, 50, 20, 6.4, 'summer', 23, 5, stones=2); grove(h, 146, 81, 6, 8, 3, ('pine',), 5)
isle(92, 58, 10, 5, 1.5, 'summer', 25, 2, cap=0, stones=2); drawn(104, 112, 46, 24, 7.5, 6)
# North: autumn, then the first snow. The white mark stands where the road bends to the west.
h = isle(26, 122, 44, 18, 5.6, 'autumn', 31, 5, stones=2); grove(h, 22, 125, 6, 7, 3, ('birch', 'pine', 'birch'), 7)
h = isle(-46, 106, 24, 11, 3.6, 'winter', 33, 4, stones=1); sea_mark(-48, 107.5, h(-48, 107.5))
h = isle(-34, 212, 104, 32, 9., 'winter', 35, 5); forest(h, -42, 218, 48, 33, 9, 10, 8, True)
# West: snow, low sun behind dark trees
h = isle(-116, 44, 38, 16, 5.0, 'winter', 41, 5); grove(h, -119, 46, 5, 6, 2.5, ('spruce', 'pine', 'spruce'), 9)
isle(-97, 14, 11, 5, 1.6, 'winter', 43, 2); h = isle(-196, 30, 90, 30, 8.5, 'winter', 45, 5); forest(h, -203, 36, 44, 28, 8, 9.5, 10, True)
# South-west, opposite the west bank: the cabin with one lit window
h = isle(-98, -66, 30, 14, 3.4, 'winter', 51, 4); c, go = np.array([-98, -64.5]), heading(52)[:2]; hut(*c, h(*c) - .05, 142); r = next(r for r in np.arange(2, 14, .25) if h(*(c + go * r)) < 1.1); jetty(c + go * (r - .8), c + go * (r + 7.5), 1.05); grove(h, -103, -61, 3, 3, 2, ('pine', 'spruce'), 11)
h = isle(-126, -158, 84, 28, 8., 'winter', 53, 5); forest(h, -132, -152, 40, 26, 7, 9, 12, True)
h = isle(-22, -112, 28, 12, 3.2, 'winter', 55, 4, cap=.5, stones=2); h = isle(52, -128, 30, 13, 3.8, 'spring', 57, 4, stones=1); grove(h, 49, -126, 1, 1, 1, ('pine',), 13)
peel(k, lambda x, y: 0 * x)
k.save()
