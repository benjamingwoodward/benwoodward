"""The island: where everything is, how high the ground is, and what it is made of.

    python island.py          works out the ground again and writes build/island.npz and build/plan.png

Import it from a place to build on the ground: `from island import ground, road_at, PLACES`.
Plan coordinates are meters: x east, y north. The island is about 145 x 122 m.
"""
import glob, json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, 'build')
SIZE, N = 160., 512                                   # the grid covers -80..80 both ways
SEA = 0.

# The coast, counterclockwise from the south. The notch in the west is the river that the town stands on.
COAST = [(0, -64), (16, -63), (25, -65.2), (33, -67), (41.5, -64), (48, -58.4), (53.6, -53.4), (56.6, -47), (56.4, -40.8), (59.8, -36.6), (65.6, -33.6), (70, -28), (72.6, -19), (72.6, -10), (70.2, -1), (69.6, 8), (71.4, 17), (69.8, 25),
         (66.6, 31), (67, 37), (70.6, 43), (70.2, 49.6), (65, 52.6), (58.6, 50), (52, 46.8), (45.4, 48.6), (38, 54.6), (30, 57.4), (22.6, 56), (17.4, 52.6), (14.6, 55.8), (11.4, 61.6), (4.4, 65), (-3.6, 62.6), (-10, 58.2), (-19, 56.8), (-28, 55.4), (-36.4, 51.8),
         (-44, 50.6), (-51.6, 46.6), (-58.2, 39.6), (-65, 30), (-71.5, 16), (-73, 0), (-71, -15), (-66.6, -27), (-67, -35), (-63.4, -42.4), (-59.4, -44), (-57.8, -38.6), (-55.6, -33), (-53.6, -24), (-54, -10), (-54, 4), (-52.5, 15), (-48.5, 23.5), (-44, 25), (-41.3, 18),
         (-40.6, 6), (-40.6, -8), (-40.6, -20), (-40, -32), (-34, -43), (-24, -51), (-12, -59)]

# The road is a life in order. x, y, height, half width, surface.
ROAD = [(3, -51.5, 1.8, 2.7, 'dirt'), (12, -52, 1.8, 2.7, 'dirt'), (24, -50.5, 1.8, 2.6, 'dirt'), (36, -45.5, 1.9, 2.6, 'dirt'), (47, -37, 2.0, 2.6, 'dirt'), (55, -25.5, 2.2, 2.6, 'dirt'), (59.5, -11.5, 2.4, 2.6, 'dirt'),
        (60, 3, 2.6, 2.6, 'dirt'), (56.5, 17, 3.0, 2.6, 'asphalt'), (48.5, 29, 3.4, 2.6, 'asphalt'), (37, 38, 3.9, 2.6, 'asphalt'), (24, 43.5, 4.4, 2.6, 'asphalt'), (9, 46, 4.6, 2.6, 'asphalt'),
        (-7, 45.5, 4.5, 2.6, 'asphalt'), (-22, 42.5, 4.0, 2.6, 'asphalt'), (-36, 37.5, 3.3, 2.6, 'snow'), (-49, 30, 2.6, 2.6, 'snow'), (-58, 19, 2.1, 2.6, 'snow'), (-61.5, 6, 1.9, 2.6, 'snow'), (-61.5, -6, 1.9, 2.6, 'snow'),
        (-59.5, -15, 2.1, 2.5, 'snow'), (-54, -21, 2.6, 2.4, 'cobble'), (-47.2, -22.4, 3.0, 2.3, 'cobble'), (-40.5, -21.6, 2.6, 2.4, 'cobble'), (-33, -19, 2.5, 2.4, 'cobble'), (-27, -14.5, 3.1, 2.2, 'cobble'), (-23.6, -7, 4.2, 2.1, 'cobble'),
        (-22.6, 1.5, 5.5, 2.1, 'cobble'), (-21.4, 10, 7.0, 2.1, 'cobble'), (-15.5, 17.5, 8.4, 2.4, 'cobble'), (-6.5, 22, 9.1, 2.5, 'asphalt'), (4, 23.3, 9.8, 2.5, 'asphalt'), (14, 20, 10.5, 2.5, 'asphalt'), (21, 12, 11.2, 2.5, 'asphalt'),
        (22.8, 1.5, 11.9, 2.5, 'asphalt'), (18.5, -8.5, 12.6, 2.5, 'asphalt'), (10, -14.5, 13.3, 2.5, 'asphalt'), (-.5, -14.5, 14.0, 2.4, 'asphalt'), (-8, -8, 14.9, 2.4, 'dirt'), (-8.5, .5, 15.7, 2.4, 'dirt'), (-3, 5.6, 16.2, 2.4, 'dirt')]
