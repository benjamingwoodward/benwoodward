"""What belongs to the road itself, all 459 meters of it: guard stones with a timber rail where the ground falls away, dry stone walls where the hill
was cut, reflector posts, snow stakes, milestones, signposts, bird houses, lanterns in the snow and a string of lights up the last bend.

    python places/way.py          writes build/way.npz

It is one set of parts, repeated by rule, so that the road reads as one line from the beach to the summit. The lights in its edge are spots
called `stud`: the browser draws them.

The camera flies behind the car and swings to the outside of every bend. Whatever it looks over on the way to the car is lower than LOW, and what
has to be taller stands farther out.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0] + '/places')
from stone import *
from island import ground, road_at

k = Kit('way'); q = random.Random(4)
OTHERS = Neighbors(skip=('way', 'rock', 'isles', 'test', 'animals', 'props', 'defender', 'ground-mesh', 'island', 'grove'))
HALF = lambda s: float(np.interp(s, island.road_s, island.road[:, 3]))                                 # half the width of the road
SNOW = lambda x, y: max(float(sample(WINTER, x, y)), float(smooth(15.2, 15.8, ground(x, y)))) > .5     # is this a place where snow lies?
GRANITE, TIMBER = '#a7a0a6', '#a98f74'
LOW = .58                                              # meters


ROCK = Heights()
def level(x, y):
    """The ground, or a flat rock that lies on it. Cliffs do not count."""
    g, h = float(ground(x, y)), ROCK(x, y); return h if h is not None and g < h < g + .8 else g

def edge(s, side, out=.75):
    """A point beside the road: `out` meters from its edge, side = -1 left or 1 right for the driver. Also the direction of the road there, in degrees."""
    x, y, z, t = road_at(s, side * (HALF(s) + out)); return x, y, level(x, y), t + 90

def free(x, y, r=.45): return not len(OTHERS.near(x, y, r))

def standing(s, side, out=.75, turn=0):
    """Draw something at the edge of the road. Its front looks at whoever comes up the road."""
    x, y, z, t = edge(s, side, out); return k.at(x, y, z, rz=t + 90 + 180 + turn)

def faces(quads, col, m, smooth=0, **kw):
    n = np.cumsum([0] + [len(f) for f in quads]); k.mesh([v for f in quads for v in f], [list(range(a, b)) for a, b in zip(n, n[1:])], col=col, m=m, keep=True, smooth=smooth, **kw)

def sweep(line, profile, side, col, m, smooth=30, ends=True, **kw):
    """Pulls an outline along the road. line: (meters along the road, base height). profile: (distance from the edge, height above the base), from the road over the top and down behind."""
    R = [[(*road_at(s, side * (HALF(s) + o))[:2], z + h) for o, h in profile] for s, z in line]; n = len(profile); V = [v for r in R for v in r]; flip = side < 0
    F = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(R) - 1) for j in range(n - 1)]
    if ends: F += [tuple(range(n)), tuple(range((len(R) - 1) * n, len(R) * n))[::-1]]
    k.mesh(V, [f if flip else f[::-1] for f in F], col=col, m=m, keep=True, smooth=smooth, **kw)


# ---------- where the ground falls away ----------
def light(up, r=7.5, p=.75):
    """A lantern on top of a stone. up: how high the stone is."""
    k.box(.25, .25, .26, (0, 0, up), col='lamp', m='led', b=.02, seg=1, glow=.9); k.box(.40, .40, .09, (0, 0, up + .26), col='char', m='metal', b=.02, seg=1, top=(.6, .6)); k.lamp(0, 0, up + .15, r, p=p, size=.10, halo=.8)

def guard(s0, s1, side, lamp=None, gap=3.7, up=.78):
    """Hewn stones with a timber rail on them. lamp: every how many stones one carries a light. up: how high the stones are."""
    n = max(2, round((s1 - s0) / gap)); P = []
    for i in range(n + 1):
        s = s0 + (s1 - s0) * i / n; x, y, z, t = edge(s, side); road = road_at(s)[2]
        if not free(x, y): P.append(None); continue
        high = max(z, road - .25) + up; lit = lamp and i % lamp == lamp // 2; tall = high + (.34 if lit else .08 + q.uniform(-.03, .05)); P.append((x, y, high - .16))
        with k.at(x, y, z - .5, rz=t + q.uniform(-4, 4)):
            k.box(.36, .32, tall - z + .5, col=GRANITE, m='stone', b=.035, seg=1, top=(.80, .78), j=.06); top = tall - z + .5
            if lit: light(top); top += .33
            if SNOW(x, y): k.box(.36, .34, .15, (0, 0, top - .02), col='snow', m='snow', b=.06, seg=2)
    for a, b in zip(P, P[1:]):
        if not a or not b: continue
        a, b = np.array(a) + (0, 0, q.uniform(-.03, .03)), np.array(b) + (0, 0, q.uniform(-.03, .03)); d = b - a; L = np.linalg.norm(d); m = (a + b) / 2; far = d / L * .12
        k.tube([tuple(a - far), tuple(b + far)], .105, col=TIMBER, m='wood', n=6, round=False, j=.06)
        with k.at(*m[:2], ground(*m[:2]), rz=math.degrees(math.atan2(d[1], d[0]))): k.solid(0, 0, L, .3, h=1)
        if SNOW(*m[:2]): k.tube([tuple(a + (0, 0, .10)), tuple(m + (0, 0, .13)), tuple(b + (0, 0, .10))], .085, col='snow', m='snow', n=6, round=False)

def guard_stones(s0, s1, side, gap=4.6):
    """The same stones without a rail, where the drop is small."""
    for s in np.arange(s0, s1, gap):
        x, y, z, t = edge(s, side, .9)
        if not free(x, y): continue
        with k.at(x, y, z - .3, rz=t + q.uniform(-14, 14)): k.box(.42, .38, .3 + LOW - q.uniform(.03, .15), rot=(q.uniform(-3, 3), q.uniform(-3, 3), 0), col=GRANITE, m='stone', b=.05, seg=1, top=(.72, .70), j=.05); k.solid(0, 0, .45, h=.8)


# ---------- where the hill was cut ----------
def wall(s0, s1, side, high=.24, drain=None):
    """A dry stone wall with broad cap stones, and what it holds back. drain: where melt water comes through it."""
    S = np.linspace(s0, s1, max(3, round((s1 - s0) / 1.5))); x, y = edge((s0 + s1) / 2, side, 1.4)[:2]; snow = SNOW(x, y); base = lambda s: road_at(s)[2]; fall = lambda s: min(1, (s - s0) / 1.6 + .35, (s1 - s) / 1.6 + .35)      # it starts and ends low
    line = [(s, base(s) + high * (fall(s) - 1)) for s in S]; sweep(line, [(.80, -.9), (.92, high)], side, GRANITE, 'stone', ends=False)
    rows = []                                          # the earth behind it, down into the slope. At both ends it sinks into the ground
    for m, z in line:
        P = [road_at(m, side * (HALF(m) + o))[:2] for o in (1.24, 2.2, 3.2)]; g = [level(*p) for p in P]; end = m in (s0, s1)
        rows.append([(*p, low - .06 if end else up) for p, low, up in zip(P, g, (z + high - .04, max(z + high + .02, g[1] + .08), g[2] - .15))])
    F = [(i * 3 + j, (i + 1) * 3 + j, (i + 1) * 3 + j + 1, i * 3 + j + 1) for i in range(len(rows) - 1) for j in range(2)]; k.mesh([v for r in rows for v in r], [f if side < 0 else f[::-1] for f in F], col='snow' if snow else '#9a7a3c', m='snow' if snow else 'leaf', keep=True, smooth=60)
    s = s0
    while s < s1 - .4:
        L = min(q.uniform(.85, 1.7), s1 - s); m = s + L / 2; X, Y, _, t = edge(m, side, 1.02); z = base(m) + high * fall(m)
        deep, tall = .54 + q.uniform(0, .14), .22 + q.uniform(-.05, .09); lean = (q.uniform(-3, 3), q.uniform(-2.5, 2.5) - math.degrees(math.atan2(base(s + L) - base(s), L)), 0)
        with k.at(X, Y, z - .03, rz=t + q.uniform(-4, 4)):
            k.box(L - .09, deep, tall, rot=lean, col=GRANITE, m='stone', b=.06, seg=1, j=.12); k.solid(0, 0, L, .5, h=1)
            if snow: k.box(L - .16, deep - .12, tall + .07, (0, .02, 0), lean, col='snow', m='snow', b=.05, seg=1, j=.05)          # a slice of snow on every stone
        s += L
    if drain:                                          # a dark arch, and an iron grate in the road in front of it
        x, y, z, t = edge(drain, side, .82)
        with k.at(x, y, base(drain) - .05, rz=t + 180 if side > 0 else t, k=.8):
            arch = [(.30 * math.cos(a), .16 + .30 * math.sin(a)) for a in np.linspace(0, math.pi, 7)]; faces([[(.30, -.03, 0)] + [(u, -.03, v) for u, v in arch] + [(-.30, -.03, 0)]], '#17161c', 'plain')
            for a in np.linspace(.2, math.pi - .2, 5): k.box(.20, .16, .16, (.40 * math.cos(a), -.03, .16 + .40 * math.sin(a)), (0, 90 - math.degrees(a), 0), GRANITE, m='stone', b=.02, seg=1, mid=True, j=.1)
            k.box(.62, .42, .05, (0, -1.02, .035), col='iron', m='metal', b=0)
            if snow: icicles(k, .5, (0, -.06, .44), n=4, long=.3)


# ---------- signs along the way ----------
def reflector(s, side):
    """A short white post with an orange cat's eye that glows a little."""
    x, y, z, t = edge(s, side, .62)
    if not free(x, y, .35): return
    with k.at(x, y, z - .2, rz=t + 90 + 180): k.box(.17, .12, .2 + LOW, col='white', m='wood', b=0, top=(1, .8)); k.box(.175, .125, .19, (0, 0, .50), col='char', m='plain', b=0); k.box(.10, .03, .13, (0, -.065, .53), col='orange', m='led', b=0, glow=.8)

