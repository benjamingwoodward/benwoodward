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
def study(W, D, H):
    """The room behind the shutter: the wall with the map, a desk under two lamps, a globe that turns, what one needs for a journey, and what one brings back from it. Its front is open to the south, there one looks in."""
    wood, B2 = '#d3a672', D / 2 - .16
    K.box(W - .34, .05, H - .3, at=(0, B2 - .03, .22), col=wood, m='boards', b=0); K.box(.05, D - .4, H - .3, at=(-W / 2 + .19, 0, .22), col='#c8996a', m='boards', b=0); K.box(.05, D - .4, H - .3, at=(W / 2 - .19, 0, .22), col='#c8996a', m='boards', b=0); K.box(W - .34, D - .3, .05, at=(0, 0, H - .06), col='#b98a5c', m='boards', b=0)
    K.cyl(1.7, .035, at=(.2, -.5, .22), col='#8a5a48', n=20, m='cloth'); K.cyl(1.45, .045, at=(.2, -.5, .22), col='#d9c39a', n=20, m='cloth'); K.cyl(1.25, .055, at=(.2, -.5, .22), col='#4f7f7c', n=20, m='cloth')
    mw, mh, top = 5.5, 2.36, 2.80; y0 = B2 - .16
    K.cyl(.07, mw + .3, at=(0, y0 - .03, top), rot=(0, 90, 0), col='walnut', n=8, b=0, mid=True); [K.ball(.11, at=(u * (mw / 2 + .17), y0 - .03, top), col='gold', n=2) for u in (-1, 1)]
    m = lambda lo, la: (lo / 180 * mw * .49 + .02, (la - 12) / 180 * mw * .62 - mh / 2)
    with K.part('worldmap', 0, y0, top):                              # unrolls from its rod: the engine makes it taller, see maproom.js
        K.box(mw, .03, mh, at=(0, 0, -mh), col='#efe2c0', b=0, glow=.05); K.box(mw - .16, .012, mh - .16, at=(0, -.018, -mh + .08), col='#bcd6d2', b=0, glow=.05); K.cyl(.05, mw + .2, at=(0, -.03, -mh), rot=(0, 90, 0), col='walnut', n=8, b=0, mid=True)
        for q in range(1, 18): K.box(.010, .008, mh - .16, at=(-mw / 2 + .08 + q * (mw - .16) / 18, -.026, -mh + .08), col='#9cc0be', b=0)
        for q in range(1, 8): K.box(mw - .16, .008, .010, at=(0, -.026, -mh + .08 + q * (mh - .16) / 8), col='#9cc0be', b=0)
        for n, p in LAND.items(): K.slab([m(*q) for q in p][::-1], .03, at=(0, -.035, 0), col=dict(na='#d9a14e', sa='#c98149', af='#cfa35c', eu='#b99a52', green='#e6dfcb', uk='#c98149', au='#c7774c', jp='#cf8f5a').get(n, '#d2a35a'), b=0, glow=.05)
    pts = [m(lo, la) for _, lo, la in HOMES]
    with K.part('pins', 0, y0, top):                                  # a pin, then the thread to the next one, in the order of the years: as much of it is there as the engine says
        for i, (x, z) in enumerate(pts):
            K.tube([(x, -.03, z), (x, -.13, z)], .014, col='#d8d2c4', n=4, round=False); K.ball(.085 if i < 6 else .10, at=(x, -.17, z), col='#d8402f', glow=.35, n=2); K.spot(f'pin{i}', x, -.2, z)
            if i < 6: a, b = pts[i], pts[i + 1]; P_ = [(a[0] + (b[0] - a[0]) * t, -.14 - .05 * math.sin(math.pi * t), a[1] + (b[1] - a[1]) * t - .11 * math.sin(math.pi * t)) for t in (k / 8 for k in range(9))]; K.tube(P_, .016, col='#d8402f', glow=.35, n=4, round=False)
    K.act('worldmap', 'free', reach=70); K.act('pins', 'free', reach=70)
    with K.part('names', 0, y0, top):
        for (n, _, _), (x, z), (dx, dz) in zip(HOMES, pts, ((.02, -.27), (.44, -.05), (-.04, -.29), (-.24, .23), (.50, -.02), (-.42, -.13), (.38, .13))):
            w = .108 * len(n) + .09; K.box(w, .02, .22, at=(x + dx, -.085, z + dz - .11), col='#f6efdc', b=0); K.text(n.title(), .165, .01, at=(x + dx, -.10, z + dz), col='#22303c', font='bold')
    K.act('names', 'free', reach=70)
    for x in (-1.35, 1.35): K.tube([(x, .55, H - .06), (x, .55, 2.62)], .012, col='gold', n=4); K.lathe([(.05, .20), (.10, .16), (.27, 0), (.25, 0)], at=(x, .55, 2.42), col='#2f6b6a', n=14)
    for x in (-1.35, 1.35): K.ball(.08, at=(x, .55, 2.42), col='lamp', n=2, glow=.8); K.lamp(x, .55, 2.34, r=8, p=2.6, size=.12, halo=.8)      # they are always on: whoever sees the light in the cracks of the shutters may wonder
    K.lamp(0, 1.55, 2.25, r=6, p=2.2, size=.02, halo=0); K.lamp(0, -1.6, 2.5, r=5, p=1.2, size=.02, halo=0)
    # the desk stands to one side, so that the map stays free
    with K.at(-2.38, .95, .22, 86):
        K.box(2.1, .95, .07, at=(0, 0, .74), col='#c2915f', b=.01); [K.box(.42, .8, .72, at=(u * .78, 0, 0), col='#9c6b42', b=0) for u in (-1, 1)]; [K.box(.30, .02, .04, at=(u * .78, -.42, .16 + q * .22), col='gold', b=0) for u in (-1, 1) for q in range(3)]
        for u in (-1, 1): K.box(.40, .52, .035, at=(u * .20 - .25, -.02, .82), rot=(0, -u * 7, 0), col='#f4ecd6', b=0)
        K.tube([(-.45, .1, .87), (-.30, .02, .875), (-.12, .08, .86)], .010, col='#d8402f', n=4); K.box(.34, .24, .09, at=(.62, .12, .81), rot=(0, 0, -14), col='#2f6b6a', b=0); K.box(.30, .21, .07, at=(.60, .13, .90), rot=(0, 0, 9), col='#d0932f', b=0)
        K.cyl(.09, .12, at=(.30, .32, .81), col='#8f3526', n=10); [K.tube([(.30, .32, .90), (.30 + math.cos(a) * .09, .32 + math.sin(a) * .09, 1.16)], .012, col=c, n=4, round=False) for a, c in ((.4, '#d9a441'), (2.2, '#3f78a8'), (4.1, '#c8372c'))]
    K.spot('mapmiddle', 0, 1.5, 1.7); K.spot('desk', -2.38, .95, 1.1); K.spot('cases', 2.42, .95, .7); K.spot('ball', 2.32, -1.45, 1.34); K.spot('shiplamp', W / 2 + .42, -D / 2 - .30, H - .55)
    # the globe
    with K.at(2.32, -1.45, .22):
        for k in range(3): a = k * math.tau / 3 + .5; K.tube([(math.cos(a) * .42, math.sin(a) * .42, 0), (math.cos(a) * .10, math.sin(a) * .10, .34), (0, 0, .46)], .035, col='walnut', n=6)
        K.tube([(math.sin(math.radians(v)) * .70, 0, 1.12 - math.cos(math.radians(v)) * .70) for v in range(0, 181, 15)], .028, col='gold', n=5, round=False)
        with K.part('globe2', 0, 0, 1.12):
            K.ball(.60, col='#5fa7b4', n=3, glow=.10)
            for p in LAND.values(): poly(p, lambda lo, la, r=.612: (r * math.cos(math.radians(la)) * math.cos(math.radians(lo)), r * math.cos(math.radians(la)) * math.sin(math.radians(lo)), r * math.sin(math.radians(la))), col='#d9a14e')
        K.act('globe2', 'spin', axis=(0, 0, 1), seconds=11)
    # suitcases with labels from everywhere, rolled maps in a bin, books
    for k, (w, d, h, c, rz) in enumerate(((.95, .52, .34, '#7a5238', 4), (.82, .46, .30, '#2f6b6a', -7), (.66, .40, .26, '#c98149', 12))):
        z = .22 + (0, .35, .66)[k]
        with K.at(2.42, .95, z, 78 + rz): K.box(w, d, h, col=c, b=.03, seg=1); K.box(.16, .04, .05, at=(0, -d / 2 - .02, h * .55), col='gold', b=0); [K.box(.05, d + .02, h + .015, at=(u * w * .32, 0, 0), col='#5a3c28', b=0) for u in (-1, 1)]; [K.box(.15, .012, .11, at=(u, -d / 2 - .012, h * .28), rot=(0, r, 0), col=l, b=0) for u, r, l in ((-.13, 9, '#f2e6c8'), (.12, -12, '#e2c04e'))]
    with K.at(-2.72, -.75, .22): K.cyl(.26, .62, col='#b98a5a', n=12, r2=.30); [K.cyl(.055, .95, at=(math.cos(a) * .12, math.sin(a) * .12, .18), rot=(math.sin(a) * 9, math.cos(a) * 9, 0), col=c, n=7, b=0) for a, c in ((0, '#f4ecd6'), (1.7, '#e8dcc0'), (3.2, '#f4ecd6'), (4.6, '#d9cba6'))]
    with K.at(-2.92, -1.95, .22, 90):
        for z in (.0, .62, 1.24): K.box(1.3, .30, .05, at=(0, 0, z), col='#8a5f3b', b=0)
        for u in (-1, 1): K.box(.05, .30, 1.75, at=(u * .65, 0, 0), col='#8a5f3b', b=0)
        q = random.Random(3)
        for z in (.05, .67, 1.29):
            x = -.58
            while x < .50: w = q.uniform(.07, .13); K.box(w, .2, q.uniform(.34, .50), at=(x + w / 2, -.02, z), col=q.choice(('#2f6b6a', '#a8443a', '#d0932f', '#e8dcc0', '#3f5f86', '#7a5238')), b=0); x += w + .008
