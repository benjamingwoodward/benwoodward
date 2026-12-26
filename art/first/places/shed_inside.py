"""Inside the workshop: the long bench, the tool wall, shelves full of parts, the 3D printer and the corner with the stove.

Same space as shed_house.py. The road looks in from the front and a little from above, so everything that matters stands against the back wall
below 2.9 m. Things are drawn larger and simpler than in life, so that they can be told apart from a passing car.
"""
from shed_bits import *
from shed_house import CREAM, D, EAVE, FLOOR, TEAL, THICK, W, roofline
import shed_arm

WALL, BENCH, TOP = D / 2 - THICK, (-2.70, 3.15), FLOOR + .94                # face of the inner wall, ends of the bench, its height
STEEL, IRON = dict(col='#c3ced8', m='metal', gloss=.55), dict(col='#33343c', m='metal', gloss=.35)
MINT, SHADOW, OAK, PINE = '#a4d3bd', '#3c8a76', '#a5652f', '#dca863'
GOLDEN = '#ffd596'                                                          # the lamps in here are paler than those outside, or everything would turn orange


# ---------- the tool wall ----------
def grown(P, d=.035):
    """An outline a little larger, for the painted shadow behind a tool."""
    c = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)); out = []
    for x, z in P: v = math.hypot(x - c[0], z - c[1]) or 1; out.append((x + (x - c[0]) / v * d, z + (z - c[1]) / v * d))
    return out

def hang(k, x, z, *parts, tilt=0, tool=True):
    """A flat tool on its hook. parts: (outline, thickness, color, material). Its place on the board is painted, so that everybody sees what is missing."""
    with k.at(x, 0, z, ry=tilt):
        for P, d, c, m in parts:
            S = grown(P); left = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(S, S[1:] + S[:1])) > 0       # does the outline run to the left?
            k.mesh([(u, -.004, v) for u, v in S], [tuple(range(len(S)))[::1 if left else -1]], col=SHADOW, smooth=0, keep=True)
            if tool: k.slab(P, d, (0, -.03 - d / 2, 0), col=c, b=0, m=m, gloss=.5 if m == 'metal' else .3)

def spanner(L, w=1.):
    a = .024 * w; return [(-a, -L), (a, -L), (a, -.10 * w), (.065 * w, -.07 * w), (.065 * w, .01), (.028 * w, .03 * w), (.022 * w, -.03 * w), (-.022 * w, -.03 * w), (-.028 * w, .03 * w), (-.065 * w, .01), (-.065 * w, -.07 * w), (-a, -.10 * w)]

def tool_wall(k, x=.95, z0=1.52, w=4.5, h=1.16):
    """Every tool has its painted shadow. One place is empty: that wrench lies next to the big arm outside."""
    with k.at(x, WALL - .05, z0 + h / 2):
        block(k, w, .05, h, (0, .025, 0), col=MINT, skip='kb', mid=True, sub=1.2)
        for a, b in (((-w / 2, -h / 2), (w / 2, -h / 2)), ((-w / 2, h / 2), (w / 2, h / 2)), ((-w / 2, -h / 2), (-w / 2, h / 2)), ((w / 2, -h / 2), (w / 2, h / 2))): lath(k, a, b, .09, .06, 0, OAK, over=.09)
        steel, wood = '#56657a', '#c0763a'; t = h / 2 - .14                    # dark, because the board behind them is bright
        for i in range(4): hang(k, -2.03 + i * .165, t, (spanner(.34 + .08 * i, .80 + .12 * i), .03, steel, 'metal'))
        hang(k, -1.28, t, (spanner(.84, 1.7), .04, steel, 'metal'), tool=False)
        hang(k, -.88, t - .02, ([(-.028, .02), (.028, .02), (.036, -.52), (-.036, -.52)], .05, wood, 'wood'), ([(-.20, -.02), (-.19, .08), (.05, .08), (.16, .05), (.16, -.02)], .08, '#4a5361', 'metal'))
        hang(k, -.44, t - .02, ([(0, .02), (.86, -.05), (.86, -.12), (0, -.27)], .012, steel, 'metal'), ([(-.24, .03), (-.02, .05), (.03, 0), (.03, -.25), (-.07, -.32), (-.21, -.27), (-.26, -.10)], .05, 'orange', 'wood'), tilt=5)
        for i, (c, L) in enumerate((('red', .40), ('#edbd35', .36), ('#2f78c4', .40), ('orange', .32))):
            X = .72 + i * .165; hang(k, X, t, ([(-.045, .02), (.045, .02), (.035, -.18), (-.035, -.18)], .06, c, 'plain'), ([(-.014, -.18), (.014, -.18), (.014, -L), (-.014, -L)], .025, steel, 'metal'))
        for i, c in enumerate(('red', '#2f78c4')):
            hang(k, 1.52 + i * .36, t, ([(-.055, -.10), (-.03, .05), (.03, .05), (.055, -.10)], .04, '#5b6675', 'metal'), ([(-.05, -.10), (0, -.10), (-.055, -.44), (-.115, -.40)], .045, c, 'plain'), ([(0, -.10), (.05, -.10), (.115, -.40), (.055, -.44)], .045, c, 'plain'))
        with k.at(-1.75, -.10, -.30): k.slab([(-.17, .10), (.10, .10), (.10, -.03), (-.15, -.05)], .13, col=TEAL, b=0, gloss=.4); k.slab([(-.13, -.02), (-.01, -.02), (-.02, -.24), (-.14, -.24)], .10, col=BLACK, b=0); block(k, .20, .14, .10, (-.07, 0, -.34), col='orange', skip=''); rod(k, (.10, 0, .03), (.30, 0, .03), .02, STEEL['col'], 5)
        k.slab(grown([(-.52, .05), (.52, .05), (.52, -.05), (-.52, -.05)], .03), .006, (.12, -.003, -.36), col=SHADOW, b=0); block(k, 1.06, .06, .11, (.12, -.04, -.415), col='#edbd35', skip='k', gloss=.4); block(k, .16, .02, .06, (.12, -.075, -.39), col='#b7ea6a', skip='k', glow=.25)
        for i, c in enumerate((BLACK, 'orange', '#2f78c4', WHITE, 'red')): k.lathe([(.055, 0), (.13, 0), (.13, .10), (.055, .10)], (1.20 + i * .16, -.11, -.30), (0, 90, 0), c, n=10, gloss=.35, smooth=30)