def stake(s, side):
    """Shows the snow plough where the road is. Only on the inner side of the bends, on the other one the camera flies."""
    x, y, z, _ = edge(s, side, .5)
    if free(x, y, .3): k.box(.065, .065, 2.0, (x, y, z - .15), (q.uniform(-4, 4), q.uniform(-4, 4), 45), 'orange', m='wood', b=0); k.box(.075, .075, .16, (x, y, z + 1.38), (0, 0, 45), 'white', m='wood', b=0)

def milestone(s, side=1):
    """A granite stone with a white face that says how far it is from the start."""
    x, y, z, t = edge(s, side, .85)
    if not free(x, y, .5): side = -side
    with standing(s, side, .85, 12 * side):
        snow = .06 * SNOW(x, y); mid = LOW - snow - .18; top = [(.27 * math.cos(a), mid + .18 * math.sin(a)) for a in np.linspace(0, math.pi, 6)]; k.slab([(-.27, -.3), (.27, -.3)] + top, .30, col=GRANITE, m='stone', b=.02, seg=1)
        faces([[(-.22, -.165, .10), (.22, -.165, .10)] + [(u * .81, -.165, mid + (v - mid) * .8) for u, v in top]], 'white', 'plain'); k.text(str(s), .26, .02, (0, -.17, .30 - snow), col='char', font='cond'); k.solid(0, 0, .6, .4, h=LOW)
        if snow: k.box(.44, .33, .12, (0, 0, LOW - .12), col='snow', m='snow', b=.05, seg=2)

