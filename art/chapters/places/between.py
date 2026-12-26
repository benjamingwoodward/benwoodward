"""The land between the chapters: islands and a lighthouse on the horizon, rock at the cliffs, woods at the borders, rails where it falls, stones with his age, one power line, gulls.
It stands only where no chapter builds: borders, cliffs, coast, sea."""
import sys, os, time; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
K = Place('between')

# where the chapters stand (from their finished models): trees, stones and rails of this file give way. So this file is built last
def taken():
    G = np.zeros((900, 900), bool); T = []
    for c in 'harbor london shanghai vancouver workshop market arctic mountains crossroads desert hackathon city observatory frame campfire'.split():
        f = os.path.join(BUILD, c + '.npz')
        if not os.path.exists(f): continue
        for _ in range(20):                                          # somebody may be writing it right now
            try: A, J = np.load(f), json.load(open(f[:-4] + '.json')); break
            except Exception: time.sleep(1)
        T += [t[1:3] for t in J.get('trees', [])]
        for n, q in J['nodes'].items():
            if n + '/P' not in A or len(A[n + '/P']) < 3: continue
            M = np.array(q['rest']); p = A[n + '/P'].reshape(-1, 3, 3); p = np.concatenate([p.mean(1), p[:, 0], (p[:, 0] + p[:, 1]) / 2, (p[:, 1] + p[:, 2]) / 2, (p[:, 0] + p[:, 2]) / 2]) @ M[:3, :3].T + M[:3, 3]
            i, j = ((p[:, 0] + 225) * 2).astype(int), ((p[:, 1] + 225) * 2).astype(int); ok = (i >= 0) & (j >= 0) & (i < 900) & (j < 900); G[j[ok], i[ok]] = True
    return G, np.array(T or [(999, 999)])
BUILD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build'); TAKEN, TREES = taken()
def free(x, y, r=2.2):
    i, j, n = int((x + 225) * 2), int((y + 225) * 2), int(r * 2); return not TAKEN[max(j - n, 0):j + n + 1, max(i - n, 0):i + n + 1].any()

# what the pictures of the chapters need to stay open: nothing of mine stands there
QUIET = [(*road_at(825)[:2], 11), (41.4, 94.2, 12), (*road_at(1240)[:2], 6)]

CANYON = [(284, -1, 8, 11), (291, -1, 7, 15), (299, -1, 9, 18), (307, -1, 7, 13), (314, -1, 6, 9), (275, 1, 6, 8), (283, 1, 7, 12), (291, 1, 6, 9), (299, 1, 6, 11)]      # road meter, side, width, height

# ---------- rock ----------
def boulder(k, x, y, z, h, r, col='slate', seed=1, lean=0, n=20, flat=.85):
    """A rock with a blunt top: the hull around points on a column that gets thinner. z is its foot."""
    q = random.Random(seed); bm = bmesh.new(); turn = q.uniform(0, 6)
    for i in range(n):
        u = (i + .5) / n; a = turn + i * 2.39996; d = r * (1.12 - .22 * u - .42 * u ** 4) * q.uniform(.86, 1.12); bm.verts.new((x + math.cos(a) * d + lean * u, y + math.sin(a) * d * flat, z + h * min(1, u * 1.04 + q.uniform(-.03, .03))))
    for i in range(7): a = turn + i * .9; d = r * q.uniform(1.0, 1.2); bm.verts.new((x + math.cos(a) * d, y + math.sin(a) * d * flat, z))
    for i in range(3): bm.verts.new((x + lean + math.cos(turn + i * 2.1) * r * .42, y + math.sin(turn + i * 2.1) * r * .4, z + h * (1 + .03 * i)))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(10), verts=bm.verts, edges=bm.edges)
    return k.add(k.object(bm, 0, 0, 0), col, m='stone', j=.03)
def crag(x, y, z, h, r, seed, col='slate', lean=0):
    """One tall rock and two that lean on it."""
    q = random.Random(seed); boulder(K, x, y, z, h, r, col, seed, lean); a = q.uniform(0, 6.28)
    for i in range(2): boulder(K, x + math.cos(a + i * 2.2) * r * .85, y + math.sin(a + i * 2.2) * r * .8, z, h * (.62 - .22 * i), r * (.75 - .12 * i), col, seed + 7 + i, 0, 15)
