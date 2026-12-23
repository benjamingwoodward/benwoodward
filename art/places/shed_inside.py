"""Inside the workshop: the long bench, the tool wall, shelves full of parts, the 3D printer and the corner with the stove.

Same space as shed_house.py. The road looks in from the front and from above, so everything that matters stands against the back wall below 2.8 m.
"""
from shed_bits import *
from shed_house import BEAM, CREAM, D, EAVE, FLOOR, RIDGE, TEAL, TOOTH, W, lath, letters, roofline
import shed_arm

WALL, BENCH, TOP = D / 2 - .10, (-2.55, 3.30), FLOOR + .93                  # face of the inner wall, ends of the bench, its height
PAINTS = ('#d9a441', '#2f6b6a', '#cdb98f', '#b5533c', '#8fb0b8', '#e2c48a', '#7f8f5f', '#d8cbb2')
STEEL = dict(col='silver', m='metal', gloss=.6)


# ---------- the wall ----------
def lining(k):
    """Whitewashed boards on the back wall. They throw the light of the lamps back."""
    q = random.Random(6)
    for i in range(15): k.box(W - .30, .022, .218, (0, WALL + .012, FLOOR + i * .222), col=q.choice(('#e6d6b6', '#dfcda9', '#ead9ba', '#dccaa8')), b=0, sub=.8, m='boards', j=.02)

def grown(P, d=.016):
    """An outline a little larger, for the painted shadow behind a tool."""
    c = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)); out = []
    for x, z in P: v = math.hypot(x - c[0], z - c[1]) or 1; out.append((x + (x - c[0]) / v * d, z + (z - c[1]) / v * d))
    return out

def hang(k, x, z, parts, tilt=0, shadow=True, tool=True):
    """A flat tool on its hook. parts: (outline, thickness, color, material). Its place on the board is painted, so that everybody sees what is missing."""
    with k.at(x, 0, z, ry=tilt):
        for P, d, c, m in parts:
            if shadow: k.slab(grown(P), .003, (0, -.0015, 0), col='#3d6a66', b=0)
            if tool: k.slab(P, d, (0, -.022 - d / 2, 0), col=c, b=min(.004, d * .3), seg=1, m=m, gloss=.6 if m == 'metal' else .3, j=.04)
        if tool: k.cyl(.005, .05, (0, 0, -.004), (90, 0, 0), 'iron', n=5, b=0)

def spanner(L, w=1.):
    a = .013 * w; return [(-a, -L), (a, -L), (a, -.065 * w), (.036 * w, -.045 * w), (.036 * w, 0), (.016 * w, .014 * w), (.013 * w, -.018 * w), (-.013 * w, -.018 * w), (-.016 * w, .014 * w), (-.036 * w, 0), (-.036 * w, -.045 * w), (-a, -.065 * w)]

def tool_wall(k, x=1.05, z0=1.46, w=4.2, h=1.08):
    """Pegboard with the shadow of every tool. One place is empty: that wrench lies next to the big arm outside."""
    with k.at(x, WALL - .012, z0 + h / 2):
        k.box(w, .02, h, (0, .0, 0), col='#b9d3c1', b=0, sub=.6, mid=True); [lath(k, a, b, .05, .03, -.01, '#a9774a') for a, b in (((-w / 2, -h / 2), (w / 2, -h / 2)), ((-w / 2, h / 2), (w / 2, h / 2)), ((-w / 2, -h / 2), (-w / 2, h / 2)), ((w / 2, -h / 2), (w / 2, h / 2)))]
        with k.small():
            V, F = [], []
            for i in range(41):
                for j in range(10): u, v, b = -w / 2 + .10 + i * .1, -h / 2 + .09 + j * .1, len(V); V += [(u - .006, 0, v - .006), (u + .006, 0, v - .006), (u + .006, 0, v + .006), (u - .006, 0, v + .006)]; F.append((b, b + 1, b + 2, b + 3))
            k.mesh(V, F, (0, -.0108, 0), col='#5f8078', keep=True, smooth=0)
        with k.at(0, -.0115, 0):
            wood, iron = '#b9793f', 'silver'
            for i in range(6): hang(k, -1.94 + i * .115, .44, [(spanner(.20 + .035 * i, .8 + .08 * i), .012, iron, 'metal')])
            hang(k, -1.10, .42, [(spanner(.74, 2.1), .02, iron, 'metal')], tool=False)                                     # the empty place
            handle = [(-.016, .02), (.016, .02), (.021, -.36), (-.021, -.36)]
            hang(k, -.80, .40, [(handle, .026, wood, 'wood'), ([(-.115, .01), (-.115, .062), (-.02, .066), (.05, .056), (.125, .012), (.045, .010)], .034, '#5b5e66', 'metal')])
            hang(k, -.52, .40, [(handle, .026, wood, 'wood'), ([(-.095, -.012), (-.095, .088), (.095, .088), (.095, -.012)], .075, '#c9975c', 'wood')])
            hang(k, -.18, .43, [([(.0, .0), (.58, -.045), (.58, -.085), (0, -.17)], .005, '#c9ccd0', 'metal'), ([(-.15, .02), (-.02, .03), (.01, .0), (.01, -.16), (-.05, -.20), (-.14, -.17), (-.17, -.06)], .026, 'orange', 'wood')], 6)
            hang(k, -.16, .13, [([(-.03, .03), (.50, .03), (.50, -.11), (.475, -.11), (.475, .005), (-.005, .005), (-.005, -.11), (-.03, -.11)], .012, '#3a6fa8', 'metal'), ([(-.005, -.105), (.475, -.105), (.475, -.118), (-.005, -.118)], .003, iron, 'metal'), ([(-.15, .03), (-.03, .03), (-.03, -.12), (-.10, -.15), (-.15, -.10)], .026, 'char', 'plain')])
            for i, (c, L) in enumerate((('red', .24), ('red', .22), ('gold', .24), ('gold', .20), ('teal', .23), ('teal', .19), ('orange', .17))):
                X = .58 + i * .085; k.slab([(-.022, .012), (.022, .012), (.012, -L - .012), (-.012, -L - .012)], .003, (X, -.0015, .44), col='#3d6a66', b=0); k.lathe([(0, 0), (.012, 0), (.018, .025), (.015, .06), (.018, .10), (0, .11)], (X, -.030, .44 - .10), col=c, n=8, gloss=.5); k.cyl(.005, L - .10, (X, -.030, .44 - L), n=5, b=0, **STEEL)
            for i, c in enumerate(('red', '#3a6fa8', 'gold')):
                X = .62 + i * .20; hang(k, X, .09, [([(-.030, -.06), (-.014, .035), (.014, .035), (.030, -.06), (.018, -.075), (-.018, -.075)], .014, '#5b5e66', 'metal')]); [k.tube([(X + s * .012, -.03, .02), (X + s * .050, -.03, -.06), (X + s * .036, -.03, -.15)], .011, col=c, n=5, gloss=.4) for s in (1, -1)]
            hang(k, 1.27, .42, [([(-.022, .03), (.022, .03), (.022, -.30), (-.022, -.30)], .022, wood, 'wood'), ([(.022, .03), (.36, .03), (.36, -.018), (.022, -.018)], .004, iron, 'metal')])
            for i, x_ in enumerate((1.42, 1.66)): hang(k, x_, .27, [([(-.02, .03), (.17, .03), (.17, -.02), (.02, -.02), (.02, -.24), (.17, -.24), (.17, -.29), (-.02, -.29)], .022, ('red', 'orange')[i], 'metal')]); k.cyl(.009, .20, (x_ + .135, -.033, -.09), n=6, b=0, **STEEL); k.box(.10, .012, .012, (x_ + .135, -.033, -.09), **STEEL, b=0)
            k.slab(grown([(-.40, .032), (.40, .032), (.40, -.032), (-.40, -.032)]), .003, (.02, -.0015, -.40), col='#3d6a66', b=0); k.box(.80, .030, .062, (.02, -.030, -.40), col='gold', b=.005, seg=1, mid=True, gloss=.4); [k.box(.07, .034, .030, (.02 + u, -.030, -.392), col='#a8e05f', b=0, mid=True, glow=.12) for u in (0, -.28, .28)]
            k.slab(grown([(-.10, .06), (.08, .06), (.08, -.01), (.0, -.02), (.0, -.19), (-.08, -.19), (-.075, -.02), (-.10, -.02)]), .003, (-1.62, -.0015, -.22), col='#3d6a66', b=0)
            with k.at(-1.62, -.045, -.22): k.slab([(-.10, .055), (.05, .055), (.05, -.015), (-.10, -.02)], .062, col=TEAL[2], b=.012, seg=1, gloss=.4); k.slab([(-.075, -.01), (-.005, -.01), (-.012, -.13), (-.08, -.13)], .046, col='char', b=.008, seg=1); k.box(.11, .068, .055, (-.045, 0, -.185), col='orange', b=.008, seg=1); k.cyl(.020, .055, (.05, 0, .02), (0, 90, 0), 'char', n=10, b=0); k.cyl(.006, .06, (.105, 0, .02), (0, 90, 0), n=5, b=0, **STEEL)
            k.cyl(.012, .62, (.93, -.05, -.40), (0, 90, 0), wood, n=6, b=0, m='wood')                                      # rolls of tape on a rod
            for i, c in enumerate(('black', 'orange', '#3a6fa8', 'white', 'black', 'gold')): u = 1.00 + i * .092; k.lathe([(.040, 0), (.075 + .01 * (i % 2), 0), (.075 + .01 * (i % 2), .05), (.040, .05), (.040, 0)], (u, -.05, -.42), (0, 90, 0), c, n=14, gloss=.35)

