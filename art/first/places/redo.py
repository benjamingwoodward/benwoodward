"""Redo (age 22): a parcel hall with an office on top, on a terrace high over the valley. Autumn, night.

One conveyor leaves the building, turns around the terrace and goes back in: a return, as a loop you can see from the road.
Three machines stand along it, one for each number of the story. Everything is drawn in the frame of the terrace:
+x is the way the road runs past, -y looks at the road, +y at the valley, and z = 0 is the terrace floor.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
import re
import stone
from mathutils.bvhtree import BVHTree
from tech import *

k = Kit('redo')
OX, OY, TURN, FLOOR = 21.8, -15.4, 218, 13.05
GREEN, DARK, CONCRETE, CREAM, CARTON, CEILING = '#1f6552', '#2f3348', '#c4b9aa', '#f4e6cb', '#cf9a5e', '#d3985a'
AUTUMN = ['#e2762f', '#f0ab3c', '#cc4f30', '#f3cc62']
def world(x, y): a = math.radians(TURN); return OX + x * math.cos(a) - y * math.sin(a), OY + x * math.sin(a) + y * math.cos(a)
def land(x, y): return ground(*world(x, y)) - FLOOR


# ---------- the loop ----------
MID, BEND, WEST, EAST = .85, 2.4, -5.4, 1.7             # two straight runs and two half circles: the middle line, the radius, the centers
WALL = -1.5                                             # the concrete wall that the loop passes twice
HOLE, WIDE = 1.08, .95                                  # middle height and radius of the round door in it
SIDE, ARC = EAST - WEST, math.pi * BEND; ROUND = 2 * (SIDE + ARC); STEP = ROUND / (2 * round(ROUND / .30))
AT_RING, AT_GATE = WALL - WEST, 2 * SIDE + 1.5 * ARC    # meters along the loop

def loop_path():
    out = []
    for i in range(round(ROUND / STEP)):
        s = i * STEP
        if s < SIDE: out.append((WEST + s, MID - BEND))
        elif s < SIDE + ARC: a = (s - SIDE) / BEND - math.pi / 2; out.append((EAST + BEND * math.cos(a), MID + BEND * math.sin(a)))
        elif s < 2 * SIDE + ARC: out.append((EAST - (s - SIDE - ARC), MID + BEND))
        else: a = (s - 2 * SIDE - ARC) / BEND + math.pi / 2; out.append((WEST + BEND * math.cos(a), MID + BEND * math.sin(a)))
    # low in front, high at the back, so that the road sees the whole loop
    keys = [(0, .70), (SIDE, .68), (SIDE + ARC, 2.14), (SIDE + ARC + EAST - WALL, 2.14), (2 * SIDE + ARC, 1.52), (AT_GATE, 1.08), (ROUND, .70)]
    z = np.interp(np.arange(len(out)) * STEP, *zip(*keys)); w = round(1.1 / STEP); z = sum(np.roll(z, j) for j in range(-w, w + 1)) / (2 * w + 1)
    return [Vector((x, y, float(h))) for (x, y), h in zip(out, z)]

LOOP = loop_path(); FRAME = frames(LOOP, True)
CUTS = [round(s / STEP) for a, b, n in ((0, SIDE, 5), (SIDE, SIDE + ARC, 22), (SIDE + ARC, 2 * SIDE + ARC, 8), (2 * SIDE + ARC, ROUND, 22)) for s in np.linspace(a, b, n, endpoint=False)]      # short pieces in the bends
def along(s): return FRAME[round(s / STEP) % len(LOOP)]

@contextmanager
def riding(name, s):
    """A node that lies on the conveyor, s meters along it. Its +y points the way it travels."""
    p, right, up = along(s); m = k.stack[-1] @ (Matrix.Translation(p) @ Matrix((right, up.cross(right), up)).transposed().to_4x4())
    with k.node(name, tuple(m.translation), tuple(math.degrees(a) for a in m.to_euler())): yield

def conveyor():
    V, F = [], []
    for p, s, u in FRAME[::2]:                          # rollers, seen from above only
        f, b = u.cross(s), len(V); V += [p + s * e + f * y + u * z for e in (-.46, .46) for y, z in ((-.10, -.06), (-.045, 0), (.045, 0), (.10, -.06))]; F += [(b + i, b + i + 4, b + i + 5, b + i + 1) for i in range(3)]
    k.mesh(V, F, keep=True, smooth=0, col='#8f9bb0', m='metal', gloss=.5); path = [FRAME[i] for i in CUTS]
    sweep(k, path, bar(-.5, .5, -.18, -.12), closed=True, col='#23263a', m='metal')
    for e in (1, -1):
        sweep(k, path, [(e * .50, -.24), (e * .60, -.24), (e * .60, .13), (e * .50, .13)], closed=True, col=CREAM, m='metal'); line(k, [p + s * e * .635 - u * .19 for p, s, u in path], WARM, closed=True)
    n = 12
    for i in range(n):                                  # one strong leg every few steps
        s = (i + .45) * ROUND / n; p, right, up = along(s); rz = math.degrees(math.atan2(right.y, right.x))
        if min(abs(s - AT_RING), abs(s - AT_GATE)) < .8: continue
        block(k, .16, .16, p.z - .28, (p.x, p.y, 0), (0, 0, rz), DARK, m='metal'); block(k, 1.0, .14, .12, (p.x, p.y, p.z - .32), (0, 0, rz), DARK, m='metal')
    for i in range(20): p, right, up = along(AT_RING + i * ROUND / 20); f = up.cross(right); k.spot(f'loop_{i + 1:02d}', *p, rz=math.degrees(math.atan2(-f.x, f.y)))

def package(w, d, h, col=CARTON, tape='orange', at=(0, 0, 0), rz=0, label=True):
    """A parcel with a strip of tape around it."""
    with k.at(*at, rz=rz):
        block(k, w, d, h, col=col, m='plain', j=.05); block(k, .13, d + .07, .035, (0, 0, h), col=tape); [block(k, .13, .035, h * .55, (0, s * (d / 2 + .017), h * .45), col=tape) for s in (1, -1)]
        if label: block(k, w * .30, .035, h * .40, (w * .29, -d / 2 - .017, h * .28), col='white')

def storefront(wall, stripe, roof, w=.80, d=.72, h=.46):
    """A web store as a small corner shop: a striped awning and a lit window on the two sides that the road sees. It rides the conveyor to be opened."""
    block(k, w, d, h, col=wall, m='plaster'); top = [(w * .56, d * .56), (-w * .56, d * .56), (-w * .56, -d * .56), (w * .56, -d * .56)]
    k.mesh([(x, y, h) for x, y in top] + [(0, d * .12, h + .27), (0, -d * .12, h + .27)], [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], keep=True, smooth=0, col=roof, m='shingle')
    for turn, wide, deep in ((180, w, d), (90, d, w)):   # +y is the way it travels, +x is to the right of it
        with k.at(rz=turn):
            block(k, wide * .52, .05, h * .48, (-wide * .17, -deep / 2 - .01, h * .10), col='#ffc35e', m='led', glow=.26); block(k, wide * .22, .05, h * .62, (wide * .30, -deep / 2 - .01, 0), col=roof, m='wood')
            for i in range(4): x = wide * (i / 4 - .5); prism(k, [(-deep / 2, h * .84), (-deep / 2, h * 1.02), (-deep / 2 - .13, h * .80), (-deep / 2 - .13, h * .62)], x, x + wide / 4, col='white' if i % 2 else stripe, m='cloth')

def freight():
    """What rides on the loop: parcels from the building, stores on their way to the gate."""
    size = [(.62, .54, .44, CARTON, 'orange'), (.54, .66, .32, '#2f8f86', 'white'), (.70, .52, .46, 'white', 'orange'), (.52, .56, .40, 'orange', 'white'), (.66, .60, .30, CARTON, 'teal'), (.56, .50, .46, '#dfb072', 'orange'), (.62, .52, .36, '#2f8f86', 'white'), (.60, .56, .40, '#dfb072', 'teal')]
    for i, ((w, d, h, col, tape), s) in enumerate(zip(size, (.95, 2.45, AT_RING + .12, 6.2, 9.4, 12.8, 16.3, 27.75))):
        with riding(f'parcel{i + 1}', s): package(w, d, h, col, tape, rz=90 + (-1) ** i * 5)
    for i, (s, look) in enumerate(((AT_GATE, (CREAM, 'orange', '#34508a')), (22.75, ('#7fb8c9', 'red', DARK)), (19.75, ('#f0b9a2', 'teal', '#a63d2c')))):
        with riding(f'store{i + 1}', s): storefront(*look)


# ---------- the terrace ----------
def bow(y0, x0, x1, y1=5.3, n=26):
    """The plan of the terrace, counterclockwise: straight in front, and the whole left end round, like the loop on top of it."""
    r, cy = (y1 - y0) / 2, (y1 + y0) / 2; return [(x1, y0), (x1, y1)] + [(x0 + r * math.cos(t), cy + r * math.sin(t)) for t in (math.radians(90 + 180 * i / n) for i in range(n + 1))]

def terrace():
    top, base = bow(-3.6, WEST, 5.25), bow(-3.22, WEST, 5.1, 4.92); m = len(top)
    pavement(k, top, 0, 1.05, col='#a39a98', m='stone', gloss=.25); skirt(k, top, [-.24, 0], col='#d8ccba', m='stone')
    k.mesh([(x, y, -.24) for x, y in base + top], [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], keep=True, col=CONCRETE, m='stone')          # its underside, seen from the valley
    skirt(k, base, [-6.6, -5, -3.6, -2.4, -1.4, -.7, -.24], col=CONCRETE, m='stone'); line(k, [(x * 1.004, y + (.035 if y > MID else -.035), -.20) for x, y in top[1:] + top[:1]], WARM)
    pavement(k, [(5.25, -3.05), (10.9, -3.05), (10.9, 5.1), (5.25, 5.1)], -.09, 1.1, col='#6f6c7c', m='cobble'); skirt(k, [(5.2, -3.05), (10.9, -3.05), (10.9, 5.1), (5.2, 5.1)], [-6.4, -4.6, -3, -1.6, -.6, -.09], col=CONCRETE, m='stone')
    # a bench of cedar follows the round end, and a railing the valley side
    P = [(x + WEST, y + MID, 0) for x, y, _ in circle(4.12, 20, a0=122, a1=243)]; sweep(k, P, bar(-.20, .20, 0, .36), col=CONCRETE, m='stone'); sweep(k, P, bar(-.29, .29, .36, .46), col=CEDAR, m='wood'); line(k, [(WEST + (x - WEST) * 1.06, MID + (y - MID) * 1.06, .30) for x, y, _ in P], WARM)
    rail(k, [(10.75, 4.95, -.09), (5.3, 4.95, -.09)], post=DARK, m='metal'); rail(k, [(5.2, 5.1, 0), (WEST, 5.1, 0)] + [(x + WEST, y + MID, 0) for x, y, _ in circle(4.25, 3, a0=101, a1=122)], post=DARK, m='metal')
    # the wall over the valley: pilasters, two long lit windows, red vines, and between them the sign of the house
    for x in (-4.9, -1.75, 2.55, 5.0, 10.7): block(k, .36, .24, 6.3, (x, 5.02 if x < 5.1 else 5.16, -6.56), col='#d8ccba', m='stone')
    for x, y in ((-3.35, 4.94), (7.9, 5.12)):
        with k.at(x, y, 0, rz=180): pane(0, -2.35, 2.2, 1.15, nx=3, seed=.3 + x * .05)
    for i, x in enumerate((-4.6, -3.9, 3.3, 4.0, 9.6, 10.3)): crown(k, .42, (x, 5.12 if x < 5 else 5.2, -.45 - .3 * (i % 2)), [AUTUMN[2], AUTUMN[0]], n=16, kk=(1.2, .45, 1.2), size=.18, seed=60 + i)
    sign(k, round_arrow(1.12, .44), .10, (.4, 5.05, -1.85), (0, 0, 180), '#ffd592', glow=.20)


# ---------- the building ----------
X0, X1, Y0, Y1, HALL = WALL, 5.1, -2.9, 4.4, 3.0        # the parcel hall
U0, U1, V0, V1, UP, HEAD, ROOF = -3.0, 5.3, -3.2, 5.0, 3.32, 5.62, 6.0     # the office on top reaches out over the terrace
CORNER = (2.55, 1.75)                                   # up to here the corner is glass

def pane(x, z, w, h, y=0, nx=2, frame=DARK, room='office', seed=None):
    """A window with a bold frame on a wall whose face is at y."""
    k.window(x, z, w, h, y - .012, room, 1, seed, spill=.8); [block(k, .12, .14, h + .24, (x + s * (w + .12) / 2, y - .05, z - .12), col=frame, m='wood') for s in (1, -1)]; [block(k, w, .14, .12, (x, y - .05, q), col=frame, m='wood') for q in (z - .12, z + h)]
    for i in range(1, nx): block(k, .06, .06, h, (x - w / 2 + w * i / nx, y - .06, z), col=frame, m='wood')

def hall():
    pavement(k, [(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)], .06, 1.1, col='#c2ab92', m='stone', gloss=.35); block(k, X1 - X0, .10, .06, ((X0 + X1) / 2, Y0 + .02, 0), col='#d8ccba', m='stone')
    # the concrete wall to the left: a round hole for the loop to go in, a slot for it to come out
    with k.at(WALL, MID, 0, rz=-90): k.slab([(MID - Y1, 0), (MID - Y0, 0), (MID - Y0, HALL), (MID - Y1, HALL)], .24, col=CONCRETE, m='stone', b=0, sub=1.2, cut=[cutter('cyl', WIDE + .06, 1, (BEND, 0, HOLE), (90, 0, 0), n=20), cutter('box', size=(1.40, 1, 1.12), at=(-BEND, 0, 2.36))])
    with k.at(WALL, MID + BEND, 0, rz=-90): [block(k, *s, col=DARK, m='metal') for s in ((.14, .40, 1.40, (.77, 0, 1.68)), (.14, .40, 1.40, (-.77, 0, 1.68)), (1.68, .40, .14, (0, 0, 1.66)))]
    # posts and one beam towards the road, glass towards the valley
    for x in (WALL + .02, 1.8, X1 - .08): block(k, .26, .22, HALL, (x, Y0 + .02, 0), col=DARK, m='metal')
    block(k, X1 - X0, .20, .26, ((X0 + X1) / 2, Y0 + .08, HALL - .28), col=DARK, m='metal')
    for x in (X0 + .06, .15, 1.8, 3.45, X1 - .06): block(k, .13, .14, HALL, (x, Y1, 0), col=DARK, m='metal')
    for z in (0, 1.0, HALL - .16): block(k, X1 - X0, .12, .12, ((X0 + X1) / 2, Y1, z), col=DARK, m='metal')
    with glass(k): sheet(k, [(X0, Y1, .1), (X1, Y1, .1), (X1, Y1, HALL - .1), (X0, Y1, HALL - .1)], [(0, 1, 2, 3)], both=True, col='#dff2f6', m='glass', gloss=1)
    for x in (.1, 1.8, 3.5): block(k, .16, 5.3, .24, (x, -.15, HALL - .27), col=CEDAR_DARK, m='wood'); block(k, .16, 1.8, .10, (x, 3.4, HALL - .12), col=CEDAR_DARK, m='wood')       # thinner over the loop, so that the stores fit under them
    # the right wall with two loading docks under one long roof
    plane(k, (X1 + .02, Y0, -.1), (0, Y1 - Y0, 0), (0, 0, HALL + .1), 1.2, col=CEDAR, m='boards'); plane(k, (X1 - .05, Y0, 0), (0, 0, HALL), (0, Y1 - Y0, 0), 1.2, col='#b98350', m='boards')
    for y in (-1.45, 2.2):
        for s in (1, -1): block(k, .34, .22, 2.35, (X1 + .16, y + s * 1.02, -.09), col='#23263a', m='cloth')
        block(k, .34, 2.26, .30, (X1 + .16, y, 2.26), col='#23263a', m='cloth'); k.lamp(X1 + 1.1, y, 2.62, 4.2, p=.42, size=.05, halo=.3, down=1)
    block(k, 2.0, Y1 - Y0 + .3, .15, (X1 + 1.1, (Y0 + Y1) / 2, HALL - .04), col=DARK, m='metal'); line(k, [(X1 + 2.13, Y0 - .1, HALL + .02), (X1 + 2.13, Y1 + .1, HALL + .02)], WARM); line(k, [(X1 + .3, Y0 - .18, HALL + .02), (X1 + 2.1, Y0 - .18, HALL + .02)], WARM)

def hall_inside():
    with k.at(1.0, .95, .06):                           # the packing table in the middle of the loop
        block(k, 2.4, .95, .09, (0, 0, .78), col='#d9a566', m='wood'); [block(k, .10, .85, .78, (s * 1.05, 0, 0), col=DARK, m='metal') for s in (1, -1)]
        package(.62, .50, .40, at=(-.70, .08, .87), rz=8); package(.46, .40, .26, '#2f8f86', 'white', (-.66, .06, 1.31), -10); package(.52, .42, .22, 'white', 'orange', (.05, -.10, .87), 14); screen(k, .56, .36, (.80, .14, .87), 24, seed=8); mug(k, (.45, -.28, .87), 'orange')
        [package(.62, .60, .46, c, t, (x, 0, .02), r) for x, c, t, r in ((-.55, '#dfb072', 'teal', 4), (.35, CARTON, 'orange', -5))]
    for z in (.12, .92): block(k, 5.7, .70, .07, (1.7, 3.62, z), col='#d9a566', m='wood')         # a low shelf under the high run of the loop
    for x in (-1.1, .8, 2.7, 4.5): block(k, .09, .74, 1.65, (x, 3.62, 0), col=DARK, m='metal')
    for x, z, w, h, c, t in ((-.55, .19, .80, .52, CARTON, 'orange'), (.35, .19, .60, .40, 'white', 'teal'), (1.35, .19, .74, .58, '#dfb072', 'orange'), (2.2, .19, .62, .36, CARTON, 'white'), (3.25, .19, .80, .50, '#2f8f86', 'white'), (4.05, .19, .56, .42, CARTON, 'orange'),
                             (-.70, .99, .56, .40, 'orange', 'white'), (.20, .99, .78, .52, CARTON, 'teal'), (1.25, .99, .60, .34, '#dfb072', 'orange'), (2.1, .99, .72, .50, 'white', 'orange'), (3.2, .99, .60, .44, CARTON, 'orange'), (4.0, .99, .62, .54, '#dfb072', 'teal')): package(w, .56, h, c, t, (x, 3.60, z), 0, label=False)
    for x, y in ((-.55, 1.0), (1.2, .6), (3.0, 1.1)): pendant(k, (x, y, HALL - .05), .45, .30, GREEN, 1.0, 5.5)
    k.lamp(.4, MID - BEND, HALL - .45, 4.4, p=.58, size=.05, halo=.2); k.lamp(3.2, MID - BEND - .2, HALL - .45, 4.4, p=.58, size=.05, halo=.2)
    # three cables run from the servers along the ceiling to the table
    for i, c in enumerate(('orange', 'signal', 'white')): y = -2.52 + i * .12; k.tube([(4.05, y + .1, 2.3), (4.0, y, 2.62), (3.7, y, 2.68), (.8, y, 2.68), (.62, y + .3, 2.66), (.6, 2.4, 2.66)], .036, col=c, m='plain', n=5)
    servers()

def servers():
    """A cabinet with a glass door and rows of small lights: the only cold light in the hall."""
    q = random.Random(12); rows = {}
    with k.at(4.18, -2.12, .06, rz=-40):
        block(k, 1.10, .62, 2.30, (0, .10, 0), col='#1d2133', m='metal'); [block(k, .10, .12, 2.34, (s * .54, -.24, 0), col='#465072', m='metal') for s in (1, -1)]; [block(k, 1.0, .12, .10, (0, -.24, z), col='#465072', m='metal') for z in (0, 2.24)]
        for i in range(15):
            x, z = -.44, .19 + i * .135
            while x < .42:
                w = q.choice((.05, .05, .05, .13)); c = q.choice((CYAN, CYAN, CYAN, '#4fd08c', '#4fd08c', '#e8f4ff', '#ffa040'))
                if q.random() < .84: V, F = rows.setdefault(c, ([], [])); b = len(V); V += [(x, -.29, z), (x + w, -.29, z), (x + w, -.29, z + .052), (x, -.29, z + .052)]; F.append((b, b + 1, b + 2, b + 3))
                x += w + .055
        for c, (V, F) in rows.items(): k.mesh(V, F, keep=True, col=c, m='led', glow=.26)
        with glass(k): sheet(k, [(-.49, -.33, .1), (.49, -.33, .1), (.49, -.33, 2.24), (-.49, -.33, 2.24)], [(0, 1, 2, 3)], col='#dff2f6', m='glass', gloss=1)
        k.lamp(0, -.75, 1.2, 3.0, 'signal', .34, .05, .4)

def office():
    """The upper floor: one long cedar room, glass around the corner that looks down the road."""
    cx, cy, w, d, e = (U0 + U1) / 2, (V0 + V1) / 2, U1 - U0, V1 - V0, .055; gx, gy = CORNER; h = HEAD - UP
    # its floor slab: four sides, a narrow rim on top, and the cedar ceiling of the hall below, which is calm in the corner behind the number
    x0, x1, y0, y1, low, c = U0 - e, U1 + e, V0 - e, V1 + e, HALL - .02, 2.4; skirt(k, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], (low, UP), col=DARK, m='metal')
    for x, y, a, b in ((x0, y0, x1 - x0, .08), (x0, y1 - .08, x1 - x0, .08), (x0, y0 + .08, .08, y1 - y0 - .16), (x1 - .08, y0 + .08, .08, y1 - y0 - .16)): plane(k, (x, y, UP), (a, 0, 0), (0, b, 0), 9, col=DARK, m='metal')
    for x, y, a, b, m in ((x0, y0, c, c, CALM), (x0, y0 + c, c, y1 - y0 - c, 'boards'), (x0 + c, y0, x1 - x0 - c, y1 - y0, 'boards')): plane(k, (x, y, low), (0, b, 0), (a, 0, 0), 1.2, col=CEILING, m=m)
    line(k, [(U1 + .05, V0 - .09, HALL + .03), (U0 - .09, V0 - .09, HALL + .03), (U0 - .09, V1 + .09, HALL + .03), (U1 + .05, V1 + .09, HALL + .03)], WARM)
    plane(k, (gx, V0, UP), (U1 - gx, 0, 0), (0, 0, h), 1.2, col=CEDAR, m='boards'); plane(k, (U0, gy, UP), (0, 0, h), (0, V1 - gy, 0), 1.2, col=CEDAR, m='boards'); plane(k, (U1, V0, UP), (0, d, 0), (0, 0, h), 1.2, col=CEDAR, m='boards'); plane(k, (U0, V1, UP), (0, 0, h), (w, 0, 0), 1.2, col=CEDAR, m='boards')
    for x, y in ((gx, V0), (U1, V0), (U1, V1), (U0, V1), (U0, gy)): block(k, .18, .18, h, (x, y, UP), col=CEDAR_DARK, m='wood')
    with k.at((gx + U1) / 2, V0, UP): pane(.02, .52, 1.45, 1.30, seed=.21)
    with k.at(U0, (gy + V1) / 2, UP, rz=-90): pane(0, .52, 1.75, 1.30, seed=.62)
    with k.at(U1, cy, UP, rz=90): pane(-2.2, .52, 1.6, 1.30, seed=.35); pane(1.6, .52, 1.6, 1.30, seed=.83)
    with k.at(cx, V1, UP, rz=180): [pane(-2.95 + i * 1.97, .30, 1.45, 1.70, seed=.12 + i * .23) for i in range(4)]
    # the glass corner: cedar fins outside, a dark sill and head
    block(k, .18, .18, h, (U0 + .05, V0 + .05, UP), col=DARK, m='metal')
    for z, t in ((UP, .14), (HEAD - .14, .14)): block(k, gx - U0, .16, t, ((U0 + gx) / 2, V0 + .06, z), col=DARK, m='metal'); block(k, .16, gy - V0, t, (U0 + .06, (V0 + gy) / 2, z), col=DARK, m='metal')
    for i in range(1, 5): block(k, .10, .26, h, (U0 + i * (gx - U0) / 5, V0 - .02, UP), col='#c98748', m='wood')
    for i in range(1, 5): block(k, .26, .10, h, (U0 - .02, V0 + i * (gy - V0) / 5, UP), col='#c98748', m='wood')
    with glass(k): sheet(k, [(U0 + .05, V0 + .05, UP), (gx, V0 + .05, UP), (gx, V0 + .05, HEAD), (U0 + .05, V0 + .05, HEAD), (U0 + .05, gy, UP), (U0 + .05, gy, HEAD)], [(0, 1, 2, 3), (4, 0, 3, 5)], col='#dff2f6', m='glass', gloss=1)
    # the roof: a dark edge over a cedar ceiling that runs from inside to outside
    o = .62; plane(k, (U0 - o, V0 - o, HEAD), (0, d + 2 * o, 0), (w + 2 * o, 0, 0), 1.2, col=CEILING, m='boards'); block(k, w + 2 * o + .06, d + 2 * o + .06, ROOF - HEAD - .02, (cx, cy, HEAD + .02), col=DARK, m='metal')

def chair(x, y, rz, col):
    with k.at(x, y, UP, rz=rz): block(k, .46, .46, .12, (0, 0, .46), col=col, m='cloth'); block(k, .44, .10, .44, (0, .24, .60), (-8, 0, 0), col, m='cloth'); block(k, .08, .08, .46, col=DARK, m='metal'); block(k, .50, .12, .06, col=DARK, m='metal')

def desk(x, y, rz, h, seed):
    """A desk on two broad legs, with a monitor. Some are raised to stand at."""
    with k.at(x, y, UP, rz=rz): block(k, 1.35, .68, .07, (0, 0, h), col='#e0b070', m='wood'); [block(k, .12, .52, h, (s * .52, 0, 0), col='white', m='metal') for s in (1, -1)]; screen(k, .74, .46, (-.12, .12, h + .07), 0, seed=seed); mug(k, (.48, -.12, h + .07), 'orange')

def office_inside():
    f, (gx, gy) = UP, CORNER; plane(k, (U0, V0, f + .01), (gx - U0, 0, 0), (0, gy - V0, 0), 1.1, col='#cf9f62', m=CALM); plane(k, (U0, gy - .04, f), (gx - U0, 0, 0), (0, 0, HEAD - f), 1.1, col='#e2b67e', m='boards'); plane(k, (gx - .04, V0, f), (0, 0, HEAD - f), (0, gy - V0, 0), 1.1, col='#d8a76c', m='boards')
    with k.at(-1.55, gy - .16, f + .92): block(k, 2.1, .06, 1.15, col='#fbf8f0', m='metal'); sign(k, round_arrow(.27, .11), .04, (-.58, -.11, .60), col='orange', glow=.1); [sign(k, [(x, z), (x + w, z), (x + w, z + .16), (x, z + .16)], .04, (0, -.11, 0), col=c, glow=.05) for x, z, w, c in ((.02, .78, .36, 'teal'), (.50, .78, .32, 'navy'), (.02, .46, .52, 'mustard'), (.02, .18, .30, 'navy'), (.42, .18, .40, 'teal'))]     # a loop and some boxes, as on every whiteboard
    desk(.75, 1.10, 6, .76, 21); desk(-2.25, .20, 78, 1.06, 24); desk(1.55, -.75, -70, .76, 27); chair(.65, .28, 186, 'mustard'); chair(.75, -.85, 100, '#4a8f9c')
    with k.at(gx - .24, .0, f, rz=-90):                 # shelves full of books and boxes, in large blocks of color
        q = random.Random(5); [block(k, 2.9, .36, .06, (0, 0, z), col=CEDAR_DARK, m='wood') for z in (.05, .62, 1.19, 1.76)]; [block(k, .07, .36, 1.8, (x, 0, 0), col=CEDAR_DARK, m='wood') for x in (-1.45, 0, 1.45)]
        for z in (.11, .68, 1.25):
            x = -1.38
            while x < 1.2: w = q.choice((.10, .14, .20, .34)); (block(k, w, .26, q.uniform(.26, .44), (x + w / 2, -.03, z), col=q.choice(('orange', CREAM, 'teal', 'mustard', 'falu', 'navy', '#7fb8c9', 'white')), m='cloth', j=.05) if q.random() < .85 and abs(x + w / 2) > .12 else None); x += w + .02
    with k.at(.72, -2.35, f, rz=180):                   # a sofa by the window, with a blanket over its back
        block(k, 2.0, .80, .26, (0, 0, .12), col=GREEN, m='cloth'); block(k, 2.0, .22, .50, (0, .34, .34), (-8, 0, 0), GREEN, m='cloth'); [block(k, .22, .80, .44, (s * .98, 0, .12), col=GREEN, m='cloth') for s in (1, -1)]; [block(k, .84, .60, .15, (s * .44, -.06, .38), col='#2f8068', m='cloth') for s in (1, -1)]; block(k, .52, .30, .56, (.46, .36, .34), (-8, 0, 0), CREAM, m='cloth'); k.plate(.42, .42, .16, .10, (-.55, .08, .70), (-16, 8, 0), 'mustard', m='cloth', b=0, n=2)
    k.cyl(.42, .07, (-.75, -1.55, f + .46), col='#e0b070', m='wood', n=14, b=0); block(k, .10, .10, .46, (-.75, -1.55, f), col=DARK, m='metal'); mug(k, (-.62, -1.60, f + .53), 'orange'); block(k, .36, .26, .05, (-.88, -1.46, f + .53), (0, 0, 20), 'white')
    plane(k, (-1.9, -2.6, f + .06), (3.5, 0, 0), (0, 1.9, 0), 2, col='#c65f3c', m='cloth')
    pot(k, (-2.42, -2.55, f), .28, .42, 'white', '#6fa04e', 1.45, 13, .26, seed=11, droop=.42); pot(k, (2.0, 1.15, f), .22, .34, 'terracotta', '#86b356', 1.0, 12, .20, seed=14, droop=.5)
    for x, y, c, drop in ((-2.0, -1.35, 'orange', .55), (-.15, -.70, CREAM, .70), (1.35, -1.75, 'orange', .55)): pendant(k, (x, y, HEAD), drop, .32, c, .75, 5.2)
    k.lamp(-.8, .85, f + 1.9, 3.8, p=.40, size=.05, halo=.15); k.lamp(1.6, .55, f + 1.8, 3.4, p=.32, size=.05, halo=.15)


# ---------- the roof ----------
def wordmark(h, d, col, shift=0, **kw):
    """The four letters of the Redo logo as solid shapes, read from the drawing the site already uses. Stands on z = 0, centered, facing -y, moved by `shift` along y. Returns its width."""
    path = max(re.findall(r'd="([^"]+)"', open(HERE + '/../../public/redo-logo-knockout.svg').read()), key=len); word = re.findall(r'[A-Za-z]|-?\d*\.?\d+', path); loops, i, cmd, x, y = [], 0, '', 0., 0.
    take = lambda n: [float(v) for v in word[i:i + n]]
    while i < len(word):
        if word[i].isalpha(): cmd = word[i]; i += 1
        if cmd in 'Zz': continue
        if cmd == 'M': (x, y), i = take(2), i + 2; loops.append([(x, y)]); cmd = 'L'; continue
        if cmd == 'H': (nx,), i = take(1), i + 1; new = [(nx, y)]
        elif cmd == 'V': (ny,), i = take(1), i + 1; new = [(x, ny)]
        elif cmd == 'L': n, i = take(2), i + 2; new = [tuple(n)]
        else: c, i = take(6), i + 6; new = [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * c[j] + 3 * (1 - t) * t * t * c[j + 2] + t ** 3 * c[j + 4] for j, a in enumerate((x, y))) for t in (.2, .4, .6, .8, 1)]
        loops[-1] += new; x, y = new[-1]
    top, low = min(p[1] for q in loops for p in q), max(p[1] for q in loops for p in q); left, right = min(p[0] for q in loops for p in q), max(p[0] for q in loops for p in q); s = h / (low - top)
    cu = bpy.data.curves.new('word', 'CURVE'); cu.dimensions, cu.fill_mode, cu.extrude = '2D', 'BOTH', d / 2
    for q in loops:
        q = [p for j, p in enumerate(q) if math.dist(p, q[j - 1]) > .05]; sp = cu.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = True
        for pt, (px, py) in zip(sp.points, q): pt.co = ((px - (left + right) / 2) * s, (low - py) * s, 0, 1)
    o = bpy.data.objects.new('word', cu); SCENE.collection.objects.link(o); put(o, (0, shift, 0), (90, 0, 0)); k.add(o, col, m='sign', **kw); return (right - left) * s

def roof_garden():
    z = ROOF; q = random.Random(3)
    # the word stands on the corner, turned to the road, like the signs on the roofs of old factories
    with moving(k, 'letters_redo', -1.25, -1.2, z + .38, rz=-42): wordmark(1.32, .26, '#ff8b3d', .05, glow=.14); W = wordmark(1.32, .06, '#fff0d8', -.12, glow=.32)       # a pale face, an amber body
    with k.at(-1.25, -1.2, z, rz=-42):
        block(k, W + .3, .34, .12, (0, 0, .26), col=DARK, m='metal'); [block(k, .16, .16, .28, ((i / 3 - .5) * (W - .6), 0, 0), col=DARK, m='metal') for i in range(4)]
        for x in (-1.3, 1.3): k.lamp(x, -.85, .55, 4.6, '#fff0d8', .42, .05, 0)
    for x, y, w, d, seed in ((-3.05, 2.2, .60, 3.6, 1), (2.95, -3.28, 3.5, .60, 2), (5.35, .3, .60, 7.6, 4)):          # planters along the edges
        block(k, w, d, .44, (x, y, z), col='#54586e', m='metal'); n = round(max(w, d) / .55)
        for i in range(n):
            t = (i + .5) / n - .5; px, py = (x, y + t * d) if d > w else (x + t * w, y)
            if q.random() < .6: tuft(k, (px, py, z + .42), .34, q.uniform(.6, .9), 8, .075, q.choice(['hay', '#d9b04f', '#a9a24a']), seed=seed * 20 + i, droop=.55)
            else: crown(k, q.uniform(.26, .34), (px, py, z + .60), [q.choice(AUTUMN), q.choice(AUTUMN)], n=16, size=.15, seed=seed * 30 + i)
    maple(-2.6, 3.7, z + .42, 2.0, 5); maple(5.35, -3.05, z + .42, 1.6, 8)
    # to the right of the word a pergola with bulbs over a long table. Behind the letters there is only sky
    x0, x1, y0, y1 = 2.85, 4.85, -2.72, -1.05; mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    for x in (x0, x1):
        for y in (y0, y1): block(k, .15, .15, 1.95, (x, y, z), col=CEDAR, m='wood')
    for y in (y0, y1): block(k, x1 - x0 + .4, .12, .20, (mx, y, z + 1.93), col=CEDAR, m='wood')
    for i in range(5): block(k, .11, y1 - y0 + .6, .13, (x0 + (x1 - x0) * i / 4, my, z + 2.13), col='#c98748', m='wood')
    string_lights(k, (x0, y0, z + 1.95), (x1, y1, z + 1.95), .26, 7, size=.075, p=.18, every=4); string_lights(k, (x1, y0, z + 1.95), (x0, y1, z + 1.95), .26, 7, size=.075, p=.05, every=9)
    block(k, 1.5, .62, .08, (mx, my, z + .72), col='#d9a566', m='wood'); [block(k, .10, .5, .72, (mx + s * .55, my, z), col=CEDAR_DARK, m='wood') for s in (1, -1)]; [block(k, 1.4, .28, .08, (mx, my + s * .60, z + .44), col='#d9a566', m='wood') for s in (1, -1)]

def maple(x, y, z, h, seed):
    """A small tree in a planter, in its autumn colors."""
    q = random.Random(seed); k.tube([(x, y, z - .05), (x + .04, y, z + h * .30), (x - .02, y + .03, z + h * .66)], [.075, .06, .045], col='bark', m='wood', n=5, round=False)
    for i in range(4): a = i * 1.57 + q.uniform(-.4, .4); ex, ey = x + .40 * math.cos(a), y + .40 * math.sin(a); k.tube([(x, y, z + h * (.32 + .07 * i)), (ex, ey, z + h * (.62 + .05 * i))], .03, col='bark', m='wood', n=4, round=False); crown(k, q.uniform(.38, .50), (ex, ey, z + h * (.68 + .06 * i)), [AUTUMN[i % 4], AUTUMN[(i + 1) % 3]], n=22, size=.19, seed=seed * 10 + i)
    crown(k, .55, (x, y, z + h * .98), [AUTUMN[seed % 4], AUTUMN[(seed + 1) % 4]], n=30, size=.19, seed=seed)


# ---------- three machines, three numbers ----------
def gate():
    """Number one: stores come in, a stamp comes down, and they are open. Node press moves down by up to .28 m."""
    p, _, _ = along(AT_GATE); belt = p.z
    with k.at(p.x, p.y, 0):
        for s in (1, -1): block(k, .46, .90, 2.62, (s * .90, 0, 0), col='orange', m='metal'); block(k, .60, 1.04, .16, (s * .90, 0, 0), col=DARK, m='metal'); line(k, [(s * .74, -.51, .22), (s * .74, -.51, 2.58)], WARM)
        block(k, 2.26, .90, .46, (0, 0, 2.62), col='orange', m='metal'); block(k, 1.5, .08, .10, (0, -.50, 2.72), col='white', m='metal'); line(k, [(-.74, -.51, 2.60), (.74, -.51, 2.60)], WARM)
        with moving(k, 'press', 0, 0, belt + 1.02):
            k.cyl(.40, .13, col='#23263a', m='metal', n=24, b=.02, seg=1); k.cyl(.34, .12, (0, 0, .13), col=CREAM, m='metal', n=24, b=.02, seg=1); block(k, .20, .20, .75, (0, 0, .25), col='#8f9bb0', m='metal')
        board(k, 'n1', 2.30, .79, (-.05, -.16, 3.64), -28, light=.25); block(k, .9, .28, .16, (0, .06, 3.06), col=DARK, m='metal')
        k.lamp(0, -.62, 2.35, 3.6, p=.60, size=.05, halo=.15); k.lamp(-1.0, -1.4, 2.2, 3.8, p=.36, size=.04, halo=0)

def vault():
    """Number two: a round vault door in the wall. Every parcel passes through a turning ring of light, node ring."""
    steel = ('#5d6a8c', '#6b799d')
    with k.at(WALL - .12, MID - BEND, HOLE, rz=-90):
        wedges(k, WIDE + .04, WIDE + .31, .30, 12, (0, -.15, 0), cols=steel, steps=4, m='metal', gloss=.5); wedges(k, WIDE, WIDE + .05, .40, 10, (0, -.04, 0), cols=(COPPER,), steps=5, m='metal', gloss=.6)
        with moving(k, 'ring', 0, -.40, 0): wedges(k, WIDE + .08, WIDE + .22, .08, 12, gap=9, cols=(CYAN,), steps=4, m='led', glow=.24)
        k.lamp(0, -.75, .50, 3.8, 'signal', .60, .06, .3)
    with k.at(-3.02, -.22, HOLE):                       # the door stands open, its face to the road
        k.cyl(1.07, .22, (0, .22, 0), (90, 0, 0), '#465072', m='metal', n=40, b=0, gloss=.45); wedges(k, .85, 1.06, .10, 10, (0, -.05, 0), cols=steel, gap=2, steps=4, m='metal', gloss=.5); sign(k, check_mark(1.12, .27), .10, (0, -.13, 0), col='#6fe8a6', glow=.20)
        block(k, .62, .26, .30, (1.12, .10, .36), col='#465072', m='metal'); block(k, .62, .26, .30, (1.12, .10, -.66), col='#465072', m='metal'); k.lamp(-.2, -1.0, 1.10, 3.2, p=.40, size=.04, halo=0)
    x, y, z = -3.33, -3.48, 3.12                        # its number hangs at the corner of the office, over the ring for everybody who comes up the road
    board(k, 'n2', 2.30, .72, (x, y, z), -42, rim=.08, light=.24)
    with k.at(x, y, z, rz=-42): block(k, 1.1, .28, .14, (0, .35, -.07), col=DARK, m='metal')

def outbound():
    """Number three: letters leave through glass tubes that rise over the gate and end in trumpets, out over the valley."""
    cx, cy, turn = -5.0, .95, -25; ahead = Vector((-math.cos(math.radians(turn)), -math.sin(math.radians(turn)), 0)); start = Vector((cx + .09, cy + .18, 0))
    with k.at(cx, cy, 0, rz=turn):
        block(k, 2.36, .90, 2.10, (0, .15, 0), col=CREAM, m='metal'); block(k, 2.50, 1.04, .14, (0, .15, 2.10), col=COPPER, m='metal', gloss=.5); block(k, 2.50, 1.04, .20, (0, .15, 0), col=DARK, m='metal'); board(k, 'n3', 2.10, .74, (0, -.44, 1.62), 0, light=.25)
        for i in range(3): k.cyl(.33, .16, ((i - 1) * .74, .20, 2.24), col=COPPER, m='metal', n=20, b=0, r2=.27, gloss=.5)
        block(k, .18, .18, 7.0, (-1.5, .85, 0), col=DARK, m='metal')         # a mast with three arms carries the tubes
        for z in (3.86, 4.98, 6.53): block(k, .11, .80, .11, (-1.5, .45, z), col=DARK, m='metal')
        k.tube([(-1.5, .82, 6.95), (-3.9, .25, 5.12)], .025, col=DARK, m='metal', n=4, round=False)
    ways = ([(.74, 2.36), (.74, 2.9), (.92, 3.55), (1.45, 4.12), (2.3, 4.5), (3.4, 4.75), (4.5, 5.05)], [(0, 2.36), (0, 3.2), (.16, 4.0), (.65, 4.75), (1.5, 5.28), (2.5, 5.7), (3.5, 6.15)], [(-.74, 2.36), (-.74, 3.5), (-.6, 4.5), (-.15, 5.45), (.6, 6.2), (1.5, 6.85), (2.4, 7.45)])
    for i, way in enumerate(ways):
        C = glass_tube(k, [start + ahead * u + Vector((0, 0, z)) for u, z in way], .23, 1.35, light=WARM); p, t, s, u = C[-1]; bell = Matrix((s, -u, t)).transposed().to_euler()
        k.lathe([(.25, -.10), (.28, .25), (.35, .50), (.46, .70), (.60, .82), (.565, .86), (.42, .73), (.31, .50), (.235, .22)], tuple(p), tuple(math.degrees(v) for v in bell), '#f0b066', m='metal', n=20, smooth=50, gloss=.6); line(k, [p + t * .86 + (s * math.cos(a) + u * math.sin(a)) * .59 for a in (math.tau * j / 20 for j in range(20))], WARM, .028, closed=True); q = p + t * .9; k.lamp(*q, 3.0, p=.42, size=.05, halo=.35)
        for j, c in enumerate(C[::6]): k.spot(f'mail{i + 1}_{j + 1:02d}', *c[0], rz=math.degrees(math.atan2(-c[1].x, c[1].y)))
        k.spot(f'mail_out{i + 1}', *(p + t * 1.0), rz=math.degrees(math.atan2(-t.x, t.y)))
        p, t, s, u = C[round(len(C) * (.45 + .20 * i))]; m = k.stack[-1] @ (Matrix.Translation(p) @ Matrix((s, t, u)).transposed().to_4x4())
        with k.node(f'letter{i + 1}', tuple(m.translation), tuple(math.degrees(v) for v in m.to_euler())): block(k, .27, .38, .05, (0, 0, -.06), col='white', glow=.12); block(k, .10, .10, .03, (0, 0, -.01), (0, 0, 45), 'orange')


# ---------- what drives, waits and grows ----------
def wheel(x, y, r=.38, w=.26):
    s = 1 if y > 0 else -1; k.cyl(r, w, (x, y, r), (90, 0, 0), '#20222e', m='plain', mid=True, n=20, b=.03, seg=1); k.cyl(r * .52, .04, (x, y + s * w / 2, r), (-90 * s, 0, 0), CREAM, m='metal', n=14, b=0)

def cab(x, front, rise, w, col, glass_z):
    """The driver's end of a truck or van: x is where the box begins, front where the bumper is."""
    k.slab([(x, .42), (front - .08, .42), (front, .66), (front - .04, glass_z), (x, glass_z)], w, col=col, m='metal', b=.05, seg=1)
    k.slab([(x, glass_z), (front - .04, glass_z), (front - .50, rise), (x, rise + .03)], w, col=col, m=CALM, b=.05, seg=1)        # a loose stroke would lean out over the windscreen
    n = Vector((rise - glass_z, .46)).normalized() * .035; q = [(front - .04 - .03, glass_z + .07), (front - .50 + .05, rise - .09)]; sheet(k, [(q[0][0] + n.x, -w / 2 + .12, q[0][1] + n.y), (q[0][0] + n.x, w / 2 - .12, q[0][1] + n.y), (q[1][0] + n.x, w / 2 - .12, q[1][1] + n.y), (q[1][0] + n.x, -w / 2 + .12, q[1][1] + n.y)], [(0, 1, 2, 3)], col='#1a2436', m='glass', gloss=1)
    for s in (1, -1): V = [(x + .14, s * (w / 2 + .012), glass_z + .02), (front - .22, s * (w / 2 + .012), glass_z + .02), (front - .60, s * (w / 2 + .012), rise - .12), (x + .14, s * (w / 2 + .012), rise - .10)]; sheet(k, V, [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], col='#1a2436', m='glass', gloss=1); block(k, .08, .34, .18, (front + .0, s * (w / 2 - .30), .74), col='#fff0c8', m='led', glow=.55)
    block(k, .18, w + .06, .26, (front - .02, 0, .34), col=DARK, m='metal')

