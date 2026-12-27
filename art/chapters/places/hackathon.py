"""Chapter VIII, the billboard: 130 m of empty highway with one lit board at its end, the hall that goes dark except for one laptop, the bridge over the canyon, and the second board, with the name.

    python places/hackathon.py          writes build/hackathon.npz

In the frame of the hall (x to the right, y into the building, front at y = -6) the car stands at (-1, -14). Two views: the wide one from the parking lot, then one from just beside the car's hood, with the lone laptop in front, the big screen above it and the trophy case at the right.
What happens at the ring, in seconds after the car stands: 1.8 to 2.7 the lights go, row after row, toward the car. 6.0 one key. 6.1 to 6.8 the screens come back, 7.1 the stage, 8.7 the third trophy and everything else.
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
from blocks import YELLOW
from crowd import Guest
K = Place('hackathon'); q = random.Random(8)
HX, HY, HZ, HT = 94.5, 53.3, 29.46, 145
import kit, bpy
def words(text, size, d, at, col='white', font='bold', align='CENTER', space=1, **kw):
    """K.text, but thrifty: small letters need fewer corners, and those that lie flat on a board (d = 0) have only a front. `at` is the middle of the letters' height."""
    if font not in kit.LETTERS: kit.LETTERS[font] = bpy.data.fonts.load(os.path.join(kit.HERE, 'font', f'archivo-{font}.ttf'))
    cu = bpy.data.curves.new('t', 'FONT'); cu.body, cu.font, cu.size, cu.extrude, cu.align_x, cu.align_y, cu.resolution_u, cu.space_character = text, kit.LETTERS[font], size, d / 2, align, 'CENTER', 2 if size > 1 else 1, space
    o = bpy.data.objects.new('t', cu); kit.SCENE.collection.objects.link(o); kit.put(o, at, (90, 0, 0)); K.add(o, col, m='sign', **kw)
hall = lambda: K.at(HX, HY, HZ, HT)
GO, AGAIN = 1.8, 6.0                                                 # the first row fails, the key is pressed

def beam(pts, w, h, col='concrete', **kw):
    """A bar of w x h along points (its top at the points)."""
    V, F = [], []
    for i, p in enumerate(pts):
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; nx, ny = -dy / l * w / 2, dx / l * w / 2
        V += [(p[0] + nx, p[1] + ny, p[2]), (p[0] - nx, p[1] - ny, p[2]), (p[0] - nx, p[1] - ny, p[2] - h), (p[0] + nx, p[1] + ny, p[2] - h)]
    for i in range(len(pts) - 1): a, b = i * 4, i * 4 + 4; F += [(a + k, a + (k + 1) % 4, b + (k + 1) % 4, b + k) for k in range(4)]
    n = len(V); F += [(3, 2, 1, 0), (n - 4, n - 3, n - 2, n - 1)]; K.mesh(V, F, col=col, b=0, **kw)
def way(a, b, step, side=0, up=0): return [(lambda r: (r[0], r[1], r[2] + up))(road_at(s, side)) for s in np.arange(a, b + .01, step)]

# ---------- the highway: nothing but its own edges, and small lights that run together at the board ----------
for i, s in enumerate(np.arange(929, 1056, 9)):
    for side in (-3.75, 3.75):
        if 947 < s < 982 and side > 0: continue
        with K.along(s, side): K.box(.13, .08, .85, col='white', b=0); K.box(.17, .05, .2, (0, -.05, .62), col='lamp', b=0, glow=1)
def rail(a, b, side, step=3.2):
    p = way(a, b, step, side)
    p = [(x, y, max(z, float(ground(x, y)))) for x, y, z in p]; beam([(x, y, z + .82) for x, y, z in p], .1, .34, 'silver')
    for x, y, z in p: K.box(.14, .16, 1.1, (x, y, z - .4), col='graph', b=0)
rail(948, 981, 3.7); rail(1124, 1160, 3.6)
for s in range(16, 138, 9):                                             # the loop: a road for those who drove past
    x, y, z, t = lane_at('loop', s, 3.4); K.box(.13, .08, .8, (x, y, float(ground(x, y))), (0, 0, t), col='white', b=0); K.box(.16, .14, .16, (x, y, float(ground(x, y)) + .55), (0, 0, t), col='lamp', b=0, glow=1)

# ---------- two billboards, one steel ----------
W, H = 13, 4.9
def board(foot, low, face):
    """A single thick post, like the real one. Origin at the ground, the lower edge of the board at `low`."""
    K.cyl(.62, low + H * .4 - foot, at=(0, .75, foot), col='graph', n=18, b=0); K.cyl(1.1, .5, at=(0, .75, foot), col='concrete', n=18, b=0)
    K.box(W, .5, H, (0, 0, low), col=face, b=.05, seg=1); K.box(W + .3, .3, .3, (0, .1, low - .3), col='graph', b=0); K.box(W * .98, .08, .75, (0, -.08, low - 1.0), col='steel', b=0)
    for x in (-5.2, -2.6, 0, 2.6, 5.2): K.box(.12, .12, H - .4, (x, .35, low + .2), col='steel', b=0)
    K.box(W * .94, .9, .07, (0, -.75, low - 1.05), col='steel', b=0)                                                     # catwalk with its lamps
    for x in (-4.8, -1.6, 1.6, 4.8): K.tube([(x, -.3, low - .95), (x, -1.5, low - .75), (x, -1.62, low - .5)], .045, col='char', n=6); K.box(.55, .2, .14, (x, -1.62, low - .5), (35, 0, 0), col='char', b=0); K.box(.45, .1, .05, (x, -1.56, low - .36), (35, 0, 0), col='lamp', b=0, glow=1)
