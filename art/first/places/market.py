"""The market square at the foot of the town: the old town hall with its clock, and the Christmas market in front of it.

    python places/market.py          writes build/market.npz

Three streets meet here (see island.py), so everything keeps clear of them. The stalls stand turned toward whoever comes over the bridge.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from church import *

HALL = (-21.6, -20.4, 2.72, -84)                       # the town hall looks west, down the road to the bridge
ROSE, SLATE, PINE, RED, CREAM, WARM = '#cc6f5c', '#38465e', '#2c5a3e', '#b3261e', '#f4e3c3', '#a9713f'


# ---------- small helpers ----------
def letters(k, words, size, at, col=CREAM, d=.05, rot=(90, 0, 0), font='bold', space=1.05, m='sign', **kw):
    """Raised letters without the backs that nobody sees. They stand well off their board, or its brush strokes would cover them."""
    if font not in LETTERS: LETTERS[font] = bpy.data.fonts.load(os.path.join(HERE, 'font', f'archivo-{font}.ttf'))
    cu = bpy.data.curves.new('t', 'FONT'); cu.body, cu.font, cu.size, cu.extrude, cu.align_x, cu.align_y = words, LETTERS[font], size, d / 2, 'CENTER', 'CENTER'
    cu.resolution_u, cu.fill_mode, cu.space_character = 2, 'FRONT', space; o = bpy.data.objects.new('t', cu); SCENE.collection.objects.link(o); put(o, at, rot); k.add(o, col, m=m, **kw)

def sign(k, words, size, w, h, at, board=RED, ink=CREAM, rz=0):
    """A painted board that faces -y, its lower edge at `at`."""
    with k.at(*at, rz=rz): block(k, w, .06, h, col=board, m='wood', hide='b'); letters(k, words, size, (0, -.085, h / 2 - .01), ink)

def spaced(P, gap):
    """Points at even distances along a line."""
    P = np.array(P, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(1, round(s[-1] / gap)); return [tuple(float(np.interp((i + .5) / n * s[-1], s, P[:, j])) for j in range(3)) for i in range(n)]

def sparks(k, P, r=.05, col='lamp'):
    """Many small lights."""
    stamp(k, capture(k, lambda: k.lathe([(0, -1.1), (1, 0), (0, 1.1)], n=4, col=col, m='led', glow=1, smooth=180)), [turned(p, (r, r, r), (0, 0, i * 37)) for i, p in enumerate(P)])

def garland(k, P, r=.085, gap=.34, seed=0):
    """A rope of spruce twigs with warm bulbs in it."""
    q = random.Random(seed); P = [tuple(p) for p in P]; Q = [P[0], *spaced(P, .30), P[-1]]; k.tube(Q, [r * q.uniform(.8, 1.25) for _ in Q], col=PINE, m='leaf', n=5, round=False); sparks(k, [(x, y - r * .95, z - r * .2) for x, y, z in spaced(P, gap)])

def swag(x0, x1, y, z, drop, n=2, m=6):
    """The line of a garland that hangs in n bows."""
    return [(x0 + (x1 - x0) * i / (n * m), y, z - drop * math.sin(math.pi * (i % m) / m)) for i in range(n * m + 1)]

def light_string(k, a, b, sag=.5, gap=.62, every=3.2, p=.55, r=7):
    """Warm bulbs on a wire high over the street. A real lamp every few meters stands in for its neighbors."""
    a, b = Vector(a), Vector(b); L = (b - a).length; at = lambda t: a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t))); n = max(4, round(L / gap)); k.tube([tuple(at(i / 12)) for i in range(13)], .015, col='char', n=3, round=False)
    bulb = capture(k, lambda: k.lathe([(0, -.22), (.060, -.17), (.075, -.11), (.030, -.02)], col='lamp', n=5, m='led', glow=1, smooth=180)); stamp(k, bulb, [turned(at((i + .5) / n)) for i in range(n)]); m = max(1, round(L / every))
    for i in range(m): c = at((i + .5) / m); k.lamp(c.x, c.y, c.z - .15, r, 'lamp', p, .08, .5)

def sheet(k, V, n, col, m='cloth', **kw):
    """A cloth seen from one side. V: rows of n points from the top down."""
    k.mesh(V, [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(V) // n - 1) for j in range(n - 1)], col=col, m=m, keep=True, smooth=60, **kw)

def quilt(k, rings, corner=.25, at=(0, 0, 0), rz=0, cell=1.2):
    """Thick snow on something with four corners. rings: (half width, half depth, height) from the foot to the top."""
    W_, D_, _ = max(rings); mx, my = max(1, round(2 * W_ / cell)), max(1, round(2 * D_ / cell)); V = []
    for w, d, z in rings:
        r = min(corner, w * .6, d * .6); C = [[(sx * (w - r) + r * math.cos(a), sy * (d - r) + r * math.sin(a)) for a in (math.radians(a0 + 45 * i) for i in range(3))] for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270))]
        for i, c in enumerate(C): a, b = c[-1], C[(i + 1) % 4][0]; m = mx if i % 2 == 0 else my; V += [(x, y, z) for x, y in c + [(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m) for j in range(1, m)]]
    n = len(V) // len(rings); k.mesh(V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)] + [tuple(range((len(rings) - 1) * n, len(rings) * n))], at, (0, 0, rz), 'snow', m='snow', keep=True, smooth=80)


# ---------- the old town hall ----------
def pane(k, x, z, w, h, bars=2, seed=None, hood=False, t=.11):
    """An old window: the glass deep in the wall, a cross of bars, a heavy white frame, snow on the sill. hood: a small roof of its own."""
    k.window(x, z, w, h, .15, 'home', .92, seed); block(k, .06, .05, h, (x, .115, z), col='white', m='wood', hide='tub'); [block(k, w, .04, .05, (x, .118, z + h * i / (bars + 1) - .025), col='white', m='wood', hide='lrub') for i in range(1, bars + 1)]
    for s in (1, -1): block(k, t, .10, h, (x + s * (w + t) / 2, -.02, z), col='white', m='plaster', hide='tub')
    block(k, w + 2 * t + .06, .16, t + .03, (x, -.03, z + h), col='white', m='plaster', hide='b'); block(k, w + 2 * t + .10, .20, .10, (x, -.05, z - .10), col='white', m='plaster', hide='b'); mantle(k, [(x - w / 2 - t, -.07, z), (x + w / 2 + t, -.07, z)], .17, .09, x + z)
    if hood: mantle(k, [(x - w / 2 - t, -.05, z + h + t + .03), (x + w / 2 + t, -.05, z + h + t + .03)], .17, .09, x - z)

def pilaster(k, x, z0, z1, w=.30):
    for ww, d, h, z in ((w + .12, .30, .24, z0), (w, .20, z1 - z0, z0), (w + .08, .28, .10, z1 - .36), (w + .14, .32, .14, z1 - .14)): block(k, ww, d, h, (x, 0, z), col='white', m='plaster', hide='ub' if ww != w else 'tub', sub=1.4)

def stack_(k, x, y, z, h=1.2, w=.62):
    """A brick chimney that smokes."""
    block(k, w, w, h, (x, y, z), col='#a8432e', m='brick', sub=.8); block(k, w + .16, w + .16, .14, (x, y, z + h), col='#c9b8a8', m='stone', hide=''); cap(k, w + .12, w + .12, .16, (x, y, z + h + .13)); k.spot('smoke', x, y, z + h + .4)

def clock_turret(k, y, z):
    """Stands on the roof behind the pediment. The hands are separate, both point to 12 at rest."""
    w, h = 1.56, 1.56; c = z + .80; top = z + h + .24
    with k.at(0, y):
        block(k, w + .44, w + .44, .80, (0, 0, z - .82), col=SLATE, m='boards', hide='ut'); block(k, w + .30, w + .30, .16, (0, 0, z - .08), col='white', m='wood')
        for a in range(4):
            with k.at(rz=90 * a), k.at(0, -w / 2):
                faces(k, [[(-w / 2, 0, z), (w / 2, 0, z), (w / 2, 0, z + h), (-w / 2, 0, z + h)]], ROSE, 'plaster', .8); block(k, .24, .24, h, (w / 2 - .06, .06, z), col='white', m='wood', hide='tub')
                if a % 2: k.mesh([(x, -.02, zz + c) for x, zz in circle(.32, n=12)], [tuple(range(12))], col='#4a2c30', m='boards', keep=True); k.tube([(x, -.03, zz + c) for x, zz in circle(.38, n=12)], .065, col='white', m='wood', n=4, closed=True, round=False)
        for o, hh, zz in ((.10, .12, 0), (.24, .12, .12)): block(k, w + 2 * o, w + 2 * o, hh, (0, 0, z + h + zz), col='white', m='wood', hide='t')
        with k.at(0, -w / 2, c):                       # the face is lit from inside
            k.mesh([(x, -.05, zz) for x, zz in circle(.58, n=20)], [tuple(range(20))], col='#ffdf9e', m='led', keep=True, glow=.55); k.tube([(x, -.06, zz) for x, zz in circle(.65, n=20)], .085, col='white', m='wood', n=5, closed=True, round=False)
            for i in range(12): a = math.tau * i / 12; q = i % 3 == 0; block(k, .10 if q else .065, .05, .20 if q else .12, (.445 * math.sin(a), -.115, .445 * math.cos(a)), (0, math.degrees(a), 0), '#2b2230', 'sign', hide='b', mid=True)
            for i, (name, l, r) in enumerate((('hand_h', .30, .050), ('hand_m', .48, .036))):
                with k.node(name, k.point(0, -.17 - i * .04, 0), (0, 0, HALL[3])): k.slab([(-r, -.10), (r, -.10), (r * 1.25, l * .60), (0, l), (-r * 1.25, l * .60)], .03, col='#2b2230', m='sign', b=0)
            k.cyl(.07, .05, (0, -.21, 0), (90, 0, 0), 'gold', n=8, b=0, m='metal', gloss=.6); k.lamp(0, -.8, .1, 6, 'lamp', .9, .3, .9)
        # a bell-shaped copper roof gone green, with a ball and a little ship in the wind
        prof = [(.10, top + 1.42), (.16, top + 1.16), (.34, top + .98), (.60, top + .78), (.72, top + .50), (.80, top + .26), (1.06, top)]; k.lathe([(r / math.cos(math.pi / 8), zz) for r, zz in prof[::-1]], (0, 0, 0), (0, 0, 22.5), '#4f9a84', n=8, m='boards', smooth=30, gloss=.3); hood(k, prof, 1.12, 8, .15, .10, .05, 1, 3)
        k.ball(.16, (0, 0, top + 1.54), col=GOLD, n=1, m='metal', gloss=.6); pole(k, [(0, 0, top + 1.6), (0, 0, top + 2.3)], .025)
        with k.at(0, 0, top + 2.14, rz=62, k=1.35): k.slab([(-.34, .07), (-.26, -.07), (.24, -.07), (.40, .11)], .04, col=GOLD, m='metal', b=0, gloss=.6); k.slab([(.01, .09), (.27, .11), (.01, .50)], .03, col=GOLD, m='metal', b=0, gloss=.6); k.slab([(-.04, .10), (-.26, .10), (-.04, .42)], .03, col=GOLD, m='metal', b=0, gloss=.6)

def balcony(k, z):
    """From here the Christmas peace (joulurauha) is declared at noon on Christmas Eve, as in many old Finnish towns."""
    w, out = 2.1, .80; rail = z + .82; block(k, w + .12, out + .06, .16, (0, -out / 2, z - .16), col='#c9b8a8', m='stone', hide='b', sub=.9)
    for s in (1, -1): k.slab([(0, 0), (-.62, 0), (-.62, -.16), (-.50, -.20), (-.12, -.62), (0, -.70)], .20, (s * .74, 0, z), (0, 0, 90), 'white', m='plaster', b=0)
    P = [(-w / 2, 0), (-w / 2, -out), (w / 2, -out), (w / 2, 0)]; k.tube([(x, y, rail) for x, y in P], .04, col='iron', m='metal', n=4, round=False)
    for s in (1, -1): [pole(k, [(s * w / 2, -out * t, z), (s * w / 2, -out * t, rail)], .022) for t in (.25, .5, .75, 1)]
    n = 7; sheet(k, [(-.92 + 1.84 * i / (n - 1), -out - .07 - (.03 if i % 2 else 0) * j, rail + .02 - .74 * j) for j in (0, .5, 1) for i in range(n)], n, RED); letters(k, 'JOULURAUHA', .24, (0, -out - .19, rail - .34), '#f3c75a', font='cond', space=1.12); garland(k, [(-w / 2, -.05, rail + .06), (-w / 2, -out - .02, rail + .06), *swag(-w / 2, w / 2, -out - .08, rail + .06, .12), (w / 2, -out - .02, rail + .06), (w / 2, -.05, rail + .06)], .08, .30, 5)

def town_hall(k):
    """Vanha raatihuone: two storeys of rose plaster and white pilasters under a mansard roof."""
    w, d, H, brk = 6.8, 5.4, 5.10, 7.0; bay, out = 1.14, .16; rows = ((1.04, 1.34, 2), (3.42, 1.22, 1))
    with k.at(*HALL):
        with k.at(0, -d / 2):
            for s in (1, -1):                          # the wings, left and right of the middle
                a, b = sorted((s * bay, s * w / 2)); X = (s * 1.68, s * 2.60); wall(k, [(a, -.5), (b, -.5), (b, H), (a, H)], [(rect(.56, h, x, z), .16, None) for x in X for z, h, _ in rows], .8, ROSE)
                for i, x in enumerate(X): [pane(k, x, z, .56, h, n, .2 + .17 * i + .3 * j + .1 * s, j == 0) for j, (z, h, n) in enumerate(rows)]
                x = s * (w / 2 + bay) / 2; block(k, w / 2 - bay - .3, .18, .20, (x, 0, 2.88), col='white', m='plaster', hide='blr', sub=1.2); mantle(k, [(s * (bay + .05), -.05, 3.07), (s * (w / 2 - .32), -.05, 3.07)], .16, .09, s); pilaster(k, s * (w / 2 - .15), 0, H); faces(k, [[(a, -.12, -.5), (b, -.12, -.5), (b, -.12, .42), (a, -.12, .42)], [(a, -.12, .42), (b, -.12, .42), (b, 0, .48), (a, 0, .48)]], ROCK, 'stone', .9)
                garland(k, swag(s * (bay + .04), s * (w / 2 - .34), -.16, 2.92, .24), .075, .34, 20 + s)
            with k.at(0, -out):                        # the middle, a hand's breadth forward: door, balcony, pediment
                door, high = arch(1.20, 2.10, 0, .50, 10), arch(.84, 1.92, 0, 3.00, 8); wall(k, [(-bay, -.5), (bay, -.5), (bay, H), (-bay, H)], [(door, .34, None), (high, .20, None)], .8, ROSE)
                for s in (1, -1): faces(k, [[(s * bay, 0, 0), (s * bay, out, 0), (s * bay, out, H), (s * bay, 0, H)][::s]], ROSE, 'plaster', 1.2); pilaster(k, s * (bay - .16), 0, H, .26)
                for o, t in ((door, .15), (high, .12)): k.tube([(x, -.02, z) for x, z in crown(grow(o, t * .6))], t * .6, col='white', m='plaster', n=5, round=False)
                with k.at(0, 0, .50): oak_door(k, 1.20, 1.44, .30, '#1f6a64', round=False); block(k, 1.20, .14, .12, (0, .27, 1.42), col='white', m='wood', hide='lrb'); k.window(0, 1.54, 1.18, .56, .33, 'home', 1, .2, 1.4); [pole(k, [(0, .30, 1.54), (.58 * math.cos(math.radians(a)), .30, 1.54 + .56 * math.sin(math.radians(a)))], .025, 'white', 'wood') for a in (45, 90, 135)]
                k.window(0, 3.02, .82, 1.88, .19, 'home', 1, .35, 1.2); block(k, .06, .05, 1.86, (0, .15, 3.02), col='white', m='wood', hide='tub'); [block(k, .82, .04, .05, (0, .155, 3.02 + z), col='white', m='wood', hide='lrub') for z in (.62, 1.24)]; balcony(k, 2.94)
                for s in (1, -1): bracket_lamp(k, (s * .86, -.02, 1.72), r=7, p=1.1, s=1.3)
                with k.at(0, .20, 1.62): k.tube([(x, 0, z) for x, z in circle(.29, n=12)], .085, col=PINE, m='leaf', n=5, closed=True, round=False); sparks(k, [(x, -.09, z) for x, z in circle(.29, n=8)], .045); [k.slab([(0, 0), (s * .20, .11), (s * .20, -.11)], .05, (0, -.12, .28), col=RED, m='cloth', b=0) for s in (1, -1)]
            for i in range(3): e = 1.10 + .20 * (2 - i); y0 = -out - .55 - .30 * (2 - i); block(k, 2 * e, -y0, .175, (0, y0 / 2, i * .165), col='#cbbbaa', m='stone', sub=1.2); [cap(k, .46, .28, .10, (s * (e - .27), y0 + .15, (i + 1) * .165)) for s in (1, -1)]
            for s in (1, -1): P = [(s * 1.18, -out - .06, 1.36), (s * 1.18, -out - .50, 1.36), (s * 1.24, -out - 1.10, .94), (s * 1.24, -out - 1.10, .05)]; k.tube(P, .035, col='iron', m='metal', n=4, round=False); pole(k, [P[1], (P[1][0], P[1][1], .5)], .03); mantle(k, [(x, y, z + .02) for x, y, z in P[:3]], .11, .07, 5 + s)
            k.solid(0, -.55, 2.4, 1.1, h=.6)
        for rz, half, far, X in ((90, d / 2, w / 2, (-1.30, 1.30)), (-90, d / 2, w / 2, (-1.30, 1.30)), (180, w / 2, d / 2, (-2.1, 0, 2.1))):      # the other sides
            with k.at(rz=rz), k.at(0, -far):
                wall(k, [(-half, -.5), (half, -.5), (half, H), (-half, H)], [(rect(.62, h, x, z), .16, None) for x in X for z, h, _ in rows], 1., ROSE); [pane(k, x, z, .62, h, n, .15 + .31 * i + .3 * j, j == 0) for i, x in enumerate(X) for j, (z, h, n) in enumerate(rows)]
                block(k, 2 * half - .6, .18, .20, (0, 0, 2.88), col='white', m='plaster', hide='blr', sub=1.4); mantle(k, [(-half + .3, -.05, 3.07), (half - .3, -.05, 3.07)], .16, .09, rz); [pilaster(k, s * (half - .15), 0, H) for s in (1, -1)]; faces(k, [[(-half, -.12, -.5), (half, -.12, -.5), (half, -.12, .42), (-half, -.12, .42)], [(-half, -.12, .42), (half, -.12, .42), (half, 0, .48), (-half, 0, .48)]], ROCK, 'stone', 1.1)
        for o, h, z in ((.10, .16, H), (.26, .14, H + .16)): block(k, w + 2 * o, d + 2 * o, h, (0, 0, z), col='white', m='plaster', hide='t', sub=1.6)
        # the roof: steep and dark below, flat and deep in snow above
        eaves_ = H + .30; e, f = w / 2 + .20, d / 2 + .20; g, i_ = w / 2 - .46, d / 2 - .46
        for a in range(4):
            (x0, y0), (x1, y1) = ((f, e), (i_, g)) if a % 2 else ((e, f), (g, i_)); rows_ = [(-x0 + .1, x0 - .1)] if a else [(-x0 + .1, -1.45), (1.45, x0 - .1)]        # in front the pediment interrupts the snow
            with k.at(rz=90 * a): faces(k, [[(-x0, -y0, eaves_), (x0, -y0, eaves_), (x1, -y1, brk), (-x1, -y1, brk)]], SLATE, 'boards', 1.1); [mantle(k, [(p, -y0 + .22, eaves_), (q, -y0 + .22, eaves_)], .42, .24, 11 + a + p) for p, q in rows_]
        quilt(k, [(g + .08, i_ + .08, brk - .10), (g + .17, i_ + .17, brk + .02), (g + .12, i_ + .12, brk + .20), (g - .10, i_ - .10, brk + .33), (g - .95, i_ - .95, brk + .66), (g - 1.6, i_ - 1.6, brk + .80)], .4)
        with k.at(0, -d / 2 - out, eaves_ - .02):      # the pediment over the middle, with the year in which the house was built
            r = 1.05; b = bay + .28; k.mesh([(-b, 0, 0), (b, 0, 0), (0, 0, r)], [(0, 1, 2)], col=ROSE, m='plaster', keep=True, smooth=0); a = math.degrees(math.atan2(r, b)); L = math.hypot(b, r)
            for s in (1, -1): block(k, L + .12, .80, .15, (s * b / 2, .28, r / 2 + .06), (0, s * a, 0), 'white', 'plaster', hide='', mid=True)
            block(k, 2 * b + .1, .34, .12, (0, 0, -.08), col='white', m='plaster', hide='b'); mantle(k, [(-b - .02, .26, .10), (0, .26, r + .12), (b + .02, .26, .10)], .86, .24, 9); letters(k, '17', .34, (-.52, -.10, .22), '#3a2530'); letters(k, '64', .34, (.52, -.10, .22), '#3a2530'); k.window(0, .12, .40, .40, -.02, 'home', 1, .1, .5); [block(k, *q_, col='white', m='wood', hide='b') for q_ in ((.09, .09, .40, (-.245, -.04, .12)), (.09, .09, .40, (.245, -.04, .12)), (.58, .10, .09, (0, -.04, .52)), (.58, .12, .09, (0, -.05, .03)))]
        for s in (1, -1):                              # two dormers in the steep part
            with k.at(s * 2.24, -d / 2 - .26, eaves_ + .02):
                o = arch(.52, .84, 0, .18, 8); wall(k, [(-.48, 0), (.48, 0), (.48, .72)] + arch(.96, 1.20, 0, 0, 8)[3:-1] + [(-.48, .72)], [(o, .12, None)], .6, 'white', 'wood'); k.window(0, .18, .52, .84, .11, 'home', 1, .4 + .1 * s, .8); block(k, .055, .04, .82, (0, .08, .18), col='white', m='wood', hide='tub'); block(k, .52, .04, .05, (0, .085, .62), col='white', m='wood', hide='lrub')
                for q in (1, -1): faces(k, [[(q * .48, 0, 0), (q * .48, 1.1, 0), (q * .48, 1.1, .74), (q * .48, 0, .74)][::q]], SLATE, 'boards')
                V = [((.52 + g_) * math.cos(a) * 1.0, y, .72 + (.46 + g_) * math.sin(a)) for y, g_ in ((-.10, .02), (-.12, .14), (0, .22), (.5, .22), (1.15, .2)) for a in (math.pi * i / 8 for i in range(9))]; k.mesh(V, [(j * 9 + i, (j + 1) * 9 + i, (j + 1) * 9 + i + 1, j * 9 + i + 1) for j in range(4) for i in range(8)], col='snow', m='snow', keep=True, smooth=80)
            stack_(k, s * 1.9, .75, brk + .3, 1.25); k.tube([(s * (w / 2 + .14), -d / 2 - .20, H + .1), (s * (w / 2 - .02), -d / 2 - .22, H - .35), (s * (w / 2 - .02), -d / 2 - .22, .30), (s * (w / 2 - .02), -d / 2 - .50, .10)], .05, col='#8f4438', m='metal', n=5, round=False); k.lamp(s * 2.3, -d / 2 - 1.3, .5, 8, 'lamp', 1.0, .05, 0)
        clock_turret(k, -1.10, 7.86); k.solid(0, 0, w + .1, d + .1)


# ---------- the stalls ----------
STALL = (2.10, 1.40, 2.35)                             # width, depth, height of the posts: high enough to look in from a car

def stripes(k, w, prof, a, b, n=9, drop=.20):
    """Striped cloth along a profile of (y, z) points from the back to the front, with a scalloped hem."""
    for i in range(n):
        x0, x1 = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n; m = (x0 + x1) / 2; Q = [[(x0, q[0], q[1]), (x1, q[0], q[1]), (x1, p[0], p[1]), (x0, p[0], p[1])] for p, q in zip(prof, prof[1:])]; y, z = prof[-1]; col = a if i % 2 == 0 else b
        faces(k, Q, col, 'cloth', .9); k.mesh([(x0, y, z), (x0, y - .01, z - drop * .66), (m - w / n * .27, y - .01, z - drop * .94), (m + w / n * .27, y - .01, z - drop * .94), (x1, y - .01, z - drop * .66), (x1, y, z)], [(0, 1, 2, 3, 4, 5)], col=col, m='cloth', keep=True, smooth=0)

def snowy_roof(k, w, y0, y1, h, rise, t=.22, trim=CREAM):
    """A small gabled roof that is all snow, with bold boards under its front edge. Its ridge runs along y."""
    a = w / 2; s = rise / a; z = lambda x: h + rise - s * abs(x); half = [(a + .02, -.03, 0), (a + .08, .45, 0), (a - .02, 1.0, 0), (a * .55, 1.12, 0), (.14, 1.12, 0)]; prof = [(x, f) for x, f, _ in half] + [(0, 1.05)] + [(-x, f) for x, f, _ in half[::-1]]; n = len(prof); V = []
    for y, g in ((y0, .55), (y0 + .05, 1), ((y0 + y1) / 2, 1.08), (y1 - .05, 1), (y1, .55)): V += [(x, y, z(x) + t * f * g / math.cos(math.atan(s)) * .85) for x, f in prof]
    F = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(4) for i in range(n - 1)]; o = len(V); V += [(0, y0, z(0) - .03), (0, y1, z(0) - .03)]; k.mesh(V, F + [tuple(range(n)) + (o,), tuple(range(4 * n, 5 * n))[::-1] + (o + 1,)], col='snow', m='snow', keep=True, smooth=70)
    for q in (1, -1): p0, p1 = (q * (a + .03), z(a + .03)), (0, z(0)); faces(k, [[(p0[0], y0 + .02, p0[1] - .16), (p1[0], y0 + .02, p1[1] - .17), (p1[0], y0 + .02, p1[1]), (p0[0], y0 + .02, p0[1])][::-q]], trim, 'wood')

def stall(k, x, y, rz, paint, name, goods, a=RED, b=CREAM, tent=False, mast=0, inside=WARM):
    """A market hut, open in front, with its counter, a shelf, a sign and its goods. mast: the front corner post that carries the light strings (1 right, -1 left)."""
    w, d, h = STALL; z = max(ground(*(np.array((x, y)) + r)) for r in ((0, 0), (.7, 0), (-.7, 0), (0, .5), (0, -.5))) + .02
    with k.at(x, y, z, rz):
        for s in (1, -1): q = [(s * w / 2, -d / 2, -.4), (s * w / 2, d / 2, -.4), (s * w / 2, d / 2, h), (s * w / 2, -d / 2, h)]; faces(k, [q[::s]], paint, 'boards', .9); faces(k, [[(px - s * .04, py, max(pz, .1)) for px, py, pz in q][::-s]], inside, 'boards', .8); high = 5.35 if s == mast else h; block(k, .13, .13, high, (s * (w / 2 - .02), -d / 2 + .02, 0), col=inside if s == mast else paint, m='wood', hide='tu')
        faces(k, [[(w / 2, d / 2, -.4), (-w / 2, d / 2, -.4), (-w / 2, d / 2, h), (w / 2, d / 2, h)]], paint, 'boards', .9); faces(k, [[(-w / 2, d / 2 - .04, .1), (w / 2, d / 2 - .04, .1), (w / 2, d / 2 - .04, h), (-w / 2, d / 2 - .04, h)]], inside, 'boards', .6)
        faces(k, [[(-w / 2, -d / 2, -.4), (w / 2, -d / 2, -.4), (w / 2, -d / 2, .92), (-w / 2, -d / 2, .92)]], paint, 'boards', .9); block(k, w + .14, .56, .08, (0, -d / 2 + .12, .92), col='#d39a5c', m='wood', hide='b', sub=.7); block(k, w - .1, .30, .06, (0, d / 2 - .18, 1.42), col='#d39a5c', m='wood', hide='b', sub=.8); block(k, w + .04, .06, .12, (0, -d / 2 - .02, .04), col=b, m='wood', hide='bu')
        if tent:                                       # striped canvas with its ridge along the counter
            top = h + .78; prof = [(-.0, top), (-.42, top - .34), (-d / 2 - .34, h - .04)]; stripes(k, w + .16, prof, a, b); back = [(d / 2 + .16, h - .06), (.36, top - .30), (0, top)]; n = 9; W_ = w + .16; faces(k, [[(-W_ / 2 + W_ * (i + 1) / n, p[0], p[1]), (-W_ / 2 + W_ * i / n, p[0], p[1]), (-W_ / 2 + W_ * i / n, q[0], q[1]), (-W_ / 2 + W_ * (i + 1) / n, q[0], q[1])] for i in range(n) for p, q in zip(back, back[1:])], [c for i in range(n) for c in ((a, b)[i % 2],) * 2], 'cloth', .9)
            for s in (1, -1): k.mesh([(s * W_ / 2, y_, z_) for y_, z_ in (prof[2], back[0], back[1], (0, top), prof[1])], [(0, 1, 2, 3, 4)[::s]], col=b, m='cloth', keep=True, smooth=0)
            mantle(k, [(-w / 2, 0, top - .03), (w / 2, 0, top - .03)], .34, .14, x); at = (0, -d / 2 - .38, h + .04)
        else: rise = .98; snowy_roof(k, w + .20, -d / 2 - .22, d / 2 + .14, h + .02, rise); [k.mesh([(-w / 2, q * d / 2, h), (w / 2, q * d / 2, h), (0, q * d / 2, h + rise)][::-q], [(0, 1, 2)], col=paint, m='boards', keep=True, smooth=0) for q in (-1, 1)]; stripes(k, w + .02, [(-d / 2 + .02, h - .02), (-d / 2 - .20, h - .07), (-d / 2 - .42, h - .20)], a, b, drop=.17); at = (0, -d / 2 - .06, h + .05)
        sign(k, name, .27, .24 * len(name) + .16, .36, at, a if tent else paint if paint != RED else '#7c1d18', CREAM); garland(k, swag(-w / 2, w / 2, -d / 2 - .08, .90, .16), .07, .30, x); k.lamp(0, -.15, 2.05, 6.5, 'lamp', 1.7, .10, .9); k.ball(.09, (0, -.10, 2.12), col='lamp', n=1, m='led', glow=1); k.solid(0, 0, w, d, h=2.6)
        if mast: k.solid(mast * (w / 2 - .02), -d / 2 + .02, .16, h=5.35)          # so that the camera keeps away from it
        goods(k, w, d); return k.point(mast * (w / 2 - .02), -d / 2 + .02, 5.32)

def mug(k, at=(0, 0, 0), col='white', s=1., turn=0):
    """An enamel mug with something hot and dark red in it."""
    with k.at(*at, rz=turn, k=s): k.lathe([(.058, 0), (.066, .125), (.055, .125), (.052, .10)], col=col, n=8, m='metal', gloss=.6); k.lathe([(0, .108), (.054, .104)], col='#6d1420', n=8, m='plain', gloss=.7); k.tube([(.060, 0, .100), (.105, 0, .090), (.100, 0, .040), (.056, 0, .030)], .011, col=col, n=4, round=False, m='metal')

def bottle(k, at, col, h=.36, r=.058): k.lathe([(r, 0), (r, h * .55), (r * .42, h * .74), (r * .42, h), (0, h)], at, col=col, n=7, m='metal', gloss=.7)

def glogi(k, w, d):
    """Hot spiced berry juice: a big copper pot with a ladle in it, enamel mugs, bottles, oranges. A huge mug hangs out over the street."""
    y = -d / 2 + .10; top = 1.0; q = random.Random(4); cups = (RED, 'white', '#3f7fa6', 'white', RED, 'mustard')
    with k.at(-.60, y + .10, top):
        k.cyl(.24, .12, col='iron', n=12, b=0, m='metal'); block(k, .22, .03, .05, (0, -.235, .035), col='ember', m='led', hide='b', glow=1); k.lathe([(.25, .12), (.30, .17), (.30, .52)], col='#a8562e', n=14, m='metal', gloss=.75, smooth=40); k.lathe([(.30, .50), (.345, .51), (.345, .58), (.29, .58), (.28, .50)], col='#e6a56c', n=14, m='metal', gloss=.75)
        k.lathe([(0, .53), (.28, .52)], col='#7d1524', n=12, m='plain', gloss=.8); k.tube([(.06, .06, .50), (.14, .10, .78), (.20, .12, .98), (.27, .14, .96)], .020, col='iron', n=5, m='metal', round=False); k.spot('steam', -.05, 0, .60)
        for s in (1, -1): k.tube([(s * .29, -.10, .40), (s * .41, -.09, .43), (s * .41, .09, .43), (s * .29, .10, .40)], .026, col='iron', n=5, m='metal', round=False)
    for i in range(5): mug(k, (-.02 + i * .165, y - .06 + q.uniform(-.02, .02), top), cups[i], 1.1, q.uniform(-60, 40))
    for i in range(3): mug(k, (.16 + i * .17, y + .13, top), cups[i + 2], 1.1, q.uniform(-60, 40))
    for i in range(4): k.ball(.075, (.88 + .075 * math.cos(i * 2.1) * (i < 3), y + .05 + .075 * math.sin(i * 2.1) * (i < 3), top + (.07 if i < 3 else .18)), col='#f08a1d', n=1, m='plain')
    for i in range(8): bottle(k, (-.86 + i * .19, d / 2 - .17, 1.48), ('#2f6b46', '#7a1b28', '#2f6b46', '#c98a2e')[i % 4], q.uniform(.32, .42))
    with k.at(w / 2 - .02, -d / 2 - .42, 3.16):
        pole(k, [(0, .44, .72), (0, -.10, .72)], .03); pole(k, [(0, .44, .30), (0, .02, .70)], .022); [pole(k, [(0, a, .44), (0, a * .4, .70)], .012) for a in (-.14, .14)]
        k.lathe([(.20, -.06), (.225, .46), (.19, .46), (.18, .38), (0, .38)], col=RED, n=12, m='metal', gloss=.5); k.lathe([(.216, .12), (.228, .13), (.234, .27), (.222, .28)], col='white', n=12, m='metal'); k.tube([(0, -.21, .37), (0, -.38, .33), (0, -.36, .10), (0, -.20, .05)], .032, col=RED, n=5, m='metal', round=False); k.spot('steam', 0, 0, .50)

def paper_star(k, r, at, col='candle', glow=.85, points=6, inner=.44):
    """A lit paper star, as they hang in Finnish windows before Christmas."""
    n = 2 * points; V = [(0, -r * .28, 0), (0, r * .28, 0)] + [((r if i % 2 == 0 else r * inner) * math.sin(math.pi * i / points), 0, (r if i % 2 == 0 else r * inner) * math.cos(math.pi * i / points)) for i in range(n)]; k.mesh(V, [f for i in range(n) for f in ((0, 2 + (i + 1) % n, 2 + i), (1, 2 + i, 2 + (i + 1) % n))], at, col=col, m='led', keep=True, smooth=0, glow=glow)

def lights(k, w, d):
    """Lanterns, paper stars, and the stepped electric candlestick that stands in every Finnish window in December."""
    y = -d / 2 + .10; top = 1.0; q = random.Random(6)
    for x, s, c in ((-.84, 1.7, 'iron'), (-.50, 1.15, RED), (.55, 1.35, '#f0dcc0'), (.86, 1.9, 'iron')): candle_lamp(k, (x, y, top), s, 5, .7 if s > 1.6 else 0, col=c, snow=False)
    for x, r, z, c in ((-.66, .27, 1.62, 'candle'), (.02, .34, 1.55, '#ff8a3a'), (.70, .26, 1.66, '#ef5136')): paper_star(k, r, (x, -d / 2 - .20, z), c); pole(k, [(x, -d / 2 - .20, z + r), (x, -d / 2 - .20, 2.25)], .012)
    with k.at(.03, y - .02, top):
        k.slab([(-.36, 0), (.36, 0), (.36, .05), (0, .26), (-.36, .05)], .08, col='white', m='wood', b=0)
        for i in range(5): x = (i - 2) * .15; z = .24 - abs(i - 2) * .085; k.cyl(.020, .13, (x, 0, z), col='white', n=5, b=0, m='plain'); sparks(k, [(x, 0, z + .17)], .036, 'candle')
    for i in range(9): h = q.uniform(.16, .34); x = -.86 + i * .215; c = (RED, CREAM, '#2f6b46', 'white', 'mustard', RED, CREAM, '#3f7fa6', RED)[i]; k.cyl(q.uniform(.05, .065), h, (x, d / 2 - .18, 1.48), col=c, n=7, b=0, m='plain'); i % 2 or sparks(k, [(x, d / 2 - .18, 1.48 + h + .05)], .036, 'candle')

def flake(k, r, at, col):
    """The eight-petalled star that Nordic knitters have put on mittens for centuries."""
    x, y, z = at; Q = []
    for i in range(4): a = math.pi * (i / 2 + .25); c, s = math.cos(a), math.sin(a); u = lambda p, t: (x + r * (p * c - t * s), y, z + r * (p * s + t * c)); Q.append([u(.10, 0), u(.60, -.26), u(1.05, 0), u(.60, .26)])
    faces(k, Q, col, 'cloth')

def mitten(k, at, col, ink, s=1., tip=0):
    """A patterned mitten hanging by its cuff."""
    out = [(-.085, 0), (-.085, -.10), (-.16, -.17), (-.175, -.23), (-.14, -.255), (-.090, -.22), (-.085, -.31), (-.045, -.385), (.045, -.385), (.085, -.31), (.095, -.10), (.085, 0)]
    with k.at(*at, ry=tip, k=s): k.slab(out, .06, col=col, m='cloth', b=0); block(k, .19, .08, .085, (0, 0, -.085), col=ink, m='cloth', hide='b'); flake(k, .085, (.0, -.045, -.225), ink)

def woolly_hat(k, at, col, ink):
    with k.at(*at): k.lathe([(.145, .08), (.14, .16), (.09, .25), (0, .28)], col=col, n=9, m='cloth', smooth=60); k.lathe([(.150, 0), (.165, .02), (.160, .09), (.14, .10)], col=ink, n=9, m='cloth', smooth=60); k.ball(.075, (0, 0, .32), col='white', n=1, m='snow')

def wool(k, w, d):
    """Mittens on a line, hats, scarves, and a big patterned sweater on the back wall."""
    y = -d / 2 + .10; top = 1.0; q = random.Random(9); z = lambda x: 1.80 + .05 * (x / .95) ** 2; k.tube([(x, -d / 2 - .20, z(x)) for x in (-1.0, -.5, 0, .5, 1.0)], .012, col=CREAM, n=3, round=False, m='cloth')
    for i, (c, ink) in enumerate(((RED, CREAM), (CREAM, '#27457a'), ('#27457a', CREAM), ('mustard', RED), ('#2f6b46', CREAM))): x = -.80 + i * .41; mitten(k, (x, -d / 2 - .22, z(x)), c, ink, .92, q.uniform(-8, 8))
    for x, c, ink in ((-.84, '#27457a', CREAM), (-.44, CREAM, RED), (.86, RED, CREAM)): woolly_hat(k, (x, y, top), c, ink)
    with k.at(-.30, d / 2 - .08, 1.64):                  # the sweater: a round yoke in three colors
        k.slab([(-.27, -.62), (.27, -.62), (.28, -.02), (.46, -.46), (.60, -.39), (.38, .22), (.14, .32), (-.14, .32), (-.38, .22), (-.60, -.39), (-.46, -.46), (-.28, -.02)], .07, col='#9c2f28', m='cloth', b=0); [faces(k, [[(-a, -.05, zz - t), (b_, -.05, zz - t), (b_, -.05, zz), (-a, -.05, zz)]], c, 'cloth') for a, b_, zz, t, c in ((.29, .29, .10, .09, CREAM), (.24, .24, -.01, .06, 'mustard'), (.27, .27, -.54, .08, CREAM))]; [flake(k, .075, (x, -.06, .20), CREAM) for x in (-.15, 0, .15)]
    for i, c in enumerate(('#3f7fa6', CREAM, 'mustard', RED)): block(k, .52, .26, .10, (.66, d / 2 - .19, 1.48 + i * .10), (0, 0, q.uniform(-4, 4)), c, 'cloth', hide='bu')
    for x, c, ink in ((.12, '#27457a', CREAM), (.42, CREAM, RED)):                                                          # scarves over the counter
        P = [(y + .16, top + .02), (-d / 2 - .20, top + .02), (-d / 2 - .22, top - .30), (-d / 2 - .20, top - .66)]; faces(k, [[(x - .12, *b_), (x + .12, *b_), (x + .12, *a_), (x - .12, *a_)] for a_, b_ in zip(P, P[1:])], c, 'cloth'); [faces(k, [[(x - .12, -d / 2 - .245, zz), (x + .12, -d / 2 - .245, zz), (x + .12, -d / 2 - .245, zz + .07), (x - .12, -d / 2 - .245, zz + .07)]], ink, 'cloth') for zz in (top - .64, top - .50, top - .36)]

def heart(s, n=6): return [(x * s, z * s) for x, z in [(16 * math.sin(t) ** 3 / 17, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17) for t in (-math.tau * i / (2 * n) for i in range(2 * n))]]
def star(s, n=5, inner=.45): return [((s if i % 2 == 0 else s * inner) * math.sin(-math.pi * i / n), (s if i % 2 == 0 else s * inner) * math.cos(math.pi * i / n)) for i in range(2 * n)]
PIG = [(-.9, .2), (-.75, -.15), (-.70, -.6), (-.45, -.6), (-.40, -.25), (.25, -.25), (.30, -.6), (.55, -.6), (.58, -.15), (.80, -.05), (1.0, .02), (1.0, .28), (.80, .32), (.72, .62), (.50, .42), (0, .55), (-.6, .5)]
DOUGH, BAKED = '#b5682c', '#8c4c22'

def gingerbread(k, w, d):
    """Big iced hearts on ribbons, a tray with stars and pigs, candy canes, and a gingerbread house."""
    y = -d / 2 + .10; top = 1.0; q = random.Random(3)
    for i, (x, s) in enumerate(((-.80, .19), (-.28, .24), (.28, .22), (.80, .19))):
        z = 1.62 - (.04 if i % 2 else 0)
        with k.at(x, -d / 2 - .24, z, rz=q.uniform(-10, 10)): k.slab(heart(s), .05, col=DOUGH, b=0, m='plain'); k.tube([(a, -.03, b) for a, b in heart(s * .84, 6)], .020, col='white', n=3, closed=True, round=False, m='plain'); k.slab(star(s * .42, 6, .4), .02, (0, -.045, s * .06), col='white', b=0, m='plain'); pole(k, [(0, 0, s * .5), (0, 0, 2.26 - z)], .014, RED, 'cloth')
    with k.at(-.56, y + .06, top, rz=14):                # the house
        k.slab([(-.22, 0), (.22, 0), (.22, .24), (0, .48), (-.22, .24)], .32, col=DOUGH, b=0, m='plain'); [block(k, .38, .44, .045, (s * .135, 0, .38), (0, s * 47.5, 0), BAKED, 'plain', hide='', mid=True) for s in (1, -1)]; k.tube([(-.28, -.23, .235), (0, -.23, .54), (.28, -.23, .235)], .032, col='white', n=5, round=False, m='snow'); block(k, .12, .03, .19, (0, -.165, 0), col=BAKED, m='plain', hide='b'); [block(k, .08, .03, .09, (s * .125, -.165, .12), col='lamp', m='led', hide='b', glow=.9) for s in (1, -1)]
    block(k, .92, .44, .03, (.26, y, top), col='#8fa0ad', m='metal', hide='bu')
    for i in range(10): x, yy = -.10 + (i % 5) * .18, y - .11 + (i // 5) * .21; k.slab(star(.078) if i % 3 == 0 else heart(.070, 5) if i % 3 == 1 else [(a * .092, b * .092) for a, b in PIG], .035, (x, yy, top + .05), (-90, 0, q.uniform(-30, 30)), (DOUGH, '#c67a38')[i % 2], b=0, m='plain')
    for i in range(3): x = .84 + (i - 1) * .09; k.tube([(x, y + .1, top), (x, y + .1, top + .30), (x + .03, y + .1, top + .37), (x + .10, y + .1, top + .37), (x + .12, y + .1, top + .30)], .022, col=(RED, 'white', RED)[i], n=5, round=False, m='plain')
    for i in range(6): x = -.82 + i * .33; k.slab(star(.12, 5, .5) if i % 2 else heart(.125), .05, (x, d / 2 - .16, 1.62), (-12, 0, 0), DOUGH, b=0, m='plain')


# ---------- the big spruce ----------
def bough(k, seed, snowy=True):
    """One branch of a spruce, one meter long along +x: two slopes like a little roof, ragged at the edge, with snow along its back."""
    q = random.Random(seed); X, Z, B = (0, .36, .72, 1.04), (.05, .08, -.01, -.20), (.15, .30, .25, 0); E = {s: [(x - .04 + q.uniform(-.05, .05), s * b * q.uniform(.85, 1.15), z - .06 - .42 * b) for x, z, b in zip(X, Z, B)] for s in (1, -1)}; R = [(x, 0, z) for x, z in zip(X, Z)]; tip = R[3]
    faces(k, [g for s in (1, -1) for f in ([R[0], E[s][0], E[s][1], R[1]], [R[1], E[s][1], E[s][2], R[2]], [R[2], E[s][2], tip]) for g in both(f)], '#2f6343', 'leaf')
    if not snowy: return
    m = 4; V = [(x, s * b * f, z - .42 * b * abs(s) * f + h) for x, z, b, g in ((.26, .078, .20, .5), (.44, .075, .30, 1), (.72, 0, .25, .9), (.96, -.14, .08, .35)) for s, f, h in ((-1, .74, .0), (-1, .52, .075 * g), (0, 0, .11 * g), (1, .52, .075 * g), (1, .74, .0))]
    k.mesh(V, [(i * 5 + j, (i + 1) * 5 + j, (i + 1) * 5 + j + 1, i * 5 + j + 1) for i in range(m - 1) for j in range(4)], col='snow', m='snow', keep=True, smooth=80)

def spruce(k, x, y, high=7., r=1.62):
    """The town's Christmas tree: warm lights, red and gold balls, straw stars."""
    q = random.Random(2); T, tones, tips = [[] for _ in range(5)], [[] for _ in range(5)], []; z, layer = .72, 0
    with k.at(x, y, ground(x, y) - .05, 20):
        k.cyl(.15, 1.4, col='bark', n=6, b=0, m='wood'); k.cyl(r * .60, high * .84, (0, 0, .62), col='#1d3f30', r2=.03, n=9, b=0, m='leaf', smooth=180)
        while z < high - .35:
            t = (z - .72) / (high - .72); R = r * (1 - t) ** .86 + .10; n = max(5, round(math.tau * R / .78) + layer % 2)
            for i in range(n):
                a = math.tau * (i + .5 * (layer % 2)) / n + q.uniform(-.10, .10); L = R * q.uniform(.90, 1.08); j = q.randrange(5); M = np.array(Matrix.Translation((0, 0, z + .10 * R)) @ Euler((0, math.radians(12 - 26 * t + q.uniform(-5, 5)), a)).to_matrix().to_4x4() @ Matrix.Diagonal((L, min(L * 1.2, .95), min(L, .9), 1))); T[j].append(M); tones[j].append(q.uniform(.80, 1.20)); tips.append(((M @ np.array((.98, 0, -.12, 1)))[:3], a)); tips.append(((M @ np.array((.70, .24 * q.choice((-1, 1)), -.10, 1)))[:3], a))
            z += .24 + .34 * R; layer += 1
        for j in range(5): stamp(k, capture(k, lambda j=j: bough(k, j)), T[j], tones[j])
        k.cyl(.16, .75, (0, 0, high - .62), col='#2f6343', r2=.02, n=6, b=0, m='leaf'); q.shuffle(tips); sparks(k, [tuple(p * (1.03, 1.03, 1) + (0, 0, .05)) for p, _ in tips[:120]], .055)
        ball = capture(k, lambda: k.ball(.115, n=1, col='white', m='metal', gloss=.7)); stamp(k, ball, [turned(p - (0, 0, .13)) for p, _ in tips[120:150]], [tuple(lin((RED, GOLD, RED, '#e8e2f0')[i % 4])) for i in range(len(tips[120:150]))]); straw = capture(k, lambda: k.slab(star(.19, 8, .34), .03, col='#f0cd7c', m='wood', b=0)); stamp(k, straw, [turned(p * (1.04, 1.04, 1) - (0, 0, .06), rot=(0, 0, math.degrees(a) + 90)) for p, a in tips[150:164]])
        paper_star(k, .46, (0, 0, high + .36), '#ffd27a', 1, 5, .45); k.spot('star', 0, 0, high + .36); k.lamp(0, 0, high + .36, 7, 'candle', 1., .25, 1.4)
        for a, zz, p in ((-110, 1.3, .95), (-20, 2.2, .85), (100, 1.9, .8), (-150, 3.6, .75), (10, 4.9, .6)): b = math.radians(a - 20); R = r * (1 - (zz - .62) / (high - .62)) + .34; k.lamp(R * math.cos(b), R * math.sin(b), zz, 6, 'lamp', p, .1, .5)
        cap(k, 3.0, 2.8, .34, (0, 0, -.02), round=True)
        for px, py, w, h, c, rib, a in ((-.98, -.80, .46, .34, RED, GOLD, 15), (-.38, -1.22, .36, .26, CREAM, RED, -22), (-1.32, -.12, .34, .40, '#2f6b46', CREAM, 40), (-.52, -.78, .30, .56, 'mustard', CREAM, 5)):                     # presents at its foot
            with k.at(px, py, .22, a): block(k, w, w * .8, h, col=c, m='cloth'); block(k, .08, w * .8 + .03, h + .015, col=rib, m='cloth'); block(k, w + .03, .08, h + .015, col=rib, m='cloth'); [k.slab([(0, 0), (s * .14, .10), (s * .15, -.01)], .06, (0, 0, h + .01), col=rib, m='cloth', b=0) for s in (1, -1)]
        k.solid(0, 0, 1.1, h=6)