def truck():
    """The truck at the rear dock: a tall white box with the sign of the house high on its side, so that it shows over the van."""
    with moving(k, 'truck', 7.95, 2.2, -.09):
        block(k, 3.45, 1.86, 2.06, (-.76, 0, .60), col='#fbf4e6', m='metal'); block(k, 3.49, 1.92, .18, (-.76, 0, .56), col=GREEN, m='metal'); cab(1.02, 2.38, 2.16, 1.74, GREEN, 1.26)
        sign(k, round_arrow(.36, .16), .06, (-.76, -1.02, 2.12), col=GREEN, glow=.03)
        for x in (-2.2, -.76, .7): block(k, .16, .06, .08, (x, -.95, 2.56), col='orange', m='led', glow=.5)
        for x in (-1.55, 1.62): [wheel(x, s * .80, .40) for s in (1, -1)]
        k.solid(0, 0, 4.9, 1.95, h=2.7)
    k.lamp(10.75, .4, .8, 4.6, '#fff0d8', .55, .05, .4); k.lamp(7.6, .35, 2.45, 3.6, '#fff0d8', .55, .05, 0)

def van():
    """A small round delivery van at the front dock."""
    with moving(k, 'van', 7.45, -1.45, -.09):
        k.box(2.55, 1.62, 1.32, (-.78, 0, .46), col='#f1b23e', m='metal', b=.10, seg=1); cab(.42, 1.86, 1.74, 1.58, '#f1b23e', 1.10); block(k, 3.5, 1.64, .16, (-.35, 0, .42), col=DARK, m='metal')
        sign(k, round_arrow(.38, .17), .05, (-.80, .90, 1.16), (0, 0, 180), 'white', glow=.05); sign(k, round_arrow(.38, .17), .05, (-.80, -.90, 1.16), col='white', glow=.05)
        for x in (-1.3, 1.2): [wheel(x, s * .70, .34, .22) for s in (1, -1)]
        k.solid(-.1, 0, 4.0, 1.7, h=1.9)
    pendant(k, (6.75, -2.86, HALL - .04), .22, .27, 'red', p=.85, reach=5.2)          # the lamp of the loading door shows its color