def lost_spanner(k):
    """The one that is missing from the wall. It lies where it was used last."""
    flat(k, spanner(.84, 1.7), .06, col='#c3ced8', m='metal', gloss=.5)

def spools(k, x=.95, z=2.86, n=8):
    """Colored wire on a rod under the top shelf. It can be pulled off from here."""
    rod(k, (x - n * .23, WALL - .20, z), (x + n * .23, WALL - .20, z), .025, STEEL['col'])
    for i, c in enumerate(('red', 'blue', 'yellow', 'green', 'white', 'orange', 'purple', 'black')[:n]):
        with k.at(x + (i - (n - 1) / 2) * .45 - .14, WALL - .20, z, ry=90): k.cyl(.125 - .02 * (i % 3), .20, (0, 0, .04), col=WIRE[c], n=10, b=0); [k.cyl(.155, .045, (0, 0, zz), col='#e6cfa0', n=10, b=0) for zz in (0, .235)]


# ---------- the bench ----------
def bench(k):
    x0, x1 = BENCH; w, mid = x1 - x0, (x0 + x1) / 2
    block(k, w, .88, .12, (mid, WALL - .44, TOP - .12), col='#c07f43', skip='k', m='wood', sub=1.1); block(k, w - .1, .07, .16, (mid, WALL - .82, TOP - .28), col=OAK, m='wood', skip='tk', sub=1.5)
    for x in (x0 + .12, x0 + 1.95, x0 + 3.75): block(k, .15, .15, TOP - FLOOR - .1, (x, WALL - .76, FLOOR), col=OAK, m='wood', skip='bt')
    block(k, 3.75, .62, .07, (x0 + 1.95, WALL - .40, FLOOR + .26), col='#b67f49', m='wood', skip='kb', sub=1.3)
    # drawers with labels, one is open
    cw, cx = 1.92, x1 - 1.0; block(k, cw + .10, .74, .82, (cx, WALL - .38, FLOOR), col='#6f4526', m='wood', skip='btk'); colors = ('#d8492f', '#edbd35', '#1f7a78', '#8fc4de', '#f07f22', '#a4d3bd', '#2f5f9e', '#f2e5c9', '#c9683f')
    for i in range(3):
        for j in range(3):
            a, z, out = cx + (i - 1) * cw / 3, FLOOR + .05 + j * .258, .30 if (i, j) == (0, 2) else (.0, .03, .0, .05)[(i * 2 + j) % 4]; y = WALL - .75 - out
            block(k, cw / 3 - .05, .05 + out, .225, (a, y + out / 2 - .02, z), col=colors[i * 3 + j], skip='kb'); block(k, .24, .012, .085, (a, y - .046, z + .115), col=WHITE, skip='k'); k.ball(.036, (a, y - .07, z + .055), col='gold', n=1, m='metal', gloss=.6)
            if out > .1: patch(k, [(-.24, -.10), (.24, -.10), (.24, .16), (-.24, .16)], (a, y + .12, z + .226), col='#4a3528'); [block(k, .09, .07, .08, (a - .16 + q * .10, y + .10 + .06 * (q % 2), z + .20), (0, 0, q * 35), c, 'b') for q, c in enumerate(('red', '#edbd35', '#c3ced8', '#2f78c4'))]
    # under the left half: a box with rolled plans, a car battery, a red toolbox
    z = FLOOR + .33; block(k, .60, .50, .30, (x0 + .62, WALL - .44, z), col=PINE, m='wood', skip='bt'); patch(k, [(-.3, -.25), (.3, -.25), (.3, .25), (-.3, .25)], (x0 + .62, WALL - .44, z + .20), col='#7a4a2a')
    for i, (a, b, c) in enumerate(((-9, 6, WHITE), (7, -9, '#8fc4de'), (12, 5, WHITE), (-5, -12, '#f6e7c4'))): k.cyl(.05, .40, (x0 + .44 + i * .12, WALL - .46 + .08 * (i % 2), z + .18), (a, b, 0), c, n=7, b=0)
    with k.at(x0 + 1.42, WALL - .46, z): block(k, .50, .32, .30, col=BLACK, gloss=.3); block(k, .52, .34, .06, (0, 0, .27), col='red'); k.tube([(.15, .04, .33), (.24, -.16, .44), (.36, -.32, .20), (.48, -.34, .02)], .025, col='red', n=4); k.tube([(-.15, .04, .33), (-.06, -.18, .46), (.14, -.32, .30), (.30, -.36, .02)], .025, col=BLACK, n=4)
    with k.at(x0 + 2.75, WALL - .46, z): block(k, .84, .36, .24, col='#d8342a', m='metal', gloss=.45); k.slab([(-.42, 0), (.42, 0), (.42, .06), (.16, .15), (-.16, .15), (-.42, .06)], .36, (0, 0, .24), col='#e6483a', b=0, m='metal', gloss=.45); k.tube([(-.16, 0, .37), (-.16, 0, .47), (.16, 0, .47), (.16, 0, .37)], .025, col=BLACK, n=4, round=False)