# ---------- the reindeer's corner, the toy sleigh, the fire ----------
def pole_fence(k, P, high=1.0, seed=0):
    """A riukuaita: split poles laid slanting between pairs of stakes, as fences were built in Finland for centuries."""
    q = random.Random(seed); wood = ('#a58d78', '#8d7666', '#b9a28a')
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; at = lambda s, o, z: (x0 + ux * s - uy * o, y0 + uy * s + ux * o, z); n = max(1, round(L / 1.3)); g = lambda s: ground(*k.point(*at(s, 0, 0))[:2]) - k.point(0, 0, 0)[2]
        for i in range(n + 1): s = L * i / n; [pole(k, [at(s, o, g(s) - .2), at(s, o * .8, g(s) + high + q.uniform(.06, .24))], .042, wood[1], 'wood') for o in (.075, -.075)]
        run, rise = 1.9, high - .14; m = round((L + run * .5) / .36)
        for i in range(m):
            s = -run * .5 + i * .36; a, b = max(s, -.12), min(s + run, L + .12)
            if b - a > .4: pole(k, [at(a, 0, g(a) + .10 + rise * (a - s) / run), at(b, 0, g(b) + .10 + rise * (b - s) / run)], .045, wood[i % 3], 'wood')

def reindeer_corner(k):
    """A small fenced place for the reindeer Petteri, who has a better known name in English: hay, water from the old pump, a lantern."""
    x, y = -28.70, -20.95; hay = ('#e0b04c', '#cf9a3c', '#ecc566')
    with k.at(x, y, ground(x, y), 37):                 # +x points along the street, -y away from it
        pole_fence(k, [(-1.30, -.86), (1.45, -.86), (1.55, .30)], seed=4); k.spot('reindeer', -.25, .12, 0, 98)
        for i, (bx, by, bz, a) in enumerate(((1.02, -.42, 0, 8), (.98, .20, .02, -14), (1.0, -.12, .44, 40))): block(k, .78, .50, .44, (bx, by, bz), (0, 0, a), hay[i], 'leaf', top=(.94, .90))
        k.lathe([(.44, 0), (.36, .16), (.16, .27), (0, .30)], (.26, -.38, -.03), col=hay[0], n=9, m='leaf', smooth=60); sign(k, 'PETTERI', .23, 1.30, .32, (-.30, -.70, .56), '#7c3a22', CREAM, 180); candle_lamp(k, (1.44, -.88, 1.10), 1.3, 6, 1.); k.solid(.1, -.86, 2.8, .16, h=1); k.solid(1.30, -.2, .5, 1.1, h=1)
    pump(k, -27.42, -22.28, 215)