def bot(name, x, y, rz, tint, load):
    """A small robot with two round eyes. It carries one box."""
    with moving(k, name, x, y, 0, rz):
        k.box(.62, .84, .30, (0, 0, .14), col=tint, m='metal', b=.08, seg=1); block(k, .66, .88, .08, (0, 0, .16), col=DARK); k.box(.56, .30, .38, (0, -.24, .44), col=tint, m='metal', b=.07, seg=1); k.plate(.46, .25, .04, .09, (0, -.41, .635), col='#171c2c', m='metal', b=0, n=2)
        for s in (1, -1): k.cyl(.062, .03, (s * .115, -.505, .635), (90, 0, 0), 'signal', m='led', n=8, b=0, glow=.6); [k.cyl(.13, .09, (s * .30, e * .26, .13), (0, 90, 0), '#20222e', mid=True, n=8, b=0) for e in (1, -1)]
        k.tube([(.20, -.24, .8), (.20, -.22, 1.04)], .018, col=DARK, n=4, round=False); k.ball(.05, (.20, -.22, 1.08), col='orange', m='led', glow=.6, n=1); package(*load, at=(0, .16, .44), rz=4)

def robots():
    bot('bot1', -3.4, -2.86, 78, 'white', (.52, .44, .36, CARTON, 'orange')); bot('bot2', 9.95, -2.70, 76, 'orange', (.48, .44, .30, 'white', 'teal'))
    for i, (x, y) in enumerate(((-7.0, -2.75), (-5.2, -2.9), (-3.4, -2.86), (-1.6, -3.1), (.4, -3.15), (2.4, -3.1), (4.2, -3.1))): k.spot(f'bot1_{i + 1:02d}', x, y, 0)
    for i, (x, y) in enumerate(((6.5, -2.70), (7.7, -2.70), (8.9, -2.70), (10.1, -2.60), (10.45, -1.5), (10.2, -.1), (9.0, .32), (7.7, .32), (6.5, .32))): k.spot(f'bot2_{i + 1:02d}', x, y, -.09)