def signs(x, y, look, arms, snow=False, high=2.5, size=1):
    """An old wooden post with arms. look: the direction in which the letters look, in degrees. arms: (name of the face, 1 points right or -1 left, height, twist)."""
    with k.at(x, y, ground(x, y), k=size):
        k.cyl(.10, high + .3, (0, 0, -.3), col=TIMBER, m='wood', n=8, b=0, r2=.085); k.lathe([(.17, high - .02), (.13, high + .06), (0, high + .22)], col='falu', m='wood', n=8); k.solid(0, 0, .3, h=2.2)
        if snow: k.lathe([(.18, high + .08), (.12, high + .20), (0, high + .30)], col='snow', m='snow', n=8)
        for name, to, h, twist in arms:
            with k.at(0, 0, h, rz=look + 90 + twist):
                k.slab([(u * to, v) for u, v in ((-.12, -.17), (1.02, -.17), (1.24, 0), (1.02, .17), (-.12, .17))][::to], .07, (0, -.12, 0), col='white', m='wood', b=0); k.panel(name, .9, .22, (.46 * to, -.159, 0)); k.box(1.16, .10, .05, (.45 * to, -.12, .165), col='falu', m='wood', b=0)
                if snow: k.box(1.12, .17, .11, (.45 * to, -.12, .20), col='snow', m='snow', b=.045, seg=1)