def labels():
    """The trail: on the planks lie luggage labels, one for every home, as if they had fallen off a cart on its way to the map room. Nobody has written on the last one yet."""
    names = [n for n, _, _ in HOMES[:6]] + [''];  cols = ('#c8372c', '#e2a33c', '#b5443a', '#2f6b6a', '#3f78a8', '#7f9a4e', '#cbbfa9')
    for i, (n, c) in enumerate(zip(names, cols)):
        x, y, h, t = lane_at('pier', 4.5 + i * 4.15, (.55, -.60, .75, -.25, .60, -.70, .30)[i])
        with K.at(x, y, max(h, float(ground(x, y))) + .02, t + (9, -14, 6, 17, -8, 12, -20)[i]):
            K.slab([(-.80, -.36), (.58, -.36), (.80, -.16), (.80, .16), (.58, .36), (-.80, .36)], .05, at=(0, 0, .025), rot=(-90, 0, 0), col='#f3e8cd', b=0); K.box(.16, .72, .02, at=(-.68, 0, .05), col=c, b=0); K.cyl(.07, .022, at=(.62, 0, .05), col=c, n=10); K.tube([(.62, 0, .08), (.95, .10, .06), (1.22, -.06, .05), (1.12, -.28, .05)], .018, col='#c9a06a', n=5)
            if n: K.text(n, .25 if len(n) < 8 else .20, .02, at=(-.02, 0, .07), rot=(0, 0, 0), col='#33424f', font='bold', space=1.04)
