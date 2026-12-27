"""Chapter VII, Texas: one street of houses that all look the same. One door after the other opens when the car comes along, then a garage opens, and every phone in the street rings at once.
And the closed warehouse by the sea.

What has its time is in here: the doors go with the meters of the road, the garage and the board with the clock of the stop. What rings, jumps, tips over or answers is in src/world/places/texas.js
and shed.js, and the small things that they move are in art/places/street.py."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
import blocks
K = Place('desert')
OPEN, COUNT = 2.1, 6.0                                         # seconds after the car stands on the ring
STRAW, DRY, SCRUB, ROOF, BOX = '#d3b878', '#c6aa69', '#9a9152', '#75594f', '#c99f6b'
def wall(x, y, w, d=0, h=3): K.solid(x, y, w, d, h)
def bx(w, d, h, at=(0, 0, 0), col='cream', rot=(0, 0, 0), b=0, **kw): K.box(w, d, h, at, rot, col, b=b, seg=1, **kw)
def rod(points, r=.04, col='graph', n=5, **kw): K.tube(points, r, col=col, n=n, round=False, **kw)
def gable(w, h, pitch, over=.35, th=.16):
    """Outline of a gable roof over a wall w wide with eaves at h."""
    t = math.tan(math.radians(pitch)); x = w / 2 + over; r = h + t * w / 2; e = h - t * over
    return [(-x, e), (0, r), (x, e), (x, e + th), (0, r + th * 1.25), (-x, e + th)]
def star(r): return [((r if i % 2 == 0 else r * .4) * math.sin(i * math.pi / 5), (r if i % 2 == 0 else r * .4) * math.cos(i * math.pi / 5)) for i in range(10)]
def phone(k=1, col='falu'):
    """A desk telephone, a little too big."""
    with K.at(k=k):
        K.slab([(-.34, 0), (.34, 0), (.30, .16), (.17, .34), (-.17, .34), (-.30, .16)], .46, col=col, b=.02, seg=1); K.cyl(.13, .03, at=(0, -.225, .15), rot=(74, 0, 0), col='paper', n=12, b=0)
        bx(.66, .13, .09, (0, .02, .44), col); [K.cyl(.11, .13, at=(s * .31, .02, .33), col=col, n=10, b=0) for s in (1, -1)]
def pane(x, z, w, h, y, room='home'):
    K.window(x, z, w, h, y - .03, room, .9); f = .1
    for s in (1, -1): bx(f, .12, h + 2 * f, (x + s * (w + f) / 2, y, z - f), 'paper')
    for zz in (z - f, z + h): bx(w, .12, f, (x, y, zz), 'paper')
    bx(.05, .06, h, (x, y - .03, z), 'paper')
def shutter(y=0):
    """A garage door, 4.3 x 2.2 m: four panels, and small windows in the upper one."""
    bx(4.3, .1, 2.24, (0, y, 0), 'paper', m='boards'); [bx(4.3, .05, .05, (0, y - .06, i * .55), 'stone2') for i in (1, 2, 3)]; [bx(.72, .06, .28, (-1.56 + i * 1.04, y - .05, 1.78), 'glass') for i in range(4)]

# ---------- one house, set nine times
def leaf(name, side, col):
    """The front door. It opens to the street, and has its hinges on the far side, so that those who come along the road look in. Behind it somebody lives. The lamp beside it goes on with it."""
    with K.part(name, -1.25 + .5 * side, -2.74, .18):
        bx(.98, .06, 2.04, (-.49 * side, 0, 0), col, m='boards'); [bx(.6, .02, h, (-.49 * side, q * .04, z), 'paper' if col != 'paper' else 'stone2') for z, h in ((.24, .06), (.86, .06), (1.1, .06), (1.8, .06)) for q in (-1, 1)]
        K.ball(.055, (-.86 * side, -.08, .98), col='gold', n=1); K.lamp(0, -.3, 1.95, r=6.5, p=1.25, size=.13, halo=1.2); K.meta['lamps'][-1]['carried'] = 1
def house(i, side, door, open_=False):
    """9.4 x 8 m, its front at y = -4: a porch on the left, a garage under a gable on the right."""
    bx(9.5, 6.7, .5, (0, .65, -.3), 'stone2', m='stone')
    if open_: bx(4.35, 6.6, 2.8, (-2.525, .7, .15), 'butter', m='plaster'); bx(5.05, 1.9, 2.8, (2.175, 3.05, .15), 'butter', m='plaster')
    else: bx(9.4, 6.6, 2.8, (0, .7, .15), 'butter', m='plaster')
    with K.at(0, .7, .15, rz=90):
        K.slab(gable(6.6, 2.8, 33), 10.1, col=ROOF, b=0, m='shingle'); K.slab([(-3.3, 2.78), (3.3, 2.78), (0, 2.78 + 3.3 * .649)], 9.36, col='cream', b=0, m='boards')
        for s in (1, -1): K.slab(gable(6.6, 2.8, 33, .38, .2), .1, at=(0, s * 5.08, 0), col='paper', b=0)
    with K.at(2.1, 0, .15):                                    # the garage
        if open_:
            [bx(.3, 6.4, 2.7, (s * 2.45, -.8, 0), 'terracotta', m='brick') for s in (1, -1)]; bx(5.2, .3, .55, (0, -3.85, 2.25), 'terracotta', m='brick')
        else: bx(5.2, 1.5, 2.8, (0, -3.25, 0), 'terracotta', m='brick'); shutter(-4.0)
        K.slab([(-2.6, 2.78), (2.6, 2.78), (0, 2.78 + 2.6 * .7)], 1.2, at=(0, -3.35, 0), col='cream', b=0, m='boards')
        K.slab(gable(5.2, 2.8, 35), 5.4, at=(0, -1.75, 0), col=ROOF, b=0, m='shingle'); K.slab(gable(5.2, 2.8, 35, .38, .2), .1, at=(0, -4.48, 0), col='paper', b=0); K.cyl(.36, .1, at=(0, -4.0, 3.75), rot=(90, 0, 0), col='graph', n=12, b=0)
        for s in (1, -1): bx(.2, .16, .34, (s * 2.36, -4.08, 1.75), 'graph')
    bx(4.4, 1.7, .16, (-2.55, -3.35, 0), 'stone', m='stone'); bx(4.7, 1.9, .14, (-2.5, -3.3, 2.72), ROOF, m='shingle'); bx(4.7, .16, .26, (-2.5, -4.18, 2.6), 'paper')
    for x in (-4.6, -2.0): bx(.2, .2, 2.5, (x, -4.12, .15), 'paper')
    pane(-3.35, .95, 1.6, 1.15, -2.62); [bx(.36, .06, 1.3, (-3.35 + s * 1.14, -2.64, .88), door, m='boards') for s in (1, -1)]
    bx(1.3, .08, 2.28, (-1.25, -2.62, .16), 'paper'); K.window(-1.25, .18, .98, 2.04, -2.68, 'home', 1); bx(.95, .5, .03, (-1.25, -3.2, .16), 'falu')
    for s in (1,): bx(.16, .16, .3, (-1.25 + s * side * .82, -2.7, 1.9), 'graph'); bx(.1, .1, .18, (-1.25 + s * side * .82, -2.82, 1.96), 'lamp', glow=.5, m='led')
    chim = (-3.4, 2.4); bx(.7, .7, 1.5, (*chim, 4.2), 'brick', m='brick'); bx(.86, .86, .12, (*chim, 5.7), 'stone')
    bx(.85, .85, .8, (-5.15, 1.2, 0), 'silver'); K.cyl(.33, .05, at=(-5.15, 1.2, .8), col='graph', n=12, b=0)          # the air conditioner
    K.cyl(.32, .06, at=(-3.0, -3.75, .66), col='paper', n=12, b=0); K.cyl(.05, .55, at=(-3.0, -3.75, .14), col='graph', n=6, b=0)
def yard(i):
    """What lies in front of every house, all of it the same. The lawn is mowed in stripes, and dry."""
    [bx(1.0, 4.9, .07, (-4.8 + q, -6.55, -.02), DRY if q % 2 else STRAW) for q in range(5)]; bx(4.5, 4.9, .09, (2.1, -6.45, -.02), 'concrete'); bx(.9, 3.6, .1, (-1.25, -6.0, -.01), 'concrete'); bx(6.4 if i == 7 else 11, 1.15, .1, (-2.3 if i == 7 else 0, -8.6, -.02), 'stone')        # in front of the last house the road bends, and passes here
    for q in range(3): K.ball(.42, (-4.25 + q * 1.1, -4.6, .24), k=(1.2, .75, .85), col=SCRUB, n=2, m='leaf')
    bx(.62, .64, .95, (4.98, -4.7, 0), ('graph', 'teal', 'moss')[i % 3], b=.03); bx(.68, .7, .08, (4.98, -4.72, .95), 'graph')
    K.spot(f'box{i}', -.35, -8.0, .06); K.spot(f'sold{i}', -1.9, -7.35, .04); K.spot(f'phone{i}', -3.0, -3.75, 1.2)
    if i in (0, 3, 4): x, y, _ = K.stack[-1] @ Vector((-3.7, -6.7, 0)); K.tree('mesquite', x, y, .62, seed=5)
    if i < 8: wall(0, .7, 9.6, 6.8); wall(2.1, -3.25, 5.3, 1.7)
    else: wall(-2.5, .7, 4.4, 6.8); wall(2.2, 3.05, 5, 2); wall(-.35, -.9, .4, 6.2); wall(4.55, -.9, .4, 6.2)
    wall(-2.5, -3.35, 4.5, 1.7); bx(1.7, .06, 1.75, (5.55, .4, 0), 'plank', m='boards'); bx(1.75, .12, .1, (5.55, .38, 1.75), 'pine'); [bx(.1, .1, 1.95, (5.55 + s * .8, .36, 0), 'pine') for s in (1, -1)]; wall(5.55, .4, 1.8, .2, 1.8)

# what tells them apart, once one looks: something else in every yard
def hoop(s):
    bx(1.5, .06, 1.0, (2.1, -4.66, 2.7), 'paper'); bx(.62, .03, .46, (2.1, -4.7, 2.84), 'falu'); bx(.48, .03, .32, (2.1, -4.72, 2.91), 'paper'); K.ball(.19, (3.3, -6.9, .26), col='orange', n=2)
    rod([(2.1 + .25 * math.cos(q * math.tau / 10), -4.98 + .25 * math.sin(q * math.tau / 10), 2.82) for q in range(10)], .03, 'ember', 4, closed=True)
def flag(s):                                                   # one star
    rod([(-4.6, -4.2, 2.1), (-4.6, -6.1, 3.05)], .035, 'paper')
    with K.at(-4.6, -4.2, 2.1, rz=-90):
        cloth = lambda a, b, lo, hi, col: K.slab([(a, .5 * a + lo), (b, .5 * b + lo), (b, .5 * b + hi), (a, .5 * a + hi)], .03, col=col, b=0, m='cloth')
        cloth(.45, .95, -1.0, 0, 'navy'); cloth(.95, 1.9, -.5, 0, 'paper'); cloth(.95, 1.9, -1.0, -.5, 'falu'); [K.slab(star(.17), .02, at=(.7, q * .025, -.15), col='paper', b=0) for q in (1, -1)]
def sprinkler(s): rod([(-4.9, -4.2, .12), (-5.0, -5.3, .1), (-4.2, -6.3, .1), (-3.3, -6.9, .1)], .04, 'leaf', 4); K.cyl(.13, .1, at=(-3.3, -6.9, .05), col='graph', n=8, b=0); K.cyl(.05, .26, at=(-3.3, -6.9, .1), col='gold', n=6, b=0); K.spot('sprinkler', -3.3, -6.9, .38)
def chalk(s):                                                  # a child lives here, too, who draws machines
    line = lambda *p, closed=False: rod([(x, y, .125) for x, y in p], .055, 'paper', 4, closed=closed, m='sign')
    line((1.35, -6.1), (2.55, -6.1), (2.55, -7.3), (1.35, -7.3), closed=True); line((1.55, -5.1), (2.35, -5.1), (2.35, -5.85), (1.55, -5.85), closed=True); line((1.95, -5.1), (1.95, -4.75)); line((1.35, -6.4), (.7, -6.0), (.6, -5.4)); line((2.55, -6.4), (3.2, -6.9), (3.5, -6.6))
    line((1.6, -7.3), (1.6, -8.0), (1.3, -8.0)); line((2.3, -7.3), (2.3, -8.0), (2.6, -8.0)); line((1.7, -6.5), (2.2, -6.9), (1.7, -6.9)); [K.cyl(.1, .03, at=(x, -5.42, .13), col='paper', n=8, b=0, m='sign') for x in (1.75, 2.15)]; [bx(.34, .1, .08, (3.5 + q * .2, -5.4 - q * .3, .07), ('rose', 'sky')[q], rot=(0, 0, 40 * q)) for q in (0, 1)]
def horns(s): rod([(.75, -4.72, 3.62), (1.0, -4.72, 3.2), (1.5, -4.72, 3.06), (2.7, -4.72, 3.06), (3.2, -4.72, 3.2), (3.45, -4.72, 3.62)], .065, 'paper', 6); K.slab([(-.22, .32), (.22, .32), (.11, -.42), (-.11, -.42)], .16, at=(2.1, -4.72, 3.02), col='stone', b=0)
def grill(s):
    with K.at(-3.7, -5.5, .05): K.ball(.36, (0, 0, .82), k=(1, 1, .82), col='graph', n=2); K.cyl(.385, .05, at=(0, 0, .8), col='silver', n=14, b=0); bx(.05, .2, .06, (0, 0, 1.14), 'pine'); [rod([(0, 0, .7), (.34 * math.cos(q * 2.1), .34 * math.sin(q * 2.1), 0)], .025, 'silver', 4) for q in range(3)]; wall(0, 0, .7, 0, 1.2)
def rocker(s):
    with K.at(-4.0, -3.5, .16, rz=18):
        [rod([(q * .27, -.45, .1), (q * .27, -.2, .02), (q * .27, .2, .02), (q * .27, .5, .12)], .03, 'oak', 4) for q in (1, -1)]; bx(.6, .55, .06, (0, 0, .42), 'oak'); [bx(.07, .07, .42, (q * .27, y, .03), 'oak') for q in (1, -1) for y in (-.2, .22)]
        [bx(.56, .05, .1, (0, .27 + z * .16, .5 + z), 'oak', rot=(-10, 0, 0)) for z in (.08, .26, .44, .62)]; [bx(.06, .06, .8, (q * .28, .34, .46), 'oak', rot=(-10, 0, 0)) for q in (1, -1)]
    for q in (0, 1): K.slab([(-.1, 0), (.2, 0), (.19, .1), (.06, .13), (.05, .38), (-.1, .38)], .13, at=(-2.1 + .0 * q, -3.0 - q * .2, .17), rot=(0, 0, -80 + q * 12), col='walnut', b=0)
EXTRA = (hoop, flag, sprinkler, chalk, horns, lambda s: None, grill, rocker)
NX, SX, NY, SY = (37, 48, 59, 70, 81), (37, 48, 59, 70), -105.5, -129.6
# in the order in which the car comes past them: x, y, the way they look, the meter of the road where there is a knock, and the color of the door
HOUSES = [(37, NY, 0, 831, 'teal'), (37, SY, 180, 836.5, 'mustard'), (48, NY, 0, 842, 'falu'), (48, SY, 180, 847.5, 'duck'), (59, NY, 0, 853, 'moss'), (59, SY, 180, 858.5, 'plum'), (70, SY, 180, 864, 'terracotta'), (81, NY, 0, 'ring', 'teal')]
for i, (x, y, rz, when, col) in enumerate(HOUSES):
    side = 1 if rz == 0 else -1
    with K.on(x, y, rz=rz):
        with K.part(f'h{i}'):
            house(i, side, col); leaf(f'd{i}', side, col)
            with K.at(-3.0, -3.75, .72): phone(1.15)
        yard(i); EXTRA[i](side)
    K.act(f'h{i}', 'free', reach=1)
    K.act(f'd{i}', 'keys', when=when, wait=.9 if when == 'ring' else .55, keys=[{'t': 0, 'rz': 0, 'light': 0}, {'t': .12, 'rz': 8 * side, 'light': 1}, {'t': .55, 'rz': 112 * side, 'light': 1}, {'t': .8, 'rz': 104 * side, 'light': 1}])
K.spot('no', *(HOUSES[5][0] + 4.2, HOUSES[5][1] + 7.3, ground(HOUSES[5][0] + 4.2, HOUSES[5][1] + 7.3) + .04))

# ---------- the garage with the machine, the chair next to it
def truck():
    """The sales truck: a white pickup with a tank and a hose reel. Nose toward +y."""
    for sx in (1, -1):
        for y in (1.55, -1.5): K.cyl(.38, .26, at=(sx * .82, y, .38), rot=(0, 90, 0), col='rubber', n=14, b=0, mid=True); K.cyl(.19, .28, at=(sx * .82, y, .38), rot=(0, 90, 0), col='silver', n=10, b=0, mid=True)
    bx(1.86, 5.1, .42, (0, 0, .42), 'paper', b=.05); bx(1.84, 1.45, .32, (0, 1.75, .84), 'paper', b=.06); K.box(1.78, 1.75, .85, at=(0, .25, .84), col='paper', b=.05, seg=1, top=(.86, .72))
    bx(1.36, .05, .6, (0, 1.03, 1.28), 'glass', rot=(16, 0, 0), mid=True)
    for s in (1, -1): bx(.04, 1.15, .5, (s * .84, .25, 1.0), 'glass', rot=(0, -s * 8, 0)); bx(.08, 1.9, .34, (s * .89, -1.55, .82), 'paper'); bx(.14, .3, .2, (s * 1.02, 1.0, 1.05), 'graph'); bx(.3, .06, .18, (s * .66, 2.54, .74), 'lamp'); bx(.16, .05, .3, (s * .8, -2.56, .55), 'red')
    bx(1.6, .1, .12, (0, 2.6, .46), 'silver'); K.cyl(.48, 1.25, at=(0, -1.0, 1.42), rot=(90, 0, 0), col='sage', n=14, b=0); K.cyl(.4, .5, at=(0, -2.05, 1.3), rot=(0, 90, 0), col='mustard', n=14, b=0, mid=True); K.cyl(.5, .05, at=(.28, -2.05, 1.3), rot=(0, 90, 0), col='graph', n=14, b=0, mid=True); K.cyl(.5, .05, at=(-.28, -2.05, 1.3), rot=(0, 90, 0), col='graph', n=14, b=0, mid=True)
    for s in (90, -90):                                        # a beetle with a line through it
        with K.at(rz=s):
            q = -.25 if s > 0 else .25; K.cyl(.33, .02, at=(q, -.95, .66), rot=(90, 0, 0), col='falu', n=18, b=0); K.cyl(.27, .03, at=(q, -.95, .66), rot=(90, 0, 0), col='paper', n=18, b=0); bx(.13, .03, .26, (q, -.985, .53), 'graph'); bx(.07, .04, .56, (q, -.99, .66), 'falu', rot=(0, 45, 0), mid=True)
BX = 70
with K.on(63.4, -112.9, .1, rz=-90): truck(); wall(0, 0, 2, 5.2, 2); K.spot('truck', 0, 0, 1.2)
with K.on(BX, NY):
    house(8, 1, 'duck', open_=True); yard(8)
    with K.at(-1.25, -2.74, .18): bx(.98, .06, 2.04, (0, 0, 0), 'duck', m='boards'); K.ball(.055, (-.37, -.08, .98), col='gold', n=1)
    with K.at(2.1, 0, .15):                                    # a bed sheet with a voice on it, a bench, a machine that talks
        bx(4.6, 5.6, .06, (0, -.9, -.12), 'stone2'); bx(4.6, .1, 2.6, (0, 1.95, 0), 'oak', m='boards'); bx(4.1, .05, 2.05, (0, 1.8, .52), '#ffe6bd', glow=.22, sub=.5); bx(4.3, .08, .07, (0, 1.78, 2.55), 'graph'); K.lamp(-1.1, -.9, 2.3, r=8, p=1.5, halo=.8); K.lamp(1.0, -.9, 2.3, r=8, p=1.5, halo=.8); K.spot('voice', 0, 1.68, 1.56)
        bx(3.2, .75, .07, (-.4, .25, .74), 'oak', m='wood'); [bx(.08, .6, .74, (-.4 + s * 1.45, .25, 0), 'graph') for s in (1, -1)]; wall(-.4, .25, 3.2, .8)
        with K.at(-.55, .2, .81):                              # the machine: a loudspeaker, a phone that nobody holds, and a laptop that does the talking
            bx(.62, .42, .62, (0, 0, 0), 'walnut', b=.02, m='wood'); K.cyl(.25, .04, at=(0, -.22, .31), rot=(90, 0, 0), col='orange', n=18, b=0, glow=.35); K.cyl(.19, .05, at=(0, -.23, .31), rot=(90, 0, 0), col='graph', n=16, b=0); K.ball(.08, (0, -.26, .31), col='silver', n=1)
            with K.at(-.85, -.02, 0): phone(.95)
            rod([(-.55, .02, .1), (-.45, .12, .03), (-.3, .08, .05)], .02, 'graph', 4); rod([(.3, .05, .1), (.5, .15, .03), (.72, .1, .06)], .02, 'graph', 4)
            bx(.66, .44, .04, (1.0, .0, 0), 'silver'); bx(.66, .04, .45, (1.0, .24, .02), 'graph', rot=(-14, 0, 0)); bx(.56, .02, .35, (1.0, .205, .07), 'candle', rot=(-14, 0, 0), glow=1, m='led')
        with K.at(-2.27, -1.7, 1.02, rz=90):                   # how one sells, step by step. It can do all of them
            bx(2.0, .04, 1.45, (0, 0, 0), 'paper'); [K.text(w, .21, .02, (-.62, -.03, 1.22 - q * .32), col='graph', font='cond', align='LEFT') for q, w in enumerate(('EXPLAIN', 'ANSWER', 'FOLLOW UP', 'CLOSE'))]
            for q in range(4):
                with K.at(-.78, -.035, 1.2 - q * .32): bx(.05, .02, .1, (-.03, 0, -.03), 'orange', rot=(0, -45, 0), mid=True); bx(.05, .02, .22, (.045, 0, .02), 'orange', rot=(0, 40, 0), mid=True)
        with K.part('inside'):
            K.lamp(.2, -4.7, 2.0, r=9, p=1.3); K.meta['lamps'][-1]['carried'] = 1        # what falls out of the door
        [bx(1.1, .16, .07, (q, -.9, 2.42), 'lamp', glow=1, m='led') for q in (-1.1, 1.0)]
        for q in range(3): bx(.5, .42, .4, (1.95, .75 - q * .5, 0), BOX)
        bx(.5, .42, .4, (1.95, .5, .4), BOX, rot=(0, 0, 14))
        # the board that counts, over the door
        with K.part('board', 0, -5.1, 2.36):
            bx(5.1, .18, 2.0, (0, 0, 0), 'graph'); [bx(5.3, .24, .1, (0, 0, z), 'orange') for z in (-.06, 2.0)]; K.counter('sales', 4.8, 1.12, (0, -.12, 1.26)); K.text('ANNUAL RUN RATE', .5, .04, (0, -.12, .38), col='paper', font='cond', space=1.12)
        [bx(.1, 1.1, .1, (s * 2.1, -4.55, z), 'graph') for s in (1, -1) for z in (2.6, 4.0)]
        with K.part('garage', 0, -4.02, 0): shutter()
    K.act('garage', 'keys', when='ring', wait=OPEN, keys=[{'t': 0, 'at': (0, 0, 0), 'show': 1}, {'t': 1.1, 'at': (0, .4, 2.1), 'show': 1}, {'t': 1.12, 'at': (0, .4, 2.1), 'show': 0}]); K.act('inside', 'keys', when='ring', wait=OPEN, keys=[{'t': 0, 'light': 0}, {'t': .9, 'light': 1}])
    K.act('sales', 'count', start=0, end=1040000, seconds=2.3, when='ring', wait=COUNT, before='$'); K.act('board', 'free', reach=1)
    with K.at(6.75, -6.6, .04):                                # a place in the shade: the salesman can sit down now
        K.cyl(.05, 2.5, at=(.55, .35, 0), col='paper', n=8, b=0); wall(-.1, 0, 2.6, 1.7, 1)
        for i in range(10): a, b = i * math.tau / 10, (i + 1) * math.tau / 10; K.mesh([(.55, .35, 2.95), (.55 + 1.5 * math.cos(a), .35 + 1.5 * math.sin(a), 2.32), (.55 + 1.5 * math.cos(b), .35 + 1.5 * math.sin(b), 2.32), (.55 + 1.5 * math.cos(b), .35 + 1.5 * math.sin(b), 2.14), (.55 + 1.5 * math.cos(a), .35 + 1.5 * math.sin(a), 2.14)], [(0, 1, 2), (1, 4, 3, 2)], col='duck' if i % 2 else 'paper', m='cloth')
        with K.at(-.15, -.05, 0, rz=28):
            for i in range(5): bx(.62, .1, .035, (0, -.28 + i * .13, .4), 'teal' if i % 2 else 'paper')
            for i in range(6): bx(.62, .035, .1, (0, .32 + i * .045, .46 + i * .125), 'teal' if i % 2 else 'paper', rot=(-20, 0, 0))
            for s in (1, -1): rod([(s * .33, -.32, 0), (s * .33, .3, .62), (s * .33, .62, 1.24)], .022, 'silver'); rod([(s * .33, .42, 0), (s * .33, -.34, .42), (s * .33, -.34, .62), (s * .33, .3, .62)], .022, 'silver')
            bx(.34, .46, .03, (0, -.1, .45), 'oak'); bx(.28, .36, .01, (0, -.12, .48), 'paper')                          # the clipboard
        with K.at(-1.15, -.45, 0): K.cyl(.42, .05, at=(0, 0, .62), col='paper', n=14, b=0); K.cyl(.05, .62, col='graph', n=6, b=0); K.spot('desk', 0, 0, 1.0); K.cyl(.08, .22, at=(.28, .2, .67), col='lamp', n=8, b=0)
        with K.at(-1.18, -.5, .67, rz=24): phone(.85)
        bx(.62, .42, .4, (.55, -.75, 0), 'duck'); bx(.66, .46, .08, (.55, -.75, .4), 'paper')

# ---------- the way in, the poles and the wires
def pear(x, y, k=1, seed=1):
    """A prickly pear: flat green leaves that grow on one another."""
    r = random.Random(seed)
    with K.on(x, y, rz=r.uniform(0, 180), k=k):
        for i in range(6):
            a, up = r.uniform(-50, 50), i // 3; px, pz = .32 * (i % 3 - 1) + r.uniform(-.08, .08), .28 + up * .52
            K.ball(.32, (px, r.uniform(-.12, .12), pz), rot=(r.uniform(-14, 14), a * .7, r.uniform(-40, 40)), k=(.82, .3, 1.12), col=('#7e9150', '#8c9c58', 'moss')[i % 3], n=2, m='leaf')
            if up: K.ball(.06, (px + math.sin(math.radians(a * .7)) * .3, 0, pz + .36), col='rose', n=1)
for side in (5.4, -5.4):
    x, y, h, _ = road_at(835.5, side)
    with K.at(x, y, ground(x, y), rz=-90):
        bx(3.4, .5, 1.5, col='brick', m='brick'); bx(3.6, .66, .16, (0, 0, 1.5), 'stone'); [bx(.75, .75, 2.05, (s * 1.75, 0, 0), 'brick', m='brick') for s in (1, -1)]; [bx(.9, .9, .16, (s * 1.75, 0, 2.05), 'stone') for s in (1, -1)]; wall(0, 0, 4.3, .8, 2)
        if side > 0: K.text('TEXAS', 1.0, d=.1, at=(0, -.3, .78), col='paper', font='bold', space=1.08)
        else: [K.slab(star(.42), .08, at=(0, q * .29, .78), col='paper', b=0) for q in (1, -1)]
for x, y, k, n in ((26.6, -109.8, 1.2, 1), (24.6, -125.6, 1.3, 2), (30.8, -122.7, .9, 3), (88.6, -106.2, 1.2, 4), (95.6, -104.0, 1.0, 5), (101.0, -98.2, 1.3, 6), (112.4, -118.6, 1.3, 7), (99.0, -121.5, 1.1, 8)): pear(x, y, k, n)
PX, PY = (31.5, 42.5, 53.5, 64.5), -125.4         # they stand between the lawns, so that the street stays open as far as the water tower
def wire(a, b, sag=.5, r=.022, n=7): K.tube([tuple(Vector(a).lerp(Vector(b), i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n)))) for i in range(n + 1)], r, col='char', n=3, round=False)
def pole(): K.cyl(.17, 8.9, r2=.12, col='walnut', n=8, b=0); bx(.14, 2.5, .16, (0, 0, 8.2), 'walnut'); bx(.12, 1.7, .14, (0, 0, 7.4), 'walnut'); [bx(.1, .1, .2, (0, q, 8.36), 'paper') for q in (-1.1, -.4, .4, 1.1)]
for i, x in enumerate(PX):
    z = ground(x, PY); K.spot(f'pole{i}', x, PY + 1.1, z + 8.55)
    with K.at(x, PY, z):
        pole(); wall(0, 0, .5, 0, 9); K.cyl(.26, .8, at=(.36, -.2, 6.2), col='silver', n=10, b=0) if i % 2 else None
    if i: [wire((PX[i - 1], PY + q, ground(PX[i - 1], PY) + 8.5), (x, PY + q, z + 8.5)) for q in (-1.1, -.4, .4, 1.1)]
[wire((64.5, PY + q, ground(64.5, PY) + 8.5), (77.2, -128.4 + q * .5, ground(81, -129) + 3.5), .3) for q in (-1.1, 1.1)]       # and on to the office
for i, (x, y, rz) in enumerate([h[:3] for h in HOUSES] + [(BX, NY, 0)]):
    s = 1 if rz == 0 else -1; p = min(PX, key=lambda v: abs(v - (x - 5.5))); end = (x + 2.1 * s, y - 3.6 * s, ground(x, y) + 4.9); wire((p, PY, ground(p, PY) + 7.5), end, .35); K.spot(f'drop{i}', *end)
START = (BX + 2.1, NY - 3.6, ground(BX, NY) + 4.9)
# from the office the wire goes on along the road, out of Texas. It leaves the track to the warehouse free
OUT = [(77.2, -128.4)] + [tuple(float(v) for v in road_at(s, q)[:2]) for s, q in ((895, 7.8), (909.5, 6.8), (925, 6.4), (941, 6.2))]; top = lambda p: ground(*p) + (4.5 if p is OUT[0] else 8.5)
for i, p in enumerate(OUT):
    K.spot(f'out{i}', *p, float(top(p)) + .05)
    if i:
        with K.at(*p, ground(*p), rz=road_at((0, 895, 909.5, 925, 941)[i], 0)[3]): pole(); wall(0, 0, .5, 0, 9)
        [wire((OUT[i - 1][0], OUT[i - 1][1], top(OUT[i - 1]) + q), (*p, top(p) + q), .45) for q in ((0, -.8) if i > 1 else (0,))]
with K.part('call', *START): K.ball(.32, col='orange', n=2, glow=1, m='led'); K.lamp(0, 0, 0, r=9, p=1.6, size=.3, color='orange', halo=1.9)          # a larger halo would make a lighthouse of it, see look/air/beams.js; K.meta['lamps'][-1]['carried'] = 1
K.act('call', 'free', reach=90)
x, y, h, t = road_at(918, 5.9)
with K.on(x, y, rz=t):                                         # the next door
    for q in (-1.4, 1.4): bx(.14, .14, 3.5, (q, .14, -.4), 'steel')
    K.plate(4.3, 1.6, .1, .16, at=(0, 0, 2.3), col='white', b=0); K.plate(4.12, 1.42, .1, .12, at=(0, -.05, 2.3), col='#2f7a4d', b=0); K.text('Utah', .98, .05, (-.5, -.13, 2.33), col='white', font='cond', space=1.05)
    with K.at(1.45, -.13, 2.28, k=.85): bx(.12, .05, .66, (0, 0, -.32), 'white'); K.slab([(-.27, .2), (.27, .2), (0, .56)], .05, col='white', b=0)
    wall(0, 0, 3.2, .4, 3)

# ---------- the end of the street: office, water tower, phone booth, pump
with K.on(81.3, -129.6, rz=180):
    bx(9.4, 6.6, 3.1, (0, .6, 0), 'cream', m='plaster'); bx(9.8, 7.4, .34, (0, .4, 3.1), 'graph'); bx(9.9, .12, .3, (0, -3.3, 3.12), 'orange'); bx(1.2, .1, 2.2, (-3.2, -2.74, .05), 'graph'); pane(.8, .8, 4.6, 1.7, -2.72, 'office'); K.lamp(.8, -3.4, 2.6, r=7, p=.8); bx(1.6, 1.4, .8, (2.6, 1.4, 3.44), 'silver')
    bx(12.6, 4.4, .08, (-2.2, -5.5, -.02), 'asphalt'); wall(0, .6, 9.6, 6.8)
    for i in range(2):
        with K.at(-4.6 - i * 2.5, -5.2, .06, rz=180): truck(); wall(0, 0, 2, 5.2, 2)
with K.on(90.2, -126.2), K.at(rz=-90):                         # its sign faces those who come
    [(bx(.16, .16, 5.2, (s * 1.35, 0, 0), 'graph'), wall(s * 1.35, 0, .4)) for s in (1, -1)]; bx(3.3, .3, 1.75, (0, 0, 3.8), 'paper'); bx(3.5, .34, .12, (0, 0, 3.74), 'falu'); bx(3.5, .34, .12, (0, 0, 5.52), 'falu')
    for a in (0, 180):
        with K.at(rz=a): K.text('PEST', .68, d=.05, at=(0, -.17, 5.02), col='char', font='bold'); K.text('CONTROL', .72, d=.05, at=(0, -.17, 4.26), col='falu', font='cond')
with K.on(108.5, -121.6, k=1.2):
    H = 9.4; wall(0, 0, 5.2, 0, 9); K.spot('tower', 0, 0, H + 1.6)
    for i in range(6): a = i * math.tau / 6 + .3; rod([(2.9 * math.cos(a), 2.9 * math.sin(a), -1.2), (2.1 * math.cos(a), 2.1 * math.sin(a), H)], .13, 'silver', 6)
    for z, r in ((2.4, 2.63), (5.0, 2.36)): rod([(r * math.cos(i * math.tau / 6 + .3), r * math.sin(i * math.tau / 6 + .3), z) for i in range(6)], .06, 'silver', 5, closed=True)
    K.cyl(.35, H, col='silver', n=8, b=0); K.lathe([(.3, H - .9), (1.7, H - .3), (2.55, H + .5), (2.6, H + 2.5), (1.9, H + 3.3), (.25, H + 3.9), (.2, H + 4.2), (0, H + 4.2)], col='paper', n=24); K.lathe([(2.6, H + .45), (3.05, H + .45), (3.05, H + .58), (2.6, H + .58)], col='graph', n=24)
    rod([(3.02 * math.cos(i * math.tau / 20), 3.02 * math.sin(i * math.tau / 20), H + 1.35) for i in range(20)], .03, 'graph', 4, closed=True)
    for a in (-90, 90, 0):
        with K.at(0, 0, H + 1.72, rz=a): K.slab(star(1.0), .1, at=(0, -2.62, 0), col='navy', b=0)
x, y, h, t = road_at(901, -5.6)
with K.on(x, y, rz=t + 90):                                    # the last phone on the way out: the machine is still on the line
    wall(0, 0, 1.25, 1.25); bx(1.15, 1.15, .14, col='concrete'); [bx(.09, .09, 2.35, (sx * .5, sy * .5, .14), 'teal') for sx in (1, -1) for sy in (1, -1)]; bx(1.2, 1.2, .3, (0, 0, 2.4), 'paper'); bx(1.26, 1.26, .08, (0, 0, 2.7), 'teal'); [bx(1.0, .05, .07, (0, .5, z), 'teal') for z in (.9, 1.7)]; [bx(.05, 1.0, .07, (s * .5, 0, z), 'teal') for z in (.9, 1.7) for s in (1, -1)]; bx(.42, .2, .7, (0, .4, 1.15), 'graph'); K.lamp(0, 0, 2.3, r=6, p=1)
    for a in (0, 90, -90):
        with K.at(rz=a): K.text('PHONE', .23, .02, (0, -.61, 2.55), col='teal', font='bold')
    K.spot('booth', 0, 0, 1.4)
    with K.part('receiver', 0, .18, 1.35): rod([(0, .05, 0), (.02, 0, -.3), (0, 0, -.55)], .018, 'char'); bx(.09, .09, .34, (0, 0, -.9), 'falu'); bx(.12, .17, .11, (0, -.05, -.62), 'falu'); bx(.12, .17, .11, (0, -.05, -.96), 'falu')
K.act('receiver', 'swing', axis=(1, 0, 0), by=14, seconds=2.2)
with K.on(116, -89, rz=42, k=1.15):                            # behind the last house a pump nods by itself: the shape one drives toward on the way out
    bx(2.0, 5.6, .3, (0, -.2, -.6), 'concrete'); bx(2.0, 5.6, .5, (0, -.2, -1.05), 'concrete'); wall(0, 0, 2.2, 5.8, 4)
    for s in (1, -1): rod([(s * .75, .9, -.3), (s * .12, 0, 3.55)], .11, 'graph'); rod([(s * .75, -.9, -.3), (s * .12, 0, 3.55)], .11, 'graph')
    bx(1.0, 1.3, 1.1, (0, -2.3, -.3), 'teal')
    with K.part('pump', 0, 0, 3.6):
        bx(.3, 5.6, .42, (0, 0, -.1), 'falu', m='metal'); K.slab([(-.2, -1.0), (.35, -.95), (.62, -.2), (.55, .55), (.2, 1.0), (-.1, 1.0)], .42, at=(0, 2.9, 0), rot=(0, 0, 90), col='falu', b=0); bx(.9, .8, 1.0, (0, -2.7, -.75), 'graph'); K.cyl(.035, 2.8, at=(0, 3.45, -3.7), col='silver', n=5, b=0)
K.act('pump', 'swing', axis=(1, 0, 0), by=13, seconds=4.8)

# ---------- the closed warehouse. Its back is open to the sea, but that shows only once the gate has rolled aside
W = region('desert')['pads'][0]
with K.on(*W['at'], rz=W['rz']):
    bx(13.4, 9.6, .22, (0, .2, -.1), 'concrete'); [wall(s * 4.1, -4.2, 4.4, .4, 4) for s in (1, -1)]; [wall(s * 6.3, 0, .4, 8.4, 4) for s in (1, -1)]; [wall(s * 3.6, 1.4, 4, 1.1, 3) for s in (1, -1)]; wall(-.1, -.9, 1.9, 1.9, 1.2)
    def rib(w, h, at, rz=0, col='silver'):
        with K.at(*at, rz=rz): bx(w, .1, h, col=col, m='metal'); [bx(.09, .09, h, (-w / 2 + (i + .5) * w / round(w / .62), -.07, 0), 'steel') for i in range(round(w / .62))]
    rib(4.4, 3.6, (-4.1, -4.2, .1)); rib(4.4, 3.6, (4.1, -4.2, .1)); rib(3.8, .5, (0, -4.2, 3.2)); [rib(8.4, 3.6, (s * 6.3, 0, .1), 90 * s) for s in (1, -1)]
    K.slab([(-6.35, 3.7), (6.35, 3.7), (0, 5.7)], .12, at=(0, -4.2, 0), col='silver', b=0, m='metal'); K.slab(gable(12.6, 3.7, 17.5, .4, .14), 9.2, col='brick2', b=0, m='metal')
    for y in (4.1, 0): [bx(.2, .2, 3.6, (s * 6.1, y, .1), 'graph') for s in (1, -1)]; bx(12.4, .18, .22, (0, y, 3.6), 'graph')
    bx(8.2, .14, .16, (2.0, -4.42, 3.72), 'graph')
    with K.part('gate', 0, -4.45, .12): rib(4.0, 3.5, (0, 0, 0), col='rose')
    K.spot('gate', 0, -4.45, .12)
    for q, (x, y) in enumerate(((-3.6, 1.4), (3.6, 1.4))):
        with K.at(x, y, .12):
            [bx(.1, 1.0, 2.7, (s * 1.95, 0, 0), 'graph') for s in (1, 0, -1)]
            for z in (.1, 1.0, 1.9):
                bx(4.0, 1.0, .07, (0, 0, z), 'oak', m='wood')
                for i in range(4):
                    if (q, z, i) in ((0, 1.9, 2), (1, 1.0, 3), (1, 1.9, 0)): continue
                    bx(.72, .74, .62, (-1.45 + i * .96, 0, z + .07), ('pine', 'hay', 'oak')[(i + q + int(z * 2)) % 3], m='wood'); bx(.34, .02, .2, (-1.45 + i * .96, -.385, z + .28), 'paper')
    with K.at(-.1, -.9, .12, rz=8, k=1.35):                              # one crate is still empty
        s = 1.4; bx(s, s, .06, col='pine', m='wood'); [bx(s, .06, s * .62, (0, q * s / 2, 0), 'pine', m='wood') for q in (1, -1)]; [bx(.06, s, s * .62, (q * s / 2, 0, 0), 'pine', m='wood') for q in (1, -1)]; bx(1.36, .03, .54, (0, -s / 2 - .05, .2), 'paper'); K.text('NEXT', .5, d=.05, at=(0, -s / 2 - .09, .44), col='char', font='cond')
        with K.part('lid', 0, s / 2, s * .62 + .02): bx(s + .06, s + .06, .07, (0, -s / 2, 0), 'pine', m='wood'); [bx(.14, s, .05, (q * .45, -s / 2, .06), 'oak') for q in (1, -1)]
        K.spot('next', 0, 0, .5); K.lamp(0, 0, 2.05, r=8, p=1.4)
    K.cyl(.015, .7, at=(0, .4, 3.0), col='char', n=4, b=0); K.lathe([(.05, 3.0), (.32, 2.78), (.3, 2.76), (0, 2.9)], at=(0, .4, .1), col='graph', n=12); K.ball(.09, at=(0, .4, 2.84), col='lamp', n=1, glow=1, m='led'); K.lamp(-5.6, -4.9, 3.3, r=8, p=1.5, size=.16, halo=2.2); bx(.3, .3, .16, (-5.6, -4.5, 3.3), 'graph')
    with K.part('sheet', -6.42, .2, 3.6): bx(.07, 2.3, 2.9, (-.05, 0, -2.95), 'silver', m='metal'); [bx(.08, .08, 2.9, (-.1, -1 + i * .5, -2.95), 'steel') for i in range(5)]
    for x, y, k in ((-4.6, -6.3, .8), (-3.7, -6.6, .6), (5.6, -6.1, .7)): bx(k, k, k * .8, (x, y, 0), 'pine', rot=(0, 0, 20 * x), m='wood'); wall(x, y, k * 1.2, 0, 1)
    K.cyl(.3, .85, at=(4.5, -6.2, 0), col='falu', n=12, b=0); K.cyl(.3, .85, at=(-6.2, -5.4, 0), col='teal', n=12, b=0); wall(4.5, -6.2, .7, 0, 1); wall(-6.2, -5.4, .7, 0, 1)
K.act('gate', 'free', reach=4.5); K.act('sheet', 'free', reach=2); K.act('lid', 'free', reach=2)

# old tire tracks lead to it, and nobody has driven there for a while
blocks.use(K, 7); blocks.ruts([lane_at('warehouse', s, 0)[:2] for s in np.arange(.2, lane_length('warehouse') - 1.5, 1.2)], col='#7a5540', seed=8, gaps=.3)

# dry land around it: mesquite, straw and two palms, nothing that turns red
for x, y in ((31.2, -109.2), (87.4, -108.2)): K.tree('palm', x, y, .95)
K.scatter('mesquite', 104, -122, 12, 5, away=5, seed=4, k=.8); K.scatter('mesquite', 58, -93, 26, 9, away=4, seed=5, k=.8); K.scatter('bush', 100, -114, 18, 9, away=3.4, seed=6, k=.6); K.scatter('bush', 60, -137, 24, 10, away=4, seed=8, k=.7)
print('parts', len([n for n in K.nodes if n != 'static'])); K.save()