def spools(k, x=1.05, z=2.70, n=9):
    """Colored wire on a rod under the top shelf. It can be pulled off from here."""
    cols = ('red', '#3b74b8', '#e3b53a', '#4f8a55', '#f0ebe0', '#e58a2b', '#1c1b1f', '#7b5a8c', 'red')
    k.cyl(.012, n * .30, (x - n * .15, WALL - .16, z), (0, 90, 0), **STEEL, n=6, b=0)
    for i in range(n):
        u = x + (i - (n - 1) / 2) * .29 - .07; r = .080 - .014 * (i * 5 % 3); c = cols[i]
        with k.at(u, WALL - .16, z, ry=90): k.cyl(r, .116, (0, 0, .012), col=c, n=14, b=0, j=.03); [k.cyl(.098, .012, (0, 0, zz), col='#d8c7a4', n=14, b=0) for zz in (0, .128)]
        if i % 3 == 1: k.tube([(u + .07, WALL - .16 - r, z), (u + .08, WALL - .25, z - .14), (u + .06, WALL - .22, z - .30)], .006, col=c, n=4)


# ---------- the bench ----------
def bench(k):
    x0, x1 = BENCH; w, mid, y = x1 - x0, (x0 + x1) / 2, WALL - .40
    for i in range(3): k.box(w, .262, .075, (mid, WALL - .665 + i * .266, TOP - .075), col=('#a97446', '#b8834f', '#ad7a4a')[i], b=.012, seg=1, sub=.5, m='wood', j=.02)
    k.box(w - .1, .05, .13, (mid, WALL - .74, TOP - .205), col='#9a6a40', b=.008, seg=1, sub=.8, m='wood')
    for x in (x0 + .10, x0 + 2.0, x1 - 2.0, x1 - .10):
        for yy in (WALL - .70, WALL - .10): k.box(.10, .10, TOP - FLOOR - .07, (x, yy, FLOOR), col='#9a6a40', b=.01, seg=1, m='wood', sub=.6)
    k.box(3.45, .56, .035, (x0 + 1.80, y, FLOOR + .22), col='#b8834f', b=0, m='wood', sub=.6)
    # drawers with labels, one is open
    q = random.Random(12); cx, cw, n = x1 - 1.12, 1.78, 4; k.box(cw + .06, .60, .80, (cx, WALL - .38, FLOOR + .03), col='#8b5d3a', b=.01, seg=1, m='wood')
    for i in range(n):
        for j in range(4):
            a, b, out = cx + (i - (n - 1) / 2) * cw / n, FLOOR + .07 + j * .188, .20 if (i, j) == (1, 3) else q.choice((0, 0, .012, .02)); c = PAINTS[(i * 3 + j * 5 + i * j) % len(PAINTS)]
            k.box(cw / n - .02, .025 + out, .172, (a, WALL - .69 - out / 2, b), col=c, b=.006, seg=1, j=.05); k.box(.17, .004, .062, (a, WALL - .705 - out, b + .092), col='white', b=0)
            with k.small(): k.box(.12, .003, .010, (a, WALL - .708 - out, b + .128), col='char', b=0); k.box(.08, .003, .010, (a - .02, WALL - .708 - out, b + .108), col='char', b=0); k.ball(.018, (a, WALL - .72 - out, b + .055), **STEEL, n=1)
            if out > .1: k.box(cw / n - .06, out - .03, .01, (a, WALL - .69 - out / 2, b + .168), col='#4a3a2c', b=0); [k.box(.03, .03, .05, (a + q.uniform(-.14, .14), WALL - .69 - out * q.uniform(.2, .8), b + .160), (q.uniform(0, 60), 0, q.uniform(0, 90)), q.choice(('red', 'gold', 'steel', '#3b74b8')), b=0) for _ in range(9)]
    # under the left half: a box with rolled plans, a car battery, a red toolbox
    with k.at(x0 + .45, y - .06, FLOOR + .255):
        k.box(.46, .40, .30, col='#c99f6b', b=.01, seg=1, j=.03); [k.cyl(.022 + .006 * (i % 2), .52, (-.15 + i * .06, -.05 + (i % 3) * .06, .10), (q.uniform(-16, 16), q.uniform(-14, 14), 0), ('white', '#e6dcc4', '#9fc6d8')[i % 3], n=8, b=0) for i in range(6)]
    with k.at(x0 + 1.20, y - .04, FLOOR + .255): k.box(.42, .24, .26, col='#24242a', b=.015, seg=1, gloss=.3); k.box(.43, .25, .05, (0, 0, .225), col='red', b=.01, seg=1); [k.cyl(.016, .04, (s * .14, .03, .27), col='gold', n=8, b=0, m='metal') for s in (1, -1)]; k.tube([(.14, .03, .31), (.20, -.12, .36), (.30, -.24, .20), (.36, -.27, .0)], .010, col='red', n=5); k.tube([(-.14, .03, .31), (-.10, -.12, .38), (.10, -.24, .26), (.26, -.29, .0)], .010, col='black', n=5)
    with k.at(x0 + 2.25, y - .08, FLOOR + .255): k.box(.56, .28, .20, col='red', b=.015, seg=1, gloss=.45, m='metal'); k.slab([(-.28, 0), (.28, 0), (.28, .04), (.10, .10), (-.10, .10), (-.28, .04)], .28, (0, 0, .20), col='red', b=.01, seg=1, gloss=.45, m='metal'); k.tube([(-.10, 0, .30), (-.10, 0, .36), (.10, 0, .36), (.10, 0, .30)], .012, col='char', n=6, round=False); [k.box(.05, .015, .06, (s * .16, -.145, .17), **STEEL, b=0) for s in (1, -1)]

