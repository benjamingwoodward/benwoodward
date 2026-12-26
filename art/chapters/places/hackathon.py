"""Chapter VIII, the billboard: 130 m of empty highway with one lit board at its end, the hall that goes dark except for one laptop, the bridge over the canyon, and the second board, with his name.

    python places/hackathon.py          writes build/hackathon.npz

In the frame of the hall (x to the right, y into the building, front at y = -6) the car stands at (-1, -14). Two views: the wide one from the parking lot, then one from just beside the car's hood, with the lone laptop in front, the big screen above it and the trophy case at the right.
What happens at the ring, in seconds after the car stands: 1.8 to 2.7 the lights go, row after row, toward the car. 6.0 one key. 6.1 to 6.8 the screens come back, 7.1 the stage, 8.7 the third trophy and everything else.
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
import parts as P
K = Place('hackathon'); q = random.Random(8)
HX, HY, HZ, HT = 94.5, 53.3, 29.46, 145
import kit, bpy
def words(text, size, d, at, col='white', font='bold', align='CENTER', space=1, **kw):
    """K.text with rounder thrift: small letters need fewer corners. `at` is the middle of the letters' height."""
    if font not in kit.LETTERS: kit.LETTERS[font] = bpy.data.fonts.load(os.path.join(kit.HERE, 'font', f'archivo-{font}.ttf'))
    cu = bpy.data.curves.new('t', 'FONT'); cu.body, cu.font, cu.size, cu.extrude, cu.align_x, cu.align_y, cu.resolution_u, cu.space_character = text, kit.LETTERS[font], size, d / 2, align, 'CENTER', 2 if size > .9 else 1, space
    o = bpy.data.objects.new('t', cu); kit.SCENE.collection.objects.link(o); kit.put(o, at, (90, 0, 0)); K.add(o, col, m='sign', **kw)
hall = lambda: K.at(HX, HY, HZ, HT)
GO, AGAIN = 1.8, 6.0                                                 # the first row fails, the key is pressed

def off(name, t, back, light=1, low=0):
    """Goes out at t with one flicker, comes back at `back`. low: light before the end when something shines weakly on the way."""
    K.act(name, 'keys', when='ring', keys=[dict(t=0, light=light, dark=0), dict(t=t, light=light, dark=0), dict(t=t + .05, light=.1, dark=.7), dict(t=t + .11, light=light * .7, dark=.2), dict(t=t + .17, light=0, dark=1), dict(t=back, light=0, dark=1), dict(t=back + .08, light=light * .6, dark=.5), dict(t=back + .25, light=light, dark=0)])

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
    words('JUSTBUILD', 2.15, .09, (0, -.50, lo + 3.05), col='black', font='bold'); words('AI AGENT HACKATHON', 1.02, .09, (0, -.50, lo + 1.35), col='black', font='bold')
    K.box(3.0, .12, .72, (0, -.16, lo - .98), col='black', b=0)                                                          # this way: left
    K.mesh([(-.9, -.24, lo - .62), (-.45, -.24, lo - .36), (-.45, -.24, lo - .52), (.9, -.24, lo - .52), (.9, -.24, lo - .72), (-.45, -.24, lo - .72), (-.45, -.24, lo - .88)], [(0, 6, 5, 4, 3, 2, 1)], col='lamp', glow=1, b=0)
    for x in (-4.6, 0, 4.6): K.lamp(x, -2.2, lo - .9, r=11, p=.9)
    with K.at(0, .27, 0, 180): words('You just passed it.', .95, .06, (0, -.06, lo + 3.75), col='white', font='med', glow=1)       # only for those on the loop