def bird_house(s, side, col, roof='char', turn=30, out=1.5):
    with standing(s, side, out, turn):
        k.cyl(.055, 2.5, (0, 0, -.3), col=TIMBER, m='wood', n=6, b=0); k.box(.34, .34, .42, (0, 0, 2.15), col=col, m='boards', b=0); faces([[(-.17, y_, 2.57), (.17, y_, 2.57), (0, y_, 2.78)][::d] for y_, d in ((-.17, 1), (.17, -1))], col, 'boards'); k.cyl(.065, .02, (0, -.175, 2.40), (90, 0, 0), 'black', m='plain', n=8, b=0); k.cyl(.018, .14, (0, -.17, 2.27), (90, 0, 0), TIMBER, m='wood', n=5, b=0)
        for r in (-1, 1): k.box(.36, .52, .05, (r * .13, 0, 2.70), (0, r * 51, 0), roof, m='shingle', b=0, mid=True)
        if SNOW(*edge(s, side, out)[:2]):
            for r in (-1, 1): k.box(.34, .52, .12, (r * .16, 0, 2.78), (0, r * 51, 0), 'snow', m='snow', b=.05, seg=1, mid=True)
        k.solid(0, 0, .3, h=2.6)

def low_lantern(s, side, out=1.0):
    """A lantern on a flat stone in the snow. The camera looks over it at the town."""
    x, y, z, t = edge(s, side, out)
    if not free(x, y): return
    with k.at(x, y, z - .3, rz=t + q.uniform(-8, 8)):
        k.box(.46, .44, .43, col=GRANITE, m='stone', b=.035, seg=1, top=(.86, .84), j=.05); light(.43, 9, 1.1); k.box(.36, .36, .11, (0, 0, .77), col='snow', m='snow', b=.05, seg=2); k.solid(0, 0, .45, h=.3 + LOW)