def on_the_bench(k):
    """From left to right: parts, the soldering place with its lamp, the first robot arm, the oscilloscope, the radio, the vise."""
    q = random.Random(4)
    with k.at(-2.18, WALL - .22, TOP):                                                                                    # small bins
        for i in range(3):
            for j in range(3): k.slab([(-.11, 0), (.10, 0), (.10, .10), (-.03, .10), (-.11, .055)], .155, (-.18 + i * .175, -.02, j * .112), (0, 0, 90), ('#3b74b8', '#d9a441', '#b5533c')[(i + j) % 3], .006, 1, gloss=.35); k.box(.12, .10, .02, (-.18 + i * .175, -.06, j * .112 + .035), col=('steel', 'copper', 'gold')[(i * 2 + j) % 3], b=0, m='metal')
        k.box(.60, .30, .012, (0, .01, .345), col='#8b5d3a', b=0)
    with k.at(-1.12, WALL - .36, TOP): soldering(k)
    with k.at(-1.72, WALL - .07, TOP): arm_lamp(k, 66)
    # the first arm, on its dark plank, with the taped box that drives it
    shed_arm.small(k, (.42, WALL - .30, TOP), .168, -22, -4, 40, 42); k.box(.085, .062, .045, (.60, WALL - .60, TOP), (0, 0, 24), 'black', b=.01, seg=1, gloss=.4)
    wires(k, [(.44, WALL - .42, TOP + .03), (.50, WALL - .50, TOP + .012), (.57, WALL - .57, TOP + .02)], POWER, .005); k.tube([(.63, WALL - .62, TOP + .03), (.70, WALL - .68, TOP + .05), (.62, WALL - .74, TOP + .03), (.52, WALL - .70, TOP + .012), (.56, WALL - .62, TOP + .02)], .006, col='red', n=5)
    k.box(.055, .055, .055, (.13, WALL - .62, TOP), (0, 0, 20), 'pine', b=.004, seg=1, m='wood'); k.box(.055, .055, .055, (.22, WALL - .64, TOP), (0, 0, -12), 'orange', b=.004, seg=1, m='wood')
    with k.at(1.42, WALL - .30, TOP, rz=-7): oscilloscope(k)
    k.tube([(1.52, WALL - .56, TOP + .09), (1.46, WALL - .68, TOP + .03), (1.05, WALL - .66, TOP + .012), (.84, WALL - .56, TOP + .012), (.66, WALL - .58, TOP + .035)], .006, col='black', n=5)
    with k.at(2.36, WALL - .19, TOP, rz=5): radio(k)
    with k.at(2.95, WALL - .60, TOP): vise(k)
    # a mug, a jar of pencils, drawings on graph paper, wood shavings
    with k.at(-.42, WALL - .28, TOP): k.lathe([(0, 0), (.042, 0), (.046, .095), (.040, .095), (.037, .012), (0, .012)], col='orange', n=14, gloss=.5); k.tube([(.044, 0, .075), (.080, 0, .070), (.080, 0, .030), (.044, 0, .022)], .007, col='orange', n=5, gloss=.5); k.cyl(.038, .004, (0, 0, .074), col='#4a2d1c', n=12, b=0)
    with k.at(-.62, WALL - .14, TOP): k.lathe([(0, 0), (.045, 0), (.045, .11), (.040, .11), (.040, .01), (0, .01)], col='#9fc6d8', n=10, gloss=.6); [k.cyl(.005, .17, (0, 0, .02), (q.uniform(-14, 14), q.uniform(-14, 14), 0), c, n=5, b=0) for c in ('gold', 'red', 'teal', 'gold', 'char', 'orange')]
    for x, y, a in ((-.28, WALL - .56, 12), (-.10, WALL - .50, -8)):
        with k.at(x, y, TOP + (.003 if a < 0 else .001), rz=a): paper(k)
    k.box(.36, .025, .008, (-.16, WALL - .70, TOP + .006), (0, 0, -6), 'gold', b=0)
    for _ in range(26): k.box(q.uniform(.02, .05), .012, .004, (q.uniform(2.55, 3.25), WALL - q.uniform(.25, .74), TOP + .001), (0, q.uniform(-20, 20), q.uniform(0, 180)), q.choice(('#e2c08c', '#d6ab78')), b=0, m='wood')
    k.box(.70, .09, .035, (2.78, WALL - .22, TOP), (0, 0, 8), 'pine', b=.004, seg=1, m='wood'); k.box(.46, .12, .025, (2.86, WALL - .20, TOP + .035), (0, 0, -14), 'oak', b=.004, seg=1, m='wood')

