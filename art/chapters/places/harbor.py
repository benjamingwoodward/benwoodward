"""Chapter I, what the six cities share: the map room with the globe on its roof, the signpost, the first stamp, Patagonia in miniature, an airplane, gulls, and the way down from home. The cities themselves are in cities/."""
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
import parts as P
import blocks, kit, bpy
class Quay(Place):
    def box(self, w, d, h, *a, **kw): kw['b'] = 0; return Place.box(self, w, d, h, *a, **kw)                    # sharp corners: at this distance nobody sees a bevel
    def cyl(self, r, h, *a, **kw): kw['b'] = 0; kw['n'] = min(kw.get('n', 16), 20); return Place.cyl(self, r, h, *a, **kw)
    def slab(self, o, d, at=(0, 0, 0), rot=(0, 0, 0), col='cream', b=0, seg=1, **kw): return Place.slab(self, o, d, at, rot, col, 0, 1, **kw)
    def text(self, words, size, d=.02, at=(0, 0, 0), rot=(90, 0, 0), col='char', font='bold', align='CENTER', b=0, space=1, **kw):
        """Letters with few corners: there are many of them here and all are seen from ten meters or more."""
        if font not in kit.LETTERS: kit.LETTERS[font] = bpy.data.fonts.load(os.path.join(kit.HERE, 'font', f'archivo-{font}.ttf'))
        cu = bpy.data.curves.new('t', 'FONT'); cu.body, cu.font, cu.size, cu.extrude, cu.align_x, cu.align_y = words, kit.LETTERS[font], size, 0, align, 'CENTER'; cu.fill_mode = 'FRONT'; cu.resolution_u, cu.space_character = 2, space; M = Matrix.Translation(at) @ Euler([math.radians(v) for v in rot]).to_matrix().to_4x4(); at = tuple(M @ Vector((0, 0, d / 2)))       # only the front, painted on
        o = bpy.data.objects.new('t', cu); kit.SCENE.collection.objects.link(o); kit.put(o, at, rot); return self.add(o, col, **{**kw, 'm': 'sign'})
K = Quay('harbor'); Q = random.Random(7)
QZ = 2.2                                        # the quay
def edge():
    """The wall of the point toward the bay, with a light edge."""
    K.box(24, .7, 3.4, at=(-100.6, 124.5, -1.2), col='stone2', b=0, sub=2); K.box(24, .9, .22, at=(-100.6, 124.45, 2.2), col='white', b=0)
    for i in range(5): P_bollard(-109 + i * 4.6, 124.6, 2.4)
def P_bollard(x, y, z): K.lathe([(0, 0), (.2, 0), (.14, .12), (.14, .36), (.24, .42), (.24, .52), (0, .56)], at=(x, y, z), col='char', n=10)

# ------------------------------------------------------------------ the map room is the upper floor, its lamp is a globe
LAND = dict(
    na=[(-166, 66), (-156, 71), (-128, 70), (-95, 72), (-82, 68), (-94, 59), (-80, 52), (-78, 61), (-64, 59), (-56, 52), (-66, 45), (-75, 38), (-81, 31), (-80, 25), (-84, 30), (-97, 27), (-97, 20), (-88, 21), (-83, 10), (-78, 8), (-85, 13), (-105, 20), (-113, 31), (-124, 40), (-124, 48), (-134, 58), (-152, 59), (-164, 54), (-158, 59)],
    green=[(-55, 60), (-43, 60), (-22, 70), (-20, 81), (-45, 82), (-70, 77), (-54, 70)], sa=[(-78, 7), (-62, 11), (-50, 1), (-35, -6), (-39, -17), (-48, -27), (-57, -37), (-65, -43), (-68, -54), (-74, -50), (-71, -30), (-70, -18), (-81, -6)],
    af=[(-17, 15), (-16, 28), (-6, 36), (10, 37), (20, 32), (32, 31), (43, 12), (51, 11), (40, -5), (40, -16), (33, -27), (26, -34), (18, -34), (12, -17), (9, 3), (-8, 5)],
    eu=[(-9, 37), (-9, 43), (-1, 44), (-4, 48), (8, 54), (11, 58), (5, 59), (13, 66), (26, 71), (41, 67), (60, 69), (80, 73), (105, 77), (140, 73), (178, 69), (178, 65), (162, 58), (156, 51), (143, 59), (135, 54), (140, 47), (129, 41), (127, 35), (121, 38), (122, 30), (117, 23), (108, 21), (109, 12), (103, 2), (98, 9), (91, 22), (80, 15), (77, 8), (73, 19), (66, 25), (57, 26), (50, 30), (59, 22), (45, 13), (35, 30), (36, 37), (27, 37), (28, 41), (23, 37), (19, 42), (12, 45), (18, 40), (15, 38), (9, 44), (0, 39)],
    uk=[(-5, 50), (1, 51), (1, 53), (-2, 58), (-6, 57), (-3, 54)], au=[(114, -22), (131, -12), (136, -12), (142, -11), (153, -27), (147, -38), (136, -35), (115, -34)], jp=[(131, 32), (141, 36), (142, 44), (136, 36)])