def pump(k, x, y, rz):
    """The old cast iron town pump with its granite trough, frozen over."""
    c = '#1f6a5a'
    with k.at(x, y, ground(x, y), rz):
        k.lathe([(.22, -.1), (.22, .10), (.13, .18), (.115, .86), (.17, .92), (.17, 1.0), (.115, 1.06), (.115, 1.24), (.16, 1.30), (.12, 1.42), (.04, 1.52), (0, 1.62)], col=c, n=8, m='metal', gloss=.35); k.tube([(0, -.10, .84), (0, -.32, .87), (0, -.38, .74)], .05, col=c, n=5, m='metal', round=False); k.tube([(.10, 0, 1.16), (.32, 0, 1.30), (.52, 0, .96), (.56, 0, .62)], .032, col=c, n=5, round=False, m='metal'); cap(k, .34, .34, .11, (0, 0, 1.46), round=True)
        for s in (1, -1): block(k, 1.10, .11, .46, (0, -.52 + s * .24, -.06), col='#b5a498', m='stone'); block(k, .11, .40, .46, (s * .50, -.52, -.06), col='#b5a498', m='stone'); mantle(k, [(-.52, -.52 + s * .24, .39), (.52, -.52 + s * .24, .39)], .14, .09, s)
        faces(k, [[(-.46, -.72, .32), (.46, -.72, .32), (.46, -.32, .32), (-.46, -.32, .32)]], 'ice', 'ice'); k.solid(0, -.25, 1.0, .9, h=1)