def paper(k, w=.30, h=.21, ink='#3b74b8'):
    """A sheet of graph paper with a drawing, lying flat."""
    k.box(w, h, .002, col='paper', b=0)
    with k.small():
        for i in range(1, 7): k.box(w, .0012, .0005, (0, -h / 2 + h * i / 7, .002), col='#b9d4e2', b=0)
        for i in range(1, 10): k.box(.0012, h, .0005, (-w / 2 + w * i / 10, 0, .002), col='#b9d4e2', b=0)
        k.tube([(-.10, -.05, .003), (-.10, .02, .003), (-.03, .07, .003), (.05, .03, .003), (.05, -.02, .003)], .0022, col=ink, n=4, round=False); k.tube([(.02, -.05, .003), (.05, -.02, .003), (.09, -.05, .003)], .0022, col=ink, n=4, round=False)

def oscilloscope(k):
    """Old and heavy. The browser draws the green line on its screen (panel `scope`)."""
    k.box(.98, .44, .54, (0, .02, .03), col='#cfc3a6', b=.018, seg=1, gloss=.25, m='metal'); k.box(.94, .012, .50, (0, -.203, .05), col='#30474a', b=.004, seg=1, gloss=.25)
    for s in (1, -1): k.box(.05, .30, .03, (s * .38, 0, 0), col='black', b=0); k.tube([(s * .47, -.21, .12), (s * .47, -.27, .12), (s * .47, -.27, .46), (s * .47, -.21, .46)], .011, n=6, round=False, **STEEL)
    k.box(.56, .022, .44, (-.17, -.212, .08), col='#1b1c20', b=.008, seg=1, gloss=.5); k.panel('scope', .5, .38, (-.17, -.226, .30)); k.box(.50, .002, .38, (-.17, -.2232, .11), col='#0f2b27', b=0, glow=.10, gloss=.8)
    for i in range(2):
        for j in range(3): x, z = .20 + i * .13, .47 - j * .115; k.cyl(.034 if j < 2 else .026, .026, (x, -.208, z), (90, 0, 0), ('#e6dcc4', '#e6dcc4', 'orange')[j], n=12, b=.004, seg=1); k.box(.006, .004, .026, (x, -.236, z + .008), (0, 25 * (i - j), 0), 'char', b=0)
    for i in range(3): k.cyl(.017, .035, (.18 + i * .09, -.208, .115), (90, 0, 0), 'gold', n=8, b=0, m='metal', gloss=.7)
    k.box(.018, .006, .010, (.42, -.212, .115), col='#7dff9a', b=0, glow=1, m='led'); k.text('SCOPE 01', .035, .003, (-.36, -.212, .545), col='#e6dcc4', font='cond')
    with k.small(): [k.box(.012, .30, .004, (-.30 + i * .05, .04, .570), col='#6f6751', b=0) for i in range(13)]
    k.tube([(-.30, .02, .57), (-.30, .02, .63), (.30, .02, .63), (.30, .02, .57)], .012, col='char', n=6, round=False); k.lamp(-.17, -.36, .32, 1.5, '#7fe8c4', .16, .06, 0)

def soldering(k):
    """The station, the iron in its spring with a tiny red tip, and a board held by two clips."""
    k.box(.20, .17, .15, (-.18, .06, 0), col='#3a6fa8', b=.012, seg=1, gloss=.35); k.box(.16, .006, .11, (-.18, -.026, .02), col='char', b=0); k.box(.075, .004, .032, (-.20, -.030, .080), col='#ff8a3c', b=0, glow=.9, m='led'); k.cyl(.020, .02, (-.13, -.028, .045), (90, 0, 0), 'white', n=10, b=0)
    k.box(.12, .12, .018, (.03, .08, 0), col='iron', b=.004, seg=1, m='metal'); spring(k, .026, .13, 7, .0035, (.035, .055, .03), (-42, 0, 0)); k.cyl(.013, .15, (.035, .135, .145), (-42, 0, 0), '#e3b53a', n=8, b=0); k.cyl(.005, .10, (.035, .060, .060), (-42, 0, 0), n=6, b=0, **STEEL)
    k.ball(.012, (.035, .045, .044), col='#ff3b1c', n=1, glow=1, m='led'); k.tube([(.035, .24, .26), (.02, .27, .20), (-.04, .24, .03), (-.12, .15, .05)], .008, col='black', n=5)
    k.cyl(.05, .016, (.27, .03, 0), col='iron', n=14, b=.003, seg=1, m='metal'); k.cyl(.006, .15, (.27, .03, .01), n=6, b=0, **STEEL); k.cyl(.005, .20, (.27, .03, .14), (0, 90, 0), n=6, b=0, mid=True, **STEEL)
    k.box(.16, .10, .005, (.27, -.03, .115), (24, 0, 0), '#3f7d4f', b=0, gloss=.3)
    q = random.Random(1)
    for i in range(11): u, v = q.uniform(-.065, .065), q.uniform(-.035, .035); k.box(q.choice((.012, .02, .03)), .012, .010, (.27 + u, -.03 + v * .91, .121 + v * .41), (24, 0, 0), q.choice(('black', 'char', 'gold', 'silver', 'red')), b=0)
    wires(k, [(.34, -.03, .12), (.42, -.10, .10), (.44, -.18, .02), (.36, -.24, .01)], ('red', 'black', 'yellow'), .004); k.lathe([(.008, 0), (.030, 0), (.030, .03), (.008, .03)], (-.03, -.13, 0), col='silver', n=12, m='metal'); k.tube([(-.03, -.16, .02), (.03, -.21, .012), (.10, -.20, .010)], .0025, n=4, **STEEL)
    k.lamp(.035, -.02, .08, .8, '#ff6a3c', .07, .02, 0)

def arm_lamp(k, turn=0):
    """A work lamp whose springs balance its weight. Clamped to the back of the bench."""
    c = dict(col='mustard', m='metal', gloss=.45); k.box(.07, .09, .05, (0, .0, -.03), col='char', b=.006, seg=1); k.cyl(.012, .09, (0, 0, 0), n=8, b=0, **STEEL)
    with k.at(0, 0, .09, rz=turn - 90):                                       # the arm now swings in the plane of -y
        a, b, d = Vector((0, .02, 0)), Vector((0, .20, .52)), Vector((0, -.40, .80))
        for s in (.018, -.018): k.tube([tuple(a + Vector((0, s, 0))), tuple(b + Vector((0, s, 0)))], .008, n=6, round=False, **c); k.tube([tuple(b + Vector((0, 0, s))), tuple(d + Vector((0, 0, s)))], .008, n=6, round=False, **c)
        for p in (a, b, d): k.cyl(.026, .03, tuple(p), (0, 90, 0), 'char', n=10, b=0, mid=True)
        for s in (1, -1): k.tube([(s * .020, .03, .06), (s * .020, .13, .30)], .009, n=5, round=False, **STEEL); k.tube([(s * .020, .14, .54), (s * .020, -.10, .65)], .009, n=5, round=False, **STEEL)
        with k.at(0, -.42, .79, rx=-24): k.lathe([(0, .06), (.030, .055), (.036, 0), (.060, -.03), (.105, -.11), (.099, -.11), (.055, -.03), (0, -.02)], n=16, **c); k.ball(.034, (0, 0, -.075), col='lamp', n=1, glow=1, m='led'); k.lamp(0, 0, -.13, 2.4, 'lamp', .55, .05, .5, 1)
        k.tube([(0, .03, 0), (.02, .16, .25), (0, .22, .50), (.015, -.10, .72), (0, -.38, .82)], .005, col='black', n=4)