# Other lanes. They join the road but are not part of the story's distance.
LANES = dict(south=[(-31, -23.5, 2.3, 1.7, 'snow'), (-24, -34, 1.9, 1.6, 'snow'), (-14, -42.5, 1.8, 1.6, 'dirt'), (-4, -49, 1.8, 1.8, 'dirt'), (3, -51.5, 1.8, 2, 'dirt')],
             river=[(-35.6, -18, 2.4, 1.6, 'cobble'), (-35.9, -8, 2.5, 1.5, 'cobble'), (-35.6, 2, 2.7, 1.5, 'cobble'), (-33.5, 9, 3.6, 1.5, 'cobble'), (-28, 11, 5.4, 1.5, 'cobble'), (-22, 9.5, 6.9, 1.6, 'cobble')])

# Melt water runs from the spring to the head of the river. x, y, water level, half width.
STREAM = [(6.5, 31.2, 4.75, .7), (0, 31, 4.5, .8), (-8, 30.4, 4.0, .8), (-16, 29.6, 3.4, .8), (-24, 28.2, 2.6, .9), (-32, 26.6, 1.5, 1.0), (-39, 25.2, .5, 1.2), (-44.5, 23.5, .02, 1.8)]

# Flat ground for the places: x, y, turn in degrees, width, depth, height, and how far the edge takes to blend out.
PLACES = dict(
    start=dict(at=(6, -56.5), rz=0, w=24, d=7, h=1.75, soft=3, age='', season='spring'),
    child=dict(at=(35, -32), rz=0, w=21, d=13, h=1.95, soft=5, age='0 to 8', season='spring'),
    shed=dict(at=(47.5, -5), rz=0, w=13, d=22, h=2.4, soft=4, age='8 to 15', season='summer'),
    shop=dict(at=(42.5, 19), rz=37, w=17, d=10, h=3.2, soft=4, age='15', season='summer'),
    hack=dict(at=(10, 36), rz=0, w=32, d=8, h=4.6, soft=3, age='15, 19 and 22', season='autumn'),
    forest=dict(at=(-33, 32.4), rz=24, w=13, d=5, h=3.1, soft=3, age='20 to 22', season='winter'),
    west=dict(at=(-67, 1), rz=0, w=5, d=32, h=1.7, soft=2, age='20 to 22', season='winter'),
    river=dict(at=(-38, -5), rz=0, w=6, d=31, h=2.2, soft=1.2, age='20 to 22', season='winter'),
    market=dict(at=(-31, -20.5), rz=0, w=13, d=9, h=2.45, soft=2.5, age='20 to 22', season='winter'),
    church=dict(at=(-28.5, 19.5), rz=0, w=14, d=11, h=8.1, soft=3, age='20 to 22', season='winter'),
    spring=dict(at=(6, 28.2), rz=0, w=17, d=6, h=9.6, soft=3.5, age='22', season='thaw'),
    redo=dict(at=(21.8, -15.4), rz=38, w=17, d=9, h=12.5, soft=3, age='22', season='autumn'),
    top=dict(at=(3, -1.5), rz=0, w=12, d=11, h=16.3, soft=3, age='now', season='winter'),
    sauna=dict(at=(-23, -45), rz=-35, w=11, d=7, h=1.5, soft=3, age='20 to 22', season='winter'))


def spline(P, step=.5, closed=False):
    """Even steps along a smooth curve through P. Extra columns are carried along."""
    P = np.asarray(P, float); n = len(P); out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = (P[(i + j) % n] if closed else P[min(max(i + j, 0), n - 1)] for j in (-1, 0, 1, 2)); t = np.linspace(0, 1, 40, endpoint=False)[:, None]
        q = .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - 3 * c + d - a) * t ** 3); q[:, 2:] = b[2:] + (c[2:] - b[2:]) * (t * t * (3 - 2 * t)); out.append(q)
    out.append(P[:1] if closed else P[-1:]); Q = np.concatenate(out); s = np.r_[0, np.cumsum(np.hypot(*np.diff(Q[:, :2], axis=0).T))]; k = np.arange(0, s[-1], step); return np.stack([np.interp(k, s, Q[:, j]) for j in range(Q.shape[1])], 1), k

def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t
def blur(v, r):
    k = np.exp(-(np.arange(-3 * r, 3 * r + 1) / r) ** 2 / 2); k /= k.sum(); return np.convolve(np.pad(v, 3 * r, mode='edge'), k, 'valid')

