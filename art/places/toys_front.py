"""A house that is only a front, the robot that holds it up from behind, and the stage on which it falls around the car.

    python places/toys_front.py       writes build/toys_front.npz

The front stands on its lower edge, where it turns when it falls, and looks to -y. src/world/toys/front.js uses the same measures.
Everything has its place on the floor here, only so that nothing stands in the light of anything else.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0]); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from shed_bits import *
from shed_house import letters

k = Kit('toys_front', alone=True, later=True)
WALL, TRIM, ROOF, BOX, PLY, EDGE, BATTEN, SLAT, TAPE = '#c23a2b', '#fff6e4', '#34435f', '#3f7f86', '#e8bd82', '#d8a469', '#a8733f', '#f0d6a4', '#ff5a14'
DECK = ('#6a5148', '#735950', '#614a43', '#7a6054')
HALF, EAVES, RIDGE, THICK, LOW = 3.5, 3.76, 5.2, .09, -.05                     # meters: half its width, where the roof begins and ends, the plywood, and its lower edge
GAP, SILL, HEAD = 2.7, .8, 3.78                                                 # its window: half the width, the lower and the upper edge. It has to be larger than the car
CHIMNEY = (-1.75, -1.12)


# ---------- the house ----------
roof = lambda x: RIDGE - (RIDGE - EAVES) * abs(x) / HALF
top = lambda x: RIDGE + .04 if CHIMNEY[0] < x < CHIMNEY[1] else roof(x)
HOLE = ((-GAP, GAP, SILL, lambda x: HEAD),)

def painted(k, outline, y, col, **kw):
    """Something cut out of paper or plywood that looks to the road: an (x, z) outline, seen only from there."""
    k.mesh([(a, y, b) for a, b in outline], [tuple(range(len(outline)))], col=col, m='sign', keep=True, smooth=0, **kw)

def round_(r, x=0, z=0, n=12): return [(x + r * math.cos(a), z + r * math.sin(a)) for a in (i * math.tau / n for i in range(n))]

def sheet(k):
    """The painted side, and an edge that shows how thin all of it is."""
    with k.at(0, -THICK / 2): wall(k, -HALF, HALF, top, HOLE, (*CHIMNEY, 0), LOW, THICK, 1.3, WALL, 'boards', EDGE)
    line = [(-HALF, LOW), (-HALF, EAVES), (CHIMNEY[0], roof(CHIMNEY[0])), (CHIMNEY[0], RIDGE + .04), (CHIMNEY[1], RIDGE + .04), (CHIMNEY[1], roof(CHIMNEY[1])), (0, RIDGE), (HALF, EAVES), (HALF, LOW)]
    for (a, b), (c, d) in zip(line, line[1:]): k.mesh([(a, -THICK / 2, b), (a, THICK / 2, b), (c, THICK / 2, d), (c, -THICK / 2, d)], [(0, 1, 2, 3)], col=EDGE, m='wood', smooth=0, keep=True)

def paint(k):
    """What makes a house of it, seen from the road."""
    y = -THICK / 2; x0, x1 = CHIMNEY; high = (roof(x0) + RIDGE) / 2
    lath(k, (x0 - .02, high), (x1 + .02, high), RIDGE - roof(x0) + .10, .05, y, 'brick', m='brick'); lath(k, (x0 - .09, RIDGE - .02), (x1 + .09, RIDGE - .02), .16, .10, y, TRIM)
    for s in (1, -1):
        for i in range(8): x = s * (HALF + .06) * (1 - (i + .5) / 8); painted(k, round_(.21, x, roof(x) - .30, 8), y - .03, TRIM)             # wooden lace below the roof
        lath(k, (s * (HALF + .18), EAVES - .15), (0, RIDGE - .07), .32, .09, y, ROOF)
        lath(k, (s * (GAP + .09), SILL - .1), (s * (GAP + .09), HEAD + .18), .18, .06, y, TRIM)
        lath(k, (s * (HALF - .08), LOW), (s * (HALF - .08), EAVES - .1), .16, .06, y, TRIM)
    lath(k, (-GAP - .18, HEAD + .09), (GAP + .18, HEAD + .09), .18, .06, y, TRIM); lath(k, (-GAP - .26, SILL - .08), (GAP + .26, SILL - .08), .16, .12, y, TRIM)
    lath(k, (-HALF, .08), (HALF, .08), .26, .05, y, '#b9b2a6', m='stone')

def flowers(k):
    """Cut out of plywood too, like everything here."""
    q = random.Random(4); y = -THICK / 2; lath(k, (-1.9, .40), (1.9, .40), .28, .14, y, BOX)
    painted(k, [(-1.9, .5)] + [(-1.9 + 3.8 * i / 16, .78 if i % 2 else .58) for i in range(17)] + [(1.9, .5)], y - .15, '#4f8a35')
    for i in range(9): painted(k, round_(q.uniform(.11, .14), -1.72 + 3.44 * i / 8, .69 + q.uniform(-.05, .05), 6), y - .17, ('#fff6e4', '#f7b52c', '#f58aa0')[i % 3])

def attic(k):
    """A little window under the roof. Somebody has left the light on."""
    y = -THICK / 2; z = 4.36; painted(k, round_(.40, 0, z, 14), y - .03, TRIM); painted(k, round_(.29, 0, z, 14), y - .04, '#ffd070', glow=.8)
    lath(k, (-.29, z), (.29, z), .07, .02, y - .04, TRIM); lath(k, (0, z - .29), (0, z + .29), .07, .02, y - .04, TRIM)

with k.node('front', (0, 9, 0)): sheet(k); paint(k); flowers(k); attic(k)
with k.node('back', (0, 5.5, .2), (90, 0, 0)), k.at(0, THICK / 2, rz=180):         # the truth about it. The words are upside down, until it lies there
    wall(k, -HALF, HALF, lambda x: top(-x), HOLE, (*(-c for c in CHIMNEY), 0), LOW, 0, 1.3, PLY, 'wood', glow=.22)
    for s in (1, -1): lath(k, (s * 3.1, 0), (s * 3.1, 3.78), .16, .06, 0, BATTEN); lath(k, (s * 3.2, 3.80), (0, 5.06), .14, .05, 0, BATTEN)
    lath(k, (-3.4, .40), (3.4, .40), .16, .07, 0, BATTEN); lath(k, (-3.1, 3.90), (3.1, 3.90), .16, .07, 0, BATTEN)
    with k.at(0, 0, 4.30, ry=180): letters(k, 'THIS SIDE UP', .40, (0, -.012, 0), '#3c2a20', 1.5, 5, .015, 0)
    for x, z, turn in ((3.1, 3.84, 40), (-3.1, 3.84, -35), (3.1, .40, -50), (-3.1, .40, 45)):
        with k.at(0, -.072): painted(k, [(x + a * math.cos(math.radians(turn)) - b * math.sin(math.radians(turn)), z + a * math.sin(math.radians(turn)) + b * math.cos(math.radians(turn))) for a, b in ((-.3, -.08), (.3, -.08), (.3, .08), (-.3, .08))], 0, TAPE)


# ---------- what holds it up ----------
with k.node('slat', (-6, 4, .5)): block(k, .16, .10, 1, col=SLAT, m='wood', skip='')               # one meter of it. The page makes it longer, and bends it out of several
with k.node('tape', (-7, 4, 1.5)):                                               # wound around the upper end of a slat, with a loose end
    block(k, .24, .18, .26, (0, 0, -.16), col=TAPE, m='sign', skip='')
    P = [(.10, 0, 0), (.16, -.03, -.16), (.13, .02, -.36), (.20, -.02, -.56)]; both(k, [(x, y + s * .055, z) for x, y, z in P for s in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(3)], col=TAPE, m='sign')

with k.node('robot', (-9, 0, 0)), k.at(k=1.45):
    track = [(-.31, .07), (-.24, 0), (.24, 0), (.31, .07), (.31, .19), (.24, .27), (-.24, .27), (-.31, .19)]
    for s in (1, -1):
        with k.at(s * .26, 0, 0, rz=90): k.slab(track, .20, col='char', b=0)
        for y in (-.19, 0, .19): k.cyl(.065, .02, (s * .365, y, .135), (0, 90 * s, 0), 'orange', b=0, n=8)
    k.box(.54, .44, .54, (0, 0, .27), col='white', b=.06, seg=1, gloss=.4, top=(.86, .9)); k.box(.34, .02, .24, (0, -.215, .42), (4, 0, 0), 'navy', b=0, m='sign')
    for i, c in enumerate(('#8fe0a0', 'orange', '#8fe0a0')): k.box(.07, .02, .05 + .05 * (i % 2), (-.10 + .10 * i, -.232, .47), (4, 0, 0), c, b=0, m='led', glow=.9)
    for s in (1, -1): k.ball(.095, (s * .29, 0, .70), col='orange', n=1)
    k.cyl(.09, .10, (0, 0, .79), col='steel', b=0, n=8, m='metal')
with k.node('head', (-9, -5, 1)), k.at(k=1.45):                                   # it turns on its neck
    k.box(.76, .50, .50, (0, 0, .02), col='white', b=.08, seg=1, gloss=.4); k.box(.62, .03, .35, (0, -.245, .095), col='#15283c', b=0, m='sign')
    for s in (1, -1): k.cyl(.10, .06, (s * .40, 0, .27), (0, 90, 0), 'orange', b=0, n=8, mid=True)
    rod(k, (.18, .05, .50), (.23, .07, .76), .02, 'steel', 4); k.ball(.06, (.23, .07, .80), col='orange', n=1, m='led', glow=.8)
with k.node('eyes', (-9, -9, 1)), k.at(k=1.45):
    for s in (1, -1): k.cyl(.10, .03, (s * .15, -.285, 0), (90, 0, 0), 'signal', b=0, n=10, mid=True, m='sign', glow=1)
with k.node('arm', (-6, -9, .5)), k.at(k=1.45): rod(k, (0, 0, 0), (0, 0, .5), .05, 'steel', 6); k.ball(.095, (0, 0, .5), col='orange', n=1)       # from the shoulder to the elbow, and once more from there to the hand


# ---------- the stage ----------
with k.node('stage', (2, -6, 1.75)):
    q = random.Random(2); V0, V1 = -2.0, 4.45; rows = 14; step = (V1 - V0) / rows
    for i in range(rows): block(k, 7.4 + q.uniform(-.12, .12), step - .035, .09, (q.uniform(-.05, .05), -(V0 + (i + .5) * step), -.09), col=q.choice(DECK), m='wood', skip='bk', sub=2.4)
    block(k, 7.2, V1 - V0 - .1, .04, (0, -(V0 + V1) / 2, -.13), col='#2e2420', skip='bfklr')
    for a, b in (((-3.55, 2.0), (-3.55, -4.4)), ((3.55, 2.0), (-3.55, 2.0))): k.mesh([(a[0], a[1], -.08), (b[0], b[1], -.08), (b[0], b[1], -1.7), (a[0], a[1], -1.7)], [(0, 3, 2, 1)], col='#54423c', m='boards', keep=True, smooth=0)
    for i in range(5): block(k, 7.1 - i * .25, .40, .08, (0, -4.45 - (i + .5) * .44, -.10 - (i + .5) * .09), col=q.choice(DECK), m='wood', skip='bk', sub=2.4)                       # down to the edge of the road
    with k.at(0, -2.25, .03):                                                    # here, please
        for r, z, c in ((1.12, 0, '#b98f5c'), (1, .012, '#f0c983')): patch(k, [(2.9 * r * math.cos(a), 1.9 * r * math.sin(a)) for a in (i * math.tau / 28 for i in range(28))], (0, 0, z), col=c, m='sign', glow=.2)
        for s in (1, -1):
            with k.at(0, 0, .034 + .01 * s, rz=s * 33): patch(k, [(-2.25, -.17), (2.25, -.17), (2.25, .17), (-2.25, .17)], col=TAPE, m='sign')
with k.node('lamp', (9, 0, 0)):
    for a in (90, 210, 330): rod(k, (0, 0, 2.9), (.75 * math.cos(math.radians(a)), .75 * math.sin(math.radians(a)), 0), .04, 'char', 4)
    k.cyl(.07, .5, (0, 0, 2.85), col='steel', b=0, n=8, m='metal')
    with k.at(0, 0, 3.5, rx=38):
        k.cyl(.33, .62, (0, .12, 0), (90, 0, 0), 'char', b=0, n=12, mid=True); k.cyl(.27, .02, (0, -.20, 0), (90, 0, 0), '#ffe9b8', b=0, n=12, mid=True, m='led', glow=1)
        for a in (0, 90, 180, 270):
            with k.at(0, -.2, 0, ry=a): both(k, [(-.24, 0, .30), (.24, 0, .30), (.34, -.30, .52), (-.34, -.30, .52)], [(0, 1, 2, 3)], col='char')

if __name__ == '__main__': k.save()