def radio(k):
    k.box(.46, .19, .27, col='walnut', b=.03, seg=2, gloss=.35, m='wood'); k.box(.24, .006, .19, (-.08, -.096, .04), col='#d8c39a', b=0, m='cloth'); [k.box(.004, .004, .18, (-.185 + i * .021, -.100, .045), col='#a98e60', b=0) for i in range(11)]
    k.box(.12, .006, .075, (.14, -.097, .145), col='#ffcf87', b=0, glow=.8, m='led'); k.box(.003, .004, .065, (.155, -.102, .150), col='red', b=0); [k.cyl(.022, .02, (.11 + i * .06, -.095, .075), (90, 0, 0), 'gold', n=10, b=0, m='metal', gloss=.6) for i in range(2)]; k.tube([(.19, .05, .26), (.33, .05, .60)], .004, n=4, round=False, **STEEL); k.lamp(.14, -.18, .18, .9, 'candle', .08, .03, 0)

def vise(k):
    """Cast iron, screwed to the front edge."""
    c = dict(col='#33706e', m='metal', gloss=.3)
    k.cyl(.105, .035, (0, .06, 0), n=14, b=.006, seg=1, **c); k.box(.15, .15, .10, (0, .08, .035), b=.012, seg=1, **c); k.slab([(-.02, .10), (.14, .10), (.14, .16), (.05, .20), (.05, .235), (-.02, .235)], .20, (0, .02, 0), (0, 0, 90), b=.008, seg=1, **c)
    k.box(.085, .34, .06, (0, -.09, .085), b=.006, seg=1, **c); k.slab([(-.04, .06), (.03, .06), (.03, .235), (-.02, .235), (-.05, .15)], .19, (0, -.11, 0), (0, 0, 90), b=.008, seg=1, **c)
    k.box(.20, .012, .045, (0, -.074, .195), **STEEL, b=0); k.box(.20, .012, .045, (0, -.006, .195), **STEEL, b=0); k.cyl(.014, .20, (0, -.16, .115), (90, 0, 0), n=8, b=0, **STEEL); k.cyl(.009, .26, (0, -.335, .115), (0, 62, 0), n=6, b=0, mid=True, **STEEL); [k.ball(.017, (s * .115, -.335, .115 + s * .061), n=1, **STEEL) for s in (1, -1)]
    k.box(.05, .055, .30, (0, -.040, .17), (0, 5, 0), 'pine', b=.004, seg=1, m='wood')


# ---------- around it ----------
def rack(k, x=-3.62, w=1.62, h=2.52):
    """Shelves in the back corner. Every box says what is in it."""
    q = random.Random(21); names = iter('MOTORS SERVOS BOLTS WIRE LEDS WHEELS GEARS BALSA SPRINGS RADIO TAPE FUSES'.split()); d = .40
    with k.at(x, WALL - d / 2, FLOOR):
        for s in (1, -1): k.box(.05, d, h, (s * w / 2, 0, 0), col='#9a6a40', b=.006, seg=1, m='wood', sub=.7)
        for z in (.08, .60, 1.10, 1.60, 2.10): k.box(w, d, .035, (0, 0, z), col='#b07b49', b=0, m='wood', sub=.6)
        def tub(u, z, a, b, c, label=True, **kw):
            k.box(a, d - .10, b, (u, -.01, z), col=c, b=.008, seg=1, j=.04, **kw)
            if label: k.box(.17, .004, .065, (u, -d / 2 + .036, z + b * .52), col='white', b=0); k.text(next(names, 'MISC'), .036, .002, (u, -d / 2 + .032, z + b * .52 + .033), font='cond')
        for u, a, b, c in ((-.52, .44, .30, '#c99f6b'), (-.05, .42, .36, '#c99f6b'), (.46, .46, .26, '#b58a5a')): tub(u, .115, a, b, c)
        for i, c in enumerate(('#b5533c', '#d9a441', '#2f6b6a', '#8fb0b8')): tub(-.60 + i * .40, .635, .34, .24, c, gloss=.3)
        for u, a, b, c in ((-.55, .40, .30, '#e2c48a'), (.52, .44, .24, '#c99f6b')): tub(u, 1.135, a, b, c)
        for i in range(5): r, c = .045 + .008 * (i % 2), ('#c7dbe0', '#d9c39a', '#c7dbe0', '#e0a05a', '#c7dbe0')[i]; k.cyl(r, .13 + .02 * (i % 3), (-.22 + i * .115, -.06 + .03 * (i % 2), 1.135), col=c, n=10, b=0, gloss=.7); k.cyl(r + .004, .022, (-.22 + i * .115, -.06 + .03 * (i % 2), 1.265 + .02 * (i % 3)), col=('red', 'gold', 'silver')[i % 3], n=10, b=0)
        k.ball(.135, (-.50, 0, 1.635 + .19), col='#5b93b5', n=2, gloss=.4); k.tube([(-.50 + .155 * math.cos(t), 0, 1.825 + .155 * math.sin(t)) for t in (i * math.pi / 8 - 1.9 for i in range(9))], .007, col='gold', n=5, m='metal'); k.cyl(.07, .03, (-.50, 0, 1.635), col='walnut', n=12, b=0)       # a globe
        for i in range(8): u = -.24 + i * .048; k.box(.042, .24, q.uniform(.22, .31), (u, -.02, 1.635), (0, 0 if i < 6 else -9, 0), ('#2f6b6a', '#b5533c', '#d9a441', '#22324a', '#cbbfa9', '#7f8f5f', '#c8372c', '#3f78a8')[i], b=.003, seg=1)
        with k.at(.42, -.02, 1.635): k.lathe([(0, 0), (.055, 0), (.055, .05), (.012, .06), (.012, .12), (.055, .17), (.066, .25), (.058, .25), (.045, .18), (0, .15)], col='gold', m='metal', n=14, gloss=.8); [k.tube([(s * .062, 0, .235), (s * .10, 0, .22), (s * .09, 0, .17), (s * .05, 0, .165)], .006, col='gold', n=5, m='metal', gloss=.8) for s in (1, -1)]       # first prize
        k.box(.60, .30, .22, (-.42, 0, 2.135), (0, 0, 3), '#c99f6b', b=.01, seg=1); k.box(.48, .28, .30, (.36, 0, 2.135), (0, 0, -4), '#8a7a62', b=.01, seg=1); k.box(.40, .26, .16, (-.44, 0, 2.355), (0, 0, -7), '#b5533c', b=.01, seg=1)
        k.solid(0, 0, w + .1, d, 2.6)