def rocking_horse(k, at, s=1., rz=0, col='#ead6b0', dots='#3f7fa6', bow=RED):
    with k.at(*at, rz=rz, k=s):
        for y in (.10, -.10): k.tube([(-.30, y, .09), (-.12, y, .02), (.12, y, .02), (.30, y, .09)], .026, col=bow, m='wood', n=4, round=False)
        k.slab([(-.20, .20), (-.18, .05), (-.11, .05), (-.09, .17), (.08, .17), (.09, .05), (.16, .05), (.18, .22), (.21, .32), (.28, .30), (.31, .36), (.21, .46), (.12, .44), (.08, .31), (-.14, .31), (-.22, .26)], .11, col=col, m='wood', b=0); block(k, .16, .15, .05, (-.02, 0, .28), col=bow, m='cloth'); k.slab([(.09, .34), (.12, .46), (.20, .49), (.15, .42), (.11, .30)], .05, col=dots, m='cloth', b=0); k.tube([(-.20, 0, .27), (-.30, 0, .22), (-.31, 0, .10)], .028, col=dots, m='cloth', n=4, round=False)

def toy_sleigh(k):
    """A big old church sleigh, painted red, that the toy maker uses as a shop."""
    x, y = -26.38, -18.72; paint = '#a8281f'
    with k.at(x, y, min(ground(x - .8, y - .6), ground(x + .7, y + .6), ground(x, y)) + .05, 218), k.at(ry=4.5):
        for s in (.44, -.44):
            k.tube([(-1.20, s, .07), (.80, s, .05), (1.12, s, .14), (1.32, s, .38), (1.28, s, .64), (1.08, s, .70)], .042, col='steel', m='metal', n=5, round=False); [pole(k, [(px, s, .06), (px + dx, s * .86, .44)], .035, paint, 'wood') for px, dx in ((-.80, .05), (-.05, 0), (.62, .06))]
            side = [(-.92, .40), (.72, .40), (.88, .54), (1.05, .82), (1.10, 1.14), (.88, 1.12), (.62, .86), (.30, .76), (-.30, .78), (-.66, .94), (-.88, 1.20), (-1.12, 1.14), (-1.04, .72)]; k.slab(side, .06, (0, s, 0), col=paint, m='wood', b=0); k.tube([(a, s, b + .01) for a, b in side[4:12]], .032, col=GOLD, m='metal', n=4, round=False)
        ends = lambda P: k.mesh([(a, sy * .42, b) for a, b in P for sy in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(P) - 1)], col=paint, m='wood', mods=[thicken(.04)]); ends([(.72, .42), (.88, .56), (1.03, .82), (1.08, 1.12)]); ends([(-.92, .42), (-1.02, .72), (-1.10, 1.12)])
        letters(k, 'LELUT', .30, (-.08, -.53, .585), '#f3c75a'); block(k, 1.7, .82, .10, (-.05, 0, .56), col=WARM, m='boards', hide='ufblr'); block(k, .50, .78, .30, (-.68, 0, .50), col=WARM, m='wood', hide='ulr'); k.lathe([(.36, 0), (.42, .22), (.30, .52), (.14, .62), (.20, .74)], (.58, .02, .56), (0, 8, 0), '#c99a5e', n=9, m='cloth', smooth=60)
        rocking_horse(k, (-.70, -.10, .80), 1.35, 8); rocking_horse(k, (.02, .20, .64), 1.0, -20, RED, CREAM, '#2f6b46'); k.cyl(.17, .22, (.20, -.24, .66), (14, 0, 0), RED, n=10, b=0, m='wood'); [k.cyl(.18, .045, (.20, -.24 - o * .053, .66 + o * .21), (14, 0, 0), CREAM, n=10, b=0, m='wood') for o in (0, .86)]
        for i, c in enumerate(('#3f7fa6', 'mustard', RED, '#2f6b46', CREAM)): block(k, .15, .15, .15, (-.34 + (i % 3) * .165 + (.08 if i > 2 else 0), -.30, .66 + (.15 if i > 2 else 0)), (0, 0, i * 23 % 30 - 12), c, 'wood')
        for py, a, c in ((.10, 9, '#8a5632'), (.30, -8, '#d9c3a0')):                                                        # hobby horses. Riding them over jumps is a real sport in Finland
            with k.at(.62, py, 1.10, rx=a, rz=190): pole(k, [(0, 0, -.3), (0, 0, .30)], .022, 'pine', 'wood'); k.slab([(-.09, .20), (.08, .20), (.10, .42), (.25, .36), (.32, .44), (.28, .55), (.08, .66), (.03, .76), (-.02, .66), (-.10, .56), (-.13, .36)], .12, col=c, m='cloth', b=0); k.slab([(-.09, .22), (-.18, .30), (-.20, .52), (-.07, .72), (.03, .74), (-.05, .60), (-.09, .42)], .07, col=CREAM if a > 0 else '#7a4a2c', m='cloth', b=0)
        candle_lamp(k, (-1.04, -.30, 1.19), 1.2, 6, 1., snow=True); cap(k, .26, .92, .12, (-1.10, .06, 1.13)); cap(k, .24, .92, .12, (1.08, 0, 1.13)); k.solid(0, 0, 2.2, 1., h=1.4)

