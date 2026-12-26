"""The island, worked out from a layout: where everything is, how high the ground is, and what it is made of.

    python island.py          writes build/island.npz and build/plan.png

The layout is layout.json, or what the variable LAYOUT names. layout.py makes it, and lay.py reads it. Import the island from a place: `from island import ground, road_at, region`.
Plan coordinates are meters: x east, y north, z up. The grid covers -160..160 both ways.
"""
import glob, hashlib, json, math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = os.path.join(HERE, 'build'); sys.path.append(HERE)
import lay
SIZE, N = 320., 1024                                   # 31 cm per point, as before
SEA = 0.
lay.N = N
LAYOUT = os.environ.get('LAYOUT') or os.path.join(HERE, 'layout.json')
SURFACES = ['grass', 'hay', 'dirt', 'asphalt', 'cobble', 'snow', 'sand', 'rock']

def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t
def blur(v, r):
    k = np.exp(-(np.arange(-3 * r, 3 * r + 1) / r) ** 2 / 2); k /= k.sum(); return np.convolve(np.pad(v, 3 * r, mode='edge'), k, 'valid')
spline = lay.spline

def noise(x, y, scale, seed=0, octaves=4):
    """Soft bumps between -1 and 1."""
    r = np.random.RandomState(seed); out, amp = 0, 1
    for _ in range(octaves):
        g = r.rand(64, 64); u, v = x / scale + 100 + r.rand() * 9, y / scale + 100 + r.rand() * 9; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); G = lambda p, q: g[p % 64, q % 64]
        out = out + amp * (mix(mix(G(i, j), G(i + 1, j), a), mix(G(i, j + 1), G(i + 1, j + 1), a), b) * 2 - 1); scale /= 2.03; amp *= .5
    return out / 1.9
def inside_box(X, Y, p, grow=0): return lay.box(X, Y, p, grow)

# ---------- the Finnish block: the west of the first island, moved as one piece ----------
OLD = json.load(open(os.path.join(HERE, 'old.json')))
def old(name): return OLD[name]
_raw = json.load(open(LAYOUT)); _land = {k: v for k, v in _raw.items() if k not in ('name', 'idea', 'discoveries', 'opening', 'start', 'summit')}; _land['regions'] = [{k: v for k, v in r.items() if k not in ('ring', 'name', 'use')} for r in _raw['regions']]
STAMP = hashlib.md5(json.dumps(_land, sort_keys=True).encode()).hexdigest()[:10]      # which land this is (words and rings do not count): everything measured on the ground has to come from the same one
BLOCK = next((p for p in _raw['road'] if isinstance(p, dict)), None); BRIDGE = (-47.2, -22.4)      # the point of the old island that the block turns around
def from_old(x, y):
    """A point of the Finnish town, from the first island to this one."""
    a = math.radians(BLOCK.get('turn', 0)); u, v = np.asarray(x, float) - BRIDGE[0], np.asarray(y, float) - BRIDGE[1]; return BLOCK['at'][0] + u * math.cos(a) - v * math.sin(a), BLOCK['at'][1] + u * math.sin(a) + v * math.cos(a)
def to_old(x, y):
    a = math.radians(BLOCK.get('turn', 0)); u, v = np.asarray(x, float) - BLOCK['at'][0], np.asarray(y, float) - BLOCK['at'][1]; return BRIDGE[0] + u * math.cos(a) + v * math.sin(a), BRIDGE[1] - u * math.sin(a) + v * math.cos(a)
FOOTPRINT = [(-90, -62), (-22, -62), (-14.5, -47), (-16, -30), (-15, -16), (-13.5, -4), (-14, 10), (-12, 24), (-17, 34), (-20, 47), (-26, 72), (-90, 72)]          # the part of the old island that comes along, in its own coordinates

def plots():
    """What each place adds to the ground: build/plots/<place>.json with pads and surfaces, in coordinates of this island."""
    return {os.path.basename(f)[:-5]: json.load(open(f)) for f in sorted(glob.glob(os.path.join(BUILD, 'plots', '*.json')))}

