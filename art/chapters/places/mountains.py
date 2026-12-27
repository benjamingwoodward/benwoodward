"""One more lap: the track of 52 laps under the horn, the pencil that keeps count, lift, expedition base, lake, climb and the finish of Helsinki."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import blocks
from place import *
from kit import PALETTE
import parts as P
K = Place('mountains'); R = region('mountains'); s0 = ring_s('mountains'); CX, CY = R['at']; TZ = float(ground(CX, CY)); r = random.Random(52)
F = lambda points: [[round(float(c), 3) for c in p] for p in points]                                       # plain numbers, for what the browser gets
# the last snow of the winter lies around the track and in front of the lift. The first grass grows further up, where the road climbs
for x, y, q, k in ((66, -14, 21, .96), (62, 6, 13, .96), (52, 14, 9, .9), (79, 6, 6, .8), (76, -34, 9, .7)): K.soil('snow', x, y, r=q, soft=4.5, k=k)

def drape(points, w0, w1=None, up=.07, step=1.2, col='signal', m='glass', side=0):
    """A flat ribbon on the ground along these points."""
    q = []
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        n = max(1, int(math.hypot(bx - ax, by - ay) / step)); q += [(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) for i in range(n)]
    q.append(points[-1]); v, f = [], []; w1 = w0 if w1 is None else w1
    for i, (x, y) in enumerate(q):
        a, b = q[max(i - 1, 0)], q[min(i + 1, len(q) - 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; w = (w0 + (w1 - w0) * i / (len(q) - 1)) / 2
        for k in (1, -1): px, py = x - dy / l * (w * k + side), y + dx / l * (w * k + side); v.append((px, py, float(ground(px, py)) + up))
        if i: j = i * 2; f.append((j - 2, j - 1, j + 1, j))
    K.mesh(v, f, col=col, m=m)

def hoop(r0, w, up=.08, col='white', n=72):
    v = [(CX + math.cos(i / n * 2 * math.pi) * q, CY + math.sin(i / n * 2 * math.pi) * q, TZ + up) for i in range(n) for q in (r0, r0 + w)]
    K.mesh(v, [(2 * i, 2 * i + 1, (2 * i + 3) % (2 * n), (2 * i + 2) % (2 * n)) for i in range(n)], col=col)

# ---------------------------------------------------------------- the rock: facets over every steep face, a sharp peak, a hanging glacier
def g_(x, y): return float(ground(x, y))
def tip(x, y): return math.exp(-((x - 100.2) ** 2 + (y + 3.5) ** 2) / 26) * 7.0                             # the horn gets its point
SUN = np.array((-.80, -.56, .22))                                                                        # where the first light comes from: faces toward it are light and warm, the others dark and cool
kinds = {k: [] for k in ('sunny', 'warm', 'cool', 'dark', 'snow', 'shade', 'ice', 'sky')}
TINT = dict(sunny='#d9b896', warm='#b08f78', cool='#7d7682', dark='#55535f', snow='snow', shade='#c3d2ea', ice='ice', sky='sky')
def slab(q, kind=None, snowy=.80):
    """One big face, one color. q: its corners, counterclockwise from outside."""
    q = [tuple(map(float, a)) for a in q]; n = sum(np.cross(np.subtract(q[i], q[0]), np.subtract(q[i + 1], q[0])) for i in range(1, len(q) - 1)); n = n / (np.linalg.norm(n) + 1e-9); lit = float(n @ SUN)
    if kind is None: kind = ('snow' if lit > .05 else 'shade') if n[2] > snowy else 'sunny' if lit > .55 else 'warm' if lit > .22 else 'cool' if lit > -.12 else 'dark'
    elif kind == 'white': kind = 'snow' if lit > .0 else 'shade'
    for i in range(1, len(q) - 1): kinds[kind] += [q[0], q[i], q[i + 1]]
WALL = (586, 668)
def open_(x, y, m=.3): return all(np.min(np.hypot(Rl[:, 0] - x, Rl[:, 1] - y) - Rl[:, 3]) > m for Rl, _ in lanes.values())
def strata(at, S, foot, reach, ds, high=3.6, lean=.55):
    """The rock beside a road: beds of stone, one large face high, with snow on every step. at(s, off) → a point beside it."""
    cols = []
    for i, s in enumerate(np.arange(*S, ds)):
        s = min(s + r.uniform(-.18, .18) * ds, S[1]); offs = np.arange(foot, reach, .15); pts = [at(s, o) for o in offs]; hs = np.maximum.accumulate([g_(p[0], p[1]) for p in pts]); z0 = float(hs[0]); push = .55 if i % 2 else 0
        col = []
        for k in range(5):
            z = z0 + high * k * (1 + .13 * ((i * 7) % 3 - 1)); j = int(np.argmax(hs >= z)) if hs[-1] >= z else None
            if j is None: z = float(hs[-1]) + .05; j = int(np.argmax(hs >= hs[-1] - .02))
            o = max(offs[j] - .25 - push, foot); x, y = at(s, o)[:2]; o2 = max(o + lean, foot); x2, y2 = at(s, o2)[:2]
            col.append(((x, y, z - (.6 if k == 0 else 0)), (x2, y2, z)))                                     # foot of this bed, and the edge of the step below it
        cols.append(col)
    for a, b in zip(cols, cols[1:]):
        for k in range(4):
            lo, hi = (a[k][0], b[k][0]), (b[k + 1][0], a[k + 1][0]); up = [(p[0], p[1], p[2] + .22) for p in hi]
            if (lo[0][2] + lo[1][2]) / 2 > (hi[0][2] + hi[1][2]) / 2 - .5: continue
            mid = lambda p, q, u: (p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u)
            # the bed stands out from the step above: its upper edge lies over its own foot, the step behind it is snow
            e = [(lo[1][0] * .62 + hi[0][0] * .38, lo[1][1] * .62 + hi[0][1] * .38, up[0][2]), (lo[0][0] * .62 + hi[1][0] * .38, lo[0][1] * .62 + hi[1][1] * .38, up[1][2])]
            chk = [mid(lo[0], lo[1], .5), mid(e[0], e[1], .5), lo[0], lo[1]]
            if any(from_road(*p[:2]) < .4 or not open_(*p[:2]) for p in chk): continue
            slab([lo[0], lo[1], e[0], e[1]]); slab([e[1], e[0], up[0], up[1]], 'white')
strata(lambda s, o: road_at(s, -o), WALL, 3.15, 17, 5.6)
el = lane_length('expedition'); sg = 1 if lane_at('expedition', el * .6, 3)[0] > lane_at('expedition', el * .6, 0)[0] else -1
strata(lambda s, o: lane_at('expedition', s, sg * o), (15.0, el - 6), 2.5, 10, 5.2, high=3.1)

# the horn: ridges and gullies in turn, four storeys and a white tip. Every face is a wall of a house or larger
HX, HY = 99.4, -3.8; PK = (99.2, -4.0, 49.5); AN = [math.radians(a) for a in (8, 44, 74, 106, 138, 160, 181, 203, 226, 241, 258, 292, 328)]; RIDGE = (0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0)
def out(a, z):
    """How far the horn reaches at this height in this direction."""
    c, s = math.cos(a), math.sin(a)
    for q in np.arange(16, .4, -.1):
        x, y = HX + c * q, HY + s * q
        if g_(x, y) + tip(x, y) >= z: return q
    return .5
def reach_(a, q):
    while q > 2 and (from_road(HX + math.cos(a) * q, HY + math.sin(a) * q) < .6 or not open_(HX + math.cos(a) * q, HY + math.sin(a) * q, .5) or (HX + math.cos(a) * q < 88.4 and 2 < HY + math.sin(a) * q < 10.5)): q -= .1
    return q
horn = []
for i, a in enumerate(AN):
    west = math.cos(a) < -.15; base = 13.0 if math.cos(a) < -.6 else 16.0 if west else 26.6
    if west:                                                                                              # down to the road, where it has a foot
        q = reach_(a, 15.5); zb = g_(HX + math.cos(a) * q, HY + math.sin(a) * q) - .5
    else: q = min(out(a, 28.2) + 3.2, next((v for v in np.arange(3, 20, .1) if from_road(HX + math.cos(a) * v, HY + math.sin(a) * v) < 1.0), 20)); zb = min(26.2, g_(HX + math.cos(a) * q, HY + math.sin(a) * q) - .5)      # the highway runs along this side
    col = [(q, zb)]
    for k, z in enumerate((zb + (44.5 - zb) * u for u in (.30, .56, .80, 1))):
        o = out(a, min(z, 43.8)) + (1.5, 1.25, .95, .6)[k] * (1 if RIDGE[i] else .25); z += (1.3 if RIDGE[i] else -.9) * (1, .8, .9, .5)[k]; o = min(o, col[-1][0] - .45); col.append((max(o, .55), z))
    horn.append([list(v) for v in col])
at_ = lambda i, k: (HX + math.cos(AN[i]) * horn[i][k][0], HY + math.sin(AN[i]) * horn[i][k][0], horn[i][k][1])
for _ in range(20):                                                                                      # no ground may look out of a face: push its corners until the land lies behind it
    for i in range(len(AN)):
        j = (i + 1) % len(AN)
        for k in range(1, 5):
            for u in (.25, .5, .75):
                for w in (0, .3, .6):
                    p = [sum(c) for c in zip(*([v * f for v in at_(a, b)] for a, b, f in ((i, k, (1 - u) * (1 - w)), (j, k, u * (1 - w)), (i, k - 1, (1 - u) * w), (j, k - 1, u * w))))]
                    if g_(p[0], p[1]) > p[2] - .1:
                        for a in (i, j): horn[a][k][0] = min(horn[a][k][0] + .12, horn[a][k - 1][0] - (.15 if k == 1 else 1.5))
horn = [[at_(i, k) for k in range(5)] for i in range(len(AN))]
for i in range(len(AN)):
    a, b = horn[i], horn[(i + 1) % len(AN)]
    for k in range(4): slab([a[k], b[k], b[k + 1], a[k + 1]], 'white' if k == 3 and RIDGE[i] else None, snowy=.72)
    m1, m2 = (tuple(p[4][c] * .52 + PK[c] * .48 + (.25 if c == 2 and w else 0) for c in range(3)) for p, w in ((a, RIDGE[i]), (b, RIDGE[(i + 1) % len(AN)])))
    slab([a[4], b[4], m2, m1], 'white' if i % 3 != 1 else None); slab([m1, m2, PK], 'white')
# the hanging glacier: four broken steps of ice in the gully over the ring, three times as wide below as above
def ice(z, w):
    a = math.radians(181 + (z - 28) * .35); o = out(a, z) + 1.5; c, s = math.cos(a), math.sin(a); return [(HX + c * o - s * w * t, HY + s * o + c * w * t, z + abs(t) * .5) for t in (1, .33, -.36, -1)]
IZ = [(17.4, 6.2), (21.4, 5.2), (26.2, 3.9), (30.2, 3.0), (35.0, 1.9), (38.4, 1.0)]; JI = {(k, j): (r.uniform(-.7, .7), r.uniform(-.5, .9)) for k in range(6) for j in range(4)}
def jit(k, ps): return [(p[0] + JI[k, j][0], p[1] + JI[k, j][0] * .6, p[2] + JI[k, j][1] * (.4 if k == 0 else 1)) for j, p in enumerate(ps)]
for k, ((z, w), (z2, w2)) in enumerate(zip(IZ, IZ[1:])):
    lo, back = jit(k, ice(z, w)), jit(k + 1, ice(z2, w2)); hi = [(p[0] * .5 + q[0] * .5 - .35, p[1] * .6 + q[1] * .4, q[2] - .35 - .35 * (j % 2)) for j, (p, q) in enumerate(zip(lo, back))]
    for j in range(3): slab([lo[j], lo[j + 1], hi[j + 1], hi[j]], 'sky' if j == 1 else 'ice'); slab([hi[j], hi[j + 1], back[j + 1], back[j]], 'white')
    slab([lo[3], (lo[3][0] + 3.0, lo[3][1], lo[3][2]), (hi[3][0] + 3.0, hi[3][1], hi[3][2]), hi[3]], 'sky'); slab([(lo[0][0] + 3.0, lo[0][1], lo[0][2]), lo[0], hi[0], (hi[0][0] + 3.0, hi[0][1], hi[0][2])], 'ice')

lo = jit(0, ice(*IZ[0]))
for j in range(3): slab([(lo[j + 1][0] + 3, lo[j + 1][1], lo[j + 1][2] + .8), (lo[j][0] + 3, lo[j][1], lo[j][2] + .8), lo[j], lo[j + 1]][::-1], 'sky')      # its broken underside, over the road

# the other steep land, in the same large faces
G = 4.6; X0, X1, Y0, Y1 = 50, 106.5, -80, 54; nx, ny = int((X1 - X0) / G), int((Y1 - Y0) / G); grid = {}
for i in range(nx + 1):
    for j in range(ny + 1):
        x, y = X0 + i * G + r.uniform(-1.0, 1.0), Y0 + j * G + r.uniform(-1.0, 1.0); h = max(g_(x + a, y + b) for a in (-.9, 0, .9) for b in (-.9, 0, .9)); slope = math.hypot(g_(x + 2, y) - g_(x - 2, y), g_(x, y + 2) - g_(x, y - 2)) / 4
        grid[i, j] = (x, y, h + (.55 if (i + j) % 2 else .1) * min(slope, 1), slope)
def free(x, y):
    if from_road(x, y) < 1.2 or from_shore(x, y) < .5: return False
    if x > 60 and y > 44: return False                                                                   # the mouth of the canyon belongs to the next chapter's first view
    if x > 97 and y < 13: return False                                                                  # the highway of the hackathon runs along here
    s, d = near(x, y)
    if WALL[0] - 27 < s < WALL[1] and d < 11: return False                                              # done above
    if math.hypot(x - HX, y - HY) < 12.5 and x < 104: return False
    if (x > 97.5 and 11 < y < 33) or (86 < x and -42 < y < -10): return False
    if (x < 74 and y < -29) or (x > 84 and y > 41): return False                                        # the hall of the hackathon stands there
    if not open_(x, y, .9): return False
    return all(float(np.hypot((x - w['at'][0]) / (w['rx'] + 1), (y - w['at'][1]) / (w['ry'] + 1))) > 1 for w in L['lakes'])
for i in range(nx):
    for j in range(ny):
        q = [grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]]
        if sum(a[3] for a in q) / 4 < .5: continue
        if not all(free(q[a][0] * (1 - u) + q[(a + 1) % 4][0] * u, q[a][1] * (1 - u) + q[(a + 1) % 4][1] * u) for a in range(4) for u in (0, .33, .67)): continue
        slab([a[:3] for a in q], snowy=.83)
for k, v in kinds.items():
    if v: K.mesh(v, [(a, a + 1, a + 2) for a in range(0, len(v), 3)], col=TINT[k], m='snow' if k in ('snow', 'shade') else 'ice' if k in ('ice', 'sky') else 'stone')
for s in np.arange(577, 668, 2.6):                                                                       # the wall is solid. No fallen rock at its foot: it would stick in the wall, where no light comes to it, and look like black strokes
    x, y, h, t = road_at(s, -4.1)
    if open_(x, y, 1.2) and from_road(x, y) > .9: K.solid(x, y, 1.9, h=2, z=g_(x, y))
for a in range(9):                                                                                       # nobody drives into the foot of the horn
    a = math.radians(150 + a * 10); q = reach_(a, 16) - .6; x, y = HX + math.cos(a) * q, HY + math.sin(a) * q
    if open_(x, y, 1.5): K.solid(x, y, 1.9, h=2, z=g_(x, y))
# the wind has pushed one soft bank of snow against the horn, down to the frozen water. Rocks or single drifts there would be black or look like eggs
foot = np.array([horn[4][0][:2]] + [horn[i][0][:2] for i in (5, 6, 7, 8)] + [(89.25, -15.2), (88.85, -16.4), (88.7, -17.7)]); foot[0] = foot[1] + (foot[0] - foot[1]) * .25
long = np.r_[0, np.cumsum(np.hypot(*np.diff(foot, axis=0).T))]; at = np.linspace(0, long[-1], int(long[-1] / .62)); line = np.stack([np.interp(at, long, foot[:, c]) for c in (0, 1)], 1)
for _ in range(3): line[1:-1] = (line[:-2] + line[1:-1] * 2 + line[2:]) / 4
way = np.gradient(line, axis=0); way /= np.hypot(*way.T)[:, None]; side = np.stack([way[:, 1], -way[:, 0]], 1); side *= np.sign(-side[:, :1])                     # toward the road
v, f = [], []; across = ((-.95, 1.06), (-.5, 1.0), (-.12, .84), (.22, .58), (.5, .33), (.78, .12), (1, -.1))
for k, ((x, y), (u, w)) in enumerate(zip(line, side)):
    wide = min(max(from_road(x, y) - .15, .3), 1.5); up = (.86 + .2 * math.sin(k * .83) + .12 * math.sin(k * 2.1 + 1)) * min(1, (k + 1) / 5, (len(line) - k) / 5)
    for d, h in across: q = d * (wide if d > 0 else 1); v.append((x + u * q, y + w * q, g_(x + u * q, y + w * q) + (h * up if h > 0 else h)))
n = len(across)
for k in range(len(line) - 1):
    for j in range(n - 1): f.append((k * n + j, k * n + j + 1, (k + 1) * n + j + 1, (k + 1) * n + j))
K.mesh(v, f, col='snow', smooth=80, m='snow')
# where the horn and the wall meet, a gully runs down to the road. In winter the water in it stands still: ribs of ice, wide at the foot, with a breath of their own light because the sun never gets in there
rise = np.array([13.4, 14.5, 15.7, 16.9, 18.1, 19.3, 20.5, 21.7, 22.8]); ribs = 18; frozen = {}
def rib(j, k):
    u = j / ribs; y = -17.5 + 3.5 * (1 - .52 * (k / 8) ** .8) * u - .15 * (k / 8); stands = (.3 if j % 2 else 0) * (1 - .5 * k / 8) + .16 * math.sin(j * 1.9 + k * .9)
    return (88.87 + (rise[k] - 14) * .305 - stands, y, rise[k] + .16 * math.sin(j * 2.3))
for j in range(ribs):
    tone = ('ice', '#cfe6f0', '#a9d0e2', '#dcedf4', '#bcdbe8', '#94c1d8')[(j // 2 * 5 + j // 6) % 6]
    for k in range(8 - (j // 2 * 3) % 4 // 2):
        a, b, c, d = rib(j, k), rib(j + 1, k), rib(j + 1, k + 1), rib(j, k + 1); frozen.setdefault(tone, []).extend([a, b, c, a, c, d])
for tone, v in frozen.items(): K.mesh(v, [(a, a + 1, a + 2) for a in range(0, len(v), 3)], col=tone, m='ice', glow=.05)
K.solid(89.2, -15.8, 1.7, 3.5, h=3, z=g_(88.6, -16))
for x, y, q, c in ((88.3, 5.7, 1.5, 'warm'), (87.8, 3.6, 1.2, 'sunny'), (87.7, 1.5, .9, 'cool')):      # what the horn has thrown down, where the track to the camp turns off
    if open_(x, y, q * .9) and from_road(x, y) > q * .8 + .2: K.rock(q, at=(x, y, g_(x, y) - .2), k=(1.15, 1, .95), col=TINT[c], n=10, seed=int(x * 3), b=0); K.solid(x, y, q * 2, h=3, z=g_(x, y))
    else: print('no room for a rock at', x, y)
for x, y, q in ((52.6, 16.8, .8), (57.5, 18.2, .5), (50.5, -29.5, .8), (72.6, -31.2, .6)): K.rock(q, at=(x, y, g_(x, y)), k=(1.2, 1, .7), col='stone2', n=9, seed=int(x * 7), b=0); K.solid(x, y, q * 1.8, h=2, z=g_(x, y))

# meltwater: down the wall, under the road, into the swimmer's lake
WF = (87.2, -40.6); wz = [(90.0, -41.6), (88.6, -41.1), WF]
v = []; 
for x, y in wz: h = g_(x, y); v += [(x + .3, y - .75, h + .75), (x - .3, y + .75, h + .75)]
K.mesh(v, [(0, 1, 3, 2), (2, 3, 5, 4)], col='ice', m='ice'); K.ball(1.2, at=(WF[0] - .8, WF[1] + .2, g_(*WF) - .1), k=(1.2, 1.4, .4), col='snow', n=2)
bx, by, bh, bt = road_at(612)
drape([(86.2, -40.4), (83.0, -40.6), (81.8, -40.6)], 1.3, 1.0, col='sky'); drape([(74.9, -41.2), (71.5, -42.2), (67.5, -42.0), (64.0, -42.6), (60.8, -43.6)], 1.0, 1.9, col='sky')
for sx in (1, -1):
    x, y, h, t = road_at(612, sx * 3.0)
    with K.at(x, y, h, t): K.box(.35, 3.0, .75, at=(0, 0, -.2), col='stone', m='stone')

# ---------------------------------------------------------------- the track
hoop(8.45, 4.0, up=.055, col='#e2b58c'); hoop(8.25, .2, up=.075); hoop(12.45, .2, up=.075); hoop(10.4, .09, up=.075, col='cream')      # pale packed gravel: the first thing the sun finds
K.cyl(8.25, .07, at=(CX, CY, TZ), col='snow', n=48, b=0, m='snow')                                       # the last snow of the winter lies on the infield. It is the page the pencil writes on
for i in range(40):                                                                                      # worn edge: stones that mark the loop
    a = i / 40 * 2 * math.pi; q = 12.95
    x, y = CX + math.cos(a) * q, CY + math.sin(a) * q
    if min(np.min(np.hypot(Rl[:, 0] - x, Rl[:, 1] - y)) for n, (Rl, _) in lanes.items() if n in ('tracklink', 'trackout')) > 2.7: K.box(.34, .26, .2, at=(x, y, TZ), rot=(0, 0, math.degrees(a) + r.uniform(-20, 20)), col='granite', m='stone', b=0)
A0 = math.radians(-20)                                                                                   # the finish line: right behind the way in, before the way out, so one lap crosses it twice
with K.part('line', CX, CY, TZ):
    with K.at(rz=-20): K.box(4.0, .5, .05, at=(10.4, 0, .08), col='paper', b=0)
    with K.at(rz=-20):
        for i in range(8): K.box(.5, .5, .05, at=(8.65 + i * .5, .5 if i % 2 else -.5, .08), col='graph', b=0)
K.act('line', 'keys', when='ring', keys=[{'t': .5, 'show': 0}, {'t': .55, 'show': 1}])

VIEW = 135                                                                                               # the grass inside is a page. It is read from the ring: x to the right, y away
BUNDLE, FIRST, UP, GAP = 2.4, -5.9, 2.4, .5
def stroke(n):
    """Lap n (0 to 51) → foot and head of its stroke on the page."""
    b, k = divmod(n, 5); row, c = divmod(b, 5); y = (2.75, -.75, -4.2)[row]; x = FIRST + c * BUNDLE
    return ((x + k * GAP, y - UP / 2), (x + k * GAP + .05, y + UP / 2)) if k < 4 else ((x - .28, y - UP * .34), (x + 3 * GAP + .32, y + UP * .34))
T0, T1 = 1.0, 5.2; when = lambda n: T0 + (T1 - T0) * n / 52
with K.at(CX, CY, TZ, VIEW):
    def bars(name, list_, wide, high, col):
        """Flat bars in one piece, one after the other: the browser shows as many of them as it is told, see `ink` in acts.js."""
        v, f = [], []
        for (ax, ay), (bx_, by_) in list_:
            l = math.hypot(bx_ - ax, by_ - ay); ux, uy = (bx_ - ax) / l, (by_ - ay) / l; o = len(v); v += [(x + uy * wide / 2 * s, y - ux * wide / 2 * s, z) for z in (.07, high) for x, y, s in ((ax, ay, 1), (bx_, by_, 1), (bx_, by_, -1), (ax, ay, -1))]
            f += [tuple(o + i for i in q) for q in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
        with K.part(name): K.mesh(v, f, col=col, m='sign')
    lines = [stroke(n) for n in range(52)]
    bars('strokes', lines, .34, .17, 'graph'); K.act('strokes', 'keys', when='ring', keys=[{'t': T0, 'ink': 0, 'flow': 1}, {'t': T1, 'ink': 1}])
    bars('own', lines, .46, .31, '#2f62c8'); K.act('own', 'free', shadow=False, lines=[[round(float(c), 2) for q in l for c in q] for l in lines])                          # the laps of whoever drives them, in the blue of the drawings
    # the pencil, as tall as a house. Its point is its origin
    with K.part('pencil'):
        with K.at(rx=-24, k=.82):
            K.cyl(.02, .55, r2=.13, col='graph', n=6, b=0); K.cyl(.13, .7, at=(0, 0, .55), r2=.42, col='pine', n=6, b=0); K.cyl(.42, 6.2, at=(0, 0, 1.25), col='gold', n=6, b=0); K.cyl(.44, .5, at=(0, 0, 7.45), col='silver', n=12, b=0); K.cyl(.42, .7, at=(0, 0, 7.95), col='rose', n=12, b=.05)
    page = lambda x, y: ((x - CX) * math.cos(math.radians(VIEW)) + (y - CY) * math.sin(math.radians(VIEW)), -(x - CX) * math.sin(math.radians(VIEW)) + (y - CY) * math.cos(math.radians(VIEW)))
    inner, outer = (page(CX + math.cos(A0) * q, CY + math.sin(A0) * q) for q in (8.4, 12.4))
    keys = [{'t': 0, 'at': (*outer, .12)}, {'t': .6, 'at': (*inner, .12)}, {'t': .85, 'at': (-6.2, 1.5, 1.2)}]
    for n in range(52): a, b_ = stroke(n)[::-1] if n % 5 < 4 else stroke(n); keys += [{'t': round(when(n), 3), 'at': (*a, .1)}, {'t': round(when(n + .62), 3), 'at': (*b_, .1)}]
    keys += [{'t': T1 + .2, 'at': (3.2, -4.6, 1.0), 'rx': 0}, {'t': T1 + .6, 'at': (5.0, -5.4, .4), 'rx': -20}, {'t': T1 + .85, 'at': (5.0, -5.4, .42), 'rx': -65}]
    K.act('pencil', 'keys', when='ring', keys=keys)

RUNNER = {**blocks.YOU, 'top': 'shirt', 'sleeve': .5, 'legs': 'shorts', 'trousers': '#3b4a66', 'shoes': '#f6f1e6', 'sole': '#ef6a2c', 'bib': '#3b4254'}      # in yellow, as always. Drawn 1.8 times as large
def runs(x, legs):
    K.moves('', legs, at=(x, 0, .08), k=1.8, own=False, step=dict(hip=(0, -.03, .90), pelvis=(0, 0, 0), feet=((-.09, .17, .10, -2, 30), (.09, .17, .10, 2, 30))), pose='runs', **RUNNER)
with K.part('runs', CX, CY, TZ, rz=-20):                                                                     # clockwise, as one drives in, with a little dust behind
    runs(10.4, {'left leg': 'leg_l', 'right leg': 'leg_r'}); [K.ball(q * 1.8, at=(10.4 - sx * 1.8, y_ * 1.8, .08 + z_ * 1.8), k=(1, 1.3, .8), col='#efe0cc', n=2) for q, sx, y_, z_ in ((.17, .05, .75, .12), (.24, -.12, 1.3, .22), (.2, .1, 1.95, .3))]
with K.part('mate', CX, CY, TZ): runs(9.1, {'left leg': 'mate_l', 'right leg': 'mate_r'})                      # gets up again and runs beside whoever drives the loop
for n in ('mate', 'mate_l', 'mate_r'): K.act(n, 'free', reach=2)
K.act('leg_l', 'swing', axis=(1, 0, 0), by=38, seconds=.42); K.act('leg_r', 'swing', axis=(1, 0, 0), by=-38, seconds=.42)
K.act('runs', 'keys', when='ring', keys=[{'t': 0, 'show': 1}, {'t': .9, 'rz': 0}, {'t': T1 + .1, 'rz': -1080}, {'t': T1 + .12, 'show': 1}, {'t': T1 + .14, 'show': 0}])
with K.at(CX, CY, TZ, VIEW):
    with K.part('done', -2.5, -6.4, .32), K.at(k=1.5):                                                       # over to the last row, to fall into it like its third stroke. The chest breathes, and the left arm can greet
        f = people.Figure(K, pose='lies', thumb=(.7, 0, .7), **RUNNER); f.head(); f.leg(-1); f.leg(1); f.arm(-1); f.flush(); S = [float(v) for v in f.shoulder(1)]
        with K.part('chest', 0, 0, 1.12), K.at(0, 0, -1.12): f.garment(); f.flush()
        with K.part('thumb', *S), K.at(*(-v for v in S)): f.arm(1); f.flush()
for n in ('chest', 'thumb'): K.act(n, 'free')
fx, fy = page(CX + math.cos(A0) * 10.4, CY + math.sin(A0) * 10.4)
K.act('done', 'keys', when='ring', keys=[{'t': T1 + .1, 'show': 0, 'at': (fx + 2.5, fy + 6.4, 0)}, {'t': T1 + .14, 'show': 1}, {'t': T1 + .5, 'at': (0, 0, 0), 'rx': 0}, {'t': T1 + .8, 'rx': 0 - 88}])
with K.at(CX, CY, TZ, -20):                                                                              # posts and tape
    for q in (8.0, 12.8): K.cyl(.07, 1.5, at=(q, 0, 0), col='white', n=8, b=0); K.ball(.12, at=(q, 0, 1.55), col='gold', n=2)
    for n, q, w in (('tape0', 8.0, 1), ('tape1', 12.8, -1)):                                             # the tape. It hangs there only for the last lap of somebody who drives all of them
        with K.part(n, q, 0, 1.2): K.box(2.42, .03, .17, at=(w * 1.2, 0, 0), col='orange', b=0, m='sign')
        K.act(n, 'free', reach=3)
with K.at(CX, CY, TZ, VIEW):
    with K.at(-6.6, 1.0, 0, 10):                                                                         # the lap board: two cards on hooks
        for sx in (1, -1): K.box(.16, .16, 3.7, at=(sx * 1.45, .12, 0), col='oak', m='wood'); K.tube([(sx * 1.45, .2, 2.2), (sx * 1.45, 1.3, 0)], .06, col='oak', n=6)
        K.box(3.1, .16, 2.15, at=(0, .12, 1.45), col='walnut', m='boards'); K.box(3.5, .5, .12, at=(0, .1, 3.7), rot=(-10, 0, 0), col='oak', m='wood'); K.counter('laps', 2.75, 1.5, (0, .02, 2.38)); K.text('LAPS', .34, at=(0, .02, 3.27), col='cream', font='wide'); K.lamp(0, -.5, 3.6, r=5, p=.5); [K.solid(sx * 1.45, .3, .5, 1.0) for sx in (1, -1)]
    K.act('laps', 'count', when='ring', wait=T0, start=0, end=52, seconds=T1 - T0, even=True)
    with K.at(5.6, 15.4, 0, -14):                                                                         # a stand for spectators. Nobody came
        for i in range(3): K.box(8.4, .62, .10, at=(0, i * .8, .45 + i * .5), col='pine', m='wood'); K.box(8.4, .3, .08, at=(0, i * .8 - .42, .18 + i * .5), col='plank', m='wood')
        for sx in (-3.9, 0, 3.9): K.box(.12, 2.3, .10, at=(sx, .8, .06), col='char'); K.tube([(sx, 0, .1), (sx, 1.7, 1.5)], .06, col='char', n=6); K.box(.1, .1, 1.45, at=(sx, 1.75, 0), col='char')
        K.box(.5, .4, .1, at=(-2.0, .8, 1.05), rot=(0, 0, 20), col='mustard'); 
        with K.part('cup', -1.4, .74, 1.13): K.cyl(.10, .26, at=(-.13, 0, 0), rot=(0, 90, 0), col='sky', n=9, b=0)
        K.act('cup', 'free', reach=4)
        K.solid(0, .8, 8.6, 2.6, h=3)
    with K.at(-9.2, 13.0, 0, 30):                                                                         # cups
        K.solid(0, 0, 2.5, .9, h=1); K.box(2.4, .8, .07, at=(0, 0, .85), col='white', b=0)
        for sx in (-1, 1): K.box(.07, .7, .85, at=(sx, 0, 0), col='char', b=0)
        for i in range(12): K.cyl(.06, .15, at=(-1.0 + i % 6 * .38, -.2 + .35 * (i // 6), .92), r2=.08, col='paper', n=7, b=0)
for i, (a, off) in enumerate(((-66, 3.9), (100, 4.4), (200, 4.9))):                                       # three lamps. It is still night at the start, and one after the other goes out when the sun is there
    x, y = CX + math.cos(math.radians(a)) * 14.2, CY + math.sin(math.radians(a)) * 14.2
    with K.on(x, y), K.part(f'post{i}'): K.solid(0, 0, .4); K.cyl(.09, 5.6, col='char', n=8, b=0); K.box(1.5, .3, .14, at=(-.6, 0, 5.6), rot=(0, 0, a), col='char'); K.lamp(-.9 * math.cos(math.radians(a)), -.9 * math.sin(math.radians(a)), 5.45, r=11, p=1.5, halo=1.3); K.meta['lamps'][-1]['carried'] = 1
    K.act(f'post{i}', 'keys', when='ring', keys=[{'t': 0, 'light': 1}, {'t': off, 'light': 1}, {'t': off + .35, 'light': 0}])
with K.on(79.8, -21.5, rz=170):                                                                           # at the way in
    for sx in (1, -1): K.box(.14, .14, 2.9, at=(sx * 1.7, .06, 0), col='oak', m='wood')
    K.solid(0, 0, 4.3, .3, h=3); K.box(4.3, .1, 1.75, at=(0, -.07, 1.0), col='white', m='boards', glow=.42); K.lamp(0, -.8, 3.1, r=5, p=.5); K.text('SCENIC LOOP', .58, .05, at=(0, -.145, 2.2), col='navy', font='bold', space=1.1); K.text('HALF A MILE', .5, .05, at=(0, -.145, 1.46), col='navy', font='bold', space=1.1)

# ---------------------------------------------------------------- the lift and the run
B = [66, 3.5, 11.8]; TOP = [77.4, 37.4, float(ground(77.4, 37.4))]; dx, dy = TOP[0] - B[0], TOP[1] - B[1]; span = math.hypot(dx, dy); LT = math.degrees(math.atan2(dy, dx)) - 90; ox, oy = dy / span * 1.5, -dx / span * 1.5; HIGH = 7.1; cx_, cy_ = dy / span * 2.8, -dx / span * 2.8
with K.on(B[0], B[1], rz=LT):
    K.box(4.6, 4.6, .3, at=(0, -.6, -.1), col='concrete'); K.box(4.2, 3.4, 2.7, at=(-3.6, -1.2, 0), col='falu', m='boards'); K.box(4.8, 4.0, .18, at=(-3.6, -1.2, 2.75), rot=(6, 0, 0), col='char'); K.box(4.6, 3.8, .24, at=(-3.6, -1.2, 2.92), rot=(6, 0, 0), col='snow', m='snow')
    with K.at(-3.6, -2.9): K.window(0, 1.0, 1.7, 1.1)
    with K.at(-1.5, -1.2, 0, 90): K.window(-.4, 1.0, 1.2, 1.1)
    K.cyl(.28, 4.6, at=(0, 0, 0), col='steel', n=10, b=0); K.cyl(1.55, .22, at=(0, 0, 4.6), col='graph', n=20, b=0); K.box(1.2, 3.2, .9, at=(0, -.4, 4.85), col='white', b=.1); K.lamp(1.8, -1.8, 3.2, r=6, p=.7); K.solid(-3.6, -1.2, 4.4, 3.6); K.solid(0, 0, .8)
with K.at(TOP[0], TOP[1], TOP[2], LT): K.box(4.0, 3.6, .3, at=(0, .3, -.15), col='concrete'); K.cyl(.32, HIGH, col='steel', n=10, b=0); K.cyl(1.55, .22, at=(0, 0, HIGH), col='graph', n=20, b=0); K.box(1.2, 3.0, .8, at=(0, .4, HIGH + .22), col='white', b=.1); K.box(3.1, .22, .26, at=(1.5, 0, HIGH - .42), col='steel', b=0); K.tube([(0, 0, HIGH - 2.2), (2.3, 0, HIGH - .4)], .08, col='steel', n=6); K.solid(0, 0, .8)
mast = []
for t in (.62, ):
    x, y = B[0] + dx * t, B[1] + dy * t; z = B[2] + 4.7 + (TOP[2] + HIGH - B[2] - 4.7) * t + 1.1; g0 = float(ground(x, y)); mast.append((x, y, z))
    with K.at(x, y, g0 - .4, LT): K.solid(0, 0, .8); K.cyl(.34, z - g0 + .4, r2=.2, col='steel', n=10, b=0); K.box(5.1, .28, .3, at=(.6, 0, z - g0 + .25), col='steel'); K.box(.22, 1.3, .22, at=(2.8, 0, z - g0 + .5), col='graph'); [K.box(.22, 1.3, .22, at=(sx * 1.5, 0, z - g0 + .5), col='graph') for sx in (1, -1)]
way = [(B[0], B[1], B[2] + 4.7), *mast, (TOP[0], TOP[1], TOP[2] + HIGH + .1)]
up_, down = [(x + ox, y + oy, z + .1) for x, y, z in way], [(x - ox, y - oy, z + .1) for x, y, z in way]
cars = [(x + cx_, y + cy_, z + .1) for x, y, z in way]                                                    # the line that lifts cars
for q in (up_, down, cars): K.tube(q, .045, col='black', n=5)
with K.at(B[0] + cx_, B[1] + cy_, B[2], LT): K.solid(0, 0, .5); K.box(.9, .9, .3, col='concrete'); K.cyl(.16, 4.8, col='steel', n=8, b=0); K.tube([(0, -1.9, .1), (0, 0, 4.6)], .07, col='steel', n=6)
ring_ = up_ + [(TOP[0] + dx / span * 1.5, TOP[1] + dy / span * 1.5, TOP[2] + HIGH + .2)] + down[::-1] + [(B[0] - dx / span * 1.5, B[1] - dy / span * 1.5, B[2] + 4.8)]
for i in range(2):
    with K.part(f'chair{i}', B[0], B[1], B[2] + 4.7):
        K.box(.1, .1, 1.9, at=(0, 0, -1.9), col='steel', b=0); K.box(1.7, .6, .1, at=(0, 0, -2.45), col='falu', b=.03); K.box(1.7, .09, .7, at=(0, -.3, -2.4), col='falu', b=.03); K.box(1.7, .08, .08, at=(0, 0, -1.9), col='steel', b=0)
        for sx in (1, -1): K.box(.08, .5, .08, at=(sx * .85, .0, -2.1), col='steel', b=0); K.box(.07, .07, .55, at=(sx * .85, -.02, -2.4), col='steel', b=0)
    K.act(f'chair{i}', 'free', reach=80, **(dict(ring=F(ring_)) if i == 0 else {}))
lx, ly, _, lt = lane_at('snowboard', 3.2, 0); PX, PY, PZ = cars[-1]; gl = math.hypot(lx - PX, ly - PY); gu, gv = (lx - PX) / gl, (ly - PY) / gl       # the rail leads to the ledge at the top of the run
ga = math.degrees(math.atan2(gv, gu)); far = gl + next(d for d in (4 + i / 4 for i in range(40)) if float(ground(lx + gu * d, ly + gv * d)) > PZ + 1)                 # it ends in the rock, so that no mast stands between the car and whoever looks at it
with K.at(PX, PY, PZ, ga):
    for sy in (.32, -.32): K.box(far + .8, .12, .14, at=(far / 2, sy, .5), col='steel', b=0)
    K.box(far + .8, .16, .16, at=(far / 2, 0, .06), col='graph', b=0); n_ = 12
    for i in range(n_): a, b_ = far * i / n_, far * (i + 1) / n_; K.tube([(a, .32 if i % 2 else -.32, .56), (b_, -.32 if i % 2 else .32, .56)], .04, col='steel', n=5); K.box(.08, .72, .08, at=(a, 0, .3), col='steel', b=0)
    K.box(.5, 1.5, 1.4, at=(far - .5, 0, -.35), col='concrete', b=.06)
HOOK = .10; hx, hy, hz = (cars[0][i] + (cars[1][i] - cars[0][i]) * HOOK / .62 for i in range(3)); hg = g_(hx, hy)          # where a car can hang on: between the road and the valley station
with K.part('trolley', hx, hy, hz):
    for sy in (.32, -.32): K.cyl(.15, .1, at=(-.05, sy, .07), rot=(0, 90, 0), col='graph', n=12, b=0)
    K.box(.16, .95, .16, at=(0, 0, -.22), col='orange', b=.03); K.box(.24, .24, .22, at=(0, 0, -.42), col='gold', b=.03)
with K.part('rope', hx, hy, hz - .4): K.cyl(.032, 1, at=(0, 0, -1), col='black', n=6, b=0)
with K.part('sling', hx, hy, hg + 3.6):                                                                  # its origin is the eye that the rope holds. Four straps to the rails of a roof
    K.tube([(math.cos(a) * .13, 0, math.sin(a) * .13 - .13) for a in (i / 10 * 2 * math.pi for i in range(10))], .035, col='steel', n=5, closed=True); K.box(.95, .09, .09, at=(0, 0, -.34), col='orange', b=.02)
    for sx in (1, -1):
        for sy in (1, -1): K.tube([(sx * .44, 0, -.31), (sx * .66, sy * .85, -1.32)], .028, col='gold', n=5); K.box(.1, .1, .12, at=(sx * .66, sy * .85, -1.38), col='steel', b=0)
for n in ('trolley', 'rope', 'sling'): K.act(n, 'free', reach=60, **(dict(way=F([(hx, hy, hz), *cars[1:], (lx, ly, PZ)])) if n == 'trolley' else {}))
K.spot('hook', hx, hy, hg); K.spot('ledge', lx, ly, g_(lx, ly))
v = [(hx + math.cos(a / 28 * 2 * math.pi) * q, hy + math.sin(a / 28 * 2 * math.pi) * q) for q in (2.55, 2.85) for a in range(28)]      # a landing on the snow, and what it is good for
K.mesh([(x, y, g_(x, y) + .07) for x, y in v], [(a, 28 + a, 28 + (a + 1) % 28, (a + 1) % 28) for a in range(28)], col='orange', m='sign')
with K.on(hx + 3.5, hy - .9, rz=-138):
    for sx in (1, -1): K.box(.1, .1, 2.2, at=(sx * .72, .05, 0), col='oak', m='wood')
    K.solid(0, 0, 1.7, .3, h=2); K.box(1.9, .09, 1.02, at=(0, 0, 1.2), col='white', m='boards', glow=.35); K.text('LIFT', .5, .05, at=(0, -.07, 1.92), col='navy', font='wide'); K.text('CARS WELCOME', .2, .04, at=(0, -.07, 1.42), col='navy', font='wide')
SB = lane_length('snowboard')
for s in np.arange(12, SB - 3.5, 2.0):                                                                    # banks of snow
    for sd in (2.9, -2.9):
        x, y, h, t = lane_at('snowboard', s, sd)
        if from_road(x, y) > 3.6: K.ball(r.uniform(.8, 1.15), at=(x, y, g_(x, y) - .1), k=(1.0, 1.35, .55), rot=(0, 0, t), col='snow', n=1, m='snow')
for i, s in enumerate((9, 17, 25, 33, 41)):
    side = 1 if i % 2 else -1; x, y, h, t = lane_at('snowboard', s, side * 2.4)                          # beside the way: see ASIDE in src/world/places/lift.js
    with K.at(x, y, g_(x, y), t): K.cyl(.035, 1.5, col='white', n=6, b=0); K.box(.55, .04, .36, at=(side * .28, 0, 1.1), col='navy' if side > 0 else 'gold', b=0)
x, y, _, _ = lane_at('snowboard', 12, -1.55)
with K.part('boarder', x, y, g_(x, y) + .1):
    K.box(1.5, .3, .05, at=(0, 0, 0), rot=(0, 0, 68), col='gold', b=0)
    K.figure(0, 0, 68, z=.05, pose='glides', top='parka', col='#ef7f3a', trim='#fbf0dc', hood=1, trousers='#4a5673', legs='wide', boots=1, shoes='#5b6275', gloves='#3f8f8a', hat=('helmet', '#3f8f8a'), hair='long', color='chestnut',
             hip=(.02, .10, .68), pelvis=(0, 10, 0), chest=(14, 16, 0), head=(46, -4, 0), feet=((-.29, 0, 0, -16, 0), (.29, 0, 0, 16, 0)), hands=((-.60, -.02, 1.12), (.62, -.12, .98)), grip=((-1, 0, .1), (1, -.2, -.2)), knees=1.4)
K.act('boarder', 'free', reach=60)                                                                       # goes when somebody comes over the bridge, and once more when somebody follows: src/world/places/lift.js

# ---------------------------------------------------------------- the expedition base and its overlook
E = lane_length('expedition')
# two ski tracks go from the road around the ring to the hut
for side in (.19, -.19): drape([(63.2, 13.0), (65.4, 11.4), (68.2, 9.0), (69.4, 6.2), (68.8, 3.2), (66.9, .6)], .13, .13, up=.05, step=.7, col='#7c93c6', m='plain', side=side)
for i, s in enumerate(np.arange(5, E - 3, 6.5)):                                                         # marker flags up the slope
    x, y, h, t = lane_at('expedition', s, 2.7 if i % 2 else -2.7)
    if from_road(x, y) > 3.2:
        with K.at(x, y, g_(x, y), t): K.cyl(.04, 1.9, col='pine', n=6, b=0); K.mesh([(0, 0, 1.85), (.75, .1, 1.62), (0, 0, 1.4)], [(0, 1, 2)], col='orange'); K.mesh([(0, 0, 1.85), (.75, .1, 1.62), (0, 0, 1.4)], [(2, 1, 0)], col='orange')
def rib(R_, h, a, n=8): return [(math.cos(math.radians(a)) * R_ * math.cos(t), math.sin(math.radians(a)) * R_ * math.cos(t), h * math.sin(t)) for t in (math.pi * i / n for i in range(n + 1))]
for x, y, q in ((79.8, 31.2, 3.4), (84.2, 35.0, 3.8)):                                                    # packed gravel under the camp: nothing grows into the picture
    v = [(x + math.cos(a / 16 * 2 * math.pi) * q * w, y + math.sin(a / 16 * 2 * math.pi) * q * w) for w in (1, .5) for a in range(16)] + [(x, y)]; K.mesh([(a, b, g_(a, b) + .06) for a, b in v], [(a, (a + 1) % 16, 16 + (a + 1) % 16, 16 + a) for a in range(16)] + [(16 + a, 16 + (a + 1) % 16, 32) for a in range(16)], col='#cdb79c', m='plain')
with K.on(79.8, 31.2, rz=-190), K.at(0, 0, .95):                                                                           # the orange tent
    K.solid(0, 0, 4.8, h=3); K.cyl(2.75, 2.2, at=(0, 0, -2.2), col='plank', n=12, m='wood', b=0)
    K.lathe([(0, 1.95), (.9, 1.8), (1.65, 1.35), (2.1, .7), (2.25, 0)], col='orange', n=12, m='cloth', glow=.55)          # somebody is in there with a lamp: at dusk it is a lantern that one sees from the road
    for a in (0, 60, 120): K.tube(rib(2.3, 2.0, a), .05, col='cream', n=5)
    with K.at(0, -2.0, 0): K.slab([(-.62, 0), (.62, 0), (.5, .95), (0, 1.35), (-.5, .95)], .1, at=(0, .02, 0), rot=(76, 0, 0), col='lamp', glow=.8, b=0); K.box(1.7, 1.0, .06, at=(0, -.6, 0), col='mustard', b=0)
    K.lamp(0, -2.9, .9, r=7, p=1.0); P.lantern(K, at=(1.0, -2.7, 0)); K.lamp(0, .4, 1.5, r=9, p=1.5, size=.5, halo=2.3, color='orange')
    for sx in (-.35, -.05): K.box(.16, .36, .14, at=(sx, -2.55, .06), col='walnut'); K.box(.16, .16, .34, at=(sx, -2.45, .06), col='walnut')
    for a in range(0, 360, 60): x, y = math.cos(math.radians(a + 30)) * 3.1, math.sin(math.radians(a + 30)) * 3.1; K.tube([(x * .62, y * .62, 1.1), (x, y, .02)], .025, col='white', n=4)
with K.on(83.7, 34.5, rz=24):                                                                            # table with the map, a crate, rope and ice axes
    K.solid(0, 0, 2.2, 1.1, h=2); K.box(2.0, 1.0, .07, at=(0, 0, .78), col='pine', m='wood'); [K.box(.07, .07, .78, at=(sx * .9, sy * .4, 0), col='char', b=0) for sx in (1, -1) for sy in (1, -1)]
    K.box(1.5, .8, .03, at=(-.1, 0, .85), rot=(0, 0, 4), col='paper', b=0); K.tube([(-.7, -.2, .9), (-.3, .1, .9), (.0, -.1, .9), (.4, .22, .9)], .02, col='navy', n=4); K.cyl(.09, .1, at=(.6, -.2, .88), col='gold', n=8, b=0)
    P.crate(K, .7, at=(1.7, .5, 0), rz=12); K.lathe([(.28, 0), (.42, .12), (.28, .24)], at=(1.7, .5, .72), col='mustard', n=12)
    for sx, a in ((-1.5, 14), (-1.75, -12)): K.tube([(sx, .2, 0), (sx + a * .02, .2, 1.15)], .035, col='oak', n=6); K.tube([(sx + a * .02 - .32, .2, 1.02), (sx + a * .02, .2, 1.18), (sx + a * .02 + .25, .2, 1.12)], .035, col='steel', n=6)
with K.at(85.4, 30.4, 19.7, 204):                                                                           # an empty picture frame as big as a garage door. From the tent the mountain stands in it, and does not fit
    for sx in (1, -1): K.solid(sx * 3.1, 0, .6); K.box(.42, .3, 9.4, at=(sx * 3.1, 0, -2.6), col='oak', m='wood'); K.box(.12, .12, 7.0, at=(sx * 2.86, -.1, -.4), col='gold', b=0)
    for z in (1.0, 6.5): K.box(6.9, .3, .44, at=(0, 0, z), col='oak', m='wood')
    for sx in (1, -1): K.tube([(sx * 3.1, .1, 4.6), (sx * 3.1, 2.4, -2.2)], .1, col='oak', n=6)
with K.on(93.4, 34.7, rz=212): K.box(1.75, .1, 1.35, at=(0, .06, 1.0), col='oak', m='wood'); K.photo('ask:patagonia', 1.55, 1.15, (0, -.02, 1.68)); [K.box(.09, .09, 1.1, at=(sx * .7, .1, 0), col='oak') for sx in (1, -1)]
with K.on(86.2, 41.9): [K.rock(.55 - i * .09, at=(r.uniform(-.06, .06), r.uniform(-.06, .06), .1 + i * .42), k=(1.1, 1, .55), col=('stone', 'granite')[i % 2], n=9, seed=i + 4, b=0) for i in range(5)]
with K.on(83.2, 43.0, rz=-30):                                                                           # signpost: one done, one coming, one some day
    K.box(.14, .14, 3.1, col='oak', m='wood')
    for z, t, w in ((2.75, 'PATAGONIA 2017', 14), (2.32, 'IRONMAN', -16), (1.89, 'DENALI', 6)):
        with K.at(0, 0, z, w): K.slab([(-1.15, -.17), (.95, -.17), (1.2, 0), (.95, .17), (-1.15, .17)], .07, at=(0, -.12, 0), rot=(90, 0, 0), col='pine', b=0); K.text(t, .2, at=(-.08, -.17, -.07), col='navy', font='cond')

# ---------------------------------------------------------------- the climb: swimmer, bicycle, Helsinki
LK = [w for w in L['lakes'] if w['id'] == 'swimmer'][0]; c, s_ = math.cos(math.radians(LK['rz'])), math.sin(math.radians(LK['rz']))
def lake(a, k): x, y = LK['rx'] * k * math.cos(a), LK['ry'] * k * math.sin(a); return LK['at'][0] + x * c - y * s_, LK['at'][1] + x * s_ + y * c
with K.part('swimmer', *lake(0, .6), LK['h'] + .1):
    f = people.Figure(K, pose='lies', **{**blocks.YOU, 'top': 'sweater', 'col': '#3f5878', 'trousers': '#3f5878', 'shoes': '#f7c9a8', 'hat': ('beanie', '#ffc42e')}, head=(24, -26, 0), feet=((-.08, .10, .02, -4, 62), (.09, .02, .04, 4, 58)), hands=((-.30, .20, 1.93), (.3, 0, .8)), grip=((.2, -.5, .8), None))      # front crawl, the yellow cap first
    with K.at(0, -1.0, .0, 180, 90): f.draw(skip=('left arm',))
    for sx in (1, -1): K.mesh([(sx * .1, .7, .02), (sx * 1.15, -2.6, .02), (sx * .85, -2.7, .02)], [(0, 1, 2) if sx < 0 else (2, 1, 0)], col='snow')
    with K.part('hail', -.2, .42, .06): f.limb([people.V(0, 0, 0), people.V(-.02, .02, .27), people.V(.02, .05, .50)], [.058, .046, .034], f.col, 7); f.limb([people.V(.02, .05, .49), people.V(.03, .06, .58), people.V(.035, .06, .66)], [.030, .044, .018], f.skin, 6, .6); f.flush()      # the other arm, for whoever honks
K.act('hail', 'free')
K.act('swimmer', 'path', points=[(*lake(-i / 10 * 2 * math.pi, .62), LK['h'] + .1) for i in range(10)], seconds=46, flat=True)
for a in (.4, 2.5, 4.6): x, y = lake(a, .42); K.ball(.42, at=(x, y, LK['h'] + .12), k=(1, 1, 1.15), col='mustard', n=2)
x, y = lake(1.75, .93); q = math.degrees(math.atan2(LK['at'][1] - y, LK['at'][0] - x)) - 90
with K.at(x, y, LK['h'] + .35, q):                                                                       # a small jetty with a towel and shoes
    K.box(1.4, 4.4, .12, at=(0, .6, 0), col='plank', m='wood'); [K.cyl(.09, 1.6, at=(sx * .6, sy, -1.4), col='oak', n=6, b=0) for sx in (1, -1) for sy in (-1, 2.5)]; K.box(.5, .8, .05, at=(.3, .2, .12), rot=(0, 0, 14), col='paper', b=0); [K.box(.13, .3, .12, at=(-.4 + sx, -.4, .12), col='navy', b=0) for sx in (0, .18)]
def bicycle():
    for y in (.52, -.52): K.tube([(0, y + math.cos(i / 10 * 2 * math.pi) * .34, .35 + math.sin(i / 10 * 2 * math.pi) * .34) for i in range(10)], .035, col='black', n=4, closed=True); K.cyl(.05, .1, at=(-.05, y, .35), rot=(0, 90, 0), col='silver', n=6, b=0)
    for q in ([(0, -.52, .35), (0, -.08, .33), (0, .42, .82), (0, -.2, .86), (0, -.08, .33)], [(0, -.52, .35), (0, -.2, .86), (0, -.22, .98)], [(0, .52, .35), (0, .42, .82), (0, .40, 1.0)]): K.tube(q, .035, col='orange', n=5)
    K.tube([(-.2, .55, .96), (-.2, .42, 1.02), (.2, .42, 1.02), (.2, .55, .96)], .03, col='black', n=5); K.box(.14, .3, .06, at=(0, -.24, .98), col='black', b=0)
    # in yellow once more, low over the bars. The feet go around on their own
    K.moves('', {'left leg': 'pedal_l', 'right leg': 'pedal_r'}, turn=180, own=False, step=dict(feet=((-.10, .07, .33, 0, 8), (.10, .07, .33, 0, 8)), knees=.5),
            **{**RUNNER, 'pose': 'runs', 'hat': ('helmet', '#2f62c8'), 'shoes': '#f6f1e6', 'legs': 'shorts'}, hip=(0, .20, 1.06), pelvis=(0, 24, 0), chest=(0, 30, 0), head=(0, -44, 0), hands=((-.20, -.47, 1.05), (.20, -.47, 1.05)), knees=.5)
    for end, first in (('pedal_l', 0), ('pedal_r', 4)):
        K.act(end, 'keys', loop=.8, keys=[dict(t=i * .1, at=(0, .09 * math.sin((i + first) * math.pi / 4), .13 * math.cos((i + first) * math.pi / 4)), rx=9 * math.sin((i + first) * math.pi / 4)) for i in range(9)])
with K.part('bicycle', *road_at(612, 2.45)[:3]): bicycle()                                       # past the spot where the lane from the loop comes back onto the road
K.act('bicycle', 'free', reach=80, **{'from': 612, 'to': 662})                                           # it rides ahead of the car, half a wheel, all the way to the arch and a little beyond
fs = 640                                                                                                 # the finish of the other race, with its town on it. High enough for the camera behind the car to pass below. It stands well before the next region begins
with K.along(fs, 0):
    for sx in (1, -1):
        with K.at(sx * 3.75, 0, -.9):
            K.solid(0, 0, .9); K.box(.5, .5, .5, at=(0, 0, .6), col='concrete')
            for a in (1, -1): K.box(.09, .09, 7.8, at=(a * .2, -.2, 1), col='white', b=0); K.box(.09, .09, 7.8, at=(a * .2, .2, 1), col='white', b=0)
            for z in range(9): K.box(.46, .46, .07, at=(0, 0, 1.2 + z * .85), col='white', b=0)
        K.box(.34, .34, 1.1, at=(sx * 3.2, -.1, 2.0), col='gold' if sx > 0 else 'signal', b=.05)
    K.box(8.0, .34, 1.5, at=(0, 0, 6.35), col='#2c62b4', b=.04); K.box(8.0, .36, .1, at=(0, 0, 6.25), col='white', b=0); K.box(8.0, .36, .1, at=(0, 0, 7.85), col='white', b=0)
    for a in (0, 180):
        with K.at(rz=a): K.text('HELSINKI', 1.02, .1, at=(0, -.22, 7.1), col='white', font='wide')
    with K.part('medals', 0, 0, 6.27):                                                                   # medals, one for everybody
        for i in range(6): x = -2.5 + i; K.box(.12, .03, .55, at=(x, 0, -.55), col=('blue', 'white')[i % 2], b=0); K.cyl(.19, .05, at=(x, .03, -.67), rot=(90, 0, 0), col='gold', n=12, b=0)
    K.act('medals', 'free')
with K.along(fs + 1.5, 4.6): K.cyl(.05, 6.4, at=(0, 0, -.8), col='white', n=8, b=0); K.box(1.7, .05, 1.05, at=(.9, 0, 4.4), col='white', b=0); K.box(1.72, .07, .26, at=(.9, 0, 4.8), col='#2c62b4', b=0); K.box(.26, .07, 1.07, at=(.62, 0, 4.39), col='#2c62b4', b=0)
with K.along(631, 4.5, turn=-24, level=True): K.box(1.6, .12, 2.06, at=(0, .08, .62), col='oak', m='wood'); K.photo('photo:marathon', 1.38, 1.84, (0, -.0, 1.65)); [K.box(.1, .1, 2.6, at=(sx * .6, .08, -1.8), col='oak') for sx in (1, -1)]
for s in np.arange(619, 654, 2.6):                                                                       # posts and a rope at the edge above the lake
    x, y, h, t = road_at(s, 3.35); K.box(.13, .13, .95, at=(x, y, h - .1), rot=(0, 0, t), col='oak', b=0)
K.tube([(lambda q: (q[0], q[1], q[2] + .68))(road_at(s, 3.35)) for s in np.arange(619, 653, 2.6)], .035, col='cream', n=5)
for s in (667, ):                                                                                        # what the last leg looks like on a sign
    with K.along(s, 4.7, turn=-20, level=True):
        for sx in (1, -1): K.box(.1, .1, 4.9, at=(sx * 1.0, .05, -3.4), col='oak', m='wood')
        K.box(2.4, .08, 1.35, at=(0, 0, .75), col='white', m='boards')
        for i, w in enumerate(('SWIM 2.4', 'BIKE 112', 'RUN 26.2')): K.text(w, .27, at=(0, -.05, 1.74 - i * .40), col='navy', font='wide')

# ---------------------------------------------------------------- land: the first grass after the snow, firs at the edges, nothing in the middle
SP = [(57.6, 19.6, 3.4, 7), (47.5, 17.6, 2.6, 4), (83.5, 20, 6, 10), (80.6, 17.2, 2.2, 4), (71.0, 33.4, 2.6, 4), (72, 47, 3, 4), (50.4, -34, 4, 6), (71.5, -33.8, 3.4, 5), (47.8, -27, 3, 4), (80, 5.4, 2.4, 3), (98, -48, 7, 12), (92, -60, 8, 12), (103, 22, 4, 5), (47, -4.8, 2.4, 3)]
for i, (x, y, q, n) in enumerate(SP): K.scatter('spruce', x, y, q, n, away=3.6, k=.85, seed=i + 3, apart=1.9)
K.scatter('bush', 60, -62, 6, 6, away=3.4, k=.7, seed=4); K.scatter('bush', 74, -29, 3.6, 4, away=2.4, k=.7, seed=5); K.scatter('birch', 45.5, -84, 5, 4, away=3.6, k=.7, seed=9); K.scatter('bush', 52, 8.4, 3, 4, away=3, k=.7, seed=6)
for i in range(30):                                                                                      # snow that has not gone yet
    x, y = r.uniform(48, 88), r.uniform(-38, 18)
    if from_road(x, y) > 3.9 and math.hypot(x - CX, y - CY) > 14.4 and min(np.min(np.hypot(Rl[:, 0] - x, Rl[:, 1] - y)) for Rl, _ in lanes.values()) > 3.2 and g_(x, y) < 16: q = r.uniform(.8, 1.9); K.ball(q, at=(x, y, g_(x, y) - q * .08), k=(1.4, 1, .16), rot=(0, 0, r.uniform(0, 180)), col='snow', n=1, m='snow')
for i in range(9):                                                                                       # poles that marked the road in winter
    x, y, h, t = road_at(527 + i * 5, -3.3)
    if min(np.min(np.hypot(Rl[:, 0] - x, Rl[:, 1] - y)) for Rl, _ in lanes.values()) > 2.6: K.cyl(.05, 1.9, at=(x, y, g_(x, y)), col='gold', n=6, b=0); K.cyl(.055, .35, at=(x, y, g_(x, y) + 1.5), col='char', n=6, b=0)
K.save()