# sea stacks below the cliffs, close enough that nobody on the pass sees them
for i, (x, y, h, r, c) in enumerate(((-131, 21, 13, 3.0, 'slate'), (-136, 14, 7, 2.2, 'stone2'), (-122, 10, 9, 2.4, 'slate'), (-128, -46, 15, 3.0, 'stone2'), (-134, -53, 8, 2.2, 'stone2'), (-116, -88, 10, 2.6, 'stone2'), (-60, -146, 12, 2.8, 'stone'), (-67, -150, 6, 2, 'stone'), (10, -156, 14, 3.2, 'stone'), (17, -160, 8, 2.2, 'stone'),
        (100, -152, 9, 2.6, 'sand'), (154, -34, 13, 3, 'stone2'), (149, -44, 7, 2.2, 'stone2'), (156, 30, 11, 2.7, 'slate'), (151, 74, 15, 3.2, 'slate'), (156, 82, 8, 2.2, 'slate'), (118, 102, 9, 2.6, 'stone2'), (104, 124, 6, 2.2, 'stone2'), (34, 141, 4, 1.8, 'stone2'), (39, 146, 2.6, 1.5, 'stone2'))):
    if from_shore(x, y) < -1: crag(x, y, -3, h + 3, r, i + 20, c, (-1) ** i * .8)
    else: print('stack', x, y, 'stands on land', round(from_shore(x, y), 1))
# ribs of rock in the wall above home, darker where the road starts into the canyon: blocks on top of each other that follow the slope, with ledges between them
RIBS = ('#93859b', '#9f8d9f', '#8b7e93', '#a694a3')
def column(x, y, h, r, q, c):
    n = max(2, round(h / 3.1)); z = ground(x, y + r) - 1.4; top = z + h; i = 0
    while z < top - .8:
        up = min(h / n * q.uniform(.55, 1.5), top - z + .6); back = next((v for v in np.arange(y + r * 1.6, y - 26, -.25) if ground(x, v) > z + up * .5), None)
        if back is None: break
        sides = q.choice((5, 6, 7)); a0 = q.uniform(0, 6.28); ring = [(a0 + k * math.tau / sides + q.uniform(-.3, .3), q.uniform(.78, 1.14)) for k in range(sides)]; bm = bmesh.new(); tilt, w = q.uniform(-.16, .16), r * q.uniform(.86, 1.14)
        for t, m in ((-.25, 1.12), (.72, 1.0), (1, .74)):
            for a, d in ring:
                u, v = x + math.cos(a) * w * d * m, back + math.sin(a) * w * d * m * .8 - .1 * w - (t - .5) * up * .42
                while from_road(u, v) < 4.1: v -= .3                     # the road stays free
                zz = z + up * t + math.cos(a) * w * tilt + (q.uniform(-.16, .16) if t > 0 else 0); bm.verts.new((u, v, zz if t > 0 else min(zz, ground(u, v) - .5)))          # and nobody sees a block from below: its foot is in the slope
        bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(8), verts=bm.verts, edges=bm.edges)
        K.add(K.object(bm, 0, 0, 0), RIBS[(c + (q.random() < .35)) % 4], m='stone', j=.05); z += up * q.uniform(.74, .9); x += q.uniform(-.22, .22) * r; i += 1
def rib(x, y, h, r, seed):
    """Three columns that stand close together and end at different heights."""
    q = random.Random(seed); c = q.randrange(4)
    for k, (u, tall, wide) in enumerate(((0, 1, .84), (-.92, q.uniform(.42, .72), .7), (.86, q.uniform(.5, .84), .72), (q.choice((-1.6, 1.6)), .3, .55))): column(x + u * r, y, h * tall, r * wide, q, c + k % 2)
for i, (x, y, h, r) in enumerate(((-97, 86, 15, 3.2), (-84, 86.5, 17, 3.6), (-73, 86.5, 15, 3.4), (-61, 87, 16, 3.4), (-52, 88.5, 12, 2.6), (-33.5, 89.6, 13, 2.8), (-24, 91, 11, 2.8), (-12, 88.2, 15, 3.3), (1, 90.5, 12, 3), (12, 88.4, 14, 3.4), (21.5, 89.5, 12, 3))):
    z = min(ground(x + u, y + r * v) for u in (-2, 0, 2) for v in (0, 1, 1.7)) - 1.5; rib(x, y, h, r, i + 60); K.solid(x, y, r * 1.8, h=20, z=z)