def on_the_bench(k):
    """From left to right: small parts, the soldering place under its lamp, the first robot arm, the oscilloscope, the radio, the vise."""
    for i in range(3):
        for j in range(2): k.slab([(-.15, 0), (.14, 0), (.14, .17), (-.03, .17), (-.15, .08)], .24, (-2.44 + i * .26, WALL - .22, TOP + j * .18), (0, 0, 90), ('#2f78c4', '#edbd35', '#d8492f')[(i + j) % 3], 0, gloss=.35)
    with k.at(-1.28, WALL - .44, TOP): soldering(k)
    with k.at(-1.66, WALL - .10, TOP): arm_lamp(k)
    block(k, .92, .74, .05, (.02, WALL - .44, TOP), (0, 0, 2), '#6b3a20', m='wood'); shed_arm.small(k, (.20, WALL - .36, TOP + .05), .235, -20, -4, 38); block(k, .15, .11, .08, (.36, WALL - .70, TOP + .05), (0, 0, 24), BLACK, gloss=.4)
    k.tube([(.40, WALL - .72, TOP + .10), (.56, WALL - .80, TOP + .12), (.42, WALL - .88, TOP + .08), (.22, WALL - .82, TOP + .07), (.28, WALL - .70, TOP + .09)], .017, col='red', n=4); block(k, .10, .10, .10, (-.26, WALL - .74, TOP + .05), (0, 0, 20), 'orange', m='wood'); block(k, .10, .10, .10, (-.10, WALL - .78, TOP + .05), (0, 0, -12), PINE, m='wood')
    with k.at(1.25, WALL - .32, TOP, rz=-7): oscilloscope(k)
    with k.at(2.13, WALL - .24, TOP, rz=5): radio(k)
    with k.at(2.78, WALL - .70, TOP): vise(k)
    with k.at(-.62, WALL - .28, TOP): k.lathe([(.07, 0), (.075, .16), (0, .15)], col='orange', n=10, gloss=.5); k.tube([(.07, 0, .13), (.14, 0, .12), (.14, 0, .05), (.07, 0, .04)], .017, col='orange', n=4, round=False)
    with k.at(-.62, WALL - .58, TOP + .004, rz=11): paper(k)

def paper(k, w=.44, h=.32):
    """A sheet of graph paper with a drawing, lying flat."""
    patch(k, [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], col='#fbf6e8')
    for P in ([(-.36, -.30), (-.36, .10), (-.08, .34), (.20, .12), (.20, -.14)], [(.06, -.34), (.20, -.14), (.36, -.34)]):
        for a, b in zip(P, P[1:]): L = math.hypot((b[0] - a[0]) * w, (b[1] - a[1]) * h); patch(k, [(-L / 2 - .008, -.010), (L / 2 + .008, -.010), (L / 2 + .008, .010), (-L / 2 - .008, .010)], ((a[0] + b[0]) / 2 * w, (a[1] + b[1]) / 2 * h, .004), math.degrees(math.atan2((b[1] - a[1]) * h, (b[0] - a[0]) * w)), '#2f78c4')