L = lay.expand(json.load(open(LAYOUT)))
_nums = lambda P: [(p[0], p[1], p[2], p[3] if len(p) > 3 else 2.6) for p in P]
ROAD = [tuple(p[:4]) + ((p[4] if len(p) > 4 else 'asphalt'),) for p in L['road']]; LANES = {k: [tuple(p[:3]) + (p[3] if len(p) > 3 else 1.6, p[4] if len(p) > 4 else 'dirt') for p in v] for k, v in L.get('lanes', {}).items()}
COAST = [tuple(c[:2]) for c in L['coast']]; LAKES = L.get('lakes', []); REGIONS = L['regions']; ORDER = lay.ORDER
road, road_s = spline(_nums(ROAD)); road[:, 2] = blur(road[:, 2], 9); LENGTH = float(road_s[-1])
def _along(P):                                         # where the points of the road lie on it, each after the one before, because the road may come close to itself
    out, i = [], 0
    for p in P: d = np.hypot(road[i:, 0] - p[0], road[i:, 1] - p[1]); near = np.flatnonzero(d < d.min() + .6); i += int(near[0]); out.append(float(road_s[i]))
    return out
_at = _along(ROAD)
def road_surface(s): return ROAD[max([i for i, v in enumerate(_at) if v <= s + 1e-6] or [0])][4]
lanes = {k: spline(_nums(v)) for k, v in LANES.items()}
for _r, _ in lanes.values(): _r[:, 2] = blur(_r[:, 2], 7)
def bridges():
    """Where the main road or a lane is carried over something, as (name, first point, last point of the line). The bridge of the Finnish block is a place of its own."""
    out = []
    for b in L.get('bridges', []):
        R = road if b['on'] == 'road' else lanes[b['on']][0]; i, j = sorted(int(np.argmin(np.hypot(R[:, 0] - b[k][0], R[:, 1] - b[k][1]))) for k in ('from', 'to')); m = R[(i + j) // 2]
        if not (BLOCK and math.hypot(m[0] - BLOCK['at'][0], m[1] - BLOCK['at'][1]) < 6): out.append((b['on'], i, j))
    return out
stream = np.array([[400., 400, -5, .5], [401, 400, -5, .5], [402, 400, -5, .5], [403, 400, -5, .5]])             # this island has no stream yet. The engine wants one, so it lies far out under the sea

def _on(R, s, side):
    i = np.clip(s / .5, 0, len(R) - 1.001); j = int(i); f = i - j; p = R[j] * (1 - f) + R[j + 1] * f; a, b = R[max(j - 2, 0)], R[min(j + 3, len(R) - 1)]; t = math.atan2(b[1] - a[1], b[0] - a[0])
    return float(p[0] + math.sin(t) * side), float(p[1] - math.cos(t) * side), float(p[2]), math.degrees(t) - 90
def road_at(s, side=0):
    """The road s meters from the start: x, y, height and the turn (degrees) that makes +y point along it. side > 0 is the driver's right."""
    return _on(road, s, side)
def lane_at(name, s, side=0): return _on(lanes[name][0], s, side)
def lane_length(name): return float(lanes[name][1][-1])
def near(x, y): d = np.hypot(road[:, 0] - x, road[:, 1] - y); i = int(np.argmin(d)); return float(road_s[i]), float(d[i])
def region(id): return next(r for r in REGIONS if r['id'] == id)
def ring_s(id): return near(*region(id)['ring'])[0]
def found(id): return next(f for f in L['discoveries'] if f['id'] == id)['at']

# ---------- what grows and lies in a climate ----------
# season: which trees and leaves stand there (see look/trees/dress.js). ground: shares of the surfaces. color: from and to, the broad color of grass. The engine takes more than a little blue in it for snow
CLIMATES = dict(
    coast=dict(season='spring', ground=dict(grass=.92, hay=.08), color=('#6b9650', '#9cb964')),
    spring=dict(season='spring', ground=dict(grass=1), color=('#5f8a45', '#93b45c')),
    summer=dict(season='summer', ground=dict(grass=.6, hay=.4), color=('#8c9a48', '#c6ab58')),
    winter=dict(season='winter', ground=dict(snow=1), color=('#dfe7f4', '#f6f8fc')),
    alpine=dict(season='thaw', ground=dict(grass=1), color=('#5e8650', '#8fa85c')),
    campus=dict(season='autumn', ground=dict(grass=.45, hay=.55), color=('#8a7a3c', '#b98445')),
    desert=dict(season='autumn', ground=dict(sand=.8, hay=.2), color=('#a5803e', '#c99a55')),
    night=dict(season='summer', ground=dict(grass=.9, hay=.1), color=('#5d7a48', '#83955a')),
    city=dict(season='summer', ground=dict(grass=.85, hay=.15), color=('#6f8550', '#a08a4c')),
    summit=dict(season='late', ground=dict(grass=.7, hay=.3), color=('#7f8350', '#a8915a')))
KINDS = list(CLIMATES)
PLACES = {}                                            # what the engine knows about places: a box and a season. One entry per region and one per place of the Finnish block
for _r in REGIONS: PLACES[_r['id']] = dict(at=tuple(_r['at']), rz=_r.get('rz', 0), w=_r['w'], d=_r['d'], h=_r['h'], soft=_r.get('soft', 4), season=CLIMATES[_r.get('climate', 'spring')]['season'])
if BLOCK:
    _t = BLOCK.get('turn', 0)
    for _k, _v in dict(forest=((-33, 32.4), 24, 13, 5, 3.1), west=((-67, 1), 0, 5, 32, 1.7), river=((-38, -5), 0, 6, 31, 2.2), town=((-26, -2), 0, 16, 36, 4), church=((-28.5, 19.5), 0, 14, 11, 8.1), sauna=((-23, -45), -35, 11, 7, 1.5)).items(): PLACES[_k] = dict(at=tuple(float(v) for v in from_old(*_v[0])), rz=_v[1] + _t, w=_v[2], d=_v[3], h=_v[4], season='winter')

def climates(X, Y, S=None):
    """How much of each climate a point has (adds up to 1), in the order of KINDS."""
    from scipy.spatial import cKDTree
    wob = noise(X, Y, 14, 5) * 3; W = np.zeros((len(KINDS),) + X.shape); D, i = cKDTree(road[:, :2]).query(np.stack([X.ravel(), Y.ravel()], 1)); D, S = D.reshape(X.shape), road_s[i].reshape(X.shape)
    def put(o, kind): W[KINDS.index(kind)] += np.exp(-np.clip(o + wob, -20, 400) / 5.)
    for r in REGIONS:
        for p in [r] + r.get('pads', []): put(inside_box(X, Y, p), r.get('climate', 'spring'))
    order = sorted(((near(*r['ring'])[0], r) for r in REGIONS if 'ring' in r), key=lambda t: t[0]); own = {('market', 'arctic'): 316, ('arctic', 'mountains'): 527, ('mountains', 'crossroads'): 672, ('crossroads', 'desert'): 822, ('desert', 'hackathon'): 934}; cuts = [own.get((a[1]['id'], b[1]['id']), (a[0] + b[0]) / 2) for a, b in zip(order, order[1:])]; k = np.searchsorted(cuts, S)      # where one climate ends, as the pictures want it
    for n, (_, r) in enumerate(order): put(np.where(k == n, D + 5, 390), r.get('climate', 'spring'))
    return W / W.sum(0)

def build():
    from scipy import ndimage; from scipy.spatial import cKDTree; from PIL import Image, ImageDraw
    I = lay.Island(LAYOUT); X, Y, h, shore = I.X, I.Y, I.h.copy(), I.shore.copy(); step = SIZE / N
    # the Finnish block brings its own ground: heights, banks and what lies on them, just as they are today
    inside = np.zeros((N, N)); A = dict(np.load(os.path.join(HERE, 'first', 'build', 'island.npz')))
    if BLOCK:
        k = 2; im = Image.new('L', (N * k, N * k)); ImageDraw.Draw(im).polygon([tuple((v + SIZE / 2) / SIZE * N * k for v in from_old(*p)) for p in FOOTPRINT], fill=255); m = np.array(im).reshape(N, k, N, k).mean((1, 3)) > 127
        inside = smooth(0, 5, ndimage.distance_transform_edt(m) * step); U, V = to_old(X, Y); ok = (np.abs(U) < 79) & (np.abs(V) < 79); inside = inside * ok
        def take(a, cval=0.): u, v = (V + 80) / 160 * 512 - .5, (U + 80) / 160 * 512 - .5; return ndimage.map_coordinates(a.astype(float), [u, v], order=1, mode='nearest')
        ho, so, eo, Wo = take(A['h']), take(A['shore']), take(A['edge']), np.stack([take(w) for w in A['W']])
        inside = inside * (1 - smooth(-1.5, 1, I.shore) * smooth(.2, -.8, ho))                                   # but not its sea, where this island has land: the ledge on which one drives to the chapel, and the wall behind it
        if 'chapel' in I.lanes: R_ = I.lanes['chapel']; D_, i_ = cKDTree(R_[:, :2]).query(np.stack([X.ravel(), Y.ravel()], 1)); inside = inside * smooth(.3, 3.2, (D_ - R_[i_, 3]).reshape(X.shape))      # nor its banks, where that lane climbs over them
        h = np.where(inside > 0, mix(h, ho, inside), h)
        w = smooth(2.5, 0, np.maximum(np.abs(X + 4.75) - 9.25, np.abs(Y + 42.5) - 13)); h = np.where(w > 0, np.minimum(h, mix(h, I.h, w)), h); h = h + w * .24 * np.tanh(h / .06)     # around the cabin the chapter lays its own snow with footprints in it: the ground of the plan, which lies a little lower. A small bank of snow at the water
        t_ = np.clip(((X - 25.6) + (Y + 48.3)) / 2 / 4.4, 0, 1); w = smooth(1.9, 1.1, np.hypot(X - 25.6 - 4.4 * t_, Y + 48.3 - 4.4 * t_)); h = np.where((w > 0) & (h > 2.02), mix(h, 2.02, w), h)     # a bank of snow in the alley hid the crosswalk behind the market
        shore = mix(shore, so, inside * smooth(12, 6, np.abs(so)))
    # the road as it lies on the ground. Where it is carried by a bridge, there is ground of its own below
    firm = ~I.skip; near_ = cKDTree(road[firm][:, :2]); lies = np.flatnonzero(firm); D0, i0 = near_.query(np.stack([X.ravel(), Y.ravel()], 1)); i0 = lies[i0].reshape(N, N); edge = D0.reshape(N, N) - road[i0, 3]; gy, gx = np.gradient(h, step); slope = np.hypot(gx, gy)
    # what the ground is made of: eight weights per point
    C = climates(X, Y); W = np.zeros((8, N, N))
    for c, w in zip(KINDS, C):
        for kind, share in CLIMATES[c]['ground'].items(): W[SURFACES.index(kind)] += w * share
    def paint(kind, t):
        nonlocal W; j = SURFACES.index(kind); W = W * (1 - t); W[j] += t
    c = lambda name: C[KINDS.index(name)]; rough = noise(X, Y, 9, 41); fine = noise(X, Y, 3.4, 42); broad = noise(X, Y, 22, 43)
    paint('snow', c('alpine') * smooth(.18, .42, rough + .35 * fine + (h - 15) * .03)); paint('rock', c('alpine') * smooth(.34, .52, noise(X, Y, 6, 44)) * .9)
    paint('dirt', c('desert') * smooth(.12, .4, broad + .4 * fine)); paint('rock', c('desert') * smooth(.40, .55, noise(X, Y, 5, 45)))
    paint('rock', c('summit') * smooth(.05, .32, rough + .3 * fine)); paint('snow', c('summit') * smooth(.02, .35, broad + .5 * fine + (h - h.max() + 6) * .06))
    paint('rock', c('night') * smooth(.30, .5, rough)); paint('dirt', (c('night') + c('city')) * smooth(.28, .5, broad + .3 * fine) * .8); paint('dirt', c('coast') * smooth(.35, .6, rough) * .7)
    cold = c('winter'); low = smooth(3.2, 1.7, h); beach = smooth(5.5, 2.0, shore + noise(X, Y, 5, 12) * 1.2) * low
    paint('sand', beach * (1 - .75 * cold)); paint('rock', smooth(.72, 1.05, slope + noise(X, Y, 2.2, 13) * .22)); paint('rock', (1 - low) * smooth(3.4, 1.8, shore))
    for w in LAKES: o = lay.lake(X, Y, w); paint('sand' if not w.get('frozen') else 'snow', smooth(2.2, .6, o + noise(X, Y, 3, 46) * .8) * .9)
    for r in REGIONS:                                  # flat ground where a region stands: what people walk on
        ways = dict(harbor='cobble', city='asphalt', hackathon='asphalt', market='dirt').get(r['id'])
        if ways:
            for p in [r] + r.get('pads', []): paint(ways, smooth(1.4, -.4, inside_box(X, Y, p) + noise(X, Y, 1.7, 21) * .5) * (.9 if ways != 'dirt' else .6))
    # what the pictures ask for: a dark mouth of rock before the snow, closed snow in the whole bowl, dark shoulders along the highway, no tall grass where the climbers stand
    ds, is_ = cKDTree(road[:, :2]).query(np.stack([X.ravel(), Y.ravel()], 1)); ds, sr = ds.reshape(X.shape), road_s[is_].reshape(X.shape); low_ = np.abs(h - road[is_, 2].reshape(X.shape)) < 9
    deep = np.flatnonzero((road_s > 262) & (road_s < 345)); dc, ic = cKDTree(road[deep, :2]).query(np.stack([X.ravel(), Y.ravel()], 1)); dc, ic = dc.reshape(X.shape), deep[ic].reshape(X.shape); under = (dc < 20) & (np.abs(h - road[ic, 2]) < 11)    # the bridge crosses the canyon: below it the road above is nearer on the plan
    ds, sr, low_ = np.where(under, dc, ds), np.where(under, road_s[ic], sr), low_ | under; bowl = smooth(300, 330, sr + rough * 5) * smooth(533, 523, sr) * low_ * smooth(48, 40, ds)
    paint('rock', smooth(292, 301, sr + fine * 3) * smooth(530, 520, sr) * low_ * smooth(20, 14, ds) * (sr < 340)); grit = smooth(294, 302, sr) * smooth(332, 318, sr) * low_ * smooth(9, 5, ds + rough * 3) * smooth(-.1, .3, fine) * smooth(.55, .3, slope) * .8; paint('dirt', grit); paint('asphalt', grit * .55)
    paint('snow', bowl * smooth(.78, .52, slope + noise(X, Y, 2.2, 13) * .12) * np.clip(smooth(309, 327, sr + 7 * fine + 4 * rough), 0, 1))
    dark = smooth(921, 927, sr) * smooth(1064, 1058, sr) * smooth(15.5, 13.5, ds + rough * 1.2) * low_; paint('dirt', dark); paint('asphalt', dark * .62); paint('rock', dark * smooth(.0, .35, rough) * .6)
    g_ = inside_box(X, Y, region('mountains')); tall = (W[0] + W[1]) * smooth(2.5, .5, g_); paint('dirt', tall * smooth(.1, -.25, broad + .3 * fine)); paint('snow', (W[0] + W[1]) * smooth(2.5, .5, g_))
    camp = next((p for p in region('mountains').get('pads', []) if p.get('name') == 'basecamp'), None)
    if camp: o = inside_box(X, Y, camp); green = W[0] + W[1]; paint('snow', green * smooth(6, 3.5, o)); paint('dirt', smooth(.7, -.4, o + noise(X, Y, 1.7, 21) * .4))
    if BLOCK: W = np.where(inside > 0, mix(W, Wo, smooth(.25, .85, inside)), W)
    import sight                                       # and the circles in which a chapter wants nothing to grow
    for cx, cy, cr in sight.bare(): near_ground = smooth(cr + .5, cr - .3, np.hypot(X - cx, Y - cy) + fine * .3); green = W[0] + W[1]; paint('snow', near_ground * green * c('winter')); paint('dirt', near_ground * (W[0] + W[1]) * (1 - c('winter')))
    for v in plots().values():
        for q in v.get('surfaces', []): o = inside_box(X, Y, q) if 'w' in q else np.hypot(X - q['at'][0], Y - q['at'][1]) - q['r']; paint(q['kind'], smooth(q.get('soft', .6), 0, o + noise(X, Y, 1.7, 21) * q.get('soft', .6) * .4) * q.get('k', 1))
    fray = noise(X, Y, 1.6, 17) * .30; at = np.stack([X.ravel(), Y.ravel()], 1)
    for k_, (R, S) in lanes.items():
        D, i = cKDTree(R[:, :2]).query(at, distance_upper_bound=9); ok = np.isfinite(D); i = np.where(ok, i, 0).reshape(N, N); D = np.where(ok, D, 99.).reshape(N, N); names = [min(LANES[k_], key=lambda p: math.hypot(p[0] - a[0], p[1] - a[1]))[4] for a in R]
        for kind in sorted(set(names)): on = np.array([n == kind for n in names])[i]; paint(kind, smooth(.35, -.25, D - R[i, 3] + fray) * on)
    if os.path.exists(os.path.join(BUILD, 'occupied.npz')):      # under chapters that stand on grass there is bare ground, or the blades would grow through their floors. After the lanes, because some of them are paths of grass
        far = np.load(os.path.join(BUILD, 'occupied.npz'))['far']; green = W[0] + W[1]; paint('dirt', smooth(.45, 0, far + noise(X, Y, 1.7, 21) * .15) * smooth(.3, .7, green) * (1 - inside)) if far.shape == X.shape else print('occupied.npz belongs to another grid')
    idx = i0; kinds = np.array([road_surface(s) for s in road_s])
    for kind in sorted(set(kinds)): on = blur((kinds == kind).astype(float), 5)[idx]; paint(kind, smooth(.35 if kind != 'dirt' else .6, -.25, edge + fray * (1 if kind == 'dirt' else .25)) * on)
    # the broad color of the ground, in linear light. ground.py adds warm and cool patches
    os.makedirs(BUILD, exist_ok=True); np.savez(os.path.join(BUILD, 'island.npz'), h=h.astype('f4'), shore=shore.astype('f4'), W=W.astype('f4'), edge=edge.astype('f4'), climate=C.astype('f4'), block=inside.astype('f4'), stamp=STAMP)
    # a plan to look at
    col = np.array([[128, 158, 84], [205, 178, 104], [176, 146, 112], [92, 90, 98], [150, 142, 134], [240, 244, 250], [224, 206, 164], [150, 146, 140]], float); rgb = np.tensordot(W, col, (0, 0)); light = np.clip(.80 + (-gx * .5 - gy * .5) * .55, .45, 1.25); rgb = np.where((h > -.1)[..., None], rgb * light[..., None], np.stack([40 + 20 * np.exp(shore / 6), 70 + 50 * np.exp(shore / 6), 96 + 50 * np.exp(shore / 6)], -1))
    im = Image.fromarray(np.clip(rgb, 0, 255).astype('u1')[::-1]).resize((1536, 1536), Image.LANCZOS); g = ImageDraw.Draw(im); q = lambda x, y: ((x + SIZE / 2) / SIZE * 1536, (SIZE / 2 - y) / SIZE * 1536)
    for n, p in PLACES.items(): a = math.radians(p['rz']); g.polygon([q(p['at'][0] + u * p['w'] / 2 * math.cos(a) - v * p['d'] / 2 * math.sin(a), p['at'][1] + u * p['w'] / 2 * math.sin(a) + v * p['d'] / 2 * math.cos(a)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], outline=(230, 60, 20)); g.text(q(p['at'][0] - 3, p['at'][1] + 1), n, fill=(20, 20, 20))
    for s in range(0, int(LENGTH), 50): x, y, z, _ = road_at(s); a, b = q(x, y); g.ellipse((a - 3, b - 3, a + 3, b + 3), fill=(244, 81, 30)); g.text((a + 5, b - 5), f'{s}', fill=(0, 0, 0))
    im.save(os.path.join(BUILD, 'plan.png')); print(f'{os.path.basename(LAYOUT)}: road {LENGTH:.0f} m, highest {h.max():.1f} m, land {(h > 0).mean() * SIZE * SIZE:.0f} m2')

_grid = {}
def _load():
    if not _grid:
        _grid.update(np.load(os.path.join(BUILD, 'island.npz')))
        if str(_grid.get('stamp')) != STAMP and not os.environ.get('ANY'): _grid.clear(); raise SystemExit(f'build/island.npz belongs to another map than {LAYOUT}: run build.sh --all')
    return _grid
def sample(a, x, y):
    """Read a grid at plan points, smoothly."""
    n = a.shape[-1]; u, v = np.clip((np.asarray(x, float) + SIZE / 2) / SIZE * n - .5, 0, n - 1.001), np.clip((np.asarray(y, float) + SIZE / 2) / SIZE * n - .5, 0, n - 1.001); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j
    return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g
def _read(k, x, y): v = sample(_load()[k], x, y); return float(v) if np.ndim(v) == 0 else v
def ground(x, y):
    """Height of the ground at a plan point (numbers or arrays)."""
    return _read('h', x, y)
def from_shore(x, y): return _read('shore', x, y)
def from_road(x, y):
    """Meters from the edge of the main road. Negative on it."""
    return _read('edge', x, y)
def season_at(x, y):
    """The season of a point, as look/trees wants it."""
    C = _load()['climate']; return CLIMATES[KINDS[int(np.argmax([float(sample(c, x, y)) for c in C]))]]['season']

if __name__ == '__main__':
    if '--stamp' in sys.argv: print(STAMP)
    else: build()