# the canyon between market and Finland, the quietest stretch of the road: a few large slabs that lean back into both walls, nothing else. Their feet stand where the slope begins, never closer than 5.5 m
def slab_rock(x, y, z, w, h, d, turn, lean, col, seed):
    """One big flat rock: wide, tall, blunt on top, leaning back (toward +y before it is turned)."""
    q = random.Random(seed); f = lambda a: a * q.uniform(.88, 1.12); bm = bmesh.new()
    for u, v, t in ((-.5, 0, 0), (.5, 0, 0), (.56, .9, 0), (-.56, .9, 0), (-.46, .1, .62), (.4, .1, .7), (-.4, 1.0, .78), (.38, 1.0, .86), (-.2, .3, .97), (.16, .34, 1.02), (-.14, 1.0, 1.0), (.14, 1.0, 1.04)): bm.verts.new((f(u * w), f(v * d) + lean * t * h, t * h + (q.uniform(-.3, .3) if t else 0)))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(9), verts=bm.verts, edges=bm.edges)
    with K.at(x, y, z, turn): K.add(K.object(bm, 0, 0, 0), col, m='stone', j=.03); K.solid(0, d * .55, w * .95, d * .9, h=h)
for i, (s, side, w, h) in enumerate(CANYON):
    x0, y0, z0, t0 = road_at(s); foot = next((v for v in np.arange(5.8, 24, .4) if ground(*road_at(s, side * v)[:2]) - z0 > 1.6), None)
    if foot is None: print('canyon', s, side, 'no wall'); continue
    x, y = road_at(s, side * foot)[:2]
    if not free(x, y, .9): print('canyon', s, side, 'taken'); continue
    x, y = road_at(s, side * max(foot - 1.1, 5.6))[:2]
    slab_rock(x, y, z0 - .8, w, h, 5.2, t0 - 90 if side > 0 else t0 + 90, .2, ('slate', 'stone2', 'slate', 'granite')[i % 4], i + 5); print('canyon', s, side, 'foot', round(float(foot), 1), 'wall', round(float(ground(*road_at(s, side * (foot + 5))[:2]) - z0), 1))

# ---------- water: five falls over steps of rock, from the rim into a pool beside the road, and on into the duck pond behind home ----------
fx = -43.2; q_ = random.Random(4); line_ = [(y, ground(fx, y)) for y in np.arange(78, 96.01, .1)]
def up_to(z): return next(y for y, h in reversed(line_) if h >= z)                       # where the slope is this high
def hull_of(pts, col, seed=0):
    bm = bmesh.new(); [bm.verts.new(p) for p in pts]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(7), verts=bm.verts, edges=bm.edges)
    K.add(K.object(bm, 0, 0, 0), col, m='stone', j=.05)
FALLS = []; y_ = 94.7                                                                   # from below: foot (y, z), edge (y, z), middle, width of the rock, width of the water, turn toward the west
for drop, dx, wide, w, turn in ((3.7, -.2, 5.0, 1.15, 18), (5.9, .55, 6.2, 1.0, 8), (4.6, -.75, 4.4, .85, 20), (6.2, .65, 5.2, .75, -6), (3.4, -.3, 3.4, .6, 10)):
    z0_ = ground(fx, y_) if FALLS else 5.55; top_ = z0_ + drop; FALLS.append((y_, z0_, top_, fx + dx, wide, w, turn)); y_ = up_to(top_)