BX, BY = 122, 44; WARM = '#ffd894'                                    # the one warm light in the dark
with K.on(BX, BY, rz=-9):
    lo = 36.0 - ground(BX, BY); lo = min(lo, 5.6)
    board(-.4, lo, WARM); K.box(W - .3, .16, H - .3, (0, -.34, lo + .15), col=WARM, b=0, glow=.55)
    words('AI AGENT', 2.1, 0, (0, -.50, lo + 3.35), col='black', font='bold'); words('HACKATHON', 2.1, 0, (0, -.50, lo + 1.55), col='black', font='bold')
    K.box(3.0, .12, .72, (0, -.16, lo - .98), col='black', b=0)                                                          # this way: left
    K.mesh([(-.9, -.24, lo - .62), (-.45, -.24, lo - .36), (-.45, -.24, lo - .52), (.9, -.24, lo - .52), (.9, -.24, lo - .72), (-.45, -.24, lo - .72), (-.45, -.24, lo - .88)], [(0, 6, 5, 4, 3, 2, 1)], col='lamp', glow=1, b=0)
    for x in (-4.6, 0, 4.6): K.lamp(x, -2.2, lo - .9, r=11, p=.9)
    K.spot('board', 0, -1.6, lo - .4); K.spot('board-end', 4.8, -1.6, lo - .4)
    with K.at(0, .27, 0, 180): words('You just passed it.', .95, 0, (0, -.06, lo + 3.75), col='white', font='med', glow=1)       # only for those on the loop
WX, WY = 43.5, 89.9
with K.part('winner', WX, WY, 0, rz=66):
    lo = 34.4; board(float(ground(WX, WY)) - 1.5, lo, 'black'); K.box(W + .12, .1, H + .12, (0, -.2, lo - .06), col='black', b=0)
    K.box(1.75, .12, .66, (-4.85, -.32, lo + 3.78), col='white', b=0, glow=1); words('REDO', .5, 0, (-4.85, -.44, lo + 4.11), col='black', font='bold')
    for i, w in enumerate(('AI Hackathon', 'winners')): words(w, 1.12, 0, (-5.72, -.34, lo + 2.3 - i * 1.3), col='white', font='med', align='LEFT', glow=1)
    K.box(2.7, .12, 3.3, (1.65, -.32, lo + .8), col='duck', b=0, glow=1)                                                # the portrait, only its shape
    o = [(-1.2, 0), (1.2, 0), (1.12, .55), (.85, .86), (.42, 1.02), (.3, 1.12), (.3, 1.32), (.5, 1.55), (.56, 1.95), (.6, 2.3), (.42, 2.62), (.05, 2.74), (-.35, 2.66), (-.58, 2.4), (-.56, 1.95), (-.48, 1.55), (-.28, 1.32), (-.28, 1.12), (-.42, 1.02), (-.85, .86), (-1.12, .55)]
    K.slab(o, .1, (1.65, -.44, lo + .82), col='black', b=0)
    K.box(2.7, .12, .72, (4.68, -.32, lo + 3.42), col='orange', b=0, glow=1); words('1st place', .62, 0, (4.68, -.44, lo + 3.78), col='black', font='bold')
    for i, (w, h, f_) in enumerate((('Benjamin', .66, 'bold'), ('Woodward', .66, 'bold'), ('Medbook', .56, 'med'))): words(w, h, 0, (3.32, -.34, lo + 2.55 - i * .86), col='white', font=f_, align='LEFT', glow=1)
    for x in (-4.8, 4.8): K.lamp(x, -1.7, lo - .7, r=8, p=.6)
    K.spot('winner', 0, -.5, lo + 2.4)
K.act('winner', 'keys', when='ring', keys=[dict(t=0, show=0, light=0), dict(t=9.4, show=0, light=0), dict(t=9.5, show=1, light=0), dict(t=10.4, light=1, show=1)])

# ---------- the bridge over the canyon: one flat arch of concrete ----------
A0, A1 = 1091.5, 1123.5
beam(way(A0, A1, 2, 0, -.05), 7.4, .7)
for side, a in ((-3.45, A0 + 4), (3.45, A0 + 4)): beam(way(a, A1 + 1, 2, side, .85), .28, 1.35, 'granite')
def arch(s): u = (s - 1093.5) / (1121.5 - 1093.5); return 17.5 + 11.2 * (1 - (2 * u - 1) ** 2)
for side in (-2.4, 2.4):
    beam([(x, y, arch(s)) for s in np.arange(1093.5, 1121.6, 2) for x, y, *_ in [road_at(s, side)]], 1.0, 1.1, 'granite')
    for s in np.arange(1095.5, 1120, 4):
        x, y, z, t = road_at(s, side)
        if z - .7 - arch(s) > .4: K.box(.5, .9, z - .7 - arch(s) + .3, (x, y, arch(s) - .3), (0, 0, t), col='concrete', b=0)

# ---------- the ground in front of the hall ----------
def sheet(pts, z, col, d=.05): K.slab(pts, d, (0, 0, z), (-90, 0, 0), col=col, b=0, mid=False)
near_, far_ = [road_at(s, 3.55)[:2] for s in range(1072, 1091, 3)], [(105.4, 81.6), (111, 81.4), (120.6, 74.4), (121.4, 69.0)]
sheet(near_ + far_, 29.54, 'asphalt')
court = [road_at(s, -3.5)[:2] for s in range(1070, 1095, 3)]
with hall(): c = [K.point(x, y)[:2] for x, y in ((12.6, -9.5), (12.6, -5), (-10, -5))]
K.slab(court + c, 1.6, (0, 0, 29.57), (-90, 0, 0), col='#77727f', b=0, mid=False, sub=1.1)
def parked(col, roof=None, van=0):
    """One of the cars that wait outside. Nose toward +y."""
    K.box(1.86, 4.4, .56, at=(0, 0, .34), col=col, b=.10, seg=1); K.box(1.64, 2.5 + van, .62 + van * .4, at=(0, -.25 - van * .3, .88), col='glass', b=.08, seg=1, top=(.86, .76 + van * .2)); K.box(1.44, 1.6 + van, .06, at=(0, -.25 - van * .3, 1.48 + van * .4), col=roof or col, b=0)
    for x in (.84, -.84): [K.cyl(.33, .22, at=(x, y, .33), rot=(0, 90, 0), col='rubber', n=8, b=0, mid=True) for y in (1.38, -1.38)]; K.box(.34, .06, .14, at=(x * .8, 2.2, .62), col='white', b=0); K.box(.26, .06, .14, at=(x * .84, -2.2, .66), col='tail', b=0)
PARKED = ((-13.2, -22.2, 176, 'silver', 0), (-16.0, -21.0, 178, 'teal', .8), (-10.4, -25.4, 181, 'sage', 0), (10.6, -25.0, 180, 'falu', 0))
with hall():
    for x, y, rz, col, van in PARKED:
        with K.at(x, y, .02, rz): parked(col, van=van)
    for i in range(7): K.box(.1, 4.6, .03, (-17.5 + i * 2.8, -23.2, .05), col='white', b=0)
    for x, y in ((-11.5, -18.8), (9.6, -19.2)):                                                                    # the lamps of the lot
        K.box(.16, .16, 5.6, (x, y, 0), col='char', b=0); K.box(.16, 1.7, .1, (x, y + .7, 5.5), col='char', b=0); K.box(.34, .8, .07, (x, y + 1.2, 5.44), col='lamp', m='led', b=0, glow=1); K.lamp(x, y + 1.2, 5.2, r=10, p=1.1)