HOMES = [('LONDON', -.1, 51.5), ('FLORIDA', -81, 28), ('SHANGHAI', 121.5, 31.2), ('VANCOUVER', -123.1, 49.3), ('SANTIAGO', -70.7, -33.4), ('DRAPER', -111.9, 40.5), ('FINLAND', 25.7, 66.5)]
def office(cx=-113.6, cy=134.6):
    with K.at(cx, cy, QZ):
        K.box(5.0, 4.6, 3.0, col='butter', b=.03, seg=1, glow=.06); K.solid(0, 0, 5.2, 4.8)
        K.window(-1.1, .9, 1.5, 1.3, y=-2.31, lit=1, room='office')
        with K.at(1.35, -2.3, 0): P.door(K, 0, w=1.0, h=2.2, col='navy', glass=True)
        K.box(1.9, .9, .12, at=(1.35, -2.7, 2.5), col='char', b=.02); K.text('MAP ROOM', .44, .1, at=(-.75, -2.34, 2.62), col='char', font='wide', space=1.05)
        for k in range(11): K.box(.95, .34, .1, at=(2.98, 2.3 - k * .36, .25 + k * .27), col='char', b=0)                          # stair on the east side
        K.tube([(3.4, 2.3, 1.2), (3.4, -1.4, 4.05)], .035, col='char', n=5)
        W, D, H = 6.6, 5.8, 3.1; Z = 3.0
        with K.at(0, 0, Z):                                                                   # the upper floor hangs over on all sides
            K.box(W, D, .22, col='char', b=.02); K.box(W + .5, D + .5, .26, at=(0, 0, H), col='char', b=.03); K.box(W, .16, H, at=(0, D / 2 - .08, 0), col='white', b=0, glow=.07); K.box(.16, D, H, at=(-W / 2 + .08, 0, 0), col='white', b=0)
            K.box(.16, D * .46, H, at=(W / 2 - .08, D * .27, 0), col='white', b=0); K.box(.16, D, .5, at=(W / 2 - .08, 0, H - .5), col='white', b=0); K.box(.16, D, .6, at=(W / 2 - .08, 0, .1), col='white', b=0); K.box(W, .14, .42, at=(0, -D / 2 + .07, H - .42), col='white', b=0); K.box(W, .14, .5, at=(0, -D / 2 + .07, .2), col='white', b=0)
            for s in (1, -1): K.box(.2, .2, H, at=(s * (W / 2 - .1), -D / 2 + .1, 0), col='white', b=0)
            with K.part('worldmap', 0, D / 2 - .2, 2.88):                                      # unrolls from its rod
                mw, mh = 5.6, 2.45; K.cyl(.07, mw + .3, at=(0, -.03, 0), rot=(0, 90, 0), col='walnut', n=8, b=0, mid=True); K.box(mw, .03, mh, at=(0, 0, -mh), col='cream', b=0, glow=.08); K.cyl(.05, mw + .2, at=(0, -.03, -mh), rot=(0, 90, 0), col='walnut', n=8, b=0, mid=True)
                K.lamp(-1.4, -2.4, -.5, r=6, p=1.3); K.lamp(1.4, -2.4, -.5, r=6, p=1.3)
                m = lambda lo, la: (lo / 180 * mw * .49 * 1.0 + .02, (la - 12) / 180 * mw * .62 - mh / 2)
                for q in range(1, 20): K.box(.012, .008, mh - .06, at=(-mw / 2 + q * mw / 20, -.02, -mh + .03), col='sky', b=0)
                for q in range(1, 9): K.box(mw, .008, .012, at=(0, -.02, -q * mh / 9), col='sky', b=0)
                for p in LAND.values(): K.slab([m(*q) for q in p][::-1], .03, at=(0, -.03, 0), col='teal', b=0, glow=.07)
                pts = [m(lo, la) for _, lo, la in HOMES]
                for (n, _, _), (x, z) in zip(HOMES, pts): K.ball(.13, at=(x, -.14, z), col='red', glow=.4, n=2); K.tube([(x, -.03, z), (x, -.12, z)], .015, col='steel', n=4)
                for a, b in zip(pts, pts[1:]): K.tube([(a[0], -.1, a[1]), ((a[0] + b[0]) / 2, -.14, (a[1] + b[1]) / 2 - .1), (b[0], -.1, b[1])], .03, col='red', glow=.4, n=4)
            K.box(2.3, 1.1, .08, at=(-.7, .2, .95), col='oak', b=.02); [K.box(.09, .09, .75, at=(-.7 + sx, .2 + sy, .22), col='oak', b=0) for sx in (-1, 1) for sy in (-.42, .42)]
            K.plate(.9, .6, .02, r=.01, at=(-.9, .1, 1.05), rot=(90, 0, 12), col='paper', b=0); K.box(.5, .34, .1, at=(-.1, .3, 1.03), rot=(0, 0, -15), col='navy', b=.02)
            with K.at(-2.55, -1.75, .22):                                                       # the small globe on the floor
                K.cyl(.32, .08, col='walnut', n=14); K.cyl(.05, .7, at=(0, 0, .08), col='walnut', n=8, b=0); K.ball(.48, at=(0, 0, 1.25), col='#3f9fb0', n=3, glow=.14); K.tube([(.56 * math.cos(a), 0, 1.25 + .56 * math.sin(a)) for a in [math.radians(v) for v in range(-80, 91, 17)]], .03, col='gold', n=5)
            with K.at(-2.3, .1, .22): K.box(.6, .6, .5, col='walnut', b=.03); K.box(.6, .12, .7, at=(0, .26, .45), col='walnut', b=.03)
            for k in range(3): K.box(.75, .5, .26, at=(2.5 - .05 * k, 1.9, .22 + k * .27), rot=(0, 0, k * 7), col=['walnut', 'teal', 'earth'][k], b=.04, seg=1)
            for x in (-1.4, 1.1): K.tube([(x, 0, H), (x, 0, 2.45)], .015, col='char', n=4); K.cyl(.26, .16, at=(x, 0, 2.3), col='char', n=12, r2=.07, b=0)
            def lid(n, x, y, w, turn):                                                         # shutters: they lift like the sides of the containers
                h = H - 1.12
                with K.part(n, x, y, H - .42, turn):
                    K.box(w, .07, h, at=(0, 0, -h), col='falu', b=.01, seg=1); [K.box(w - .2, .04, .05, at=(0, -.05, -h + .14 + q * .24), col='falu2', b=0) for q in range(8)]
                K.act(n, 'keys', when='ring', wait=9, keys=[{'t': 0, 'rx': 0}, {'t': 1.1, 'rx': -100}])
            lid('shutter1', 0, -D / 2 - .03, W - .42, 0)
            with K.at(W / 2 + .03, -D * .23, .6, rz=90): K.box(D * .5, .07, H - 1.02, col='falu', b=0); [K.box(D * .5 - .2, .04, .05, at=(0, -.05, .14 + q * .24), col='falu2', b=0) for q in range(8)]
            K.act('worldmap', 'keys', when='ring', wait=9, keys=[{'t': 0, 'k': .02, 'light': 0}, {'t': 1.0, 'k': .02, 'light': 0}, {'t': 1.9, 'k': 1, 'light': 1}])
        G = Z + H + .26                                                                       # the globe that is the harbor light
        K.cyl(1.0, .3, at=(0, 0, G), col='char', n=20, b=.02); K.cyl(.16, .5, at=(0, 0, G + .3), col='gold', n=10, b=0)
        R = 1.35; zc = G + .75 + R
        K.tube([(1.6 * math.sin(a), 0, zc - 1.6 * math.cos(a)) for a in [math.radians(v) for v in range(0, 181, 15)]], .07, col='gold', n=6)
        with K.part('globe', 0, 0, zc):
            K.ball(R, col='candle', n=3, glow=.55)
            for p in LAND.values():                                                           # continents, a hair above the glass
                c = (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p)); s3 = lambda lo, la, r=R * 1.02: (r * math.cos(math.radians(la)) * math.cos(math.radians(lo)), r * math.cos(math.radians(la)) * math.sin(math.radians(lo)), r * math.sin(math.radians(la)))
                poly(p, s3)
            for a in range(-60, 61, 30): r = R * 1.008 * math.cos(math.radians(a)); K.tube([(r * math.cos(b), r * math.sin(b), R * 1.008 * math.sin(math.radians(a))) for b in [q / 24 * math.tau for q in range(24)]], .012, col='gold', n=4, closed=True, round=False)
            K.lamp(0, 0, 0, r=16, p=1.3, size=.2, halo=1.6)
        K.act('globe', 'spin', axis=(0, 0, 1), seconds=24)