def salmon_fire(k, x, y):
    """Loimulohi: salmon nailed to boards, slowly glowing red beside an open fire."""
    q = random.Random(8)
    with k.at(x, y, ground(x, y)):
        k.lathe([(0, .30), (.34, .30), (.54, .44), (.58, .44), (.38, .26), (0, .24)], col='iron', n=10, m='metal'); [pole(k, [(.30 * math.cos(a), .30 * math.sin(a), .30), (.48 * math.cos(a), .48 * math.sin(a), -.05)], .03) for a in (.4, 2.5, 4.6)]; k.lathe([(0, .36), (.40, .36)], col='ember', n=10, m='led', glow=.8)
        for i in range(5): a = i * 1.26; k.cyl(.065, .62, (.08 * math.cos(a), .08 * math.sin(a), .42 + i * .03), (78, 0, math.degrees(a)), ('bark', '#d8cdbd')[i % 2], m='wood', n=6, b=0, mid=True)
        for i in range(8): a = i * 2.4; r = .05 + .032 * i; h = .72 - .052 * i; k.lathe([(0, 0), (.10, .12), (.065, h * .55), (0, h)], (r * math.cos(a), r * math.sin(a), .42), (q.uniform(-10, 10), q.uniform(-10, 10), 0), ('lamp', 'orange', 'candle')[i % 3], n=5, m='led', glow=1, smooth=180)
        for i in range(4):                             # boards leaning in a half circle, open toward the street
            a = math.radians(30 + i * 40)
            with k.at(.82 * math.cos(a), .82 * math.sin(a), 0, math.degrees(a) - 90), k.at(rx=20): block(k, .36, .05, 1.05, col='#9a6a42', m='wood'); k.slab([(-.07, .10), (.07, .10), (.135, .38), (.125, .78), (.05, .95), (-.05, .95), (-.125, .78), (-.135, .38)], .06, (0, -.06, 0), col='#ef7a48', b=0, m='plain', gloss=.45)
        k.lamp(0, 0, .95, 9, 'candle', 2.4, .16, 1.1); k.spot('fire', 0, 0, .44); k.solid(0, .1, 1.4, h=.9)