WX, WY = 43.5, 89.9
with K.part('winner', WX, WY, 0, rz=66):
    lo = 34.4; board(float(ground(WX, WY)) - 1.5, lo, 'black'); K.box(W + .12, .1, H + .12, (0, -.2, lo - .06), col='black', b=0)
    K.box(1.75, .12, .66, (-4.85, -.32, lo + 3.78), col='white', b=0, glow=1); words('REDO', .5, .08, (-4.85, -.44, lo + 4.11), col='black', font='bold')
    for i, w in enumerate(('AI Hackathon', 'winners')): words(w, 1.12, .07, (-5.72, -.32, lo + 2.3 - i * 1.3), col='white', font='med', align='LEFT', glow=1)
    K.box(2.7, .12, 3.3, (1.65, -.32, lo + .8), col='duck', b=0, glow=1)                                                # his portrait, only its shape
    o = [(-1.2, 0), (1.2, 0), (1.12, .55), (.85, .86), (.42, 1.02), (.3, 1.12), (.3, 1.32), (.5, 1.55), (.56, 1.95), (.6, 2.3), (.42, 2.62), (.05, 2.74), (-.35, 2.66), (-.58, 2.4), (-.56, 1.95), (-.48, 1.55), (-.28, 1.32), (-.28, 1.12), (-.42, 1.02), (-.85, .86), (-1.12, .55)]
    K.slab(o, .1, (1.65, -.44, lo + .82), col='black', b=0)
    K.box(2.7, .12, .72, (4.68, -.32, lo + 3.42), col='orange', b=0, glow=1); words('1st place', .62, .06, (4.68, -.44, lo + 3.78), col='black', font='bold')
    for i, (w, h, f_) in enumerate((('Benjamin', .66, 'bold'), ('Woodward', .66, 'bold'), ('Medbook', .56, 'med'))): words(w, h, .06, (3.32, -.32, lo + 2.55 - i * .86), col='white', font=f_, align='LEFT', glow=1)
    for x in (-4.8, 4.8): K.lamp(x, -1.7, lo - .7, r=8, p=.6)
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
K.slab(court + c, 1.6, (0, 0, 29.57), (-90, 0, 0), col='granite', b=0, mid=False, sub=1.1)
with hall():                                                            # parked cars, few at midnight, and the lamps of the lot
    def car(x, y, rz, col, van=0):
        with K.at(x, y, .02, rz):
            K.box(1.9, 4.4, .72, (0, 0, .32), col=col, b=.12, seg=1); K.box(1.68, 2.5 + van, .62 + van * .3, (0, .25 + van * .3, 1.0), col='glass', b=.16, seg=1)
            for x_ in (-.86, .86): [K.cyl(.34, .24, at=(x_, y_, .34), rot=(0, 90, 0), col='rubber', n=12, b=0, mid=True) for y_ in (-1.4, 1.4)]
    for x, y, rz, c_, v in ((-13.2, -22.2, 176, 'silver', 0), (-16.0, -21.0, 178, 'navy', .7), (-10.4, -25.4, 181, 'sage', 0), (10.6, -25.0, 180, 'falu', 0)): car(x, y, rz, c_, v)
    for i in range(7): K.box(.1, 4.6, .03, (-17.5 + i * 2.8, -23.2, .05), col='white', b=0)
with K.part('front', HX, HY, HZ, HT):                                      # everything that shines outside: lamps of the lot, letters on the roof
    for x, y, a in ((-11.5, -18.8, 0), (9.6, -19.2, 0)):
        K.box(.16, .16, 5.6, (x, y, 0), col='char', b=0)
        with K.at(x, y, 5.5, a): K.box(.16, 1.7, .1, (0, .7, 0), col='char', b=0); K.box(.34, .8, .06, (0, 1.2, -.05), col='lamp', b=0, glow=1); K.lamp(0, 1.2, -.3, r=10, p=.8)
    words('JUSTBUILD', 1.0, .14, (-.35, -10.24, 7.3), col='white', font='bold', glow=1, space=1.1)
    K.box(.16, 17.6, .42, (-11.03, -.8, 6.62), col='lamp', b=0, glow=.8)                                     # a bar of light along the side that arriving drivers see: it points into the hall
    for y in (-7.5, -2.5, 2.5): K.lamp(-11.8, y, 6.2, r=9, p=.7)