def oscilloscope(k):
    """Old and heavy. The browser draws the green line on its screen (panel `scope`)."""
    block(k, 1.06, .46, .60, (0, .02, .05), col='#e2d3ae', skip='f', gloss=.25, m='metal'); block(k, 1.06, .02, .60, (0, -.215, .05), col='#2b4b50', skip='kb', gloss=.25, m='sign'); block(k, .60, .05, .48, (-.18, -.225, .11), col=BLACK, skip='kb', gloss=.5, m='sign')
    k.mesh([(-.43, -.256, .16), (.07, -.256, .16), (.07, -.256, .54), (-.43, -.256, .54)], [(0, 1, 2, 3)], col='#1d5a4c', glow=.25, m='sign', keep=True, smooth=0); k.panel('scope', .5, .38, (-.18, -.262, .35))
    for i in range(2):
        for j in range(3): k.cyl(.05, .05, (.24 + i * .16, -.225, .54 - j * .15), (90, 0, 0), (CREAM, CREAM, 'orange')[j], n=8, b=0)
    k.tube([(-.36, .04, .65), (-.36, .04, .74), (.36, .04, .74), (.36, .04, .65)], .024, col=BLACK, n=4, round=False); k.lamp(-.18, -.42, .34, 1.7, '#7fe8c4', .22, .06, 0)
    k.tube([(.24, -.26, .16), (.20, -.40, .02), (-.10, -.44, .02), (-.46, -.34, .02), (-.62, -.30, .03)], .016, col=BLACK, n=4)

def soldering(k):
    """The station, the iron in its spring with a tiny red tip, and a circuit board that waits for it."""
    block(k, .32, .26, .24, (-.16, .10, 0), col='#2f5f9e', gloss=.35); block(k, .20, .02, .09, (-.16, -.035, .11), col='#ff9a3c', skip='kb', glow=.9, m='led'); k.cyl(.035, .04, (-.10, -.03, .055), (90, 0, 0), WHITE, n=8, b=0)
    block(k, .20, .20, .03, (.14, .10, 0), **IRON); spring(k, .050, .20, 4, .011, (.14, .10, .06), (-40, 0, 0)); rod(k, (.14, .16, .14), (.14, .30, .32), .026, '#edbd35', 6, 'plain'); k.tube([(.14, .30, .32), (.12, .36, .24), (.02, .28, .04), (-.06, .20, .05)], .014, col=BLACK, n=4)
    k.ball(.030, (.14, .05, .05), col='#ff3b1c', n=1, glow=1, m='led')
    with k.at(.44, .02, .06, rx=22): block(k, .30, .22, .025, col='#3f9a5c', gloss=.3); [block(k, a, b, .03, (x, y, .025), col=c) for x, y, a, b, c in ((-.07, .03, .10, .08, BLACK), (.08, .05, .06, .06, '#c3ced8'), (.06, -.06, .10, .04, '#edbd35'), (-.09, -.07, .05, .04, 'red'))]
    rod(k, (.44, .10, 0), (.44, .10, .12), .02, STEEL['col'])

def arm_lamp(k):
    """A work lamp on two arms, clamped to the back of the bench. It leans over the soldering place."""
    c = '#edbd35'; block(k, .11, .12, .10, col=BLACK, skip='b'); a, b, d = (0, 0, .10), (-.16, -.04, .66), (.30, -.30, 1.00)
    for s in (.030, -.030): rod(k, (a[0], a[1] + s, a[2]), (b[0], b[1] + s, b[2]), .016, c, 4); rod(k, (b[0], b[1] + s, b[2]), (d[0], d[1] + s, d[2]), .016, c, 4)
    for p in (b, d): k.ball(.045, p, col=BLACK, n=1)
    with k.at(d[0] + .06, d[1] - .02, d[2] - .02, ry=-16): k.lathe([(.04, .06), (.17, -.14), (.155, -.14), (.03, .03)], col=c, m='metal', n=10, gloss=.45); k.ball(.055, (0, 0, -.09), col='lamp', n=1, glow=1, m='led'); k.lamp(0, 0, -.17, 2.6, GOLDEN, 1.2, .05, .5, 1)

def radio(k):
    block(k, .58, .24, .36, col='#8a4b26', gloss=.35, m='wood'); block(k, .30, .02, .25, (-.11, -.125, .055), col='#f0d9a4', skip='kb', m='cloth'); block(k, .16, .02, .10, (.17, -.125, .20), col='#ffcf87', skip='kb', glow=.8, m='led')
    for x in (.12, .22): k.cyl(.035, .04, (x, -.12, .10), (90, 0, 0), 'gold', n=8, b=0, m='metal', gloss=.6)
    rod(k, (.24, .06, .34), (.46, .06, .86), .012, STEEL['col'], 4)