def barrel_table(k, x, y, seed=0):
    """A barrel to stand around, with a lantern and somebody's mugs."""
    with k.at(x, y, ground(x, y) - .02, seed * 77): k.lathe([(.27, 0), (.335, .44), (.28, .90)], col='#a5693a', m='wood', n=10, smooth=60); [k.lathe([(r, zz - .035), (r + .02, zz - .03), (r + .02, zz + .03), (r, zz + .035)], col='iron', m='metal', n=10) for r, zz in ((.295, .16), (.295, .74))]; k.cyl(.42, .07, (0, 0, .90), col='#d39a5c', m='wood', n=12, b=0); cap(k, .40, .46, .10, (-.17, .14, .96), round=True); candle_lamp(k, (.14, .16, .97), 1.25, 5.5, .9, snow=False); mug(k, (.02, -.22, .97), 'white', 1.15, 200); mug(k, (.26, -.12, .97), RED, 1.15, 30); k.spot('steam', .02, -.22, 1.10); k.solid(0, 0, .72, h=.9)

def lamp_mast(k, x, y, high=5.25):
    """The street lamp where the river lane turns off. It carries the light strings over the square."""
    z = ground(x, y); c = '#27454c'
    with k.at(x, y, z): block(k, .48, .48, .42, (0, 0, -.12), (0, 0, 30), '#b5a498', 'stone'); k.lathe([(.14, .28), (.14, .44), (.08, .56), (.07, 1.3), (.10, 1.36), (.06, 1.44), (.05, high)], col=c, m='metal', n=6, gloss=.3); k.tube([(0, 0, 3.0), (-.12, -.18, 3.42), (-.32, -.48, 3.38)], .032, col=c, m='metal', n=4, round=False); candle_lamp(k, (-.32, -.48, 2.66), 1.9, 9, 1.5, 'lamp'); k.ball(.11, (0, 0, high + .06), col=GOLD, m='metal', n=1, gloss=.5); k.solid(0, 0, .3, h=4)
    return (x, y, z + high - .05)

