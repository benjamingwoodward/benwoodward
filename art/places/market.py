"""The market square at the foot of the town: the old town hall with its clock, and the Christmas market in front of it.

    python places/market.py          writes build/market.npz

Three streets meet here (see island.py), so everything keeps clear of them. The stalls stand turned toward whoever comes over the bridge.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from church import *

HALL = (-21.6, -20.4, 2.72, -84)                       # the town hall looks west, down the road to the bridge
ROSE, TIN = '#c27868', '#3b3942'


# ---------- small helpers ----------
def letters(k, words, size, at, col='cream', d=.02, rot=(90, 0, 0), font='bold', space=1.05, m='wood', **kw):
    """Raised letters without the backs that nobody sees."""
    if font not in LETTERS: LETTERS[font] = bpy.data.fonts.load(os.path.join(HERE, 'font', f'archivo-{font}.ttf'))
    cu = bpy.data.curves.new('t', 'FONT'); cu.body, cu.font, cu.size, cu.extrude, cu.align_x, cu.align_y = words, LETTERS[font], size, d / 2, 'CENTER', 'CENTER'
    cu.resolution_u, cu.fill_mode, cu.space_character = 2, 'FRONT', space; o = bpy.data.objects.new('t', cu); SCENE.collection.objects.link(o); put(o, at, rot); k.add(o, col, m=m, **kw)

def tufts(k, P, r=.07, n=34, seed=0, long=.12, a='#23412f', b='#567a4a', bulbs=0, glow='lamp'):
    """A garland: short spruce twigs bound along a line. bulbs: how far apart little lights sit in it (0 for none)."""
    P = np.array(resample([tuple(p) for p in P], .25, False), float); q = np.random.RandomState(seed % 9973); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; m = max(3, round(s[-1] * n)); at = lambda t: np.stack([np.interp(t, s, P[:, i]) for i in range(3)], 1); t = np.sort(q.uniform(0, s[-1], m)); unit = lambda v: v / (np.linalg.norm(v, axis=1)[:, None] + 1e-9)
    c = at(t); d = unit(at(np.minimum(t + .05, s[-1])) - at(np.maximum(t - .05, 0))); o = q.normal(size=(m, 3)); o = unit(o - (o * d).sum(1)[:, None] * d); way = unit(o * q.uniform(.5, 1, m)[:, None] + d * (q.choice((-1, 1), m) * q.uniform(.5, 1.2, m))[:, None]); u = unit(np.cross(way, o)); v = np.cross(way, u); foot = c + o * r * .25; tip = foot + way * (long * q.uniform(.7, 1.3, m))[:, None]; w = long * .20
    ring = [foot + (u * math.cos(g) + v * math.sin(g)) * w for g in (0, 2.094, 4.189)]; F = np.stack([np.stack([ring[i], ring[(i + 1) % 3], tip], 1) for i in range(3)], 1).reshape(-1, 3, 3); mix_ = q.uniform(0, 1, m)[:, None]; C = (lin(a) * (1 - mix_) + lin(b) * mix_) * q.uniform(.6, 1.25, m)[:, None]; flat(k, F, np.repeat(C, 3, 0), 'leaf')
    if bulbs:
        t = np.arange(bulbs / 2, s[-1], bulbs); o = q.normal(size=(len(t), 3)); o[:, 2] = np.abs(o[:, 2]) * .4; sparks(k, at(t) + unit(o) * r * .9, .020, glow)

def sparks(k, P, r=.02, col='lamp'):
    """Many tiny lights."""
    stamp(k, capture(k, lambda: k.lathe([(0, -1), (1, 0), (0, 1)], n=4, col=col, m='led', glow=1, smooth=180)), [turned(p, (r, r, r * 1.25), (0, 0, i * 37)) for i, p in enumerate(P)])

def light_string(k, a, b, sag=.5, gap=.5, every=2.7, p=.42, r=6.5, seed=0):
    """Warm bulbs on a wire high over the street. A real lamp every few meters stands in for its neighbors."""
    a, b = Vector(a), Vector(b); L = (b - a).length; n = max(4, round(L / gap)); at = lambda t: a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t))); P = [at(i / n) for i in range(n + 1)]; k.tube([tuple(p) for p in P], .010, col='char', n=3, round=False)
    def bulb(): k.cyl(.020, .05, (0, 0, -.05), col='char', n=5, b=0, m='metal'); k.ball(.052, (0, 0, -.095), k=(1, 1, 1.15), col='lamp', n=1, glow=1, m='led')
    stamp(k, capture(k, bulb), [turned(p) for p in P[1:-1]]); m = max(1, round(L / every))
    for i in range(m): c = at((i + .5) / m); k.lamp(c.x, c.y, c.z - .1, r, 'lamp', p, .06, .45)

def planks(k, x0, x1, z0, z1, y, n, col, t=.025, up=True, j=.07, m='wood', gap=.012, seed=0):
    """Separate boards side by side at depth y, upright or lying."""
    q = random.Random(seed)
    for i in range(n):
        if up: w = (x1 - x0) / n; k.box(w - gap, t, z1 - z0 + q.uniform(-.012, .012), (x0 + (i + .5) * w, y + q.uniform(-.004, .004), z0), col=col, m=m, b=0, j=j)
        else: h = (z1 - z0) / n; k.box(x1 - x0, t, h - gap, ((x0 + x1) / 2, y + q.uniform(-.004, .004), z0 + i * h), col=col, m=m, b=0, j=j)

def drape(k, V, n, col, m='cloth', t=.012, **kw): k.mesh(V, [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(len(V) // n - 1) for j in range(n - 1)], col=col, m=m, mods=[thicken(t)], smooth=60, **kw)


# ---------- the old town hall ----------
def sash(k, x, z, w, h, y=.14, nx=2, nz=3, seed=None, room='home', lit_=.92, rounded=False, spill=1.):
    """An old window deep in its reveal: a heavy white cross and thin glazing bars."""
    k.window(x, z, w, h, y + .02, room, lit_, seed, spill)
    for s in (1, -1): k.box(.05, .05, h, (x + s * (w / 2 - .025), y, z), col='white', m='wood', b=0)
    for a in (0, h - .05): k.box(w - .1, .05, .05, (x, y, z + a), col='white', m='wood', b=0)
    k.box(.055, .055, h - .1, (x, y - .004, z + .05), col='white', m='wood', b=0); k.box(w - .1, .055, .05, (x, y - .004, z + h * .66), col='white', m='wood', b=0)
    with k.small(): [k.box(w - .1, .03, .022, (x, y, z + h * .66 * i / nz), col='white', m='wood', b=0) for i in range(1, nz)]

def surround(k, x, z, w, h, head='flat', out=.055, t=.09, snow=True, fine=True, seed=0):
    """The white frame of plaster around a window: sill, jambs with ears, and a small roof of its own."""
    e = dict(col='white', m='plaster', seg=1, b=.012 if fine else 0)
    for s in (1, -1): k.box(t, out * 2, h + .04, (x + s * (w + t) / 2, 0, z - .02), **e)
    k.box(w + 2 * t + .06, out * 2 + .04, t + .02, (x, 0, z + h), **e); k.box(w + 2 * t + .08, out * 2 + .10, .075, (x, -.01, z - .09), **e)
    if snow: cap(k, w + 2 * t + .04, out * 2 + .10, .06, (x, -.02, z - .02), seed=seed, cell=.5)
    if head == 'gable': k.slab([(-w / 2 - t - .10, 0), (w / 2 + t + .10, 0), (0, .24)], out * 2 + .10, (x, -.01, z + h + t + .01), **e); mantle(k, [(x + a * (w / 2 + t + .06), -.02, z + h + t + .02 + (1 - abs(a)) * .23) for a in (-1, -.5, 0, .5, 1)], .16, .055, seed)
    elif head == 'roof': k.box(w + 2 * t + .12, out * 2 + .14, .06, (x, -.01, z + h + t + .06), **e); cap(k, w + 2 * t + .09, out * 2 + .12, .07, (x, -.02, z + h + t + .115), seed=seed + 1, cell=.5)

def pilaster(k, x, z0, z1, w=.28, out=.065, y=0):
    e = dict(col='white', m='plaster', seg=1); k.box(w, out * 2, z1 - z0, (x, y, z0), b=.016, sub=.9, **e); k.box(w + .09, out * 2 + .07, .16, (x, y, z0), b=.016, **e); k.box(w + .05, out * 2 + .05, .07, (x, y, z0 + .16), b=.014, **e); k.box(w + .05, out * 2 + .05, .06, (x, y, z1 - .24), b=.014, **e); k.box(w + .11, out * 2 + .10, .09, (x, y, z1 - .10), b=.018, **e)

def slopes(k, rings, seams=.44, col=TIN, sides=(0, 1, 2, 3)):
    """A roof of folded sheet metal between rectangles. rings: (half width, half depth, height) from the eaves up."""
    for i in sides:
        P = []
        for w, d, z in rings: a = [(-w, -d), (w, -d), (w, d), (-w, d)]; (x0, y0), (x1, y1) = a[i], a[(i + 1) % 4]; n = max(2, round(math.dist(a[i], a[(i + 1) % 4]) / .7)) if not P else n; P += [(x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n, z) for j in range(n + 1)]
        k.mesh(P, [(r * (n + 1) + j, r * (n + 1) + j + 1, (r + 1) * (n + 1) + j + 1, (r + 1) * (n + 1) + j) for r in range(len(rings) - 1) for j in range(n)], col=col, m='metal', keep=True, smooth=20, gloss=.25)
        if seams:
            (w, d, z), (w2, d2, z2) = rings[0], rings[-1]; half, half2 = (w, w2) if i % 2 == 0 else (d, d2); m = round(2 * half / seams)
            with k.small(), k.at(rz=90 * i):
                for j in range(1, m): u = -1 + 2 * j / m; y0, y1 = (-d, -d2) if i % 2 == 0 else (-w, -w2); k.tube([(u * half, y0 - .012, z), (u * half2, y1 - .012, z2)], .017, col=col, m='metal', n=3, round=False, gloss=.25)

def snow_pillow(k, w, d, z, t=.24, cell=.5, lip=.12, seed=0):
    """A thick layer of snow over a whole flat roof. z(x, y): the roof under it."""
    side = lambda v: sorted({s * r for s in (-1, 1) for r in (1.02, 1., .965, .90)} | {-.9 + 1.8 * i / m for m in [max(2, round(v / cell))] for i in range(m + 1)}); X, Y = side(w), side(d); V, n = [], len(Y)
    for a in X:
        for b in Y: r = max(abs(a), abs(b)); f = {1.02: -.5, 1.: .35}.get(round(r, 3), .82 if r > .95 else 1); x, y = min(max(a, -1), 1) * w / 2 + (lip if a > 1 else -lip if a < -1 else 0) * .4, min(max(b, -1), 1) * d / 2 + (lip if b > 1 else -lip if b < -1 else 0) * .4; V.append((x, y, z(min(max(x, -w / 2), w / 2), min(max(y, -d / 2), d / 2)) + (t * f * (1 + .28 * perlin.noise(Vector((x * .9, y * .9, seed)))) if f > 0 else -lip * (.6 + .5 * perlin.noise(Vector((x * 2.2, y * 2.2, seed)))))))
    k.mesh(V, [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(X) - 1) for j in range(n - 1)], col='snow', m='snow', keep=True, smooth=75)

def clock_turret(k, y, z):
    """Stands on the roof behind the pediment. The hands are separate, both point to 12 at rest."""
    w, h = 1.36, 1.42; c = z + .74
    with k.at(0, y):
        k.box(w + .34, w + .34, .62, (0, 0, z - .62), col=TIN, m='metal', b=.02, seg=1, gloss=.25); k.box(w + .22, w + .22, .10, (0, 0, z - .02), col='white', m='wood', b=.02, seg=1); k.box(w, w, h, (0, 0, z), col=ROSE, m='boards', b=.01, seg=1, sub=.6)
        for a in range(4):
            with k.at(rz=90 * a):
                k.box(.17, .17, h, (w / 2 - .035, -w / 2 + .035, z), col='white', m='wood', b=.018, seg=1)
                if a: k.lathe([(.26, 0), (.26, .05), (.20, .05), (.20, .015), (0, .015)], (0, -w / 2, c), (90, 0, 0), 'white', n=16, m='wood'); [k.box(.36, .03, .03, (0, -w / 2 - .02, c - .12 + i * .08), (30, 0, 0), 'white', m='wood', b=0) for i in range(4)]
        for o, hh, zz in ((.06, .10, 0), (.14, .06, .10), (.20, .05, .16)): k.box(w + 2 * o, w + 2 * o, hh, (0, 0, z + h + zz), col='white', m='wood', b=.018, seg=1)
        # the face: lit from inside, black numerals, a fine cold ring around it
        with k.at(0, -w / 2 - .01, c):
            k.lathe([(0, .02), (.47, .02), (.47, .0), (0, .0)], rot=(90, 0, 0), col='#ffe2b0', m='led', n=32, glow=.62); k.lathe([(.46, 0), (.46, .065), (.50, .085), (.55, .07), (.57, 0)], rot=(90, 0, 0), col='white', m='wood', n=32); k.tube([(.445 * math.cos(a), -.03, .445 * math.sin(a)) for a in (i * math.tau / 32 for i in range(32))], .007, col='signal', m='led', n=4, glow=1, closed=True, round=False)
            for i in range(12): a = math.tau * i / 12; k.box(.030 if i % 3 else .045, .012, .075 if i % 3 else .115, (.375 * math.sin(a), -.026, .375 * math.cos(a)), (0, math.degrees(a), 0), 'char', m='metal', b=0, mid=True)
            for i, (name, l, r) in enumerate((('hand_h', .24, .026), ('hand_m', .35, .018))):
                with k.node(name, k.point(0, -.040 - i * .014, 0), (0, 0, HALL[3])): k.slab([(-r, -.07), (r, -.07), (r * 1.3, l * .62), (0, l), (-r * 1.3, l * .62)], .010, col='char', m='metal', b=0)
            k.cyl(.035, .03, (0, -.05, 0), (90, 0, 0), 'gold', n=10, b=0, m='metal', gloss=.6); k.lamp(0, -.42, 0, 5.5, 'lamp', .55, .2, .8)
            k.tube([(.62 * math.cos(a), -.05, .62 * math.sin(a) - .02) for a in (math.radians(20 + 14 * i) for i in range(11))], .045, col='white', m='wood', n=4, round=False); mantle(k, [(.64 * math.cos(a), -.06, .64 * math.sin(a)) for a in (math.radians(35 + 11 * i) for i in range(11))], .13, .06, 3)
        # a bell-shaped copper roof gone green, with a ball and a little ship in the wind
        b = z + h + .20; k.lathe([(1.0, b), (.97, b + .06), (.83, b + .16), (.72, b + .34), (.66, b + .56), (.56, b + .78), (.36, b + .96), (.16, b + 1.07), (.09, b + 1.20), (.05, b + 1.32)], (0, 0, 0), (0, 0, 22.5), 'copper', n=8, m='metal', smooth=30, gloss=.3)
        k.lathe([(.90, b + .02), (1.03, b + .05), (1.01, b + .13), (.88, b + .22), (.77, b + .33), (.70, b + .36), (.60, b + .30)], (0, 0, 0), (0, 0, 22.5), 'snow', n=16, m='snow', smooth=75); k.lathe([(.44, b + .88), (.40, b + 1.0), (.24, b + 1.10), (.09, b + 1.20)], col='snow', n=10, m='snow', smooth=75)
        k.lathe([(.03, b + 1.3), (.10, b + 1.36), (.12, b + 1.44), (.09, b + 1.52), (.02, b + 1.56)], col='gold', m='metal', n=10, gloss=.6); k.tube([(0, 0, b + 1.5), (0, 0, b + 2.25)], .016, col='iron', m='metal', n=5, round=False)
        with k.at(0, 0, b + 1.98, rz=62): k.slab([(-.30, .06), (-.24, -.05), (.22, -.05), (.34, .09)], .02, col='gold', m='metal', b=0, gloss=.6); k.slab([(-.02, .09), (.20, .10), (-.02, .42)], .016, col='gold', m='metal', b=0, gloss=.6); k.slab([(-.05, .10), (-.22, .10), (-.05, .36)], .016, col='gold', m='metal', b=0, gloss=.6)

def balcony(k, z):
    """From here the Christmas peace is declared at noon on Christmas Eve, as in many old Finnish towns."""
    w, out = 2.0, .74; k.box(w + .10, out + .06, .13, (0, -out / 2, z - .13), col=STONE, m='stone', b=.025, seg=1, sub=.7); rail = z + .74
    for s in (1, -1): k.slab([(0, 0), (0, -.44), (.10, -.44), (.17, -.26), (.38, -.12), (.56, -.07), (.60, 0)], .17, (s * .74, 0, z - .13), (0, 0, -90), 'white', m='plaster', b=.018, seg=1)
    P = [(-w / 2, 0), (-w / 2, -out), (w / 2, -out), (w / 2, 0)]; k.tube([(x, y, rail) for x, y in P], .024, col='iron', m='metal', n=5, round=False); k.tube([(x, y, z + .09) for x, y in P], .014, col='iron', m='metal', n=4, round=False)
    with k.small():
        for a, b in zip(P, P[1:]):
            n = round(math.dist(a, b) / .115)
            for i in range(n + 1): x, y = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n; k.box(.014, .014, .74, (x, y, z), col='iron', m='metal', b=0)
    for x, y in P[1:3]: k.lathe([(.03, z), (.03, rail + .02), (.055, rail + .06), (.045, rail + .12), (0, rail + .15)], (x, y, 0), col='iron', m='metal', n=8)
    # a red cloth with gold letters over the rail, and a garland
    n = 13; V = [(-.80 + 1.6 * i / (n - 1), -out - .035 - .018 * math.sin(i * 1.7) * j, rail + .03 - .60 * j - (.02 * math.sin(i * 1.3) if j else 0)) for j in (0, .5, 1) for i in range(n)]; drape(k, V, n, '#a3271f'); k.box(1.6, .012, .035, (0, -out - .058, rail - .52), col='gold', m='cloth', b=0); letters(k, 'JOULURAUHA', .185, (0, -out - .066, rail - .255), 'gold', .014, m='metal', gloss=.5)
    tufts(k, [(-w / 2, -.05, rail + .03), (-w / 2, -out, rail + .03), (-w / 4, -out - .03, rail + .0), (0, -out - .03, rail + .04), (w / 4, -out - .03, rail + .0), (w / 2, -out, rail + .03), (w / 2, -.05, rail + .03)], .08, 46, 5, .13, bulbs=.15)

def town_hall(k):
    """Vanha raatihuone: two storeys of rose plaster and white pilasters under a mansard roof."""
    w, d, H, brk = 6.8, 5.4, 5.10, 7.0; bay, out = 1.10, .14; tint = lambda s: aged(.07, s, HALL[2], '#7d5c50', 1.3)
    with k.at(*HALL):
        with k.at(0, -d / 2):
            # the wings, left and right of the middle
            for s in (1, -1):
                X = [s * 1.65, s * 2.61] if s > 0 else [s * 2.61, s * 1.65]; a, b = sorted((s * bay, s * w / 2)); box_ = lambda x, z, ww, hh: [(x - ww / 2, z), (x + ww / 2, z), (x + ww / 2, z + hh), (x - ww / 2, z + hh)]
                wall(k, [(a, .1), (b, .1), (b, H), (a, H)], [(box_(x, z, .58, h), .16, .01, None) for x in X for z, h in ((1.02, 1.32), (3.42, 1.20))], .45, .014, 3 + s, ROSE, tint=tint(3 + s))
                for i, x in enumerate(X): sash(k, x, 1.02, .58, 1.32, seed=.3 + .1 * i); surround(k, x, 1.02, .58, 1.32, 'roof', seed=i + 4 * s); sash(k, x, 3.42, .58, 1.20, nz=2, seed=.5 if s > 0 or i else .95); surround(k, x, 3.42, .58, 1.20, 'flat', seed=i + 9 * s)
                k.box(w / 2 - bay - .1, .10, .15, (s * (w / 2 + bay) / 2, 0, 2.92), col='white', m='plaster', b=.018, seg=1, sub=.8); cap(k, w / 2 - bay - .2, .10, .05, (s * (w / 2 + bay) / 2, -.015, 3.06), seed=8 + s, cell=.6); pilaster(k, s * (w / 2 - .12), .40, H)
                tufts(k, [(s * (bay + .10 + 1.95 * i / 12), -.09, 2.90 - .26 * math.sin(math.pi * i / 6 % math.pi)) for i in range(13)], .06, 40, 20 + s, .11, bulbs=.17)
            # the middle, a hand's breadth forward: door, balcony, pediment
            with k.at(0, -out):
                door, high = arch(1.12, 2.02, 0, .50, 12), arch(.80, 1.86, 0, 3.02, 10)
                wall(k, [(-bay, .1), (bay, .1), (bay, H), (-bay, H)], [(door, .34, .03, None), (high, .20, .02, None)], .42, .012, 7, ROSE, tint=tint(7))
                for s in (1, -1): k.box(out + .02, out + .02, H - .1, (s * (bay - .08), out / 2 + .0, .1), col=ROSE, m='plaster', b=0, sub=.8); pilaster(k, s * (bay - .15), .40, H, .24)
                for o, t, col in ((door, .13, 'white'), (high, .10, 'white')): k.tube([(x, -.02, z) for x, z in grow(o, t * .55)[1:]], t * .52, col=col, m='plaster', n=6, round=False)
                k.box(.17, .16, .27, (0, -.04, 2.50), col='white', m='plaster', b=.02, seg=1, top=(1.25, 1.1))
                with k.at(0, 0, .50): oak_door(k, 1.08, 1.40, .26, '#2c5a55', round=False); k.box(1.10, .10, .09, (0, .26, 1.40), col='white', m='wood', b=0); k.window(0, 1.48, 1.06, .52, .31, 'home', 1, .2, 1.3); [k.box(.50, .03, .026, (.27 * math.cos(math.radians(a)), .285, 1.49 + .27 * math.sin(math.radians(a))), (0, -a, 0), 'white', m='wood', b=0, mid=True) for a in (36, 72, 108, 144)]
                sash(k, 0, 3.04, .76, 1.80, .16, nz=4, seed=.2, spill=1.2)
                for s in (1, -1): bracket_lamp(k, (s * .82, -.02, 1.72), r=6.5, p=.8)
                balcony(k, 2.98)
                wreath = [(.27 * math.cos(a), -.10, 1.55 + .27 * math.sin(a)) for a in (i * math.tau / 16 for i in range(17))]
                with k.at(0, .30, -.10): tufts(k, wreath, .05, 60, 31, .10, bulbs=.24); k.ball(.045, (0, -.14, 1.80), k=(1, .7, 1), col='red', n=1, m='cloth'); [k.slab([(0, 0), (s * .15, .07), (s * .15, -.07)], .03, (0, -.13, 1.80), col='red', m='cloth', b=0) for s in (1, -1)]; [k.slab([(0, 0), (s * .10, -.22), (s * .04, -.23)], .02, (0, -.12, 1.79), col='red', m='cloth', b=0) for s in (1, -1)]
            # three granite steps, swept in the middle
            for i in range(3): e = 1.05 + .16 * (2 - i); y0 = -out - .52 - .27 * (2 - i); k.box(2 * e, -y0, .165, (0, y0 / 2, i * .165), col='granite', m='stone', b=.022, seg=1, sub=.8, j=.03); [cap(k, .44, .24, .07, (s * (e - .26), y0 + .14, (i + 1) * .165 - .01), seed=i + s, cell=.5) for s in (1, -1)]
            for s in (1, -1): k.tube([(s * 1.10, -out - .02, 1.28), (s * 1.10, -out - .42, 1.28), (s * 1.12, -out - 1.0, .88), (s * 1.12, -out - 1.0, .02)], .020, col='iron', m='metal', n=5, round=False); k.tube([(s * 1.10, -out - .42, 1.28), (s * 1.10, -out - .42, .4)], .016, col='iron', m='metal', n=5, round=False); mantle(k, [(s * 1.10, -out - .05, 1.29), (s * 1.10, -out - .42, 1.29), (s * 1.12, -out - .98, .90)], .07, .045, 5 + s)
            k.solid(0, -.55, 2.4, 1.1, h=.6)
        # the other sides
        for side, rz in ((1, 90), (-1, -90)):
            with k.at(side * w / 2, 0, rz=rz):
                holes = [([(x - .30, z), (x + .30, z), (x + .30, z + h), (x - .30, z + h)], .16, .01, None) for x in (-1.35, 1.35) for z, h in ((1.02, 1.32), (3.42, 1.20))]; wall(k, [(-d / 2, .1), (d / 2, .1), (d / 2, H), (-d / 2, H)], holes, .55, .014, 11 + side, ROSE, tint=tint(11 + side))
                for i, x in enumerate((-1.35, 1.35)): sash(k, x, 1.02, .60, 1.32, seed=.3 + .3 * i); surround(k, x, 1.02, .60, 1.32, 'roof', fine=False, seed=i + 30); sash(k, x, 3.42, .60, 1.20, nz=2, seed=.4 + .55 * i); surround(k, x, 3.42, .60, 1.20, 'flat', fine=False, seed=i + 35)
                k.box(d - .5, .10, .15, (0, 0, 2.92), col='white', m='plaster', b=.018, seg=1, sub=.9); [pilaster(k, s * (d / 2 - .12), .40, H) for s in (1, -1)]
                with k.at(0, -.06, -.45): masonry(k, d + .10, .90, (.85, .45), .22, 14 + side, col=ROCK)
        with k.at(0, d / 2, rz=180):
            wall(k, [(-w / 2, .1), (w / 2, .1), (w / 2, H), (-w / 2, H)], [([(x - .30, z), (x + .30, z), (x + .30, z + 1.2), (x - .30, z + 1.2)], .16, .01, None) for x in (-2., 2.) for z in (1.1, 3.42)], .7, .012, 17, ROSE, tint=tint(17)); [sash(k, x, z, .60, 1.2, seed=.6) for x in (-2., 2.) for z in (1.1, 3.42)]
        with k.at(0, -d / 2 - .06, -.45):
            for s in (1, -1):
                with k.at(s * (w / 2 + bay + .12) / 2): masonry(k, w / 2 - bay + .02, .90, (.85, .45), .22, 12 + s, col=ROCK)
        z = H
        for o, h in ((.05, .20), (.12, .06), (.17, .07)): k.box(w + 2 * o, d + 2 * o, h, (0, 0, z), col='white', m='plaster', b=.018, seg=1, sub=1.4); z += h
        with k.small():
            for a, half, far, n in ((0, w / 2, d / 2, 34), (90, d / 2, w / 2, 27), (270, d / 2, w / 2, 27)):
                with k.at(rz=a): [k.box(.075, .09, .07, (-half + (i + .5) * 2 * half / n, -far - .09, H + .185), col='white', m='plaster', b=0) for i in range(n) if a or abs(-half + (i + .5) * 2 * half / n) > bay + .1]
        # pediment over the middle
        with k.at(0, -d / 2 - out / 2 - .03, z - .02):
            k.slab([(-bay - .22, 0), (bay + .22, 0), (0, .92)], .34, col=ROSE, m='plaster', b=.012, seg=1); k.box(2 * bay + .56, .46, .09, (0, 0, -.03), col='white', m='plaster', b=.018, seg=1)
            for s in (1, -1): L = math.hypot(bay + .26, .95); a = math.degrees(math.atan2(.95, bay + .26)); k.box(L + .06, .48, .10, (s * (bay + .26) / 2, 0, .50), (0, s * a, 0), 'white', m='plaster', b=.018, seg=1, mid=True)
            mantle(k, [(x * (bay + .22), -.02, .05 + (1 - abs(x)) * .94) for x in (-1, -.66, -.33, 0, .33, .66, 1)], .46, .15, 9); k.lathe([(.23, 0), (.23, .06), (.17, .06), (.17, .02), (0, .02)], (0, -.17, .36), (90, 0, 0), 'white', n=16, m='plaster'); letters(k, '17', .23, (-.55, -.18, .20), 'iron', m='metal'); letters(k, '64', .23, (.55, -.18, .20), 'iron', m='metal'); k.window(0, .22, .27, .27, -.185, 'home', 1, .1, .4)
        # the roof: steep and dark below, flat and deep in snow above
        eaves = z; top = 7.62; slopes(k, [(w / 2 + .20, d / 2 + .20, eaves - .02), (w / 2 + .10, d / 2 + .10, eaves + .14), (w / 2 - .42, d / 2 - .42, brk)]); k.box(w - .72, d - .72, .10, (0, 0, brk - .02), col=TIN, m='metal', b=.02, seg=1, sub=1.4)
        over = lambda x, y: brk + .08 + (top - brk) * min(1, max(0, min((w / 2 - .36 - abs(x)) / 1.9, (d / 2 - .36 - abs(y)) / 1.9))); snow_pillow(k, w - .66, d - .66, over, .24, .5, .13, 4)
        for a, half, far in ((0, w / 2 + .10, d / 2 + .13), (90, d / 2 + .10, w / 2 + .13), (180, w / 2 + .10, d / 2 + .13), (270, d / 2 + .10, w / 2 + .13)):          # snow caught by the guard rail along the eaves
            with k.at(rz=a): n = round(half / .27); mantle(k, [(-half + 2 * half * i / n, -far + .06, eaves + .04) for i in range(n + 1) if a or abs(-half + 2 * half * i / n) > -1], .34, .20, 11 + a, .3)
        for s in (1, -1):                              # two dormers in the steep part
            with k.at(s * 2.12, -d / 2 - .04, eaves + .16): wall(k, [(-.40, 0), (.40, 0), (.40, .92)] + arch(.80, .40, 0, .84, 8)[3:] , [(arch(.48, .72, 0, .16, 8), .10, 0, None)], .4, .004, 40 + s, 'white', 'wood', .01); sash(k, 0, .17, .46, .70, .07, nz=2, seed=.4, spill=.7); k.box(.74, .8, .92, (0, .55, 0), col=TIN, m='metal', b=0); k.mesh([(.43 * math.cos(a), y, .90 + .33 * math.sin(a)) for y in (-.06, .75) for a in (math.pi * i / 8 for i in range(9))], [(i, i + 1, i + 10, i + 9) for i in range(8)], col=TIN, m='metal', mods=[thicken(.05)], keep=True); mantle(k, [(0, y, 1.20) for y in (-.05, .2, .45, .7)], .62, .13, 50 + s)
            chimney(k, s * 1.95, .55, top - .2, 1.15, .52, smoke='smoke', snow=.12); k.tube([(s * (w / 2 + .10), -d / 2 - .16, H + .1), (s * (w / 2 - .02), -d / 2 - .12, H - .35), (s * (w / 2 - .02), -d / 2 - .12, .55), (s * (w / 2 - .02), -d / 2 - .30, .30)], .036, col='#a3685a', m='metal', n=6, round=False)
        clock_turret(k, -1.05, 7.78); icicles(k, 1.6, (2.3, -d / 2 - .19, eaves - .03), long=.42, seed=5); icicles(k, 1.1, (-2.7, -d / 2 - .19, eaves - .03), long=.36, seed=6)
        for s in (1, -1): k.lamp(s * 2.2, -d / 2 - .75, .40, 7, 'lamp', .5, .05, 0)                                  # grazing light from below, so the plaster and the pilasters read at night
        k.solid(0, 0, w + .1, d + .1)


# ---------- the stalls ----------
def striped(k, w, prof, a, b, n=9, drop=.15, snow=0, seed=0):
    """Striped cloth stretched along a profile of (y, z) points, front edge last, with a scalloped hem and a little snow lying in it."""
    m = len(prof)
    for c, start in ((a, 0), (b, 1)):
        V, F = [], []
        for i in range(start, n, 2):
            x0, x1 = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n; o = len(V); V += [(x, y, z) for y, z in prof for x in (x0, x1)]; F += [(o + 2 * j, o + 2 * j + 1, o + 2 * j + 3, o + 2 * j + 2) for j in range(m - 1)]
            y, z = prof[-1]; e = len(V); V += [(x0 + (x1 - x0) * j / 4, y - .006, z - drop * (.62 + .38 * math.sin(math.pi * j / 4))) for j in range(5)]; F.append((o + 2 * m - 2, e, e + 1, e + 2, e + 3, e + 4, o + 2 * m - 1))
        k.mesh(V, F, col=c, m='cloth', mods=[thicken(.014)], smooth=30)
    if snow:
        s_ = np.r_[0, np.cumsum([math.dist(p, q) for p, q in zip(prof, prof[1:])])]
        def surf(u, v): u = min(u, 1) * s_[-1]; (y, z), (y0, z0), (y1, z1) = ([float(np.interp(c, s_, [p[i] for p in prof])) for i in (0, 1)] for c in (u, max(u - .05, 0), min(u + .05, s_[-1]))); n_ = np.array([z0 - z1, y1 - y0]); n_ = n_ / np.hypot(*n_) * (-1 if y1 > y0 else 1); return ((v - .5) * w * .98, y, z + .008), (0, n_[0] if y1 < y0 else -n_[0], abs(n_[1]))
        drift(k, surf, 8, max(8, round(w / .2)), lambda u, v: snow * min(1, max(0, (.95 - u + .5 * perlin.noise(Vector((v * 5, u * 2, seed)))) / .25)), 0, seed)

def stall(k, x, y, rz, wood, a, b, name, goods, cloth=False, seed=0, mast=0, trim='cream'):
    """A market hut, open in front: boarded counter, shelves at the back, its goods, a sign. mast: the front corner post that carries the light strings (1 right, -1 left)."""
    w, d, h = 2.1, 1.35, 2.06; z = max(ground(*(np.array((x, y)) + r)) for r in ((0, 0), (.7, 0), (-.7, 0), (0, .5), (0, -.5))) + .02
    with k.at(x, y, z, rz):
        k.box(w + .10, d + .10, .10, (0, 0, .02), col='plank', m='boards', b=.01, seg=1, sub=.7); k.box(w - .1, d - .1, .5, (0, 0, -.48), col='#3a332e', m='wood', b=0)
        for sx in (1, -1):
            for sy in (1, -1): high = 5.35 if sx == mast and sy < 0 else h; k.box(.085, .085, high, (sx * (w / 2 - .04), sy * (d / 2 - .04), .05), (0, 0, 0), wood, m='wood', b=.010, seg=1)
            planks(k, -d / 2 + .08, d / 2 - .08, .12, .92, 0, 5, wood, seed=seed) if False else None
            with k.at(sx * (w / 2 - .02), 0, rz=90 * sx): planks(k, -d / 2 + .08, d / 2 - .08, .12, .92, 0, 5, wood, seed=seed + sx); k.box(d - .06, .05, .06, (0, -.01, .92), col=trim, m='wood', b=0)
        planks(k, -w / 2 + .06, w / 2 - .06, .12, .92, -d / 2 + .02, 11, wood, seed=seed); planks(k, -w / 2 + .05, w / 2 - .05, .12, h, d / 2 - .03, 8, 'walnut', up=False, seed=seed + 5)
        k.box(w + .10, .40, .05, (0, -d / 2 + .12, .94), col='oak', m='wood', b=.012, seg=1, sub=.6); k.box(w - .04, .03, .07, (0, -d / 2 - .005, .84), col=trim, m='wood', b=0); k.box(w - .04, .03, .08, (0, -d / 2 - .005, .14), col=trim, m='wood', b=0)
        for zz in (1.26, 1.62): k.box(w - .14, .24, .035, (0, d / 2 - .16, zz), col='oak', m='wood', b=0, sub=.8)
        k.box(w - .02, .07, .10, (0, -d / 2 + .04, h - .06), col=wood, m='wood', b=.01, seg=1); k.box(w - .02, .07, .10, (0, d / 2 - .04, h - .06), col=wood, m='wood', b=0)
        if cloth:                                      # a tent roof with its ridge along the counter
            top = h + .66; striped(k, w + .44, [(d / 2 + .20, h - .02), (.22, top - .14), (0, top), (-.26, top - .13), (-d / 2 - .05, h + .10), (-d / 2 - .42, h - .02)], a, b, 11, .17, .07, seed); k.tube([(-w / 2 - .20, 0, top - .02), (w / 2 + .20, 0, top - .02)], .03, col=wood, m='wood', n=6, round=False)
            for s in (1, -1): k.tube([(s * (w / 2 + .15), d / 2 + .1, h - .02), (s * (w / 2 + .15), 0, top - .03), (s * (w / 2 + .15), -d / 2 - .1, h + .05)], .02, col=wood, m='wood', n=5, round=False)
            at = (0, -d / 2 - .46, h - .30)
        else:                                          # a little gabled roof with deep snow, and a short awning
            roof(k, w, d, h, 36, (.20, .26), 'walnut', 'boards', .05, snow=.17, trim=trim, seed=seed); k.slab([(-w / 2, h), (w / 2, h), (0, h + math.tan(math.radians(36)) * w / 2 - .02)], .04, (0, -d / 2 + .03, 0), col=wood, m='boards', b=0); k.slab([(-w / 2, h), (w / 2, h), (0, h + math.tan(math.radians(36)) * w / 2 - .02)], .04, (0, d / 2 - .03, 0), col=wood, m='boards', b=0)
            striped(k, w + .10, [(-d / 2, h - .02), (-d / 2 - .28, h - .10), (-d / 2 - .55, h - .24)], a, b, 9, .15, .05, seed); at = (0, -d / 2 - .02, h + .22)
        with k.at(*at): k.box(1.12 if len(name) < 8 else 1.42, .035, .27, (0, 0, -.02), col=trim if not cloth else wood, m='wood', b=.012, seg=1); letters(k, name, .19, (0, -.018, .115), wood if not cloth else 'cream', .018)
        tufts(k, [(-w / 2, -d / 2 - .03, .90), (-w / 4, -d / 2 - .06, .80), (0, -d / 2 - .06, .88), (w / 4, -d / 2 - .06, .80), (w / 2, -d / 2 - .03, .90)], .055, 42, seed, .10, bulbs=.17)
        k.lamp(0, -.05, 1.86, 6, 'lamp', 1.15, .08, .9); k.ball(.055, (0, -.05, 1.90), col='lamp', n=1, m='led', glow=1); k.solid(0, 0, w, d, h=2.6)
        goods(k, w, d); return k.point(mast * (w / 2 - .04), -d / 2 + .04, 5.32)

def mug(k, at=(0, 0, 0), col='white', full=True):
    with k.at(*at): k.lathe([(0, 0), (.036, 0), (.040, .078), (.035, .078), (.034, .062), (0, .062)], col=col, n=8, m='metal', gloss=.6); k.tube([(.036, 0, .062), (.064, 0, .055), (.064, 0, .026), (.036, 0, .018)], .006, col=col, n=3, round=False, m='metal'); full and k.lathe([(0, .068), (.034, .064)], col='#6d1420', n=8, m='glass', gloss=.8)

def glogi(k, w, d):
    """Hot spiced berry juice: a copper kettle on a stove, an open pot with orange slices, enamel mugs."""
    y = -d / 2 + .13; top = .99
    with k.at(-.62, y + .04, top):
        k.cyl(.21, .10, col='iron', n=14, b=.01, seg=1, m='metal'); k.box(.18, .02, .03, (0, -.205, .035), col='ember', m='led', b=0, glow=1); k.lathe([(0, .10), (.17, .10), (.25, .15), (.275, .27), (.24, .40), (.16, .475), (.15, .475)], col='#b5623a', n=18, m='metal', gloss=.75, smooth=60); k.lathe([(.165, .475), (.14, .51), (.05, .545), (.02, .55), (.035, .585), (0, .60)], col='#c47a4c', n=14, m='metal', gloss=.75)
        k.tube([(-.20, -.03, .30), (-.33, -.05, .36), (-.38, -.06, .47)], .030, col='#b5623a', n=7, m='metal', gloss=.7); k.tube([(-.17, 0, .47), (-.12, 0, .68), (.12, 0, .68), (.17, 0, .47)], .013, col='iron', n=5, m='metal'); k.spot('steam', -.38, -.06, .50)
    with k.at(.02, y + .03, top): k.lathe([(0, 0), (.17, 0), (.19, .20), (.205, .205), (.18, .21), (.165, .17), (0, .17)], col='#3f4a55', n=16, m='metal', gloss=.5); k.lathe([(0, .178), (.17, .172)], col='#7a1522', n=16, m='glass', gloss=.85); [k.cyl(.042, .012, (x, yy, .172), (4, 6, 0), 'orange', n=9, b=0) for x, yy in ((-.07, -.04), (.05, .05), (.06, -.07))]; k.tube([(.06, .02, .19), (.13, .05, .34), (.17, .06, .46)], .009, col='steel', m='metal', n=4, round=False); k.spot('steam', 0, 0, .28)
    cups = ('white', 'red', 'white', '#4a6f8a', 'white', 'mustard'); q = random.Random(4)
    for i in range(4): mug(k, (.36 + i * .105, y - .07 + q.uniform(-.01, .01), top), cups[i])
    for i in range(3): mug(k, (.42 + i * .105, y + .06, top), cups[i + 2])
    with k.small():
        for z, n in ((1.295, 8), (1.655, 3)): [mug(k, (-.86 + i * .13, d / 2 - .17, z), cups[(i * 5 + n) % 6], False) for i in range(n)]
        for i in range(6): x = -.40 + i * .13; c = ('#3d5a3c', '#6d1a24', '#3d5a3c')[i % 3]; k.lathe([(0, 0), (.040, 0), (.042, .15), (.014, .21), (.014, .27), (0, .27)], (x, d / 2 - .16, 1.655), col=c, n=7, m='glass', gloss=.8)
        for i, c in enumerate(('#7a4a2c', '#c79a5e', '#8c2430')): k.lathe([(0, 0), (.055, 0), (.058, .10), (.045, .125), (0, .125)], (.36 + i * .15, d / 2 - .16, 1.295), col=c, n=8, m='glass', gloss=.6); k.cyl(.048, .022, (.36 + i * .15, d / 2 - .16, 1.418), col='pine', n=8, b=0, m='wood')
        for i in range(5): k.ball(.045, (.86 + .05 * math.cos(i * 1.3), y - .03 + .055 * math.sin(i * 1.3), top + .045 + (.05 if i == 4 else 0)), col='#e57a24', n=1)
        k.box(.085, .15, .012, (.72, y - .10, top + .03), (28, 0, 14), 'black', b=0); k.box(.065, .07, .004, (.72, y - .115, top + .046), (28, 0, 14), 'signal', m='led', b=0, glow=.8)      # somebody has to take the cards

def paper_star(k, r, at, col='candle', glow=.85, points=6, inner=.42):
    """A lit paper star, as they hang in Finnish windows before Christmas."""
    V = [(0, -r * .26, 0), (0, r * .26, 0)] + [((r if i % 2 == 0 else r * inner) * math.sin(math.pi * i / points), 0, (r if i % 2 == 0 else r * inner) * math.cos(math.pi * i / points)) for i in range(2 * points)]; n = 2 * points; k.mesh(V, [f for i in range(n) for f in ((0, 2 + (i + 1) % n, 2 + i), (1, 2 + i, 2 + (i + 1) % n))], at, col=col, m='led', keep=True, smooth=0, glow=glow)

def himmeli(k, s, at):
    """A straw mobile: octahedra of straw that turn over the table at Christmas."""
    P = [(0, 0, s), (0, 0, -s * 1.5)] + [(s * .62 * math.cos(a), s * .62 * math.sin(a), 0) for a in (i * math.pi / 2 for i in range(4))]
    with k.small(), k.at(*at): [k.tube([P[a], P[b]], .007, col='hay', n=3, round=False) for a, b in [(0, i) for i in range(2, 6)] + [(1, i) for i in range(2, 6)] + [(2, 3), (3, 4), (4, 5), (5, 2)]]; k.tube([(0, 0, s), (0, 0, s + .25)], .003, col='char', n=3, round=False)

def candles(k, w, d):
    """Lanterns, paper stars, rows of candles, and the stepped electric candlestick that stands in every Finnish window in December."""
    y = -d / 2 + .12; top = .99; q = random.Random(6)
    for x, s, c in ((-.86, 1.25, 'iron'), (-.55, .9, 'red'), (.62, 1.05, 'cream'), (.90, 1.4, 'iron')): k.stack.append(k.stack[-1] @ Matrix.Translation((x, y, top))); body = dict(at=(0, 0, 0), s=s, col=c, snow=False, r=4.5, p=.5 if s > 1.2 else 0, halo=.7 if s > 1.2 else 0); candle_lamp(k, **body); k.stack.pop()
    for x, r, zz, c in ((-.62, .17, 1.78, 'candle'), (.0, .23, 1.74, '#ff9a4a'), (.64, .16, 1.80, '#e2553a')): paper_star(k, r, (x, -d / 2 - .02, zz), c); k.tube([(x, -d / 2 - .02, zz + r), (x, -d / 2 - .02, 2.02)], .004, n=3, round=False)
    with k.at(.05, y, top):
        k.slab([(-.31, 0), (.31, 0), (.31, .03), (0, .16), (-.31, .03)], .06, col='white', m='wood', b=0)
        for i in range(7): x = (i - 3) * .09; z = .16 - abs(i - 3) * .036; k.cyl(.011, .11, (x, 0, z), col='white', n=6, b=0); sparks(k, [(x, 0, z + .135)], .017, 'candle')
    with k.small():
        for z, xs in ((1.295, 14), (1.655, 13)):
            for i in range(xs): h = q.uniform(.10, .24); c = q.choice(('white', 'cream', '#a3271f', '#a3271f', '#35513f', 'mustard')); r = q.uniform(.026, .040); x = -.86 + i * 1.72 / (xs - 1); k.cyl(r, h, (x, d / 2 - .17 + q.uniform(-.03, .03), z), col=c, n=7, b=0); (i % 5 == 1) and sparks(k, [(x, d / 2 - .17, z + h + .03)], .016, 'candle')
    himmeli(k, .15, (-.32, -d / 2 + .30, 1.72)); himmeli(k, .11, (.34, -d / 2 + .34, 1.76))

def knit(k, rows, cell, at, colors, y=0):
    """A knitted pattern of small squares. rows: strings from the top down, one letter per stitch, a dot for the ground."""
    n = max(map(len, rows)); P, C = [], []
    for j, row in enumerate(rows):
        i = 0
        while i < len(row):
            m = i
            while m < len(row) and row[m] == row[i]: m += 1
            if row[i] != '.': x0, x1, z0, z1 = (i - n / 2) * cell, (m - n / 2) * cell, -(j + 1) * cell, -j * cell; a, b, c, e = ((at[0] + u, at[1] + y, at[2] + v) for u, v in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))); P += [(a, b, c), (a, c, e)]; C += [lin(colors[row[i]])] * 2
            i = m
    if P: flat(k, np.array(P, float), np.array(C), 'cloth')

ROSETTE = ('a...a', '.a.a.', '..a..', '.a.a.', 'a...a'); STAR = ('...a...', '.a.a.a.', '..aaa..', 'aaa.aaa', '..aaa..', '.a.a.a.', '...a...')

def mitten(k, at, col, ink, s=1., rz=0, tip=0):
    """A patterned mitten hanging by its cuff."""
    out = [(-.050, 0), (.050, 0), (.056, -.10), (.058, -.17), (.040, -.225), (0, -.245), (-.040, -.225), (-.058, -.17), (-.056, -.13), (-.095, -.155), (-.108, -.125), (-.056, -.07)]
    with k.at(*at, rz=rz, ry=tip, k=s): k.slab(out[::-1], .034, col=col, m='cloth', b=0); k.box(.108, .042, .038, (0, 0, -.034), col=ink, m='cloth', b=0); knit(k, STAR, .013, (0, 0, -.075), dict(a=ink), -.020); knit(k, ('a.a.a.a',), .013, (0, 0, -.20), dict(a=ink), -.020)

def woolly_hat(k, at, col, ink, s=1.):
    with k.at(*at, k=s): k.lathe([(.108, 0), (.118, .01), (.118, .055), (.110, .06), (.108, .12), (.075, .185), (.02, .215), (0, .215)], col=col, n=12, m='cloth', smooth=60); k.lathe([(.112, .072), (.115, .085), (.111, .098)], col=ink, n=12, m='cloth'); k.lathe([(.1195, .015), (.1205, .03), (.1195, .045)], col=ink, n=12, m='cloth'); k.ball(.048, (0, 0, .245), col='white', n=1, m='snow')

def wool(k, w, d):
    """Mittens on a line, hats, scarves, and a big patterned sweater on the back wall."""
    y = -d / 2 + .13; top = .99; pairs = (('#b5322a', 'cream'), ('cream', 'navy'), ('navy', 'cream'), ('#3c5f4a', 'cream'), ('cream', '#b5322a')); q = random.Random(9)
    k.tube([(-.95, -d / 2 - .04, 1.80), (-.45, -d / 2 - .04, 1.765), (.05, -d / 2 - .04, 1.755), (.5, -d / 2 - .04, 1.765), (.95, -d / 2 - .04, 1.80)], .006, col='cream', n=3, round=False)
    for i, (c, ink) in enumerate(pairs):
        for s in (0, 1): x = -.80 + i * .385 + s * .15; z = 1.765 + .035 * (x / .95) ** 2; mitten(k, (x, -d / 2 - .045, z), c, ink, 1., 0, q.uniform(-7, 7)); s == 0 and k.box(.012, .02, .05, (x, -d / 2 - .045, z - .02), col='pine', m='wood', b=0)
    for i, (x, c, ink) in enumerate(((-.84, 'navy', 'cream'), (-.56, 'cream', '#b5322a'), (.86, '#b5322a', 'cream'))): woolly_hat(k, (x, y - .02, top), c, ink, 1.05)
    # the sweater: round yoke in three colors
    with k.at(-.22, d / 2 - .09, 1.42):
        k.slab([(-.20, -.36), (.20, -.36), (.21, .06), (.36, -.27), (.44, -.23), (.27, .22), (.10, .30), (-.10, .30), (-.27, .22), (-.44, -.23), (-.36, -.27), (-.21, .06)], .05, col='#8d3a30', m='cloth', b=0); k.box(.41, .06, .05, (0, 0, -.37), col='cream', m='cloth', b=0); k.lathe([(.085, 0), (.10, .02), (.095, .05), (.075, .05)], (0, 0, .28), col='cream', n=10, m='cloth')
        knit(k, ('a.a.a.a.a.a.a.a.a.a', 'aaaaaaaaaaaaaaaaaaa', '.b...b...b...b...b.', 'bbb.bbb.bbb.bbb.bbb', '.b...b...b...b...b.', 'aaaaaaaaaaaaaaaaaaa', '.a.a.a.a.a.a.a.a.a.', '...a.....a.....a...'), .0245, (0, 0, .25), dict(a='cream', b='mustard'), -.028)
    for i, c in enumerate(('#4a6f8a', 'cream', 'mustard', '#8d3a30', '#3c5f4a')): k.box(.40, .24, .055, (.62, d / 2 - .17, 1.295 + i * .056), (0, 0, q.uniform(-3, 3)), c, m='cloth', b=.018, seg=1)
    for i, (x, c, ink) in enumerate(((-.80, '#3c5f4a', 'cream'), (.42, 'mustard', 'navy'), (.72, 'cream', 'navy'))): woolly_hat(k, (x, d / 2 - .17, 1.655), c, ink, .95)
    for x, c, ink in ((.42, 'navy', 'cream'), (.60, 'cream', '#8d3a30')):                                                     # scarves over the counter
        drape(k, [(x + s * .075, yy, zz) for yy, zz in ((y + .12, top + .012), (y - .19, top + .014), (y - .235, top - .03), (y - .24, top - .22), (y - .245, top - .44)) for s in (-1, 1)], 2, c, t=.016); [k.box(.152, .008, .03, (x, y - .252 + .002 * i, top - .40 + i * .075), col=ink, m='cloth', b=0) for i in range(4)]
    with k.at(.0, y - .01, top): k.lathe([(0, .01), (.13, .01), (.17, .13), (.155, .13), (.12, .05), (0, .05)], col='hay', n=12, m='wood'); [k.ball(.062, (.075 * math.cos(a), .075 * math.sin(a), .125), col=c, n=1, m='cloth') for a, c in ((.3, '#b5322a'), (1.9, 'cream'), (3.4, '#4a6f8a'), (4.9, 'mustard'))]

def heart(s, n=7): L = [(16 * math.sin(t) ** 3 / 17, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17) for t in (math.tau * i / (2 * n) for i in range(2 * n))]; return [(x * s, z * s) for x, z in L[::-1]]
def star(s, n=5, inner=.45): return [((s if i % 2 == 0 else s * inner) * math.sin(-math.pi * i / n), (s if i % 2 == 0 else s * inner) * math.cos(math.pi * i / n)) for i in range(2 * n)]
PIG = [(-.9, .2), (-.75, -.15), (-.70, -.6), (-.45, -.6), (-.40, -.25), (.25, -.25), (.30, -.6), (.55, -.6), (.58, -.15), (.80, -.05), (1.0, .02), (1.0, .28), (.80, .32), (.72, .62), (.50, .42), (0, .55), (-.6, .5)]
DOUGH, BAKED = '#a8632f', '#8c4c22'

def gingerbread(k, w, d):
    """Hearts with icing on ribbons, trays of stars and pigs, plum tarts, and a gingerbread house."""
    y = -d / 2 + .12; top = .99; q = random.Random(3)
    for i, (x, s, c) in enumerate(((-.84, .13, 'red'), (-.42, .17, 'red'), (0, .14, '#35513f'), (.42, .17, 'red'), (.84, .13, 'red'))):
        z = 1.70 - s * .3
        with k.at(x, -d / 2 - .05, z, rz=q.uniform(-12, 12)): k.slab(heart(s), .03, col=DOUGH, b=0, m='plain'); k.tube([(a, -.018, b) for a, b in heart(s * .86, 8)], .008, col='white', n=3, closed=True, round=False); sparks_ = star(s * .30, 6, .3); k.slab(sparks_, .008, (0, -.018, s * .08), col='white', b=0); k.tube([(-.02, 0, s * .55), (0, 0, 2.0 - z), (.02, 0, s * .55)], .006, col=c, n=3, round=False)
    with k.at(-.58, y + .02, top, rz=14):                # the house
        k.box(.40, .26, .02, col='white', b=0); k.slab([(-.15, 0), (.15, 0), (.15, .17), (0, .33), (-.15, .17)], .20, (0, 0, .02), col=DOUGH, b=0)
        for s in (1, -1): L = .27; k.box(L, .27, .022, (s * .098, 0, .27), (0, s * 46.8, 0), BAKED, b=0, mid=True); [k.ball(.014, (s * (.03 + .035 * j), yy, .345 - .037 * j), col=c, n=1) for j, c in enumerate(('red', 'white', '#4f8a4a', 'mustard')) for yy in (-.10, 0, .10)]
        k.tube([(-.20, -.137, .165), (0, -.137, .37), (.20, -.137, .165)], .013, col='white', n=5, round=False, m='snow'); k.box(.07, .01, .12, (0, -.102, .02), col=BAKED, b=0); k.box(.05, .01, .05, (-.09, -.102, .09), col='lamp', m='led', b=0, glow=.8); k.box(.05, .01, .05, (.09, -.102, .09), col='lamp', m='led', b=0, glow=.8); k.tube([(-.045, -.106, .02), (-.045, -.106, .145), (.045, -.106, .145), (.045, -.106, .02)], .006, col='white', n=3, round=False)
    shapes = [capture(k, lambda o=o: k.slab(o, .014, rot=(-90, 0, 0), col=DOUGH, b=0)) for o in (star(.045), heart(.042, 5), [(a * .050, b * .050) for a, b in PIG])]; iced = capture(k, lambda: k.slab(star(.020, 5, .4), .006, rot=(-90, 0, 0), col='white', b=0))
    for x, z, y_, n, m in ((-.08, top + .012, y, 4, 4), (.36, top + .012, y, 4, 4)):
        k.box(.40, .32, .014, (x, y_, z - .012), col='steel', m='metal', b=0); T = [[], [], []]; I = []
        for i in range(n):
            for j in range(m): p = (x - .15 + i * .10, y_ - .12 + j * .08, z + .012); a = q.uniform(0, 360); kind = (i + j) % 3 if x < .2 else 2 - (i * j) % 3; T[kind].append(turned(p, rot=(0, 0, a))); kind == 0 and I.append(turned((p[0], p[1], p[2] + .009), rot=(0, 0, a)))
        with k.small(): [stamp(k, s, t, [q.uniform(.75, 1.15) for _ in t]) for s, t in zip(shapes, T)]; stamp(k, iced, I)
    for i in range(3): x = .72 + i * .11; k.lathe([(0, 0), (.045, 0), (.047, .13), (.036, .15), (.036, .16), (0, .16)], (x, y + .02 * (i % 2), top), col=('#e8d9c8', '#d6b98a', '#e8d9c8')[i], n=8, m='glass', gloss=.7); k.tube([(x, y, top + .10), (x + .01, y, top + .27), (x + .04, y, top + .285), (x + .05, y, top + .25)], .008, col='red' if i != 1 else 'white', n=4, round=False)
    tart = [(0, 0)] + [p for i in range(4) for a in (i * math.pi / 2,) for p in ((.055 * math.cos(a) - .055 * math.sin(a), .055 * math.sin(a) + .055 * math.cos(a)), (.050 * math.cos(a) + .0 * math.sin(a) - .012 * math.sin(a + 1.2), .050 * math.sin(a) + .012 * math.cos(a + 1.2) - .02 * math.cos(a)))]
    with k.small():
        for z, n in ((1.295, 9), (1.655, 9)): k.box(1.86, .20, .012, (0, d / 2 - .16, z), col='steel', m='metal', b=0); [(k.slab(star(.066, 4, .62), .03, (-.84 + i * .21, d / 2 - .16, z + .03), (-90, 0, q.uniform(0, 90)), '#c98a44', b=0), k.ball(.022, (-.84 + i * .21, d / 2 - .16, z + .05), k=(1, 1, .6), col='#4a1626', n=1)) for i in range(n)]