# ---------- the hall: a heavy lid of concrete on a room full of light, open to the road ----------
X0, X1, Y0, Y1, TOP = -9, 11.5, -6, 7.6, 6.5
with hall():
    K.box(X1 - X0 + 1, Y1 - Y0 + .6, 1.8, ((X0 + X1) / 2, (Y0 + Y1) / 2, -1.68), col='granite', b=0, sub=1.3)                        # floor
    K.mesh([(3.5, -8.6, -.06), (X1 + 1.35, -8.6, -.06), (X1 + 1.35, Y1 + .75, -.06), (3.5, Y1 + .75, -.06), (4.5, -7.6, -12), (X1 + .5, -7.6, -12), (X1 + .5, Y1 - .4, -12), (4.5, Y1 - .4, -12)], [(0, 1, 2, 3), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], col='stone2', m='stone', b=0)      # it stands on the rock of the canyon, not on air
    for i in range(2): K.box(X1 - X0 - 2 + i, .5, .06, ((X0 + X1) / 2, Y0 - .55 + i * .28, .02 + i * .05), col='granite', b=0)
    for x, s in ((X1, 1),):                                                                                # walls that lean outward toward the road, like pages of an open book
        K.mesh([(x, Y0 - 1.6, 0), (x + s * 1.3, Y0 - 1.6, 0), (x + s * 1.3, Y1 + .6, 0), (x, Y1 + .6, 0), (x, Y0 - 3.6, TOP), (x + s * .9, Y0 - 3.6, TOP), (x + s * .9, Y1 + .6, TOP), (x, Y1 + .6, TOP)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], col='concrete', b=0)
        for z in (1.6, 3.2, 4.8): K.box(.06, Y1 - Y0 + 2.4, .06, (x + s * (1.3 - z * .06), .2, z), col='stone2', b=0)          # the marks of the boards
    for y in (-5.6, -.2, 5.4):                                                                                      # toward the highway only three fins, with the light of the room between them
        K.mesh([(X0 - 1.3, y - .35, 0), (X0 + .5, y - .35, 0), (X0 + .5, y + .35, 0), (X0 - 1.3, y + .35, 0), (X0 - 2.0, y - .35, TOP), (X0 + .1, y - .35, TOP), (X0 + .1, y + .35, TOP), (X0 - 2.0, y + .35, TOP)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], col='concrete', b=0)
    K.box(X1 - X0 + 2.6, .6, TOP + .2, ((X0 + X1) / 2, Y1 + .4, 0), col='concrete', b=0, sub=1.3)                                    # back: no window toward the valley
    K.box(X1 - X0 + 4.4, Y1 - Y0 + 5.0, 1.55, ((X0 + X1) / 2, (Y0 + Y1) / 2 - 1.6, TOP), col='concrete', b=.04, seg=1)        # the lid
    K.box(X1 - X0 + 2.4, 9, .9, ((X0 + X1) / 2, 2.0, TOP + 1.5), col='stone', b=0)
    for x in np.arange(X0 + 2, X1, 2.9): K.box(.3, Y1 - Y0 + 3.4, .45, (x, .1 - 1.2, TOP - .45), col='stone', b=0)            # ribs under it
    # stage
    K.box(13, 3.7, .9, (-1.4, 5.5, .12), col='graph', b=.03, seg=1); [K.box(1.8, .35, .3 * (3 - i), (-6.6, 3.5 - i * .35, .12), col='graph', b=0) for i in range(3)]
    K.box(11.4, .22, 4.6, (-.6, 7.3, 1.55), col='black', b=.04, seg=1)
    K.box(.5, .4, 1.1, (-5.6, 4.6, 1.02), col='char', b=.03, seg=1)                                                       # lectern
    # what a night leaves behind
    for i in range(9): K.box(.62, .62, .08, (-8.0 + q.uniform(-.05, .05), -4.9 + q.uniform(-.05, .05), .9 + i * .085), (0, 0, q.uniform(-9, 9)), col='#c99f6b', b=0)
    K.box(1.2, .9, .78, (-8.0, -4.9, .12), col='white', b=0)