def hand_cart(k, x, y, rz):
    """A two-wheeled cart with small spruces to take home."""
    with k.at(x, y, ground(x, y), rz), k.at(0, 0, .42, rx=9):
        block(k, .84, 1.30, .08, (0, 0, 0), col=WARM, m='boards', hide=''); [block(k, .06, 1.30, .26, (s * .42, 0, .06), col='#3f7fa6', m='wood', hide='') for s in (1, -1)]; block(k, .84, .06, .26, (0, .64, .06), col='#3f7fa6', m='wood', hide=''); [pole(k, [(s * .34, -.6, .04), (s * .30, -1.45, .22)], .032, WARM, 'wood') for s in (1, -1)]
        for s in (1, -1):
            with k.at(s * .52, .12, -.02): k.tube([(0, a, b) for a, b in circle(.38, n=12)], .036, col='#6b3b22', m='wood', n=4, closed=True, round=False); [pole(k, [(0, -.36 * math.cos(a), -.36 * math.sin(a)), (0, .36 * math.cos(a), .36 * math.sin(a))], .022, '#6b3b22', 'wood') for a in (.4, 1.45, 2.5)]
        for i, (px, r, l) in enumerate(((-.20, .27, 1.75), (.20, .24, 1.55), (0, .25, 1.65))): k.cyl(r, l, (px, .85, .28 + (.36 if i == 2 else 0)), (90, 0, 0), ('#2f6343', '#3a7450', '#2a5a3c')[i], r2=.03, n=7, b=0, m='leaf', smooth=180); [k.cyl(rr + .02, .06, (px, .85 - l * t, .28 + (.36 if i == 2 else 0)), (90, 0, 0), CREAM, r2=rr + .01, n=7, b=0, m='cloth') for t, rr in ((.22, r * .80), (.55, r * .50))]
        k.solid(0, 0, 1.1, 1.5, h=1)