def hoop_of(r, x, z, t=.030, n=22, col='#20222e'): k.tube([(x + r * math.cos(a), 0, z + r * math.sin(a)) for a in (math.tau * i / n for i in range(n))], t, col=col, n=4, round=False, closed=True)

def corner():
    """Somebody works outside tonight: a coffee, a laptop and a blanket on the round bench. A lantern, a bicycle."""
    for a, what in ((214, 'cup'), (223, 'laptop'), (236, 'blanket')):
        with k.at(WEST + 4.12 * math.cos(math.radians(a)), MID + 4.12 * math.sin(math.radians(a)), .46, rz=a + 90):
            if what == 'cup': k.cyl(.085, .19, col='white', m='plaster', n=14, r2=.10, b=0); k.cyl(.105, .05, (0, 0, .19), col=GREEN, m='plaster', n=14, b=0)
            if what == 'laptop': block(k, .42, .28, .03, col='silver', m='metal'); block(k, .42, .03, .28, (0, -.14, .03), (12, 0, 0), 'silver', m='metal'); block(k, .36, .02, .22, (0, -.115, .06), (12, 0, 0), CYAN, m='led', glow=.14)
            if what == 'blanket': block(k, .56, .50, .11, col='mustard', m='cloth'); block(k, .56, .16, .02, (0, 0, .11), col=CREAM, m='cloth'); block(k, .50, .03, .30, (0, .28, -.22), col='mustard', m='cloth')
    lantern(k, (-6.6, -2.95, 0), 1.7, p=.45, r=4.2)
    with k.at(4.98, -3.20, 0, rz=176):
        for x in (-.50, .50): hoop_of(.33, x, .35); hoop_of(.10, x, .35, .02, 6, 'silver')
        for a, b in (((-.50, .35), (-.10, .32)), ((-.50, .35), (-.18, .72)), ((-.10, .32), (-.22, .84)), ((-.10, .32), (.36, .72)), ((-.18, .72), (.34, .78)), ((.50, .35), (.32, .92))): k.tube([(a[0], 0, a[1]), (b[0], 0, b[1])], .03, col='red', m='metal', n=4, round=False)
        block(k, .28, .13, .06, (-.23, 0, .84), col='#6b3a2a', m='cloth'); block(k, .06, .52, .05, (.32, 0, .92), col=DARK, m='metal'); block(k, .30, .30, .22, (.58, 0, .72), col=CEDAR, m='wood')
    for x, y, r, tall, c, s in ((-2.05, -3.22, .27, 1.0, '#54586e', 3), (2.35, -3.24, .24, .8, 'terracotta', 6)): pot(k, (x, y, 0), r, r * 1.4, c, 'hay' if s == 3 else AUTUMN[1], tall, 12, .07, seed=s, droop=.6)
    for i, (x, y, r) in enumerate(((5.62, -2.72, 20), (5.62, .92, -12), (-8.7, -.9, 35))): k.spot('prop_parcel', x, y, 0 if x < 5 else -.09, r)
    q = random.Random(17)
    for x, y, r in ((-9.75, -2.35, .46), (-9.25, -3.05, .36), (-10.1, -1.55, .38), (-3.75, -4.05, .40), (-3.10, -4.10, .32), (5.0, -4.05, .30)):      # low bushes where the terrace meets the grass
        z = land(x, y); crown(k, r, (x, y, z + r * .55), [q.choice(AUTUMN), q.choice(AUTUMN[:3])], n=26, kk=(1.15, 1, .85), size=.17, seed=int(-x * 10))
    leaves()