for i, (y0, z0_, z1, x0, wide, w, turn) in enumerate(FALLS):
    back = up_to(z1) - 1.2; c, s_ = math.cos(math.radians(turn)), math.sin(math.radians(turn)); at = lambda u, v, z: (x0 + u * c - v * s_, y0 + u * s_ + v * c, z); jag = lambda a=.22: q_.uniform(-a, a)
    front = [(-.5, -.55), (-.33, .0), (-.14, .12), (.14, .12), (.30, -.08), (.5, -.7)]; low = lambda u, v: min(z0_ - .7, ground(*at(u, v, 0)[:2]) - .6)
    pts = [at(u * wide + jag(), v + jag(.10), z1 + (jag(.10) if abs(u) > .2 else -.02)) for u, v in front] + [at(u * wide * 1.06, v + .42, low(u * wide * 1.06, v + .42)) for u, v in front] + [at(u * wide * .9, back - y0, z1 - .05) for u in (-.5, 0, .5)] + [at(u * wide, back - y0 + .8, low(u * wide, back - y0 + .8)) for u in (-.5, .5)]
    hull_of(pts, RIBS[i % 4])
    # on both sides rocks in front of each other, every one with a face of its own: broad ones that keep the water between them, and pieces that have come down and lean on them
    for side in (-1, 1):
        tall = (i + (side > 0)) % 2; h_ = z1 + (.5 if tall else 1.7) + jag(.3); u0 = side * (w + .5 + q_.uniform(.0, .3)); u1 = side * wide * q_.uniform(.54, .66); o = q_.uniform(.35, .95); mid = (u0 + u1) / 2; zm = z0_ + (z1 - z0_) * q_.uniform(.35, .65)
        hull_of([at(u, v, z) for u, v, z in ((u0, o - .55, h_ - .6), (mid + jag(.3), o - .35, h_ + jag(.3)), (u1, o - 1.1, h_ - 1.1), (u0, o - 2.4, h_), (u1, o - 2.6, h_ - .5), (mid, o - 2.8, h_ + .3), (u0, o + .25, zm + jag(.4)), (mid + jag(.4), o + .62, zm + jag(.7)), (u1 * 1.08, o - .35, zm - .6))]
                + [at(u, v, low(u, v)) for u, v in ((u0, o + .4), (mid, o + .8), (u1 * 1.12, o), (u0, o - 2.4), (u1 * 1.1, o - 2.6))], RIBS[(i + 1 + (side > 0)) % 4])
        for n_ in range(2):
            uu, vv, hh, rr = side * (w + 1.2 + n_ * 1.3 + jag(.3)), o + .75 + jag(.2) - .5 * n_, (z1 - z0_) * q_.uniform(.18, .44) + .7, q_.uniform(.7, 1.15); x_, y__ = at(uu, vv, 0)[:2]
            if from_road(x_, y__) > rr + 1.4: a0 = q_.uniform(0, 6); hull_of([(x_ + math.cos(a0 + k * 1.05) * rr * q_.uniform(.8, 1.2), y__ + math.sin(a0 + k * 1.05) * rr * .8, min(z0_, ground(x_, y__)) - 1) for k in range(6)] + [(x_ + math.cos(a0 + .4 + k * 1.4) * rr * .62, y__ - .25 + math.sin(a0 + .4 + k * 1.4) * rr * .5, z0_ - .1 + hh * q_.uniform(.7, 1.08)) for k in range(4)], RIBS[(i + n_) % 4])
    # the water: it bends over the edge and falls in front of the rock, in tongues of three kinds, and foams where it lands
    curve = ((-.75, z1 + .10), (.05, z1 + .08), (.30, z1 - .12), (.42, z1 - .7), (.50, (z1 + z0_) / 2), (.56, z0_ - .05))
    for u, hw, out, end, col in ((0, w, 0, 0, 'sky'), (-.58 * w, .22 * w, .07, .10, 'white'), (.05 * w, .17 * w, .08, .34, 'white'), (.64 * w, .20 * w, .07, 0, 'white'), (-.24 * w, .10 * w, .07, .5, 'ice'), (.34 * w, .11 * w, .07, .18, 'ice')):
        V = []; stop = z0_ + end * (z1 - z0_)
        for j, (v, z) in enumerate(curve): z = max(z, stop); k_ = 1 + .10 * j * (hw == w) + jag(.05); V += [at(u - hw * k_, v + out + .10, z + out * (j < 2)), at(u + hw * k_, v + out + .10, z + out * (j < 2))]
        K.mesh(V, [(j * 2, j * 2 + 1, j * 2 + 3, j * 2 + 2) for j in range(len(curve) - 1)], col=col, smooth=70, m='plain')
    for u, v, r in ((-.9, .75, .34), (-.35, .95, .44), (.3, .9, .40), (.85, .7, .33)): K.ball(r * (.75 + .25 * w), at=at(u * w, v, z0_ + .05), k=(1.25, .8, .5), col='white', n=2)
    if i: V = []; x1, y1 = FALLS[i - 1][3], FALLS[i - 1][0]; far_ = [at(0, .6, 0)[:2], ((at(0, .6, 0)[0] + x1) / 2 + jag(.3), (y0 + .6 + y1) / 2), (x1, y1 - .55)]
    if i:                                                                               # over the step below, to its edge
        for k_, (hw, col, dz) in enumerate(((1.0, 'sky', .06), (.22, 'white', .10))):
            V = [p for j, (x, y) in enumerate(far_) for p in ((x - hw * w * (1.1 + .1 * j), y, FALLS[i - 1][2] + dz), (x + hw * w * (1.1 + .1 * j), y, FALLS[i - 1][2] + dz))]; K.mesh(V, [(0, 1, 3, 2), (2, 3, 5, 4)], col=col, smooth=70, m='plain')