def vise(k):
    """Cast iron, screwed to the front edge."""
    c = dict(col='#2f8c89', m='metal', gloss=.3); block(k, .24, .22, .14, (0, .08, 0), skip='b', **c)
    for y, d in ((.05, .16), (-.15, .14)): block(k, .28, d, .22, (0, y, .13), skip='', **c)
    for y in (-.04, -.075): block(k, .30, .03, .08, (0, y, .28), skip='', **STEEL)
    rod(k, (0, -.22, .20), (0, -.36, .20), .030, STEEL['col'], 6); rod(k, (-.16, -.34, .28), (.16, -.34, .12), .018, STEEL['col'], 4); block(k, .08, .06, .40, (0, -.057, .20), (0, 5, 0), PINE, m='wood')


# ---------- around it ----------
def shelf_above(k):
    block(k, 4.9, .36, .07, (.95, WALL - .18, 3.02), col='#b67f49', m='wood', skip='k', sub=1.4)
    for x in (-1.40, .95, 3.30): k.slab([(0, 0), (0, -.30), (.06, -.30), (.32, -.05), (.32, 0)], .07, (x, WALL, 3.02), (0, 0, -90), OAK, 0, m='wood')
    for x, w, h, c in ((-1.05, .62, .30, '#dca863'), (-.35, .50, .20, '#d8492f'), (.42, .60, .36, '#e6cfa0'), (1.85, .66, .26, '#2f5f9e'), (2.70, .60, .34, '#dca863')): block(k, w, .32, h, (x, WALL - .19, 3.09), (0, 0, x * 3), c)

def tube_lamp(k, x=.95, w=3.9):
    """A long lamp in front of the shelf. It makes the tool wall the brightest thing in the yard, so that one looks inside from the road."""
    with k.at(x, WALL - .47, 2.96):
        block(k, w + .12, .13, .06, (0, 0, .05), col=TEAL, m='metal', skip=''); block(k, w, .07, .05, col='#fff0cc', glow=1, m='led', skip='t'); [block(k, .06, .12, .04, (s * w * .42, .12, .07), col=BLACK, m='metal', skip='fk') for s in (1, -1)]
        for i in (-1, 0, 1): k.lamp(i * w * .33, -.03, -.08, 4.4, GOLDEN, 2.8, .10, 0)

def rack(k, x=-3.68, w=1.62):
    """Shelves in the back corner: bins, a globe, books, and the first prize."""
    d = .46
    with k.at(x, WALL - d / 2, FLOOR):
        for s in (1, -1): block(k, .08, d, 2.72, (s * w / 2, 0, 0), col=OAK, m='wood', skip='b', sub=1.4)
        for z in (.10, .72, 1.34, 1.98, 2.58): block(k, w, d, .06, (0, 0, z), col='#b67f49', m='wood', skip='k', sub=1.0)
        def bins(z, h, *colors):
            n = len(colors)
            for i, c in enumerate(colors): u = (i - (n - 1) / 2) * w / n * .97; block(k, w / n - .07, d - .06, h, (u, -.03, z + .06), (0, 0, (i * 5) % 7 - 3), c, 'bk'); block(k, .20, .012, .10, (u, -d / 2 - .006, z + .06 + h * .45), (0, 0, (i * 5) % 7 - 3), WHITE, 'k')
        bins(.10, .44, '#dca863', '#c98d4e'); bins(.72, .40, '#d8492f', '#edbd35', '#1f7a78'); bins(1.34, .36, '#2f5f9e', '#f07f22', '#a4d3bd')
        k.ball(.20, (-.50, 0, 2.30), col='#3f8fc4', n=2, gloss=.4); k.tube([(-.50 + .235 * math.cos(t), 0, 2.30 + .235 * math.sin(t)) for t in (i * math.pi / 6 - 1.9 for i in range(7))], .020, col='gold', n=4, m='metal', round=False)
        for i, c in enumerate(('#1f7a78', '#d8492f', '#edbd35', '#22324a', '#f2e5c9')): block(k, .09, .30, .36 + .05 * (i * 3 % 4), (-.10 + i * .095, 0, 2.04), (0, -10 if i == 4 else 0, 0), c)
        k.lathe([(.09, 0), (.09, .07), (.025, .09), (.025, .18), (.10, .28), (.12, .42), (.0, .38)], (.58, 0, 2.04), col='gold', m='metal', n=8, gloss=.8)
        block(k, 1.0, .40, .34, (-.18, 0, 2.64), (0, 0, 3), '#dca863'); k.solid(0, 0, w + .1, d, 2.6)