def leaves():
    """The first leaves of autumn, blown into the corners."""
    q = random.Random(8); heaps = {c: ([], []) for c in AUTUMN}
    for x, y, r, n in ((-8.6, -1.4, .9, 16), (-6.9, -2.9, .8, 12), (-2.4, -3.1, .7, 10), (.6, -3.2, .8, 9), (3.3, -3.1, .7, 9), (-9.0, 2.0, .7, 9), (6.2, -2.8, .8, 9), (-3.6, 4.6, 1.0, 9)):
        for i in range(n):
            a, d, w = q.uniform(0, 6.3), r * q.random() ** .7, q.uniform(.055, .085); px, py = x + d * math.cos(a) * 1.5, y + d * math.sin(a) * .6; V, F = heaps[q.choice(AUTUMN)]; b = len(V); c, s = math.cos(a * 3), math.sin(a * 3)
            if not (-3.5 < py < 5.1): continue
            V += [(px + (u * c - v * s) * w, py + (u * s + v * c) * w, (.02 if px < 5.25 else -.07) + .02 * q.random() * u) for u, v in ((-1.3, 0), (0, -.8), (1.5, 0), (0, .8))]; F.append((b, b + 1, b + 2, b + 3))
    for c, (V, F) in heaps.items(): k.mesh(V, F, keep=True, smooth=0, col=c, m='leaf', j=.06)

