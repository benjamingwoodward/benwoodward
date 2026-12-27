"""New York on its own headland: the plan, built. Wall Street runs around it, an avenue cuts through it, and the corner building stands with its nose in the fork.

From the ring, left to right: the Exchange with its board, the finance tower, the avenue with the lady out on the water at its end, the banking tower, the venture tower behind the corner building,
the glass tower, and the brick houses along Wall Street. The clock is that of the crossroads ring:
SIGNS   the three names come on while the plan is told, on the way in
WORKS   the windows of the venture tower climb like a chart
DEFER   the board changes, the bell in the gable swings, and the empty cab at the fork takes Wall Street
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import blocks
from place import *
from mathutils import geometry
import parts as P
K = Place('newyork')
SIGNS, WORKS, DEFER = (704, (.7, 2.1, 3.5)), 2.6, 7.9      # seconds after the car stands on the ring; the names on the towers go by the road meter instead
STONE, CREAM, SAND, TERRA, BRICK, GRAY = '#e2d5bb', '#eadfc6', '#d9c3a0', '#c98d68', '#a95a43', '#cdc9c1'
PANE, WARM, WALK, STREET, YELLOW = '#4d6880', '#ffbf5e', '#cfc8ba', '#74717a', '#f3b41f'
LANE = 'wallstreet'; q = random.Random(11)

# ------------------------------------------------------------------ helpers
D = np.array([-.967, -.254]); D /= np.hypot(*D); R = np.array([D[1], -D[0]]); A0 = np.array([-38.0, -94.7]); TURN = math.degrees(math.atan2(-D[1], -D[0])) + 90      # the avenue: where it begins, where it goes, what lies on its right (north)
def av(t, side=0): p = A0 + D * t + R * side; return float(p[0]), float(p[1])
def curb(a, b, side, step=4): n = max(1, round(abs(b - a) / step)); return [tuple(float(v) for v in lane_at(LANE, a + (b - a) * i / n, side)[:2]) for i in range(n + 1)]
def inside(p, O):
    x, y = p; c = False
    for (x0, y0), (x1, y1) in zip(O, O[1:] + O[:1]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0: c = not c
    return c
def pave(O, col, up=.05, step=2.6, m='stone'):
    """A thin floor that follows the ground, for any outline."""
    B = []
    for a, b in zip(O, O[1:] + O[:1]): n = max(1, round(math.dist(a, b) / step)); B += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    xs, ys = [p[0] for p in B], [p[1] for p in B]; I_ = [(x, y) for x in np.arange(min(xs), max(xs), step) for y in np.arange(min(ys), max(ys), step) if inside((x, y), B) and min(math.dist((x, y), b) for b in B) > step * .45]
    V, _, T, *_ = geometry.delaunay_2d_cdt([Vector(p) for p in B + I_], [(i, (i + 1) % len(B)) for i in range(len(B))], [], 1, 1e-4)
    P_ = [(v.x, v.y, ground(v.x, v.y) + up) for v in V]; F = [f if (V[f[1]] - V[f[0]]).cross(V[f[2]] - V[f[0]]) > 0 else f[::-1] for f in T if inside((sum(V[i].x for i in f) / 3, sum(V[i].y for i in f) / 3), B)]
    K.mesh(P_, F, col=col, m=m, smooth=0, keep=True)
def quads(R_, y, col, **kw):
    """Flat panes on a front that faces -y: (left, bottom, width, height)."""
    V, F = [], []
    for a, b, c, e in R_: k = len(V); V += [(a, y, b), (a + c, y, b), (a + c, y, b + e), (a, y, b + e)]; F.append((k, k + 1, k + 2, k + 3))
    if F: K.mesh(V, F, col=col, smooth=0, keep=True, **kw)
def panes(w, h, cols, rows, z0, y, pw=.56, ph=.6, lit=.26, dark=PANE, only=None, warm=WARM):
    """Rows of windows, some of them lit."""
    u, v, A, B = w / cols, h / rows, [], []
    for i in range(cols):
        for j in range(rows):
            if only and not only(i, j): continue
            (B if q.random() < lit else A).append((-w / 2 + u * (i + .5 - pw / 2), z0 + v * (j + .5 - ph / 2), u * pw, v * ph))
    quads(A, y - .03, dark); quads(B, y - .035, warm, glow=.4)
def piers(w, h, cols, z0, y, pw=.46, lit=.16, floor=1.05, dark=PANE, free=None):
    """Art deco: the windows of a column are one dark band, the stone between them goes straight up. A few rooms are lit."""
    u = w / cols; quads([(-w / 2 + u * (i + .5 - pw / 2), z0 + .35, u * pw, h - .7) for i in range(cols)], y - .03, dark); n = int((h - .7) / floor)
    quads([(-w / 2 + u * (i + .5 - pw / 2), z0 + .45 + floor * j, u * pw, floor * .62) for i in range(cols) for j in range(n) if q.random() < lit and not (free and free(i, j))], y - .05, WARM, glow=.4)
def sides(w, d):
    """The four fronts of a block, each facing -y once: turn, width, distance of the wall."""
    for rz, a, b in ((0, w, d), (90, d, w), (180, w, d), (270, d, w)):
        with K.at(rz=rz): yield a, -b / 2, rz
def solid(w, d, h=9, x=0, y=0): K.solid(x, y, w, d, h=h)
def rail(a, b, r=.045, col='steel'): K.tube([a, b], r, col=col, n=5, round=False)
def frame(w, h, y, z, col='steel', n=4):
    """The steel behind a sign on a roof: one rail below the letters, one above them."""
    for i in range(n): K.box(.1, .1, h, at=(-w / 2 + w * i / (n - 1), y + .12, z), col=col, b=0); K.box(.08, .08, h * .95, at=(-w / 2 + w * i / (n - 1), y + .7, z), rot=(16, 0, 0), col=col, b=0)
    for k in (.0, .97): K.box(w + .3, .1, .1, at=(0, y + .1, z + h * k), col=col, b=0)
def tank(x, y, z, k=1):
    """A wooden water tank on a roof."""
    with K.at(x, y, z, k=k):
        for a in (-.62, .62):
            for b in (-.62, .62): K.box(.12, .12, 1.5, at=(a, b, 0), col='steel', b=0)
        K.box(1.5, 1.5, .1, at=(0, 0, 1.45), col='graph', b=0); K.cyl(.92, 1.7, at=(0, 0, 1.55), col='#a87b52', n=12, b=0, m='boards'); K.cyl(1.05, .75, at=(0, 0, 3.25), col='#6e6a70', r2=.05, n=12, b=0)
def escape(w, floors, z0, y, step=2.3):
    """A fire escape: landings, rails and stairs that zigzag down a brick front."""
    for j in range(floors):
        z = z0 + step * j; K.box(w, .85, .07, at=(0, y - .45, z), col='iron', b=0); K.box(w, .05, .06, at=(0, y - .86, z + .8), col='iron', b=0); K.box(w, .05, .06, at=(0, y - .86, z + .42), col='iron', b=0)
        for x in (-w / 2, 0, w / 2): K.box(.06, .06, .84, at=(x, y - .86, z), col='iron', b=0)
        if j: K.box(.42, .06, math.hypot(step, w * .62), at=(0, y - .45, z - step / 2), rot=(0, math.degrees(math.atan2(w * .62, step)) * (-1) ** j, 0), col='iron', b=0, mid=True)

# ------------------------------------------------------------------ streets and sidewalks
NORTH = curb(17, 121, -3.0) + [av(t, 2.75) for t in (42, 34, 26, 18, 10, 4.6)] + [(-40.6, -89.6)]
SOUTH = [av(t, -2.75) for t in (4.6, 12, 20, 28, 36)] + curb(137, 172, -3.0) + [road_at(s, 3.5)[:2] for s in (766, 761, 756, 751)]
SOUTH = [(float(a), float(b)) for a, b in SOUTH]
pave(NORTH, WALK); pave(SOUTH, WALK); pave([av(t, 2.7) for t in (0.4, 8, 16, 24, 32, 42)] + [av(t, -2.7) for t in (42, 32, 24, 16, 8, .4)], STREET, up=.045, m='plain')
def shelf(a, b, s0, s1, col=WALK, step=3):
    """A level sidewalk beside the lane, on a wall of stone where the ground falls away to the bay."""
    n = round((b - a) / step); V = []; F = []; G_ = []
    for i in range(n + 1):
        s = a + (b - a) * i / n; h = lane_at(LANE, s, 0)[2]; p, r = lane_at(LANE, s, s0)[:2], lane_at(LANE, s, s1)[:2]; k = len(V); V += [(*p, h - .3), (*p, h + .09), (*r, h + .09), (*r, h - 7.5)]
        if i: F += [(k - 4, k, k + 1, k - 3), (k - 3, k + 1, k + 2, k - 2)]; G_ += [(k - 2, k + 2, k + 3, k - 1)]
    for faces, c, m in ((F, col, 'stone'), (G_, 'stone2', 'stone')): K.mesh(V, faces, col=c, m=m, smooth=0)
def walk(s, side): x, y, h, t = lane_at(LANE, s, side); return float(x), float(y), float(h) + .09, t
shelf(13, 58, 2.75, 5.4)
edge = [tuple(float(v) for v in road_at(s, 3.6)[:2]) for s in (751, 747, 743, 739, 735.5)]
pave(curb(9, 17, -2.75) + [(-40.6, -89.6), av(4.6, 2.75)] + edge, WALK, up=.07, step=1.4)
def zebra(x, y, rz, n=5, w=.52, d=2.5, gap=.98):
    with K.on(x, y, rz=rz):
        for i in range(n): u = (i - (n - 1) / 2) * gap; K.box(w, d, .03, at=(u, 0, .055), col='white', b=0)
x, y, _, t = lane_at(LANE, 17.5, 0); zebra(x, y, t); x, y = av(5.2); zebra(x, y, TURN)
for t in np.arange(9, 40, 4.4):
    with K.on(*av(t), rz=TURN): K.box(.16, 2.2, .03, at=(0, 0, .05), col=YELLOW, b=0)

# ------------------------------------------------------------------ the corner building: a wedge, its nose in the fork
NOSE, H0 = np.array([-43.4, -90.1]), 14.6
NB, SB = np.array([-54.6, -84.0]), np.array([-55.0, -91.9])                            # its two far corners
def grown(e):
    """The outline of the wedge, e meters larger on every side. A round nose."""
    c = (NOSE + NB + SB) / 3; n1 = np.array([NOSE[1] - NB[1], NB[0] - NOSE[0]]); n1 = n1 / np.hypot(*n1); n1 = n1 if n1 @ (NOSE - c) > 0 else -n1; n2 = np.array([SB[1] - NOSE[1], NOSE[0] - SB[0]]); n2 = n2 / np.hypot(*n2); n2 = n2 if n2 @ (NOSE - c) > 0 else -n2; r = .95
    o = NOSE + np.array([-1.1, .02]); a1, a2 = math.atan2(n1[1], n1[0]), math.atan2(n2[1], n2[0]); O = [NB + n1 * e + (-e * .6, 0)] + [o + (r + e) * np.array([math.cos(a1 + (a2 - a1) * i / 5), math.sin(a1 + (a2 - a1) * i / 5)]) for i in range(6)] + [SB + n2 * e + (-e * .6, 0)]
    return [(float(p[0]), float(p[1])) for p in O]
G0 = 20.05
def prism(O, z0, z1, col, m='plain', **kw):
    n = len(O); V = [(x, y, z0) for x, y in O] + [(x, y, z1) for x, y in O]; K.mesh(V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n)), tuple(reversed(range(n)))], col=col, m=m, smooth=0, **kw)      # the bottom, too: from the street one looks up at the ledges
prism(grown(0), G0 - 1.2, G0 + H0, SAND); prism(grown(.12), G0 - 1.2, G0 + 3.3, STONE); prism(grown(.3), G0 + 3.3, G0 + 3.62, CREAM); prism(grown(.16), G0 + 10.9, G0 + 11.15, CREAM)
prism(grown(.5), G0 + H0 - 1.25, G0 + H0 - .8, CREAM); prism(grown(.95), G0 + H0 - .8, G0 + H0 - .35, '#f1e6cd'); prism(grown(.35), G0 + H0 - .35, G0 + H0 + .25, STONE)
def face(a, b, cols, big=5):
    """A side of the wedge from a to b, seen from outside."""
    a, b = np.array(a), np.array(b); l = float(np.hypot(*(b - a))); m = (a + b) / 2
    with K.at(float(m[0]), float(m[1]), G0, rz=math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))): panes(l - .5, 7.0, cols, 6, 3.75, 0, .5, .6, .3); panes(l - .5, 2.2, cols, 2, 11.2, 0, .5, .62, .3); panes(l - 1.0, 2.6, big, 1, .35, -.13, .78, .92, .75, dark='#5f7f98')
O = grown(0); face(O[-1], O[-2], 8); face(O[1], O[0], 8); face(O[0], O[-1], 5, 4)
for i, ph in enumerate([*np.linspace(4.4, 9.8, 5), 11.75, 12.6]):                       # the nose: one window over the other, all lit
    with K.at(float(O[3][0] + O[4][0]) / 2, float(O[3][1] + O[4][1]) / 2, G0, rz=90): quads([(-.34, float(ph) - .3, .68, .8 if i < 5 else .55)], -.04, WARM if i % 3 else PANE, glow=.4 if i % 3 else 0)
with K.at(float(O[3][0] + O[4][0]) / 2 + .1, float(O[3][1] + O[4][1]) / 2, G0, rz=90):   # the little glass front at its tip, with an awning
    K.box(1.9, 1.5, 2.5, at=(0, -.55, 0), col='#7b9bb0', b=0); quads([(-.8, .5, 1.6, 1.6)], -1.32, WARM, glow=.4); K.box(2.3, 2.0, .16, at=(0, -.6, 2.5), col='#2f6b5b', b=0); K.box(2.2, .9, .1, at=(0, -1.75, 2.35), rot=(18, 0, 0), col='#2f6b5b', b=0)
TX, TY = float(O[3][0] + O[4][0]) / 2 + .75, float(O[3][1] + O[4][1]) / 2; TAPE = 'GPA 4.0^  IDEAS^  SLEEPv  '
K.cyl(1.5, .16, at=(TX, TY, G0 + 2.66), col='gold', n=28, b=0); K.cyl(1.5, .16, at=(TX, TY, G0 + 3.78), col='gold', n=28, b=0)
with K.part('ticker', TX, TY, G0 + 2.8):
    K.cyl(1.4, 1.0, col='#22405a', n=28, b=0)
    for i, c in enumerate(TAPE):
        with K.at(rz=360 * i / len(TAPE)):
            if c in '^v': K.slab([(-.15, -.14), (.15, -.14), (0, .18)] if c == '^' else [(-.15, .14), (0, -.18), (.15, .14)], .04, at=(0, -1.42, .5), col='#7fe0a0' if c == '^' else '#ff8a5a', b=0, glow=.8)
            elif c != ' ': K.text(c, .66, .04, (0, -1.42, .5), col='#ffd27a', font='cond', glow=.8)
K.act('ticker', 'spin', axis=(0, 0, -1), seconds=26)
c = np.mean(np.array(O), 0); K.solid(float(c[0]) - 2.2, float(c[1]) + .2, 7.2, 7.4, h=15); K.solid(-46.6, -89.2, 5.2, 3.2, h=15)

# ------------------------------------------------------------------ the Exchange: columns, a gable with a bell in it, a flag, and the board on the roof
EX, EY = -49.8, -108.2
def row(name, z, words, col, first, wait, flip=0):
    """One line of the board. It turns over like the boards in old stations."""
    ks = [{'t': 0, 'rx': 0, 'show': 1}, {'t': .16, 'rx': -88, 'show': 1}, {'t': .17, 'rx': -88, 'show': 0}] if first else [{'t': 0, 'rx': 88, 'show': 0}, {'t': .16, 'rx': 88, 'show': 0}, {'t': .17, 'rx': 88, 'show': 1}, {'t': .34, 'rx': 0, 'show': 1}]
    with K.part(name, 0, -.16, z):
        K.box(12.3, .05, 1.5, at=(0, .06, -.75), col='#2b4a63', b=0); words()
    if first is None: K.act(name, 'free')
    else: K.act(name, 'keys', when='crossroads', wait=wait, keys=ks)
def up(x, z=0, k=1): K.slab([(-.5 * k, -.42 * k), (.5 * k, -.42 * k), (0, .5 * k)], .06, at=(x, -.02, z), col='#7fe0a0', b=0, glow=.6)
with K.on(EX, EY, rz=TURN):
    w, d = 12.0, 8.6; f = -d / 2
    for i in range(4): K.box(w + .8, .46, .3 * (i + 1) + .8, at=(0, f - 2.1 + .46 * i, -.8), col=(CREAM, STONE)[i % 2], b=0)
    K.box(w, d, 10.0, at=(0, 0, -1), col=STONE, b=0); K.box(w + .5, 1.9, 1.3 + .8, at=(0, f - .1, -.8), col=STONE, b=0)
    quads([(-w / 2 + 1.2, 1.4, w - 2.4, 5.4)], f - .04, '#54718a'); [quads([(-w / 2 + 1.2 + (w - 2.4) * i / 5 - .07, 1.4, .14, 5.4)], f - .06, CREAM) for i in range(1, 5)]; quads([(-w / 2 + 1.2, 3.1, w - 2.4, .16)], f - .06, CREAM); quads([(-1.1, 1.3, 2.2, 1.8)], f - .07, WARM, glow=.45)
    for i in range(6):                                                                 # six columns
        x = -w / 2 + .75 + (w - 1.5) * i / 5; K.box(1.05, 1.05, .28, at=(x, f - .75, 1.3), col=CREAM, b=0); K.cyl(.40, 5.0, at=(x, f - .75, 1.58), col='#f3ead6', r2=.34, n=14, b=0); K.box(.98, .98, .34, at=(x, f - .75, 6.56), col=CREAM, b=0)
    K.box(w + .5, 1.6, 1.25, at=(0, f - .6, 6.9), col=CREAM, b=0); K.box(w + 1.0, 2.0, .26, at=(0, f - .6, 8.15), col='#f1e6cd', b=0); K.text('THE EXCHANGE', 1.12, .07, (0, f - 1.45, 7.52), col='#43290f', font='cond', space=1.18)
    K.slab([(-w / 2 - .5, 0), (w / 2 + .5, 0), (0, 2.5)], 1.7, at=(0, f - .55, 8.4), col=CREAM, b=0); K.slab([(-w / 2 + .7, .22), (w / 2 - .7, .22), (0, 2.02)], .05, at=(0, f - 1.43, 8.4), col='#c9b48f', b=0)
    K.cyl(.84, .1, at=(0, f - 1.47, 9.25), rot=(90, 0, 0), col='#4b4038', n=20, b=0, mid=True)
    with K.part('bell', 0, f - 1.62, 9.98): K.lathe([(0, -1.02), (.56, -1.02), (.5, -.86), (.36, -.55), (.3, -.24), (.14, -.05), (0, 0)], col='gold', n=14, b=0, gloss=.6); K.ball(.12, at=(0, 0, -1.08), col='#7a5a2a', n=1)
    ring = [{'t': 0, 'ry': 0}] + [{'t': .22 * (i + .5), 'ry': 26 * (-1) ** i * (1 - i / 13)} for i in range(13)] + [{'t': 3.0, 'ry': 0}]
    K.act('bell', 'keys', when='crossroads', wait=DEFER, keys=ring)
    # the flag between the columns
    fw, fh = 5.9, 3.12; z1 = 6.35; s = fh / 13; y = f - 1.28
    for col, rows in (('#c23b32', range(0, 13, 2)), ('#f4efe6', range(1, 13, 2))): quads([(-fw / 2, z1 - s * (i + 1), fw, s) for i in rows], y, col)
    quads([(-fw / 2, z1 - s * 7, fw * .4, s * 7)], y - .02, '#2f4a7d'); quads([(-fw / 2 + .2 + .42 * i, z1 - .38 - .4 * j, .14, .14) for i in range(5) for j in range(4)], y - .03, 'white'); K.box(fw + .3, .1, .1, at=(0, y + .02, z1), col='gold', b=0)
    # the board: what waits. It turns over when both are deferred
    K.box(w - 1.4, d - 2.6, 1.6, at=(0, .9, 9.0), col=STONE, b=0); K.box(13.1, .5, 3.7, at=(0, f + 1.15, 10.9), col='#22405a', b=0); K.box(13.5, .62, .2, at=(0, f + 1.15, 14.5), col='gold', b=0); K.box(13.5, .62, .2, at=(0, f + 1.15, 10.7), col='gold', b=0)
    with K.at(0, f + .86, 0):
        row('board1', 13.62, lambda: (K.text('PRIVATE EQUITY', 1.3, .05, (-5.9, -.03, 0), col='#ffd27a', font='cond', align='LEFT', space=1.04, glow=.7), up(5.42, 0, .92)), None, True, DEFER)
        row('board2', 11.86, lambda: (K.text('INVESTMENT BANKING', 1.3, .05, (-5.9, -.03, 0), col='#ffd27a', font='cond', align='LEFT', space=1.04, glow=.7), up(5.42, 0, .92)), None, True, DEFER + .42)
        row('board3', 13.62, lambda: K.text('DEFERRED', 1.36, .05, (0, -.03, 0), col='#ff8a5a', font='cond', space=1.5, glow=.7), None, False, DEFER)
        row('board4', 11.86, lambda: K.text('DEFERRED', 1.36, .05, (0, -.03, 0), col='#ff8a5a', font='cond', space=1.5, glow=.7), None, False, DEFER + .42)
        row('board5', 11.86, lambda: (K.text('SLEEP', 1.36, .05, (-.6, -.03, 0), col='#ff8a5a', font='cond', space=1.5, glow=.7), K.slab([(-.46, .39), (0, -.46), (.46, .39)], .06, at=(5.42, -.02, 0), col='#ff8a5a', b=0, glow=.6)), None, None, 0)      # for whoever touches the Exchange again and again
    for a, l, rz in sides(w, d):
        if rz in (90, 270, 180): piers(a - 1.0, 6.8, 6 if rz != 180 else 8, 1.4, l, .5)
    solid(w + .6, d + 2.6, 12, 0, -1.2)

# ------------------------------------------------------------------ three towers, each taller than the last
def sign(name, words, size, w, y, z, wait, col='#ffd27a'):
    """A name on a roof: letters on a dark board, so that they read from the road in any light. Dull until the name is said."""
    h = size + .62
    with K.at(0, y, z):
        for i in range(4): K.box(.12, .12, .55, at=(-w / 2 + .4 + (w - .8) * i / 3, .1, 0), col='steel', b=0); K.box(.1, .1, h + .3, at=(-w / 2 + .4 + (w - .8) * i / 3, .75, .1), rot=(17, 0, 0), col='steel', b=0)
        K.box(w + .5, .16, h, at=(0, 0, .5), col='#22405a', b=0)
        for k in (.42, .5 + h): K.box(w + .72, .3, .14, at=(0, 0, k), col='gold', b=0)
        K.text(words, size, .05, (0, -.1, .5 + h / 2), col='#5e7181', font='bold', space=1.06)
    with K.part(name, 0, y - .12, z + .5 + h / 2): K.text(words, size, .07, (0, 0, 0), col=col, font='bold', space=1.06, glow=.7)
    K.act(name, 'keys', when=SIGNS[0], wait=wait, keys=[{'t': 0, 'show': 0}, {'t': .05, 'show': 1}, {'t': .12, 'show': 0}, {'t': .2, 'show': 1}])
def block(w, d, h, z0, col, cols, m='plain', style=piers, cap=CREAM, **kw):
    K.box(w, d, h, at=(0, 0, z0), col=col, b=0, m=m)
    if cap: K.box(w + .3, d + .3, .34, at=(0, 0, z0 + h - .2), col=cap, b=0)
    for a, l, rz in sides(w, d): style(a - .5, h - .5, max(2, round(cols * a / w)), z0 + .1, l, **kw)
def shops(w, d, h=2.6, n=4, col='#5f7f98', lit=.6):
    for a, l, rz in sides(w, d): panes(a - .6, h, n, 1, .3, l, .8, .9, lit, dark=col)
brick = lambda w, h, cols, z0, y, **kw: panes(w, h, cols, max(1, round(h / 1.75)), z0, y, .5, .58, .28)
# finance: brick, two steps, a water tank. Its back stays off the street behind it, where cars come back
with K.on(-61.6 + .6 * math.sin(math.radians(TURN)), -108.0 - .6 * math.cos(math.radians(TURN)), rz=TURN):
    w, d = 5.9, 6.8; K.box(w + .14, d + .14, 4.6, at=(0, 0, -1.2), col=STONE, b=0); shops(w + .14, d + .14, 2.7, 3); block(w, d, 9.6, 3.4, TERRA, 4, style=brick); block(w - .9, d - 1.5, 3.2, 13.0, TERRA, 4, style=brick)
    sign('name1', 'FINANCE', 1.75, 6.6, -d / 2 + .95, 16.2, SIGNS[1][0]); K.box(2.2, 2.4, 1.5, at=(0, 1.4, 16.1), col=TERRA, b=0, m='brick'); solid(w, d, 16)
# banking: limestone, setbacks, a green copper roof
with K.on(-75.2, -94.4, rz=TURN):
    w, d = 11.0, 11.0; K.box(w + .16, d + .16, 5.0, at=(0, 0, -1.2), col=STONE, b=0); shops(w + .16, d + .16, 3.0, 5); block(w, d, 8.6, 3.8, CREAM, 8); block(w - 2.0, d - 2.0, 6.8, 12.4, CREAM, 6); block(w - 4.6, d - 4.6, 3.6, 19.2, CREAM, 4)
    K.cyl((w - 4.2) / 2 * 1.414, 5.2, at=(0, 0, 22.8), rot=(0, 0, 45), col='copper', r2=.45, n=4, b=0); K.box(.9, .9, 1.0, at=(0, 0, 27.6), col=CREAM, b=0); K.cyl(.62, 1.5, at=(0, 0, 28.6), rot=(0, 0, 45), col='copper', r2=.03, n=4, b=0)
    for x in (-1, 1):
        for y in (-1, 1): K.cyl(.5, 1.5, at=(x * 3.0, y * 3.0, 22.8), rot=(0, 0, 45), col='copper', r2=.04, n=4, b=0)
    with K.at(-1.7, 0, 0): sign('name2', 'BANKING', 1.8, 6.9, -(d - 2.0) / 2 + .5, 19.3, SIGNS[1][1])
    solid(w, d, 26)
# venture: the tallest. Its windows are the chart
with K.on(-66.4, -84.2, rz=60):
    w, d = 12.0, 11.6; K.box(w + .16, d + .16, 5.4, at=(0, 0, -1.2), col=STONE, b=0); shops(w + .16, d + .16, 3.2, 5); block(w, d, 5.6, 4.2, GRAY, 9); block(w - 1.9, d - 1.9, 4.6, 9.8, GRAY, 8)
    W, Dp, Z, Hh = 8.4, 8.0, 14.4, 12.6; BARS = (2, 3, 3, 5, 4, 6, 8, 10); C, FL = len(BARS), 1.05
    K.box(W, Dp, Hh, at=(0, 0, Z), col=GRAY, b=0); K.box(W + .3, Dp + .3, .34, at=(0, 0, Z + Hh - .2), col=CREAM, b=0)
    for a, l, rz in sides(W, Dp):
        if rz: piers(a - .5, Hh - .5, 8, Z + .1, l)
        else:                                                                          # the front that looks back at the road: a chart that climbs, column by column
            u = (a - .5) / C; quads([(-(a - .5) / 2 + u * (i + .5 - .34), Z + .4, u * .68, 11.2) for i in range(C)], l - .03, PANE)
            for g in range(4):
                with K.part(f'chart{g}', 0, l - .06, Z + .5): quads([(-(a - .5) / 2 + u * (i + .5 - .34), FL * j, u * .68, FL * .74) for i in (2 * g, 2 * g + 1) for j in range(BARS[i])], 0, '#ffc45f', glow=.6)
                K.act(f'chart{g}', 'keys', when='crossroads', wait=WORKS + .42 * g, keys=[{'t': 0, 'show': 0}, {'t': .05, 'show': 1}])
    for a, b, h, z in ((6.4, 6.0, 1.7, 27.0), (4.6, 4.2, 1.5, 28.7)): K.box(a, b, h, at=(0, 0, z), col=CREAM, b=0); [panes(aa - .5, h - .3, 5, 1, z + .15, l, .5, .8, .6) for aa, l, _ in sides(a, b)]
    K.cyl(1.25, 2.4, at=(0, 0, 30.2), col='silver', n=10, b=0, r2=1.0); K.cyl(.9, 1.0, at=(0, 0, 32.6), col='silver', n=10, b=0, r2=.3); K.cyl(.15, 4.6, at=(0, 0, 33.4), col='steel', n=6, b=0, r2=.05); K.ball(.24, at=(0, 0, 38.0), col='red', n=1, glow=1)
    sign('name3', 'VENTURE', 2.05, 8.0, -3.3, 27.2, SIGNS[1][2]); solid(w, d, 26)

# ------------------------------------------------------------------ the glass tower, and a brick block in the west
with K.on(-85.0, -74.6, rz=70):
    a, h, b = 4.2, 22.0, 3.1; B = [(-a, -a), (a, -a), (a, a), (-a, a)]; T_ = [(0, -b * 1.25), (b * 1.25, 0), (0, b * 1.25), (-b * 1.25, 0)]; K.box(2 * a, 2 * a, 5.4, at=(0, 0, -1.2), col='#bcd0db', b=0); V = [(x, y, 4.2) for x, y in B] + [(x, y, h) for x, y in T_]
    K.mesh(V, [(i, (i + 1) % 4, 4 + i) for i in range(4)], col='#6f9fc0', smooth=0, gloss=.5); K.mesh(V, [((i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], col='#a9cde0', smooth=0, gloss=.5); K.mesh(V[4:], [(0, 1, 2, 3)], col='white', smooth=0)
    K.cyl(1.5, .5, at=(0, 0, h), col='white', n=14, b=0); K.cyl(.22, 7.0, at=(0, 0, h + .4), col='silver', n=6, b=0, r2=.05); shops(2 * a, 2 * a, 3.2, 5, lit=.4); solid(2 * a, 2 * a, 22)
with K.on(-87.4, -86.6, rz=100):
    w, d = 9.0, 8.4; K.box(w, d, 13.0, at=(0, 0, -1.2), col=BRICK, b=0, m='brick'); K.box(w + .4, d + .4, .4, at=(0, 0, 11.5), col=STONE, b=0); shops(w, d, 2.6, 4); [brick(aa - .8, 8.0, 6, 3.2, l) for aa, l, _ in sides(w, d)]; tank(-2.0, 1.2, 11.9); solid(w, d, 12)

# ------------------------------------------------------------------ brick houses along Wall Street, above the bay
def house(s, w, h, col, floors, wall=None, words=None, d=5.0, tone='#2f6b5b', stairs=False, water=False, size=.86):
    x, y, z, t = walk(s, 4.9 + d / 2)
    with K.at(x, y, z, rz=t - 90):
        K.box(w, d, h + 1, at=(0, 0, -1), col=col, b=0, m='brick'); K.box(w + .3, d + .2, 9.5, at=(0, .1, -10.3), col='stone2', b=0, m='stone'); K.box(w + .36, d + .3, .42, at=(0, 0, h - .3), col=STONE, b=0); f = -d / 2
        panes(w - .7, h - 3.7, max(3, round(w / 1.55)), floors, 3.3, f, .5, .56, .35)
        with K.at(rz=180): panes(w - .7, h - 1.6, max(3, round(w / 1.55)), floors + 1, .9, f, .5, .52, .3)
        for rz in (90, 270):
            with K.at(rz=rz):
                if rz == 90 and wall: K.box(d - .5, .05, 4.3, at=(0, -w / 2 - .02, 3.0), col='#e8d5a9', b=0); K.box(d - .8, .05, 4.0, at=(0, -w / 2 - .05, 3.15), col='#355f70', b=0); [K.text(t_, 1.04, .04, (0, -w / 2 - .1, z_), col='#fbe9bd', font='cond', space=1.0, glow=.5) for t_, z_ in zip(wall, (6.3, 5.2, 4.1))]
                else: panes(d - .8, h - 3.7, 3, floors, 3.3, -w / 2, .46, .54, .3)
        K.box(w - .3, .12, 2.5, at=(0, f - .04, .1), col=tone, b=0); quads([(-w / 2 + .5, .75, w * .5, 1.35)], f - .12, WARM, glow=.4); K.box(.95, .08, 2.0, at=(w * .27, f - .12, .1), col='#7fa3ad', b=0)
        if words: K.box(w - .3, .16, 1.0, at=(0, f - .1, 2.55), col=tone, b=0); K.text(words, size, .05, (0, f - .21, 3.05), col='#fbf0d8', font='cond', space=1.1)
        if stairs:
            with K.small(), K.at(w * .1, 0, 0): escape(w * .56, floors, 4.0, f, (h - 3.7) / floors)
        if water: tank(-w * .16, .3, h + .1, .8)
        K.solid(0, 0, w, d, h=h)
house(27.6, 6.6, 9.2, BRICK, 3, wall=('BUY LOW.', 'SELL HIGH.', 'REPEAT.'), words='BULL MARKET', stairs=True, tone='#2f6b5b'); house(34.8, 6.4, 11.4, '#8a5a48', 4, water=True, tone='#7c2d21', words='DELI', size=.95); house(41.9, 6.6, 8.4, '#b9694c', 3, words='HEDGE FUND', stairs=True, tone='#3b5f3a'); house(48.8, 6.0, 10.2, SAND, 4, tone='#3f5f7d')

# ------------------------------------------------------------------ yellow cabs
def cab(door=True, text=False):
    K.box(1.86, 4.7, .58, at=(0, 0, .36), col=YELLOW, b=.12, seg=1); K.box(1.66, 2.5, .62, at=(0, -.2, .92), col='#5f7f98', b=.1, seg=1, top=(.88, .76)); K.box(1.48, 1.72, .07, at=(0, -.2, 1.5), col=YELLOW, b=0); K.box(1.9, 4.2, .07, at=(0, 0, .62), col='graph', b=0)
    K.box(.92, .34, .3, at=(0, -.1, 1.57), col='#fff3cf', b=0, glow=.8); K.box(1.8, .16, .2, at=(0, 2.36, .42), col='silver', b=0); K.box(1.8, .16, .2, at=(0, -2.36, .42), col='silver', b=0)
    for x in (.68, -.68): K.box(.34, .06, .2, at=(x, 2.36, .74), col='lamp', b=0, glow=.6); K.box(.34, .06, .18, at=(x, -2.36, .76), col='tail', b=0)
    for x in (.84, -.84):
        for y in (1.46, -1.42): K.cyl(.35, .24, at=(x, y, .35), rot=(0, 90, 0), col='rubber', n=12, b=0, mid=True); K.cyl(.16, .27, at=(x, y, .35), rot=(0, 90, 0), col='silver', n=8, b=0, mid=True)
    if text:
        for s in (1, -1):
            with K.at(rz=90 * s): K.text('TAXI', .5, .03, (.35 * s, -.96, .68), col='char', font='cond', space=1.2)
WAIT = 6.4; x, y, h, t = lane_at(LANE, WAIT, 1.3)
with K.part('cab', x, y, h + .05, rz=t):                                                  # waits at the fork with its door open. When the plan is deferred, it leaves empty
    cab(text=True)
    with K.part('cabdoor', -.93, .52, .42): K.box(.06, 1.12, .52, at=(0, -.56, 0), col=YELLOW, b=0); K.box(.05, .98, .42, at=(0, -.56, .52), col='#5f7f98', b=0)
K.act('cabdoor', 'keys', when='crossroads', wait=DEFER + .5, keys=[{'t': 0, 'rz': -62}, {'t': .28, 'rz': 0}])
K.act('cab', 'path', when='crossroads', wait=DEFER + 1.0, loop=False, seconds=10.5, points=[(float(a), float(b), float(c) + .05) for a, b, c, _ in (lane_at(LANE, s, 1.3 + 2.3 * max(0, (s - 80) / 9) ** 2) for s in np.linspace(WAIT, 89, 24))])
LOOP = [av(t, 1.3) for t in (3.6, 9, 16, 23, 30, 36)] + [(-73.6, -103.6), (-77.4, -105.6), (-82.4, -103.2)] + curb(121, 22, -1.45, 7) + [(-39.2, -85.4), (-38.3, -87.8), (-38.4, -90.6), (-39.4, -93.0)]      # around the block, against the car that comes up Wall Street
for i in range(2):
    a, b = LOOP[0]
    with K.part(f'taxi{i}', a, b, ground(a, b) + .06): cab()
    K.act(f'taxi{i}', 'path', points=[(a, b, ground(a, b) + .06) for a, b in LOOP], seconds=30, phase=15 * i + 4)
with K.on(*av(16, 1.75), z=.05, rz=TURN): cab(); solid(1.9, 4.6, 1.6)

# ------------------------------------------------------------------ the bull, the park, and what stands on the sidewalks
def cast(S, n=12, **kw):
    """A body along y: (y, height of its middle, half its width, half its height), from tail to nose."""
    V = [(math.cos(a) * rx, y, z + math.sin(a) * rz) for y, z, rx, rz in S for a in (math.tau * i / n for i in range(n))]; m = len(S)
    K.mesh(V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)] + [tuple(range(n))[::-1], tuple(range((m - 1) * n, m * n))], smooth=60, **kw)
def bull(col='#a8713d', g=.5):
    kw = dict(col=col, gloss=g)
    cast([(1.95, 1.42, .16, .2), (1.72, 1.42, .44, .44), (1.15, 1.36, .56, .56), (.35, 1.26, .55, .6), (-.35, 1.34, .66, .74), (-.95, 1.46, .7, .8), (-1.4, 1.4, .54, .62), (-1.75, 1.22, .38, .44), (-2.05, 1.05, .33, .36), (-2.4, .84, .24, .26), (-2.62, .72, .21, .19), (-2.72, .69, .12, .11)], **kw)
    for s in (1, -1):
        K.tube([(s * .2, -1.88, 1.32), (s * .52, -1.92, 1.38), (s * .72, -2.06, 1.54), (s * .72, -2.24, 1.8)], [.1, .09, .065, .02], col='#eadbb4', n=6, round=False); K.slab([(0, -.09), (.34, 0), (0, .09)], .06, at=(s * .3, -1.72, 1.26), rot=(0, 0, 0 if s > 0 else 180), b=0, **kw)
        for x, y, z, r, a in ((.44, -.95, 1.2, .29, -10 * s - 6), (.42, 1.3, 1.2, .3, 8 * s + 6)): K.cyl(.13, z, at=(s * x, y, z / 2 + .02), rot=(a, 0, 0), r2=r, n=8, b=0, mid=True, **kw); K.cyl(.17, .2, at=(s * x, y + math.sin(math.radians(a)) * z / 2, .1), n=8, b=0, mid=True, col='#6e4a28')
    K.tube([(0, 1.9, 1.6), (.1, 2.2, 1.95), (.35, 2.1, 2.3), (.62, 1.8, 2.2)], [.07, .055, .05, .11], n=6, round=False, **kw)
with K.on(-48.9, -93.6, rz=TURN - 12): K.box(2.2, 4.6, .3, col='granite', b=0)
with K.on(-48.9, -93.6, z=.3, rz=TURN - 12): bull(); K.spot('snort', 0, -2.9, .74)
K.solid(-48.9, -93.6, 3.6, 2.6, h=2)
with K.on(-93.0, -76.4, rz=-90):                                                         # a bear on a bench at the far end, looking out at the lady
    P.bench(K, 2.4, (0, 0, .05), 0); kw = dict(col='#8a6038', gloss=.4); K.ball(.52, at=(.1, .02, .98), k=(1, .86, 1.12), n=2, **kw); K.ball(.33, at=(.1, -.05, 1.72), n=2, **kw); K.ball(.14, at=(.1, -.36, 1.66), n=1, **kw)
    for s in (1, -1): K.ball(.12, at=(.1 + s * .24, .02, 1.98), n=1, **kw); K.cyl(.15, .62, at=(.1 + s * .24, -.42, .62), rot=(78, 0, 0), n=8, b=0, mid=True, **kw); K.cyl(.12, .6, at=(.1 + s * .5, -.16, 1.0), rot=(40, s * 12, 0), n=8, b=0, mid=True, **kw)
K.trees('oak', [(-90.6, -70.2), (-91.4, -81.5), (-78.4, -70.6), (-74.2, -73.8)], .8); K.trees('birch', [(-52.3, -94.6), (-57.6, -97.4), (-63.4, -97.0)], .7)
def light(s, side, turn):
    x, y, h, t = lane_at(LANE, s, side)
    with K.at(x, y, ground(x, y), rz=t + turn): P.lamppost(K, 3.4, r=8, p=.5)
for s, side, turn in ((23, -3.6, 0), (45, -3.6, 0), (57, 3.6, 0), (70, -3.6, 0), (104, -3.6, 0), (150, -3.6, 0)): light(s, side, turn)
x, y, z, t = walk(15.4, 3.3)                                                             # yellow traffic lights over Wall Street. They are green
with K.at(x, y, z, rz=t - 90):
    K.cyl(.11, 5.6, col='graph', n=8, b=0); K.box(.12, 5.2, .12, at=(0, -2.5, 5.3), col='graph', b=0); K.solid(0, 0, .4, .4, h=5)
    for y_ in (-2.2, -4.4):
        with K.at(0, y_, 4.55, rz=90):
            K.box(.42, .3, 1.16, at=(0, 0, -.45), col='#e9b11c', b=0)
            for j, c in enumerate(('#5cf08a', '#7a5a1c', '#6b2f22')): K.cyl(.14, .06, at=(0, -.17, -.24 + .37 * j), rot=(90, 0, 0), col=c, n=10, b=0, mid=True, glow=.9 if j == 0 else 0)
with K.on(*av(6.3, -3.9), rz=TURN):                                                      # a street clock at the corner of the Exchange. Four o'clock: the bell is due
    K.cyl(.2, .5, col='graph', n=10, b=0); K.cyl(.09, 3.0, col='#2f6b5b', n=8, b=0); K.cyl(.62, .3, at=(0, 0, 3.5), rot=(90, 0, 0), col='#2f6b5b', n=20, b=0, mid=True); K.cyl(.52, .34, at=(0, 0, 3.5), rot=(90, 0, 0), col='#fbf8f0', n=20, b=0, mid=True, glow=.3); solid(.5, .5, 3)
    for rz in (0, 180):
        with K.at(rz=rz): K.box(.06, .02, .42, at=(0, -.19, 3.5), col='char', b=0); K.box(.07, .02, .3, at=(.12, -.19, 3.43), rot=(0, 120, 0), col='char', b=0, mid=True)
with K.small():
    with K.on(-45.2, -83.8, rz=64):                                                      # the way down to the subway
        K.box(1.5, 3.2, .06, at=(0, 0, .02), col='char', b=0); [K.box(1.4, .34, .08, at=(0, -1.3 + .36 * i, .05 - .0 * i), col=('granite', 'stone2')[i % 2], b=0) for i in range(4)]
        for x in (-.8, .8): K.box(.07, 3.3, .07, at=(x, 0, 1.0), col='#2f6b5b', b=0); [K.box(.05, .05, 1.0, at=(x, -1.6 + .53 * i, 0), col='#2f6b5b', b=0) for i in range(7)]; K.cyl(.05, 2.4, at=(x, -1.65, 0), col='#2f6b5b', n=6, b=0); K.ball(.2, at=(x, -1.65, 2.5), col='#8ff0b8', n=2, glow=.7)
        K.box(1.6, .08, .46, at=(0, -1.65, 1.8), col='#26303a', b=0); K.text('SUBWAY', .36, .03, (0, -1.71, 2.03), col='white', font='cond', space=1.1)
    with K.on(-40.6, -87.6, rz=100):                                                      # hot dogs
        K.box(1.7, .9, .75, at=(0, 0, .45), col='silver', b=0); K.box(1.75, .95, .1, at=(0, 0, 1.2), col='red', b=0); K.cyl(.05, 1.5, at=(.3, 0, 1.2), col='steel', n=6, b=0)
        for i in range(8): a = i * math.pi / 4; K.mesh([(.3, 0, 2.95), (.3 + 1.25 * math.cos(a), 1.25 * math.sin(a), 2.5), (.3 + 1.25 * math.cos(a + math.pi / 4), 1.25 * math.sin(a + math.pi / 4), 2.5)], [(0, 1, 2)], col=(YELLOW, '#2f5f8f')[i % 2], smooth=0)
        for x in (-.6, .6): K.cyl(.28, .08, at=(x, -.42, .28), rot=(90, 0, 0), col='rubber', n=12, b=0, mid=True)
    for s in (23.6, 38.2, 45.8): x, y, z, t = walk(s, 3.2); K.cyl(.14, .62, at=(x, y, z), col='red', n=8, b=0); K.ball(.15, at=(x, y, z + .66), col='red', n=1)
    for s in (39.8, 41.2, 42.6, 44.0): x, y, z, t = walk(s, 4.5); K.box(1.15, .5, .85, at=(x, y, z), rot=(0, 0, t + 90), col='#4f7a45', b=0, m='leaf')          # hedges, for the fund
for t, side in ((24.5, 1.9),):                                                           # the striped chimney in the street, steam for the whole block
    with K.on(*av(t, side)):
        for i in range(5): K.cyl(.36, .52, at=(0, 0, .52 * i), col=('#ef6a2c', 'white')[i % 2], n=12, b=0)
        solid(.8, .8, 3)
    K.spot('steam1', *av(t, side), ground(*av(t, side)) + 2.7)
K.spot('steam2', *av(9.5, .4), ground(*av(9.5, .4)) + .1)
# everybody here has somewhere to be. They come up from the subway in step and walk into the tower: see src/world/places/newyork.js, they wait for whoever parks on their way. One place in the second row stays empty
SUIT = dict(pose='stand', top='suit', legs='slim', shoes='#4a3a36', hands=((-.27, .02, .83), (.27, -.10, .84)), grip=((0, -.1, -1), None), hip=(0, 0, .885), pelvis=(0, 0, 0), chest=(0, 5, 0), head=(0, -1, 0))
CASE = lambda col: [('briefcase', -1, dict(col=col))]
K.ranks('row0', [(CASE('#7a4a30'), dict(col='#3d4c74', trousers='#3d4c74', tie='#c8372c', hair='side', color='brown')), (CASE('#4a3f4a'), dict(col='#565d6e', trousers='#565d6e', tie='#e8a53a', hair='bun', color='black', skin='brown'))], **SUIT)
K.ranks('row1', [(CASE('#6b4430'), dict(col='#4a5a86', trousers='#4a5a86', tie='#2f8f86', hair='short', color='grey', skin='fair')), None], **SUIT)
WAY = [(-46.5, -83.15, -2.4), (-45.2, -83.8, -1.15), (-44.05, -84.35, -.02), (-43.15, -84.8, .07), (-42.5, -85.8, .07), (-43.1, -86.85, .07), (-44.8, -87.0, .07), (-47.5, -85.6, .07), (-50.5, -84.3, .07), (-53.5, -84.3, .07), (-56.6, -85.0, .07), (-59.4, -83.6, .07), (-61.6, -82.3, .02), (-61.4, -81.4, -2.6), (-56, -82.4, -3.4), (-50, -82.8, -3.4)]
WAY = [(x, y, round(float(ground(x, y)) + z, 3)) for x, y, z in WAY]; LONG = sum(math.dist(a, b) for a, b in zip(WAY, WAY[1:] + WAY[:1]))
for i, n in enumerate(('row0', 'row1')):
    K.act(n, 'path', points=WAY, seconds=round(LONG / 1.35, 2), phase=round(9 - i * 1.5, 2), flat=True); [K.act(n + e, 'free') for e in ('_l', '_r')]
with K.on(-66.4, -84.2, rz=60):                                                              # the door they walk through
    K.box(2.7, .24, 3.1, at=(4.0, -5.86, 0), col='#d8b765', b=0); K.box(2.2, .2, 2.7, at=(4.0, -5.92, 0), col='#2f3d55', b=0); K.box(.5, .12, 2.5, at=(3.2, -6.0, .1), col=WARM, b=0, glow=.3); K.box(.5, .12, 2.5, at=(4.8, -6.0, .1), col=WARM, b=0, glow=.3); K.box(3.2, 1.3, .22, at=(4.0, -6.3, 3.1), col='#2f6b5b', b=0)
# one of them stands still at the corner, with a notebook, and looks back at the road that has no name on its sign
K.figure(-39.0, -91.9, facing(-39.0, -91.9, -27, -95.5), pose='notes', **{**blocks.YOU, 'top': 'sweater', 'hood': 1, 'pack': '#3f8f8a'}, holds=[('book', 1, dict(col='#3f5878')), ('pencil', -1)]); K.solid(-39.0, -91.9, 1.2, h=2)
with K.on(-40.6, -87.6, rz=100):                                                             # lunch
    K.figure(-.1, .95, 0, z=0, pose='gives', top='shirt', sleeve=.5, col='#f4efe6', legs='slim', trousers='#4a5673', hat=('cap', '#c8372c'), hair='short', color='black', skin='tan', smile=1); K.figure(.35, -1.15, 172, z=0, pose='eats', top='jacket', col='#8a5a6e', trousers='#4a5168', hair='bob', color='chestnut', skin='light', holds=[('cup', -1)])
x, y = -44.2, -98.6; K.figure(x, y, facing(x, y, -36, -90), pose='wave', top='coat', col='#7a86ad', tie='#c8372c', hair='bald', color='grey', skin='fair', holds=[('briefcase', 1, dict(col='#7a4a30'))])      # taxi!
x, y, t = -47.3, -99.2, TURN + 90                                                            # and here two of them agree on something
K.figure(x, y, t, pose='gives', top='suit', col='#46557f', trousers='#46557f', tie='#e8a53a', hair='side', color='blond', skin='fair'); a, b = math.radians(t), (-.34, -.92); K.figure(x + math.cos(a) * b[0] - math.sin(a) * b[1], y + math.sin(a) * b[0] + math.cos(a) * b[1], t + 180, pose='gives', top='suit', col='#8a5648', trousers='#5a4a52', hair='long', color='black', skin='tan')
x, y, z, t = walk(25.6, 3.9); K.figure(x, y, 58, z=z, pose='reads', top='coat', col='#c39a68', under='#f2ece1', trousers='#5a5168', hat=('straw', '#6a6f83', '#3a4058'), hair='short', color='grey', skin='light', holds=[('paper', 1)])      # knows it all already, from the paper

# ------------------------------------------------------------------ the lady out on the water, at the end of the avenue
LX, LY = -138.2, -121.2; G = '#7db8a4'
with K.at(LX, LY, 0, rz=TURN):
    K.rock(8.6, at=(0, 0, -.6), k=(1.25, 1.0, .42), seed=5); K.cyl(6.4, 2.2, at=(0, 0, 2.2), rot=(0, 0, 22), col='granite', n=8, b=0); K.box(6.2, 6.2, 1.2, at=(0, 0, 4.4), col=STONE, b=0); K.box(4.6, 4.6, 6.2, at=(0, 0, 5.4), col=SAND, b=0, top=(.76, .76)); K.box(4.1, 4.1, .5, at=(0, 0, 11.5), col=STONE, b=0)
    with K.at(0, 0, 12.0, k=1.18):
        kw = dict(col=G, b=0); K.cyl(1.35, 5.2, r2=.86, n=12, **kw); K.cyl(.88, 1.6, at=(0, 0, 5.1), r2=.66, n=12, **kw); K.cyl(.27, .5, at=(0, 0, 6.6), n=8, **kw); K.ball(.52, at=(0, -.04, 7.4), k=(.86, .95, 1.1), col=G, n=2)
        for i in range(5): K.box(.16, .3, 4.6, at=(-.72 + .36 * i, -1.02 + .1 * abs(i - 2), .2), rot=(-5.4, 0, 0), col='#92c9b5', b=0)
        for i in range(7): a = math.radians(-75 + 25 * i); K.tube([(math.sin(a) * .5, 0, 7.72 + math.cos(a) * .3), (math.sin(a) * 1.25, .1, 7.72 + math.cos(a) * 1.0)], .06, col=G, n=4, round=False)
        K.tube([(-.62, 0, 6.3), (-.98, -.05, 7.5), (-1.12, -.1, 9.2)], .24, col=G, n=8); K.cyl(.2, .8, at=(-1.12, -.1, 9.1), r2=.42, n=10, **kw); K.ball(.46, at=(-1.12, -.1, 10.25), k=(.8, .8, 1.25), col='#ffce62', n=2, glow=.9)
        K.tube([(.68, -.05, 6.2), (1.0, -.35, 5.1), (.7, -.85, 4.75)], .22, col=G, n=8); K.box(.75, .22, 1.35, at=(.78, -.95, 4.4), rot=(-16, 0, 12), col='#92c9b5', b=0)
K.save()