# ---------- people who build something ----------
COATS = ['teal', 'mustard', 'falu', 'silver', 'blue', 'cream', 'sage', 'terracotta', 'duck', 'slate']
def someone(x, y, z, col, up=0, arms=0, skin='rose', turn=0):
    with K.at(x, y, z, turn):
        if up: K.box(.32, .2, .84, col='graph', b=0); K.box(.44, .25, .62, (0, 0, .82), col=col, b=0); K.ball(.135, at=(0, 0, 1.62), col=skin, n=1); K.ball(.145, at=(0, -.03, 1.67), k=(1, 1, .8), col='walnut', n=1)
        else: K.box(.44, .27, .62, (0, 0, .48), (8, 0, 0), col=col, b=0); K.ball(.135, at=(0, .05, 1.28), col=skin, n=1); K.ball(.145, at=(0, .02, 1.33), k=(1, 1, .8), col='walnut', n=1); K.box(.46, .44, .07, (0, 0, .42), col='char', b=0); K.box(.44, .05, .4, (0, -.24, .55), col='char', b=0)
        for s in ((-1, 1) if arms else ()): K.tube([(s * .23, 0, 1.36), (s * .36, .08, 1.66), (s * .3, .1, 2.0)], .055, col=col, n=5, round=False)
# the clock on the big screen, later MedBook on the same one
with K.part('clock', HX, HY, HZ, HT):
    K.box(10.9, .06, 4.2, (-.6, 7.16, 1.75), col='black', b=0)
    K.counter('time', 9.6, 3.3, (-.6, 7.10, 3.85)); K.lamp(-.6, 6.4, 3.2, r=9, p=.8)
K.act('time', 'count', when='ring', start=9, end=8, seconds=2.6, clock=True)
K.act('clock', 'keys', when='ring', keys=[dict(t=0, show=1, light=1, dark=0), dict(t=2.45, show=1, light=1, dark=0), dict(t=2.5, light=0, dark=1, show=0), dict(t=9, show=0, light=0, dark=1)])
with K.part('medbook', HX, HY, HZ, HT):
    K.box(10.9, .06, 4.2, (-.6, 7.16, 1.75), col='white', b=0, glow=1)
    with K.at(-.6, 7.08, 1.75):
        words('MedBook', .82, .05, (-5.05, 0, 3.12), col='black', font='bold', align='LEFT')
        for i, h in enumerate((.3, .7, 1.2, .8, 1.6, 1.0, .5, 1.3, .9, .4, .2)): K.box(.2, .06, h, (-4.95 + i * .32, 0, 1.45 - h / 2), col='navy', b=0)              # the call
        for i in range(5):
            K.box(.7, .05, .12, (.05 + i * 1.05, 0, 3.5), col='slate', b=0)
            for j in range(3):
                if (i, j) != (3, 1): K.box(.9, .06, .84, (.05 + i * 1.05, 0, .38 + j * .98), col='silver' if q.random() < .6 else 'slate', b=0)
    K.lamp(-.6, 5.6, 3.4, r=12, p=1.2)
    with K.at(-1.55, 5.0, 1.02, k=1.35): someone(0, 0, 0, 'black', up=1, turn=180, skin='walnut')                  # he presents last
K.act('medbook', 'keys', when='ring', keys=[dict(t=0, show=0, light=0, dark=1), dict(t=6.95, show=0, light=0, dark=1), dict(t=7.05, show=1, light=.5, dark=.6), dict(t=7.4, show=1, light=1, dark=0)])
with K.part('booked', HX, HY, HZ, HT):
    with K.at(-.6 + .05 + 3 * 1.05, 7.0, 1.75 + .38 + .98 + .42): K.box(1.1, .12, 1.02, (0, 0, -.51), col='black', b=0); K.tube([(-.28, -.1, 0), (-.07, -.1, -.24), (.32, -.1, .28)], .075, col='white', n=6, round=False, glow=1); K.lamp(0, -.4, 0, r=5, p=.7)