def poly(p, s3, step=7):
    """A continent as a sheet on the ball: small squares of a grid whose middle lies inside the outline."""
    def inside(x, y):
        c = False
        for (a, b), (u, v) in zip(p, p[1:] + p[:1]):
            if (b > y) != (v > y) and x < (u - a) * (y - b) / (v - b) + a: c = not c
        return c
    V, F, no = [], [], {}
    def v(x, y):
        if (x, y) not in no: no[(x, y)] = len(V); V.append(s3(x, y))
        return no[(x, y)]
    lo = [q[0] for q in p]; la = [q[1] for q in p]
    for i in range(int(min(lo) // step), int(max(lo) // step) + 1):
        for j in range(int(min(la) // step), int(max(la) // step) + 1):
            if inside((i + .5) * step, (j + .5) * step): F.append((v(i * step, j * step), v((i + 1) * step, j * step), v((i + 1) * step, (j + 1) * step), v(i * step, (j + 1) * step)))
    if F: K.mesh(V, F, col='navy', keep=True, smooth=180)
edge(); office()

# ------------------------------------------------------------------ the signpost: six homes and how far they are. Its face looks at the car that comes down to the ring
def signpost(x=-72.6, y=112.4):                                                        # straight ahead where the road bends away: one drives toward it and passes it at a distance, and so does the camera when it climbs to the first view
    with K.on(x, y, rz=196, k=1.1):                                                                   # its face looks at the car that comes down
        K.cyl(.75, .22, at=(0, 0, -.06), col='stone', n=10, b=.06); K.cyl(.13, 5.7, col='white', n=9, r2=.1); K.ball(.17, at=(0, 0, 5.75), col='gold', n=2); K.solid(0, 0, .5)
        for i, (n, mi, s, yaw, c) in enumerate([('LONDON', '4,870', 1, 8, 'blue'), ('FLORIDA', '1,900', -1, 6, 'gold'), ('SHANGHAI', '6,420', 1, -6, 'red'), ('SANTIAGO', '5,750', -1, -6, 'orange'), ('VANCOUVER', '820', 1, -4, 'teal')]):
            z = 5.25 - i * .68; L_ = 3.95
            with K.at(0, 0, z, rz=yaw):
                K.slab([(-.2 * s, -.31), (s * (L_ - .3), -.3), (s * L_, 0), (s * (L_ - .3), .3), (-.2 * s, .3)][::s], .07, at=(0, -.16, 0), col=c, b=.01, seg=1, glow=.06)
                K.text(n, .52, .1, at=(s * 1.32, -.205, .005), col='white', font='cond', space=1.04); K.text(mi, .56, .1, at=(s * 2.95, -.205, 0), col='white', font='cond', space=1.1)
        with K.at(0, -.18, 1.75, ry=0): K.slab([(-.27, .75), (.27, .75), (.27, -.95), (0, -1.25), (-.27, -.95)], .07, col='blue', b=.01, seg=1); K.text('DRAPER 0', .46, .1, at=(0, -.045, -.1), rot=(90, 90, 0), col='white', font='cond')      # the sixth points at the ground
signpost()

# ------------------------------------------------------------------ boats
def rowboat(name, x, y, rz, col='white', by=2.5):                                              # by=0: moored fast, part of the quay
    with (K.part(name, x, y, .05, rz) if by else K.at(x, y, .05, rz)):
        V, F = [], []
        for yy, w, h in ((-1.6, .55, .52), (-.9, .78, .46), (0, .85, .44), (.9, .66, .5), (1.75, .04, .72)): V += [(-w, yy, h), (-w * .6, yy, -.15), (w * .6, yy, -.15), (w, yy, h)]
        for a in range(4): F += [(a * 4 + q, a * 4 + q + 1, a * 4 + q + 5, a * 4 + q + 4) for q in range(3)]
        F += [(0, 1, 2, 3)]; K.mesh(V, F, col=col, mods=[thicken(.05)]); [K.box(1.35, .26, .05, at=(0, q, .24), col='oak', b=0) for q in (-.8, .3)]; K.tube([(-.9, -.4, .5), (1.2, .7, .42)], .03, col='oak', n=4)
    if by: K.act(name, 'swing', axis=(0, 1, 0), by=by, seconds=4 + by * .4)

# the circle turns to blue ink and is the first stamp
with K.part('stamp', *road_at(98, 0)[:2], road_at(98, 0)[2] + .24, rz=0):
    for r0 in (3.75, 2.75): K.lathe([(r0, .045), (r0, .075), (r0 + .13, .075), (r0 + .13, .045)], col='blue', n=48, glow=.25)
    for words, a0, turn in (('SIX HOMES', 45, 1), ('2003 – 2018', 225, 1)):
        n = len(words); step = 15 if n < 8 else 10
        for q, ch in enumerate(words):
            if ch == ' ': continue
            a = a0 - 180 + (n - 1) / 2 * step - q * step + 0; b = math.radians(a); K.text(ch, .82 if n < 8 else .58, .02, at=(3.3 * math.cos(b), 3.3 * math.sin(b), .07), rot=(0, 0, a - 90), col='blue', font='wide', glow=.25)
K.act('stamp', 'keys', when='ring', keys=[{'t': 0, 'show': 1, 'k': 1}, {'t': .01, 'show': 1, 'k': 1}])
K.meta['acts'][-1]['keys'] = [{'t': 0, 'show': 0, 'k': 1.25}, {'t': .02, 'show': 1, 'k': 1.25}, {'t': .14, 'show': 1, 'k': 1}]

# ------------------------------------------------------------------ Patagonia in miniature: a week on foot, a relief at the foot of the big wall, where the car turns toward it
def tiny(x, y, h, col='spruce', z=.14): K.cyl(.035, h * .25, at=(x, y, z), col='bark', n=5, b=0); K.cyl(h * .27, h * .85, at=(x, y, z + h * .18), col=col, n=6, r2=.01, b=0)
def patagonia(S=117.5, SD=5.0):
    def pos(x, y, dz=0): a = road_at(S + x * .76, SD + y); return a[0], a[1], ground(a[0], a[1]) + dz          # x along the road, y up the wall (0 = 5 m beside the middle of the road)
    turn = lambda x: road_at(S + x * .76, 0)[3] + 90; top = road_at(S, 0)[2] + .95                            # height of the little wall the trail runs on
    def spire(x, y, wd, h, sd):
        q = random.Random(sd); n = 6; X, Y, z = pos(x, y); z -= 1.4; h += 1.4; jag = [q.uniform(.8, 1.18) for _ in range(n)]
        ring = lambda k, t0, t1: [(X + wd / 2 * k * math.cos(a) * j, Y + wd / 2 * k * math.sin(a) * j, z + h * q.uniform(t0, t1)) for a, j in zip([(i + .3) / n * math.tau for i in range(n)], jag)]
        base, mid, sh, tip = ring(1, 0, 0), ring(.66, .42, .5), ring(.42, .7, .78), ring(.12, .93, 1.06); band = lambda o: [(o + k, o + (k + 1) % n, o + n + (k + 1) % n, o + n + k) for k in range(n)]
        K.mesh(base + mid + sh + tip, band(0) + band(n) + band(2 * n) + [tuple(range(3 * n, 4 * n))], col='#8ea3bd' if sd % 2 else '#7690b0', smooth=0, glow=.05)
        q = random.Random(sd + 40); K.mesh([(X + (p[0] - X) * 1.07, Y + (p[1] - Y) * 1.07, p[2]) for p in mid] + [(X + (p[0] - X) * 1.14, Y + (p[1] - Y) * 1.14, p[2] - h * q.uniform(.02, .14)) for p in sh], band(0) + [tuple(range(n, 2 * n))], col='snow', smooth=0, glow=.07)
    for x, y, a, h, sd in ((-.8, .1, 1.8, 1.5, 9), (.7, .25, 2.1, 2.6, 1), (2.1, .35, 2.1, 3.7, 2), (3.7, .4, 2.0, 4.5, 3), (5.2, .3, 2.1, 3.6, 5), (6.7, .2, 2.1, 2.4, 7), (8.0, 0, 1.8, 1.4, 8)): spire(x, y, a, h, sd)
    for k in range(18):                                                                       # the wall toward the road
        x = -8 + k * .92; X, Y, _ = pos(x, -.95); K.box(1.02, 1.1, 1.5, at=(X, Y, top - 1.5), rot=(0, 0, turn(x)), col=('stone2', 'stone')[k % 2], b=0)
    for k in range(5): X, Y, _ = pos(-6.4 + k * 3.4, -.5); K.meta['solids'].append(dict(node='static', at=[round(X, 3), round(Y, 3), round(top - 1, 3)], ax=[round(math.cos(math.radians(turn(-6.4 + k * 3.4))), 4), round(math.sin(math.radians(turn(-6.4 + k * 3.4))), 4), 0], w=2.9, d=1.8, h=5))
    for c, x0, x1, h in (('sand', -8.2, -6.0, .15), ('hay', -6.0, -3.6, .4), ('moss', -3.6, 1.6, .75), ('moss', 5.0, 8.6, .5)):       # steppe, grass, green hills: one skin over the foot of the slope
        n = max(3, round((x1 - x0) / .8)); G = [[(*(q := pos(x0 + (x1 - x0) * k / n, y))[:2], max(q[2] + .12 + math.sin(math.pi * v) * h * (.65 + .35 * math.sin(k * 1.9 + x0)), top - .04)) for v, y in ((0, -.85), (.3, -.6), (.62, -.3), (1, .05))] for k in range(n + 1)]
        K.mesh([p for row in G for p in row], [(a * 4 + b, a * 4 + b + 1, a * 4 + b + 5, a * 4 + b + 4) for a in range(n) for b in range(3)], col=c, smooth=0)
    V = []                                                                                    # the glacier Ben walked on comes down between the towers to a small lake
    for k in range(7):
        y = .45 - k * .19; c = 3.2 + .3 * math.sin(k * .9); wd = 1.0 + .06 * k
        for j, dz in ((-1, .3), (-.35, .62), (.35, .56), (1, .3)): X, Y, z = pos(c + j * wd, y - .25); V.append((X, Y, max(z + dz, top + .12)))
    K.mesh(V, [(r * 4 + j, r * 4 + j + 1, r * 4 + j + 5, r * 4 + j + 4) for r in range(6) for j in range(3)], col='#8fd3e8', smooth=0, mods=[thicken(.1)], glow=.06)
    for q in range(1, 9):
        y = .45 - q * .14; X, Y, z = pos(3.2 + .3 * math.sin((.45 - y) / .19 * .9), y - .3); K.box(1.5, .06, .06, at=(X, Y, max(z + .62, top + .2)), rot=(0, 0, turn(3) + 8 * math.sin(q * 2.2)), col='white', b=0)
    for k in range(5): X, Y, _ = pos(1.9 + k * .7, -.92); K.box(.85, .8 - .12 * abs(k - 2), .05, at=(X, Y, top), rot=(0, 0, turn(1.9 + k * .7)), col='blue', b=0)
    for k in range(40): x = Q.uniform(-3.0, 1.2); y = Q.uniform(-.72, -.1); X, Y, z = pos(x, y); tiny(X, Y, Q.uniform(.45, .75), z=max(z + .55, top))
    flat = [(-7.6, -1.05), (-6.3, -1.1), (-5.0, -1.05), (-3.7, -1.12), (-2.4, -1.05), (-1.1, -1.12), (.3, -1.05), (1.2, -.8), (2.0, -.55), (2.6, -.3), (3.1, -.05)]
    trail = [(*pos(x, y)[:2], max(top + .02, pos(x, y - (.25 if k > 7 else 0))[2] + (.75 if k > 7 else .1))) for k, (x, y) in enumerate(flat)]
    for a, b in zip(trail, trail[1:]):
        for t in (0, .25, .5, .75): K.box(.2, .1, .05, at=tuple(a[c] + (b[c] - a[c]) * t for c in range(3)), rot=(0, 0, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))), col='white', b=0)
    for i in (1, 2, 3, 5, 6, 8):                                                               # six nights
        x, y = flat[i]; X, Y, _ = pos(x + .45, y + .32); z = trail[i][2]; u = .3
        with K.at(X, Y, z, turn(x)): K.mesh([(-u, -.25, 0), (u, -.25, 0), (u, .25, 0), (-u, .25, 0), (-u, 0, .4), (u, 0, .4)], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], col='orange'); K.lamp(0, -.3, .2, r=1.5, p=.3, size=.03, halo=.5)
    K.walks('walker', swing=0, k=.52, pose='walk', **{**blocks.YOU, 'pack': '#c8372c', 'hat': ('beanie', '#2f6b6a'), 'boots': 1, 'shoes': '#6b4430'})
    for end, by in (('_l', 24), ('_r', -24)): K.act('walker' + end, 'keys', when=100, until=126, keys=[dict(t=0, rx=0)] + [dict(t=round(.155 + .31 * i, 3), rx=by if i % 2 else -by) for i in range(22)] + [dict(t=7, rx=0)])
    K.act('walker', 'path', points=trail, seconds=7, loop=False, when=100, until=126)      # keeps pace with the car
    X, Y, _ = pos(-7.9, -1.55)
    with K.at(X, Y, top - .7, turn(-7.9) - 180): K.box(4.3, .1, .8, col='white', b=0); K.text('PATAGONIA, 2017', .56, .1, at=(0, -.1, .4), col='navy', font='cond')
patagonia()

# ------------------------------------------------------------------ an airplane, and gulls
with K.part('airplane', -6, 158, 22, 0):                                                      # nose toward +y, comes from behind over the car
    k = 1.0; K.lathe([(0, -5.2), (.35, -4.6), (.72, -2.6), (.85, 0), (.85, 2.6), (.62, 4.0), (.25, 4.75), (0, 4.9)], rot=(-90, 0, 0), col='white', n=16); K.box(.06, 8.6, .16, at=(.83, 0, -.05), col='blue', b=0); K.box(.06, 8.6, .16, at=(-.83, 0, -.05), col='blue', b=0)
    K.mesh([(-6.6, -.3, .5), (-6.6, .5, .5), (0, 1.5, .62), (6.6, .5, .5), (6.6, -.3, .5), (0, -.7, .62)], [(0, 1, 2, 5), (5, 2, 3, 4)], col='white', mods=[thicken(.16)]); K.mesh([(-2.3, -4.9, .3), (-2.3, -4.4, .3), (0, -3.7, .3), (2.3, -4.4, .3), (2.3, -4.9, .3), (0, -4.8, .3)], [(0, 1, 2, 5), (5, 2, 3, 4)], col='white', mods=[thicken(.1)]); K.slab([(-5.1, .3), (-3.4, .6), (-4.6, 2.3), (-5.3, 2.3)], .12, rot=(0, 0, 90), at=(0, 0, 0), col='blue', b=0)
    for s in (1, -1): K.cyl(.34, 1.7, at=(s * 2.4, 1.0, .5), rot=(90, 0, 0), col='blue', n=10, mid=True, r2=.3); K.cyl(1.0, .02, at=(s * 2.4, 1.95, .5), rot=(90, 0, 0), col='steel', n=16, mid=True, b=0)
    for q in range(7):
        for s in (1, -1): K.box(.05, .32, .24, at=(s * .8, -2.2 + q * .75, .3), col='glass', b=0)
K.act('airplane', 'keys', when=47, keys=[{'t': 0, 'show': 0}, {'t': .05, 'show': 1}, {'t': 9.4, 'show': 1}, {'t': 9.6, 'show': 0}])                                # nobody sees it hang in the air before or after
K.act('airplane', 'path', points=[(12, 170, 31), (-28, 163, 26), (-64, 166, 24), (-100, 160, 25), (-138, 142, 31), (-180, 112, 42), (-232, 74, 60)], seconds=10, loop=False, when=47)      # over the water, past the towers
with K.part('gulls', -122, 110, 9):
    for a, r, z in ((0, 9, 0), (70, 12, 2), (160, 8, 3), (215, 13, 1), (300, 10, 4)):
        x, y = r * math.cos(math.radians(a)), r * math.sin(math.radians(a))
        with K.at(x, y, z, rz=a): K.mesh([(-.75, -.1, .16), (-.35, .1, .24), (0, .16, 0), (.35, .1, .24), (.75, -.1, .16), (.35, -.12, .22), (0, -.3, .02), (-.35, -.12, .22)], [(0, 1, 7), (1, 2, 6, 7), (2, 3, 5, 6), (3, 4, 5)], col='white', mods=[thicken(.03)])
K.act('gulls', 'spin', axis=(0, 0, 1), seconds=30)

# ------------------------------------------------------------------ the way down from home: fence, mailbox, the jetty, one oak, the wooden car
for s in range(15, 31, 3):
    a, b = road_at(s, 4.6), road_at(s + 3, 4.6); za, zb = ground(*a[:2]), ground(*b[:2]); K.box(.13, .13, 1.15, at=(a[0], a[1], za - .1), col='driftwood', b=0)
    if s < 30 and s != 21:
        for q in (.45, .85): K.tube([(a[0], a[1], za + q), (b[0], b[1], zb + q)], .045, col='driftwood', n=4, round=False)
jx, jy, _, jt = road_at(20.5, 10.6)
with K.at(jx, jy, 0, jt + 90 + 180):                                                          # a jetty into the open sea, with a rowing boat
    for q in range(17): K.box(1.7, .5, .08, at=(0, -4.5 + q * .56, .95), col='driftwood', b=0)
    for q in range(5):
        for s in (1, -1): K.cyl(.11, 3.2, at=(s * .85, -4 + q * 2.1, -1.8), col='bark', n=6, b=0)
    p = K.point(2.1, 3.2)
rowboat('boat3', p[0], p[1], jt + 90, 'red', 0)
K.tree('oak', *road_at(27, 9.2)[:2], 1.1)
for s, d in ((26, 7.2), (30, 7.6)): K.tree('bush', *road_at(s, d)[:2], .8)
K.trees('birch', [(-50.8, 113.0), (-66.4, 109.6)], .85); K.scatter(['pine'], -103, 90, 7, 4, seed=8)
K.save()