def lockers():
    """Parcel lockers in the rock on the inner side of the road, turned to whoever comes up: large bright doors in three sizes, two of them open."""
    x, y, z, t = road_at(LOCKER_S, LOCKER_SIDE); w, H = .80, 1.86; W = 4 * w
    with k.at(x, y, road_at(LOCKER_S)[2] + .02, rz=t + LOCKER_TURN):
        block(k, W + .56, .95, .22, (0, .30, 0), col=CONCRETE, m='stone'); block(k, W + .1, .10, H + .1, (0, .62, .2), col='#23263a', m='metal'); [block(k, .26, .95, H + .30, (s * (W / 2 + .15), .30, .2), col=GREEN, m='metal') for s in (1, -1)]
        block(k, W + 1.0, 1.5, .26, (0, .05, H + .42), col=GREEN, m='metal'); line(k, [(-W / 2, -.62, H + .38), (W / 2, -.62, H + .38)], WARM, .035); plane(k, (-W / 2, -.68, H + .41), (0, 1.3, 0), (W, 0, 0), 2, col='white', m='metal')
        for i, column in enumerate(((('open', .62), (CREAM, .62), (CREAM, .62)), (('orange', 1.24), (CREAM, .62)), ((CREAM, .62), ('terminal', 1.24)), ((CREAM, .62), ('open', .62), ('#3f9a8a', .62)))):
            px, pz = (i - 1.5) * w, .26
            for what, h in column:
                if what == 'open': package(.50, .36, .38, CARTON if i else 'white', 'orange', (px, .36, pz + .02)); block(k, .07, w - .10, h - .08, (px - w / 2 + .05, -.42, pz), col=CREAM, m='metal'); k.lamp(px, .0, pz + .42, 1.8, p=.28, size=.03, halo=0)
                elif what == 'terminal': block(k, w - .09, .36, h - .08, (px, .31, pz), col='#23263a', m='metal'); block(k, .50, .04, .38, (px, .11, pz + .60), col=CYAN, m='led', glow=.20); block(k, .50, .16, .06, (px, .06, pz + .40), col='orange', m='metal')
                else: block(k, w - .09, .34, h - .08, (px, .32, pz), col=what, m='metal'); block(k, .20, .05, .07, (px + .18, .12, pz + h * .45), col=DARK, m='metal')
                pz += h
        with k.at(.45, .05, H + .68, rz=-14): package(1.15, .90, .86, '#e0aa68')          # a giant parcel on the roof says what this is
        k.lamp(.1, -1.2, H + 1.75, 3.0, p=.42, size=.04, halo=0)
        for px in (-.9, .9): k.lamp(px, -.70, H + .10, 4.2, p=.55, size=.04, halo=.2)
        k.solid(0, .4, W + .7, 1.2, h=3)