K.act('booked', 'keys', when='ring', keys=[dict(t=0, show=0, light=0, k=.2), dict(t=7.9, show=0, light=0, k=.2), dict(t=7.95, show=1, light=1, k=.3), dict(t=8.15, k=1.18, light=1, show=1), dict(t=8.35, k=1, light=1, show=1)])


def laptop(x, y, z, k=1, tilt=16, glow=1, screen='lamp'):
    with K.at(x, y, z, k=k): K.box(.56, .38, .035, col='silver', b=0); 
    with K.at(x, y + .19 * k, z + .03, rx=-tilt, k=k): K.box(.6, .035, .42, col='char', b=0); K.box(.53, .03, .35, (0, -.025, .035), col=screen, b=0, glow=glow)
def table(x, y, w):
    K.box(w, .78, .06, (x, y, .84), col='pine', b=0)
    for s in (-1, 1): K.box(.07, .62, .74, (x + s * (w / 2 - .25), y, .12), col='char', b=0)
SEATS = []
for r, y in enumerate((-4.3, -2.35, -.4, 1.55)):
    with K.part(f'row{r}', HX, HY, HZ, HT):
        for x, w in ((-3.75, 6.9), (5.85, 7.4)):
            table(x, y, w); n = int(w / 1.38)
            for i in range(n):
                u = x - w / 2 + (i + .5) * w / n; laptop(u + q.uniform(-.06, .06), y + .05, .9, k=1.12, tilt=q.uniform(8, 20)); SEATS.append((r, u - .38, y - .78, q.random()))
                if q.random() < .4: K.cyl(.05, .13, at=(u + .5, y - .1, .9), col='white', n=8, b=0)
            K.lamp(x, y - .2, 1.45, r=5, p=.7)
    off(f'row{r}', GO + (3 - r) * .2, AGAIN + .1 + r * .16)
with K.part('sit', HX, HY, HZ, HT): [someone(x, y, .12, q.choice(COATS)) for r, x, y, v in SEATS if v > .12]
K.act('sit', 'keys', when='ring', keys=[dict(t=0, dark=0, show=1), dict(t=2.1, dark=0, show=1), dict(t=2.6, dark=1, show=1), dict(t=6.3, dark=1, show=1), dict(t=6.8, dark=.75, show=1), dict(t=8.55, dark=.5, show=1), dict(t=8.62, dark=.5, show=0)])
with K.part('stand', HX, HY, HZ, HT): [someone(x, y - .1, .12, q.choice(COATS), up=1, arms=v > .62) for r, x, y, v in SEATS if v > .12]
K.act('stand', 'keys', when='ring', keys=[dict(t=0, show=0, dark=.6), dict(t=8.6, show=0, dark=.6), dict(t=8.62, show=1, dark=.5, at=(0, 0, -.4)), dict(t=8.85, show=1, dark=.1, at=(0, 0, .16)), dict(t=9.05, show=1, dark=0, at=(0, 0, 0))])

# ---------- the one laptop. The chair is empty, the bag is half packed ----------
LX, LY, LT, LK = 3.3, -8.3, 8, 2.0
with K.part('laptop', HX, HY, HZ, HT):
    with K.at(LX, LY, 0, LT):
        table(.1, 0, 2.9); laptop(-.05, 0, .9, k=LK, tilt=14)
        with K.at(-1.5, -1.25, .02, -52, k=1.15): K.box(.52, .52, .08, (0, 0, .44), col='mustard', b=0); K.box(.52, .07, .56, (0, -.27, .54), col='mustard', b=0); [K.box(.06, .06, .44, (a * .21, b * .21, 0), col='oak', b=0) for a in (-1, 1) for b in (-1, 1)]       # pushed back, empty
        K.box(.56, .36, .56, (1.12, .02, .9), (0, 0, 12), col='falu', b=.07, seg=1); K.box(.48, .12, .2, (1.12, -.16, 1.43), (40, 0, 12), col='red', b=.02, seg=1); K.tube([(.96, -.2, 1.28), (.86, -.44, 1.05), (.98, -.4, .92)], .04, col='red', n=5); K.box(.4, .28, .03, (1.05, -.04, 1.40), (24, 0, 30), col='white', b=0)       # his bag, the papers already in it
        K.cyl(.07, .19, at=(-1.05, .1, .9), col='white', n=10, b=0)
        K.lamp(-.05, -.55, 1.45, r=9, p=1.3); K.lamp(-.05, -.75, 1.1, r=4, p=1); K.lamp(-1.0, -1.0, .8, r=4, p=.7)                       # its light on table, ground and chair