def stove(k, x=-3.72, y=1.42):
    """A little iron stove. Its pipe takes a bend and leaves through the first tooth of the roof."""
    c = dict(col='#33343a', m='metal', gloss=.35)
    k.box(.95, .85, .03, (x, y, FLOOR), col='#6d6a68', m='stone', b=.006, seg=1)
    with k.at(x, y, FLOOR + .03, rz=38):
        for a in (45, 135, 225, 315): k.box(.05, .05, .20, (.21 * math.cos(math.radians(a)) * 1.2, .21 * math.sin(math.radians(a)) * 1.2, 0), b=.008, seg=1, **c)
        k.box(.54, .50, .62, (0, 0, .18), b=.03, seg=2, **c); k.box(.62, .58, .045, (0, 0, .80), b=.012, seg=1, **c); k.box(.56, .52, .04, (0, 0, .17), b=.01, seg=1, **c)
        k.box(.36, .03, .34, (0, -.255, .38), b=.012, seg=1, **c); k.box(.25, .006, .20, (0, -.272, .47), col='#ff8a33', b=0, glow=.95, m='led'); [k.box(.010, .010, .20, (u, -.277, .47), b=0, **c) for u in (-.06, .06)]; k.cyl(.010, .10, (.21, -.285, .50), n=6, b=0, **STEEL); k.box(.30, .03, .10, (0, -.255, .22), b=.008, seg=1, **c)
        with k.at(.12, .02, .845): k.lathe([(0, 0), (.085, 0), (.105, .05), (.085, .12), (.045, .14), (.045, .155), (0, .16)], col='#3a6fa8', n=14, gloss=.6); k.tube([(.09, 0, .05), (.15, 0, .11), (.17, 0, .13)], .013, col='#3a6fa8', n=6, gloss=.6); k.tube([(-.07, 0, .13), (-.04, 0, .22), (.04, 0, .22), (.07, 0, .13)], .007, col='char', n=5)       # the kettle
        k.lamp(0, -.42, .50, 2.8, '#ff9a4a', .55, .08, 0)
    a, b = Vector((x, y, FLOOR + .87)), Vector((-1.98, 1.55, roofline(-1.98) + .2)); p = [a, Vector((x, y, 2.15)), Vector((x + .10, y + .01, 2.30)), Vector((b.x - .12, b.y - .01, 3.42)), Vector((b.x, b.y, 3.58)), b]
    k.tube([tuple(v) for v in p], .078, col='#4a4a50', n=12, round=False, m='metal', gloss=.35)
    for t in (1, 2, 3, 4): k.ball(.086, tuple(p[t]), col='#4a4a50', n=2, m='metal', gloss=.35)
    k.solid(x, y, .8, .8, 1.2)

def armchair(k, x=-3.55, y=-.55, rz=52):
    """For reading by the stove. The blanket is somebody's favorite."""
    c = dict(m='cloth', j=.02)
    with k.at(x, y, FLOOR, rz=rz):
        for sx in (1, -1):
            for sy in (1, -1): k.cyl(.028, .14, (sx * .30, sy * .28, 0), col='walnut', n=8, b=0, r2=.034, m='wood')
        k.box(.80, .74, .20, (0, 0, .13), col='#a8543a', b=.05, seg=2, **c); k.box(.56, .60, .15, (0, -.06, .31), col='#b86244', b=.055, seg=3, **c); k.box(.60, .20, .62, (0, .30, .32), (-10, 0, 0), '#a8543a', b=.07, seg=3, **c)
        for s in (1, -1): k.box(.15, .66, .34, (s * .345, -.03, .26), col='#a8543a', b=.06, seg=3, **c)
        k.box(.34, .10, .30, (.10, .16, .47), (-24, 0, 14), '#d9b25a', b=.045, seg=2, **c)
        for i in range(6): k.box(.055, .70, .018, (-.36 - .012, -.06 + 0, .60) if False else (-.45 + i * .056, -.02, .608), col=('#e8dcc2', '#2f6b6a')[i % 2], b=0, **c)
        for i in range(6): k.box(.018, .70, .30, (-.468, -.02, .31), col='#e8dcc2', b=0, **c) if i == 0 else None

def printer(k, x=3.86, y=1.55, rz=-43):
    """A 3D printer in the middle of a job: it makes a finger for the claw."""
    with k.at(x, y, FLOOR, rz=rz):
        k.box(.86, .62, .74, col='#8b5d3a', b=.012, seg=1, m='wood', sub=.6); k.box(.92, .68, .04, (0, 0, .74), col='#b8834f', b=.01, seg=1, m='wood')
        for s in (1, -1): k.box(.40, .02, .62, (s * .21, -.312, .06), col=TEAL[2], b=.006, seg=1); k.ball(.018, (s * .05, -.335, .40), col='gold', n=1, m='metal', gloss=.7)
        with k.at(0, 0, .78):
            bar = dict(col='#2a2a30', b=.004, seg=1, gloss=.4, m='metal')
            for sx in (1, -1):
                for sy in (1, -1): k.box(.045, .045, .62, (sx * .28, sy * .25, 0), **bar)
            for z in (0, .575):
                for s in (1, -1): k.box(.56, .045, .045, (0, s * .25, z), **bar); k.box(.045, .50, .045, (s * .28, 0, z), **bar)
            k.box(.40, .40, .012, (0, 0, .105), col='#c9a46a', b=0, gloss=.6); k.box(.46, .025, .025, (0, 0, .085), **bar); k.cyl(.007, .56, (-.20, .20, .03), n=6, b=0, **STEEL); k.cyl(.007, .56, (.20, .20, .03), n=6, b=0, **STEEL)
            for yy in (.02, -.02): k.cyl(.006, .56, (-.28, yy, .39), (0, 90, 0), n=6, b=0, **STEEL)
            k.box(.075, .085, .085, (.045, 0, .355), col='orange', b=.006, seg=1); k.cyl(.012, .035, (.045, 0, .325), col='gold', n=8, b=0, r2=.016, m='metal'); k.cyl(.026, .012, (.045, -.048, .395), (90, 0, 0), 'char', n=10, b=0)
            with k.at(0, 0, .335, k=.155): k.slab([(-.07, 0), (.055, 0), (.085, -.34), (.235, -.43), (.315, -.50), (.315, -.58), (.255, -.64), (.255, -.74), (.315, -.80), (.315, -1.14), (.24, -1.40), (-.02, -1.40), (-.02, -.52)], .24, col='#ece8df', b=0)
            k.box(.44, .012, .010, (0, -.20, .570), col='#dff2ff', b=0, glow=1, m='led'); k.box(.13, .02, .07, (.17, -.285, .0), (-18, 0, 0), 'char', b=.004, seg=1); k.box(.10, .006, .045, (.17, -.299, .015), (-18, 0, 0), '#8fd6ff', b=0, glow=.8, m='led')
            k.lathe([(.03, 0), (.11, 0), (.11, .008), (.088, .012), (.088, .058), (.11, .062), (.11, .07), (.03, .07)], (-.10, .05, .74), (90, 0, 0), 'orange', n=18, smooth=30, gloss=.3); k.box(.03, .10, .13, (-.10, .06, .60), col='#2a2a30', b=0); k.tube([(-.02, .02, .74), (.06, .0, .86), (.12, 0, .70), (.045, 0, .45)], .005, col='white', n=5)
            k.lamp(0, -.10, .52, 1.7, '#dff2ff', .30, .06, .2)
        k.solid(0, 0, .95, .7, 1.6)