def square(k):
    """Everything on the market square except the town hall itself."""
    gl = stall(k, -38.45, -25.35, 214, 'falu', 'GLÖGI', glogi, mast=1); stall(k, -36.25, -24.90, 216, '#24484a', 'LYHDYT', lights, '#1f6a64', tent=True); wo = stall(k, -34.12, -24.18, 220, '#3f7fa6', 'VILLA', wool, '#27457a', mast=-1); stall(k, -33.75, -26.55, 118, '#8a4a24', 'PIPARIT', gingerbread, '#d9912c', tent=True)
    spruce(k, -26.20, -23.50); reindeer_corner(k); toy_sleigh(k); salmon_fire(k, -33.13, -14.80); barrel_table(k, -37.43, -24.30, 1); barrel_table(k, -32.04, -14.57, 2); lamp = lamp_mast(k, -33.62, -15.79); hand_cart(k, -31.55, -25.05, 150)
    with k.at(*HALL): hall = k.point(-2.75, -2.95, 5.30)
    for a, b, sag in ((gl, lamp, .6), (lamp, hall, .6), (wo, lamp, .45), (wo, hall, .6), (gl, wo, .4)): light_string(k, a, b, sag)
    for x, y, r, h, s in ((-40.0, -24.35, .55, .45, 1), (-35.3, -26.7, .8, .6, 2), (-24.6, -24.7, .85, .65, 4), (-25.0, -16.75, .6, .45, 5)): heap(k, x, y, r, h, s)
    for x, y in ((-30.35, -21.62), (-25.50, -17.30), (-24.76, -16.42)): z = ground(x, y); k.lathe([(.18, -.1), (.17, .46), (.10, .56), (0, .58)], (x, y, z), col='#b5a498', m='stone', n=8); cap(k, .34, .34, .12, (x, y, z + .52), round=True); k.solid(x, y, .34, h=.6)
    kick_sled(k, (-24.72, -19.05, ground(-24.72, -19.05) + .02), 96); shovel(k, (-24.42, -22.35, ground(-24.42, -22.35) + .15), -84)


if __name__ == '__main__': k = Kit('market'); town_hall(k); square(k); peel(k, ground); k.save()