with K.part('button', HX, HY, HZ, HT):
    with K.at(LX, LY, 0, LT):
        with K.at(-.05, .19 * LK, .93, rx=-14, k=LK): [words(w, .155, .2, (0, .045, .285 - i * .135), col='black', font='bold') for i, w in enumerate(('Try', 'again.'))]
K.act('button', 'keys', when='ring', keys=[dict(t=0, show=0), dict(t=3.2, show=0), dict(t=3.25, show=1, k=1), dict(t=5.9, show=1, k=1), dict(t=6.2, show=1), dict(t=6.3, show=0)])
K.act('laptop', 'keys', when='ring', keys=[dict(t=0, light=.8, dark=0), dict(t=2.6, light=.8, dark=0), dict(t=3.2, light=1), dict(t=5.95, light=1), dict(t=6.05, light=.55), dict(t=6.15, light=1.4), dict(t=7.2, light=.85), dict(t=9, light=.85, dark=0)])

# ---------- the trophy case: the same as in the market, two cups and an empty place ----------
CX, CY, CT, CK = 7.9, 4.5, -10, .8                                    # measures of the market's case (chapters/market.md, 7), a little smaller
def cup(x, s=1, col='#ffe39a'):
    with K.at(x, 0, 1.4, k=s): K.box(.5, .5, .16, col='walnut', b=0); K.lathe([(0, .16), (.17, .16), (.05, .3), (.05, .44), (.2, .56), (.29, .8), (.31, 1.08), (.27, 1.08), (.22, .75), (0, .62)], col=col, n=14, m='metal', glow=.35); [K.tube([(e * .29, 0, 1.0), (e * .47, 0, .95), (e * .43, 0, .74), (e * .24, 0, .66)], .04, col=col, n=6, glow=.35) for e in (-1, 1)]
with hall():
    with K.at(CX, CY, .12, CT, k=CK):
        K.box(6.6, 2.4, .35, col='concrete', b=0); K.box(7.0, 2.6, .34, (0, 0, 3.25), col='concrete', b=0); K.box(6.4, .06, 2.9, (0, 1.05, .35), col='walnut', b=0)
        for a in (-3.1, 3.1): K.box(.12, .12, 2.9, (a, -1.0, .35), col='char', b=0)
        for a in (-2.06, 0, 2.06): K.box(1.5, .95, 1.05, (a, 0, .35), col='white', b=0); K.box(1.4, .02, .95, (a, -.49, .40), col='char', b=0)
        for a, w in ((-2.06, '15'), (0, '19')): words(w, .86, .1, (a, -.56, .87), col='white', font='bold')
        K.tube([(2.06 + .3 * math.cos(u), .3 * math.sin(u), 1.415) for u in np.linspace(0, 6.28, 17)[:-1]], .03, col='graph', closed=True, n=4)
with K.part('third', HX, HY, HZ, HT):
    with K.at(CX, CY, .12, CT, k=CK): cup(2.06, 1.45); K.cyl(.13, .22, at=(2.06, 0, 3.02), col='lamp', n=10, b=0, glow=1); words('22', .86, .1, (2.06, -.56, .87), col='white', font='bold', glow=1); K.lamp(2.06, -.5, 2.7, r=9, p=1.6); K.lamp(2.06, -1.2, 1.9, r=5, p=1.2)