top = FALLS[-1]; K.mesh([(top[3] - .55, top[0] - .6, top[2] + .09), (top[3] + .55, top[0] - .6, top[2] + .09), (top[3] + .45, 76.6, ground(fx, 76.6) + .1), (top[3] - .45, 76.6, ground(fx, 76.6) + .1)], [(0, 1, 2, 3)], col='sky', smooth=70, m='plain')
# what falls: bright streaks, one length apart, so that they can jump back without anybody seeing it
LEN = 1.3
with K.part('fall'):
    for y0, z0_, z1, x0, wide, w, turn in FALLS:
        c, s_ = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        for k_, u in enumerate((-.75, -.15, .42)):
            z = z1 - .35 - .43 * k_
            while z - .7 - LEN > z0_ - .5: K.box(.13 * (.7 + .4 * w), .03, .7, at=(x0 + u * w * c - .72 * s_, y0 + u * w * s_ + .72 * c, z - .7), rot=(0, 0, turn), col='white', b=0); z -= LEN
K.act('fall', 'keys', loop=.46, keys=[{'t': 0, 'at': (0, 0, 0), 'flow': 1}, {'t': .46, 'at': (0, 0, -LEN)}])
y0, z0_, z1, x0, *_ = FALLS[0]; K.spot('fall', x0, y0 + 1, z0_ + 1.5); K.solid(fx, y0 - 1.2, 6.2, 3.2, h=9, z=3)
ps = min(range(120, 170), key=lambda s: math.dist(road_at(s)[:2], (fx, 97))); side_ = 1 if math.dist(road_at(ps, 3)[:2], (fx, 90)) < math.dist(road_at(ps, -3)[:2], (fx, 90)) else -1
print('the falls: road meter', ps, [(round(y, 1), round(float(a), 1), round(float(b), 1)) for y, a, b, *_ in FALLS], 'road', round(road_at(ps)[2], 1))
rim = [(x0 + 2.5 * math.cos(a) * (1 + .08 * math.sin(a * 3)), y0 + .75 + 1.0 * math.sin(a)) for a in (i * math.tau / 14 for i in range(14))]                       # the pool, level, with stones around it
K.mesh([(x0, y0 + .75, z0_)] + [(x, y, z0_) for x, y in rim], [(0, i + 1, (i + 1) % 14 + 1) for i in range(14)], col='sky', smooth=70, m='plain')
for i, (x, y) in enumerate(rim):
    if y > y0 + .3: K.rock(.40 + .14 * (i * 5 % 3), at=(x, y + .12, z0_ - .28), k=(1.25, .8, .8), col=('stone', 'stone2', 'granite')[i % 3], n=10, b=0, seed=i)
for s_ in (1, -1):                                                # under the road, and over the meadow into the duck pond
    x, y, h, t = road_at(ps, s_ * 3.15)
    with K.at(x, y, h, t): K.box(1.9, .4, .6, at=(0, 0, -.18), col='stone', m='stone', b=.04)
ex, ey = road_at(ps, -side_ * 3.6)[:2]; brook = [(ex + (-43 - ex) * t + .5 * math.sin(t * 5), ey + (109.6 - ey) * t) for t in (0, .2, .4, .6, .8, 1)]; V = []
for i, (x, y) in enumerate(brook): V += [(x - .55, y, ground(x - .55, y) + .07), (x + .55, y, ground(x + .55, y) + .07)]
K.mesh(V, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(brook) - 1)], col='sky', smooth=70)
for x, y, k_ in ((-46.6, 93.4, .7), (-39.6, 94.2, .8), (-46.3, 88.4, .7), (-39.9, 86.0, .75)): K.tree('bush', x, y, k_, z=ground(x, y))