def stove(k, x=-3.66, y=1.40):
    """A little iron stove. Its pipe takes a bend and leaves through the first tooth of the roof."""
    block(k, 1.15, 1.05, .05, (x, y, FLOOR), col='#8f887d', m='stone', skip='b')
    with k.at(x, y, FLOOR + .05, rz=38):
        for sx in (1, -1): [block(k, .08, .08, .18, (sx * .24, sy * .22, 0), skip='bt', **IRON) for sy in (1, -1)]
        block(k, .66, .60, .66, (0, 0, .16), skip='', **IRON); block(k, .76, .70, .06, (0, 0, .82), skip='b', **IRON)
        block(k, .48, .05, .40, (0, -.32, .30), col='#1e1f24', skip='k', m='metal'); block(k, .34, .02, .25, (0, -.348, .38), col='#ff8a33', skip='kb', glow=.95, m='led'); [block(k, .025, .02, .25, (u, -.362, .38), skip='kb', **IRON) for u in (-.08, .08)]; k.ball(.035, (.28, -.35, .50), n=1, **STEEL)
        with k.at(.14, .02, .88): k.lathe([(.12, 0), (.15, .07), (.12, .17), (.05, .21), (0, .24)], col='#2f78c4', n=10, gloss=.6); k.tube([(.12, 0, .07), (.21, 0, .15), (.25, 0, .20)], .025, col='#2f78c4', n=5); k.tube([(-.11, 0, .17), (-.07, 0, .32), (.07, 0, .32), (.11, 0, .17)], .016, col=BLACK, n=4)
        k.lamp(0, -.50, .52, 3.4, '#ff9a4a', 1.8, .08, 0)
    p = [(x, y, FLOOR + .92), (x, y, 2.20), (x + .16, y + .02, 2.42), (-2.10, 1.54, 3.46), (-1.98, 1.55, 3.64), (-1.98, 1.55, roofline(-1.98) + .1)]; k.tube(p, .105, col='#4a4d57', n=8, round=False, m='metal', gloss=.35); k.solid(x, y, .8, .8, 1.2)

def armchair(k, x=-3.45, y=-.75, rz=58):
    """For reading by the stove, with a striped blanket over one arm."""
    c = dict(m='cloth', b=.05, seg=1); red = '#c1502f'
    with k.at(x, y, FLOOR, rz=rz):
        k.box(.92, .84, .26, (0, 0, .10), col=red, **c); k.box(.62, .66, .18, (0, -.06, .34), col='#d9683f', **c); k.box(.72, .24, .74, (0, .34, .32), (-10, 0, 0), red, **c)
        for s in (1, -1): k.box(.18, .78, .40, (s * .40, -.02, .26), col=red, **c)
        k.box(.42, .14, .36, (.08, .16, .52), (-24, 0, 14), '#edbd35', **c)
        for i in range(4): block(k, .24, .13, .03, (-.40, -.24 + i * .13, .655), col=(CREAM, TEAL)[i % 2], m='cloth'); block(k, .03, .13, .32, (-.505, -.24 + i * .13, .35), col=(CREAM, TEAL)[i % 2], m='cloth', skip='br')
    k.solid(x, y, .9, .9, 1)

def printer(k, x=3.72, y=1.50, rz=-42):
    """A 3D printer in the middle of a job: it makes a finger for the claw."""
    with k.at(x, y, FLOOR, rz=rz):
        block(k, .96, .70, .74, col='#8a5630', m='wood', skip='bt'); block(k, 1.04, .78, .06, (0, 0, .74), col='#c07f43', m='wood')
        for s in (1, -1): block(k, .43, .03, .60, (s * .225, -.36, .07), col=TEAL, skip='k'); k.ball(.032, (s * .06, -.39, .38), col='gold', n=1, m='metal')
        with k.at(0, 0, .80):
            bar = dict(col=BLACK, gloss=.4, m='metal', skip='')
            for sx in (1, -1): [block(k, .065, .065, .74, (sx * .34, sy * .28, 0), **bar) for sy in (1, -1)]; [block(k, .065, .56, .065, (sx * .34, 0, z), **bar) for z in (0, .675)]
            for s in (1, -1): [block(k, .68, .065, .065, (0, s * .28, z), **bar) for z in (0, .675)]
            block(k, .50, .46, .03, (0, 0, .12), col='#edbd35', skip='b', gloss=.5); rod(k, (-.34, 0, .52), (.34, 0, .52), .018, STEEL['col'], 4); block(k, .13, .13, .14, (.05, 0, .45), col='orange', skip='')
            with k.at(-.02, 0, .425, k=.19): k.slab([(-.07, 0), (.055, 0), (.085, -.34), (.315, -.50), (.255, -.70), (.315, -.80), (.315, -1.14), (.24, -1.45), (-.02, -1.45)], .30, col=WHITE, b=0)
            block(k, .56, .03, .03, (0, -.24, .650), col='#dff2ff', skip='', glow=1, m='led'); k.lathe([(.04, 0), (.17, 0), (.17, .10), (.04, .10)], (-.10, .10, .92), (90, 0, 0), 'orange', n=12, smooth=30); block(k, .05, .06, .20, (-.10, .05, .74), **bar); k.tube([(.05, .04, 1.0), (.16, .02, .98), (.12, 0, .74), (.05, 0, .58)], .013, col=WHITE, n=4)
            k.lamp(0, -.12, .60, 2.0, '#dff2ff', .7, .06, .2)
        k.solid(0, 0, 1, .75, 1.6)