LOCKER_S, LOCKER_SIDE, LOCKER_TURN = 421.5, 4.75, -52

def around():
    for kind, x, y in (('tree_birch', 11.9, 3.4), ('tree_birch', 11.4, -.5), ('flowers', -8.6, -4.6), ('flowers', -6.2, -4.75), ('flowers', 11.6, -2.2), ('flowers', 11.9, -3.4), ('flowers', 11.3, -4.5)): k.spot(kind, x, y, land(x, y))
    k.solid(-5.4, .85, 8.9); k.solid(0, .85, 10.4, 8.9)
    # lamps where the lines of light are, so that they really light the floor, the wall and the wood next to them
    for x, y, z in ((-4.2, -3.0, .55), (.6, -3.3, .5)): k.lamp(x, y, z, 3.6, p=.28, size=.03, halo=.1)
    for x, y, z in ((-10.0, -1.6, -.9), (-5.4, 6.1, -1.0), (.4, 6.3, -1.2), (5.6, 6.1, -1.0)): k.lamp(x, y, z, 5.5, p=.48, size=.04, halo=0)
    for s in (19.6, 22.8, 28.4): p, right, up = along(s); a = p + right * .8; k.lamp(a.x, a.y, a.z + .5, 3.2, p=.28, size=.03, halo=.1)