def office(cx=-114.4, cy=134.6):
    with K.at(cx, cy, QZ):
        K.box(5.0, 4.6, 3.0, col='butter', b=.03, seg=1, glow=.06); K.solid(0, 0, 5.2, 4.8)
        K.window(-1.1, .9, 1.5, 1.3, y=-2.31, lit=1, room='office')
        with K.at(1.35, -2.3, 0): P.door(K, 0, w=1.0, h=2.2, col='navy', glass=True)
        K.box(1.9, .9, .12, at=(1.35, -2.7, 2.5), col='char', b=.02); K.text('MAP ROOM', .40, .1, at=(-1.02, -2.34, 2.62), col='char', font='wide', space=1.05)
        for k in range(11): K.box(.95, .34, .1, at=(2.98, 2.3 - k * .36, .25 + k * .27), col='char', b=0)                          # stair on the east side
        K.tube([(3.4, 2.3, 1.2), (3.4, -1.4, 4.05)], .035, col='char', n=5)
        W, D, H = 6.6, 5.8, 3.1; Z = 3.0
        with K.at(0, 0, Z):                                                                   # the upper floor hangs over on all sides
            K.box(W, D, .22, col='#96683f', m='boards', b=.02); K.box(W + .5, D + .5, .26, at=(0, 0, H), col='char', b=.03); K.box(W, .16, H, at=(0, D / 2 - .08, 0), col='white', b=0); K.box(.16, D, H, at=(-W / 2 + .08, 0, 0), col='white', b=0); K.box(.16, D, H, at=(W / 2 - .08, 0, 0), col='white', b=0)
            K.box(W, .14, .42, at=(0, -D / 2 + .07, H - .42), col='white', b=0); K.box(W, .14, .5, at=(0, -D / 2 + .07, .2), col='white', b=0)
            for s in (1, -1): K.box(.2, .2, H, at=(s * (W / 2 - .1), -D / 2 + .1, 0), col='white', b=0)
            study(W, D, H)
            h, w = H - 1.12, (W - .42) / 4                                                     # the shutters: two pairs of leaves that fold back to both sides, like the cover of an old atlas
            def leaf(side, x0):
                K.box(w - .02, .06, h, at=(side * (x0 + w / 2), 0, 0), col='falu', m='boards', b=0)
                for z in (.16, h / 2 - .06, h - .28): K.box(w - .16, .035, .12, at=(side * (x0 + w / 2), -.045, z), col='falu2', b=0); K.box(w - .16, .035, .12, at=(side * (x0 + w / 2), .045, z), col='#d9b98a', b=0)
            for side, a, b in ((1, 'shutter1', 'shutter2'), (-1, 'shutter3', 'shutter4')):      # side 1: hinged on the left. Not with the ring: src/world/places/maproom.js holds their time
                with K.part(a, -side * (W / 2 - .21), -D / 2 - .05, .70):
                    leaf(side, 0)
                    with K.part(b, side * w, 0, 0): leaf(side, 0)
                K.act(a, 'keys', when='ring', keys=[{'t': 0, 'rz': 0}, {'t': .2, 'rz': -side * 9}, {'t': 1.3, 'rz': -side * 172}, {'t': 1.6, 'rz': -side * 164}]); K.act(b, 'keys', when='ring', keys=[{'t': 0, 'rz': 0}, {'t': .2, 'rz': side * 16}, {'t': 1.15, 'rz': side * 171}, {'t': 1.45, 'rz': side * 166}])
            with K.at(W / 2 + .03, -D * .23, .6, rz=90): K.box(D * .5, .07, H - 1.02, col='falu', b=0); [K.box(D * .5 - .2, .04, .05, at=(0, -.05, .14 + q * .24), col='falu2', b=0) for q in range(8)]
            # the call: a ship's lamp under the eaves, whose light goes round
            with K.at(W / 2 + .42, -D / 2 - .30, H - .12): K.tube([(-.30, .22, .04), (0, 0, .04), (0, 0, -.12)], .03, col='gold', n=5); K.lathe([(.05, -.12), (.20, -.20), (.20, -.26), (.15, -.28)], col='gold', n=12); K.cyl(.15, .30, at=(0, 0, -.58), col='candle', n=12, glow=.7); K.cyl(.19, .07, at=(0, 0, -.65), col='gold', n=12); [K.box(.022, .022, .32, at=(math.cos(a) * .165, math.sin(a) * .165, -.59), col='gold', b=0) for a in (k * math.tau / 6 for k in range(6))]
            with K.part('shiplight', W / 2 + .42, -D / 2 - .30, H - .55): K.lamp(0, -.02, 0, r=10, p=1.5, size=.16, halo=2.4, color='candle')
            K.meta['lamps'][-1]['carried'] = 1; K.act('shiplight', 'keys', loop=3.6, keys=[{'t': 0, 'light': .12}, {'t': .9, 'light': .2}, {'t': 1.25, 'light': 1.5}, {'t': 1.6, 'light': .2}, {'t': 3.6, 'light': .12}])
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

def poly(p, s3, step=7, col='navy'):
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
    if F: K.mesh(V, F, col=col, keep=True, smooth=180)
edge(); office(); labels()

# ------------------------------------------------------------------ the signpost: six homes and how far they are. Its face looks at the car that comes down to the ring
def signpost(x=-72.6, y=113.7):                                                        # straight ahead where the road bends away: one drives toward it and passes it at a distance, and so does the camera when it climbs to the first view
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
