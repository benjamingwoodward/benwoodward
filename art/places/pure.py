"""Pureflow (age 22): the spring where the island's water begins, and the small laboratory beside it. Night, thaw.

The road passes on the south side, coming from the west. The water wells up in a rock basin, runs over a measuring
weir and under a footbridge, and drops off the edge into the stream at the foot of the cliff.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from tech import *; from island import ground

k = Kit('pure')
POOL, RUN, DECK = 10.27, 9.44, 10.14                    # water in the basin, water in the channel, top of the deck and of the lab's floor
CX, CY = 4.15, 28.02                                    # middle of the basin


# ---------- water ----------
def shore(a, grow=0):
    """The edge of the basin at an angle."""
    return CX + (2.02 + grow) * math.cos(a) * (1 + .05 * math.sin(3 * a + 1)), CY + (1.30 + grow) * math.sin(a) * (1 + .06 * math.cos(2 * a + .5))

def basin():
    """The surface of the spring. It is lit from below: palest where the water wells up, dark at the edge."""
    rings, n, V, F = 14, 44, [(CX + .25, CY + .1, .035)], []
    for i in range(1, rings + 1):
        t = i / rings; lift = .03 * math.exp(-t * 5) + .007 * math.cos(t * 26) * math.exp(-t * 2.2)
        for j in range(n): x, y = shore(math.tau * j / n, .06); V.append((CX + .25 * (1 - t) + (x - CX) * t, CY + .1 * (1 - t) + (y - CY) * t, lift))
    F += [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)]
    for i in range(rings - 1):
        for j in range(n): a, b = 1 + i * n + j, 1 + i * n + (j + 1) % n; F.append((a, a + n, b + n, b))
    deep, mid, pale = lin('#0b3444'), lin('#2f9fbd'), lin('#dcfaff')
    def tint(P, C):
        t = np.clip(np.hypot((P[:, 0:1] - .25) / 2.0, (P[:, 1:2] - .1) / 1.3), 0, 1) ** .75; w = .5 + .5 * np.sin(P[:, 0:1] * 3.1 + 1.3 * np.sin(P[:, 1:2] * 4.3)); t = np.clip(t + (w - .5) * .16, 0, 1)
        return np.where(t < .42, pale + (mid - pale) * (t / .42), mid + (deep - mid) * ((t - .42) / .58))
    with k.node('pool', (0, 0, POOL)): sheet(k, [(x - CX, y - CY, z) for x, y, z in V], F, at=(CX, CY, 0), col='signal', m='glass', gloss=.95, glow=.34, smooth=180, grad=lambda P, C: tint(P - np.array([CX, CY, 0], 'f'), C))

def running(name, path, side, width, seed=0, n=7, bright=.5, glow=.16, ripple=.03, step=.12):
    """Running water: a wavy ribbon with paler strands. path goes downstream, side is the way across."""
    q = random.Random(seed); P = resample(ease([Vector(p) for p in path]), step); s = Vector(side).normalized(); ph = [q.uniform(0, 6.3) for _ in range(4)]; V, F = [], []
    for i, p in enumerate(P):
        t = i / (len(P) - 1); w = width[0] + (width[1] - width[0]) * t if isinstance(width, tuple) else width; d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; up = s.cross(d.normalized())
        if up.z < 0 or (abs(up.z) < .05 and up.y < 0): up = -up
        for j in range(n + 1): u = j / n - .5; V.append(p + s * u * w * (1 + .05 * math.sin(i * .9 + ph[0])) + up * ripple * (math.sin(j * 2.1 + ph[1] + i * .15) + .5 * math.sin(i * 1.3 + j * .7 + ph[2])))
    for i in range(len(P) - 1):
        for j in range(n): a = i * (n + 1) + j; F.append((a, a + 1, a + n + 2, a + n + 1))
    base, foam = lin('#4db0cc'), lin('#eefcff')
    def tint(X, C): u = X @ np.array(s, 'f'); w = .5 + .5 * np.sin(u * 23 + ph[3] + 1.2 * np.sin(X[:, 2] * 3)); f = np.clip(w * bright + .25 * np.sin(X[:, 2] * 9 + u * 5), 0, 1)[:, None]; return base + (foam - base) * f
    with k.node(name): sheet(k, V, F, both=True, col='signal', m='ice', gloss=.8, glow=glow, smooth=180, grad=tint)


# ---------- rocks, moss, ice ----------
def spring():
    basin(); q = random.Random(11)
    # low stones toward the road so that the water shows, a taller group behind it
    for i in range(27):
        a = math.tau * (i + q.uniform(-.2, .2)) / 27; d = math.degrees(a) % 360
        if 166 < d < 196: continue                      # the weir
        back = max(0, math.sin(a - .35)); r = q.uniform(.30, .42) + back * q.uniform(.05, .30); x, y = shore(a, r * .72); top = POOL + q.uniform(.05, .16) + back ** 2 * q.uniform(.12, .55)
        if 200 < d < 340: r = min(r, .34); y = max(y, 26.60 + r * .55)
        boulder(k, r, (x, y, top - r * .72), (1.15, .95, .95), q.choice([BASALT, WET, '#54565f']), seed=i + 3, gloss=.3, grad=(top - .14, top + .10, q.choice(['moss', '#59703f', BASALT])))
    for i, (x, y, r, z, kk) in enumerate(((6.05, 29.25, .72, 10.35, (1, .9, 1.25)), (5.1, 29.75, .62, 10.2, (1.2, .8, 1)), (6.65, 28.6, .42, 10.12, (1, 1, 1)), (2.35, 29.25, .5, 10.12, (1.1, .9, 1)))): boulder(k, r, (x, y, z), kk, WET, seed=40 + i, gloss=.28, grad=(z + r * .55, z + r * 1.05, 'moss'))
    # a second course fills the gap down to the ground
    for i in range(22):
        a = math.tau * i / 22; d = math.degrees(a)
        if 160 < d < 200: continue
        x, y = shore(a, .42); y = max(y, 26.78); boulder(k, q.uniform(.38, .5), (x, y, POOL - .42), (1.1, 1, .85), WET, seed=70 + i)
    # the cliff under the basin, toward the stream
    for i in range(26): x, z = q.uniform(1.4, 8.3), q.uniform(4.6, 9.7); y = 30.35 - (z - 4.6) * .19 + q.uniform(-.25, .2); boulder(k, q.uniform(.5, .95), (x, y, z), (1.25, .8, .9), q.choice([BASALT, WET, '#50525b']), seed=100 + i, gloss=.18)
    # what grows and what melts
    for i, (a, r) in enumerate(((205, .26), (236, .20), (262, .30), (300, .24), (322, .2), (20, .24), (52, .3), (95, .26), (140, .24))): x, y = shore(math.radians(a), .30); cushion(k, r, (x, max(y, 26.72), POOL + .10 + .12 * max(0, math.sin(math.radians(a)))), (1.2, .9, .5), q.choice(['moss', '#7d9150', '#5f7a3e']), seed=i)
    for a, w, r0 in ((35, 40, .62), (78, 34, .70), (118, 30, .74), (330, 26, .78), (232, 22, .80)): ice(a, w, r0, q)
    with k.small():
        for i in range(34): a = q.uniform(0, math.tau); x, y = shore(a, q.uniform(.25, .75)); y = max(y, 26.62); tuft(k, (x, y, POOL - .05 + .2 * max(0, math.sin(a))), .10, q.uniform(.12, .24), 7, .014, q.choice(['leaf', '#93ad57', 'moss']), seed=i, droop=.6)

def ice(a, w, r0, q):
    """A thin melting sheet that still holds on to the rocks."""
    n = 9; V = []
    for i in range(n + 1): t = math.radians(a - w / 2 + w * i / n); x, y = shore(t, .12); V.append((x, y))
    for i in range(n, -1, -1): t = math.radians(a - w / 2 + w * i / n); x, y = shore(t); f = r0 + .16 * abs(i / n - .5) * 2 + q.uniform(-.05, .05); V.append((CX + (x - CX) * f, CY + (y - CY) * f))
    m = len(V); k.mesh([(x, y, POOL + .012) for x, y in V] + [(x, y, POOL + .045) for x, y in V], [tuple(range(m))[::-1], tuple(range(m, 2 * m))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], col='#d5eef7', m='ice', b=.010, seg=1, gloss=.85, glow=.05)

def weir():
    """A copper plate with a notch measures how much water the spring gives."""
    x, y = 2.12, 27.92
    with k.at(x, y, 0, rz=-90): k.slab([(-.62, 9.1), (.62, 9.1), (.62, POOL + .16), (.36, POOL + .16), (.30, POOL - .07), (-.30, POOL - .07), (-.36, POOL + .16), (-.62, POOL + .16)], .035, col=COPPER, m='metal', b=.008, seg=1, gloss=.55)
    running('weir', [(x + .16, y, POOL + .005), (x, y, POOL - .005), (x - .11, y, POOL - .10), (x - .20, y, POOL - .42), (x - .24, y, RUN - .02)], (0, 1, 0), (.58, .70), 1, bright=.75, glow=.3, ripple=.012, step=.07)
    for s in (1, -1):
        boulder(k, .46, (x - .05, y + s * .86, 9.95), (.9, .8, 1.15), BASALT, seed=130 + s, gloss=.3, grad=(10.2, 10.45, 'moss')); boulder(k, .34, (x - .55, y + s * .78, 9.55), (1, .8, .9), WET, seed=133 + s, gloss=.35)
    with k.at(x - .16, y - .50, 0):                     # the level gauge: ten marks to read the water by
        k.box(.09, .025, 1.25, (0, 0, 9.35), col='white', m='wood', b=.005, seg=1)
        with k.small(): [k.box(.05 if i % 5 else .08, .006, .028, (.012 if i % 5 else 0, -.014, 9.50 + i * .10), col='orange' if i % 5 == 0 else 'char', b=0) for i in range(11)]
    k.lamp(x - .45, y, RUN + .42, 3, 'signal', .34, .06, .5)

def channel():
    """The run between weir and cliff edge, laid with stones."""
    running('run', [(1.95, 27.92, RUN), (1.0, 27.94, RUN - .01), (0, 28.0, RUN - .02), (-1.0, 28.1, RUN - .03), (-1.75, 28.35, RUN - .04), (-2.05, 28.85, RUN - .06)], (-.25, 1, 0), (.86, .80), 2, n=8, bright=.35, glow=.12, ripple=.012)
    q = random.Random(5)
    for i in range(24):
        t = i / 23; x = 1.75 - 3.6 * t
        for s in (1, -1):
            if s > 0 and x < -1.35: continue
            y = 27.95 + .20 * t + s * (.62 + q.uniform(-.04, .06)); r = q.uniform(.17, .28); z = RUN + q.uniform(-.02, .07); boulder(k, r, (x + q.uniform(-.05, .05), y, z - r * .25), (1.2, .9, .8), q.choice([BASALT, WET, '#5b5d66']), seed=200 + 2 * i + s, gloss=.25, grad=(z + r * .3, z + r * .7, q.choice(['moss', '#6c8448', BASALT])))
    for i in range(7): cushion(k, q.uniform(.12, .22), (1.6 - i * .55, 27.95 - .82 - q.uniform(0, .2), RUN + .10), (1.3, .9, .45), q.choice(['moss', '#7d9150']), seed=i + 20)

def cascade():
    """Down the cliff in three steps to the head of the stream."""
    x = -2.12; path = [(x + .05, 28.8, RUN - .05), (x, 29.05, RUN - .12), (x, 29.22, 8.6), (x - .02, 29.30, 7.95), (x - .04, 29.62, 7.82), (x - .05, 29.82, 7.1), (x - .06, 29.92, 6.3), (x - .08, 30.25, 6.16), (x - .10, 30.5, 5.5), (x - .12, 30.62, 4.7), (x - .14, 30.95, 4.42)]
    running('fall', path, (1, .08, 0), (.72, 1.15), 3, n=9, bright=.8, glow=.20, ripple=.035, step=.14); q = random.Random(9)
    for z0, y0 in ((8.0, 29.0), (6.25, 29.65), (4.6, 30.35)):
        for s in (1, -1):
            for j in range(3): r = q.uniform(.45, .72); boulder(k, r, (x + s * (.78 + j * .52), y0 - .1 * j + q.uniform(-.1, .1), z0 + q.uniform(-.2, .5)), (1, .85, 1.1), q.choice([BASALT, WET]), seed=300 + int(z0 * 10) + s * 3 + j, gloss=.3)
        boulder(k, .62, (x, y0 - .28, z0 - .28), (1.2, .8, .75), WET, seed=340 + int(z0), gloss=.4)
    icicles(k, 1.1, (x - .75, 29.25, 9.1), n=7, long=.75, seed=3); icicles(k, .9, (x + .85, 29.3, 8.9), n=6, long=.55, seed=4); icicles(k, .8, (x - .5, 29.95, 7.5), n=5, long=.5, seed=5)
    k.lamp(x, 29.75, 8.6, 4, 'signal', .30, .06, .3); k.lamp(x - .1, 30.95, 5.4, 4.5, 'signal', .34, .06, .3)
    for i, p in enumerate([(1.9, 27.92, RUN), (.6, 27.95, RUN), (-.8, 28.08, RUN)] + path[::2]): k.spot(f'water_{i + 1:02d}', *p)


# ---------- wood: footbridge, deck, chairs ----------
def footbridge():
    """From the road over the channel to the lookout."""
    y0, y1, x = 26.62, 29.42, -.62; L = y1 - y0; high = lambda t: 9.66 + (DECK - 9.66) * t + .13 * math.sin(math.pi * t); n = 19
    for i in range(n): t = (i + .5) / n; k.box(1.12 + random.Random(i).uniform(-.03, .03), L / n - .014, .05, (x, y0 + L * t, high(t) - .05), (math.degrees(math.atan2(high(min(t + .02, 1)) - high(max(t - .02, 0)), L * .04)), 0, 0), CEDAR, m='wood', b=.007, seg=1, j=.08)
    P = [(y0 + L * i / 12, high(i / 12)) for i in range(13)]
    for s in (1, -1):
        X = x + s * .56; sweep(k, [(X - s * .05, y, z - .05) for y, z in P], bar(-.035, .035, -.17, 0), col=CEDAR_DARK, m='wood')
        for i in (0, 4, 8, 12): y, z = P[i]; k.box(.06, .06, .92, (X, y, z - .12), col=CEDAR_DARK, m='wood', b=.010, seg=1)
        sweep(k, [(X, y, z + .80) for y, z in P], bar(-.035, .035, 0, .045), col=CEDAR, m='wood'); line(k, [(X - s * .012, y, z + .787) for y, z in P], r=.009)
        for h in (.28, .53): k.tube([(X, y, z + h) for y, z in P], .008, col='steel', m='metal', n=4, round=False)
    k.lamp(x, y0 + L * .3, high(.3) + .7, 2.6, p=.13, size=.04, halo=.25); k.lamp(x, y0 + L * .75, high(.75) + .7, 2.6, p=.13, size=.04, halo=.25)

def deck():
    """The lookout on stilts, a walk behind the basin, and boards in front of the lab."""
    planks(k, -1.35, 3.3, 29.42, 31.05, DECK, seed=1); planks(k, 3.3, 8.6, 29.85, 30.75, DECK, seed=2); planks(k, 6.55, 8.6, 26.78, 29.85, DECK, seed=3, along='x', keep=lambda x, y: math.hypot((x - CX) / 2.55, (y - CY) / 1.95) > 1)
    for x0, x1, y in ((-1.35, 3.3, 29.55), (-1.35, 3.3, 30.90), (3.3, 8.6, 30.62), (3.3, 8.6, 29.98)): k.box(x1 - x0, .08, .16, ((x0 + x1) / 2, y, DECK - .21), col=CEDAR_DARK, m='wood', b=.01, seg=1, sub=1.4)
    for x, y in ((-1.2, 30.88), (1.0, 30.88), (3.15, 30.88), (5.4, 30.60), (7.9, 30.60), (-1.2, 29.6)): z = ground(x, y) - .5; k.box(.13, .13, DECK - .2 - z, (x, y, z), col=CEDAR_DARK, m='wood', b=.014, seg=1, sub=1.2)
    for a, b in ((-1.2, 1.0), (1.0, 3.15)):
        for s in (1, -1): k.tube([((a, b)[s < 0], 30.88, 9.7), ((a, b)[s > 0], 30.88, 7.3)], .022, col='char', m='metal', n=5, round=False)
    for a, b in (((-1.32, 29.55), (-1.32, 31.0)), ((-1.32, 31.0), (3.27, 31.0)), ((3.27, 30.72), (8.5, 30.72))): rail(k, [(*a, DECK), (*b, DECK)])

def chair(x, y, rz, seed):
    """A low deck chair of cedar slats."""
    with k.at(x, y, DECK, rz=rz):
        for i in range(6): k.box(.52, .075, .022, (0, -.24 + i * .088, .30 - i * .018), (-11, 0, 0), CEDAR, m='wood', b=.005, seg=1, j=.08)
        for i in range(6): k.box(.075, .022, .62, (-.22 + i * .088, .27, .20), (-22, 0, 0), CEDAR, m='wood', b=.005, seg=1, j=.08)
        for s in (1, -1): k.box(.05, .62, .045, (s * .29, .02, .13), (-6, 0, 0), CEDAR_DARK, m='wood', b=.008, seg=1); k.box(.05, .05, .44, (s * .29, -.24, 0), col=CEDAR_DARK, m='wood', b=.008, seg=1); k.box(.09, .60, .025, (s * .30, -.02, .46), col=CEDAR, m='wood', b=.007, seg=1); k.box(.05, .05, .46, (s * .29, .22, 0), col=CEDAR_DARK, m='wood', b=.008, seg=1)

def blanket(x, y, rz):
    """A striped wool blanket that lies over both chairs."""
    prof = [(-.40, .16), (-.36, .30), (-.22, .345), (0, .31), (.17, .27), (.25, .38), (.34, .62), (.42, .82), (.46, .80), (.49, .60), (.50, .42)]; cols = ['falu', 'cream', 'mustard', 'cream', 'falu', 'duck', 'falu', 'cream', 'mustard', 'cream', 'falu']; W = 1.34; n = len(cols)
    with k.at(x, y, DECK, rz=rz):
        for i, c in enumerate(cols):
            V, F = [], []
            for a in (0, .5, 1):
                u = -W / 2 + W * (i + a) / n; sag = -.055 * math.exp(-(u / .16) ** 2)
                V += [(u, py + .012 * math.sin(u * 17 + j), pz + sag + .016 * math.sin(u * 13 + j * 1.3)) for j, (py, pz) in enumerate(prof)]
            m = len(prof); F = [(s * m + j, (s + 1) * m + j, (s + 1) * m + j + 1, s * m + j + 1) for s in range(2) for j in range(m - 1)]; k.mesh(V, F, col=c, m='cloth', mods=[thicken(.022)], smooth=60)

def lookout():
    chair(.55, 30.15, 200, 1); chair(1.35, 30.10, 192, 2); blanket(.95, 30.12, 196)
    with k.at(2.05, 30.3, DECK): k.cyl(.20, .03, (0, 0, .40), col=CEDAR, m='wood', n=18, b=.008, seg=1); k.cyl(.028, .40, col='char', m='metal', n=8, b=0); k.cyl(.13, .02, col='char', m='metal', n=14, b=0)
    lantern(k, (2.02, 30.36, DECK + .43), .8, p=.40, r=4); mug(k, (2.13, 30.22, DECK + .43), 'cream'); mug(k, (1.95, 30.17, DECK + .43), 'orange', 80); lantern(k, (-1.0, 30.7, DECK), 1.05, p=.35, r=3.6)


# ---------- the five columns and the arm ----------
def columns():
    """Five glass columns with water at different heights. Nodes level1..level5 are the water: stretch them upward to raise it."""
    tall, full = (2.35, 2.65, 2.95, 3.25, 3.55), (.52, .84, .38, .70, .60); cx = lambda i: (i - 2) * .47
    with k.at(7.42, 27.98, DECK, rz=-66):
        k.box(2.55, .56, .20, col=CEDAR_DARK, m='wood', b=.02, sub=.8); k.box(2.46, .48, .05, (0, 0, .20), col='char', m='metal', b=.012, gloss=.4)
        for s in (1, -1): k.box(.09, .12, 3.95 + s * .0, (s * 1.27, .10, 0), col=CEDAR, m='wood', b=.014, seg=1, sub=1.2)
        for h, d in ((1.16, .0), (2.18, .0)): k.box(2.6, .05, .07, (0, .235, h), col=CEDAR, m='wood', b=.010, seg=1, sub=1.0)
        k.box(2.72, .16, .08, (0, .10, 3.95), col=CEDAR, m='wood', b=.014, seg=1, sub=1)
        line(k, [(-1.2, -.252, .235), (1.2, -.252, .235)], 'signal', .011)
        for i in range(5):
            x, H, h = cx(i), tall[i], tall[i] * full[i]
            with k.at(x, 0, .25):
                k.lathe([(0, 0), (.205, 0), (.205, .05), (.185, .07), (.185, .17), (.20, .19), (.20, .22), (0, .22)], col=COPPER, m='metal', n=20, gloss=.6); hoop(k, .188, .012, (0, 0, .235), n=20, col='signal', glow=1, m='led')
                z0 = .24; deep, pale = lin('#1f7f9c'), lin('#d8f8ff')
                with moving(k, f'level{i + 1}', 0, 0, z0):
                    k.cyl(.150, h, col='signal', m='glass', n=20, b=0, sub=.35, smooth=60, gloss=.9, glow=.30, grad=lambda P, C, h=h: pale + (deep - pale) * np.clip((P[:, 2:3] / h), 0, 1) ** .55); k.cyl(.151, .022, (0, 0, h - .006), col='#e8fdff', m='led', n=20, b=0, glow=.8)
                for a in (25, 155, 205, 335): r = math.radians(a); k.tube([(.170 * math.cos(r), .170 * math.sin(r), z0), (.170 * math.cos(r), .170 * math.sin(r), z0 + H - .3)], .0055, col='#cfeaf2', m='glass', n=4, round=False, gloss=.9, glow=.10)
                top = z0 + H - .30; [hoop(k, .172, .008, (0, 0, z0 + (top - z0) * f), n=18, col='steel', m='metal', gloss=.6) for f in (.33, .66)]
                with glass(k): k.cyl(.166, H - .3, (0, 0, z0), col='#dff2f6', m='glass', n=24, b=0, smooth=60, gloss=1)
                k.lathe([(0, 0), (.19, 0), (.19, .05), (.16, .07), (.15, .13), (.06, .17), (.045, .22), (0, .22)], (0, 0, top), col=COPPER, m='metal', n=20, gloss=.6)
                end = 3.62 - .25; k.tube(ease([Vector(p) for p in [(0, 0, top + .2), (0, 0, top + .34), (0, .06, min(top + .5, end - .10)), (0, .20, end - .02), (0, .42, end)]]) if top + .5 < end else [(0, 0, top + .2), (0, .10, top + .3), (0, .42, end)], .024, col=COPPER, m='metal', n=7, round=False, gloss=.6)
                with k.small():
                    for q in range(round((H - .4) / .1)): k.box(.022 if q % 5 else .04, .004, .010, (.215, .035, z0 + .1 + q * .1), col='white', b=0)
                    k.box(.05, .012, H - .35, (.215, .045, z0 + .05), col='char', m='metal', b=0)
                    if i % 2 == 0: hoop(k, .045, .008, (0, .21, .62), (90, 0, 0), n=12, col='orange', m='metal'); k.tube([(0, .17, .62), (0, .25, .62)], .008, col='steel', n=5, m='metal', round=False)
        k.tube([(-1.12, .42, 3.62), (1.12, .42, 3.62), (1.34, .44, 3.52), (1.42, .50, 3.2), (1.42, .52, 1.2), (1.42, .58, .5), (1.40, .85, .28), (1.38, 1.5, .24)], .042, col=COPPER, m='metal', n=9, gloss=.6); k.cyl(.06, .03, (-1.13, .42, 3.62), (0, -90, 0), COPPER, m='metal', n=12, b=0, gloss=.6)
        # the pipe that draws water from the basin
        k.tube([(-.55, -.24, .12), (-.55, -.42, .12), (-.62, -.72, .30), (-.80, -1.0, .62), (-.95, -1.35, .66), (-1.05, -1.65, .42), (-1.1, -1.8, .05)], .036, col=COPPER, m='metal', n=8, gloss=.6)
        for x in (-.7, .35, 1.15): k.lamp(x, -.42, .55, 3.4, 'signal', .20, .05, .35)
        k.lamp(.6, -.30, 2.6, 3.4, 'signal', .14, .05, .2); k.solid(0, 0, 2.7, .6, h=4)

def arm():
    """The sampling arm. probe_base turns, probe_arm tilts at the shoulder, probe_tip slides down into the water."""
    x, y, z = 5.98, 29.22, 11.0
    k.cyl(.17, .10, (x, y, z - .06), col='char', m='metal', n=18, b=.012, seg=1, gloss=.4)
    with moving(k, 'probe_base', x, y, z + .04, rz=118):           # +y of the arm looks across the water
        k.lathe([(0, 0), (.14, 0), (.14, .05), (.11, .08), (.10, .30), (.07, .34), (0, .34)], col='white', m='metal', n=18, gloss=.5); hoop(k, .142, .008, (0, 0, .06), n=20, col='signal', glow=1, m='led')
        for s in (1, -1): k.plate(.20, .24, .035, .09, (s * .085, 0, .40), (0, 0, 90), 'orange', m='metal', b=.008, seg=1, gloss=.45)
        with k.node('probe_arm', (0, 0, .42), (14, 0, 0), 'probe_base'):
            k.cyl(.075, .13, (-.065, 0, 0), (0, 90, 0), 'char', m='metal', n=16, b=.008, seg=1, gloss=.4); k.box(.085, 1.30, .10, (0, .66, -.05), (0, 0, 0), 'white', m='metal', b=.022, seg=2, top=(.8, .96), gloss=.5); k.box(.09, .30, .012, (0, .42, .046), col='orange', m='metal', b=.004, seg=1)
            k.box(.12, .22, .16, (0, -.18, -.08), col='char', m='metal', b=.02, seg=1); k.tube([(.05, -.1, .06), (.055, .35, .10), (.055, .9, .09), (.03, 1.28, .03)], .009, col='orange', n=5); k.cyl(.062, .12, (-.06, 1.30, -.01), (0, 90, 0), 'orange', m='metal', n=14, b=.008, seg=1, gloss=.45)
            with k.node('probe_tip', (0, 1.30, -.01), (-14, 0, 0), 'probe_arm'):
                k.box(.075, .075, .20, (0, 0, -.18), col='char', m='metal', b=.012, seg=1); k.cyl(.016, .62, (0, 0, -.78), col='silver', m='metal', n=8, b=0, gloss=.8); k.cyl(.032, .16, (0, 0, -.92), col='#e9fbff', m='led', n=10, b=.008, seg=1, glow=.7); k.cyl(.026, .05, (0, 0, -.96), col=COPPER, m='metal', n=10, b=0, r2=.034, gloss=.6)
    k.spot('dip', 5.98 + 1.26 * math.cos(math.radians(208)), 29.22 + 1.26 * math.sin(math.radians(208)), POOL)


# ---------- the laboratory ----------
W, D, EAVE, PITCH = 4.2, 5.8, 2.45, 48                  # its glass gable looks west, toward the road coming up
RISE = math.tan(math.radians(PITCH)) * W / 2; SPLIT = .45                  # glass in front of this line, cedar behind it

def profile(w, h, rise): return [(-w / 2, 0), (w / 2, 0), (w / 2, h), (0, h + rise), (-w / 2, h)]

def bottle(at, r=.032, h=.17, col='signal', fill=.7, cap='cedar'):
    x, y, z = at; k.lathe([(0, 0), (r, 0), (r, h * fill), (0, h * fill)], at, col=col, m='led', n=8, glow=.42); k.lathe([(r * .97, h * fill), (r, h * .72), (r * .42, h * .86), (r * .42, h)], at, col='#cfe6ec', m='glass', n=8, gloss=.9); k.cyl(r * .5, h * .12, (x, y, z + h * .97), col=CEDAR if cap == 'cedar' else cap, n=8, b=0)

def lab():
    with k.at(11.4, 28.8, DECK, rz=-90):
        frame(); cedar_half(); inside(); roof_things()

def frame():
    """The greenhouse half: cedar portals with glass between them."""
    t = .15; inner = [(W / 2 - t, 0), (W / 2 - t, EAVE - .06), (0, EAVE + RISE - .22), (-W / 2 + t, EAVE - .06), (-W / 2 + t, 0)]; hoops = [-D / 2 + .05 + i * (SPLIT + D / 2 - .05) / 4 for i in range(5)]
    for i, y in enumerate(hoops): k.slab([(-W / 2, 0), (-W / 2, EAVE), (0, EAVE + RISE), (W / 2, EAVE), (W / 2, 0)] + inner, .09 if i else .12, (0, y, 0), col=CEDAR, m='wood', b=.010, seg=1, sub=1.3)
    y0, y1 = -D / 2, SPLIT; L, c = y1 - y0, (y0 + y1) / 2; k.box(W + .16, L + .12, .34 + .8, (0, c - .02, -.80), col='#8f8c88', m='stone', b=.02, sub=.9); k.box(W - .1, L, .02, (0, c, .335), col='oak', m='boards', b=0, sub=.6)
    slope = math.radians(PITCH); S = W / 2 / math.cos(slope)
    for s in (1, -1):
        k.box(.13, L + .10, .06, (s * (W / 2 - .02), c, .33), col=CEDAR, m='wood', b=.010, seg=1, sub=1.2); k.box(.13, L + .22, .12, (s * (W / 2 + .01), c, EAVE - .06), col=CEDAR, m='wood', b=.012, seg=1, sub=1.2)
        for z in (1.0, 1.72): k.box(.035, L, .035, (s * (W / 2 - .03), c, z), col=CEDAR_DARK, m='wood', b=0)
        with k.at(0, 0, EAVE + RISE, ry=(PITCH if s > 0 else 180 - PITCH)):
            up = s; [k.box(.05, L + .2, .045, (S * f, c, .025 * up - .02), col=CEDAR_DARK, m='wood', b=0) for f in (.30, .62)]; k.box(.10, L + .28, .055, (S + .17, c, .02 * up - .03), col=CEDAR, m='wood', b=.010, seg=1)
            with glass(k): sheet(k, [(.05, y0 - .1, .07 * up), (S + .2, y0 - .1, .07 * up), (S + .2, y1, .07 * up), (.05, y1, .07 * up)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], col='#dff2f6', m='glass', gloss=1)
        with glass(k): X = s * (W / 2 - .01); sheet(k, [(X, y0, .4), (X, y1, .4), (X, y1, EAVE - .06), (X, y0, EAVE - .06)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], col='#dff2f6', m='glass', gloss=1)
    k.box(.13, L + .34, .16, (0, c - .02, EAVE + RISE - .10), col=CEDAR, m='wood', b=.014, seg=1, sub=1.2); line(k, [(0, y0 - .16, EAVE + RISE - .115), (0, y1, EAVE + RISE - .115)], r=.010)
    y = -D / 2 + .05                                    # the west gable: bars, a cross beam, a glass door that stands open
    for x in (-.80, .12, 1.04): k.box(.05, .055, EAVE + (W / 2 - abs(x)) * math.tan(slope) - .20, (x, y, .1), col=CEDAR_DARK, m='wood', b=.006, seg=1)
    k.box(W - .2, .06, .09, (0, y, 2.06), col=CEDAR, m='wood', b=.010, seg=1); k.box(W * .52, .05, .06, (0, y, EAVE + RISE * .46), col=CEDAR_DARK, m='wood', b=.006, seg=1); k.box(2.6, .06, .05, (.55, y, 1.05), col=CEDAR_DARK, m='wood', b=.006, seg=1)
    with glass(k):
        P = [(-.80, .4), (W / 2 - .15, .4), (W / 2 - .15, EAVE), (0, EAVE + RISE - .2), (-W / 2 + .15, EAVE), (-W / 2 + .15, 2.1), (-.80, 2.1)]; sheet(k, [(x, y, z) for x, z in P], [tuple(range(len(P)))], col='#dff2f6', m='glass', gloss=1)
    with k.at(-W / 2 + .19, y - .02, .02, rz=-68):
        for a, b, w, h in ((0, .78, .78, .07), (0, .78, .78, .10)): pass
        for x in (.035, .745): k.box(.07, .045, 1.98, (x, 0, 0), col=CEDAR, m='wood', b=.008, seg=1)
        for z, h in ((0, .16), (.98, .06), (1.91, .07)): k.box(.70, .042, h, (.39, 0, z), col=CEDAR, m='wood', b=.008, seg=1)
        k.tube([(.69, -.03, .9), (.69, -.07, .92), (.69, -.07, 1.12), (.69, -.03, 1.14)], .009, col=COPPER, m='metal', n=5, round=False)
        with glass(k): sheet(k, [(.07, 0, .16), (.71, 0, .16), (.71, 0, 1.91), (.07, 0, 1.91)], [(0, 1, 2, 3)], col='#dff2f6', m='glass', gloss=1)

def cedar_half():
    """The instrument half: closed, warm, with a round window and the door to the road."""
    y0, y1 = SPLIT, D / 2; L, c = y1 - y0, (y0 + y1) / 2
    k.slab(profile(W, EAVE, RISE), .12, (0, y0 + .03, 0), col='#c99a6c', m='boards', b=.01, seg=1, sub=.7); k.slab(profile(W, EAVE, RISE), .14, (0, y1 - .07, 0), col=CEDAR, m='boards', b=.012, seg=1, sub=.7); k.box(W + .12, L + .06, .30 + 1.2, (0, c, -1.2), col='#8f8c88', m='stone', b=.02, sub=.8)
    with k.at(W / 2 - .07, c, 0, rz=90):                # the wall to the road
        k.slab([(-L / 2, 0), (L / 2, 0), (L / 2, EAVE), (-L / 2, EAVE)], .14, col=CEDAR, m='boards', b=.01, seg=1, sub=.6, cut=[cutter('cyl', .47, 1, (.62, 0, 1.42), (90, 0, 0), n=40)])
        with k.at(.62, 0, 0): k.window(0, .92, 1.0, 1.0, .02, 'office', 1, seed=.2, spill=.9); k.tube(circle(.47, 36), .035, (0, -.075, 1.42), (90, 0, 0), CEDAR_DARK, m='wood', n=8, round=False, closed=True); k.tube(circle(.405, 36), .010, (0, -.09, 1.42), (90, 0, 0), COPPER, m='metal', n=5, round=False, closed=True, gloss=.6); [k.box(*s, (0, -.03, 1.42), col=CEDAR_DARK, m='wood', b=0, mid=True) for s in ((.03, .03, .92), (.92, .03, .03))]
        door(k, -.55, .82, 1.86, y=-.075, z=.12, col='teal', frame=CEDAR_DARK, knob='gold', room='office')
        with k.at(-1.10, -.10, 1.62): k.box(.05, .05, .16, (0, .02, 0), col='char', m='metal', b=.006, seg=1); k.tube([(0, .02, .12), (0, -.14, .20), (0, -.16, .14)], .010, col='char', m='metal', n=5); lantern(k, (0, -.16, -.24), .85, p=.42, r=4.2)
    with k.at(-W / 2 + .07, c, 0, rz=-90): k.slab([(-L / 2, 0), (L / 2, 0), (L / 2, EAVE), (-L / 2, EAVE)], .14, col=CEDAR, m='boards', b=.01, seg=1, sub=.7); window(k, .1, 1.0, 1.1, .75, 3, 1, y=-.07, frame=CEDAR_DARK, room='office')
    with k.at(0, y1 - .01, 0, rz=180): window(k, 0, 1.05, .8, .95, 2, 2, y=0, frame=CEDAR_DARK, room='office'); slats(k, W - .5, .9, (0, -.03, EAVE + .02), pitch=.11, sw=.06, d=.04, col=CEDAR_DARK) if False else None
    with k.at(0, c, 0): roof(k, W, L, EAVE, PITCH, over=(.24, .10), col='#33343b', m='metal', th=.07, seams=.36, trim=CEDAR_DARK)
    with k.at(0, c, EAVE + RISE, rz=180):               # what is left of the winter on the side away from the road
        with k.at(ry=PITCH): snow_sheet(k, 1.25, L * .9, .09, (1.55, 0, .055), seed=4, hang=.16)
    with k.at(-W / 2 - .34, c, EAVE - .30, rz=-90): icicles(k, L * .85, long=.32, seed=8)

def inside():
    """Everything you see through the glass from the road."""
    f = .355; q = random.Random(2)
    # the bench along the road side: monitor, microscope, lamp, notes
    with k.at(1.52, -1.35, f, rz=90):                   # x runs along the bench, its front looks into the room
        with k.at(rz=180):
            k.box(2.7, .66, .055, (0, 0, .70), col='oak', m='wood', b=.010, seg=1, sub=.7); [k.box(.06, .56, .70, (x, 0, 0), col=CEDAR_DARK, m='wood', b=.008, seg=1) for x in (-1.28, .1, 1.28)]; k.box(1.15, .52, .32, (.70, .02, .36), col='#c99a6c', m='wood', b=.010, seg=1); [k.box(.05, .02, .015, (.42 + i * .56, .29, .54), col=COPPER, m='metal', b=0) for i in range(2)]
            z = .755; screen(k, .62, .38, (-.55, -.10, z), 180 + 14, seed=3); screen(k, .34, .44, (-1.02, -.06, z), 180 - 20, seed=5, bars=9); desk_lamp(k, (-.12, .14, z), 160, 1.1, 'orange', p=.30); microscope((.42, 0, z)); mug(k, (-.82, .20, z), 'white')
            with k.small(): k.box(.42, .15, .012, (-.55, .18, z), col='char', m='plain', b=.003, seg=1); k.box(.22, .16, .02, (.02, .20, z), (0, 0, 12), 'cream', m='plain', b=.002, seg=1); k.box(.21, .155, .004, (.02, .20, z + .022), (0, 0, 16), 'paper', b=0)
            for i in range(6): bottle((.86 + i * .075, -.12 + .05 * (i % 2), z), .028, .20, q.choice(['signal', '#7fe0d0', '#ffd08a', '#bfeeff']), q.uniform(.35, .8))
            k.box(.52, .12, .03, (1.04, -.10, z - .005), col=CEDAR_DARK, m='wood', b=.004, seg=1)
    with k.at(.88, -1.75, f): k.cyl(.17, .045, (0, 0, .46), col='mustard', m='cloth', n=16, b=.012, seg=1); k.cyl(.02, .46, col='steel', m='metal', n=8, b=0); [k.box(.24, .03, .02, (.10 * math.cos(a), .10 * math.sin(a), 0), (0, 0, math.degrees(a)), 'steel', m='metal', b=0) for a in (0, 2.09, 4.19)]
    carousel(-.10, -1.42, f)
    # shelves of samples on the wall between the two halves
    with k.at(0, SPLIT - .04, f):
        for i, z in enumerate((.95, 1.32, 1.69, 2.06)):
            for s in (1, -1): k.box(1.30, .20, .028, (s * 1.05, -.11, z), col=CEDAR_DARK, m='wood', b=.005, seg=1); line(k, [(s * 1.05 - .62, -.20, z + .036), (s * 1.05 + .62, -.20, z + .036)], 'signal' if i % 2 else 'lamp', .006, .8)
            for s in (1, -1):
                for j in range(9):
                    if q.random() < .84: bottle((s * 1.05 - .54 + j * .135, -.10 + q.uniform(-.02, .02), z + .030), q.uniform(.030, .042), q.uniform(.16, .26), q.choice(['signal', 'signal', '#8fe3d6', '#5bbfe0', '#ffd79a', '#e8fbff']), q.uniform(.3, .85))
        k.box(1.30, .30, .80, (1.05, -.16, 0), col='#c99a6c', m='wood', b=.012, seg=1, sub=.6); [k.box(.40, .015, .30, (1.05 + (i - 1) * .43, -.318, .10 + r * .34), col=CEDAR, m='wood', b=.006, seg=1, j=.06) for i in range(3) for r in range(2)]
        # a round gauge as big as a clock
        k.cyl(.34, .06, (0, -.02, 2.62), (90, 0, 0), COPPER, m='metal', n=32, b=.012, seg=1, gloss=.6); k.cyl(.295, .012, (0, -.075, 2.62), (90, 0, 0), '#fbf3e2', m='led', n=32, b=0, glow=.35)
        with k.small(): [k.box(.012, .006, .045 if i % 3 else .075, (.25 * math.sin(a), -.092, 2.62 + .25 * math.cos(a)), (0, math.degrees(a), 0), 'char', b=0, mid=True) for i, a in enumerate(math.radians(-135 + 270 * j / 15) for j in range(16))]
        k.box(.018, .008, .25, (.055, -.098, 2.68), (0, 38, 0), 'orange', b=0, mid=True); k.cyl(.03, .02, (0, -.09, 2.62), (90, 0, 0), 'char', m='metal', n=10, b=0)
        door(k, 0, .72, 1.72, y=-.02, col='cream', frame=CEDAR_DARK, step=False, room='office')
    # the green side
    with k.at(-1.62, -.95, f):
        k.box(.52, 2.5, .05, (0, 0, .62), col=CEDAR, m='wood', b=.008, seg=1, sub=.8); [k.box(.05, .05, .62, (sx * .22, sy * 1.18, 0), col=CEDAR_DARK, m='wood', b=0) for sx in (1, -1) for sy in (1, -1)]; k.box(.48, 2.4, .03, (0, 0, .22), col=CEDAR_DARK, m='wood', b=0)
        for i in range(4): k.box(.44, .52, .09, (0, -.92 + i * .60, .67), col='char', m='plain', b=.012, seg=1); tuft(k, (0, -.92 + i * .60, .74), .30, .22 + .1 * (i % 3), 26, .05, ['leaf', '#8fb35a', 'moss', '#a4bf63'][i], seed=i, droop=.5)
        for i, (y, c) in enumerate(((-.9, 'terracotta'), (-.3, 'white'), (.35, 'terracotta'), (.95, 'char'))): pot(k, (0, y, .25), .12, .19, c, ['leaf', 'moss', '#8fb35a', 'spruce'][i], .36, 11, .06, seed=i + 5)
        line(k, [(0, -1.2, 1.36), (0, 1.2, 1.36)], '#ffe0b8', .012); k.box(.10, 2.5, .03, (0, 0, 1.375), col='char', m='metal', b=.004, seg=1); [k.tube([(0, y, 1.40), (0, y, 2.35)], .004, col='steel', n=4, round=False) for y in (-1.1, 1.1)]
    pot(k, (-.75, -2.45, f), .20, .30, 'char', '#5d8a4a', 1.15, 11, .16, seed=9, droop=.42); pot(k, (1.60, .02, f), .17, .26, 'terracotta', 'moss', .8, 12, .11, seed=12)
    for i, (x, y) in enumerate(((-.9, -2.0), (.95, -.55), (-1.25, .02))): z = EAVE + (W / 2 - abs(x)) * math.tan(math.radians(PITCH)) - .25; k.tube([(x, y, z), (x, y, z - .5)], .004, col='steel', n=4, round=False); k.lathe([(0, 0), (.09, .02), (.13, .13), (.115, .13), (0, .11)], (x, y, z - .65), col=['cream', 'terracotta', 'duck'][i], m='plaster', n=10); tuft(k, (x, y, z - .54), .26, .34, 18, .035, ['leaf', '#8fb35a', 'moss'][i], seed=30 + i, droop=1.7, up=.5)
    pendant(k, (.95, -2.05, EAVE + (W / 2 - .95) * math.tan(math.radians(PITCH)) - .2), .55, .19, 'char', .62, 5.2); pendant(k, (.95, -.95, EAVE + (W / 2 - .95) * math.tan(math.radians(PITCH)) - .2), .55, .19, 'char', .62, 5.2); pendant(k, (-.35, -.55, EAVE + RISE - .25), 1.05, .19, COPPER, .60, 5.2)
    k.lamp(-1.55, -.95, f + 1.25, 3.4, '#ffe0b8', .45, .06, .25); k.lamp(-1.0, -.0, f + 1.9, 3.0, 'signal', .12, .05, .1)
    k.solid(0, 0, W + .3, D + .1, h=5)

def microscope(at):
    with k.at(*at, rz=205):
        k.box(.17, .22, .035, col='white', m='metal', b=.010, seg=1, gloss=.5); k.box(.05, .07, .30, (0, .08, .02), col='white', m='metal', b=.014, seg=1, gloss=.5, shift=(0, -.02)); k.box(.15, .15, .018, (0, -.02, .13), col='char', m='metal', b=.004, seg=1); k.cyl(.034, .19, (0, -.02, .23), (18, 0, 0), 'white', m='metal', n=12, b=.006, seg=1, gloss=.5); k.cyl(.022, .09, (0, -.075, .405), (18, 0, 0), 'char', m='metal', n=10, b=0); k.cyl(.040, .045, (0, -.012, .20), col='char', m='metal', n=12, b=0); k.cyl(.014, .05, (0, -.02, .155), col='silver', m='metal', n=8, b=0, gloss=.8); k.cyl(.035, .012, (0, -.02, .040), col='#e8fbff', m='led', n=12, b=0, glow=1)
        for s in (1, -1): k.cyl(.026, .02, (s * .035, .08, .12), (0, s * 90, 0), 'orange', m='metal', n=10, b=0)

def carousel(x, y, z):
    """Sample bottles that go round over a ring of light. Node carousel turns about its upright axis."""
    with k.at(x, y, z):
        k.lathe([(0, 0), (.30, 0), (.30, .04), (.16, .09), (.12, .20), (.12, .62), (.20, .70), (.40, .73), (.40, .77), (0, .77)], col='white', m='metal', n=28, gloss=.5); hoop(k, .402, .011, (0, 0, .745), n=32, col='signal', m='led', glow=1)
        with moving(k, 'carousel', 0, 0, .78):
            k.lathe([(0, 0), (.36, 0), (.36, .025), (.33, .035), (0, .035)], col='char', m='metal', n=28, gloss=.4); k.cyl(.285, .008, (0, 0, .034), col='#d9f7ff', m='led', n=28, b=0, glow=.75)
            for i in range(10): a = math.tau * i / 10; bottle((.285 * math.cos(a), .285 * math.sin(a), .04), .042, .27, ['signal', '#8fe3d6', '#5bbfe0', '#e8fbff', '#ffd79a'][i % 5], (.75, .5, .85, .35, .65)[i % 5])
            k.cyl(.018, .42, (0, 0, .03), col=COPPER, m='metal', n=8, b=0, gloss=.6); k.lathe([(0, 0), (.20, 0), (.20, .02), (0, .03)], (0, 0, .36), col=COPPER, m='metal', n=20, gloss=.6); k.ball(.035, (0, 0, .47), col=COPPER, m='metal', gloss=.6, n=2)
        k.lamp(0, 0, 1.05, 2.6, 'signal', .20, .05, .5)

def roof_things():
    """The stove pipe, a copper tank and a small weather mast."""
    c = (SPLIT + D / 2) / 2; slope = lambda x: EAVE + (W / 2 - abs(x)) * math.tan(math.radians(PITCH))
    x, y = .78, c + .55; z = slope(x); k.cyl(.10, 1.45, (x, y, z - .15), col='#3a3b42', m='metal', n=14, b=0, gloss=.35); k.lathe([(.15, 0), (.13, .04), (.12, .05)], (x, y, z + .05), col='char', m='metal', n=14); k.lathe([(.17, 0), (.17, .02), (.02, .13), (0, .13)], (x, y, z + 1.36), col='#3a3b42', m='metal', n=14); [k.box(.015, .015, .12, (x + .08 * math.cos(a), y + .08 * math.sin(a), z + 1.27), col='char', b=0) for a in (0, 2.1, 4.2)]; k.spot('smoke', x, y, z + 1.6)
    y = D / 2 - .30; z = EAVE + RISE                    # the mast: rain gauge, cups that turn in the wind, a small red light
    k.tube([(0, y, z - .1), (0, y, z + 1.55)], .020, col='steel', m='metal', n=7, round=False, gloss=.5); k.tube([(-.36, y, z + 1.05), (.36, y, z + 1.05)], .012, col='steel', m='metal', n=5, round=False); k.lathe([(0, 0), (.05, .05), (.06, .24), (.052, .24), (0, .1)], (-.36, y, z + 1.05), col='white', m='metal', n=10); k.box(.10, .06, .14, (.36, y, z + 1.0), col='white', m='metal', b=.012, seg=1); k.ball(.028, (0, y, z + 1.58), col='tail', m='led', glow=1, n=1)
    with moving(k, 'wind', 0, y, z + 1.30):
        k.cyl(.03, .05, col='char', m='metal', n=8, b=0)
        for a in (0, 120, 240):
            with k.at(rz=a): k.tube([(0, 0, .03), (.20, 0, .03)], .007, col='steel', n=4, round=False); k.lathe([(0, -.045), (.030, -.035), (.045, 0), (.038, 0), (0, -.03)], (.22, 0, .03), (90, 0, 0), 'orange', m='metal', n=8)


# ---------- along the road ----------
def kiosk():
    """Drops off a sample, prints a health report. The paper is panel `report`."""
    with k.at(8.02, 26.62, ground(8.0, 26.5) - .02, rz=-38):
        k.box(1.04, .52, .10, col='#8f8c88', m='stone', b=.015, seg=1); k.box(.96, .44, 2.02, (0, .02, .10), col='white', m='metal', b=.05, seg=3, sub=.6, gloss=.35)
        for s in (1, -1): slats(k, .44, 1.94, (s * .487, .02, .14), rz=s * 90, pitch=.074, sw=.045, d=.03)
        k.box(.86, .02, 1.86, (0, -.205, .18), col='char', m='metal', b=.012, seg=1); k.box(.80, .07, .09, (0, -.235, 1.83), col=COPPER, m='metal', b=.014, seg=1, gloss=.6); line(k, [(-.36, -.272, 1.835), (.36, -.272, 1.835)], 'signal', .008)
        with moving(k, 'paper', 0, -.243, 1.82): sheet(k, [(-.365, 0, -1.06), (.365, 0, -1.06), (.365, 0, 0), (-.365, 0, 0), (-.365, -.05, -1.13), (.365, -.05, -1.13)], [(0, 1, 2, 3), (4, 5, 1, 0)], both=True, col='paper'); k.panel('report', .70, 1.0, (0, -.004, -.53))
        k.box(.74, .16, .035, (0, -.27, .56), col=COPPER, m='metal', b=.008, seg=1, gloss=.6); k.box(.25, .10, .16, (-.24, -.25, .24), col='#22242b', m='metal', b=.02, seg=1); hoop(k, .055, .007, (-.24, -.303, .32), (90, 0, 0), n=16, col='signal', glow=1, m='led'); k.box(.30, .02, .10, (.20, -.222, .28), col='steel', m='metal', b=.006, seg=1)
        k.box(1.12, .66, .05, (0, -.05, 2.12), col=CEDAR_DARK, m='wood', b=.014, seg=1); k.lamp(0, -.36, 2.02, 3.2, p=.42, size=.05, halo=.3)
        # a drop of water as its sign
        k.lathe([(0, 0), (.10, .02), (.165, .09), (.18, .17), (.155, .27), (.09, .40), (.035, .52), (0, .60)], (0, -.02, 2.20), col='#c8f3ff', m='led', n=20, glow=.55, smooth=80); k.cyl(.10, .04, (0, -.02, 2.165), col=COPPER, m='metal', n=16, b=.006, seg=1, gloss=.6); k.lamp(0, -.02, 2.95, 3, 'signal', .16, .1, .6); k.solid(0, 0, 1.1, .6, h=2.4)

def signs():
    x, y = -3.45, 26.95
    with k.at(x, y, ground(x, y) - .05, rz=-54): signpost(k, 'pure', 1.2, .9, 1.0, CEDAR_DARK, 'char'); k.tube([(0, -.02, 2.22), (0, -.34, 2.24)], .012, col='char', n=5, round=False); k.lamp(0, -.36, 2.12, 3, p=.45, size=.05, halo=.35); k.box(.34, .07, .035, (0, -.35, 2.18), col='char', m='metal', b=.008, seg=1)
    x, y = 14.35, 25.35
    with k.at(x, y, ground(x, y), rz=-28):              # sold: a white post with a hanging board
        k.box(.085, .085, 1.62, (0, 0, -.2), (0, 1.2, 0), 'white', m='wood', b=.010, seg=1); k.box(.80, .06, .06, (.30, 0, 1.24), (0, 1.2, 0), 'white', m='wood', b=.010, seg=1); k.lathe([(.06, 0), (.03, .05), (.045, .09), (0, .13)], (.03, 0, 1.42), col='white', m='wood', n=8); [k.tube([(.34 + s * .22, 0, 1.24), (.34 + s * .22, 0, 1.13)], .006, col='steel', n=4, round=False) for s in (1, -1)]
        k.box(.66, .035, .46, (.34, 0, .66), (0, 1.5, 0), 'white', m='wood', b=.008, seg=1); k.panel('sold', .6, .4, (.34, -.0205, .89)); k.tube([(.34, 0, 1.30), (.34, -.12, 1.38), (.34, -.24, 1.34)], .009, col='char', n=5); k.lathe([(.075, 0), (.03, .055), (0, .06)], (.34, -.25, 1.29), col='char', m='metal', n=10); k.lamp(.34, -.27, 1.24, 2.6, p=.34, size=.045, halo=.4); k.solid(.2, 0, .9, .15, h=2)

def odds():
    """Things people left standing around."""
    with k.at(12.0, 26.42, DECK - .03): parcel(k, .46, .34, .26, (1.95, -.02, -.02), 8, tape='signal'); parcel(k, .40, .32, .22, (1.93, 0, .24), -6, tape='signal'); parcel(k, .34, .30, .30, (2.42, .02, -.04), 22, tape='signal')
    with k.at(11.25, 26.28, ground(11.25, 26.28)):      # rubber boots by the door, a bucket
        for s in (0, .15): k.lathe([(0, 0), (.055, 0), (.055, .10), (.06, .28), (.052, .28), (.045, .12), (0, .1)], (s, 0, 0), col='orange', m='plain', n=10, gloss=.4); k.box(.095, .20, .07, (s, -.07, 0), col='orange', m='plain', b=.03, seg=2, gloss=.4)
    k.lathe([(0, 0), (.12, 0), (.155, .26), (.165, .27), (.15, .27), (.115, .03), (0, .03)], (6.95, 26.93, DECK), col='steel', m='metal', n=16, gloss=.5)
    for i, (x, y, w) in enumerate(((9.35, 26.43, 1.3), (10.65, 26.40, .9))):               # planters with the first shoots of the year
        with k.at(x, y, ground(x, y) - .02): k.box(w, .28, .28, col=CEDAR, m='wood', b=.012, seg=1, sub=.6); k.box(w - .06, .22, .02, (0, 0, .27), col='earth', b=0); [tuft(k, (-w / 2 + .12 + j * .15, 0, .28), .07, .20, 6, .022, q, seed=j + i * 9, droop=.3) for j, q in zip(range(int(w / .15)), ['leaf', '#a4bf63', 'moss', '#8fb35a'] * 3)]
    q = random.Random(4)
    for x, y, r in ((-4.2, 28.0, .55), (.95, 26.9, .34), (15.0, 27.6, .6), (14.9, 30.6, .5), (9.2, 31.5, .45), (-5.6, 26.9, .5)): cushion(k, r, (x, y, ground(x, y) - .03), (1.3, 1, .30), 'snow', 'snow', seed=int(x * 7 + 90), n=3, j=.01)
    with k.small():                                     # snowdrops
        for i in range(16):
            x, y = [(-2.3, 26.75), (1.3, 26.72), (7.3, 26.5), (-4.4, 26.6)][i % 4]; x += q.uniform(-.35, .35); y += q.uniform(-.08, .22); z = ground(x, y)
            tuft(k, (x, y, z), .06, .13, 4, .014, 'leaf', seed=i, droop=.4); k.tube([(x, y, z), (x + .01, y, z + .14), (x + .04, y - .01, z + .13)], .004, col='leaf', n=4, round=False); k.lathe([(0, 0), (.022, -.035), (.012, -.05), (0, -.03)], (x + .045, y - .01, z + .13), col='white', n=6)

def places_for_trees():
    for kind, x, y in (('tree_birch', -5.2, 28.6), ('tree_birch', 15.6, 28.2), ('tree_spruce', 10.6, 32.7), ('tree_spruce', 13.6, 32.5), ('tree_spruce', -8.4, 27.6), ('tree_spruce', 2.6, 17.9), ('tree_birch', 9.2, 17.2), ('flowers', -2.9, 27.3), ('flowers', .9, 26.85), ('flowers', 7.2, 26.45), ('flowers', 9.9, 26.05), ('flowers', 14.9, 26.6), ('flowers', -4.9, 27.0)): k.spot(kind, x, y, ground(x, y))
    k.spot('steam', CX + .2, CY, POOL + .05); k.spot('well', CX + .25, CY + .1, POOL)


spring(); weir(); channel(); cascade(); footbridge(); deck(); lookout(); columns(); arm(); lab(); kiosk(); signs(); odds(); places_for_trees()
k.lamp(CX - .7, CY - .1, POOL + .42, 3.6, 'signal', .42, .08, .5); k.lamp(CX + .8, CY + .15, POOL + .42, 3.6, 'signal', .42, .08, .5); k.save()
