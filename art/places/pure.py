"""Pureflow (age 22): the spring where the island's water begins, and the small laboratory beside it. Night, thaw.

The road passes on the south side, coming from the west. So the driver sees everything side by side: the footbridge, the
pool with five lit columns of water behind it, the glass gable of the laboratory, and at last the machine that prints the
health report. The water runs over a measuring weir, under the bridge and over the edge, into the stream below the cliff.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from tech import *

k = Kit('pure')
POOL, RUN, DECK = 10.27, 9.44, 10.14                    # water in the basin, water in the channel, top of the deck and of the lab's floor
CX, CY = 4.15, 28.02                                    # middle of the basin
ORGAN, GAP = (4.95, 29.95, -34), .57                    # the five columns of water behind it: middle, turn, and how far apart
STONES, MOSS, SHOOTS, FOOTING = (BASALT, WET, '#565a68'), ('moss', '#7d9a50', '#5f7f42'), ('leaf', '#93b355', '#6f9a4e'), '#9b958f'


# ---------- water ----------
def shore(a, grow=0):
    """The edge of the basin at an angle."""
    return CX + (2.02 + grow) * math.cos(a) * (1 + .05 * math.sin(3 * a + 1)), CY + (1.30 + grow) * math.sin(a) * (1 + .06 * math.cos(2 * a + .5))

def organ(i):
    """Where column i of the five stands."""
    a = math.radians(ORGAN[2]); return ORGAN[0] + (i - 2) * GAP * math.cos(a), ORGAN[1] + (i - 2) * GAP * math.sin(a)

def basin():
    """The surface of the spring. It is lit from below: palest where the water wells up, dark at the edge. The columns behind it are reflected toward the road."""
    rings, n, V, F = 14, 56, [(.35, -.1, .035)], []
    for i in range(1, rings + 1):
        t = i / rings; lift = .03 * math.exp(-t * 5)
        for j in range(n): x, y = shore(math.tau * j / n, .06); V.append((.35 * (1 - t) + (x - CX) * t, -.1 * (1 - t) + (y - CY) * t, lift))
    F += [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(1 + i * n + j, 1 + i * n + j + n, 1 + i * n + (j + 1) % n + n, 1 + i * n + (j + 1) % n) for i in range(rings - 1) for j in range(n)]
    deep, mid, pale, shine = lin('#0a4258'), lin('#1f9cc4'), lin('#a8f0ff'), lin('#d6fbff'); a = math.radians(28); ahead, across = np.array((math.cos(a), math.sin(a)), 'f'), np.array((math.sin(a), -math.cos(a)), 'f')       # 28: how the driver looks at it
    def tint(P, C):
        x, y = P[:, 0:1], P[:, 1:2]; t = np.clip(np.hypot((x - .35) / 2.0, (y + .1) / 1.3), 0, 1) ** .8; w = .5 + .5 * np.sin(x * 3.1 + 1.3 * np.sin(y * 4.3)); t = np.clip(t + (w - .5) * .16, 0, 1)
        C = np.where(t < .42, pale + (mid - pale) * (t / .42), mid + (deep - mid) * ((t - .42) / .58)); at = P[:, :2] @ across + .05 * np.sin(P[:, :2] @ ahead * 9)
        for i in range(5):
            foot = np.array(organ(i), 'f') - (CX, CY); far = foot @ ahead - P[:, :2] @ ahead; f = np.exp(-((at - foot @ across) / .17) ** 2) * np.clip(1.15 - far / 3.4, 0, 1) * (.72 + .28 * np.sin(far * 11 + i)); C = C + (shine - C) * f[:, None] * .85
        return C
    with k.node('pool', (CX, CY, POOL)): sheet(k, V, F, col='signal', m='ice', gloss=.9, glow=.20, smooth=180, grad=tint)

def running(name, path, side, width, seed=0, n=5, bright=.5, glow=.14, ripple=.03, step=.2):
    """Running water: a wavy ribbon with paler strands. path goes downstream, side is the way across: one direction, or two for a stream that turns."""
    q = random.Random(seed); P = resample(ease([Vector(p) for p in path]), step); first, last = (Vector(v).normalized() for v in (side if isinstance(side, list) else [side, side])); ph = [q.uniform(0, 6.3) for _ in range(4)]; V, F = [], []
    for i, p in enumerate(P):
        t = i / (len(P) - 1); s = first.lerp(last, min(1, t * 2)).normalized(); w = width[0] + (width[1] - width[0]) * t; d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; up = s.cross(d.normalized())
        if up.z < 0 or (abs(up.z) < .05 and up.y < 0): up = -up
        for j in range(n + 1): u = j / n - .5; V.append(p + s * u * w * (1 + .05 * math.sin(i * .9 + ph[0])) + up * ripple * (math.sin(j * 2.1 + ph[1] + i * .15) + .5 * math.sin(i * 1.3 + j * .7 + ph[2])))
    F = [(i * (n + 1) + j, i * (n + 1) + j + 1, i * (n + 1) + j + n + 2, i * (n + 1) + j + n + 1) for i in range(len(P) - 1) for j in range(n)]
    base, foam = lin('#2c9ec2'), lin('#d9f8ff')
    def tint(X, C): u = X @ np.array(last, 'f'); w = .5 + .5 * np.sin(u * 23 + ph[3] + 1.2 * np.sin(X[:, 2] * 3)); f = np.clip(w * bright + .25 * np.sin(X[:, 2] * 9 + u * 5), 0, 1)[:, None]; return base + (foam - base) * f
    with k.node(name): sheet(k, V, F, both=True, col='signal', m='ice', gloss=.8, glow=glow, smooth=180, grad=tint)


# ---------- rocks, moss, ice ----------
def spring():
    basin(); q = random.Random(11)
    # low stones toward the road and at the feet of the columns, so that water and light show. A taller group stands to the left
    for i in range(20):
        a = math.tau * (i + q.uniform(-.2, .2)) / 20; d = math.degrees(a) % 360
        if 164 < d < 198: continue                      # the weir
        back = 1 if 122 < d < 162 else 0; r = q.uniform(.38, .50) + back * .14; x, y = shore(a, r * .72); top = POOL + q.uniform(.05, .16) + back * q.uniform(.25, .40)
        if 200 < d < 340: r = min(r, .42); y = max(y, 26.60 + r * .55)
        boulder(k, r, (x, y, top - r * .72), (1.15, .95, .95), STONES[i % 3], seed=i + 3, gloss=.3)
    for i, (x, y, r, z, kk) in enumerate(((2.75, 29.55, .60, 10.18, (1.1, .9, 1)), (2.05, 29.1, .56, 10.22, (1, .9, 1.15)), (6.02, 26.98, .50, 10.24, (1.1, .8, .8)))): boulder(k, r, (x, y, z), kk, WET, seed=40 + i, gloss=.28); cushion(k, r * .62, (x, y, z + r * kk[2] * .72), (1.2, 1, .45), MOSS[i], seed=i + 60, n=1)
    for i in range(16):                                 # a second course down to the ground
        a = math.tau * i / 16; d = math.degrees(a)
        if 160 < d < 200: continue
        x, y = shore(a, .42); y = max(y, 26.78); boulder(k, q.uniform(.48, .62), (x, y, POOL - .46), (1.1, 1, .85), WET, seed=70 + i)
    # what grows and what melts
    for i, (a, r) in enumerate(((208, .30), (240, .24), (266, .34), (304, .28), (326, .24), (20, .28), (52, .36), (95, .30), (140, .28))): x, y = shore(math.radians(a), .30); cushion(k, r, (x, max(y, 26.72), POOL + .08 + .12 * max(0, math.sin(math.radians(a)))), (1.2, .9, .5), MOSS[i % 3], seed=i, n=1)
    for a, w, r0 in ((20, 40, .68), (66, 40, .74), (112, 34, .72), (338, 26, .80)): ice(a, w, r0, q)
    k.solid(CX, CY, 5.2, 3.2, 1.6, 9.2); k.solid(-.3, 28.0, 4.8, 1.7, 1.6, 9.0)              # the car stays out of the water
    for i in range(13): a = q.uniform(0, math.tau); x, y = shore(a, q.uniform(.30, .75)); y = max(y, 26.62); tuft(k, (x, y, POOL - .05 + .2 * max(0, math.sin(a))), .20, q.uniform(.26, .42), 6, .04, SHOOTS[i % 3], seed=i, droop=.6)

def ice(a, w, r0, q):
    """A thin melting sheet that still holds on to the rocks."""
    n = 5; out = [shore(math.radians(a - w / 2 + w * i / n), .12) for i in range(n + 1)]; inner = []
    for i in range(n, -1, -1): x, y = shore(math.radians(a - w / 2 + w * i / n)); f = r0 + .16 * abs(i / n - .5) * 2 + q.uniform(-.05, .05); inner.append((CX + (x - CX) * f, CY + (y - CY) * f))
    V = out + inner; m = len(V); k.mesh([(x, y, POOL + h) for h in (.01, .07) for x, y in V], [tuple(range(m, 2 * m))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], col='#d9f1fa', m='snow', gloss=.6, glow=.02)

def cliff():
    """One wall of rock from the rim of the basin down to the stream."""
    q = random.Random(21); nx, nz = 13, 7; x0, x1, z0, z1 = -1.2, 9.3, 4.1, 9.9; V, F = [], {c: [] for c in STONES}
    for j in range(nz + 1):
        for i in range(nx + 1): z = z0 + (z1 - z0) * j / nz; V.append((x0 + (x1 - x0) * i / nx + q.uniform(-.26, .26), 30.75 - (z - z0) * .19 + (.34 if j % 2 else -.05) * (0 if j == nz else 1) + q.uniform(-.24, .24), z + q.uniform(-.24, .24) * (0 < j < nz)))
    for j in range(nz):
        for i in range(nx): a = j * (nx + 1) + i; F[STONES[q.choice((0, 0, 1, 2))]] += [(a + 1, a, a + nx + 1), (a + 1, a + nx + 1, a + nx + 2)]
    for c, f in F.items(): k.mesh(V, f, keep=True, smooth=0, col=c, m='stone', gloss=.18, j=.03)
    for i, (x, z) in enumerate(((.6, 8.6), (2.7, 7.3), (4.9, 8.9), (6.6, 6.9), (7.9, 8.4), (3.6, 5.6))): cushion(k, .42, (x, 30.98 - (z - z0) * .19, z), (1.4, .8, .45), MOSS[i % 3], seed=80 + i, n=1)

def weir():
    """A broad copper plate with a notch measures how much water the spring gives."""
    x, y, w = 2.12, 27.92, .52
    with k.at(x, y, 0, rz=-90): k.slab([(-.84, 9.1), (.84, 9.1), (.84, POOL + .20), (w + .06, POOL + .20), (w, POOL - .07), (-w, POOL - .07), (-w - .06, POOL + .20), (-.84, POOL + .20)], .08, col=COPPER, m='metal', b=0, gloss=.5)
    running('weir', [(x + .22, y, POOL + .005), (x, y, POOL - .005), (x - .13, y, POOL - .10), (x - .25, y, POOL - .42), (x - .31, y, RUN - .02)], (0, 1, 0), (1.02, 1.14), 1, n=7, bright=.55, glow=.20, ripple=.014, step=.09)
    for i, s in enumerate((1, -1)): boulder(k, .50, (x - .05, y + s * 1.10, 9.95), (.9, .8, 1.15), BASALT, seed=130 + s, gloss=.3); boulder(k, .38, (x - .60, y + s * 1.0, 9.55), (1, .8, .9), WET, seed=133 + s, gloss=.35); cushion(k, .30, (x - .05, y + s * 1.12, 10.42), (1, 1, .45), MOSS[i], seed=140 + i, n=1)
    with k.at(x - .20, y - .74, 0):                     # the level gauge to read the water by
        block(k, .17, .06, 1.30, (0, 0, 9.35), col='white', m='wood'); [block(k, .11 if i % 2 else .17, .03, .065, (0 if i % 2 == 0 else .03, -.045, 9.60 + i * .19), col='char' if i % 2 else 'orange') for i in range(6)]
    k.lamp(x - .50, y, RUN + .45, 3.2, 'signal', .50, .06, .4)

def channel():
    """The run between weir and cliff edge, laid with stones."""
    running('run', [(1.95, 27.92, RUN), (1.0, 27.96, RUN - .01), (0, 28.02, RUN - .02), (-1.0, 28.12, RUN - .03), (-1.8, 28.22, RUN - .04), (-2.45, 28.30, RUN - .05)], (0, 1, 0), (1.05, .95), 2, bright=.40, glow=.12, ripple=.012, step=.28)
    q = random.Random(5)
    for i in range(14):
        x = 1.6 - 4.0 * i / 13
        for s in (1, -1):
            y = 27.97 + .30 * i / 13 + s * (.74 + q.uniform(-.04, .06)); r = q.uniform(.24, .36); boulder(k, r, (x + q.uniform(-.05, .05), y, RUN - r * .25 + q.uniform(-.02, .07) * (s > 0)), (1.2, .9, .8), STONES[(i + s) % 3], seed=200 + 2 * i + s, gloss=.25)
            if i % 3 == (s > 0): cushion(k, r * .7, (x, y - .02, RUN + r * .42), (1.3, .9, .45), MOSS[i % 3], seed=i + 20, n=1)

def cascade():
    """Over the edge: first toward the road, where you see it, then down the slope to the head of the stream."""
    path = [(-2.35, 28.30, RUN - .05), (-2.62, 28.33, RUN - .13), (-2.80, 28.38, 8.75), (-2.92, 28.45, 8.1), (-3.12, 28.72, 7.92), (-3.28, 29.0, 7.2), (-3.35, 29.2, 6.4), (-3.45, 29.55, 6.2), (-3.5, 29.8, 5.4), (-3.55, 30.05, 4.6), (-3.7, 30.6, 4.35)]
    running('fall', path, [(-.05, 1, 0), (.95, .35, 0)], (.95, 1.25), 3, n=7, bright=.55, glow=.14, ripple=.03, step=.20); q = random.Random(9)
    for x, y, z, r in ((-2.55, 27.62, 9.0, .52), (-3.05, 27.72, 8.45, .55), (-2.45, 29.05, 9.05, .55), (-2.35, 29.45, 8.2, .75), (-3.9, 28.35, 7.4, .62), (-4.2, 28.95, 6.6, .70), (-2.55, 29.75, 7.0, .80), (-4.3, 29.6, 5.5, .72), (-2.7, 30.3, 5.6, .80), (-4.5, 30.3, 4.5, .60), (-2.75, 30.9, 4.5, .62)):      # stones on both sides of it
        boulder(k, r, (x, y, z), (1, .95, 1.05), STONES[int(q.random() * 3)], seed=300 + int(z * 10), gloss=.3)
    for x, y, z in ((-3.05, 27.72, 8.98), (-2.45, 29.05, 9.58), (-4.2, 28.95, 7.28)): cushion(k, .34, (x, y, z), (1.2, 1, .45), MOSS[int(z) % 3], seed=int(z * 7), n=1)
    k.lamp(-3.45, 28.0, 8.9, 4, 'signal', .42, .06, .3); k.lamp(-4.2, 29.9, 6.2, 4.5, 'signal', .36, .06, .3)
    for i, p in enumerate([(1.9, 27.92, RUN), (.6, 27.98, RUN), (-.8, 28.1, RUN)] + path[::2]): k.spot(f'water_{i + 1:02d}', *p)


# ---------- wood: footbridge, deck, chairs ----------
def footbridge():
    """From the road over the channel to the lookout."""
    y0, y1, x = 26.62, 29.42, -.62; L = y1 - y0; high = lambda t: 9.66 + (DECK - 9.66) * t + .13 * math.sin(math.pi * t); n = 15
    for i in range(n): t = (i + .5) / n; k.box(1.24 + random.Random(i).uniform(-.04, .04), L / n - .025, .06, (x, y0 + L * t, high(t) - .06), (math.degrees(math.atan2(high(min(t + .02, 1)) - high(max(t - .02, 0)), L * .04)), 0, 0), CEDAR, m='wood', b=0, j=.07)
    P = [(y0 + L * i / 6, high(i / 6)) for i in range(7)]
    for s in (1, -1):
        X = x + s * .62; sweep(k, [(X - s * .04, y, z - .06) for y, z in P], bar(-.05, .05, -.20, 0), col=CEDAR_DARK, m='wood')
        for i in (0, 3, 6): block(k, .10, .10, 1.0, (X, P[i][0], P[i][1] - .14), col=CEDAR_DARK, m='wood')
        sweep(k, [(X, y, z + .84) for y, z in P], bar(-.07, .07, 0, .06), col='#c98748', m='wood'); line(k, [(X, y, z + .80) for y, z in P], r=.025); sweep(k, [(X, y, z + .40) for y, z in P], bar(-.025, .025, -.03, .03), col=CEDAR_DARK, m='wood')
    k.lamp(x, y0 + L * .5, high(.5) + .75, 3.2, p=.28, size=.04, halo=.25)

def deck():
    """The lookout on stilts. It goes on behind the pool, around it, and up to the lab."""
    away = lambda c, m, r: m * math.sqrt(max(0, 1 - (c / r) ** 2))                # the inner edge follows the shore
    boards(k, ((-1.35, 3.3), lambda c: (29.42, 31.05)), DECK); boards(k, ((3.3, 6.5), lambda c: (CY + away(c - CX, 1.78, 2.55), 31.05)), DECK); boards(k, ((6.5, 8.6), lambda c: (29.85, 31.05)), DECK); boards(k, ((26.78, 29.85), lambda c: (max(6.5, CX + away(c - CY, 2.62, 2.0)), 8.6)), DECK, along='x')
    block(k, 9.95, .12, .24, (3.62, 30.98, DECK - .30), col=CEDAR_DARK, m='wood'); block(k, .12, 1.6, .24, (-1.32, 30.24, DECK - .30), col=CEDAR_DARK, m='wood')
    for x in (-1.2, 1.0, 3.2, 5.7, 8.2): z = ground(x, 30.86) - .4; block(k, .18, .18, DECK - .2 - z, (x, 30.86, z), col=CEDAR_DARK, m='wood')
    for a, b in ((-1.2, 1.0), (3.2, 1.0)): beam(k, (a, 30.9, DECK - .35), (b, 30.9, DECK - 2.6), .11, .10, col=CEDAR_DARK, m='wood')
    rail(k, [(-1.30, 29.55, DECK), (-1.30, 30.98, DECK)]); rail(k, [(-1.30, 30.98, DECK), (8.45, 30.98, DECK)])

def chair(x, y, rz):
    """A low deck chair of a few broad boards."""
    with k.at(x, y, DECK, rz=rz):
        for i in range(3): block(k, .17, .62, .05, ((i - 1) * .19, 0, .30), (-9, 0, 0), CEDAR, m='wood'); block(k, .17, .06, .78 if i == 1 else .70, ((i - 1) * .19, .28, .24), (-22, 0, 0), CEDAR, m='wood')
        for s in (1, -1): block(k, .13, .74, .05, (s * .36, -.02, .54), col='#c98748', m='wood'); block(k, .08, .08, .54, (s * .34, -.28, 0), col=CEDAR_DARK, m='wood'); block(k, .08, .08, .54, (s * .34, .26, 0), col=CEDAR_DARK, m='wood')

def lookout():
    chair(.45, 30.15, 200); chair(1.45, 30.10, 190)
    prof = [(-.40, .20), (-.34, .37), (.16, .32), (.30, .52), (.46, .96), (.54, .92), (.58, .58)]                 # a striped wool blanket lies over both of them
    with k.at(.95, 30.12, DECK, rz=195):
        for i, c in enumerate(('falu', 'cream', 'mustard', 'duck', 'cream', 'falu')):
            u = [-.75 + .25 * (i + e) for e in (0, 1)]; V = [(x, py - .02, pz + .03 - .05 * math.exp(-(x / .2) ** 2)) for x in u for py, pz in prof]; m = len(prof); sheet(k, V, [(j, m + j, m + j + 1, j + 1) for j in range(m - 1)], both=True, col=c, m='cloth', smooth=0)
    k.cyl(.27, .05, (2.25, 30.25, DECK + .42), col='#c98748', m='wood', n=12, b=0); block(k, .09, .09, .42, (2.25, 30.25, DECK), col='char', m='metal'); lantern(k, (2.20, 30.32, DECK + .47), 1.1, p=.42, r=4); mug(k, (2.38, 30.14, DECK + .47), 'orange'); lantern(k, (-.95, 30.65, DECK), 1.5, p=.38, r=3.8)


# ---------- the five columns and the arm ----------
def columns():
    """Five glass columns like the pipes of an organ, with water at different heights. Nodes level1..level5 are the water: stretch them upward to raise it."""
    tall, full = (1.95, 2.35, 2.75, 3.15, 3.55), (.80, .58, .86, .68, .80); deep, pale = lin('#0b5f8c'), lin('#7be4f7')
    with k.at(ORGAN[0], ORGAN[1], DECK, rz=ORGAN[2]):
        block(k, 2.95, .70, .24, col='#2f3348', m='metal'); line(k, [(-1.44, -.38, .20), (1.44, -.38, .20)], CYAN)
        for i in range(5):
            h = tall[i] * full[i]
            with k.at((i - 2) * GAP, 0, .24):
                k.cyl(.26, .20, col=COPPER, m='metal', n=18, b=0, gloss=.5)
                with moving(k, f'level{i + 1}', 0, 0, .18):
                    k.cyl(.195, h, col='signal', m='ice', n=16, b=0, sub=.55, smooth=60, gloss=.7, glow=.15, grad=lambda P, C, h=h: pale + (deep - pale) * np.clip(P[:, 2:3] / h, 0, 1) ** .8)
                for t in (.36, .70): band(k, Vector((0, 0, .2 + tall[i] * t)), Vector((0, 0, 1)), .220, .07, .03, 18, col=COPPER, m='metal', gloss=.5)
                with glass(k): k.cyl(.220, tall[i], (0, 0, .18), col='#dff2f6', m='glass', n=16, b=0, smooth=60, gloss=1)
                k.cyl(.035, tall[i], (0, .235, .18), col=COPPER, m='metal', n=6, b=0, gloss=.5)      # a rod behind the glass carries the cap
                k.cyl(.26, .13, (0, 0, .16 + tall[i]), col=COPPER, m='metal', n=18, b=0, r2=.14, gloss=.5); k.cyl(.055, .24, (0, 0, .28 + tall[i]), col=COPPER, m='metal', n=8, b=0, gloss=.5)
        for x1 in (-1.05, 0, 1.05): k.lamp(x1, -.55, .80, 4.0, 'signal', .50, .05, .25)
        k.lamp(.75, -.60, 2.7, 4.4, 'signal', .42, .05, .15)
        k.tube([(-1.30, -.10, .10), (-1.30, -.62, .10), (-1.30, -.62, -.25)], .05, col=COPPER, m='metal', n=6, round=False, gloss=.5)       # it draws from the pool
    (px, py), top = organ(4), DECK + .24 + .52 + tall[4]; k.tube([(px, py, top - .05), (px, py, top + .16), (px + .16, py, top + .28), (8.75, 29.62, 13.62)], .05, col=COPPER, m='metal', n=6, round=False, gloss=.5)          # and the tallest one feeds the lab

def arm():
    """The sampling arm. probe_base turns, probe_arm tilts at the shoulder, probe_tip hangs at its end: a rod that slides through a guide."""
    x, y, z = 6.0, 26.98, 10.60                         # on the rock at the road, so that the arm stands dark against the water
    k.cyl(.24, .12, (x, y, z - .08), col='#2f3348', m='metal', n=16, b=0)
    with moving(k, 'probe_base', x, y, z + .04, rz=45):            # +y of the arm looks across the water
        k.cyl(.19, .16, col='white', m='metal', n=16, b=0, gloss=.4); k.cyl(.13, .22, (0, 0, .16), col='white', m='metal', n=14, b=0, gloss=.4); [block(k, .06, .28, .26, (s * .11, 0, .32), col='orange', m='metal') for s in (1, -1)]
        with k.node('probe_arm', (0, 0, .44), (14, 0, 0), 'probe_base'):
            block(k, .15, 1.36, .16, (0, .64, -.08), col='white', m='metal', gloss=.4); block(k, .17, .34, .18, (0, .46, -.09), col='orange', m='metal'); block(k, .20, .28, .24, (0, -.20, -.12), col='#2f3348', m='metal'); k.cyl(.11, .19, (-.095, 1.30, -.01), (0, 90, 0), 'orange', m='metal', n=14, b=0)
            with k.at(0, 1.30, -.01, rx=-14): block(k, .15, .15, .30, (0, 0, -.28), col='#2f3348', m='metal')
            with k.node('probe_tip', (0, 1.30, -.01), (-14, 0, 0), 'probe_arm'): k.cyl(.032, 1.14, (0, 0, -.80), col='silver', m='metal', n=6, b=0, gloss=.7); k.cyl(.065, .22, (0, 0, -.98), col=CYAN, m='led', n=8, b=0, r2=.05, glow=.30)
    k.spot('dip', x + 1.26 * math.cos(math.radians(135)), y + 1.26 * math.sin(math.radians(135)), POOL)


# ---------- the laboratory ----------
W, D, EAVE, PITCH = 4.2, 5.8, 2.5, 48                   # its glass gable looks west, toward the road coming up
RISE = math.tan(math.radians(PITCH)) * W / 2; SPLIT = .45                  # glass in front of this line, cedar behind it
under_roof = lambda x: EAVE + (W / 2 - abs(x)) * math.tan(math.radians(PITCH))

def lab():
    with k.at(11.4, 28.8, DECK, rz=-90):
        frame(); cedar_half(); inside(); roof_things()

def frame():
    """The greenhouse half: four cedar portals with glass between them."""
    y0, y1 = -D / 2, SPLIT; L, c = y1 - y0, (y0 + y1) / 2; block(k, W + .20, L + .12, .34 + 1.4, (0, c - .02, -1.40), col=FOOTING, m='stone', sub=1); plane(k, (-W / 2 + .1, y0 + .05, .36), (W - .2, 0, 0), (0, L, 0), 1.1, col='#d2a064', m='boards')
    for i in range(4):
        y = y0 + .08 + i * (L - .16) / 3; d = .15 if i == 0 else .11
        for s in (1, -1): block(k, .17, d, EAVE - .30, (s * (W / 2 - .085), y, .34), col=CEDAR, m='wood'); beam(k, (s * (W / 2 - .06), y, EAVE - .02), (0, y, EAVE + RISE - .02), .17, d, col=CEDAR, m='wood')
        if i in (0, 3): block(k, W - .3, d - .02, .14, (0, y, 2.16), col=CEDAR, m='wood')
    for s in (1, -1):
        block(k, .20, L + .26, .17, (s * (W / 2 + .02), c, EAVE - .10), col='#c98748', m='wood'); block(k, .10, L, .10, (s * (W / 2 - .06), c, 1.06), col=CEDAR_DARK, m='wood'); f = .5; block(k, .11, L + .2, .11, (s * W / 2 * f, c, EAVE + RISE * (1 - f) - .02), (0, s * PITCH, 0), CEDAR_DARK, m='wood')
        with k.at(0, 0, EAVE + RISE, ry=(PITCH if s > 0 else 180 - PITCH)), glass(k): S = W / 2 / math.cos(math.radians(PITCH)); sheet(k, [(.05, y0 - .1, .10 * s), (S + .2, y0 - .1, .10 * s), (S + .2, y1, .10 * s), (.05, y1, .10 * s)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], col='#dff2f6', m='glass', gloss=1)
        with glass(k): X = s * (W / 2 - .01); sheet(k, [(X, y0, .4), (X, y1, .4), (X, y1, EAVE - .06), (X, y0, EAVE - .06)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], col='#dff2f6', m='glass', gloss=1)
    block(k, .18, L + .36, .20, (0, c - .02, EAVE + RISE - .10), col='#c98748', m='wood'); line(k, [(0, y0 - .14, EAVE + RISE - .14), (0, y1, EAVE + RISE - .14)], r=.03)
    y = y0 + .08                                        # the west gable: a pane, and a glass door that stands open
    for x in (-.86, .62): block(k, .11, .11, EAVE + (W / 2 - abs(x)) * math.tan(math.radians(PITCH)) - .50, (x, y, .34), col=CEDAR_DARK, m='wood')
    with glass(k): P = [(-.80, .4), (W / 2 - .15, .4), (W / 2 - .15, EAVE), (0, EAVE + RISE - .2), (-W / 2 + .15, EAVE), (-W / 2 + .15, 2.1), (-.80, 2.1)]; sheet(k, [(x, y, z) for x, z in P], [tuple(range(len(P)))], col='#dff2f6', m='glass', gloss=1)
    with k.at(-W / 2 + .19, y - .04, .34, rz=-68):
        for x in (.06, .92): block(k, .12, .07, 1.78, (x, 0, 0), col=CEDAR, m='wood')
        for z, h in ((0, .24), (1.66, .12)): block(k, .76, .07, h, (.49, 0, z), col=CEDAR, m='wood')
        with glass(k): sheet(k, [(.12, 0, .2), (.86, 0, .2), (.86, 0, 1.68), (.12, 0, 1.68)], [(0, 1, 2, 3)], col='#dff2f6', m='glass', gloss=1)

def gable_wall(y, col, front):
    """A closed gable across the house, looking to the front or to the back."""
    P = [(-W / 2, .3), (W / 2, .3), (W / 2, EAVE), (0, EAVE + RISE), (-W / 2, EAVE)]; k.mesh([(x, y, z) for x, z in P], [tuple(range(5)) if front else tuple(range(4, -1, -1))], keep=True, col=col, m='boards', mods=[subdivide(2)])

def cedar_half():
    """The instrument half: closed, warm, with a round window and the door to the road."""
    y0, y1 = SPLIT, D / 2; L, c = y1 - y0, (y0 + y1) / 2; gable_wall(y0 - .02, '#d8a76c', True); gable_wall(y0 + .02, CEDAR, False); gable_wall(y1, CEDAR, False); block(k, W + .20, L + .06, .30 + 1.6, (0, c, -1.6), col=FOOTING, m='stone', sub=1)
    with k.at(W / 2 - .07, c, 0, rz=90):                # the wall to the road
        k.slab([(-L / 2, .3), (L / 2, .3), (L / 2, EAVE), (-L / 2, EAVE)], .14, col=CEDAR, m='boards', b=0, sub=1, cut=[cutter('cyl', .50, 1, (.60, 0, 1.45), (90, 0, 0), n=32)])
        with k.at(.60, 0, 0): k.window(0, .92, 1.06, 1.06, .02, 'office', 1, seed=.2, spill=.9); wedges(k, .49, .64, .16, 12, (0, -.10, 1.45), cols=(CEDAR_DARK,), steps=3, m='wood'); [block(k, *s, (0, -.05, 1.45), col=CEDAR_DARK, m='wood', mid=True) for s in ((.07, .05, 1.0), (1.0, .05, .07))]
        door(k, -.58, .84, 1.86, y=-.075, z=.30, col='teal', frame=CEDAR_DARK, knob='gold', room='office', step=False); block(k, 1.3, .60, .20, (-.58, -.34, .08), col=FOOTING, m='stone'); lantern(k, (-1.17, -.30, 1.50), 1.2, p=.48, r=4.4); beam(k, (-1.17, -.04, 2.02), (-1.17, -.34, 2.02), .05, .05, col='char', m='metal')
    with k.at(-W / 2, c, 0, rz=-90): plane(k, (-L / 2, 0, .3), (L, 0, 0), (0, 0, EAVE - .3), 1.1, col=CEDAR, m='boards'); lit_window(.1, .85, 1.1, 1.2, .35)
    with k.at(0, y1, 0, rz=180): lit_window(0, 1.05, 1.0, 1.05, .55)
    for x in (W / 2, -W / 2): block(k, .17, .17, EAVE, (x, y1, .1), col=CEDAR_DARK, m='wood')
    with k.at(0, c, 0): roof(k, W, L, EAVE, PITCH, over=(.30, .14), col='#3a4058', m='shingle', th=.12, trim=CEDAR_DARK, ridge=False)
    with k.at(0, c, EAVE + RISE, rz=180):               # what is left of the winter on the side away from the road
        with k.at(ry=PITCH): snow_sheet(k, 1.35, L * .9, .16, (1.45, 0, .10), seed=4, hang=.20)

def lit_window(x, z, w, h, seed):
    k.window(x, z, w, h, -.012, 'office', 1, seed); [block(k, .12, .13, h + .24, (x + s * (w + .12) / 2, -.045, z - .12), col=CEDAR_DARK, m='wood') for s in (1, -1)]; [block(k, w, .13, .12, (x, -.045, q), col=CEDAR_DARK, m='wood') for q in (z - .12, z + h)]; block(k, .06, .06, h, (x, -.05, z), col=CEDAR_DARK, m='wood')

def bottle(at, r=.05, h=.26, col='signal'):
    x, y, z = at; k.cyl(r, h * .72, (x, y, z), col=col, m='led', n=10, b=0, glow=.14); k.cyl(r * .55, h * .28, (x, y, z + h * .72), col='#c98748', m='wood', n=6, b=0)

def inside():
    """Everything you see through the glass from the road, few things and large ones."""
    f = .37; q = random.Random(2); tints = ('signal', '#4fc3e2', '#7fe0c4', '#ffc66e', '#5bb0e8')
    with k.at(1.50, -1.35, f, rz=-90):                  # the bench along the road side: monitor, microscope, lamp
        block(k, 2.8, .74, .09, (0, 0, .70), col='#e0b070', m='wood'); [block(k, .10, .64, .70, (x, 0, 0), col=CEDAR_DARK, m='wood') for x in (-1.3, 0, 1.3)]
        screen(k, .86, .56, (-.98, -.02, .79), 78, seed=3); desk_lamp(k, (-.20, .14, .79), 40, 1.6, 'orange', p=.40); microscope((.42, .02, .79)); mug(k, (.10, -.20, .79), 'white'); [bottle((.92 + i * .18, .10 - .12 * (i % 2), .79), .06, .32, tints[i]) for i in range(3)]
    k.cyl(.24, .09, (.86, -.75, f + .46), col='mustard', m='cloth', n=16, b=0); block(k, .08, .08, .46, (.86, -.75, f), col='char', m='metal')
    carousel(-.20, -1.55, f)
    with k.at(0, SPLIT - .04, f):                       # shelves of samples on the wall between the two halves
        for z in (.98, 1.42, 1.86):
            for s in (1, -1): block(k, 1.40, .26, .06, (s * 1.13, -.15, z), col=CEDAR_DARK, m='wood'); [bottle((s * 1.13 - .56 + j * .225, -.15, z + .06), .062, q.uniform(.24, .33), tints[q.randrange(5)]) for j in range(6) if q.random() < .86]
        block(k, 1.46, .36, .84, (1.13, -.20, 0), col=CEDAR, m='wood'); [block(k, .40, .05, .32, (1.13 + (i - 1) * .46, -.40, .08 + r * .38), col='#e0b070', m='wood') for i in range(3) for r in range(2)]
        k.cyl(.42, .10, (0, -.03, 2.70), (90, 0, 0), COPPER, m='metal', n=16, b=0, gloss=.5); sign(k, [(.34 * math.cos(a), .34 * math.sin(a)) for a in (math.tau * i / 20 for i in range(20))], .03, (0, -.20, 2.70), col='#fff4dc', glow=.12); sign(k, ribbon([(-.10, -.08), (.17, .16)], .06), .03, (0, -.24, 2.70), col='orange', glow=.05)      # a gauge as big as a station clock
        door(k, 0, .74, 1.74, y=-.02, col='cream', frame=CEDAR_DARK, step=False, room='office')
    with k.at(-1.58, -.95, f):                          # the green side
        block(k, .60, 2.5, .08, (0, 0, .60), col=CEDAR, m='wood'); [block(k, .52, .10, .60, (0, y, 0), col=CEDAR_DARK, m='wood') for y in (-1.15, 0, 1.15)]
        for i in range(4): block(k, .50, .54, .14, (0, -.92 + i * .61, .68), col='#2f3348', m='plain'); tuft(k, (0, -.92 + i * .61, .80), .40, .34 + .12 * (i % 3), 11, .11, SHOOTS[i % 3], seed=i, droop=.5)
        line(k, [(0, -1.2, 1.50), (0, 1.2, 1.50)], '#ffd8a0', .035, .30); block(k, .16, 2.5, .05, (0, 0, 1.54), col='char', m='metal'); [k.tube([(0, y, 1.56), (0, y, 2.5)], .015, col='char', n=4, round=False) for y in (-1.1, 1.1)]
    pot(k, (-.75, -2.40, f), .27, .40, '#2f3348', '#6fa04e', 1.30, 11, .24, seed=9, droop=.42)
    for i, (x, y) in enumerate(((-.95, -1.95), (1.0, -.35))): z = under_roof(x) - .30; k.tube([(x, y, z + .1), (x, y, z - .45)], .015, col='char', n=4, round=False); k.cyl(.12, .20, (x, y, z - .65), col=('cream', 'terracotta')[i], m='plaster', n=8, r2=.19, b=0); tuft(k, (x, y, z - .46), .42, .50, 11, .08, SHOOTS[i], seed=30 + i, droop=1.5, up=.5)
    for x, y, drop, c in ((1.0, -2.05, .55, 'orange'), (1.0, -1.05, .55, 'orange'), (-.35, -.65, 1.05, COPPER)): pendant(k, (x, y, under_roof(x) - .22), drop, .27, c, .64, 5.2)
    k.lamp(-1.50, -.95, f + 1.35, 3.4, '#ffe0b8', .48, .06, .2); k.solid(0, 0, W + .3, D + .1, h=5)

def microscope(at):
    with k.at(*at, rz=-25): block(k, .26, .32, .06, col='white', m='metal'); block(k, .09, .11, .44, (0, .11, .04), col='white', m='metal'); block(k, .24, .22, .04, (0, -.02, .19), col='#2f3348', m='metal'); k.cyl(.058, .34, (0, .02, .30), (20, 0, 0), 'white', m='metal', n=8, b=0); k.cyl(.075, .08, (0, .0, .27), (20, 0, 0), 'orange', m='metal', n=8, b=0)

def carousel(x, y, z):
    """Sample bottles that go round over a ring of light. Node carousel turns about its upright axis."""
    with k.at(x, y, z):
        k.cyl(.36, .10, col='white', m='metal', n=12, b=0); k.cyl(.18, .62, (0, 0, .10), col='white', m='metal', n=10, b=0); k.cyl(.30, .08, (0, 0, .70), col='white', m='metal', n=26, r2=.50, b=0); k.cyl(.52, .05, (0, 0, .78), col=CYAN, m='led', n=26, b=0, glow=.24)
        with moving(k, 'carousel', 0, 0, .83):
            k.cyl(.46, .05, col='#2f3348', m='metal', n=26, b=0); k.cyl(.035, .62, (0, 0, .05), col=COPPER, m='metal', n=6, b=0); k.cyl(.26, .05, (0, 0, .52), col=COPPER, m='metal', n=12, b=0, gloss=.5)
            for i in range(7): a = math.tau * i / 7; bottle((.35 * math.cos(a), .35 * math.sin(a), .05), .082, .42, ('signal', '#7fe0c4', '#4fc3e2', '#ffc66e')[i % 4])
        k.lamp(0, 0, 1.30, 2.8, 'signal', .24, .05, .4)

def roof_things():
    """The stove pipe and a small weather mast."""
    c = (SPLIT + D / 2) / 2; x, y = .85, c + .50; z = under_roof(x); k.cyl(.15, 1.50, (x, y, z - .15), col='#3a4058', m='metal', n=8, b=0); k.cyl(.26, .14, (x, y, z + 1.42), col='#3a4058', m='metal', n=8, r2=.05, b=0); k.spot('smoke', x, y, z + 1.65)
    y = D / 2 - .35; z = EAVE + RISE; k.tube([(0, y, z - .1), (0, y, z + 1.65)], .035, col='steel', m='metal', n=5, round=False); k.tube([(-.42, y, z + 1.05), (.42, y, z + 1.05)], .025, col='steel', m='metal', n=4, round=False); k.cyl(.07, .30, (-.42, y, z + 1.05), col='white', m='metal', n=7, r2=.09, b=0); k.ball(.05, (0, y, z + 1.72), col='tail', m='led', glow=.6, n=1)
    with moving(k, 'wind', 0, y, z + 1.36):
        for a in (0, 120, 240):
            with k.at(rz=a): k.tube([(0, 0, .03), (.32, 0, .03)], .02, col='steel', n=4, round=False); k.cyl(.03, .10, (.35, .04, .03), (90, 0, 0), 'orange', m='metal', n=7, r2=.09, b=0)


# ---------- along the road ----------
def drop(s, n=12):
    """A drop of water, s tall, standing on z = 0."""
    r = .33 * s; arc = [(r * math.cos(a), r + r * math.sin(a)) for a in (math.radians(-205 + 230 * i / n) for i in range(n + 1))]; return arc + [(.10 * s, .72 * s), (0, s), (-.10 * s, .72 * s)]

def kiosk():
    """Takes a sample and prints a health report. The paper is panel `report`; node paper slides down out of its slot."""
    with k.at(13.55, 25.2, ground(13.55, 25.2) - .02, rz=-62):
        block(k, 1.24, .62, .14, col=FOOTING, m='stone'); [block(k, .16, .52, 2.06, (s * .48, .04, .14), col='white', m=CALM) for s in (1, -1)]; block(k, .80, .52, .62, (0, .04, .14), col='white', m='metal'); block(k, .80, .52, .24, (0, .04, 1.96), col='white', m='metal'); block(k, .80, .06, 1.20, (0, .18, .76), col='#2f3348', m='metal')
        with moving(k, 'paper', 0, -.06, 1.90): k.panel('report', .70, 1.0, (0, 0, -.55)); sheet(k, [(-.37, .05, -1.07), (.37, .05, -1.07), (.37, .05, .02), (-.37, .05, .02)], [(0, 1, 2, 3)], both=True, col='paper')
        block(k, .84, .10, .08, (0, -.24, 1.90), col=COPPER, m='metal'); k.cyl(.13, .05, (-.20, -.21, .44), (90, 0, 0), '#2f3348', m='metal', n=10, b=0); k.cyl(.075, .04, (-.20, -.25, .44), (90, 0, 0), CYAN, m='led', n=8, b=0, glow=.26)
        block(k, 1.40, .90, .10, (0, -.08, 2.20), col=CEDAR_DARK, m='wood'); sign(k, drop(.66), .12, (0, -.10, 2.36), col='#5cd0f0', glow=.22); k.lamp(0, -.42, 2.08, 3.2, p=.42, size=.05, halo=.2); k.solid(0, 0, 1.2, .7, h=2.4)

def signs():
    x, y, _, t = road_at(367, 4.35)                     # the photo stands on the inner side, so that it hides none of the water
    with k.at(x, y, ground(x, y) - .05, rz=t - 24):
        for s in (1, -1): block(k, .14, .14, 2.45, (s * .82, .12, -.2), col=CEDAR_DARK, m='wood')
        board(k, 'pure', 1.2, .9, (0, 0, 1.52), col=CEDAR_DARK, rim=.13); prism(k, [(-.42, 2.22), (.12, 2.42), (.52, 2.24), (.52, 2.16), (.12, 2.32), (-.42, 2.12)], -1.05, 1.05, col='#3a4058', m='shingle'); prism(k, [(-.40, 2.25), (.12, 2.44), (.50, 2.26), (.46, 2.42), (.12, 2.60), (-.36, 2.41)], -1.0, 1.0, col='snow', m='snow'); k.lamp(0, -.55, 2.12, 3.2, p=.50, size=.05, halo=.3); k.solid(0, .1, 1.9, .3, h=2)
    x, y, _, t = road_at(378.5, -3.75)
    with k.at(x, y, ground(x, y), rz=t + 14):           # sold: a white post with a hanging board, the last thing before the road goes on
        block(k, .14, .14, 1.86, (0, .04, -.2), col='white', m='wood'); block(k, 1.06, .10, .10, (.42, .04, 1.44), col='white', m='wood'); [block(k, .05, .05, .14, (.50 + s * .26, .04, 1.30), col='char', m='metal') for s in (1, -1)]; board(k, 'sold', .60, .40, (.50, 0, 1.02), col='white', rim=.07, deep=.16, lip=.02); k.lamp(.50, -.42, 1.40, 2.6, p=.36, size=.045, halo=.3); k.solid(.3, 0, 1.1, .15, h=2)

def odds():
    """Things people left standing around."""
    with k.at(13.85, 26.40, ground(13.85, 26.4)): parcel(k, .56, .44, .36, (0, 0, 0), 8, tape='signal'); parcel(k, .48, .40, .28, (-.02, .02, .36), -6, tape='signal')
    with k.at(11.15, 26.20, ground(11.15, 26.20)):      # rubber boots by the door
        for s in (0, .20): k.cyl(.075, .36, (s, 0, 0), col='orange', m='plain', n=7, r2=.085, b=0); block(k, .13, .24, .10, (s, -.10, 0), col='orange')
    k.cyl(.16, .32, (6.95, 26.90, DECK), col='steel', m='metal', n=9, r2=.21, b=0)
    for i, (x, y, w) in enumerate(((9.35, 26.43, 1.3), (10.4, 26.40, .7))):                # planters with the first shoots of the year
        with k.at(x, y, ground(x, y) - .02): block(k, w, .34, .32, col=CEDAR, m='wood'); [tuft(k, (-w / 2 + .18 + j * .24, 0, .30), .16, .32, 5, .06, SHOOTS[(i + j) % 3], seed=j + i * 9, droop=.3) for j in range(int(w / .24))]
    for x, y, r in ((-4.2, 28.0, .60), (.95, 26.62, .36), (15.0, 27.6, .7), (14.9, 30.6, .6), (-5.6, 26.9, .6)): cushion(k, r, (x, y, ground(x, y) - .03), (1.3, 1, .34), 'snow', 'snow', seed=int(x * 7 + 90), n=2, j=.01)

def places_for_trees():
    for kind, x, y in (('tree_birch', 15.6, 28.2), ('tree_spruce', 10.6, 32.7), ('tree_spruce', 13.6, 32.5), ('tree_spruce', -9.2, 25.9), ('flowers', -2.9, 27.3), ('flowers', .9, 26.85), ('flowers', 7.6, 26.35), ('flowers', 9.9, 26.05), ('flowers', 14.9, 26.6), ('flowers', -4.9, 27.0)): k.spot(kind, x, y, ground(x, y))
    k.spot('steam', CX + .2, CY, POOL + .05); k.spot('well', CX + .25, CY + .1, POOL)


spring(); cliff(); weir(); channel(); cascade(); footbridge(); deck(); lookout(); columns(); arm(); lab(); kiosk(); signs(); odds(); places_for_trees()
k.lamp(CX - .8, CY - .1, POOL + .45, 4.8, 'signal', .85, .08, .35); k.lamp(CX + .8, CY + .1, POOL + .45, 4.8, 'signal', .85, .08, .35); k.lamp(4.2, 32.2, 8.0, 5.5, p=.30, size=.05, halo=0)
peel(k, ground); k.save()