def pendant(k, x, y, z, col, r=.27):
    """An enamel lamp on a cord from the beam."""
    rod(k, (x, y, EAVE - .02), (x, y, z + .16), .012, BLACK, 4, 'plain'); k.lathe([(.05, .20), (.06, .10), (r * .62, .05), (r, -.09), (r * .94, -.09), (r * .55, .02), (0, .05)], (x, y, z), col=col, m='metal', n=14, gloss=.5)
    k.ball(.075, (x, y, z - .035), col='lamp', n=1, glow=1, m='led'); k.lamp(x, y, z - .15, 7.0, GOLDEN, 4.0, .07, .7, 1)

def loose(k):
    """On the floor and on the walls: signs that somebody was here five minutes ago."""
    cols = ('#c1502f', CREAM, TEAL, CREAM, '#e0962f')
    for i in range(9): block(k, .32, 1.70, .05, (-1.75 + i * .32, .50, FLOOR), col=cols[i % 5], m='cloth', skip='bk' + 'l' * (i > 0) + 'r' * (i < 8))          # a striped rug
    with k.at(1.0, WALL - 1.30, FLOOR): k.cyl(.23, .08, (0, 0, .60), col='#d08a45', n=12, b=0, m='wood'); [rod(k, (.12 * math.cos(a), .12 * math.sin(a), .60), (.25 * math.cos(a), .25 * math.sin(a), 0), .027, OAK, 4, 'wood') for a in (.6, 2.7, 4.8)]        # the stool
    q = random.Random(9); patch(k, [(math.cos(a) * r, math.sin(a) * r * .7) for i in range(16) for a, r in [(i * math.tau / 16, .52 * q.uniform(.75, 1.15))]], (2.62, WALL - 1.12, FLOOR + .010), col='#f0c98a', m='wood'); k.cyl(.26, .10, (2.70, WALL - 1.02, FLOOR), col='#f0c98a', n=9, r2=.02, b=0, m='wood')       # sawdust below the vise
    with k.at(2.0, WALL - 1.12, FLOOR, rz=14): block(k, .50, .38, .30, col='#c98d4e', m='wood', skip='bt'); [rod(k, (u, v, .1), (u + a, v + b, h), .032, c, 4, 'wood') for u, v, a, b, h, c in ((-.12, 0, -.14, .05, .80, '#f0c98a'), (.02, .06, .04, .06, .95, '#c07f43'), (.12, -.04, .16, -.04, .70, '#dca863'), (.0, -.08, -.02, -.12, .60, '#f0c98a'))]
    k.ball(.14, (-2.45, -.35, FLOOR + .14), col=WHITE, n=2, gloss=.3); [k.ball(.055, tuple(Vector((-2.45, -.35, FLOOR + .14)) + Vector(v).normalized() * .10), col=BLACK, n=1) for v in ((0, -1, .3), (.8, -.3, .6), (-.8, -.2, .5), (.1, .2, 1))]
    with k.at(-4.0, .35, FLOOR): k.lathe([(.22, 0), (.28, .34), (.25, .34), (.2, .1), (0, .1)], col='#c98d4e', n=10, m='cloth'); [k.cyl(.065, .46, (.07 * math.cos(i * 2.1), .07 * math.sin(i * 2.1), .08), (12 * math.sin(i * 2.1), 12 * math.cos(i * 2.1), 0), ('#7d5a41', '#6d4a34')[i % 2], n=6, b=0, m='wood') for i in range(4)]
    with k.at(-4.42, -1.9, FLOOR, ry=8): k.slab([(-.13, 0), (.13, 0), (.16, .12), (.16, .86), (.0, 1.0), (-.16, .86), (-.16, .12)], .04, rot=(0, 0, 90), col='orange', b=0); [k.cyl(.05, .24, (.07, -.12, z), (-90, 0, 0), CREAM, n=8, b=0) for z in (.20, .76)]        # a skateboard
    # a clock and drawings on the wall, left of the tools
    with k.at(-2.02, WALL, 2.52): k.cyl(.24, .05, rot=(90, 0, 0), col=BLACK, n=16, b=0); k.cyl(.20, .06, rot=(90, 0, 0), col='#fbf6e8', n=16, b=0); lath(k, (0, 0), (-.08, .08), .03, .01, -.062, BLACK); lath(k, (0, 0), (.13, .07), .024, .01, -.064, BLACK)
    for x, z, w, h, a in ((-2.35, 1.86, .52, .38, -2), (-1.72, 1.94, .38, .50, 3)):
        with k.at(x, WALL - .015, z, ry=a), k.at(rx=90): paper(k, w, h)