FLAGS = ('#3f78a8', '#f4efe6', '#c8372c', '#6f9a5c', '#d9a441')
def bunting(P):
    """Bulbs and small flags in turn on a line from pole to pole."""
    for x, y, z in P: k.cyl(.07, z - ground(x, y) + .5, (x, y, ground(x, y) - .4), col=TIMBER, m='wood', n=6, b=0, r2=.05); k.ball(.09, (x, y, z + .12), col='gold', n=1, m='metal'); k.solid(x, y, .3, h=4)
    for a, b in zip(P, P[1:]):
        a, b = np.array(a), np.array(b); L = np.linalg.norm(b - a); n = round(L / .55); at = lambda t: a + (b - a) * t - (0, 0, .11 * L * 4 * t * (1 - t) * .5); d = (b - a) / L; k.tube([tuple(at(t)) for t in np.linspace(0, 1, 9)], .016, col='char', m='plain', n=3, round=False)
        for i in range(1, n):
            p = at(i / n)
            if i % 2: k.ball(.075, (p[0], p[1], p[2] - .08), col='lamp', n=1, m='led', glow=1)
            else: w, col = d * .17, FLAGS[(i // 2) % 5]; f = [tuple(p - w), tuple(p + w), tuple(p + (0, 0, -.36) + d * .03)]; faces([f, f[::-1]], col, 'cloth')
            if i % 6 == 3: k.lamp(p[0], p[1], p[2] - .1, 4.5, p=.45, size=.07, halo=.6)


# ---------- from the first meter to the last ----------
guard_stones(46, 60, 1); guard_stones(84, 101, 1); guard_stones(112, 138, 1, 5.2)
guard(149.5, 163.5, 1, up=.44); guard(223, 246, -1, lamp=5); guard(267, 280.6, -1, lamp=5)                                        # the bay behind the hackathons, and the river bank up to the bridge
guard(352.5, 357, -1); guard(383.5, 405, -1, lamp=4); guard(423.5, 456.5, -1, lamp=4)
wall(386.5, 402, 1, drain=394); wall(405, 415, 1); wall(425.5, 437, 1, drain=431)          # open where the parcel lockers stand
for i, s in enumerate(range(10, 194, 16)): reflector(s, 1 if i % 2 else -1); reflector(s + 5, -1 if i % 2 else 1)
for s in np.arange(197.5, 283, 9.): stake(s, -1)
for s in range(50, 459, 50): milestone(s)
for s in (197, 211, 225, 241, 253, 266, 279): low_lantern(s, 1)
for s, side, col, out in ((65, -1, 'falu', 2.2), (133, 1, 'sky', 4.2), (187, -1, 'rose', 1.5), (396, 1, 'mint', 3.4)): bird_house(s, side, col, out=out)
signs(18.4, -59.0, 160, [('way1', -1, 2.12, -18), ('way2', -1, 1.66, 22)], size=1.25)                    # by the jetty, in the first picture and out of the way after it: the workshop lies ahead, the town behind the hill
signs(-36.4, -25.5, 165, [('way3', 1, 2.12, 8), ('way4', -1, 1.66, -10)], snow=True)                    # behind the bridge: the lane to the sauna, the lane by the river
signs(-25.0, 8.3, -98, [('way5', -1, 2.1, 0)], snow=True)                                               # where the lane by the river comes up again
bunting([(*edge(s, 1, o)[:2], ground(*edge(s, 1, o)[:2]) + h) for s, o, h in ((426.5, 3.0, 2.8), (433.5, 3.0, 2.7), (440, 2.4, 2.9))])


# ---------- lights in the edge of the road ----------
def studs(s0, s1, at, half):
    for s in np.arange(s0, s1, 3.):
        for side in (-1, 1): x, y, z, t = at(s, side * (half(s) - .10)); k.spot('stud', x, y, z + .02, t)
studs(1.5, island.LENGTH, road_at, HALF)
for line, S in island.lanes.values():
    T = np.stack([np.gradient(line[:, 0]), np.gradient(line[:, 1])], 1); T /= np.linalg.norm(T, axis=1)[:, None]
    for s in np.arange(S[0] + 3, S[-1] - 2, 3.):
        i = int(np.argmin(np.abs(S - s)))
        for side in (-1, 1):
            x, y = line[i, :2] + np.array([T[i, 1], -T[i, 0]]) * side * (line[i, 3] - .10)
            if island.from_road(x, y) > .2: k.spot('stud', x, y, ground(x, y) + .02, math.degrees(math.atan2(-T[i, 0], T[i, 1])))
print(sum(s['id'] == 'stud' for s in k.meta['spots']), 'lights in the road')
peel(k, ground)
k.save()