# ---------- the hall: a heavy lid of concrete on a warm room of wood, open to the road ----------
X0, X1, Y0, Y1, TOP, FL = -9, 11.5, -6, 7.6, 6.5, .12
MX, MY = (X0 + X1) / 2, (Y0 + Y1) / 2
PLANKS, PANEL, BEAM, PLASTER = '#a87450', '#94603f', '#6f4836', '#85656a'
def sheet4(a, b, c, d, step, col, m='boards'):
    """One side of a floor, a ceiling or a wall between four corners, in squares small enough for pools of light. It is seen from where the corners go around against the clock."""
    a, b, c, d = map(np.array, (a, b, c, d)); n, k = (math.ceil(max(np.linalg.norm(p), np.linalg.norm(q)) / step) for p, q in ((b - a, c - d), (d - a, c - b))); at = lambda i, j: j * (n + 1) + i
    K.mesh([tuple(map(float, (a + (b - a) * i / n) * (1 - j / k) + (d + (c - d) * i / n) * j / k)) for j in range(k + 1) for i in range(n + 1)], [(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)) for j in range(k) for i in range(n)], col=col, m=m, b=0, smooth=0, keep=True)
def plane(x0, x1, y0, y1, z, step, col, up=True): ring = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]; sheet4(*(ring if up else ring[::-1]), step, col)
with hall():
    K.box(X1 - X0 + 1, Y1 - Y0 + .6, 1.77, (MX, MY, -1.68), col='granite', b=0); plane(X0 - .5, X1 + .5, Y0 - .3, Y1 + .3, FL, 1.25, PLANKS)       # floor
    K.mesh([(3.5, -8.6, -.06), (X1 + 1.35, -8.6, -.06), (X1 + 1.35, Y1 + .75, -.06), (3.5, Y1 + .75, -.06), (4.5, -7.6, -12), (X1 + .5, -7.6, -12), (X1 + .5, Y1 - .4, -12), (4.5, Y1 - .4, -12)], [(0, 1, 2, 3), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], col='stone2', m='stone', b=0)      # it stands on the rock of the canyon, not on air
    for i in range(2): K.box(X1 - X0 - 2 + i, .5, .06, (MX, Y0 - .55 + i * .28, .02 + i * .05), col='granite', b=0)
    K.mesh([(X1, Y0 - 1.6, 0), (X1 + 1.3, Y0 - 1.6, 0), (X1 + 1.3, Y1 + .6, 0), (X1, Y1 + .6, 0), (X1, Y0 - 3.6, TOP), (X1 + .9, Y0 - 3.6, TOP), (X1 + .9, Y1 + .6, TOP), (X1, Y1 + .6, TOP)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], col='concrete', b=0)          # it leans toward the road, like the page of an open book
    sheet4((X1 - .04, Y1 + .1, FL), (X1 - .04, Y0 - 1.55, FL), (X1 - .04, Y0 - 3.5, TOP), (X1 - .04, Y1 + .1, TOP), 1.6, PLASTER, 'plaster')                    # and inside it takes the light of the lamps
    for z in (1.6, 3.2, 4.8): K.box(.06, Y1 - Y0 + 2.4, .06, (X1 + 1.3 - z * .06, .2, z), col='stone2', b=0)                 # the marks of the boards
    for y in (-5.6, -.2, 5.4):                                                                                      # toward the highway only three fins, with the light of the room between them
        K.mesh([(X0 - 1.3, y - .35, 0), (X0 + .5, y - .35, 0), (X0 + .5, y + .35, 0), (X0 - 1.3, y + .35, 0), (X0 - 2.0, y - .35, TOP), (X0 + .1, y - .35, TOP), (X0 + .1, y + .35, TOP), (X0 - 2.0, y + .35, TOP)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], col=PLASTER, b=0)
    K.box(X1 - X0 + 2.6, .5, TOP + .2, (MX, Y1 + .45, 0), col='concrete', b=0)                                              # back: no window toward the valley
    K.box(X1 - X0 + .3, .16, TOP - FL, (MX, Y1 + .12, FL), col=PANEL, m='boards', b=0, sub=1.2)                             # behind the stage it is wood
    K.box(X1 - X0 + 4.4, Y1 - Y0 + 5.0, 1.55, (MX, MY - 1.6, TOP + .1), col='concrete', b=.04, seg=1); K.box(X1 - X0 + 2.4, 9, .9, (MX, 2.0, TOP + 1.6), col='stone', b=0)        # the lid
    plane(X0 - .1, X1 + .1, Y0 - 3.7, Y1 + .1, TOP, 1.7, PANEL, up=False)                                                    # lined with wood
    for x in np.linspace(X0 + .4, X1 - .5, 9): K.box(.20, Y1 - Y0 + 3.6, .36, (x, MY - 1.6, TOP - .36), col=BEAM, b=0, sub=2.4)
    K.box(X1 - X0 + 2.2, .10, .10, (MX, Y0 - 3.78, TOP + .02), col='lamp', m='led', b=0, glow=1)                             # one fine line of light under its edge
    words('HACKATHON', .92, 0, (-.35, -10.21, 7.36), glow=1, space=1.2)
    for i in range(4):                                                                                              # along the outer wall small lights at the height of a knee lead out onto the bridge
        y = -6.6 + i * 3.3; K.box(.10, .62, .12, (X1 + 1.33, y, .52), col='lamp', m='led', b=0, glow=1); K.box(.22, .80, .05, (X1 + 1.36, y, .68), col='graph', b=0); K.lamp(X1 + 1.75, y, .5, r=3.6, p=.75, halo=0)
    # the stage
    K.box(13, 3.7, .84, (-1.4, 5.5, FL), col=BEAM, m='boards', b=0, sub=1.4); K.box(13.2, 3.86, .08, (-1.4, 5.46, FL + .82), col=PLANKS, m='boards', b=0, sub=1.4); K.box(12.8, .06, .07, (-1.4, 3.62, FL + .01), col='lamp', m='led', b=0, glow=1)
    for i in range(3): K.box(1.9, .36, .30 * (3 - i), (-6.7, 3.42 - i * .34, FL), col=PLANKS, m='boards', b=0)
    K.box(10.96, .20, 4.36, (-.6, 7.30, 1.28), col='#23222c', m='led', b=.03, seg=1); K.panel('hall', 10.5, 3.94, (-.6, 7.15, 3.46))                    # the big screen
    for a, b in ((-8.9, -6.35), (5.15, 7.9)):                                                                         # curtains
        n, H = 15, (1.02, 2.8, 4.6, TOP - .05); V = [(a + (b - a) * i / (n - 1), 7.16 - .15 * math.cos(i * math.pi) - .05 * math.sin(i * 1.3), z) for z in H for i in range(n)]
        K.mesh(V, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(H) - 1) for i in range(n - 1)], col='#3b6470', m='cloth', b=0, smooth=80, keep=True)
    with K.at(-6.75, 4.7, .98, rz=-14): K.slab([(-.26, 0), (.26, 0), (.20, 1.02), (-.20, 1.02)], .34, col=PANEL, b=0); K.box(.62, .46, .05, (0, .02, 1.04), (14, 0, 0), col=BEAM, b=0); K.tube([(.16, .08, 1.08), (.18, .06, 1.34), (.12, -.04, 1.42)], .012, col='char', n=4)          # lectern
    # what a night leaves behind: coffee, and boxes
    K.box(.84, 4.3, .84, (-8.28, -1.9, FL), col=BEAM, m='boards', b=0); K.box(.96, 4.44, .06, (-8.28, -1.9, FL + .84), col='#e6d6bd', b=0)
    for y in (-.45, .02): K.cyl(.17, .46, at=(-8.32, y, 1.02), col='silver', m='metal', n=12, b=0); K.lathe([(.18, 0), (.13, .09), (.03, .11), (.03, .16), (0, .17)], at=(-8.32, y, 1.48), col='graph', n=10); K.box(.05, .10, .04, (-8.12, y, 1.16), col='graph', b=0); K.box(.05, .05, .05, (-8.15, y, 1.34), col='tail', m='led', glow=1, b=0)
    for i in range(7): K.cyl(.045, .12, at=(-8.44 + .13 * (i % 3), -1.0 - .13 * (i // 3), 1.02), col='white', n=7, b=0, r2=.055)
    BOXES = '#c99f6b'
    for i in range(6): K.box(.56, .56, .075, (-8.30 + q.uniform(-.04, .04), -2.2 + q.uniform(-.04, .04), 1.02 + i * .08), (0, 0, q.uniform(-9, 9)), col=BOXES, b=0)
    K.box(.56, .56, .075, (-8.24, -3.1, 1.02), (0, 0, 8), col=BOXES, b=0); K.box(.56, .04, .56, (-8.52, -3.12, 1.06), (-18, 0, 98), col=BOXES, b=0); K.cyl(.23, .02, at=(-8.24, -3.1, 1.10), col='#e8b45c', n=12, b=0)       # one of them is open
    for i in range(9): K.box(.62, .62, .08, (-8.1 + q.uniform(-.05, .05), -5.1 + q.uniform(-.05, .05), FL + i * .085), (0, 0, q.uniform(-9, 9)), col=BOXES, b=0)


# ---------- light. What hangs from the ceiling is seen, and what warms the tables is not ----------
LX, LY, LT, LK = 3.3, -8.3, 8, 1.9                                                                                      # the one laptop, further down
ROWS, TABLES = (-4.3, -2.35, -.4, 1.55), ((-3.75, 6.9), (5.85, 7.4))
with hall(): K.spot('deep', LX, LY + 10, 1.5); K.spot('stage', -2.2, 3.0, 4.3); K.spot('middle', 1.2, .4, 2.2); K.spot('screen', -.6, 7.0, 3.46); K.spot('case', 7.9, 3.6, 2.2)
with hall():
    for y in ROWS:
        for x, w in TABLES:
            for i in (-1, 0, 1):
                u = x + i * w * .345; K.lathe([(0, -.17), (.12, -.11), (.165, 0), (.12, .11), (0, .17)], at=(u, y, 5.48), col='lamp', m='led', n=8, glow=1, smooth=90); K.box(.025, .025, .5, (u, y, 5.64), col='char', b=0)
                K.lamp(u, y, 5.40, r=8, p=1.0, size=.15); K.lamp(u, y - .25, 2.9, r=4.6, p=.62, halo=0)
    for x in (-7.6, -4.4, -1.0, 2.4, 6.5, 9.9): K.lamp(x, 6.5, 5.95, r=5.5, p=.75, halo=0)                                    # along the wall behind the stage
    for x in (-6.5, -1, 4.5, 9.5): K.lamp(x, -8.2, 5.9, r=8, p=1.0, halo=0, down=1)                                            # and out onto the court
    for x in (-4.9, 2.6): K.lamp(x, 3.4, 5.6, r=6, p=1.2, halo=0)                                                              # the stage
    for y in (-4.4, -.6, 3.2): K.lamp(X1 - 1.1, y, 4.7, r=5.5, p=.62, halo=0)                                                    # up the wall on the right
    for y in (-3.0, 2.6): K.lamp(X0 + .9, y, 4.6, r=5, p=.6, halo=0)

# ---------- people who build something. Nobody looks at the road, and nobody looks at the car: they have nine minutes ----------
COATS = ('#3f6f7a', '#8a4238', '#5d7a55', '#cdbfa6', '#46568a', '#b5654a', '#8d93a2', '#e0d3bb', '#74506e', '#35675e', '#ab5c6b', '#5c6f94')
HAIR, CUT, SKINS = ('brown', 'black', 'chestnut', 'blond', 'black', 'brown', 'red', 'grey'), ('short', 'bob', 'side', 'long', 'curls', 'bun', 'crop', 'tail', 'short'), ('light', 'tan', 'fair', 'brown', 'deep')
desk = lambda s, y=-.50, x=.14: (s * x, y, .81)
TYPES = dict(chest=(0, 13, 0), head=(0, 9, 0), hands=(desk(-1), desk(1)), grip=((.1, -1, -.1), (-.1, -1, -.1)))
THINKS = dict(chest=(-6, 17, 4), head=(8, 8, -8), hands=((-.04, -.30, 1.00), desk(1)), grip=((0, .1, 1), (-.4, -1, 0)))
RESTS = dict(pelvis=(0, -8, 0), chest=(0, -15, 0), head=(0, -8, 0), hands=((-.14, .22, 1.14), (.14, .22, 1.14)), grip=((.8, .2, .4), (-.8, .2, .4)), out=1.9)
SLEEPS = dict(hip=(0, .02, .475), pelvis=(0, 12, 0), chest=(0, 56, 0), head=(24, 22, 14), hands=((.16, -.62, .82), (-.12, -.66, .82)), grip=((.9, -.3, 0), (-.9, -.3, 0)), out=1.6)
LEFT = dict(chest=(22, 8, 0), head=(40, 2, 4), hands=(desk(-1), (.34, -.40, .95)), grip=(None, (.6, -1, .3)))                # to the one beside them, and back
RIGHT = dict(chest=(-22, 8, 0), head=(-40, 2, -4), hands=((-.34, -.40, .95), desk(1)), grip=((-.6, -1, .3), None))
CHEERS = dict(hip=(0, 0, .90), chest=(0, -6, 0), head=(0, -14, 0), hands=((-.34, -.08, 2.02), (.35, -.05, 1.99)), grip=((-.1, 0, 1), (.1, 0, 1)))
WINS = dict(chest=(-6, -3, 4), head=(0, -10, 0), hands=((-.30, -.12, 2.03), (.27, -.08, .86)), grip=((0, -.1, 1), None))
CLAPS = dict(chest=(0, 2, 0), head=(0, -6, 0), hands=((-.05, -.30, 1.22), (.05, -.30, 1.24)), grip=((.2, -.7, .7), (-.2, -.7, .7)), out=1.7)
JUMPS = dict(CHEERS, hip=(0, 0, 1.03), feet=((-.12, .06, .14, -10, 24), (.13, .12, .20, 12, 34)))
#        row, place: how they sit, how they get up (None: they stay), and what is special about them
FREE = {(0, 5), (1, 4), (2, 8), (3, 1), (3, 3), (3, 9), (1, 0)}                                                               # somebody is getting coffee
SIT = {(0, 1): LEFT, (0, 2): RIGHT, (0, 6): THINKS, (0, 8): RESTS, (1, 2): THINKS, (1, 6): LEFT, (1, 7): RIGHT, (1, 9): THINKS, (2, 1): SLEEPS, (2, 3): LEFT, (2, 4): RIGHT, (2, 6): RESTS, (3, 2): THINKS, (3, 6): LEFT, (3, 7): RIGHT}
STAY = {(2, 1), (0, 4), (1, 9), (3, 0), (2, 6), (0, 9), (1, 8), (3, 4)}                                                 # and not everybody notices, least of all with headphones on
GEAR = {(0, 0): dict(ears='#e6e0d6'), (0, 4): dict(hat=('beanie', '#b5523f')), (0, 7): dict(ears='#2f3a4a'), (0, 9): dict(hood=1, ears='#b5523f'), (1, 1): dict(hat=('beanie', '#5b7f86')), (1, 3): dict(ears='#d9d2c4'), (1, 8): dict(ears='#3a4660'), (2, 0): dict(ears='#d9d2c4'), (2, 5): dict(hat=('beanie', '#d9cbb0')), (2, 7): dict(ears='#8a4238'), (3, 5): dict(hat=('beanie', '#7b4a56'))}
SEATS = []
for r, y in enumerate(ROWS):
    for j, (x, w) in enumerate(TABLES):
        for i in range(5): u = x - w / 2 + (i + .5) * w / 5; SEATS.append((r, j * 5 + i, u, y, (.12 + .30 * i / 4) if j == 0 else (-.46 + .26 * i / 4)))          # the last number: how far the screen stands beside them, so that the road sees both
def look(r, n):
    k = r * 10 + n; top = ('sweater', 'jacket', 'sweater', 'shirt', 'sweater')[(k * 7 + r) % 5]
    return {**dict(top=top, col=COATS[(k * 5 + r * 3) % len(COATS)], hood=int(top == 'sweater' and k % 3 == 0), hair=CUT[(k * 4 + r) % len(CUT)], color=HAIR[(k * 3 + r) % len(HAIR)], skin=SKINS[(k * 2 + r) % 5], trousers=('#3b4254', '#4a4038', '#34495a', '#5a4a52')[k % 4], shoes=('#e6ddcf', '#3a2f33', '#8a4a3c')[k % 3]), **GEAR.get((r, n), {})}
def guest(x, y, turn, r, n, pose, up=False, **more): 
    with K.at(x, y, FL, turn): Guest(K, 'stand' if up else 'sit', **{**look(r, n), **pose, **more}).draw()
def seated(r, n, u, y, off): guest(u, y - .72, 180 - math.degrees(math.atan2(off, 1.5)) * .8, r, n, SIT.get((r, n), TYPES), table=SIT.get((r, n)) not in (RESTS, THINKS))
with hall():
    for x, w in TABLES:
        for y in ROWS:
            K.box(w, .82, .06, (x, y, .84), col='#c4935f', m='wood', b=0)
            for s in (-1, 0, 1): K.box(.07, .60, .72, (x + s * (w / 2 - .4), y, FL), col='#3f4350', b=0, top=(1, .55))
            K.box(w - .3, .32, .05, (x, y - .78, FL + .34), col='#a9774c', m='wood', b=0)
            for s in (-1, 0, 1): K.box(.06, .26, .34, (x + s * (w / 2 - .55), y - .78, FL), col='#3f4350', b=0)
    for one in SEATS:
        if one[:2] not in FREE and one[:2] in STAY: seated(*one)
    guest(-7.42, -.25, -84, 1, 0, dict(chest=(0, 8, 0), head=(-6, 14, 0), hands=((-.10, -.50, 1.08), (.16, -.44, .98)), grip=((0, -1, .1), (0, -1, .1))), up=True); guest(-7.30, -2.55, -120, 3, 1, dict(chest=(-10, 2, 0), head=(-30, 0, 0), hands=((-.12, -.30, 1.30), (.26, -.05, .84)), grip=((.3, -.6, .6), None)), up=True)
with K.part('sit', HX, HY, HZ, HT): [seated(*one) for one in SEATS if one[:2] not in FREE | STAY]
K.act('sit', 'keys', when='ring', keys=[dict(t=0, show=1), dict(t=8.6, show=1), dict(t=8.62, show=0)])
with K.part('stand', HX, HY, HZ, HT):
    for k, (r, n, u, y, off) in enumerate(one for one in SEATS if one[:2] not in FREE | STAY): guest(u, y - .60, 180 + (-14, 8, 0, 16, -6)[k % 5], r, n, (CHEERS, CLAPS, WINS, JUMPS, CLAPS, CLAPS, CHEERS)[k * 3 % 7], up=True)
K.act('stand', 'keys', when='ring', keys=[dict(t=0, show=0), dict(t=8.6, show=0), dict(t=8.62, show=1, at=(0, 0, -.4)), dict(t=8.85, show=1, at=(0, 0, .16)), dict(t=9.05, show=1, at=(0, 0, 0))])

# ---------- what they build it on ----------
SCREEN = ('#cfe6ff', '#ffe9c9', '#cdf3e4'); CODE = ('#3f78c8', '#e07a4a', '#2f9a86', '#8a6ad0')
faces = {}                                                                                                             # all small screens in one mesh for each color: flat pieces side by side, so that nothing flickers from far away
def face(M, w, h, tone, seed):
    """A screen with a few lines of code. M: where its middle is, x to the right and z up."""
    d = random.Random(seed); bands = 9; z = -h / 2
    def put(x0, x1, z0, z1, col): faces.setdefault(col, []).append([tuple(M @ Vector((a, 0, b))) for a, b in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))])
    for i in range(bands):
        z1 = z + h / bands
        if i % 2 == 0 or d.random() < .12: put(-w / 2, w / 2, z, z1, tone)
        else: a = -w / 2 + w * (.08 + .09 * d.randrange(3)); b = min(a + w * d.uniform(.22, .62), w * .45); put(-w / 2, a, z, z1, tone); put(a, b, z, z1, CODE[d.randrange(4)]); put(b, w / 2, z, z1, tone)
        z = z1
def laptop(x, y, turn, seed, tilt=15, k=1.12):
    with K.at(x, y, .90, turn, k=k):
        K.box(.54, .36, .028, (0, 0, 0), col='silver', b=0); K.box(.48, .17, .006, (0, .05, .028), col='graph', b=0)
        with K.at(0, .18, .028, rx=-tilt): K.box(.55, .022, .37, (0, .012, 0), col='#33343f', m='led', b=0); face(K.stack[-1] @ Matrix.Translation((0, -.012, .19)), .51, .325, SCREEN[seed % 3], seed)
with hall():
    for r, n, u, y, off in SEATS:
        laptop(u + off, y - .02 + .03 * math.sin(n * 2.1 + r), -math.degrees(math.atan2(off, 1.1)) * .55, r * 10 + n, tilt=10 + (n * 5 + r * 3) % 9); k = r * 10 + n
        if k % 3 == 0: K.cyl(.045, .12, at=(u + off + .42, y - .16, .90), col='white', n=7, b=0, r2=.055)
        if k % 5 == 1: K.box(.22, .30, .02, (u + off - .46, y - .1, .90), (0, 0, 14 - k), col=('#e8dcc4', '#7fa3ad')[k % 2], b=0)
    K.box(.56, .56, .075, (-1.9, -2.2, .90), (0, 0, 20), col=BOXES, b=0); K.box(.56, .56, .075, (6.9, -.25, .90), (0, 0, -12), col=BOXES, b=0)
for col, quads_ in faces.items(): K.mesh([p for one in quads_ for p in one], [tuple(range(i * 4, i * 4 + 4)) for i in range(len(quads_))], col=col, m='led', glow=.62, smooth=0, keep=True)

# ---------- the one laptop. The chair is empty, the bag is half packed ----------
with hall(), K.at(LX, LY, 0, LT):
    K.box(2.9, .92, .07, (.1, 0, .84), col='#c4935f', m='wood', b=.02, seg=1)
    for s in (-1, 1): [K.box(.08, .08, .74, (.1 + s * 1.28, e * .34, FL), col='#8a5a3c', b=0) for e in (-1, 1)]; K.box(.05, .62, .08, (.1 + s * 1.28, 0, .70), col='#8a5a3c', b=0)
    with K.at(-.05, -.04, .91, k=LK):
        K.box(.56, .38, .022, (0, 0, .004), col='silver', m='metal', b=.008, seg=1); K.box(.50, .19, .004, (0, .055, .026), col='#3a3b46', b=0); K.box(.17, .10, .003, (0, -.115, .026), col='#a9abb2', b=0)
        for i in range(4): K.mesh([p for j in range(10) for x in (-.236 + .0475 * j,) for y in (-.030 + i * .0455,) for p in ((x, y, .0312), (x + .040, y, .0312), (x + .040, y + .036, .0312), (x, y + .036, .0312))], [tuple(range(j * 4, j * 4 + 4)) for j in range(10)], col='#5f6170', b=0, smooth=0, keep=True)
        with K.at(0, .19, .024, rx=-14): K.box(.57, .020, .40, (0, .012, 0), col='#2c2d38', m='led', b=.008, seg=1); K.panel('try', .535, .352, (0, -.008, .204)); K.spot('laptop', 0, -.01, .204)
    with K.at(-1.62, -1.28, FL, -52, k=1.12):                                                                         # pushed back and turned away, and nobody sits on it, not even at the end
        M_ = 'mustard'; K.box(.46, .44, .05, (0, 0, .44), col=M_, m='wood', b=.02, seg=1)
        for s in (-1, 1): K.tube([(s * .21, .20, .44), (s * .23, .23, 0)], .022, col=M_, n=6, round=False); K.tube([(s * .23, -.24, 0), (s * .20, -.20, .44), (s * .20, -.24, .72), (s * .19, -.30, .98)], .022, col=M_, n=6)
        for z, h in ((.86, .15), (.66, .06)): K.mesh([(x, -.24 - .05 * (z - .6) / .3 - .05 * math.cos(x * 6.2) + e * .02, z + v) for e in (0, 1) for v in (0, h) for x in (-.21, -.10, 0, .10, .21)], [(i, i + 1, i + 6, i + 5) for i in range(4)] + [(i + 11, i + 10, i + 15, i + 16) for i in range(4)] + [(i + 5, i + 6, i + 16, i + 15) for i in range(4)] + [(i + 1, i, i + 10, i + 11) for i in range(4)], col=M_, m='wood', b=0)
    with K.at(1.13, .02, .91, 12):                                                                                       # the bag, with the papers already in it
        ring = lambda z, w, d, dy=0: [(w * math.copysign(abs(math.cos(a)) ** .7, math.cos(a)), dy + d * math.copysign(abs(math.sin(a)) ** .7, math.sin(a)), z) for a in np.linspace(0, math.tau, 13)[:-1]]
        L = [ring(0, .25, .15), ring(.06, .29, .18), ring(.34, .285, .175), ring(.52, .25, .15, .02), ring(.53, .21, .11, .02), ring(.36, .20, .10, .02)]; K.mesh([p for l in L for p in l], [(j * 12 + i, j * 12 + (i + 1) % 12, (j + 1) * 12 + (i + 1) % 12, (j + 1) * 12 + i) for j in range(5) for i in range(12)] + [tuple(range(12))[::-1], tuple(range(60, 72))], col='falu', m='cloth', b=0, smooth=60)
        K.box(.34, .06, .22, (0, -.19, .08), col='falu2', b=.02, seg=1); K.box(.42, .05, .30, (0, .20, .44), (-34, 0, 0), col='falu', m='cloth', b=.02, seg=1); K.tube([(-.15, .19, .40), (-.30, .30, .20), (-.26, .24, .02)], .024, col='falu2', n=5)
        K.box(.30, .02, .40, (-.03, .02, .30), (4, 6, 0), col='paper', b=0); K.box(.28, .02, .36, (.05, -.03, .30), (-3, -9, 5), col='#e8e2d4', b=0); K.tube([(.17, -.06, .5), (.25, -.18, .58), (.30, -.21, .36), (.24, -.24, .12), (.30, -.34, .0)], .010, col='white', n=4)                 # and the cord hanging out
    K.cyl(.058, .16, at=(-1.10, .12, .91), col='white', n=12, b=0, r2=.075); K.cyl(.072, .05, at=(-1.10, .12, .97), col='#b07a4a', n=12, b=0, r2=.076)
    K.box(.30, .40, .015, (-.86, -.12, .91), (0, 0, -16), col='paper', b=0); K.box(.30, .40, .015, (-.80, -.10, .925), (0, 0, 5), col='#efe8da', b=0); K.tube([(-.92, -.22, .95), (-.72, -.04, .95)], .012, col='#e07a4a', n=5)
    for i, (x, y) in enumerate(((-.55, -.95), (.30, -1.25), (.82, -.80), (-1.02, .85), (1.72, -.65))): K.rock(.075 + .012 * (i % 2), at=(x, y, FL + .05), k=(1, 1, .9), col='paper', n=9, b=0, seed=i + 2, m='plain')                                    # so many times already

# ---------- the trophy case: the same as in the market, two cups and an empty place ----------
CX, CY, CT, CK = 7.9, 4.5, -10, .8                                    # measures of the market's case (chapters/market.md, 7), a little smaller
def cup(x, s=1, col='#ffe39a'):
    with K.at(x, 0, 1.4, k=s): K.box(.5, .5, .16, col='walnut', b=0); K.lathe([(0, .16), (.17, .16), (.05, .3), (.05, .44), (.2, .56), (.29, .8), (.31, 1.08), (.27, 1.08), (.22, .75), (0, .62)], col=col, n=12, m='metal', glow=.35); [K.tube([(e * .29, 0, 1.0), (e * .47, 0, .95), (e * .43, 0, .74), (e * .24, 0, .66)], .04, col=col, n=5, glow=.35) for e in (-1, 1)]
def spot_(a): K.cyl(.13, .22, at=(a, 0, 3.02), col='lamp', m='led', n=9, b=0, glow=1)
with hall(), K.at(CX, CY, FL, CT, k=CK):
    K.box(6.6, 2.4, .35, col='concrete', b=0); K.box(7.0, 2.6, .30, (0, 0, 3.25), col=BEAM, m='boards', b=0); K.box(6.4, .06, 2.9, (0, 1.05, .35), col='#7d4f3a', m='boards', b=0); K.box(6.6, .05, .05, (0, -1.32, 3.30), col='lamp', m='led', b=0, glow=1)
    for a in (-3.1, 3.1): K.box(.12, .12, 2.9, (a, -1.0, .35), col='char', b=0)
    for a in (-2.06, 0, 2.06): K.box(1.5, .95, 1.05, (a, 0, .35), col='#e9dfcd', b=0); K.box(1.4, .02, .95, (a, -.49, .40), col='#3a3944', b=0)
    for a, w in ((-2.06, '15'), (0, '19')): words(w, .86, 0, (a, -.52, .87)); cup(a, (.95, 1.2)[a == 0]); spot_(a); K.lamp(a, -.5, 2.7, r=5, p=1.1)
    K.tube([(2.06 + .3 * math.cos(u), .3 * math.sin(u), 1.415) for u in np.linspace(0, 6.28, 13)[:-1]], .03, col='graph', closed=True, round=False, n=4)
with K.part('third', HX, HY, HZ, HT):
    with K.at(CX, CY, FL, CT, k=CK): cup(2.06, 1.45); spot_(2.06); words('22', .86, 0, (2.06, -.52, .87), glow=1); K.lamp(2.06, -.5, 2.7, r=9, p=1.6); K.lamp(2.06, -1.2, 1.9, r=5, p=1.2, halo=0)
K.act('third', 'keys', when='ring', keys=[dict(t=0, show=0, light=0), dict(t=8.5, show=0, light=0), dict(t=8.55, show=1, light=.4), dict(t=8.62, light=.1, show=1), dict(t=8.85, light=1.4, show=1), dict(t=9.4, light=1, show=1)])

# ---------- the one who presents last ----------
with K.part('last', HX, HY, HZ, HT): K.figure(-5.05, 5.0, 14, z=.98 + FL * .4, k=1.12, pose='points', kid=0, top='sweater', col=YELLOW, hood=1, hair='side', color='brown', skin='light', trousers='#3f5878', shoes='#efe9dd', sole='#c9bfae', mirror=True)
K.act('last', 'keys', when='ring', keys=[dict(t=0, show=0), dict(t=6.95, show=0), dict(t=7.0, show=1)])

K.act('static', 'keys', when='ring', keys=[dict(t=t, dark=d) for t, d in ((0, 0), (2.62, 0), (2.86, 1), (6.95, 1), (7.15, .62), (8.6, .62), (9.0, 0))])            # the moon goes too. What the lamps do is in src/world/look/power.js

# ---------- a rock on the left hides the hall: before the exit there is only one light ----------
for x, y, z, s, k_, c_, n_ in ((104.0, 36.5, 31.0, 4.4, (1, 1.2, 1.9), 'stone2', 3), (99.6, 33.0, 28.6, 4.4, (1.1, 1.2, 1.5), 'slate', 5), (105.6, 29.6, 28.8, 2.6, (1, 1.3, 1.2), 'slate', 8)): K.rock(s, at=(x, y, z), k=k_, col=c_, seed=n_); K.solid(x, y, s * 1.7, h=6, z=z)
# ---------- what grows here: a few pines on the rocks, firs that hide the hall from the town below ----------
# ---------- the roads turned down: three exits that stay a drawing, and one road that goes straight on ----------
GS, SIGN = 1174, '#2f7a4d'
gx, gy, gh, gt = road_at(GS, 0)
def way(x, z, a, k=1):
    with K.at(x, -.13, z, ry=a, k=k): K.box(.14, .05, .72, at=(0, 0, -.36), col='white', b=0, glow=.8); K.slab([(-.3, .2), (.3, .2), (0, .62)], .05, col='white', b=0, glow=.8)
def board(x, w, h, z=5.7): K.plate(w, h, .1, .16, at=(x, 0, z + h / 2), col='white', b=0, glow=.2); K.plate(w - .2, h - .2, .1, .12, at=(x, -.05, z + h / 2), col=SIGN, b=0, glow=.12)
with K.at(gx, gy, gh, rz=gt):
    for q in (-5.2, 5.2):
        z = float(ground(*road_at(GS, q)[:2])) - gh - .3
        for d in (.25, .8): K.box(.16, .16, 8.2 - z, at=(q, d, z), col='steel', b=0)
        for i in range(5): K.box(.1, .66, .1, at=(q, .52, z + 1.2 + i * 1.6), rot=(38 * (-1) ** i, 0, 0), col='steel', b=0)
    for z in (6.4, 8.0):
        for d in (.25, .8): K.box(13.8, .13, .13, at=(1.55, d, z), col='steel', b=0)
    for i in range(12): K.box(.09, .09, 1.85, at=(-5.0 + i * 1.18, .8, 6.3), rot=(0, 36 * (-1) ** i, 0), col='steel', b=0)
    board(-1.75, 4.6, 1.9); words('REDO', 1.2, 0, (-2.45, -.16, 6.66), space=1.04, glow=.9); way(.0, 6.62, 0, 1.25)
    board(4.75, 7.5, 3.1)
    for i, words_ in enumerate(('INVESTMENT BANKING', 'VENTURE CAPITAL', 'CYBERSECURITY')): words(words_, .66, 0, (1.35, -.16, 8.14 - i * .92), font='cond', align='LEFT', space=1.05, glow=.9); way(7.95, 8.1 - i * .92, 52, .86)
    K.lamp(-1.7, -2.6, 6.3, r=6, p=.7); K.lamp(4.7, -3.0, 6.8, r=8, p=.9)
for q in (-5.2, 5.2): x, y = road_at(GS, q)[:2]; K.solid(float(x), float(y), .5, 1.0, h=8, z=float(ground(x, y)))
pen = lambda pts, r: K.tube(pts, r, col='paper', n=4, round=False, glow=.6)      # a line, not a stick: thinner than a brush, so no strokes are laid on it
def turned_down(first, bend, length, climb, W=4.0, step=3.0):
    """A road that leaves to the right and goes on in the air: two edges and a dashed line in the middle. Its end is not drawn yet, and never will be."""
    x, y, h, t = road_at(1174.5, 3.4 + W / 2); a = math.radians(t + 90 - first); P, n = [], int(length / step)
    for i in range(n + 1):
        u = i / n; P.append((x, y, h + .12 + climb * u ** 1.6, a)); a -= math.radians(bend); x += step * math.cos(a); y += step * math.sin(a)
    e = lambda i, q: (P[i][0] + q * math.sin(P[i][3]), P[i][1] - q * math.cos(P[i][3]), P[i][2])
    for q, last in ((-W / 2, n - 1), (W / 2, n + 1)): pen([e(i, q) for i in range(last)], .075)
    for i in range(1, n - 1, 2): pen([e(i, 0), tuple((np.add(e(i, 0), np.multiply(np.subtract(e(i + 1, 0), e(i, 0)), .6))))], .06)
with K.part('turned', 0, 0, 0): turned_down(30, .8, 72, 19); turned_down(56, 1.4, 64, 16); turned_down(86, 2.2, 54, 11)
K.act('turned', 'keys', when=1060, keys=[{'t': 0, 'show': 0}, {'t': .2, 'show': 1}])                                                   # they end high above the first chapters, where nobody would understand them yet
for x, y, r, n, s in ((97, 24, 4, 4, 4), (124.5, 80, 4, 4, 6), (100, 88, 4, 3, 7)): K.scatter('pine', x, y, r, n, away=5.2, k=.8, seed=s)
K.scatter('bush', 116, 60, 5, 5, away=5, seed=11)
for i, x in list(enumerate(np.linspace(27, 60, 13)))[2:]: K.tree('spruce', x, 67.4 + .9 * math.sin(i * 2.3), .8 + .1 * (i % 3))
# ---------- what the car bumps into ----------
with hall():
    for x, y, w, d in ((X1 + .6, .5, 1.4, 15), ((X0 + X1) / 2, Y1 + .4, 24, .8), (X0 - .6, -5.6, 2.2, .8), (X0 - .6, -.2, 2.2, .8), (X0 - .6, 5.4, 2.2, .8), (LX, LY, 2.9, .9), (-1.4, 5.5, 13, 3.7), (CX, CY, 5.3, 2.0), (-8.2, -2.9, 1.0, 5.2), (LX - 1.45, LY - 1.48, .6, .6), *((x, y, 2, 4.5) for x, y, *_ in PARKED)): K.solid(x, y, w, d, h=2.5, z=0)
    for y in ROWS: [K.solid(x, y - .35, w, 1.5, h=1) for x, w in TABLES]
for x, y in ((BX, BY), (WX, WY)): K.solid(x, y, 1.6, h=12, z=float(ground(x, y)))
for side in (-3.45, 3.45):
    for s in np.arange(A0 + 5, A1 + 1, 2):
        with K.along(s, side, level=True): K.solid(0, 0, .3, 2.2, h=1.0)
K.save()
