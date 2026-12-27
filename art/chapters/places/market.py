"""Chapter III, the first dollar: a street that grows while one drives through it. A school, a backpack as large as a kiosk, a small shop, a depot with a counter, and a trophy case with one empty place.

One line runs through the picture of the stop: the door in the gable, the red slide, the bare lane, the trunk of the Defender. Nothing has been sold until it stands there. One white parcel comes down, alone. Only then does the street wake up.
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from blocks import YOU
from place import *
import parts as P
K = Place('market'); cos, sin, rad = math.cos, math.sin, math.radians; q = random.Random(5)
RED, CARD, WAKE = '#d8321f', ('#c08a52', '#a87340', '#d3a468'), 2.65                      # seconds after the car stands: the first parcel lies in the trunk, everything else begins

CELLS = {'1': '.X./.X./.X./.X./.X.', '2': 'XXX/..X/XXX/X../XXX', '5': 'XXX/X../XXX/..X/XXX', '9': 'XXX/X.X/XXX/..X/XXX', '$': '.X./XXX/X../XXX/..X/XXX/.X.'}
def blocks(c, x, y, z, h, d, col, glow=0):
    """One digit out of squares, as one piece: letters of the font lose corners in the export, a 9 became an 8. x, z: its middle, h: its height."""
    G = CELLS[c].split('/'); n = len(G); u = h / n; w = u * 1.12; V, F, at = [], [], {}
    def v(i, j, b):
        if (i, j, b) not in at: at[i, j, b] = len(V); V.append((x + (i - 1.5) * w, y - (0 if b else d), z + h / 2 - j * u))
        return at[i, j, b]
    on_ = lambda i, j: 0 <= j < n and 0 <= i < 3 and G[j][i] == 'X'
    for j in range(n):
        for i in range(3):
            if not on_(i, j): continue
            F.append((v(i, j + 1, 0), v(i + 1, j + 1, 0), v(i + 1, j, 0), v(i, j, 0)))
            for a, b, e, f in ((i - 1, j, (i, j), (i, j + 1)), (i + 1, j, (i + 1, j + 1), (i + 1, j)), (i, j - 1, (i + 1, j), (i, j)), (i, j + 1, (i, j + 1), (i + 1, j + 1))):
                if not on_(a, b): F.append((v(*e, 0), v(*f, 0), v(*f, 1), v(*e, 1)))
    K.mesh(V, F, col=col, glow=glow, smooth=1, keep=True)

# ---------- the first shop at fifteen: the house of the model on the first island, without its yard ----------
SX, SY, STURN = 49.5, 118.5, -31                                                         # origin and turn of its yard on the new map
K.bring('shop', at=(SX, SY), turn=STURN - 37, skip=('drone', 'rotor', 'slider', 'rider', 'cat')); K.meta['panels'] = []
def yard(p): d = np.asarray(p, 'f8')[..., :2] - (SX, SY); a = rad(STURN); return d[..., 0] * cos(a) + d[..., 1] * sin(a), -d[..., 0] * sin(a) + d[..., 1] * cos(a)
def house(p):
    """Only what belongs to the house: walls, roof, awning, shop window. x to the right, y to the back, seen from its front."""
    x, y = yard(p); z = np.asarray(p, 'f8')[..., 2] - 6; body = (x > -.35) & (x < 6.15) & (y > -.12) & (y < 6.4); awn = (x > .15) & (x < 3.8) & (y > -.95) & (y <= -.12) & (z > 1.95) & (z < 3.3)
    return (body & ~((x > 3.3) & (y < .36) & (z > 1.5) & (z < 3.9)) & ~((x > 5.72) & (z < 3.0))) | awn
st = K.nodes['static']; keep = np.repeat(house(st.P[-1].reshape(-1, 3, 3).mean(1)), 3)
for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): getattr(st, key)[-1] = getattr(st, key)[-1][keep]
for n in [n for n in K.nodes if n.startswith('shop_')]: del K.nodes[n]
for key in ('lamps', 'windows', 'spots', 'solids', 'floors'): K.meta[key] = [l for l in K.meta[key] if l.get('node', 'static') == 'static' and (house(np.array(l['at'])) or (key == 'lamps' and yard(l['at'])[1] > -.8 and yard(l['at'])[0] < 6))]
K.meta['solids'] = []; K.meta['spots'] = [s for s in K.meta['spots'] if s['id'].startswith('smoke')]
with K.at(SX, SY, 6, rz=STURN):
    K.solid(2.9, 3.0, 5.6, 5.4)
    K.box(1.74, .1, .86, at=(2.9, .30, 4.56), col='char', b=0); K.box(1.5, .06, .64, at=(2.9, .24, 4.67), col='graph', b=0)                 # under the ridge hangs a frame. It is empty: nothing has been sold
    with K.part('dollar', 2.9, .19, 4.99):
        K.box(1.5, .05, .64, at=(0, 0, -.32), col='#f7edc9', b=0, glow=.35, m='led'); blocks('$', -.24, -.02, 0, .56, .07, '#256b40'); blocks('1', .2, -.02, 0, .44, .07, '#256b40'); K.lamp(0, -.8, .1, r=4, p=.7)
K.act('dollar', 'keys', when='ring', wait=WAKE - .05, keys=[dict(t=0, show=0, light=0), dict(t=.05, show=1, light=1)])

# ---------- the slide: from the door in the gable straight toward the road. Red, wide, empty ----------
TOP, FOOT = np.array((53.12, 116.75, 9.12)), np.array((53.42, 111.2, 6.42)); run = math.hypot(*(FOOT - TOP)[:2]); drop = TOP[2] - FOOT[2]; ANG = math.degrees(math.atan2(drop, run)); LONG = math.hypot(run, drop); HEAD = facing(*TOP[:2], *FOOT[:2])
with K.at(*TOP, rz=HEAD):
    K.box(1.3, 1.1, .12, at=(0, .5, -.12), col=RED, b=0)
    with K.at(rx=ANG):
        K.box(1.3, LONG, .12, at=(0, -LONG / 2, -.12), col=RED, gloss=.4, b=0)
        for s in (-1, 1): K.box(.1, LONG + .1, .34, at=(s * .68, -LONG / 2, -.14), col='#f4e3c4', gloss=.3, b=0)
    K.box(1.3, .9, .12, at=(0, -run - .4, -drop - .12), col=RED, b=0)
    for s in (-1, 1): K.box(.1, .9, .3, at=(s * .68, -run - .4, -drop - .14), col='#f4e3c4', b=0)
    for t in (.36, .78):
        for s in (-1, 1): K.box(.1, .1, drop * (1 - t) + .3, at=(s * .6, -run * t, -drop - .42), col='white', b=0)
K.soil('sand', 53.6, 114.0, w=9.6, d=6.4, rz=-10, soft=1.6); K.soil('sand', 53.6, 110.2, r=1.9, soft=1.3)          # light ground, from the shop to the road
K.spot('door', 53.0, 117.0, 9.6); K.spot('slide', *((TOP + FOOT) / 2)); K.spot('foot', 53.6, 109.3, 6.4)

# ---------- what comes after the first one ----------
def carton(w, d, h, x, y, z, turn, c):
    with K.at(x, y, z, rz=turn): K.box(w, d, h, col=c, b=0); K.box(.13, d + .02, h + .015, col='#e8d6b0', b=0)
def pile(name, x, y, layers, t):
    with K.part(name, x, y, 6.04):
        n = 0
        for spots in layers:
            for a, b, z, w, h in spots: carton(w, w * .86, h, a, b, z, q.uniform(-14, 14), CARD[n % 3]); n += 1
    K.act(name, 'keys', when='ring', wait=WAKE + t, keys=[dict(t=0, k=.02, show=0), dict(t=.04, k=.3, show=1), dict(t=.35, k=1.06), dict(t=.5, k=1)])
def rows(nx, ny, z, w, h, dx=0): return [((i - (nx - 1) / 2) * (w + .06) + dx, (j - (ny - 1) / 2) * w * .94, z, w, h * q.uniform(.86, 1.0) if z else h) for i in range(nx) for j in range(ny)]
pile('heap0', 57.0, 113.5, (rows(4, 3, 0, .92, .78),), .1); pile('heap1', 57.0, 113.6, (rows(3, 2, .78, .9, .74), rows(2, 1, 1.5, .84, .7, .2)), .65); pile('heap2', 49.9, 113.6, (rows(3, 2, 0, .8, .66), rows(2, 1, .66, .74, .6)), .95)
GAP = 1.9; way_ = np.array((FOOT - TOP) / np.linalg.norm(FOOT - TOP)) * GAP
with K.part('stream', *TOP):                                                              # brown ones, one after the other, all the time from then on
    with K.part('flow', 0, 0, 0):
        for i in range(3):
            a = way_ * (i + .1)
            with K.at(*a, rz=HEAD, rx=ANG): K.box(.76, .68, .6, col=CARD[i], b=0); K.box(.12, .7, .615, col='#e8d6b0', b=0)
K.act('stream', 'keys', when='ring', wait=WAKE, keys=[dict(t=0, show=0), dict(t=.15, show=1)]); K.act('flow', 'keys', loop=.6, keys=[dict(t=0, at=(0, 0, 0)), dict(t=.6, at=tuple(float(v) for v in way_))])

# ---------- the first parcel, and it is for whoever is in the car ----------
on = lambda t, up=.0: tuple(float(v) for v in TOP + (FOOT - TOP) * t + np.array((0, 0, up)))
W0 = on(0); way = [(0, 0, W0, 0), (.45, 0, W0, 0), (.5, 1, W0, 0), (1.25, 1, W0, 0), (1.32, 1, on(.05), ANG), (1.95, 1, on(.97), ANG), (2.0, 1, (53.44, 110.6, 6.46), 0), (2.2, 1, (53.6, 109.3, 6.1), 0), (2.42, 1, (53.8, 108.1, 8.2), 0), (WAKE, 1, (54.2, 106.8, 7.3), 0), (WAKE + .06, 0, (54.2, 106.8, 7.3), 0)]
with K.part('first', *W0):
    K.box(.98, .9, .86, col='#fffdf8', b=.03, seg=1); K.box(.16, .92, .88, at=(0, 0, -.005), col='orange', b=0)
K.act('first', 'keys', when='ring', keys=[dict(t=t, show=s, at=tuple(a - b for a, b in zip(p, W0)), rx=r) for t, s, p, r in way])

# ---------- school: yellow walls, a red roof, a bell ----------
with K.on(31.0, 117.6, rz=4):
    w, d, e, rise = 11.6, 5.0, 2.9, 2.1; WALL = '#e8bd62'
    K.box(w, d, e + .8, at=(0, 0, -.8), col=WALL, m='plaster', b=0)
    for s in (-1, 1): K.mesh([(s * w / 2, -d / 2, e), (s * w / 2, d / 2, e), (s * w / 2, 0, e + rise)], [(0, 1, 2) if s > 0 else (0, 2, 1)], col=WALL, m='plaster')
    for s in (0, 180):
        with K.at(0, 0, e + rise, rz=s):
            with K.at(rx=math.degrees(math.atan2(rise, d / 2))): K.box(w + .7, math.hypot(rise, d / 2) + .5, .16, at=(0, -(math.hypot(rise, d / 2) + .5) / 2, 0), col='#a8452f', m='shingle', b=0)
    K.box(1.7, 1.7, 1.7, at=(2.9, 0, e + rise - .75), col='white', m='plaster', b=0); K.lathe([(1.35, 0), (0, 1.35)], at=(2.9, 0, e + rise + .95), rot=(0, 0, 45), col='#a8452f', n=4)
    K.cyl(.56, .1, at=(2.9, -.9, e + rise + .15), rot=(90, 0, 0), col='graph', n=20, b=0); K.cyl(.48, .12, at=(2.9, -.9, e + rise + .15), rot=(90, 0, 0), col='paper', n=20, b=0)
    for name, long, turn in (('minutes', .38, 0), ('hours', .27, 70)):
        with K.part(name, 2.9, -1.05 - .02 * (long < .3), e + rise + .15): K.box(.07, .03, long, rot=(0, turn, 0), col='char', b=0)
        K.act(name, 'free')
    K.spot('school', 2.9, -1.0, e + rise + .2)
    for i in range(4): P.window(K, -4.6 + i * 1.75, .95, 1.2, 1.45, 2, 1, y=-d / 2, frame='white', room='office', lit=.9, sill=False)
    for s in (-1, 1): K.box(.8, .08, 2.2, at=(2.9 + s * .42, -d / 2 - .03, 0), col='teal', b=0)
    K.box(2.2, 1.2, .14, at=(2.9, -d / 2 - .55, 2.4), col='white', b=0); K.solid(0, 0, w, d)
    for i in range(7): K.box(.46, .46, .05, at=(-4.4 + i * .54, -4.4 + (.27 if i in (2, 5) else 0), .0), col='paper', b=0); i in (2, 5) and K.box(.46, .46, .05, at=(-4.4 + i * .54, -4.95, .0), col='paper', b=0)
with K.on(30.6, 111.0, rz=14):                                                            # swings
    K.spot('swings', 0, 0, 2.3)
    for s in (-1, 1): K.tube([(s * 1.7, -.8, 0), (s * 1.7, 0, 2.5), (s * 1.7, .8, 0)], .06, col='blue', n=6, round=False)
    K.tube([(-1.62, 0, 2.5), (1.62, 0, 2.5)], .06, col='blue', n=6); K.solid(-1.7, 0, .5); K.solid(1.7, 0, .5)
    with K.part('swing', 0, 0, 2.5):
        for a in (-.75, .75):
            for g in (-.22, .22): K.tube([(a + g, 0, 0), (a + g, 0, -1.95)], .014, col='graph', n=4)
            K.box(.52, .28, .07, at=(a, 0, -2.0), col='char', b=0)
K.act('swing', 'swing', axis=(1, 0, 0), by=22, seconds=2.6)
def low_wall(a, b, side, h=.55, col='stone2'):
    n = max(2, round((b - a) / 1.5)); V = []
    for i in range(n + 1):
        s = a + (b - a) * i / n; z = road_at(s)[2]
        for o, up in ((-.16, -.5), (-.16, h), (.16, h), (.16, -.5)): x, y, _, _ = road_at(s, side + o); V.append((x, y, z + up))
    K.mesh(V, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(n) for j in range(4)] + [(0, 1, 2, 3), (n * 4, n * 4 + 3, n * 4 + 2, n * 4 + 1)], col=col, m='brick', smooth=20)
low_wall(211, 221, -4.7, .5)
for s in (212.5, 216, 219.5):
    with K.along(s, -4.7): K.solid(0, 0, .5, 3.6, 1)

# ---------- the first business: a backpack ----------
BX, BY = 39.4, 109.0
def bag(x, y, z, c, r=0):
    with K.at(x, y, z, r): K.box(.17, .07, .24, col=c, b=.02, seg=1)
SWEETS = ('red', 'mustard', 'leaf', 'orange', 'rose', 'sky')
with K.on(BX, BY, rz=facing(BX, BY, 28, 99.5), k=1.14):
    K.solid(0, -.1, 3.5, 2.4)
    Y_, N_ = 'red', '#8d251d'
    with K.at(0, 0, -.05):
        K.slab([(-1.35, 0), (1.35, 0), (1.42, .9), (1.4, 2.1)] + [(1.4 * cos(a), 2.1 + 1.35 * sin(a)) for a in np.linspace(.12, math.pi - .12, 11)] + [(-1.4, 2.1), (-1.42, .9)], 1.6, col=Y_, m='cloth', b=.24, seg=2); K.tube([(-1.24, -.8, .7), (-1.22, -.8, 2.1), (-.92, -.82, 2.9), (0, -.82, 3.24), (.92, -.82, 2.9), (1.22, -.8, 2.1), (1.24, -.8, .7)], .05, col='char', n=6)
        K.tube([(-.46, .1, 3.3), (-.42, .1, 3.85), (.42, .1, 3.85), (.46, .1, 3.3)], .1, col=N_, n=8)
        for s in (-1, 1): K.tube([(s * .7, .74, 2.9), (s * .95, 1.15, 2.2), (s * .95, 1.05, 1.0), (s * .8, .72, .35)], .13, col=N_, n=8)
        for s in (-1, 1): K.box(.45, 1.0, 1.25, at=(s * 1.45, 0, .15), col=Y_, m='cloth', b=.16, seg=2)
        K.cyl(.24, .8, at=(1.45, -.05, 1.1), col='sky', n=12, b=.05); K.cyl(.12, .2, at=(1.45, -.05, 1.9), col='white', n=10, b=0); K.box(1.9, .16, 1.02, at=(0, -.76, 1.56), col='char', b=.06); K.box(1.7, .1, .86, at=(0, -.77, 1.64), col='lamp', b=.03, glow=.7, m='led')
        for i in range(12): bag(-.7 + (i % 6) * .28, -.86, 1.62 + (i // 6) * .42, SWEETS[(i * 5 + i // 6) % 6])
        K.box(2.3, .95, 1.35, at=(0, -.95, .1), col=Y_, m='cloth', b=.2, seg=3); K.box(2.4, 1.02, .1, at=(0, -.98, 1.42), col='pine', m='wood', b=.02)
        K.box(.7, .03, .4, at=(0, -1.44, .62), col=N_, b=.02); K.box(.1, .06, .2, at=(0, -1.47, .42), col='silver', b=0)
        for i, x in enumerate((-.85, -.4, .75)):
            K.cyl(.17, .36, at=(x, -1.12, 1.52), col=SWEETS[i], n=12, b=.02); K.cyl(.14, .07, at=(x, -1.12, 1.88), col='white', n=12, b=0)
        with K.part('flap', 0, -.68, 2.62):
            K.box(2.0, .08, 1.12, at=(0, -.05, -1.1), col=N_, m='cloth', b=.03); K.box(.12, .05, .18, at=(0, -.1, -1.2), col='silver', b=0)
        K.lamp(0, -1.2, 2.4, r=6, p=1)
    K.spot('sweets', 0, -1.2, 2.0)
def kid(name, x, y, to, **looks):
    with K.at(x, y, float(ground(x, y)), facing(x, y, *to)), K.part(name): K.figure(0, 0, z=0, **looks)
    K.act(name, 'free')
kid('kid0', BX - 2.1, BY - 2.7, (BX, BY), k=.70, kid=.8, pose='gives', top='sweater', col='#2f8f86', legs='shorts', trousers='#8a6a4a', shoes='#c8503a', hair='curls', color='black', skin='brown', pack='#e8a53a')      # has counted the change twice
kid('kid1', BX - 3.4, BY - 2.9, (BX, BY), k=.63, kid=1, pose='leap', top='dress', col='#e2708a', legs='bare', trousers='#f3e7d6', shoes='#b8433a', hair='tail', color='blond', skin='fair', hip=(0, 0, .885), feet=((-.10, -.02, 0, -14, 0), (.11, .03, .02, 16, 14)))
x, y = BX - 2.75, BY - .85; K.figure(x, y, facing(x, y, BX - 3.2, BY - 5.5), pose='sells', wave='seller', **{**YOU, 'top': 'jacket', 'k': .95, 'kid': .12})      # the boy from the six cities, and his first shop
K.act('flap', 'keys', when=206, wait=.4, keys=[dict(t=0, rx=0), dict(t=.9, rx=-108), dict(t=1.2, rx=-98)])
with K.on(43.4, 109.6, rz=facing(43.4, 109.6, 33, 99), k=1.2):                               # vending machine
    K.solid(0, 0, 1.2, .9)
    K.box(1.15, .85, 2.15, col='falu', b=.05); K.box(.78, .04, 1.4, at=(-.1, -.42, .58), col='lamp', b=0, glow=.6, m='led')
    for r in range(4):
        K.box(.78, .16, .03, at=(-.1, -.49, .6 + r * .34), col='white', b=0)
        for i in range(4):
            x, z, c = -.37 + i * .18, .63 + r * .34, SWEETS[(i + 2 * r) % 6]
            if r == 2 and i in (1, 2):
                with K.part(f'sweet{i - 1}', x, -.51, z): K.box(.15, .07, .23, col=c, b=.02, seg=1)
                with K.part(f'coil{i - 1}', x, -.44, z + .11): K.tube([(.085 * cos(t), -.006 * t, .085 * sin(t)) for t in np.linspace(0, 6.28 * 3, 19)], .011, col='silver', n=3, round=False)
                K.act(f'sweet{i - 1}', 'free', reach=2); K.act(f'coil{i - 1}', 'free')
            else: bag(x, -.5, z, c)
    K.box(.16, .04, .5, at=(.42, -.43, 1.15), col='silver', b=0); K.box(.8, .05, .3, at=(-.08, -.43, .2), col='char', b=0); K.box(.84, .16, .05, at=(-.08, -.49, .17), col='silver', b=0); K.lamp(0, -.8, 1.4, r=4, p=.5); K.spot('vending', -.1, -.5, 1.2)

# ---------- two stands across the road, shut until somebody buys something ----------
GOODS = (('orange', 'mustard', 'leaf'), ('rose', 'sky', 'mint'), ('red', 'butter', 'teal'))
for n, s in enumerate((227.4, 231.0)):
    x, y, _, _ = road_at(s, 6.0); tx, ty, _, _ = road_at(s - 7, 0)
    with K.at(x, y, (7.0, 6.25)[n], rz=facing(x, y, tx, ty)):
        w = 3.0; K.solid(0, 0, w + .1, 2.4); K.box(w, 2.2, 2.6, at=(0, 0, -1.6), col='oak', m='boards', b=.02); K.box(w, .12, 1.7, at=(0, 1.04, 1.0), col='oak', m='boards', b=0)
        for a in (-1, 1): K.box(.12, 2.2, 1.7, at=(a * (w / 2 - .06), 0, 1.0), col='oak', m='boards', b=0)
        K.box(w + .5, 2.9, .16, at=(0, -.1, 2.7), col='teal', b=.02); K.box(w - .3, .05, 1.5, at=(0, .94, 1.1), col='lamp', b=0, glow=.45, m='led'); K.box(w + .1, .7, .07, at=(0, -1.2, 1.0), col='pine', m='wood', b=.01)
        for i in range(9):
            c = GOODS[n][i % 3]; bx = -1.15 + (i % 5) * .57; by = -1.15 if i < 5 else .1
            K.box(.5, .42, .2, at=(bx, by, 1.07 + (0 if i < 5 else .45)), col='pine', b=0)
            for j in range(4): K.ball(.12, at=(bx - .12 + .24 * (j % 2), by - .09 + .18 * (j // 2), 1.32 + (0 if i < 5 else .45)), col=c, n=1)
        with K.part(f'stand{n}', 0, -1.12, 2.68):
            m = 6
            for i in range(m): K.box((w + .02) / m, .06, 1.68, at=(-w / 2 + (i + .5) * w / m, 0, -1.68), col='white' if i % 2 else ('orange', 'teal', 'mustard')[n], m='cloth', b=0)
        K.lamp(0, -.4, 2.4, r=7, p=1)
    K.act(f'stand{n}', 'keys', when='ring', wait=WAKE + .1 + .25 * n, keys=[dict(t=0, rx=0), dict(t=.55, rx=-92), dict(t=.75, rx=-80)])
x, y, _, _ = road_at(224.8, 4.2); K.figure(x, y, facing(x, y, *road_at(227.4, 6)[:2]), k=.97, pose='sells', wave='wave', top='dress', col='#4f7fb0', legs='bare', trousers='#f0c9a8', shoes='#7a3f33', hair='bob', color='grey', skin='light', hat=('straw', '#ecd9a8', '#c8503a'), holds=[('bag', 1, dict(col='#f2ece1'))])      # carries home what she bought

# ---------- the depot ----------
DX, DF = 69.6, 116.4; DW, DH = 15.2, 4.7                                                  # middle, front, width, height
with K.on(DX, DF):
    LIGHT = '#efe6d2'; K.solid(0, 3.8, DW + .3, 7.8)
    K.box(DW, 6.2, DH + 1.5, at=(0, 4.4, -1.5), col=LIGHT, m='plaster', b=0); K.box(DW + .3, 7.9, .3, at=(0, 3.6, DH), col='slate', b=0); K.box(DW, 1.5, .7, at=(0, .75, DH - .7), col=LIGHT, m='plaster', b=0)
    for i, x in enumerate((-7.3, -2.55, 2.55, 7.3)): K.box(.6 if i in (0, 3) else 1.0, 1.4, DH, at=(x, .7, 0), col=LIGHT, m='plaster', b=0)
    K.box(DW, 1.6, .55, at=(0, .8, 0), col='concrete', m='stone', b=0)
    for i in range(3):
        x = (-4.95, 0, 4.95)[i]; K.window(x, .6, 4.0, 3.2, y=1.28, room='shop', lit=1)
        for j in range(8): carton(.86, .5, .74, x - 1.45 + (j % 4) * .95 + (.4 if j > 3 else 0), .8, .56 + (j // 4) * .76, q.uniform(-6, 6), CARD[j % 3])
        K.lamp(x, -.6, 3.6, r=7, p=1)
    with K.part('gates', 0, -.03, 3.95):
        for x in (-4.95, 0, 4.95):
            for r in range(3): K.box(3.95, .08, 1.1, at=(x, 0, -3.36 + r * 1.12), col=('teal', '#3f8583')[r % 2], m='metal', b=0)
    K.spot('gate', 0, -.6, 2.2)
    K.act('gates', 'keys', when='ring', wait=WAKE + .2, keys=[dict(t=0, rx=0), dict(t=.6, rx=-97), dict(t=.85, rx=-88)])
def van():
    K.box(1.95, 3.0, 2.05, at=(0, -.75, .42), col='white', b=.1); K.box(1.9, 1.45, 1.0, at=(0, 1.4, .42), col='white', b=.12); K.box(1.8, 1.5, .95, at=(0, .95, 1.35), col='glass', b=.05, top=(.9, .45), shift=(0, -.3)); K.box(1.98, 2.4, .22, at=(0, -.75, 1.1), col='orange', b=0)
    for s in (-1, 1):
        for w in (-1.45, 1.35): K.cyl(.37, .24, at=(s * .86, w, .37), rot=(0, 90, 0), col='rubber', n=14, b=.03, mid=True)
        K.box(.4, .05, .16, at=(s * .62, 2.12, .78), col='lamp', b=0, glow=.8, m='led')
for i, a in enumerate((0, 4.95)):                                                         # the left gate stays free, so that one sees into it from the ring
    x = DX + a; z = lambda a, b: round(max(ground(a, b), 3.2), 2); out = [(x, 113.6), (x, 112.9), (x + .5, 112.2), (x + 2.0, 111.8), (x + 4.5, 111.7)] + [(v, 111.7) for v in range(int(x + 7), 78, 3)] + [(79.6, 113.2), (79.7, 116), (79.5, 119), (78.6, 122.2)]
    with K.part(f'van{i}', x, 113.6, z(x, 113.6), rz=180): van()
    K.act(f'van{i}', 'path', points=[(a, b, z(a, b)) for a, b in out], seconds=5.2 - .7 * i, loop=False, when='ring', wait=WAKE + (1.5, .5)[i])

# ---------- the one counter: five wheels in a black box ----------
AP, HI = 2.0, 6.42; side = 2 * AP * math.tan(rad(18)); R_ = AP / cos(rad(18)); WHEEL = 1.26
def wheel(name, x, keys):
    with K.part(name, x, -2.42 + AP, HI):
        V, F = [], []
        for e in (-1, 1): V += [(e * (WHEEL / 2 - .03), -R_ * cos(rad(36 * i + 18)), -R_ * sin(rad(36 * i + 18))) for i in range(10)]
        F += [tuple(range(10)), tuple(range(10, 20))] + [(i, (i + 1) % 10, 10 + (i + 1) % 10, 10 + i) for i in range(10)]; K.mesh(V, F, col='black', smooth=10)
        for d in range(10):
            with K.at(rx=-36 * d): K.text(str(d), 1.56, d=0, at=(0, -AP - .04, 0), col='white', glow=1)
    K.act(name, 'keys', when='ring', keys=keys)
def plate(w, h, r, at, d, col, hole=None, **kw):
    """A front with round corners, w x h around `at`, and with a window in it."""
    K.slab([(x * (w / 2 - r) + r * cos(t), z * (h / 2 - r) + r * sin(t)) for x, z, t0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for t in (rad(t0 + v) for v in (0, 30, 60, 90))], d, at=at, col=col, b=0, mid=False, cut=[cutter('box', size=(hole[0], 4, hole[1]), at=(at[0] + hole[2], at[1], at[2] + hole[3]))] if hole else None, **kw)
with K.on(66.8, 120.8, rz=-52):
    W, D, H0, H1 = 9.4, 5.2, 4.98, 8.66; f = -D / 2; lo, hi = HI - .76, HI + .76; CASE, DARK = 'teal', 'black'; MID = (H0 + H1) / 2
    K.box(W - .3, D - .5, lo - H0, at=(0, .2, H0), col=CASE, b=0, m='metal'); K.box(W - .3, D - .5, H1 - .1 - hi, at=(0, .2, hi), col=CASE, b=0, m='metal'); K.box(W - .3, .3, hi - lo, at=(0, D / 2 - .2, lo), col=DARK, b=0)
    x0 = -4.15; first = 1.42; last = 8.3 - first - 5 * WHEEL - .34; wide = lambda x, w, c=DARK, y=.1, d=D - .5: K.box(w, d, hi - lo, at=(x, y, lo), col=c, b=0)
    wide(x0 + first / 2, first); wide(-x0 - last / 2, last); [wide(s * (W / 2 - .2), .1, CASE) for s in (-1, 1)]
    plate(W, H1 - H0, .5, (0, f, MID), .5, CASE, (8.3, hi - lo, 0, HI - MID), m='metal'); plate(8.66, hi - lo + .36, .16, (0, f - .1, HI), .16, 'cream', (8.3, hi - lo, 0, 0))
    K.text('$', 1.5, d=.2, at=(x0 + first * .5, f + .28, HI), col='white', glow=1)
    xs = [x0 + first + WHEEL * (i + .5) + (.34 if i > 1 else 0) for i in range(5)]
    K.box(.34, .3, hi - lo, at=(xs[1] + WHEEL / 2 + .17, f + .46, lo), col=DARK, b=0, m='sign'); K.text(',', 1.5, d=.2, at=(xs[1] + WHEEL / 2 + .17, f + .28, HI - .24), col='white', glow=1)
    at = lambda *v: [dict(t=t, rx=36 * n) for t, n in v]; T = (0, 1.25, 1.5, WAKE, 3.1, 3.7, 3.85, 4.25)
    for i, turns in enumerate(((0, 0, 0, 0, 0, 0, 0, 1), (0, 0, 0, 0, 2, 9, 9, 10), (0, 0, 0, 0, 4, 19, 19, 20), (0, 0, 0, 0, 18, 49, 49, 50), (0, 0, 1, 1, 30, 79, 79, 80))): wheel(f'wheel{i}', xs[i], at(*zip(T, turns)))
    with K.part('crank', W / 2 - .12, -.9, HI):                                                 # somebody has to turn it
        K.cyl(.52, .14, rot=(0, 90, 0), col='gold', n=20, b=0, m='metal'); K.box(.12, .2, 1.05, at=(.2, 0, 0), col='silver', b=0); K.cyl(.12, .62, at=(.24, 0, .95), rot=(0, 90, 0), col=RED, n=10, b=0)
    K.act('crank', 'keys', when='ring', keys=[dict(t=t, rx=-v) for t, v in ((0, 0), (1.25, 0), (1.5, 60), (WAKE, 60), (3.85, 1000), (4.25, 1080))])
    for s in (-1, 1): K.tube([(s * 2.9, f + .5, H1 - .1), (s * 2.9, f - .2, H1 + .42), (s * 2.9, f - .85, H1 + .3)], .05, col='graph', n=5); K.lathe([(0, .2), (.09, .19), (.3, 0), (0, .02)], at=(s * 2.9, f - .9, H1 + .1), col='cream', n=12); K.lamp(s * 2.9, f - .9, H1 + .08, r=6, p=.8)
    K.spot('counter', 0, f, HI)

# ---------- the trophy case ----------
CX, CY = 63.6, 101.6; GOLD = '#ffe39a'
def cup(k, s=1, col='gold'):
    k.box(.5 * s, .5 * s, .16 * s, col='walnut', b=.01); k.lathe([(0, .16 * s), (.17 * s, .16 * s), (.05 * s, .3 * s), (.05 * s, .44 * s), (.2 * s, .56 * s), (.29 * s, .8 * s), (.31 * s, 1.08 * s), (.27 * s, 1.08 * s), (.22 * s, .75 * s), (0, .62 * s)], col=col, m='metal', n=14, gloss=.8)
    for e in (-1, 1): k.tube([(e * .29 * s, 0, 1.0 * s), (e * .47 * s, 0, .95 * s), (e * .43 * s, 0, .74 * s), (e * .24 * s, 0, .66 * s)], .032 * s, col=col, n=6)
def digits(word, x):
    for i, c in enumerate(word): blocks(c, x + (i - .5) * .6, -.5, .87, .76, .12, 'white', .6)
with K.on(CX, CY, rz=facing(CX, CY, *road_at(249.5)[:2])):
    K.solid(0, 0, 6.7, 2.5)
    K.box(6.6, 2.4, .9, at=(0, 0, -.55), col='concrete', m='stone', b=.02); K.box(7.2, 3.0, .34, at=(0, 0, 3.25), col='concrete', m='stone', b=.02)
    for a in (-3.1, 3.1):
        for b in (-1.0, 1.0): K.box(.1, .1, 2.9, at=(a, b, .35), col='char', m='metal', b=0)
    for b in (-1.0, 1.0):
        for z in (.38, 3.15): K.box(6.2, .06, .07, at=(0, b, z), col='char', b=0)
        for a in (-1.03, 1.03): K.box(.05, .05, 2.8, at=(a, b, .4), col='char', b=0)
    for i, a in enumerate((2.06, 0, -2.06)):                                              # from the road: fifteen on the left, nineteen in the middle, nothing on the right
        K.box(1.5, .95, 1.05, at=(a * -1, 0, .35), col='white', b=.02); K.box(1.4, .08, .95, at=(a * -1, -.48, .40), col='char', b=0)
    K.box(6.3, .08, 2.72, at=(0, 1.06, .4), col='teal', b=0)
    digits('15', -2.06); digits('19', 0)
    with K.at(-2.06, 0, 1.4): cup(K, 1.2, GOLD)
    with K.at(0, 0, 1.4): cup(K, 1.4, GOLD)
    for a in (-2.06, 0): K.cyl(.13, .22, at=(a, 0, 3.02), col='lamp', n=10, b=0, glow=1, m='led')
    for a in (-2.06, 0, 2.06): K.box(1.1, 1.1, .22, at=(a, 0, 3.59), col='char', b=0)
    for a in (-2.06, 0): K.box(.9, .9, .12, at=(a, 0, 3.76), col='lamp', b=0, glow=1, m='led')
    K.box(.9, .9, .12, at=(2.06, 0, 3.74), col='graph', b=0)
    K.tube([(2.06 + .3 * cos(t), .3 * sin(t), 1.415) for t in np.linspace(0, 6.28, 17)[:-1]], .02, col='graph', closed=True, n=4)
    K.lamp(-2.06, -.2, 2.9, r=6, p=1.3); K.lamp(0, -.2, 2.9, r=6, p=1.3); K.lamp(-2.06, 0, 4.1, r=5, p=.9); K.lamp(0, 0, 4.1, r=5, p=.9)
    K.cyl(.1, .16, at=(2.06, 0, 3.07), col='#b98a4c', n=10, b=0, glow=.4, m='led'); K.lamp(2.06, -.2, 2.8, r=3.4, p=.35)          # dim, but on: the place is empty on purpose
    K.spot('prize', 2.06, -.3, 2.0)
    with K.part('third', 2.06, 0, 0):
        with K.at(0, 0, 1.4): cup(K, 1.55, GOLD)
        K.cyl(.13, .22, at=(0, 0, 3.02), col='lamp', n=10, b=0, glow=1, m='led'); K.lamp(0, -.2, 2.9, r=16, p=2.6); K.box(.96, .96, .2, at=(0, 0, 3.74), col='lamp', b=0, glow=1, m='led'); K.lamp(0, 0, 4.4, r=18, p=3); digits('22', 0)
K.act('third', 'keys', when='hackathon', wait=8.5, keys=[dict(t=0, show=0, light=0), dict(t=.1, show=1, light=0), dict(t=.6, show=1, light=1)])

# ---------- the street itself ----------
for s, side in ((263.5, -4.8),):
    with K.along(s, side): P.lamppost(K, 3.6)
K.trees('oak', [(21.6, 115.0), (43.0, 119.5)]); K.trees('birch', [(80.4, 109.0), (82.4, 106.0), (75.5, 97.6)]); K.trees('bush', [(58.8, 95.6), (61.2, 95.0), (71.8, 96.2), (74, 98.6)] + [road_at(s, 8.6)[:2] for s in (213.5, 222.6)])
K.act('static', 'keys', when='ring', wait=WAKE, keys=[dict(t=0, light=.12), dict(t=.7, light=1)])
K.save()