SURFACES = ['grass', 'hay', 'dirt', 'asphalt', 'cobble', 'snow', 'sand', 'rock']
_numbers = lambda P: [(x, y, h, w) for x, y, h, w, _ in P]
road, road_s = spline(_numbers(ROAD)); road[:, 2] = blur(road[:, 2], 7); LENGTH = float(road_s[-1])
_at = [float(road_s[np.argmin(np.hypot(road[:, 0] - p[0], road[:, 1] - p[1]))]) for p in ROAD]
def road_surface(s): return ROAD[max(i for i, v in enumerate(_at) if v <= s + 1e-6)][4]
lanes = {k: spline(_numbers(v)) for k, v in LANES.items()}
stream, _ = spline(STREAM); stream[:, 2] = blur(stream[:, 2], 5)

def road_at(s, side=0):
    """The road s meters from the start: x, y, height and the turn (degrees) that makes +y point along it. side > 0 is the driver's right."""
    i = np.clip(s / .5, 0, len(road) - 1.001); j = int(i); f = i - j; p = road[j] * (1 - f) + road[j + 1] * f; a, b = road[max(j - 2, 0)], road[min(j + 3, len(road) - 1)]; t = math.atan2(b[1] - a[1], b[0] - a[0])
    return float(p[0] + math.sin(t) * side), float(p[1] - math.cos(t) * side), float(p[2]), math.degrees(t) - 90

def plots():
    """What each place adds to the ground: plots/<place>.json with pads and surfaces."""
    return {os.path.basename(f)[:-5]: json.load(open(f)) for f in sorted(glob.glob(os.path.join(HERE, 'plots', '*.json')))}

def noise(x, y, scale, seed=0, octaves=4):
    """Soft bumps between -1 and 1."""
    r = np.random.RandomState(seed); out, amp = 0, 1
    for _ in range(octaves):
        g = r.rand(64, 64); u, v = x / scale + 100 + r.rand() * 9, y / scale + 100 + r.rand() * 9; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); G = lambda p, q: g[p % 64, q % 64]
        out = out + amp * (mix(mix(G(i, j), G(i + 1, j), a), mix(G(i, j + 1), G(i + 1, j + 1), a), b) * 2 - 1); scale /= 2.03; amp *= .5
    return out / 1.9

def inside_box(X, Y, p, grow=0):
    """Distance outside a turned rectangle (0 inside)."""
    a = math.radians(p.get('rz', 0)); dx, dy = X - p['at'][0], Y - p['at'][1]; u, v = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a)
    return np.hypot(np.maximum(np.abs(u) - p['w'] / 2 - grow, 0), np.maximum(np.abs(v) - p['d'] / 2 - grow, 0))

def seasons(X, Y):
    """How much of each season a point has: spring, summer, autumn, winter (adds up to 1)."""
    wob = noise(X, Y, 15, 5) * 3.4; a = np.degrees(np.arctan2(Y - 1, X - 1)) + wob * 2.2; r = np.hypot(X - 1, Y - 1)            # 0 east, 90 north, -90 south
    winter = np.maximum(smooth(-13, -21, X + wob * .8 - np.maximum(Y - 30, 0) * .28), smooth(14.8, 12.6, r + wob * .5) * .92); winter = np.maximum(winter, smooth(9, 0, np.hypot(X + 5, Y - 21) - 6 + wob * .5) * .8)
    spring = smooth(-24, -36, a) * (X > -30); autumn = smooth(38, 52, a) * (Y > 0); mid = smooth(27, 23, r); autumn = np.maximum(autumn, mid * .75); spring = spring * (1 - mid); summer = np.clip(1 - spring - autumn, 0, 1)
    rest = 1 - winter; t = spring + summer + autumn + 1e-9; return spring / t * rest, summer / t * rest, autumn / t * rest, winter