# ---------- the rock garden across the road ----------
GRANITE, MOSS, IVY = ('#a38c88', '#b89d92', '#96827f', '#c2a394'), ('#5f7a48', '#7c7f46', '#4f6a4a'), ('#6a8f52', '#9c5238', '#dc6636')      # the stone of the hill, what grows on it, and ivy from its roots down to its red tips
# y along the wall, height of the top, width, how far it stands out, where its front looks, how far that leans back
BLOCKS = [(-2.60, 14.55, 1.10, .28, -18, 9, dict(flare=18)), (-1.80, 13.86, 1.00, .80, -6, 9), (-1.20, 14.30, 1.05, .42, -12, 7), (-.90, 15.02, 1.15, .22, -22, 6),      # steps at the left
          (-.12, 13.58, 1.20, .74, -16, 6, dict(dip=(0, 0))), (-.50, 14.66, 1.30, .40, 22, 5), (.15, 14.70, 1.80, .06, -12, 5), (.88, 14.62, 1.00, .28, -30, 5), (-.05, 15.42, 1.35, .32, -10, 7, dict(low=14.46)),      # the lantern's ledge, the niche behind it, what hangs over it
          (1.02, 14.12, .80, .34, -6, 10), (1.10, 14.95, 1.10, .16, -18, 8), (1.72, 13.72, .95, .66, -20, 9), (2.15, 14.42, 1.10, .22, -8, 8), (2.95, 13.80, .95, .46, -4, 10)]      # the right side
LOOSE = [(17.45, -1.0, 0, .34), (17.68, .70, 0, .26), (17.85, 2.0, 0, .30), (16.80, 2.30, 14.80, .36)]      # boulders: x, y, height (0: on the ground), radius
DRAPES = [(-.98, .42, 1.15, 3), (1.18, 1.88, .70, 8), (-2.45, -1.55, .70, 5)]      # ivy: from y to y, how long, and a seed
PLANTS = [('rose', 16.75, -2.60, .95), ('fern', 16.52, -.66, .42), ('fern', 16.72, 1.05, .45), ('fern', 17.24, .80, .40), ('heather', 16.26, -1.80, .21, dict(n=0)), ('heather', 17.20, 1.62, .21, dict(n=0)),
          ('juniper', 15.64, -.72, .92), ('juniper', 15.95, .55, .60), ('bush', 17.45, 2.75, .95)]      # x, y and height

def cut(y): return float(np.interp(y, (-3.0, -1.5, 1.0, 2.6), (15.18, 15.92, 16.80, 17.06)))      # x of the smooth wall that the road left in the hill

def broken(y, top, wide, out, turn, lean, low=None, dip=(.06, -.05), flare=0):
    """A block that has come loose from that wall. low: where it ends below (None: in the ground). dip: how its top slopes. flare: how far its left side opens."""
    q = random.Random(f'{y} {top}'); front, along, up = stone.heading(turn), stone.heading(turn + 90), np.array([0, 0, 1.]); p = np.array([cut(y), y, top]); face = p + front * out; level = stone.unit((*dip, 1))
    planes = [(stone.heading(turn, lean), face), (level, p), (-front, p - front * .5), (front * .15 - up, face - up * (top - low if low else 4)), (front * q.uniform(.6, 1.) + level, face - front * .14)]
    for side, away in ((1, q.uniform(-20, 2)), (-1, q.uniform(-2, 20) + flare)):      # both ends, and the worn corners beside them
        n, end = stone.heading(turn + side * 90 + away, q.uniform(3, 12)), along * side * wide / 2; planes += [(n, p + end), (stone.unit(front * q.uniform(.8, 1.4) + n * (1, 1, 0) + up * .15), face + end - n * q.uniform(.08, .20))]
    return stone.Body(p - up * .1, planes, reach=6)

def rock_garden():
    """Where the road was cut into the hill it left one smooth wall in the shade. Here blocks have come loose, and a lantern, moss, ferns and ivy have found a place. Needs the rock that rock.py built last."""
    q = np.random.default_rng(5); V, F = stone.join([broken(*b[:6], **dict(*b[6:])) for b in BLOCKS] + [stone.boulder(x, y, r, q, .8, .22, z=z or float(ground(x, y))) for x, y, z, r in LOOSE])
    in_sight = lambda P: (P[:, 2] > ground(P[:, 0], P[:, 1]) - .10) & (P[:, 0] > [cut(y) - .04 for y in P[:, 1]])
    V, T, of = stone.triangulate(V, F, .36, in_sight); N = stone.smooth_normals(V, T, 24).reshape(-1, 3, 3)
    mossy = np.array([stone.unit(stone.newell(V[f]))[2] > .86 and V[f][:, 2].mean() > 13.7 for f in F])      # every level top but the lantern's
    tint = np.array([lin(q.choice(MOSS if m else GRANITE)) * q.uniform(.88, 1.10) for m in mossy])
    for m, on in (('stone', ~mossy[of]), ('leaf', mossy[of])): stone.lay(k, V[T[on]].reshape(-1, 3), N[on].reshape(-1, 3), np.repeat(tint[of[on]], 3, 0), m)
    hill = np.load(os.path.join(stone.BUILD, 'rock.npz'))['static/P'].reshape(-1, 3, 3); m = hill.mean(1); P = np.concatenate([V[T], hill[(np.abs(m[:, 1]) < 6) & (np.abs(m[:, 0] - 15.5) < 4)]]).reshape(-1, 3)
    surface = BVHTree.FromPolygons([tuple(p) for p in P], np.arange(len(P)).reshape(-1, 3).tolist())
    for drape in DRAPES: ivy(surface, *drape)
    lantern(k, (16.98, -.12, 13.58), 1.2, p=.55, r=4.2)
    for kind, x, y, h, *more in PLANTS:                # on whatever stone is there, or on the ground
        top = None if kind in ('rose', 'bush') else surface.ray_cast(Vector((x, y, 30)), Vector((0, 0, -1)))[0]
        k.meta['spots'].append(dict(id='bush_' + kind, node='static', at=[x, y, top.z - .08 if top else 0], f=[0, 1, 0], h=h, **dict(*more)))
    for y, top, wide, out, turn, *_ in BLOCKS:         # the car stops at what stands out, and at the boulders
        if out > .3 and top < 15:
            with k.at(cut(y), y, top - 3, rz=turn): k.solid(0, 0, 2 * out, wide, h=3)
    for x, y, z, r in LOOSE[:3]: k.solid(x, y, 2 * r, h=1, z=float(ground(x, y)) - .5)

def ivy(surface, y0, y1, longest, seed):
    """Ivy that comes over the edge of the rock between y0 and y1 and hangs down in tongues, in front of whatever stone is there."""
    q = random.Random(seed); front, down = Vector(stone.heading(-14)), Vector((0, 0, -1)); n, steps = round((y1 - y0) / .16), 6; V, tips = [], []
    for i in range(n + 1):
        u = i / n; y = y0 + (y1 - y0) * u + q.uniform(-.03, .03); foot = Vector((cut(y), y, 0)); rim = surface.ray_cast(foot - front * .12 + Vector((0, 0, 30)), down)[0].z; out = -.10
        long = longest * math.sin(math.pi * (.15 + .7 * u)) * (q.uniform(.35, .5) if i % 3 == 0 else q.uniform(.75, 1.05))      # every third strand is short, which makes the tongues
        V += [foot - front * .45 + Vector((0, 0, rim + .05)), foot - front * .12 + Vector((0, 0, rim + .12))]
        for j in range(1, steps + 1):                  # it lies on the stone, and where the stone steps back it hangs free
            z = rim - long * j / steps; hit = surface.ray_cast(foot + front * 3 + Vector((0, 0, z)), -front, 6)[0]; out = max(out - .05, (hit - foot).dot(front) if hit else -.1); V.append(foot + front * (out + .07 + q.uniform(0, .05)) + Vector((0, 0, z)))
        tips.append(V[-1].z)
    w = steps + 2; F = [(i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j) for i in range(n) for j in range(w - 1)]; green, brown, red = (lin(c) for c in IVY)
    def turning(P, C): t = np.clip((P[:, 2:3] - min(tips)) / longest, 0, 1); return red * (1 - t) ** 2 + brown * 2 * t * (1 - t) + green * t ** 2
    k.mesh(V, F, keep=True, smooth=180, col=IVY[0], m='leaf', grad=turning)


with k.at(OX, OY, FLOOR, rz=TURN):
    terrace(); conveyor(); freight(); hall(); hall_inside(); office(); office_inside(); roof_garden(); gate(); vault(); outbound(); truck(); van(); robots(); corner(); around()
lockers(); rock_garden(); peel(k, ground); k.save()