# ---------- the horizon: the small islands of the first island, taken along. North and west stay empty, there the next island is drawn ----------
def isle(box, to, turn=0):
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2; a = math.radians(turn); c, s = math.cos(a), math.sin(a); n = len(K.meta['spots']); K.bring('isles', at=(to[0] - (c * cx - s * cy), to[1] - (s * cx + c * cy)), h=0, turn=turn, inside=box, prefix=f'isle{len(K.nodes)}_')
    for q in json.load(open(os.path.join(OLD_BUILD, 'isles.json')))['spots']:
        x, y, z = q['at']
        if q['id'].startswith('tree_') and box[0] <= x <= box[2] and box[1] <= y <= box[3]: K.tree(q['id'].split('_')[1], to[0] + c * (x - cx) - s * (y - cy), to[1] + s * (x - cx) + c * (y - cy), 1, z=z)
isle((176, -112, 234, -72), (190, 128), 40)                       # the lighthouse: straight ahead on the road to the market, and again at night over the hall
isle((160, -56, 272, 12), (246, 8), 90)                           # long, wooded: the horizon beside the highway
isle((94, -80, 144, -54), (186, -96))
isle((34, -142, 72, -114), (30, -206), 20)                        # the summer house, seen between the houses of Texas
isle((-172, -182, -82, -134), (-74, -238), 10)
isle((-38, -122, -8, -102), (-168, -104), 30)                     # the islet with the seals, off Wall Street
beam = next(n for n in K.nodes if n.endswith('beacon')); K.act(beam, 'spin', axis=(0, 0, 1), seconds=9)

# ---------- rails where the edge falls ----------
def rail(s0, s1, side):
    n = max(1, round((s1 - s0) / 3.2)); P_ = [road_at(s0 + (s1 - s0) * i / n, side * 3.45) for i in range(n + 1)]
    for i, (x, y, z, t) in enumerate(P_):
        if i < n:
            x2, y2 = P_[i + 1][:2]; l = math.hypot(x2 - x, y2 - y)
            with K.at((x + x2) / 2, (y + y2) / 2, z - .3, math.degrees(math.atan2(y2 - y, x2 - x))): K.solid(0, 0, l, .25, h=1.2)
        with K.at(x, y, min(z, ground(x, y) + .4) if abs(ground(x, y) - z) < 1 else z, t): K.box(.17, .17, .98, at=(0, 0, -.12), col='walnut', b=0)
    for h in (.42, .74):
        for a, b in zip(P_, P_[1:]):
            l = math.hypot(b[0] - a[0], b[1] - a[1]); K.box(.09, l + .1, .16, at=((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + h), rot=(math.degrees(math.atan2(b[2] - a[2], l)), 0, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) - 90), col='driftwood', b=0)
for s0, s1, side in ((618, 698, 1), (1161, 1178, 1)): rail(s0, s1, side)          # the bridge and the highway (hackathon) and the pass (observatory) bring their own

# ---------- stones with his age: each says how old he is where the next chapter begins ----------
def stone(s, side, words, z=0):
    s, side = next(((s + d, q) for d in (0, -2, 2, -4, 4, -6, 6, -9, 9) for q in (side, -side) if free(*road_at(s + d, q)[:2], .7)), (s, side)); x, y, h, t = road_at(s, side)
    if not free(x, y, .8): print('stone', words, 'stands in something')
    with K.at(x, y, max(ground(x, y), h - .35) + z, t + (8 if side < 0 else -8)):
        K.solid(0, 0, .9, .45, h=1.4)
        K.slab([(-.42, -.3), (.42, -.3), (.42, 1.02), (.3, 1.26), (.1, 1.36), (-.1, 1.36), (-.3, 1.26), (-.42, 1.02)], .34, col='granite', b=0, m='stone')
        if words: K.text(words, .62, d=.06, at=(0, -.19, .74), col='navy', font='bold')