def pendant(k, x, y, z, col, r=.20):
    """An enamel lamp on a cord from the beam."""
    k.cyl(.006, EAVE - .03 - z - .13, (x, y, z + .13), col='black', n=5, b=0); k.cyl(.035, .03, (x, y, EAVE - .22), col='char', n=8, b=0)
    k.lathe([(.022, .15), (.034, .13), (.040, .085), (r * .50, .06), (r * .90, .01), (r, -.045), (r - .012, -.045), (r * .86, .0), (r * .46, .045), (0, .055)], (x, y, z), col=col, m='metal', n=20, gloss=.5); k.lathe([(r * .97, -.047), (r + .004, -.047), (r + .004, -.040), (r * .97, -.040)], (x, y, z), col='white', n=20, m='metal')
    k.ball(.048, (x, y, z - .012), col='lamp', n=2, glow=1, m='led'); k.lamp(x, y, z - .09, 4.6, 'lamp', .95, .07, .7, 1)

def loose(k):
    """On the floor and on the walls: signs that somebody was here five minutes ago."""
    q = random.Random(9); r = dict(m='cloth')
    for i in range(11): k.box(.218, 1.36, .012, (-1.85 + i * .22, .62, FLOOR), (0, 0, 0), ('#a8482f', '#e2cfa6', '#2f6b6a', '#e2cfa6', '#c98a35')[i % 5], b=0, sub=.5, **r)
    for s in (1, -1): [k.box(.012, .05, .006, (-1.93 + i * .055, .62 + s * .70, FLOOR), (0, 0, q.uniform(-12, 12)), '#e2cfa6', b=0) for i in range(44)]
    with k.at(1.05, WALL - 1.18, FLOOR):                                                                                    # the stool
        k.cyl(.19, .045, (0, 0, .60), col='#c08a50', n=20, b=.012, seg=1, m='wood'); [k.tube([(.10 * math.cos(a), .10 * math.sin(a), .60), (.20 * math.cos(a), .20 * math.sin(a), 0)], .016, col='#8b5d3a', n=6, round=False, m='wood') for a in (.6, 2.7, 4.8)]; k.tube([(.155 * math.cos(a), .155 * math.sin(a), .24) for a in (i * math.tau / 14 for i in range(14))], .009, n=5, closed=True, round=False, **STEEL)
    heap = [(0, .0, .085)] + [(r_ * (1 + .12 * math.sin(3 * a + r_ * 9)) * math.cos(a), r_ * (1 + .12 * math.sin(3 * a + r_ * 9)) * math.sin(a), z) for r_, z in ((.10, .070), (.22, .026), (.36, .004)) for a in (i * math.tau / 11 for i in range(11))]
    F = [(0, 1 + i, 1 + (i + 1) % 11) for i in range(11)] + [(1 + 11 * j + i, 1 + 11 * (j + 1) + i, 1 + 11 * (j + 1) + (i + 1) % 11, 1 + 11 * j + (i + 1) % 11) for j in range(2) for i in range(11)]; k.mesh(heap, F, (2.75, WALL - 1.0, FLOOR + .002), col='#dcb67c', m='wood', keep=True, smooth=60)       # sawdust below the vise
    V, F = [], []
    for _ in range(110): x, y, a, s, b = 2.55 + q.gauss(0, .48), WALL - 1.12 + q.gauss(0, .36), q.uniform(0, 3), q.uniform(.012, .030), len(V); y = min(y, WALL - .82); V += [(x + s * math.cos(a + t), y + s * math.sin(a + t), FLOOR + .003) for t in (0, 1.2, 3.1, 4.3)]; F.append((b, b + 1, b + 2, b + 3))
    k.mesh(V, F, col='#e2c08c', m='wood', keep=True, smooth=0)
    with k.at(2.05, WALL - 1.02, FLOOR, rz=14): k.box(.40, .30, .27, col='#b98a58', b=.008, seg=1, m='wood'); [k.box(.05, .05, q.uniform(.4, .75), (q.uniform(-.12, .12), q.uniform(-.08, .08), .08), (q.uniform(-14, 14), q.uniform(-14, 14), q.uniform(0, 90)), q.choice(('pine', 'oak', '#e2c08c')), b=0, m='wood') for _ in range(7)]       # offcuts
    with k.at(-2.75, .30, FLOOR + .11): k.ball(.11, col='white', n=2, gloss=.3); [k.ball(.036, tuple(Vector(v).normalized() * .080), k=(1, 1, 1), col='char', n=1) for v in ((0, -1, .3), (.8, -.3, .6), (-.8, -.2, .5), (.1, .2, 1), (.6, -.7, -.5), (-.5, -.8, -.4))]
    with k.at(-4.05, 2.02 - 1.55, FLOOR): k.lathe([(0, 0), (.19, 0), (.23, .26), (.215, .26), (.18, .02), (0, .02)], col='#b98a58', n=14, m='cloth'); [k.cyl(.045, .40, (q.uniform(-.08, .08), q.uniform(-.08, .08), .06), (q.uniform(-20, 20), q.uniform(-20, 20), 0), ('#7a5d45', '#8a6c50')[i % 2], n=7, b=0, m='wood') for i in range(5)]       # kindling for the stove
    # a clock and drawings on the wall, left of the tools
    with k.at(-1.86, WALL, 2.32): k.cyl(.17, .035, (0, 0, 0), (90, 0, 0), 'char', n=24, b=.006, seg=1); k.cyl(.150, .004, (0, -.035, 0), (90, 0, 0), 'white', n=24, b=0); [k.box(.008, .003, .026 if i % 3 else .04, (.122 * math.sin(i * math.tau / 12), -.041, .122 * math.cos(i * math.tau / 12)), (0, i * 30, 0), 'char', b=0, mid=True) for i in range(12)]; k.box(.012, .004, .085, (-.028, -.044, .026), (0, -47, 0), 'char', b=0, mid=True); k.box(.009, .004, .118, (.050, -.047, .025), (0, 63, 0), 'char', b=0, mid=True); k.cyl(.012, .008, (0, -.042, 0), (90, 0, 0), 'red', n=8, b=0)
    for x, z, w, h, a in ((-2.25, 1.74, .42, .30, -2), (-1.66, 1.80, .30, .42, 3), (-2.30, 1.38, .30, .21, 4), (-1.86, 1.37, .24, .32, -3)):
        with k.at(x, WALL - .004, z, ry=a):
            with k.at(rx=90): paper(k, w, h)
            k.ball(.011, (0, -.012, h / 2 - .02), col='red', n=1)