def next_plane(k, y=.15, z=2.02, w=2.02, h=1.42):
    """On the left wall: the blueprint of the next plane, and in front of it the plane itself, as far as it is."""
    with k.at(-W / 2 + THICK, y, z, rz=90):
        block(k, w, .02, h, (0, -.01, 0), col='#24508f', skip='k', mid=True, m='sign')
        for u, v in ((0, h / 2 - .05), (0, .05 - h / 2)): block(k, w - .06, .012, .022, (u, -.024, v), col='#cfe4f5', skip='k', m='sign')
        with k.at(0, -.13, -.06, rx=90, ry=172, k=.70): bones(k)

def bones(k, span=2.7):
    """Balsa ribs and spars, and the first third covered with tissue. Its nose points to -y."""
    wood = '#ffdf9f'; n = 10; chord = lambda u: .42 * (1 - .32 * (abs(u) / (span / 2)) ** 3); rise = lambda u: .12 + .12 * abs(u) / (span / 2)
    U = [-span / 2 + span * i / (n - 1) for i in range(n)]
    for u in U[4:]: c = chord(u); k.slab([(0, 0), (c * .12, .045), (c * .45, .05), (c, .01), (c * .5, -.01)], .034, (u, -.14, rise(u)), (0, 0, 90), wood, 0, m='wood')
    for t, h, r in ((0, 0, .026), (.35, .045, .018), (1, .01, .022)): k.tube([(u, -.14 + chord(u) * t, rise(u) + h) for u in (U[0], 0, U[-1])], r, col=wood, n=4, round=False, m='wood')
    V = [(u, -.14 + chord(u) * t, rise(u) + h + .012) for u in U[:5] for t, h in ((0, 0), (.15, .05), (.5, .05), (1, .01))]; k.mesh(V, [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for i in range(4) for j in range(3)], col='#fbeccb', m='cloth', smooth=60, mods=[thicken(.012)])
    S = [(-.52, .07, .08), (-.20, .085, .105), (.15, .075, .09), (.60, .05, .06), (1.10, .02, .03)]
    for sx in (1, -1): [k.tube([(sx * w, y, .02 + sz * h) for y, w, h in S], .018, col=wood, n=4, round=False, m='wood') for sz in (1, -1)]
    for y, w, h in S[:4]: [rod(k, (-w, y, .02 + s * h), (w, y, .02 + s * h), .012, wood, 4, 'wood') for s in (1, -1)]; [rod(k, (s * w, y, .02 - h), (s * w, y, .02 + h), .012, wood, 4, 'wood') for s in (1, -1)]
    for a, b in zip(S, S[1:]): [rod(k, (s * a[1], a[0], .02 - a[2]), (s * b[1], b[0], .02 + b[2]), .010, wood, 3, 'wood') for s in (1, -1)]
    block(k, .90, .20, .025, (0, 1.02, .06), col='#fbeccb', m='cloth', skip=''); k.slab([(.90, .05), (1.14, .05), (1.16, .36), (1.02, .38)], .025, rot=(0, 0, 90), col='#fbeccb', m='cloth', b=0); block(k, .15, .10, .17, (0, -.57, .02), col='#d08a45', m='wood', skip='', mid=True)

def furnish(k):
    tool_wall(k); shelf_above(k); tube_lamp(k); spools(k); bench(k); on_the_bench(k); rack(k); stove(k); armchair(k); printer(k); next_plane(k); loose(k)
    for x, c in ((-1.20, TEAL), (.75, '#d8492f'), (2.70, TEAL)): pendant(k, x, 1.02, 2.58, c)
    for x in (-2.55, .60, 3.75): rod(k, (x, -.55, 4.75), (x, -.55, 4.15), .012, BLACK, 4, 'plain'); k.ball(.085, (x, -.55, 4.08), k=(1, 1, 1.25), col='lamp', n=1, glow=1, m='led'); k.lamp(x, -.55, 4.08, 5.2, GOLDEN, 3.4, .06, .8)       # bulbs under the roof make its windows glow
    k.solid((BENCH[0] + BENCH[1]) / 2, WALL - .44, BENCH[1] - BENCH[0], .9, 1.1)