for s, side, a in ((11.5, -4.5, '0'), (134, -4.0, '6'), (208, 3.9, '10'), (261, -4.0, '19'), (527, -4.0, '21'), (817, 3.9, '22'), (1234, -4.0, '23')): stone(s, side, a)
x, y, z, t = lane_at('pencil', 11.5, 2.9)                         # and one without a number, beside the bridge that is not finished
with K.at(x, y, ground(x, y), t - 8): K.solid(0, 0, .9, .45, h=1.4); K.slab([(-.42, -.3), (.42, -.3), (.42, 1.02), (.3, 1.26), (.1, 1.36), (-.1, 1.36), (-.3, 1.26), (-.42, 1.02)], .34, col='white', b=0, m='stone')

# ---------- one power line: from the last house of Texas along the outer coast to the hall ----------
poles = []
for y in np.arange(-84, 70, 17.5):
    good = [x for x in np.arange(118, 156, .5) if from_shore(x, y) > 1.6 and from_road(x, y) > (14 if y > -40 else 7) and all(np.min(np.hypot(R[:, 0] - x, R[:, 1] - y) - R[:, 3]) > 1.6 for R, _ in lanes.values())]
    if good: want = poles[-1][0] if poles else 130; poles.append((min(good, key=lambda x: abs(x - max(want, 131))), float(y)))
poles.append((124.5, 82.0)); poles[:0] = [(88.5, -122.1), (105.8, -118.8), (121, -102.0)]; print('poles', [(x, round(y), round(ground(x, y), 1)) for x, y in poles])
tops = []
for i, (x, y) in enumerate(poles):
    if not i: tops.append((x, y, ground(x, y) + 8.6, .3)); continue             # the last pole of the street in Texas, which stands already
    a, b = poles[max(i - 1, 0)], poles[min(i + 1, len(poles) - 1)]; t = math.atan2(b[1] - a[1], b[0] - a[0]); g = ground(x, y); top = max(g + 8.2, 30.5 if y > -20 else 28); K.cyl(.17, top - g + .7, at=(x, y, g - .5), r2=.11, col='walnut', n=6, b=0); K.solid(x, y, .45, h=9, z=g)
    with K.at(x, y, top, math.degrees(t) - 90):
        for z, w in ((-.5, 2.5), (-1.3, 1.9)): K.box(w, .12, .13, at=(0, 0, z), col='walnut', b=0)
    tops.append((x, y, top - .36, t))
for a, b in zip(tops, tops[1:]):
    for s in (-1.15, 0, 1.15):
        p, q = [np.array((v[0] + math.sin(v[3]) * s, v[1] - math.cos(v[3]) * s, v[2])) for v in (a, b)]; K.tube([tuple(p + (q - p) * u - np.array((0, 0, 1.3 * 4 * u * (1 - u)))) for u in (0, .17, .33, .5, .67, .83, 1)], .035, col='graph', n=3, round=False)