def glider(k, at, rz=0, span=2.5):
    """The next plane, still bones: balsa ribs and spars, and the first third covered with tissue. It hangs from the beam on two threads."""
    wood, tissue = '#e3c08a', '#f3e6c8'; b = dict(col=wood, m='wood', b=0); n = 17; foil = [(0, 0), (.02, .022), (.07, .036), (.15, .034), (.25, .016), (.30, 0), (.15, -.004), (.05, -.008)]
    with k.at(*at, rz=rz, rx=-5, ry=6):
        rise = lambda u: .10 * abs(u) / (span / 2)
        for i in range(n):                                                                                                  # ribs, front edge toward -y
            u = -span / 2 + span * i / (n - 1); t = 1 - .30 * (abs(u) / (span / 2)) ** 3
            with k.at(u, -.10, .10 + rise(u), rz=90, k=t): k.slab(foil, .010, **b)
        for y, z, r in ((-.10, .10, .008), (-.02, .125, .007), (.05, .118, .006), (.195, .100, .007)): k.tube([(u, y * (1 - .10 * abs(u)) if y > .1 else y, z + rise(u)) for u in (-span / 2, 0, span / 2)], r, col=wood, n=4, round=False, m='wood')
        # tissue on the left third
        m = 6; U = [-span / 2 + span * i / (n - 1) for i in range(m)]; V = [(u, -.10 + x * (1 - .30 * (abs(u) / (span / 2)) ** 3), .10 + rise(u) + z * 1.03 * (1 - .30 * (abs(u) / (span / 2)) ** 3) + .001) for u in U for x, z in foil[:6]]; k.mesh(V, [(i * 6 + j, i * 6 + j + 1, (i + 1) * 6 + j + 1, (i + 1) * 6 + j) for i in range(m - 1) for j in range(5)], col=tissue, m='cloth', smooth=60, mods=[thicken(.002)])
        size = lambda y: (.055 * (1 - .62 * max(0, y) / 1.1) * (1 if y > -.30 else .72), .075 * (1 - .62 * max(0, y) / 1.1) * (1 if y > -.30 else .72)); S = [-.46, -.30, -.12, .06, .26, .48, .70, .92, 1.08]
        for sx in (1, -1):
            for sz in (1, -1): k.tube([(sx * size(y)[0], y, .02 + sz * size(y)[1]) for y in S], .006, col=wood, n=4, round=False, m='wood')
        for y in S: w, h = size(y); [k.box(2 * w, .008, .010, (0, y, .02 + s * h), mid=True, **b) for s in (1, -1)]; [k.box(.010, .008, 2 * h, (s * w, y, .02), mid=True, **b) for s in (1, -1)]
        for i in range(len(S) - 2):
            (w, h), (w2, h2) = size(S[i]), size(S[i + 1]); [k.tube([(s * w, S[i], .02 + (h if i % 2 else -h)), (s * w2, S[i + 1], .02 + (-h2 if i % 2 else h2))], .004, col=wood, n=3, round=False, m='wood') for s in (1, -1)]
        for i in range(7): u = -.36 + i * .12; k.box(.008, .17 - .05 * abs(i - 3) / 3, .010, (u, 1.02, .055), mid=True, **b)
        for y in (.95, 1.10): k.box(.76, .010, .012, (0, y, .055), mid=True, **b)
        k.slab([(.92, .06), (1.12, .06), (1.14, .30), (1.04, .32)], .008, rot=(0, 0, 90), col=tissue, m='cloth', b=0)
        k.box(.10, .06, .12, (0, -.49, .02), mid=True, col='#c98a4a', b=.01, seg=1, m='wood'); k.cyl(.012, .05, (0, -.51, .02), (90, 0, 0), n=8, b=0, **STEEL)
        for y in (-.02, .55): k.tube([(0, y, .13), (.02 if y < .1 else -.02, y, EAVE - .22 - at[2])], .0035, col='white', n=3, round=False)

def furnish(k):
    lining(k); tool_wall(k); k.box(4.6, .30, .035, (1.05, WALL - .15, 2.82), col='#b07b49', b=.006, seg=1, m='wood', sub=.6); spools(k)
    for x in (-1.1, 1.05, 3.2): k.slab([(0, 0), (0, -.20), (.03, -.20), (.24, -.03), (.24, 0)], .035, (x, WALL, 2.82), (0, 0, -90), '#8b5d3a', .004, 1, m='wood')
    q = random.Random(31)
    for u, w, h, c in ((-.75, .50, .26, '#c99f6b'), (-.12, .42, .34, '#8a7a62'), (.42, .40, .22, '#b5533c'), (1.60, .52, .28, '#c99f6b'), (2.20, .38, .36, '#d9a441'), (2.85, .52, .24, '#8a7a62')): k.box(w, .27, h, (u, WALL - .15, 2.855), (0, 0, q.uniform(-5, 5)), c, b=.01, seg=1, j=.03)
    bench(k); on_the_bench(k); rack(k); stove(k); armchair(k); printer(k); loose(k)
    for x, y, z, c in ((-1.15, 1.02, 2.46, TEAL[0]), (.75, 1.02, 2.52, '#c8542f'), (2.60, 1.02, 2.46, TEAL[0])): pendant(k, x, y, z, c)
    glider(k, (.30, -1.02, 2.66), -24)
    for x in (-2.55, .60, 3.75): k.cyl(.005, .62, (x, -.55, 4.02), col='black', n=4, b=0); k.ball(.055, (x, -.55, 3.98), k=(1, 1, 1.25), col='lamp', n=2, glow=1, m='led'); k.lamp(x, -.55, 3.98, 3.6, 'lamp', .8, .06, .8)       # bare bulbs under the roof make its windows glow
    k.solid((BENCH[0] + BENCH[1]) / 2, WALL - .42, BENCH[1] - BENCH[0], .85, 1.1); k.solid(-3.6, -.55, .9, .9, 1)