K.act('third', 'keys', when='ring', keys=[dict(t=0, show=0, light=0), dict(t=8.5, show=0, light=0), dict(t=8.55, show=1, light=.4), dict(t=8.62, light=.1, show=1), dict(t=8.85, light=1.4, show=1), dict(t=9.4, light=1, show=1)])

# ---------- light under the lid, letters on its edge ----------
with K.part('ceiling', HX, HY, HZ, HT):
    for x in np.arange(X0 + .55, X1, 2.9): [K.box(2.0, 1.15, .08, (x + .9, y, TOP - .12), col='lamp', b=0, glow=1) for y in (-5.2, -2.2, .8)]; [K.lamp(x + .9, y, TOP - .9, r=9, p=.6) for y in (-4.6, 1.2)]
    K.box(X1 - X0 - .6, .1, .1, ((X0 + X1) / 2, Y0 - 3.7, TOP + .02), col='lamp', b=0, glow=1)
    # in the same part: the case with the two cups
    with K.at(CX, CY, .12, CT, k=CK):
        for a in (-2.06, 0): cup(a, (.95, 1.2)[a == 0]); K.cyl(.13, .22, at=(a, 0, 3.02), col='lamp', n=10, b=0, glow=1); K.lamp(a, -.5, 2.7, r=5, p=.9)
off('ceiling', 2.6, 8.6); off('front', 2.7, 8.75); off('static', 2.7, 8.55)

# ---------- a rock on the left hides the hall: before the exit there is only one light ----------
for x, y, z, s, k_, c_, n_ in ((104.0, 36.5, 31.0, 4.4, (1, 1.2, 1.9), 'stone2', 3), (99.6, 33.0, 28.6, 4.4, (1.1, 1.2, 1.5), 'slate', 5), (105.6, 29.6, 28.8, 2.6, (1, 1.3, 1.2), 'slate', 8)): K.rock(s, at=(x, y, z), k=k_, col=c_, seed=n_); K.solid(x, y, s * 1.7, h=6, z=z)
# ---------- what grows here: a few pines on the rocks, firs that hide the hall from the town below ----------
# ---------- the roads he turned down: three exits that stay a drawing, and one road that goes straight on ----------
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
    board(-1.75, 4.6, 1.9); K.text('REDO', 1.2, .05, (-2.45, -.13, 6.66), col='white', font='bold', space=1.04, glow=.9); way(.0, 6.62, 0, 1.25)
    board(4.75, 7.5, 3.1)
    for i, words_ in enumerate(('INVESTMENT BANKING', 'VENTURE CAPITAL', 'CYBERSECURITY')): K.text(words_, .66, .05, (1.35, -.13, 8.14 - i * .92), col='white', font='cond', align='LEFT', space=1.05, glow=.9); way(7.95, 8.1 - i * .92, 52, .86)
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
    for x, y, w, d in ((X1 + .6, .5, 1.4, 15), ((X0 + X1) / 2, Y1 + .4, 24, .8), (X0 - .6, -5.6, 2.2, .8), (X0 - .6, -.2, 2.2, .8), (X0 - .6, 5.4, 2.2, .8), (LX, LY, 2.9, .9), (-1.4, 5.5, 13, 3.7), (CX, CY, 5.3, 2.0), (-8, -4.9, 1.2, .9), (-13.2, -22.2, 2, 4.5), (-16, -21, 2, 4.5), (-10.4, -25.4, 2, 4.5), (10.6, -25, 2, 4.5)): K.solid(x, y, w, d, h=2.5, z=0)
    for y in (-4.3, -2.35, -.4, 1.55): K.solid(-3.75, y, 6.9, .8, h=1); K.solid(5.85, y, 7.4, .8, h=1)
for x, y in ((BX, BY), (WX, WY)): K.solid(x, y, 1.6, h=12, z=float(ground(x, y)))
for side in (-3.45, 3.45):
    for s in np.arange(A0 + 5, A1 + 1, 2):
        with K.along(s, side, level=True): K.solid(0, 0, .3, 2.2, h=1.0)
K.save()