def build():
    from scipy import ndimage; from scipy.spatial import cKDTree; from PIL import Image, ImageDraw
    c = (np.arange(N) + .5) / N * SIZE - SIZE / 2; X, Y = np.meshgrid(c, c)                                                     # row 0 is the south edge
    k = 4; im = Image.new('L', (N * k, N * k)); coast, _ = spline(COAST, .5, True); ImageDraw.Draw(im).polygon([((x + SIZE / 2) / SIZE * N * k, (y + SIZE / 2) / SIZE * N * k) for x, y in coast], fill=255); m = np.array(im) > 127
    d = (ndimage.distance_transform_edt(m) - ndimage.distance_transform_edt(~m)) * SIZE / N / k; shore = d.reshape(N, k, N, k).mean((1, 3))      # meters in from the water's edge
    shore = shore + noise(X, Y, 7, 3) * .7 * smooth(1, 6, np.abs(X + 47))                                                        # the river keeps straight banks
    # the hill in the middle
    r = np.hypot((X - 1) / 1.04, (Y - 1) / .97) + noise(X, Y, 13, 1) * 1.5; hill = np.interp(r, [0, 8, 11, 16, 21, 26, 31, 36, 42, 60], [16.3, 16.2, 15.4, 13.3, 10.7, 7.7, 5.0, 3.3, 2.4, 1.9]); hill += 2.4 * smooth(26, 44, Y) * smooth(-34, -16, X) * smooth(46, 30, X)
    town = 1.75 + .22 * np.maximum(X + 40, 0) * (.3 + np.clip((Y + 24) / 40, 0, 1.05)); w = smooth(-9.5, -17, X) * smooth(-30, -22, Y) * smooth(31, 23, Y); land = mix(hill, town, w)
    land += noise(X, Y, 9, 2) * .42 * smooth(2, 12, shore) + noise(X, Y, 2.6, 8, 2) * .06
    cliff = smooth(18, 40, Y) * smooth(-46, -26, X) * smooth(62, 48, X); beach = smooth(26, 40, X) * smooth(-34, -46, Y); quay = smooth(-56.5, -54.5, X) * smooth(-38, -40.2, X) * smooth(-46, -36, Y)
    ramp = mix(mix(np.interp(shore, [-9, -3, 0, 2.5, 7], [-4.5, -1.6, -.12, .75, 1]), np.interp(shore, [-6, -1.2, 0, 1.6, 3], [-4.5, -2.6, -.6, .92, 1]), cliff), np.interp(shore, [-14, -4, 0, 5, 11], [-4.5, -1.0, -.05, .45, 1]), beach); ramp = mix(ramp, np.interp(shore, [-3.5, -1.2, 0, 1.0, 2], [-3.4, -1.7, -.35, .80, 1]), quay)
    h = np.where(ramp > 0, land * np.clip(ramp, 0, 1), ramp)
    # flat ground for places, then the road and lanes cut into it
    all_plots = plots()
    for p in list(PLACES.values()) + [q for v in all_plots.values() for q in v.get('pads', [])]: o = inside_box(X, Y, p); h = mix(h, p['h'], smooth(p.get('soft', 3), 0, o) * smooth(-.6, 1.4, shore))
    def carve(h, R, soft):
        D, i = cKDTree(R[:, :2]).query(np.stack([X.ravel(), Y.ravel()], 1), distance_upper_bound=14); ok = np.isfinite(D); i = np.where(ok, i, 0); D = np.where(ok, D, 99.).reshape(N, N); i = i.reshape(N, N); edge = D - R[i, 3]
        t = smooth(soft, .25, edge); return mix(h, R[i, 2], t), edge, i
    over_water = (np.abs(X + 47.2) < 7.0) & (np.abs(Y + 22) < 9)                                                                       # the bridge has its own deck
    for R, _ in lanes.values(): h2, _, _ = carve(h, R, 3.2); h = np.where(over_water, h, h2)
    h2, edge, idx = carve(h, road, 5.2); h = np.where(over_water & (shore < 1.2), h, h2)
    D, i = cKDTree(stream[:, :2]).query(np.stack([X.ravel(), Y.ravel()], 1), distance_upper_bound=6); ok = np.isfinite(D); i = np.where(ok, i, 0).reshape(N, N); D = np.where(ok, D, 99.).reshape(N, N) - stream[i, 3]
    h = np.where(h > stream[i, 2] - .35, mix(h, np.minimum(h, stream[i, 2] - .35 + np.maximum(D, 0) * .9), smooth(2.6, .2, D)), h); wet = smooth(1.0, .1, D)
    # what the ground is made of: eight weights per point
    W = np.zeros((8, N, N)); sp, su, au, wi = seasons(X, Y); gy, gx = np.gradient(h, SIZE / N); slope = np.hypot(gx, gy)
    W[0] = sp + su * .55 + au * .35; W[1] = su * .45 + au * .65; W[5] = wi
    def paint(kind, t):
        nonlocal W; j = SURFACES.index(kind); W = W * (1 - t); W[j] += t
    paint('sand', smooth(5.5, 2.0, shore + noise(X, Y, 5, 12) * 1.2) * (1 - cliff) * (1 - .75 * wi) * (1 - quay)); paint('rock', smooth(.72, 1.05, slope + noise(X, Y, 2.2, 13) * .22)); paint('rock', cliff * smooth(3.4, 1.8, shore))
    paint('rock', wet * .8)
    for v in all_plots.values():
        for q in v.get('surfaces', []): o = inside_box(X, Y, q) if 'w' in q else np.hypot(X - q['at'][0], Y - q['at'][1]) - q['r']; paint(q['kind'], smooth(q.get('soft', .6), 0, o + noise(X, Y, 1.7, 21) * q.get('soft', .6) * .4) * q.get('k', 1))
    fray = noise(X, Y, 1.6, 17) * .30
    for k_, (R, S) in lanes.items():
        D, i = cKDTree(R[:, :2]).query(np.stack([X.ravel(), Y.ravel()], 1), distance_upper_bound=9); ok = np.isfinite(D); i = np.where(ok, i, 0).reshape(N, N); D = np.where(ok, D, 99.).reshape(N, N); names = [min(LANES[k_], key=lambda p: math.hypot(p[0] - a[0], p[1] - a[1]))[4] for a in R]
        for kind in sorted(set(names)): on = np.array([n == kind for n in names])[i]; paint(kind, smooth(.35, -.25, D - R[i, 3] + fray) * on)
    kinds = np.array([road_surface(s) for s in road_s]); 
    for kind in sorted(set(kinds)): on = blur((kinds == kind).astype(float), 5)[idx]; paint(kind, smooth(.35 if kind != 'dirt' else .6, -.25, edge + fray * (1 if kind == 'dirt' else .25)) * on)
    os.makedirs(BUILD, exist_ok=True); np.savez(os.path.join(BUILD, 'island.npz'), h=h.astype('f4'), shore=shore.astype('f4'), W=W.astype('f4'), edge=edge.astype('f4'), season=np.stack([sp, su, au, wi]).astype('f4'))
    # a plan to look at
    col = np.array([[128, 158, 84], [205, 178, 104], [176, 146, 112], [92, 90, 98], [150, 142, 134], [240, 244, 250], [224, 206, 164], [150, 146, 140]], float); rgb = np.tensordot(W, col, (0, 0)); light = np.clip(.80 + (-gx * .5 - gy * .5) * .55, .45, 1.25); rgb = np.where((h > -.1)[..., None], rgb * light[..., None], np.stack([40 + 20 * np.exp(shore / 6), 70 + 50 * np.exp(shore / 6), 96 + 50 * np.exp(shore / 6)], -1))
    im = Image.fromarray(np.clip(rgb, 0, 255).astype('u1')[::-1]).resize((1024, 1024), Image.LANCZOS); g = ImageDraw.Draw(im); q = lambda x, y: ((x + SIZE / 2) / SIZE * 1024, (SIZE / 2 - y) / SIZE * 1024)
    for n, p in PLACES.items(): a = math.radians(p['rz']); g.polygon([q(p['at'][0] + u * p['w'] / 2 * math.cos(a) - v * p['d'] / 2 * math.sin(a), p['at'][1] + u * p['w'] / 2 * math.sin(a) + v * p['d'] / 2 * math.cos(a)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], outline=(230, 60, 20)); g.text(q(p['at'][0] - 3, p['at'][1] + 1), n, fill=(20, 20, 20))
    for s in range(0, int(LENGTH), 25): x, y, z, _ = road_at(s); a, b = q(x, y); g.ellipse((a - 3, b - 3, a + 3, b + 3), fill=(244, 81, 30)); g.text((a + 5, b - 5), f'{s}', fill=(0, 0, 0))
    im.save(os.path.join(BUILD, 'plan.png')); print(f'road {LENGTH:.0f} m, highest {h.max():.1f} m, land {(h > 0).mean() * SIZE * SIZE:.0f} m2')

_grid = {}
def _load():
    if not _grid: _grid.update(np.load(os.path.join(BUILD, 'island.npz')))
    return _grid
def sample(a, x, y):
    """Read a grid at plan points, smoothly."""
    u, v = np.clip((np.asarray(x, float) + SIZE / 2) / SIZE * N - .5, 0, N - 1.001), np.clip((np.asarray(y, float) + SIZE / 2) / SIZE * N - .5, 0, N - 1.001); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j
    return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g
def ground(x, y):
    """Height of the ground at a plan point (numbers or arrays)."""
    v = sample(_load()['h'], x, y); return float(v) if np.ndim(v) == 0 else v
def from_shore(x, y): v = sample(_load()['shore'], x, y); return float(v) if np.ndim(v) == 0 else v
def from_road(x, y):
    """Meters from the edge of the main road. Negative on it."""
    v = sample(_load()['edge'], x, y); return float(v) if np.ndim(v) == 0 else v

if __name__ == '__main__': build()