# ---------- woods that hide what comes next ----------
S = K.scatter
S(['spruce', 'pine'], -84, 92, 9, 16, away=4, seed=2); S(['spruce', 'pine'], -66, 90, 8, 12, away=4, seed=3)                                     # harbor to workshop, foot of the wall
S(['birch', 'oak'], 25.5, 112, 6, 7, away=3.6, seed=4); S(['birch', 'oak'], 14, 95, 7, 8, away=3.6, seed=5); S(['oak', 'bush'], 29, 95, 6, 6, away=3.6, seed=6)      # the last trees of the garden
S(['pine', 'spruce'], 88, 112, 11, 20, away=5, seed=7); S(['pine', 'spruce'], 96, 96, 9, 14, away=5, seed=8); S(['pine'], 60, 134, 10, 9, seed=9)               # behind the depot: no light and no view after its last lamp
for i, x in enumerate(range(-92, 40, 6)): S(['pine', 'spruce', 'birch'], x, 82 + 1.5 * (i % 3), 4, 2, away=4, seed=20 + i, k=.8)                                    # on the ledges of the wall
S('spruce', 74, 54, 5, 7, away=4, seed=44)   # inner lip, canyon spur: Finland sees no hall and no city
S(['spruce', 'pine'], 38, 14, 7, 9, away=4.5, seed=45); S(['spruce', 'pine'], 55, 14, 5, 6, away=4.5, seed=46)                                       # Finland to the valley
S(['pine', 'spruce'], 98, -30, 7, 10, away=8, seed=47); S(['pine', 'spruce'], 92, -52, 8, 12, away=5, seed=48); S(['pine', 'oak'], 76, -78, 9, 10, away=4.5, seed=49)   # above the climb
S('bush', 48, -70, 9, 9, away=3.4, seed=51)                                                    # out onto the plateau
S(['oak', 'mesquite'], 24, -109, 5, 6, away=4, seed=52); S(['mesquite', 'oak'], 24, -132, 9, 11, away=4, seed=53); S('mesquite', 4, -140, 10, 9, seed=54)   # the crest that hides Texas
S('mesquite', 96, -86, 8, 6, away=5, seed=55); S('mesquite', 118, -118, 8, 7, away=4, seed=56); S('mesquite', 62, -146, 18, 9, away=5, seed=57)
S(['oak', 'poplar'], -62, -128, 14, 14, away=5, seed=58); S(['oak', 'pine'], -98, -108, 12, 11, away=5, seed=59); S(['pine'], -101, -62, 14, 12, away=4.5, seed=60)          # behind Wall Street
S(['pine', 'spruce'], 138, 84, 10, 14, away=5, seed=61); S('pine', 133, 28, 5, 4, away=5, seed=62); S(['pine', 'spruce'], 120, 92, 10, 14, away=5, seed=63)                 # behind the parking lot
S(['pine'], -8, 137.5, 12, 6, away=8, seed=64); S('bush', -40, 141, 16, 12, away=5, seed=65); S(['oak', 'birch'], 2, 143, 1, 0); S(['pine', 'birch'], 44, 131, 9, 9, seed=66)   # the north shore
S(['pine', 'bush'], -76, 30, 8, 7, away=5, seed=67)                                                                                              # below the last ring, low

BARE = [b[:3] for C in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'views.json')))['chapters'].values() for b in C.get('bare', [])]        # what the views need free
before = len(K.meta['trees']); K.meta['trees'] = [t for t in K.meta['trees'] if all((t[1] - a) ** 2 + (t[2] - b) ** 2 > (r + .8) ** 2 for a, b, r in BARE)]; K.meta['trees'] = [t for t in K.meta['trees'] if abs(t[1]) > 175 or abs(t[2]) > 165 or (free(t[1], t[2], 1.2 if t[0] == 'bush' else 2.2) and np.min(np.hypot(TREES[:, 0] - t[1], TREES[:, 1] - t[2])) > 2.4)]; K.meta['trees'] = [t for t in K.meta['trees'] if all(math.hypot(t[1] - u, t[2] - v) > r for u, v, r in QUIET)]; print('trees', before, '->', len(K.meta['trees']))

# ---------- gulls ----------
def gulls(name, cx, cy, z, r, seconds, n=3, turn=1, k=1.0):
    with K.part(name, cx + r, cy, z):
        for i in range(n):
            with K.at((i - (n - 1) / 2) * 2.6, -abs(i - (n - 1) / 2) * 2.2 - .7 * (i % 2), .5 * (i % 2), rz=6 * i, k=k):
                K.mesh([(0, .55, 0), (.13, 0, .06), (0, -.62, .02), (-.13, 0, .06), (0, 0, -.12)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 3, 1), (1, 3, 2)], col='white', smooth=0)
                for s in (1, -1): K.mesh([(0, .22, .04), (s * .75, .2, .34), (s * 1.5, -.12, .16), (s * .72, -.08, .3), (0, -.16, .04)], [(0, 1, 3, 4), (1, 2, 3)], col='white', smooth=0, mods=[thicken(.03)])
    K.act(name, 'path', points=[(cx + math.cos(a * turn) * r, cy + math.sin(a * turn) * r * .7, z + 1.4 * math.sin(a * 2)) for a in (i * math.tau / 20 for i in range(21))], seconds=seconds)
gulls('gulls_home', -34, 150, 12, 17, 26); gulls('gulls_cove', -132, 58, 17, 13, 24, 2, -1); gulls('gulls_pass', -92, 104, 38, 20, 32, 3); gulls('gulls_highway', 134, -26, 33, 20, 30, 3, -1); gulls('gulls_bay', -40, -40, 16, 24, 38, 3)
K.save()
