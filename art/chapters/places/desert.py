"""Chapter VII, Texas: one street of identical houses. First a light goes on behind one door after the other, then a garage opens and every phone in the street rings at once. And the closed warehouse by the sea.

The clock of the stop (seconds after the car stands): SOLD the first sign jumps out of a lawn, OPEN the garage door goes up, RING the phones, BOOKED a sign on every other lawn, COUNT the board over the garage."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
import parts as P
K = Place('desert')
SOLD, OPEN, RING, BOOKED, COUNT = .5, 2.1, 3.3, 5.0, 6.0
def wall(x, y, w, d=0, h=3): K.solid(x, y, w, d, h)
STRAW = '#d3b878'; SCRUB = '#9a9152'; ROOF = '#75594f'
def bx(w, d, h, at=(0, 0, 0), col='cream', rot=(0, 0, 0), b=0, **kw): K.box(w, d, h, at, rot, col, b=b, seg=1, **kw)
def chevron(w, h, pitch, over=.35, th=.16):
    """Outline of a gable roof over a wall w wide with eaves at h."""
    t = math.tan(math.radians(pitch)); x = w / 2 + over; r = h + t * w / 2; e = h - t * over
    return [(-x, e), (0, r), (x, e), (x, e + th), (0, r + th * 1.25), (-x, e + th)]
def arc(r, a, b, n=9): return [(0, -r * math.cos(math.radians(a + (b - a) * i / n)), r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
def rings(r0=1.35, step=1.0, n=3, a=14, b=88, th=.09):
    """The chalk marks of a phone that rings, seen from both ends of the street."""
    for i in range(n): K.tube(arc(r0 + i * step, a + i * 3, b - i * 3), th, col='paper', n=4, round=False, glow=1, m='led')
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

# ---------- one house, set nine times
def house(open_=False):
    """9.4 x 8 m, front at y = -4. The garage gable on the right, a porch on the left."""
    bx(9.5, 6.7, .5, (0, .65, -.3), 'stone2'); 
    if open_: bx(4.35, 6.6, 2.8, (-2.525, .7, .15), 'butter'); bx(5.05, 1.9, 2.8, (2.175, 3.05, .15), 'butter')
    else: bx(9.4, 6.6, 2.8, (0, .7, .15), 'butter')
    with K.at(0, .7, .15, rz=90): K.slab(chevron(6.6, 2.8, 33), 10.1, col=ROOF, b=0)
    with K.at(0, .7, .15, rz=90): K.slab([(-3.3, 2.78), (3.3, 2.78), (0, 2.78 + 3.3 * .649)], 9.36, col='cream', b=0)
    with K.at(2.1, 0, .15):                                    # garage wing
        if open_:
            [bx(.3, 6.4, 2.7, (s * 2.45, -.8, 0), 'terracotta') for s in (1, -1)]; bx(5.2, .3, .55, (0, -3.85, 2.25), 'terracotta')
        else:
            bx(5.2, 1.5, 2.8, (0, -3.25, 0), 'terracotta'); bx(4.3, .1, 2.2, (0, -4.0, 0), 'paper')
            for i in range(1, 4): bx(4.3, .05, .05, (0, -4.06, i * .55), 'stone2')
            for i in range(4): bx(.72, .06, .28, (-1.56 + i * 1.04, -4.06, 1.78), 'glass')
        K.slab([(-2.6, 2.78), (2.6, 2.78), (0, 2.78 + 2.6 * .7)], 1.2, at=(0, -3.35, 0), col='cream', b=0)
        K.slab(chevron(5.2, 2.8, 35), 5.4, at=(0, -1.75, 0), col=ROOF, b=0); K.cyl(.36, .1, at=(0, -4.0, 3.55), rot=(90, 0, 0), col='graph', n=12, b=0)
        for s in (1, -1): bx(.2, .16, .34, (s * 2.36, -4.08, 1.75), 'black')
    # porch with a door, a window and the phone
    bx(4.4, 1.7, .16, (-2.55, -3.35, 0), 'stone'); bx(4.7, 1.9, .14, (-2.5, -3.3, 2.72), ROOF); bx(4.7, .16, .26, (-2.5, -4.18, 2.6), 'paper')
    for x in (-4.6, -2.0): bx(.2, .2, 2.5, (x, -4.12, .15), 'paper')
    bx(1.0, .1, 2.1, (-1.25, -2.63, .16), 'teal'); bx(1.24, .08, 2.24, (-1.25, -2.61, .16), 'paper'); pane(-3.35, .95, 1.6, 1.15, -2.62)
    chim = (-3.4, 2.4); bx(.7, .7, 1.5, (*chim, 4.2), 'brick'); bx(.86, .86, .12, (*chim, 5.7), 'stone')
    bx(.85, .85, .8, (-5.15, 1.2, 0), 'silver'); K.cyl(.33, .05, at=(-5.15, 1.2, .8), col='graph', n=12, b=0)          # air conditioner
    K.cyl(.32, .06, at=(-3.0, -3.75, .66), col='paper', n=10, b=0); K.cyl(.05, .55, at=(-3.0, -3.75, .14), col='graph', n=6, b=0)
def yard(name):
    """What lies in front of every house, all of it the same."""
    bx(5.0, 4.9, .07, (-2.8, -6.55, -.02), STRAW); bx(4.5, 4.9, .09, (2.1, -6.45, -.02), 'concrete'); bx(.9, 3.6, .1, (-1.25, -6.0, -.01), 'concrete'); bx(11, 1.15, .1, (0, -8.6, -.02), 'stone')
    bx(.09, .09, 1.0, (-.35, -8.0, 0), 'pine'); bx(.24, .5, .26, (-.35, -8.0, 1.0), 'graph'); bx(.02, .16, .22, (-.22, -7.9, 1.2), 'orange')
    for i in range(3): bx(1.0, .3, .36, (-4.1 + i * 1.25, -4.65, 0), SCRUB)
    [bx(.66, .7, 1.0, (4.95 + q, -4.7, 0), c) for q, c in ((0, 'graph'),)]
    if name in ('n1', 's2', 'n3'): x, y, _ = K.stack[-1] @ Vector((-3.6, -6.6, 0)); K.tree('mesquite', x, y, .62, seed=5)      # a thin young tree on every third lawn, in olive
    wall(0, .7, 9.6, 6.8) if name != 'ben' else (wall(-2.5, .7, 4.4, 6.8), wall(2.2, 3.05, 5, 2), wall(-.35, -.9, .4, 6.2), wall(4.55, -.9, .4, 6.2)); wall(-2.5, -3.35, 4.5, 1.7)
    if name != 'ben': wall(2.1, -3.25, 5.3, 1.7)
def gap():
    """Wooden fence between two houses, set back."""
    bx(1.7, .06, 1.75, (5.5, .4, 0), 'plank'); [bx(.05, .1, 1.85, (4.85 + i * .33, .36, 0), 'pine') for i in range(5)]; wall(5.5, .4, 1.7, .2, 1.8)
def sign(day):
    for s in (1, -1): bx(.05, .05, .75, (s * .4, 0, -.3), 'graph')
    bx(1.25, .06, .85, (0, 0, .4), 'paper'); bx(1.25, .08, .2, (0, 0, 1.05), 'falu')
    for a in (0, 180):                                         # booked
        with K.at(rz=a): bx(.13, .05, .3, (-.2, -.045, .72), 'teal', rot=(0, -45, 0), mid=True); bx(.13, .05, .62, (.1, -.045, .8), 'teal', rot=(0, 40, 0), mid=True)

NX, SX, NY, SY = (37, 48, 59, 70, 81), (37, 48, 59, 70), -105.5, -129.6
HOUSES = [('n1', NX[0], NY, 0, 831), ('s1', SX[0], SY, 180, 837), ('n2', NX[1], NY, 0, 842), ('s2', SX[1], SY, 180, 847), ('n3', NX[2], NY, 0, 852), ('s3', SX[2], SY, 180, 858), ('s4', SX[3], SY, 180, 'ring'), ('n5', NX[4], NY, 0, 'ring')]
STEP = 60 / 80 / 4                                             # the phones ring on the sixteenths of the music
BEATS = ['rr......rr......', '....rr......rr..', '..rr......rr....', '......rr......rr', 'rr..rr..rr..rr..']
# five phones for the ear, eight houses for the eye: from the third on, two houses that face each other ring as one. One part each for the houses and for the light behind their doors
RINGS = [('n1', (0,), 831), ('s1', (1,), 837), ('two', (2, 3), 843), ('three', (4, 5), 852), ('four', (6, 7), 862)]
def each(who, cx, cy, what):
    """Sets something at each of these houses, inside a part that hangs at cx, cy."""
    for w in who:
        _, x, y, rz, _ = HOUSES[w]
        with K.at(x - cx, y - cy, ground(x, y) - ground(cx, cy), rz=rz): what()
def lived_in():
    house(); K.lamp(-1.25, -3.6, 2.45, r=6, p=.8)
    with K.at(-3.0, -3.75, .72): phone(1.15)
for i, (g, who, when) in enumerate(RINGS):
    cx = sum(HOUSES[w][1] for w in who) / len(who); cy = sum(HOUSES[w][2] for w in who) / len(who)
    with K.part(g, cx, cy, ground(cx, cy)):
        each(who, cx, cy, lived_in)
        with K.part(g + 'd'): each(who, cx, cy, lambda: (bx(.98, .03, 2.04, (-1.25, -2.7, .18), '#ffcb70', glow=.75, m='led'), bx(1.5, 1.2, .02, (-1.25, -3.3, .17), '#ffdf9e', glow=.4, m='led')))
    for w in who:
        n, x, y, rz, _ = HOUSES[w]
        with K.on(x, y, rz=rz): yard(n); gap()
    # driving in: a knock at every door, and somebody opens. One house at a time
    K.act(g, 'keys', when=when, keys=[{'t': 0, 'light': 0}, {'t': .3, 'light': 0}, {'t': .4, 'light': 1}]); K.act(g + 'd', 'keys', when=when, keys=[{'t': 0, 'show': 0}, {'t': .3, 'show': 0}, {'t': .32, 'show': 1}])
    # at the stop: all phones, from the garage down the street. The whole house trembles like a phone on a table
    beat = BEATS[i]; far = .75 if len(who) == 1 else .3; shake, t = [{'t': 0, 'rz': 0, 'at': (0, 0, 0)}], 0
    while t < 2.7:
        k = round(t / STEP) % 16
        if beat[k] == 'r' or t < .2:
            for q in range(3): shake += [{'t': round(t + STEP * q / 3 + .03, 3), 'rz': far * (-1) ** (q + k), 'at': (0, 0, .05)}]
            if beat[(k + 1) % 16] != 'r': shake.append({'t': round(t + STEP + .02, 3), 'rz': 0, 'at': (0, 0, 0)})
        t += STEP
    K.act(g, 'keys', when='ring', wait=round(RING + .16 * (4 - i), 2), keys=shake)
for g, who, wait in (('marks1', (3, 4, 5, 6, 7), 0), ('marks2', (0, 1, 2), .4)):
    with K.part(g, 59, -117.5, 22):
        for w in who:
            _, x, y, rz, _ = HOUSES[w]
            with K.at(x - 59, y + 117.5, ground(x, y) - 22, rz=rz), K.at(-3.0, -3.75, 1.2): rings(1.0, .75, 3, th=.11)
    K.act(g, 'keys', when='ring', wait=RING + wait, keys=[{'t': 0, 'show': 0}] + [{'t': round(.02 + STEP * q, 3), 'show': int(q % 4 < 2)} for q in range(15)] + [{'t': round(STEP * 15, 3), 'show': 0}])

# a sign jumps out of the lawn: sold. The first one at the front door, all others at once, by phone
for g, who, wait in (('signs1', (6,), SOLD), ('signs2', (0, 1, 2, 3, 4, 5, 7), BOOKED)):
    with K.part(g, 59, -117.5, 22):
        for i in who:
            _, x, y, rz, _ = HOUSES[i]; s = 1 if rz == 0 else -1
            with K.at(x - 59 - 1.9 * s, y + 117.5 - 7.35 * s, ground(x - 1.9 * s, y - 7.35 * s) - 22, rz=62 if s > 0 else 118, k=1.25): sign(0)
    K.act(g, 'keys', when='ring', wait=wait, keys=[{'t': 0, 'at': (0, 0, -1.9), 'show': 0}, {'t': .01, 'at': (0, 0, -1.9), 'show': 1}, {'t': .16, 'at': (0, 0, .22), 'show': 1}, {'t': .28, 'at': (0, 0, 0), 'show': 1}])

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
            K.cyl(.33, .02, at=(-.25 if s > 0 else .25, -.95, .66), rot=(90, 0, 0), col='falu', n=18, b=0); K.cyl(.27, .03, at=(-.25 if s > 0 else .25, -.95, .66), rot=(90, 0, 0), col='paper', n=18, b=0)
            bx(.13, .03, .26, (-.25 if s > 0 else .25, -.985, .53), 'char'); bx(.07, .04, .56, (-.25 if s > 0 else .25, -.99, .66), 'falu', rot=(0, 45, 0), mid=True)
BX = NX[3]
with K.on(63.4, -112.9, .1, rz=-90): truck(); wall(0, 0, 2, 5.2, 2)
with K.on(BX, NY):
    house(open_=True); yard('ben'); gap()
    with K.at(2.1, 0, .15):                                    # inside the garage: a bed sheet, a projector, a bench, a machine that talks
        bx(4.6, 5.6, .06, (0, -.9, -.12), 'stone2'); bx(4.6, .1, 2.6, (0, 1.95, 0), 'walnut'); bx(3.9, .05, 1.95, (0, 1.8, .6), 'paper')
        with K.part('voice', 0, 1.72, 1.62):
            for i in range(11): h = .3 + 1.25 * abs(math.sin(i * 1.13) * math.sin(i * .43 + .5)); bx(.17, .05, h, (-1.55 + i * .31, 0, -h / 2), 'orange', glow=.5, m='led')
        bx(3.0, .75, .07, (.55, .2, .86), 'oak'); [bx(.08, .6, .86, (.55 + s * 1.35, .2, 0), 'graph') for s in (1, -1)]
        bx(.62, .42, .04, (1.0, .15, .93), 'silver'); bx(.62, .04, .42, (1.0, .38, .95), 'graph', rot=(-14, 0, 0)); bx(.52, .02, .33, (1.0, .345, 1.0), 'candle', rot=(-14, 0, 0), glow=1, m='led')
        for i, (x, z) in enumerate(((-.5, .93), (-.12, .93), (-.32, 1.2))): bx(.3, .24, .25, (x, .25, z), ('mustard', 'duck', 'terracotta')[i])
        wall(.55, .2, 3, .8);
        with K.part('inside'): K.lamp(.3, -1.2, 2.35, r=9, p=1.5); K.lamp(.5, -4.6, 2.2, r=9, p=1.2); K.lamp(1.0, .1, 1.25, r=4, p=.8)
        bx(.9, .16, .07, (.3, -1.2, 2.42), 'lamp', glow=1, m='led')
        for i in range(3): bx(.5, .42, .4, (-1.95, .6 - i * .5, 0), '#c99f6b')
        # the board that counts, over the door
        bx(5.1, .18, 2.0, (0, -5.1, 2.36), 'graph'); [bx(5.3, .24, .1, (0, -5.1, z), 'orange') for z in (2.3, 4.36)]; [bx(.1, 1.1, .1, (s * 2.1, -4.55, z), 'graph') for s in (1, -1) for z in (2.6, 4.0)]
        with K.part('board', 0, -5.22, 3.36): K.counter('sales', 4.8, 1.12, (0, 0, .26))
        K.text('ANNUAL RUN RATE', .5, .04, (0, -5.22, 2.74), col='paper', font='cond', space=1.12)
        with K.part('door', 0, -4.02, 0): bx(4.3, .1, 2.24, (0, 0, 0), 'paper'); [bx(4.3, .05, .05, (0, -.06, i * .55), 'stone2') for i in range(1, 4)]; [bx(.72, .06, .28, (-1.56 + i * 1.04, -.04, 1.78), 'glass') for i in range(4)]
    K.act('door', 'keys', when='ring', wait=OPEN, keys=[{'t': 0, 'at': (0, 0, 0), 'show': 1}, {'t': 1.1, 'at': (0, .4, 2.1), 'show': 1}, {'t': 1.12, 'at': (0, .4, 2.1), 'show': 0}]); K.act('inside', 'keys', when='ring', wait=OPEN, keys=[{'t': 0, 'light': 0}, {'t': .9, 'light': 1}])
    K.act('voice', 'keys', loop=1.35, keys=[{'t': 0, 'k': .8}, {'t': .15, 'k': 1.08}, {'t': .34, 'k': .7}, {'t': .56, 'k': 1.12}, {'t': .75, 'k': .84}, {'t': .94, 'k': 1.0}, {'t': 1.14, 'k': .66}, {'t': 1.35, 'k': .8}])
    K.act('sales', 'count', start=0, end=1040000, seconds=2.3, when='ring', wait=COUNT, before='$')
    # a place in the shade: the salesman can sit down now
    with K.at(6.75, -6.6, .04, rz=0):
        K.cyl(.05, 2.5, at=(.55, .35, 0), col='paper', n=8, b=0)
        for i in range(10): a, b = i * math.tau / 10, (i + 1) * math.tau / 10; K.mesh([(.55, .35, 2.95), (.55 + 1.5 * math.cos(a), .35 + 1.5 * math.sin(a), 2.32), (.55 + 1.5 * math.cos(b), .35 + 1.5 * math.sin(b), 2.32), (.55 + 1.5 * math.cos(b), .35 + 1.5 * math.sin(b), 2.14), (.55 + 1.5 * math.cos(a), .35 + 1.5 * math.sin(a), 2.14)], [(0, 1, 2), (1, 4, 3, 2)], col='duck' if i % 2 else 'paper', m='cloth')
        with K.at(-.15, -.05, 0, rz=28):
            for i in range(5): bx(.62, .1, .035, (0, -.28 + i * .13, .4), 'teal' if i % 2 else 'paper')
            for i in range(6): bx(.62, .035, .1, (0, .32 + i * .045, .46 + i * .125), 'teal' if i % 2 else 'paper', rot=(-20, 0, 0))
            for s in (1, -1): K.tube([(s * .33, -.32, 0), (s * .33, .3, .62), (s * .33, .62, 1.24)], .022, col='silver', n=5, round=False); K.tube([(s * .33, .42, 0), (s * .33, -.34, .42), (s * .33, -.34, .62), (s * .33, .3, .62)], .022, col='silver', n=5, round=False)
            bx(.34, .46, .03, (0, -.1, .45), 'oak'); bx(.28, .36, .01, (0, -.12, .48), 'paper')                          # his clipboard
        with K.at(-1.0, -.35, 0): K.cyl(.36, .05, at=(0, 0, .62), col='paper', n=12, b=0); K.cyl(.05, .62, col='graph', n=6, b=0)
        K.cyl(.09, .26, at=(-1.05, -.38, .67), col='lamp', n=10, b=0)                                                # lemonade
        bx(.62, .42, .4, (.55, -.75, 0), 'duck'); bx(.66, .46, .08, (.55, -.75, .4), 'paper')
# ---------- the street: gate, poles, wires, the signals that run on them
for side, turn in ((5.4, 90), (-5.4, 90)):
    x, y, h, _ = road_at(835.5, side)
    with K.at(x, y, ground(x, y), rz=-90):
        bx(3.4, .5, 1.5, col='brick'); bx(3.6, .66, .16, (0, 0, 1.5), 'stone'); [bx(.75, .75, 2.05, (s * 1.75, 0, 0), 'brick') for s in (1, -1)]; [bx(.9, .9, .16, (s * 1.75, 0, 2.05), 'stone') for s in (1, -1)]
        wall(0, 0, 4.3, .8, 2)
        if side > 0: K.text('TEXAS', 1.0, d=.1, at=(0, -.3, .78), col='paper', font='bold', space=1.08)
        if side < 0: [bx(.7, .4, .4, (-1.2 + i * .8, -.6, 0), SCRUB) for i in range(4)]
PX, PY = (31.5, 42.5, 53.5, 64.5), -125.4         # they stand between the lawns, so that the street stays open as far as the water tower
def wire(a, b, sag=.5, r=.022, n=7): K.tube([tuple(Vector(a).lerp(Vector(b), i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n)))) for i in range(n + 1)], r, col='char', n=3, round=False)
def pole():
    K.cyl(.17, 8.9, r2=.12, col='walnut', n=8, b=0); bx(.14, 2.5, .16, (0, 0, 8.2), 'walnut'); bx(.12, 1.7, .14, (0, 0, 7.4), 'walnut'); [bx(.1, .1, .2, (0, q, 8.36), 'paper') for q in (-1.1, -.4, .4, 1.1)]
for i, x in enumerate(PX):
    z = ground(x, PY)
    with K.at(x, PY, z):
        pole(); wall(0, 0, .5, 0, 9); K.cyl(.26, .8, at=(.36, -.2, 6.2), col='silver', n=10, b=0) if i % 2 else None
    if i: [wire((PX[i - 1], PY + q, ground(PX[i - 1], PY) + 8.5), (x, PY + q, z + 8.5)) for q in (-1.1, -.4, .4, 1.1)]
[wire((64.5, PY + q, ground(64.5, PY) + 8.5), (77.2, -128.4 + q * .5, ground(81, -129) + 3.5), .3) for q in (-1.1, 1.1)]       # and on to the office
for n, x, y, rz, _ in HOUSES + [('ben', BX, NY, 0, 0)]:
    s = 1 if rz == 0 else -1; p = min(PX, key=lambda v: abs(v - (x - 5.5))) ; wire((p, PY, ground(p, PY) + 7.5), (x + 2.1 * s, y - 3.6 * s, ground(x, y) + 4.7), .35)
line = lambda x: (x, PY + 1.1, ground(x, PY) + 8.55); START = (BX + 2.1, NY - 3.5, 26.8)
way = [START, line(64.5), line(53.5), line(42.5), line(31.5)]; way += way[-2:0:-1]                                  # one call after the other runs along the wire, and back
with K.part('call1', *START): K.ball(.17, col='candle', n=2, glow=1, m='led'); K.lamp(0, 0, 0, r=5, p=1)
K.act('call1', 'path', points=way, seconds=6); K.act('call1', 'keys', when='ring', keys=[{'t': 0, 'show': 0}, {'t': OPEN + .6, 'show': 0}, {'t': OPEN + .62, 'show': 1}])
# the wire goes on along the road, out of Texas, and one light runs ahead of the car
OUT = [(77.2, -128.4)] + [tuple(float(v) for v in road_at(s, q)[:2]) for s, q in ((891, 7.6), (906, 7.8), (922, 6.4), (939, 6.2))]; top = lambda p: ground(*p) + (4.5 if p is OUT[0] else 8.5)
for i, p in enumerate(OUT):
    if i:
        with K.at(*p, ground(*p), rz=road_at((0, 891, 906, 922, 939)[i], 0)[3]): pole(); wall(0, 0, .5, 0, 9)
        [wire((OUT[i - 1][0], OUT[i - 1][1], top(OUT[i - 1]) + q), (*p, top(p) + q), .45) for q in ((0, -.8) if i > 1 else (0,))]
with K.part('call2', *START): K.ball(.24, col='orange', n=2, glow=1, m='led'); K.lamp(0, 0, 0, r=7, p=1.2)
K.act('call2', 'path', points=[START, (*OUT[0], top(OUT[0]))] + [(*p, top(p)) for p in OUT[1:]], seconds=5.2, loop=False, when=876); K.act('call2', 'keys', when=876, keys=[{'t': 0, 'show': 0}, {'t': .02, 'show': 1}, {'t': 5.2, 'show': 1}, {'t': 5.25, 'show': 0}])
x, y, h, t = road_at(913, 5.7)
with K.on(x, y, rz=t):                                         # where he goes next
    for q in (-1.4, 1.4): bx(.14, .14, 3.5, (q, .14, -.4), 'steel')
    K.plate(4.3, 1.6, .1, .16, at=(0, 0, 2.3), col='white', b=0); K.plate(4.12, 1.42, .1, .12, at=(0, -.05, 2.3), col='#2f7a4d', b=0); K.text('Utah', .98, .05, (-.5, -.13, 2.33), col='white', font='cond', space=1.05)
    with K.at(1.45, -.13, 2.28, k=.85): bx(.12, .05, .66, (0, 0, -.32), 'white'); K.slab([(-.27, .2), (.27, .2), (0, .56)], .05, col='white', b=0)
wall(x, y, 3.2, .4, 3)

# ---------- the office at the end of the street
with K.on(81.3, -129.6, rz=180):
    bx(9.4, 6.6, 3.1, (0, .6, 0), 'cream'); bx(9.8, 7.4, .34, (0, .4, 3.1), 'graph'); bx(9.9, .12, .3, (0, -3.3, 3.12), 'orange'); bx(1.2, .1, 2.2, (-3.2, -2.74, .05), 'graph'); pane(.8, .8, 4.6, 1.7, -2.72, 'office'); K.lamp(.8, -3.4, 2.6, r=7, p=.8); bx(1.6, 1.4, .8, (2.6, 1.4, 3.44), 'silver')
    bx(12.6, 4.4, .08, (-2.2, -5.5, -.02), 'asphalt'); wall(0, .6, 9.6, 6.8)
    for i in range(2):
        with K.at(-4.6 - i * 2.5, -5.2, .06, rz=180): truck(); wall(0, 0, 2, 5.2, 2)
with K.on(90.2, -126.2):
    with K.at(rz=-90):                    # the sign faces those who come
        [(bx(.16, .16, 4.3, (s * 1.35, 0, 0), 'graph'), wall(s * 1.35, 0, .4)) for s in (1, -1)]; bx(3.3, .3, 1.75, (0, 0, 2.9), 'paper'); bx(3.5, .34, .12, (0, 0, 2.84), 'falu'); bx(3.5, .34, .12, (0, 0, 4.62), 'falu')
        for a in (0, 180):
            with K.at(rz=a): K.text('PEST', .68, d=.05, at=(0, -.17, 4.12), col='char', font='bold'); K.text('CONTROL', .72, d=.05, at=(0, -.17, 3.36), col='falu', font='cond')

# the water tower closes the street
with K.on(108.5, -121.6, k=1.2):
    H = 9.4; wall(0, 0, 5.2, 0, 9)
    for i in range(6): a = i * math.tau / 6 + .3; K.tube([(2.9 * math.cos(a), 2.9 * math.sin(a), -1.2), (2.1 * math.cos(a), 2.1 * math.sin(a), H)], .13, col='silver', n=6, round=False)
    for z, r in ((2.4, 2.63), (5.0, 2.36)): K.tube([(r * math.cos(i * math.tau / 6 + .3), r * math.sin(i * math.tau / 6 + .3), z) for i in range(6)], .06, col='silver', n=5, round=False, closed=True)
    K.cyl(.35, H, col='silver', n=8, b=0); K.lathe([(.3, H - .9), (1.7, H - .3), (2.55, H + .5), (2.6, H + 2.5), (1.9, H + 3.3), (.25, H + 3.9), (.2, H + 4.2), (0, H + 4.2)], col='paper', n=24); K.lathe([(2.6, H + .45), (3.05, H + .45), (3.05, H + .58), (2.6, H + .58)], col='graph', n=24); K.tube([(3.02 * math.cos(i * math.tau / 20), 3.02 * math.sin(i * math.tau / 20), H + 1.35) for i in range(20)], .03, col='graph', n=4, round=False, closed=True)
    pts = [((1.0 if i % 2 == 0 else .4) * math.sin(i * math.pi / 5), (1.0 if i % 2 == 0 else .4) * math.cos(i * math.pi / 5)) for i in range(10)]
    for a in (-90, 90, 0):
        with K.at(0, 0, H + 1.72, rz=a): K.slab(pts, .1, at=(0, -2.62, 0), col='falu', b=0)

# the last phone on the way out: the machine is still on the line
x, y, h, t = road_at(901, -5.6)
with K.on(x, y, rz=t + 90):
    wall(0, 0, 1.25, 1.25); bx(1.15, 1.15, .14, col='concrete'); [bx(.09, .09, 2.35, (sx * .5, sy * .5, .14), 'teal') for sx in (1, -1) for sy in (1, -1)]; bx(1.2, 1.2, .3, (0, 0, 2.4), 'paper'); bx(1.26, 1.26, .08, (0, 0, 2.7), 'teal'); [bx(1.0, .05, .07, (0, .5, z), 'teal') for z in (.9, 1.7)]; [bx(.05, 1.0, .07, (s * .5, 0, z), 'teal') for z in (.9, 1.7) for s in (1, -1)]; bx(.42, .2, .7, (0, .4, 1.15), 'black'); K.lamp(0, 0, 2.3, r=6, p=1)
    with K.part('receiver', 0, .18, 1.35): K.tube([(0, .05, 0), (.02, 0, -.3), (0, 0, -.55)], .018, col='char', n=5); bx(.09, .09, .34, (0, 0, -.9), 'falu'); bx(.12, .17, .11, (0, -.05, -.62), 'falu'); bx(.12, .17, .11, (0, -.05, -.96), 'falu')
K.act('receiver', 'swing', axis=(1, 0, 0), by=14, seconds=2.2)

# ---------- the closed warehouse, open to the sea
W = region('desert')['pads'][0]; PUMP = (116, -89)
with K.on(*W['at'], rz=W['rz']):
    bx(13.4, 9.6, .22, (0, .2, -.1), 'concrete'); [wall(s * 4.1, -4.2, 4.4, .4, 4) for s in (1, -1)]; [wall(s * 6.3, 0, .4, 8.4, 4) for s in (1, -1)]; [wall(s * 3.6, 1.4, 4, 1.1, 3) for s in (1, -1)]
    def rib(w, h, at, rz=0, col='silver'):
        with K.at(*at, rz=rz): bx(w, .1, h, col=col); [bx(.09, .09, h, (-w / 2 + (i + .5) * w / round(w / .62), -.07, 0), 'steel') for i in range(round(w / .62))]
    rib(4.4, 3.6, (-4.1, -4.2, .1)); rib(4.4, 3.6, (4.1, -4.2, .1)); rib(3.8, .5, (0, -4.2, 3.2)); [rib(8.4, 3.6, (s * 6.3, 0, .1), 90 * s) for s in (1, -1)]
    K.slab([(-6.35, 3.7), (6.35, 3.7), (0, 5.7)], .12, at=(0, -4.2, 0), col='silver', b=0); K.slab(chevron(12.6, 3.7, 17.5, .4, .14), 9.2, col='brick2', b=0)
    for y in (4.1, 0): [bx(.2, .2, 3.6, (s * 6.1, y, .1), 'graph') for s in (1, -1)]; bx(12.4, .18, .22, (0, y, 3.6), 'graph')
    bx(8.2, .14, .16, (2.0, -4.42, 3.72), 'graph');                                # the gate rolls aside for whoever comes down the track
    with K.part('gate', 0, -4.45, .12): rib(4.0, 3.5, (0, 0, 0), col='rose')
    for q, (x, y) in enumerate(((-3.6, 1.4), (3.6, 1.4))):
        with K.at(x, y, .12):
            [bx(.1, 1.0, 2.7, (s * 1.95, 0, 0), 'graph') for s in (1, 0, -1)]
            for z in (.1, 1.0, 1.9):
                bx(4.0, 1.0, .07, (0, 0, z), 'oak')
                for i in range(4):
                    if (q, z, i) in ((0, 1.9, 2), (1, 1.0, 3), (1, 1.9, 0)): continue
                    bx(.72, .74, .62, (-1.45 + i * .96, 0, z + .07), ('pine', 'hay', 'oak')[(i + q + int(z * 2)) % 3]); bx(.34, .02, .2, (-1.45 + i * .96, -.385, z + .28), 'paper')
    with K.at(-.1, -1.3, .12, rz=8, k=1.35):                              # one crate is still empty
        s = 1.5; bx(s, s, .06, col='pine'); [bx(s, .06, s * .62, (0, q * s / 2, 0), 'pine') for q in (1, -1)]; [bx(.06, s, s * .62, (q * s / 2, 0, 0), 'pine') for q in (1, -1)]; bx(1.46, .03, .54, (0, -s / 2 - .05, .2), 'paper'); K.text('NEXT', .52, d=.05, at=(0, -s / 2 - .09, .44), col='char', font='cond'); bx(s, .06, s * .62, (1.15, .1, 0), 'pine', rot=(0, 0, 70))
        K.lamp(0, 0, 2.05, r=8, p=1.4)
    K.cyl(.015, .7, at=(0, .4, 3.0), col='char', n=4, b=0); K.lathe([(.05, 3.0), (.32, 2.78), (.3, 2.76), (0, 2.9)], at=(0, .4, .1), col='graph', n=12); K.ball(.09, at=(0, .4, 2.84), col='lamp', n=1, glow=1, m='led'); K.lamp(-5.6, -4.7, 3.3, r=6, p=1); bx(.3, .3, .16, (-5.6, -4.5, 3.3), 'graph')
    with K.part('sheet', -6.42, .2, 3.6, rz=0): bx(.07, 2.3, 2.9, (-.05, 0, -2.95), 'silver'); [bx(.08, .08, 2.9, (-.1, -1 + i * .5, -2.95), 'steel') for i in range(5)]
    for x, y, k in ((-4.6, -6.3, .8), (-3.7, -6.6, .6), (5.6, -6.1, .7)): bx(k, k, k * .8, (x, y, 0), 'pine', rot=(0, 0, 20 * x))
    K.cyl(.3, .85, at=(4.5, -6.2, 0), col='falu', n=12, b=0); K.cyl(.3, .85, at=(-6.2, -5.4, 0), col='teal', n=12, b=0)
K.act('gate', 'keys', when='observatory', keys=[{'t': 0, 'at': (0, 0, 0)}, {'t': 1.8, 'at': (3.95, 0, 0)}])   # nobody drives there in the ride: shut on the ride, open in the still
K.act('sheet', 'swing', axis=(0, 1, 0), by=9, seconds=1.9)

# behind the last house a pump nods by itself: the shape one drives toward on the way out
with K.on(*PUMP, rz=42, k=1.15):
    bx(2.0, 5.6, .3, (0, -.2, -.6), 'concrete'); bx(2.0, 5.6, .5, (0, -.2, -1.05), 'concrete'); wall(0, 0, 2.2, 5.8, 4)
    for s in (1, -1): K.tube([(s * .75, .9, -.3), (s * .12, 0, 3.55)], .11, col='graph', n=5, round=False); K.tube([(s * .75, -.9, -.3), (s * .12, 0, 3.55)], .11, col='graph', n=5, round=False)
    bx(1.0, 1.3, 1.1, (0, -2.3, -.3), 'teal')
    with K.part('pump', 0, 0, 3.6):
        bx(.3, 5.6, .42, (0, 0, -.1), 'falu'); K.slab([(-.2, -1.0), (.35, -.95), (.62, -.2), (.55, .55), (.2, 1.0), (-.1, 1.0)], .42, at=(0, 2.9, 0), rot=(0, 0, 90), col='falu', b=0); bx(.9, .8, 1.0, (0, -2.7, -.75), 'graph'); K.cyl(.035, 2.8, at=(0, 3.45, -3.7), col='silver', n=5, b=0)
K.act('pump', 'swing', axis=(1, 0, 0), by=13, seconds=4.8)

# dry land around it: mesquite, straw and two palms, nothing that turns red
for x, y in ((31.2, -109.2), (87.4, -108.2)): K.tree('palm', x, y, .95)
K.scatter('mesquite', 104, -122, 12, 5, away=5, seed=4, k=.8); K.scatter('mesquite', 58, -93, 26, 9, away=4, seed=5, k=.8); K.scatter('bush', 100, -114, 18, 9, away=3.4, seed=6, k=.6); K.scatter('bush', 60, -137, 24, 10, away=4, seed=8, k=.7)
print('parts', len([n for n in K.nodes if n != 'static'])); K.save()
