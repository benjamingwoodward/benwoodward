"""The first shop, age 15: a small corner house whose bedroom business has outgrown the bedroom.

    python places/shop.py          writes build/shop.npz

Orders come in upstairs, where the laptop is always on. Parcels go down the old playground slide, pile up in the yard,
ride the rollers past the order counter and leave by bicycle or by drone.
Everything is drawn in the yard's own space: x runs toward the road, y the way the cars drive, z up from the paving.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from north import *
from island import PLACES, ground, road_at

YARD = PLACES['shop']; TURN = math.radians(YARD['rz'])
HOUSE = (2.9, 3.0)                                     # the middle of the house in the yard
W, D, EAVES, PITCH = 5.4, 5.2, 3.4, 48                 # width of the front, depth, height of the side walls, slope of the roof
RISE = math.tan(math.radians(PITCH)); RIDGE = EAVES + RISE * W / 2
WALL, TRIM, WOOD, SHAKE, SLIDE = '#ecd3a0', 'white', 'teal', '#80695a', 'orange'
k = Kit('shop')

def lie(x, y):
    """Height of the ground at a point of the yard."""
    return ground(YARD['at'][0] + x * math.cos(TURN) - y * math.sin(TURN), YARD['at'][1] + x * math.sin(TURN) + y * math.cos(TURN)) - YARD['h']


# ---------- the house ----------
def siding(w, z0, z1, holes=(), half=None, step=.19):
    """Overlapping boards on a wall that faces -y, with the wall at y = 0. holes: (x0, x1, z0, z1) left open. half(z): half the width of a gable."""
    for i in range(round((z1 - z0) / step)):
        z = z0 + i * step; e = min(w / 2, half(z + step * .8)) if half else w / 2; x = -e
        for a, b in sorted((a, b) for a, b, c, d in holes if c < z + step * .7 and d > z + step * .3) + [(e, e)]:
            a = min(a, e)
            if a - x > .06: k.box(a - x, .032, step + .035, ((x + a) / 2, -.010, z), (-3.5, 0, 0), WALL, m='wood', b=0, sub=1.3, j=.022)
            x = max(x, b)

def frame(x, z, w, h, col=TRIM, t=.09, sill=True):
    """Boards around an opening whose lower left corner is not needed: x is the middle, z the lower edge."""
    for s in (1, -1): k.box(t, .11, h + 2 * t, (x + s * (w + t) / 2, -.045, z - t), col=col, m='wood', b=.010, seg=1)
    for zz in (z - t, z + h): k.box(w, .10, t, (x, -.045, zz), col=col, m='wood', b=.008, seg=1)
    if sill: k.box(w + 2 * t + .12, .20, .05, (x, -.085, z - t - .05), col=col, m='wood', b=.012, seg=1)

def roof_of_shakes(w, d, over=(.36, .42)):
    """Split cedar. Every shake is its own piece of wood, a little crooked, with moss where the rain stays."""
    q = random.Random(5); L = (w / 2 + over[0]) / math.cos(math.radians(PITCH)); deep = d + 2 * over[1]; rows = round(L / .36); u = L / rows
    for side in (0, 180):
        with k.at(0, 0, RIDGE, rz=side), k.at(ry=PITCH):
            k.box(L - .02, deep - .06, .06, (L / 2, 0, 0), col='walnut', m='wood', b=0, sub=1)
            for i in range(rows):
                y = -deep / 2
                while y < deep / 2 - .06:
                    s = min(q.uniform(.24, .44), deep / 2 - y); damp = math.sin(y * 1.7 + side) * .5 + i / rows
                    k.box(u + .10, s - .012, .036, (u * (i + .5) + .03, y + s / 2, .066), (0, -4.2 + q.uniform(-.9, .9), q.uniform(-1.4, 1.4)), 'moss' if q.random() < damp * .16 else SHAKE, m='shingle', b=0, j=.075); y += s
            for q_ in (1, -1): k.box(L + .03, .05, .21, (L / 2, q_ * (deep / 2 + .005), -.13), col=TRIM, m='wood', b=.010, seg=1, sub=1.2)
            for i in range(9): k.box(.42, .07, .10, (L - .22, -D / 2 + .15 + (D - .3) * i / 8, -.10), col=TRIM, m='wood', b=0)
    for i in range(14):
        for s in (1, -1): k.box(.21, deep / 14 + .04, .030, (s * .070, -deep / 2 + deep * (i + .5) / 14, RIDGE + .055), (s * 3, s * PITCH, 0), SHAKE, m='shingle', b=0, j=.06)

def shopfront(x, w=3.3):
    """The big window under the awning, in painted joinery."""
    k.window(x, .82, w - .40, 1.36, -.02, 'shop', 1, spill=1.2)
    for s in (1, -1):
        px = x + s * (w / 2 - .10); k.box(.20, .15, 2.62, (px, -.06, 0), col=WOOD, m='wood', b=.012, seg=1); k.box(.27, .21, .34, (px, -.08, 0), col=WOOD, m='wood', b=.014, seg=1); k.box(.27, .23, .12, (px, -.09, 2.26), col=WOOD, m='wood', b=.014, seg=1)
    k.box(w - .3, .10, .72, (x, -.035, .06), col=WOOD, m='wood', b=.01, seg=1); k.box(w - .36, .24, .06, (x, -.09, .76), col=WOOD, m='wood', b=.014, seg=1)
    for i in range(4): k.box((w - .6) / 4 - .07, .03, .44, (x + (i - 1.5) * (w - .5) / 4, -.09, .20), col=WOOD, m='wood', b=.012, seg=1, j=.03)
    for i in range(1, 4): k.box(.055, .08, 1.40, (x - (w - .4) / 2 + (w - .4) * i / 4, -.05, .80), col=WOOD, m='wood', b=.010, seg=1)
    k.box(w - .4, .07, .05, (x, -.045, 1.84), col=WOOD, m='wood', b=.008, seg=1); k.box(w, .12, .42, (x, -.05, 2.18), col=WOOD, m='wood', b=.010, seg=1); k.box(w + .16, .24, .07, (x, -.10, 2.60), col=WOOD, m='wood', b=.014, seg=1)
    awning(k, w + .06, 1.15, .50, (x, -.16, 2.62), n=11)
    # what stands on the sill, in front of the glass
    with k.small():
        for i, (a, b, c) in enumerate(((.24, .18, .20), (.17, .15, .12), (.21, .16, .15))): carton(k, a, b, c, (x + 1.12 - i * .22, -.12, .82 if i < 2 else .82), (-12, 8, 20)[i], q=random.Random(i))
        for px in (x - 1.2, x - .95): k.lathe([(0, 0), (.055, 0), (.075, .11), (.066, .11), (.06, .09), (0, .09)], (px, -.13, .82), col='terracotta', n=9); foliage(k, [((px, -.13, 1.00), (.10, .09, .10))], 26, .05, ('leaf', 'sage', 'moss'), int(px * 9) + 40, .6)

def bedroom(x, z, w, h, deep=1.45):
    """Where it all started: a desk at the open window and a laptop that is always on."""
    in_ = lambda *a, **q: k.box(*a, b=0, sub=.5, **q)
    for s in (1, -1): in_(.02, deep, h, (x + s * (w / 2 - .01), deep / 2, z), col='#e6c68e', m='plaster')
    in_(w, .02, h, (x, deep, z), col='#e6c68e', m='plaster'); in_(w, deep, .02, (x, deep / 2, z + h - .02), col='cream', m='plaster'); in_(w, deep, .02, (x, deep / 2, z), col='oak', m='wood')
    # on the back wall: a rocket poster, notes, a shelf that is running out of space
    back = deep - .016; k.box(.34, .012, .46, (x - .42, back, z + .50), col='navy', b=0); marks(k, [(x - .42, z + .72, .07, .22, 'cream'), (x - .42, z + .58, .13, .05, 'orange'), (x - .30, z + .86, .03, .03, 'gold'), (x - .52, z + .80, .02, .02, 'cream')], back - .008)
    marks(k, [(x - .10 + .11 * (i % 3), z + .90 - .12 * (i // 3), .085, .085, ('mustard', 'orange', 'sky', 'mint', 'paper', 'mustard')[i]) for i in range(6)], back - .004)
    k.box(.62, .20, .03, (x + .42, deep - .11, z + .62), col='walnut', m='wood', b=0)
    for i in range(7): k.box(.045, .14, .20 + .05 * ((i * 5) % 3), (x + .17 + i * .053, deep - .11, z + .65), (0, 0, 0), ('red', 'navy', 'mustard', 'teal', 'cream', 'orange', 'sage')[i], b=0)
    carton(k, .16, .16, .14, (x + .64, deep - .12, z + .65), 10)
    # the desk
    k.box(w - .02, .58, .035, (x, .36, z + .03), col='pine', m='wood', b=.006, seg=1); top = z + .066
    laptop(k, (x + .02, .34, top), 14, col='silver', tilt=16, s=1.75, page=5); k.lamp(x + .10, .02, z + .42, 3.0, 'signal', .55, .05, .5)
    with k.at(x - .52, .40, top): k.cyl(.075, .02, col='orange', n=12, b=.006, seg=1, m='metal'); k.tube([(0, 0, .02), (-.05, .03, .26), (.10, 0, .44)], .010, col='orange', n=5, round=False, m='metal'); k.lathe([(.022, .10), (.03, .09), (.085, 0), (.075, 0), (.022, .08)], (.12, -.01, .37), (0, 24, 0), 'orange', 12, m='metal'); k.ball(.034, (.13, -.01, .385), col='lamp', n=1, glow=1, m='led'); k.lamp(.16, -.04, .30, 4.5, 'lamp', .9, .06, .8)
    mug(k, (x - .30, .14, top), 'white', 1.3); carton(k, .22, .17, .13, (x + .55, .22, top), -14, tape='orange'); carton(k, .18, .15, .10, (x + .56, .24, top + .13), 9)
    # curtains, one of them caught by the wind
    for s, blow in ((-1, .42), (1, .10)):
        V, F, nx, nz = [], [], 9, 6
        for i in range(nx + 1):
            for j in range(nz + 1): a, t = i / nx, j / nz; V.append((x + s * (w / 2 - .02 - a * (.27 + .06 * t * (blow > .2))), .05 + .030 * math.sin(a * 17) - blow * t * t * (.5 + .5 * a), z + h - .02 - t * (h - .06) + blow * .35 * t * t))
        F = [(i * (nz + 1) + j, i * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j) for i in range(nx) for j in range(nz)]; k.mesh(V, F, col='paper', m='cloth', mods=[thicken(.010)], smooth=70)
    # the casements stand open
    for s in (1, -1):
        with k.at(x + s * w / 2, -.09, z, rz=s * 112):
            c = w / 2 - .02
            for a in (.03, c - .03): k.box(.055, .04, h, (-s * a, 0, 0), col=TRIM, m='wood', b=.006, seg=1)
            for zz in (0, h * .5 - .02, h - .055): k.box(c - .08, .034, .055 if zz != h * .5 - .02 else .03, (-s * c / 2, 0, zz), col=TRIM, m='wood', b=0)

def hatch(x, z, w, h):
    """The small door beside the window, where the parcels leave the house."""
    for s in (1, -1): k.box(.02, 1.1, h, (x + s * (w / 2 - .01), .55, z), col='walnut', m='boards', b=0, sub=.6)
    k.box(w, .02, h, (x, 1.1, z), col='walnut', m='boards', b=0); k.box(w, 1.1, .02, (x, .55, z + h - .02), col='walnut', m='boards', b=0); k.box(w, 1.1, .02, (x, .55, z), col='oak', m='wood', b=0)
    q = random.Random(8)
    for a, b, c, d, e, y, zz in ((.44, .36, .34, -.18, 6, .84, .02), (.36, .36, .30, .24, -9, .86, .02), (.38, .30, .26, -.14, -5, .84, .36), (.30, .28, .24, .20, 12, .86, .32)): carton(k, a, b, c, (x + d, y, z + zz), e, q=q)
    k.ball(.045, (x + .1, .55, z + h - .20), col='lamp', n=1, glow=1, m='led'); k.tube([(x + .1, .55, z + h - .16), (x + .1, .55, z + h)], .006, n=3); k.lamp(x + .1, .5, z + h - .22, 3.2, p=.55, size=.05, halo=.4)
    # its door, folded back against the boards
    with k.at(x + w / 2 + .03, -.10, z, rz=-14):
        k.box(w - .1, .04, h - .02, (w / 2 - .02, 0, 0), col=WOOD, m='boards', b=.008, seg=1)
        for zz in (.14, h - .28): k.box(w - .16, .02, .10, (w / 2 - .02, -.03, zz), col=TRIM, m='wood', b=0)

def house():
    front, back, right, left = (dict(y=-D / 2), dict(y=D / 2, rz=180), dict(x=W / 2, rz=90), dict(x=-W / 2, rz=-90))
    win, gap = (-.65, 3.35, 1.5, 1.15), (1.02, 3.05, .92, 1.22); half = lambda z: (RIDGE - z) / RISE
    room = lambda x, z, w, h, d: cutter('cube', size=(w, 2 * d, h), at=(x, -D / 2, z + h / 2))
    k.slab([(-W / 2, 0), (W / 2, 0), (W / 2, EAVES), (0, RIDGE), (-W / 2, EAVES)], D, col=WALL, m='wood', b=0, cut=[room(*win, 1.45), room(*gap, 1.1), room(1.66, 0, 1.30, 2.25, 1.5)])
    k.box(W + .14, D + .14, .30 + 1.6, (0, 0, -1.6), col='stone2', m='stone', b=.03, seg=1, sub=.8)
    for sx in (1, -1):
        for sy in (1, -1): k.box(.17, .17, EAVES - .30, (sx * (W / 2 - .01), sy * (D / 2 - .01), .30), col=TRIM, m='wood', b=.014, seg=1, sub=1.2)
    with k.at(**front):
        siding(W, .30, RIDGE - .1, [(-2.6, .80, 0, 2.70), (1.02, 2.30, 0, 2.28), (win[0] - .84, win[0] + .84, win[1] - .12, win[1] + win[3] + .10), (gap[0] - .55, gap[0] + .55, gap[1] - .1, gap[1] + gap[3] + .10)], half)
        k.box(W + .10, .10, .16, (0, -.035, 2.74), col=TRIM, m='wood', b=.012, seg=1, sub=1.2)
        shopfront(-.92); frame(*win); bedroom(*win); frame(*gap, sill=False); hatch(*gap); workshop_door(1.66)
        number_plate(2.42, 1.72); k.window(0, RIDGE - 1.02, .42, .42, -.03, 'home', 1, spill=.4); frame(0, RIDGE - 1.02, .42, .42, t=.07, sill=False)
    with k.at(**right): siding(D, .30, EAVES, [(-1.95, -.75, .85, 2.15)]); window(k, -1.35, .98, .82, 1.0, y=-.02, frame=TRIM, room='shop', lit=1); shutters(-1.35, .98, .82, 1.0); window_box(-1.35, .78, .95)
    with k.at(**left): siding(D, .30, EAVES, [(-.6, .6, .9, 2.2)]); window(k, 0, 1.0, .9, 1.05, y=-.02, frame=TRIM, room='home'); shutters(0, 1.0, .9, 1.05)
    with k.at(**back): siding(W, .30, RIDGE - .1, [(-.6, .6, 3.3, 4.6), (-2.2, -.9, .9, 2.2)], half); window(k, 0, 3.4, .9, 1.05, y=-.02, frame=TRIM, room='home'); window(k, -1.55, 1.0, .9, 1.05, y=-.02, frame=TRIM, room='shop')
    with warped(k, lambda x, y, z: (.05 * np.sin(z * .9) * np.clip(z - EAVES, 0, 1), 0 * y, -.085 * np.sin(np.clip((y + D / 2 + .4) / (D + .8), 0, 1) * math.pi) * np.clip((z - EAVES + .4) / 3, 0, 1))):
        roof_of_shakes(W, D)
        for a, b, h in ((-1.35, 1.0, 2.35),): k.box(.52, .52, h, (a, b, 4.5), col='brick', m='brick', b=.016, seg=1, sub=.4, j=.02); k.box(.62, .62, .09, (a, b, 4.5 + h), col='brick2', m='brick', b=.014, seg=1); k.box(.70, .70, .07, (a, b, 4.59 + h), col='stone', m='stone', b=.014, seg=1); k.lathe([(0, 0), (.13, 0), (.11, .26), (.135, .30), (.09, .30), (.08, .1), (0, .1)], (a, b, 4.66 + h), col='terracotta', n=12); k.spot('smoke', a, b, 4.98 + h)
        with k.at(0, .5, RIDGE), k.at(ry=PITCH):                                          # a roof window over the packing room
            with k.at(1.75, 0, .11, rz=90, rx=-90): k.window(0, -.45, .72, .9, 0, 'home', 1, spill=.3); [k.box(.08, .10, 1.06, (s * .40, .02, -.53), col='char', m='metal', b=.01, seg=1) for s in (1, -1)]; [k.box(.72, .10, .08, (0, .02, zz), col='char', m='metal', b=.01, seg=1) for zz in (-.53, .45)]
    gutters()

def shutters(x, z, w, h, col=WOOD):
    for s in (1, -1):
        with k.at(x + s * (w / 2 + .10 + w * .24), -.05, z - .04): k.box(w * .46, .04, h + .08, col=col, m='boards', b=.008, seg=1); [k.box(w * .38, .02, .07, (0, -.03, zz), col=col, m='wood', b=0) for zz in (.14, h - .14)]

def window_box(x, z, w):
    k.box(w, .22, .17, (x, -.17, z - .08), col='terracotta', m='wood', b=.02, seg=1); foliage(k, [((x + i * w * .24, -.18, z + .14 + .03 * (i % 2)), (.17, .13, .12)) for i in (-1.5, -.5, .5, 1.5)], 34, .05, ('leaf', 'moss'), 6, .7)
    q = random.Random(2); [k.ball(.034, (x + q.uniform(-.45, .45) * w, -.18 - q.uniform(0, .13), z + .16 + q.uniform(0, .12)), k=(1, 1, .7), col=q.choice(('red', 'orange', 'rose', 'white')), n=1, m='leaf') for _ in range(18)]

def gutters():
    for s in (1, -1):
        x = s * (W / 2 + .42); z = EAVES - .43; k.tube([(x, -D / 2 - .36, z), (x, D / 2 + .36, z)], .055, col=TRIM, n=6, round=False, m='metal')
        k.tube([(x, -D / 2 + .1, z - .04), (x, -D / 2 + .1, z - .14), (s * (W / 2 + .07), -D / 2 + .1, z - .42), (s * (W / 2 + .07), -D / 2 + .1, .12), (s * (W / 2 + .22), -D / 2 + .1, .04)], .038, col=TRIM, n=6, round=False, m='metal')

def number_plate(x, z):
    """House number fifteen."""
    k.plate(.40, .30, .02, .05, (x, -.055, z), col='navy', b=.006, seg=1, n=4, gloss=.5, m='metal'); k.plate(.36, .26, .004, .035, (x, -.067, z), col='white', b=0, n=4, gloss=.5, m='metal'); k.text('15', .20, .006, (x, -.070, z), col='navy', font='wide')

def skateboard(at, rz):
    with k.at(*at, rz=rz):
        k.plate(.21, .80, .018, .10, (0, 0, .115), (90, 0, 0), 'pine', b=.004, seg=1, n=5, m='wood'); k.plate(.205, .79, .003, .10, (0, 0, .126), (90, 0, 0), 'char', b=0, n=5)
        for s in (1, -1):
            k.box(.17, .05, .035, (0, s * .25, .070), col='silver', m='metal', b=0); [k.cyl(.034, .034, (t * .095, s * .25, .034), (0, 90, 0), 'mint', n=10, b=.005, seg=1, mid=True) for t in (1, -1)]

def workshop_door(x, w=.98, h=2.12):
    """The way in, wide open, with shelves of boxes behind it."""
    deep, q = 1.48, random.Random(11); frame(x, 0, w, h, WOOD, sill=False)
    for s in (1, -1): k.box((1.30 - w) / 2 + .01, .03, 2.25, (x + s * (w / 2 + .08), .02, 0), col=WALL, m='wood', b=0); k.box(.02, deep, 2.24, (x + s * .64, deep / 2, 0), col='cream', m='plaster', b=0, sub=.6)
    k.box(1.3, .02, 2.24, (x, deep, 0), col='cream', m='plaster', b=0, sub=.6); k.box(1.3, deep, .02, (x, deep / 2, 0), col='oak', m='boards', b=0, sub=.6); k.box(1.3, deep, .02, (x, deep / 2, 2.22), col='cream', m='plaster', b=0, sub=.6)
    for i, z in enumerate((.10, .72, 1.34, 1.92)):
        k.box(1.26, .40, .035, (x, deep - .22, z), col='pine', m='wood', b=0); a = x - .60
        while a < x + .42 and z < 1.9: c = q.uniform(.24, .40); carton(k, c, .30, q.uniform(.22, .46), (a + c / 2, deep - .22, z + .035), q.uniform(-4, 4), q=q, label=False); a += c + .03
    k.tube([(x, .55, 2.22), (x, .55, 1.98)], .007, n=3); k.lathe([(.02, .10), (.05, .09), (.15, 0), (.14, 0), (.04, .07), (.02, .07)], (x, .55, 1.88), col=WOOD, n=12, m='metal'); k.ball(.045, (x, .55, 1.89), col='lamp', n=1, glow=1, m='led'); k.lamp(x, .45, 1.78, 5, p=1.0, size=.07, halo=.8)
    with k.at(x + w / 2 + .02, -.08, .03, rz=-62):                                        # the door itself
        k.box(w - .02, .05, h - .05, (w / 2, 0, 0), col=WOOD, m='wood', b=.010, seg=1); k.window(w / 2, 1.05, w - .34, .86, -.03, 'shop', 1, spill=0)
        for s in (1, -1): k.box(.05, .02, .90, (w / 2 + s * (w / 2 - .17), -.035, 1.03), col=WOOD, m='wood', b=0)
        k.box(.03, .02, .86, (w / 2, -.035, 1.05), col=WOOD, b=0); k.box(w - .34, .02, .62, (w / 2, -.03, .24), col=WOOD, m='wood', b=.01, seg=1, j=.05); k.ball(.035, (w - .10, -.07, .98), col='gold', n=1, gloss=.8, m='metal')
    k.box(1.6, .62, .16, (x, -.36, -.08), col='stone', m='stone', b=.03, seg=1, sub=.6)


# ---------- the slide and what comes down it ----------
SLIDE_PATH = [(3.92, 1.2, 3.10), (3.92, .30, 3.10), (3.98, -.35, 2.98), (4.25, -.95, 2.66), (4.72, -1.42, 2.28), (5.25, -1.72, 1.98), (5.78, -1.92, 1.84)]
def slide():
    P = [tuple(p) for p in ease([Vector(p) for p in SLIDE_PATH], k=5)]
    sweep(k, P, [(-.33, .17), (-.33, .0), (-.27, -.045), (.27, -.045), (.33, .0), (.33, .17), (.29, .17), (.29, .02), (.25, -.012), (-.25, -.012), (-.29, .02), (-.29, .17)], smooth=50, col=SLIDE, gloss=.45)
    F = frames(P)
    for s in (1, -1): k.tube([tuple(p + a * s * .31 + u * .175) for p, a, u in F], .032, col='cream', n=6, round=False, gloss=.4)
    for i in (13, 24):                                                                     # legs
        p, a, u = F[i]
        for s in (1, -1): foot = p + a * s * .62; k.tube([tuple(p + a * s * .30 - u * .04), (foot.x, foot.y, 0)], .028, col='cream', n=6, m='metal', round=False)
        k.tube([tuple(p + a * .40 - Vector((0, 0, .5))), tuple(p - a * .40 - Vector((0, 0, .5)))], .020, col='cream', n=5, m='metal', round=False)
    for name, i, size, turn in (('slider1', 9, (.46, .36, .28), 12), ('slider2', 21, (.38, .34, .30), -16)):   # two parcels on their way down
        p, a, u = F[i]; t = u.cross(a); e = Matrix((a, -t, u)).transposed().to_euler()
        with moving(k, name, *(p + u * -.01), rz=math.degrees(e.z), rx=math.degrees(e.x), ry=math.degrees(e.y)): carton(k, *size, rz=turn)
    k.spot('slide_start', *P[2]); k.spot('slide_end', *P[-1])

BOXES = [(.55, .42, .36), (.42, .32, .26), (.36, .36, .36), (.62, .45, .30), (.30, .24, .18), (.70, .50, .42), (.50, .50, .24), (.34, .26, .30)]
def tumble(sizes, top, walls, seconds=22, seed=1):
    """Lets boxes really fall, one after another, until they lie still. Returns where each one ends up."""
    q = random.Random(seed); bpy.ops.rigidbody.world_add(); world = SCENE.rigidbody_world; end = int(seconds * 24); world.point_cache.frame_end = SCENE.frame_end = end; world.substeps_per_frame, world.solver_iterations = 20, 30
    def body(size, at, still=True, turn=(0, 0, 0)):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); o = k.object(bm, smooth=0); o.location, o.rotation_euler = at, turn; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.rigidbody.object_add(); o.select_set(False)
        r = o.rigid_body; r.type, r.collision_shape, r.friction, r.restitution, r.linear_damping, r.angular_damping, r.use_margin, r.collision_margin, r.mass = 'PASSIVE' if still else 'ACTIVE', 'BOX', .62, 0, .90, .6, True, .004, 1 if still else size[0] * size[1] * size[2] * 60; return o
    all_ = [body((40, 40, 1), (0, 0, -.5))] + [body(s, at) for s, at in walls]
    falling = [body(s, (top[0] + q.uniform(-.4, .4), top[1] + q.uniform(-.4, .4), top[2] + i * .5), False, [q.uniform(-.5, .5) for _ in range(3)]) for i, s in enumerate(sizes)]
    for f in range(1, end + 1): SCENE.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); out = [o.evaluated_get(dg).matrix_world.copy() for o in falling]; bpy.ops.rigidbody.world_remove()
    for o in all_ + falling: bpy.data.objects.remove(o, do_unlink=True)
    return out

TUBE, BAG = (.11, .11, .86), (.38, .29, .06)
def loose(size, at, rz, rx, ry, q):
    """One piece of the pile: a carton, a poster tube or a padded envelope."""
    if size == TUBE:
        with k.at(*at, rz=rz, rx=rx, ry=ry): k.cyl(.052, .86, col='#d9b98a', n=10, b=0); [k.cyl(.056, .05, (0, 0, z), col='white', n=10, b=.004, seg=1) for z in (-.004, .814)]; k.lathe([(.0525, .30), (.0535, .30), (.0535, .42), (.0525, .42)], col=PAPER, n=10)
    elif size == BAG:
        with k.at(*at, rz=rz, rx=rx, ry=ry): k.box(.38, .29, .05, col=q.choice(('orange', 'cream', 'mustard')), b=.022, seg=2); k.box(.13, .10, .002, (.07, .02, .050), col=PAPER, b=0)
    else:
        c = q.random(); carton(k, *size, at, rz, rx, ry, col='white' if c < .06 else 'teal' if c < .11 else None, tape='cream' if .06 < c < .11 else 'orange', q=q)

def mountain(x, y, n=74):
    """More parcels than anybody could send in a day. The first ones were stacked with care."""
    q = random.Random(4); core = [((.80, .62, .52), (x - .42, y + .42, .26)), ((.80, .62, .52), (x + .44, y + .40, .26)), ((.72, .60, .50), (x - .38, y - .26, .25)), ((.74, .58, .50), (x + .42, y - .26, .25)), ((.76, .60, .48), (x - .30, y + .36, .76)), ((.66, .56, .44), (x + .42, y + .10, .72)), ((.60, .50, .40), (x + .04, y + .22, 1.20))]
    for s, at in core: carton(k, *s, (at[0], at[1], at[2] - s[2] / 2), q=q)
    sizes = sorted((q.choice(BOXES) for _ in range(n)), key=lambda s: -s[0] * s[1] * s[2] + q.uniform(-.05, .05)); [sizes.insert(len(sizes) - i * 5, s) for i, s in enumerate((TUBE, BAG, TUBE, BAG, BAG, TUBE, BAG))]
    walls = core + [((W + .1, D, 5), (HOUSE[0], HOUSE[1], 2.5)), ((.1, 9, 5), (7.80, -1, 2.5)), ((.1, 9, 5), (4.15, -5.2, 2.5))]
    for s, m in zip(sizes, tumble(sizes, (x + .05, y - .05, 2.3), walls)):
        e = m.to_euler(); loose(s, tuple(m @ Vector((0, 0, -s[2] / 2))), math.degrees(e.z), math.degrees(e.x), math.degrees(e.y), q)


# ---------- the yard ----------
def packing_table(x, y, rz):
    """Labels are printed here, faster than anybody can stick them on."""
    with k.at(x, y, 0, rz=rz):
        for i in range(5): k.box(2.2, .165, .05, (0, -.34 + i * .17, .80), (0, 0, 0), 'pine', m='wood', b=.008, seg=1, j=.05)
        for sx in (1, -1):
            for sy in (1, -1): k.box(.09, .09, .80, (sx * .98, sy * .34, 0), col='oak', m='wood', b=.010, seg=1)
            k.box(.06, .62, .09, (sx * .98, 0, .66), col='oak', m='wood', b=0); k.box(.06, .62, .07, (sx * .98, 0, .20), col='oak', m='wood', b=0)
        k.box(1.96, .05, .10, (0, -.36, .68), col='oak', m='wood', b=.008, seg=1); k.box(2.0, .66, .03, (0, 0, .27), col='pine', m='wood', b=0)
        for i in range(9): k.box(.62, .46, .012, (-.55 + .01 * (i % 3), .02, .305 + i * .014), (0, 0, (i * 37) % 5 - 2), KRAFT[i % 5], b=0)       # flat cartons
        with k.at(.42, 0, .42, ry=90): k.lathe([(0, 0), (.12, 0), (.12, .5), (.05, .5), (.05, .1), (0, .1)], (0, 0, -.1), col='ice', n=14, gloss=.4)     # bubble wrap
        open_carton(k, .46, .36, .30, (-.62, .02, .85), 8);
        carton(k, .32, .26, .20, (-.10, .20, .85), -8); carton(k, .26, .20, .13, (-.09, .21, 1.05), 12)
        with k.at(-.12, -.22, .85, rz=20): k.box(.16, .06, .03, col='char', b=.006, seg=1); k.cyl(.05, .045, (.02, .022, .065), (90, 0, 0), 'orange', n=12, b=0); k.box(.03, .05, .07, (-.06, 0, .02), col='char', b=0)     # tape
        with k.at(.16, .24, .85): k.cyl(.045, .11, col='steel', n=10, b=0); [k.tube([(0, 0, .05), (.03 * math.cos(i * 1.3), .03 * math.sin(i * 1.3), .19 + .01 * i)], .006, col=c, n=4, round=False) for i, c in enumerate(('orange', 'navy', 'gold', 'red'))]
        mug(k, (.20, -.24, .85), 'mint', 1.25, 200); k.spot('steam', .20, -.24, .98)
        with k.at(-1.06, .30, .85): k.tube([(0, 0, 0), (0, 0, .50), (.34, -.06, .82)], .014, col='char', n=5, round=False, m='metal'); k.lathe([(.025, .12), (.05, .11), (.13, 0), (.12, 0), (.04, .09), (.025, .09)], (.40, -.07, .70), (0, 14, 0), 'orange', 12, m='metal'); k.ball(.045, (.41, -.07, .72), col='lamp', n=1, glow=1, m='led'); k.lamp(.44, -.08, .64, 4.6, p=.9, size=.06, halo=.8)
        with moving(k, 'printer', .74, .02, .85):                                         # the label printer
            k.box(.44, .46, .26, col='graph', m='plain', b=.03, seg=2, gloss=.35); k.box(.36, .30, .10, (-.02, .04, .255), col='char', b=.03, seg=2, gloss=.6); k.cyl(.135, .24, (-.03, .06, .27), (0, 90, 0), 'paper', n=16, b=0, mid=True)
            k.box(.02, .36, .05, (.222, 0, .13), col='orange', b=0); k.box(.03, .33, .016, (.225, 0, .10), col='black', b=0); marks(k, [(-.12 + i * .05, .20, .022, .022, c) for i, c in enumerate(('#8fe0a0', '#8fe0a0', 'signal'))], -.232, 'led', .9)

RIBBON = [(2.95, -2.96, .955), (3.20, -3.02, 1.08), (3.50, -3.08, 1.34), (3.82, -3.16, 1.30), (3.96, -3.28, .92), (3.88, -3.46, .48), (3.74, -3.72, .13), (3.50, -4.10, .03), (2.95, -4.52, .04), (2.42, -4.82, .24), (2.20, -5.20, .40), (2.50, -5.62, .28), (3.20, -5.82, .05), (3.88, -5.72, .12), (4.45, -5.48, .42), (4.95, -5.34, .50), (5.45, -5.36, .22), (5.95, -5.56, .04), (6.45, -5.88, .16), (6.92, -6.18, .48), (7.22, -6.48, .60), (7.34, -6.78, .40), (7.22, -6.96, .16), (7.02, -6.84, .10), (6.98, -6.62, .26), (7.08, -6.56, .40), (7.18, -6.66, .36)]
def ribbon(points, w=.34):
    """One long strip of shipping labels that nobody has had time to tear off."""
    P = [Vector((p.x, p.y, p.z + (lie(p.x, p.y) if p.y < -4 else 0))) for p in ease([Vector(p) for p in points], k=6)]; F = frames(P); h = w / 2
    sweep(k, P, [(-h, 0), (-h, -.012), (h, -.012), (h, 0)], col='#e9dcc0', smooth=60, gloss=.35)
    at = [0.]
    for a, b in zip(P, P[1:]): at.append(at[-1] + (b - a).length)
    def on(s, x, lift):                                                                    # a point s meters along the strip
        i = min(max(int(np.searchsorted(at, s)) - 1, 0), len(P) - 2); t = (s - at[i]) / (at[i + 1] - at[i]); (p, a, u), (p2, a2, u2) = F[i], F[i + 1]; return p.lerp(p2, t) + a.lerp(a2, t) * x + u.lerp(u2, t) * lift, u.lerp(u2, t)
    pos, nor, col = [], [], []
    def patch(s0, s1, x0, x1, lift, c, both=False):
        for side in ((1, -1) if both else (1,)):
            q = [on(s, x, lift if side > 0 else -.012 - lift) for s, x in ((s0, x0), (s0, x1), (s1, x1), (s1, x0))]; q = q if side > 0 else q[::-1]
            for i in (0, 1, 2, 0, 2, 3): pos.append(q[i][0]); nor.append(q[i][1] * side); col.append(lin(c))
    s, n = .12, 0; length = .42
    while s + length < at[-1]:
        cuts = 5
        for i in range(cuts): patch(s + length * i / cuts, s + length * (i + 1) / cuts, -h + .02, h - .02, .004, PAPER)
        ink = lambda a, b, x0, x1, c='char': patch(s + a * length, s + b * length, -h + .02 + x0 * (w - .04), -h + .02 + x1 * (w - .04), .007, c)
        ink(.10, .14, .08, .55); ink(.19, .22, .08, .42); ink(.26, .29, .08, .48); ink(.08, .26, .70, .92, ('orange', 'teal', 'navy')[n % 3]); ink(.36, .375, .05, .95)
        for i in range(11): ink(.46, .74, .10 + i * .074, .10 + i * .074 + (.022 if i % 3 else .045))
        ink(.82, .86, .25, .75); s += length + .06; n += 1
    corners(k, pos, nor, np.array(col))
    k.spot('label', *points[0])

def conveyor(x, y0, y1, z0=.72, z1=.84, w=.60):
    """Rollers that carry the parcels past the counter and into the trailer."""
    L = math.hypot(y1 - y0, z1 - z0); up = math.degrees(math.atan2(z1 - z0, y1 - y0))
    with k.at(x, y0, z0, rx=up):
        for s in (1, -1): k.box(.045, L, .13, (s * (w / 2 + .025), L / 2, -.085), col='mustard', m='metal', b=.008, seg=1, sub=1.2, gloss=.3); k.box(.05, .05, .15, (s * (w / 2 + .025), .02, -.095), col='char', b=0); k.box(.05, .05, .15, (s * (w / 2 + .025), L - .02, -.095), col='char', b=0)
        for i in range(int(L / .135)): k.cyl(.030, w, (0, .07 + i * .135, -.012), (0, 90, 0), 'silver', n=7, b=0, mid=True, m='metal', gloss=.7)
        k.tube([(w / 2 + .052, .05, -.02), (w / 2 + .052, L - .05, -.02)], .010, col='signal', n=4, round=False, glow=1, m='led')
        for i, (s, t, turn) in enumerate((((.44, .36, .28), .22, 6), ((.36, .30, .24), .52, -9), ((.50, .40, .22), .82, 4))):
            with moving(k, f'rider{i + 1}', 0, L * t, .020, turn): carton(k, *s, q=random.Random(i + 20))
        k.spot('belt_start', 0, .25, .02); k.spot('belt_end', 0, L - .1, .02)
    for i in range(4):
        y = y0 + .35 + (y1 - y0 - .7) * i / 3; z = z0 + (z1 - z0) * (y - y0) / (y1 - y0) - .10; g = lie(x, y)
        for s in (1, -1): k.box(.05, .05, z - g, (x + s * (w / 2 + .02), y, g), col='steel', m='metal', b=0); k.box(.11, .11, .015, (x + s * (w / 2 + .02), y, g), col='steel', m='metal', b=0)
        k.box(w, .035, .035, (x, y, g + .22), col='steel', m='metal', b=0)
    with k.at(x - w / 2 - .10, y0 + 1.1, z0 + .02): k.box(.12, .22, .30, col='graph', m='metal', b=.015, seg=1); k.ball(.035, (0, .05, .31), k=(1, 1, .6), col='red', n=1); k.ball(.03, (0, -.05, .30), k=(1, 1, .6), col='#5fbf72', n=1, glow=.5)

def order_gate(x, y, w=1.78):
    """The arch over the rollers: a counter with flaps for every order, and the bell that rings with it."""
    for s in (1, -1):
        px = x + s * w / 2; k.box(.10, .10, 3.0, (px, y, -.1), col='char', m='metal', b=.010, seg=1, sub=1); k.box(.24, .24, .05, (px, y, lie(px, y)), col='char', m='metal', b=.01, seg=1); k.tube([(px - s * .05, y, 1.95), (px - s * .40, y, 2.34)], .022, col='char', n=5, round=False, m='metal'); k.solid(px, y, .24, h=3)
        k.tube([(px - s * .058, y - .02, .80), (px - s * .058, y - .02, 1.52)], .014, col='signal', n=4, round=False, glow=1, m='led')
    k.tube([(x - w / 2 + .06, y - .02, 1.52), (x + w / 2 - .06, y - .02, 1.52)], .014, col='signal', n=4, round=False, glow=1, m='led'); k.lamp(x, y - .05, 1.35, 3.4, 'signal', .8, .08, .6)
    with k.at(x, y - .02, 2.34):
        k.box(1.98, .30, .82, col='char', m='metal', b=.035, seg=2, gloss=.3); k.box(1.74, .03, .60, (0, -.150, .05), col='black', b=.01, seg=1); k.panel('counter', 1.6, .5, (0, -.170, .35))
        for s in (1, -1): k.box(.07, .06, .60, (s * .835, -.165, .05), col='graph', m='metal', b=.008, seg=1)
        for zz in (.05, .61): k.box(1.74, .06, .045, (0, -.165, zz), col='graph', m='metal', b=.008, seg=1)
        k.text('ORDERS', .105, .012, (0, -.160, .735), col='cream', font='wide', space=1.35)
        for s in (.52, -.52): k.tube([(s, .02, .82), (s, .02, 1.02), (s, -.22, 1.12), (s, -.40, 1.02)], .016, col='char', n=5, m='metal'); k.lathe([(.022, .09), (.045, .08), (.105, 0), (.095, 0), (.035, .06), (.022, .06)], (s, -.42, .94), (-18, 0, 0), 'char', 12, m='metal'); k.ball(.036, (s, -.425, .955), col='lamp', n=1, glow=1, m='led'); k.lamp(s, -.44, .90, 3.4, p=.55, size=.05, halo=.6)
        # the bell in its little frame
        for s in (1, -1): k.box(.07, .07, .62, (s * .27, .02, .82), col='char', m='metal', b=.01, seg=1)
        k.tube([(-.27, .02, 1.42), (-.16, .02, 1.56), (0, .02, 1.61), (.16, .02, 1.56), (.27, .02, 1.42)], .035, col='char', n=6, m='metal'); k.ball(.05, (0, .02, 1.68), col='gold', n=2, m='metal', gloss=.8)
        with moving(k, 'bell', 0, .02, 1.50):
            k.lathe([(0, 0), (.03, 0), (.05, -.05), (.10, -.09), (.125, -.20), (.145, -.29), (.185, -.35), (.180, -.365), (.150, -.33), (.11, -.20), (.07, -.10), (0, -.08)], col='gold', n=20, m='metal', gloss=.9, smooth=60); k.ball(.042, (0, 0, -.35), col='iron', n=1, m='metal'); k.tube([(0, 0, -.10), (0, 0, -.33)], .008, col='iron', n=4, round=False)
            k.tube([(0, 0, -.36), (.02, 0, -.52), (0, 0, -.72)], .010, col='cream', n=4, m='cloth')

def shelves(x, y0, y1):
    """Stock along the side of the house, under a little roof of its own. It faces the road."""
    q = random.Random(21); L = y1 - y0
    with k.at(x, (y0 + y1) / 2, 0, rz=90):                                                 # now x runs along the wall and -y looks to the road
        for s in (-1, 0, 1):
            for y in (-.44, -.05): k.box(.06, .06, 2.02, (s * (L / 2 - .03), y, 0), col='oak', m='wood', b=0)
        for i, z in enumerate((.16, .80, 1.40)):
            k.box(L, .46, .035, (0, -.25, z), col='pine', m='wood', b=0, sub=.8); a = -L / 2 + .08
            while a < L / 2 - .34:
                c = q.uniform(.26, .46); h = q.uniform(.24, .48)
                if q.random() < .88: carton(k, c, .36, h, (a + c / 2, -.27, z + .035), q.uniform(-5, 5), q=q)
                a += c + q.uniform(.02, .08)
        with k.at(0, 0, 2.30, rx=20):
            k.box(L + .3, .72, .04, (0, -.34, 0), col='walnut', m='wood', b=0, sub=1)
            for r in range(2):
                a = -L / 2 - .15
                while a < L / 2 + .10: c = min(q.uniform(.22, .40), L / 2 + .15 - a); k.box(c - .012, .44, .032, (a + c / 2, -.20 - r * .32, .050), (4, 0, q.uniform(-1.5, 1.5)), SHAKE, m='shingle', b=0, j=.07); a += c

def hand_truck(x, y, rz):
    """Two wheels, a tired back, three parcels at a time."""
    with k.at(x, y, 0, rz=rz), k.at(0, 0, .13, rx=-24):
        for s in (1, -1): k.tube([(s * .20, 0, -.02), (s * .20, 0, 1.05), (s * .20, .07, 1.20), (s * .12, .12, 1.27)], .017, col='red', n=6, round=False, m='metal'); k.cyl(.13, .055, (s * .27, .06, 0), (0, 90, 0), 'rubber', n=14, b=.012, seg=1, mid=True); k.cyl(.06, .062, (s * .27, .06, 0), (0, 90, 0), 'silver', n=8, b=0, mid=True, m='metal')
        for z in (.25, .55, .85): k.tube([(-.20, 0, z), (.20, 0, z)], .012, col='red', n=5, round=False, m='metal')
        k.box(.46, .26, .014, (0, -.13, -.03), col='steel', m='metal', b=0); k.tube([(-.30, .06, 0), (.30, .06, 0)], .014, col='steel', n=5, round=False, m='metal'); z = -.015
        for w, d, h, t in ((.50, .36, .34, 0), (.44, .34, .30, 5), (.36, .30, .22, -7)): carton(k, w, d, h, (0, -.03 - d / 2, z), t); z += h + .003

def post_box(x, y, rz):
    with k.at(x, y, lie(x, y), rz=rz):
        arch = [(-.27, 0), (.27, 0), (.27, .62)] + arc(0, .62, .27, 0, 180, 9)[1:]; k.slab(arch, .50, (0, 0, .30), col='navy', m='metal', b=.018, gloss=.4)
        for sx in (1, -1):
            for sy in (1, -1): k.box(.05, .05, .32, (sx * .22, sy * .20, 0), col='iron', m='metal', b=0)
        k.box(.40, .03, .22, (0, -.262, .80), col='navy', m='metal', b=.012, seg=1, j=.05, gloss=.4); k.box(.34, .012, .02, (0, -.28, 1.01), col='black', b=0); k.tube([(-.10, -.275, .86), (-.10, -.31, .86), (.10, -.31, .86), (.10, -.275, .86)], .010, col='silver', n=5, round=False, m='metal')
        marks(k, [(0, .56, .24, .155, 'cream')], -.254); [k.box(.146, .003, .014, (s * .058, -.2555, .593), (0, s * 31, 0), 'navy', b=0, mid=True) for s in (1, -1)]
        k.box(.012, .012, .20, (.285, .05, .78), col='orange', b=0); k.box(.012, .13, .08, (.285, 0, .96), col='orange', b=0); k.solid(0, 0, .6, h=1.3)

def wheel(r, y=0, spokes=10, tire=.021, at=(0, 0, 0)):
    ring = lambda R, n: [(R * math.cos(i * math.tau / n), 0, R * math.sin(i * math.tau / n)) for i in range(n)]
    with k.at(*at):
        k.tube(ring(r - tire, 26), tire, col='rubber', n=6, round=False, closed=True); k.tube(ring(r - tire * 2.3, 26), tire * .5, col='silver', n=4, round=False, closed=True, m='metal', gloss=.6); k.cyl(.022, .09, rot=(90, 0, 0), col='silver', n=8, b=0, mid=True, m='metal')
        with k.small():
            for i in range(spokes): a = i * math.tau / spokes; k.tube([(.02 * math.cos(a), .018 * (-1) ** i, .02 * math.sin(a)), ((r - .05) * math.cos(a), 0, (r - .05) * math.sin(a))], .0032, col='silver', n=3, round=False, m='metal')

def bicycle(x, y, rz, col='duck'):
    """An old town bike. It looks along +y; its own side view is drawn with x forward and z up."""
    with k.at(x, y, lie(x, y), rz=rz), k.at(rz=90, rx=4):
        rear, front, bb, seat, head, neck = (-.50, 0, .33), (.56, 0, .33), (-.05, 0, .29), (-.21, 0, .80), (.34, 0, .88), (.385, 0, .72)
        t = lambda P, r=.016, c=col, n=6, **q: k.tube(P, r, col=c, n=n, m='metal', gloss=.5, **q)
        wheel(.33, at=rear); wheel(.33, at=front)
        t([bb, seat], .017); t([bb, (.12, 0, .40), neck], .019); t([(-.13, 0, .55), (.08, 0, .58), head], .014); t([head, neck], .021, round=False); t([neck, (.45, 0, .55), front], .015)
        for s in (1, -1): t([(bb[0], s * .02, bb[2]), (-.3, s * .05, .31), (rear[0], s * .055, rear[2])], .010, n=5); t([(seat[0] + .02, s * .015, .72), (rear[0], s * .055, rear[2])], .009, n=4, round=False)
        t([seat, (-.235, 0, .90)], .012, 'silver', round=False); soft(k, .27, .19, .075, (-.25, 0, .895), col='walnut', n=2, m='cloth')
        t([head, (.32, 0, 1.0)], .012, 'silver', round=False); t([(.10, .30, 1.02), (.22, .27, 1.05), (.33, .12, 1.03), (.33, 0, 1.01), (.33, -.12, 1.03), (.22, -.27, 1.05), (.10, -.30, 1.02)], .012, 'silver')
        for s in (1, -1): k.tube([(.08, s * .305, 1.015), (.19, s * .28, 1.045)], .019, col='walnut', n=6, round=False)
        for c, a0, a1 in ((rear, 20, 200), (front, 10, 165)):                              # mudguards
            sweep(k, [(c[0] + .372 * math.cos(a), 0, c[2] + .372 * math.sin(a)) for a in (math.radians(a0 + (a1 - a0) * i / 10) for i in range(11))], [(-.032, -.004), (-.018, .006), (.018, .006), (.032, -.004), (.018, .001), (-.018, .001)], col=col, m='metal', gloss=.5)
        k.cyl(.085, .012, (bb[0], -.045, bb[2]), (90, 0, 0), 'silver', n=14, b=0, mid=True, m='metal'); t([(bb[0], -.05, bb[2]), (.04, -.07, .15)], .010, 'silver', round=False); k.box(.09, .07, .02, (.05, -.11, .13), col='char', b=0); t([(bb[0], .05, bb[2]), (-.14, .07, .43)], .010, 'silver', round=False); k.box(.09, .07, .02, (-.15, .11, .42), col='char', b=0)
        t([(-.20, 0, .20), (-.24, .10, .02)], .010, 'silver', round=False)
        # rack behind, basket in front
        for s in (1, -1): t([(-.30, s * .06, .74), (-.72, s * .06, .74), (rear[0], s * .06, rear[2])], .007, 'char', 4, round=False)
        carton(k, .34, .30, .20, (-.55, 0, .75), 90)
        with k.at(.52, 0, .80):
            for z, a in ((0, .15), (.11, .17), (.22, .19)): k.tube([(a, -a, z), (a, a, z), (-a * .7, a, z), (-a * .7, -a, z)], .008, col='#b98a55', n=4, round=False, closed=True, m='wood')
            for i in range(14): u = i * math.tau / 14; c, s = math.cos(u), math.sin(u); m_ = 1 / max(abs(c), abs(s)); px, py = c * m_, s * m_; px = px * (1 if px > 0 else .7); k.tube([(px * .15, py * .15, 0), (px * .19, py * .19, .22)], .006, col='#b98a55', n=3, round=False, m='wood')
            carton(k, .22, .22, .20, (.02, 0, .02), 12); k.box(.24, .26, .01, (.02, 0, 0), col='#a5794a', b=0)
        k.ball(.045, (.44, 0, .92), k=(1.2, 1, 1), col='silver', n=1, m='metal'); k.ball(.03, (.478, 0, .92), col='lamp', n=1, glow=1, m='led')

def trailer(x, y, rz=0):
    """Hitched to the bicycle and already full."""
    q = random.Random(31)
    with k.at(x, y, lie(x, y) + .02, rz=rz):
        for s in (1, -1):
            with k.at(s * .50, 0, .26, rz=90): wheel(.26, spokes=8)
            k.box(.03, 1.16, .13, (s * .41, 0, .52), col='oak', m='wood', b=.006, seg=1); k.box(.03, 1.16, .13, (s * .41, 0, .67), col='oak', m='wood', b=.006, seg=1, j=.05)
            for yy in (-.52, 0, .52): k.box(.03, .05, .38, (s * .435, yy, .42), col='walnut', m='wood', b=0)
        for yy in (-.58, .58): k.box(.82, .03, .13, (0, yy, .52), col='oak', m='wood', b=.006, seg=1); k.box(.82, .03, .13, (0, yy, .67), col='oak', m='wood', b=.006, seg=1, j=.05)
        k.box(.84, 1.18, .05, (0, 0, .42), col='pine', m='wood', b=.008, seg=1); k.tube([(-.5, 0, .26), (.5, 0, .26)], .016, col='steel', n=5, round=False, m='metal'); k.tube([(0, -.4, .42), (0, .75, .40), (-.02, 1.06, .56), (-.02, 1.26, .72)], .018, col='steel', n=6, m='metal')
        for w, d, h, a, b, z, t in ((.40, .52, .34, -.19, -.26, .47, 2), (.36, .48, .30, .20, -.28, .47, -3), (.38, .44, .28, -.18, .26, .47, -2), (.36, .50, .36, .20, .24, .47, 4), (.44, .40, .30, -.10, -.18, .82, 14), (.34, .30, .26, .20, .20, .84, -12), (.34, .28, .22, -.18, .24, .76, 20), (.30, .26, .20, -.06, -.16, 1.12, -20)): carton(k, w, d, h, (a, b, z), t, q=q)
        k.box(.10, .012, .10, (-.30, -.602, .54), col='red', b=0, glow=.4)
        with k.at(.44, -.5, .5): k.tube([(0, 0, 0), (0, 0, 1.15)], .008, col='cream', n=4, round=False); k.mesh([(0, 0, 1.15), (0, 0, .93), (0, -.30, 1.06)], [(0, 1, 2)], col='orange', m='cloth', mods=[thicken(.012)])


# ---------- the drone ----------
def drone_tower(x, y):
    """A lookout for a delivery drone, with a ring of light to land on."""
    z = 2.75; g = lie(x, y); k.solid(x, y, .5, h=4)
    with k.at(x, y, 0, rz=12):
        k.box(.24, .24, z - g + .4, (0, 0, g - .4), col='oak', m='wood', b=.02, seg=1, sub=.8)
        for a in range(4):
            with k.at(rz=45 + a * 90): k.tube([(.10, 0, z - .95), (.72, 0, z - .06)], .045, col='oak', m='wood', n=6, round=False)
        for a in (0, 90): k.box(1.9, .11, .12, (0, 0, z - .12 - .001 * a), (0, 0, a + 45), 'oak', m='wood', b=.01, seg=1)
        n = 11
        for i in range(n): a = -.94 + 1.88 * (i + .5) / n; l = 2 * math.sqrt(max(.98 ** 2 - a * a, .05)); k.box(1.88 / n - .012, l, .05, (a, 0, z), col='pine', m='wood', b=.006, seg=1, sub=.8, j=.06)
        ring = [(.80 * math.cos(i * math.tau / 28), .80 * math.sin(i * math.tau / 28), z + .055) for i in range(28)]; k.tube(ring, .017, col='signal', n=4, round=False, closed=True, glow=1, m='led')
        with k.at(0, 0, z + .052, rx=-90): marks(k, [(s * .38, 0, .075, .62, 'cream') for s in (1, -1)] + [(0, s * .28, .70, .075, 'cream') for s in (1, -1)])
        for a in (.4, 3.54): k.lamp(.8 * math.cos(a), .8 * math.sin(a), z + .12, 3.0, 'signal', .5, .05, .4)
        with k.at(-.86, .30, z): k.tube([(0, 0, -.3), (0, 0, 1.15)], .020, col='cream', n=6, round=False, m='metal'); wind_sock()
        with k.at(-.16, -.02, g):                                                         # a ladder
            for s in (1, -1): k.tube([(s * .19, -.55, 0), (s * .19, -.98, z + .35 - g)], .022, col='pine', n=5, round=False, m='wood')
            for i in range(8): t = (i + .8) / 9; k.tube([(-.19, -.55 - .43 * t, (z + .35 - g) * t), (.19, -.55 - .43 * t, (z + .35 - g) * t)], .015, col='pine', n=5, round=False, m='wood')
        drone(0, 0, z + .055, 24)

def wind_sock():
    P = [(0, 0, 1.12), (.12, .02, 1.12), (.30, .03, 1.08), (.48, .05, 1.0), (.62, .08, .90)]
    for i, (a, b) in enumerate(zip(P, P[1:])): r = .085 - i * .012; k.tube([a, tuple(Vector(a).lerp(Vector(b), 1.02))], [r, r - .012], col=('orange', 'cream')[i % 2], n=9, round=False, m='cloth')

def drone(x, y, z, rz):
    with moving(k, 'drone', x, y, z, rz):
        carton(k, .42, .34, .24, (0, 0, .03), label=True); k.box(.46, .40, .10, (0, 0, .33), col='white', b=.045, seg=3, gloss=.5); k.box(.28, .26, .05, (0, .02, .42), col='char', b=.024, seg=2, gloss=.6); k.box(.36, .012, .03, (0, -.198, .365), col='orange', b=0); k.ball(.045, (0, -.20, .33), col='glass', n=2, gloss=.95)
        for s in (1, -1):
            k.tube([(s * .23, -.16, .36), (s * .27, -.17, .10), (s * .27, -.22, .012), (s * .27, .22, .012), (s * .27, .17, .10), (s * .23, .16, .36)], .012, col='char', n=5, round=False, m='metal'); k.box(.03, .22, .20, (s * .225, 0, .15), col='char', b=0)
            marks(k, [(s * .13, .38, .05, .026, 'lamp')], -.202, 'led', 1)
        for i, (sx, sy) in enumerate(((1, -1), (-1, -1), (-1, 1), (1, 1))):
            ax, ay = sx * .50, sy * .46; k.tube([(sx * .16, sy * .14, .39), (ax, ay, .43)], .024, col='white', n=6, round=False, gloss=.4); k.cyl(.045, .09, (ax, ay, .39), col='char', n=10, b=.008, seg=1, m='metal')
            k.tube([(ax + .27 * math.cos(a), ay + .27 * math.sin(a), .47) for a in (j * math.tau / 18 for j in range(18))], .013, col='orange', n=4, round=False, closed=True); [k.tube([(ax, ay, .43), (ax + .27 * math.cos(a), ay + .27 * math.sin(a), .47)], .007, col='char', n=3, round=False) for a in (.8 + i, 2.9 + i, 5 + i)]
            with k.node(f'rotor{i + 1}', (ax, ay, .49), (0, 0, 30 + i * 50), 'drone'):
                k.cyl(.022, .03, col='char', n=8, b=0)
                for s in (1, -1): k.mesh([(s * .02, -.014, .022), (s * .02, .014, .014), (s * .13, .026, .012), (s * .235, .012, .016), (s * .235, -.008, .022), (s * .13, -.022, .026)], [(0, 1, 2, 5), (5, 2, 3, 4)], col='graph', mods=[thicken(.006)], gloss=.4)


# ---------- the garden ----------
def sunflower(x, y, h, turn, q):
    z = lie(x, y); lean = q.uniform(-.10, .10); face = q.uniform(8, 30); k.tube([(x, y, z), (x + lean * .4, y, z + h * .5), (x + lean, y - .03, z + h)], .018, col='moss', n=5, m='leaf')
    for i in range(5):
        a = i * 2.3 + q.random(); zz = z + h * (.22 + .13 * i); l = .26 * (1.1 - .10 * i); c, s = math.cos(a), math.sin(a); p = Vector((x + lean * zz / h * .5, y, zz)); V = [p, p + Vector((c * l * .5 - s * .085, s * l * .5 + c * .085, .05)), p + Vector((c * l, s * l, -.06)), p + Vector((c * l * .5 + s * .085, s * l * .5 - c * .085, .05))]; k.mesh([tuple(v) for v in V], [(0, 1, 2, 3)], col='leaf', m='leaf', mods=[thicken(.010)], j=.06)
    with k.at(x + lean, y - .04, z + h, rz=turn, rx=90 - face):
        r = q.uniform(.095, .13); k.lathe([(0, -.03), (r * .7, -.028), (r, 0), (r * .8, .028), (0, .020)], col='#5a3a22', n=10, m='leaf')
        for i in range(13): a = i * math.tau / 13; c, s = math.cos(a), math.sin(a); f = lambda u, v, w: (c * u - s * v, s * u + c * v, w); k.mesh([f(r * .85, -.030, .0), f(r * 1.55, -.036, .018), f(r * 2.1, 0, -.004), f(r * 1.55, .036, .018), f(r * .85, .030, .0)], [(0, 1, 2, 3, 4)], col='#f0b02a', m='leaf', mods=[thicken(.010)], j=.06)

def picket_fence(points, h=.78):
    q = random.Random(9)
    for a, b in zip(points, points[1:]):
        a, b = Vector(a), Vector(b); L = (b - a).length; n = round(L / .155); rz = math.degrees(math.atan2(b.y - a.y, b.x - a.x))
        for i in range(n):
            p = a.lerp(b, (i + .5) / n)
            with k.at(p.x, p.y, lie(p.x, p.y) + .04, rz=rz + q.uniform(-3, 3), ry=q.uniform(-1.6, 1.6)): k.slab([(-.045, 0), (.045, 0), (.045, h - .07), (0, h), (-.045, h - .07)], .022, col=TRIM, m='wood', b=0, j=.03)
        for z in (.20, .56): m = a.lerp(b, .5); k.box(L, .03, .06, (m.x, m.y + .024, (lie(a.x, a.y) + lie(b.x, b.y)) / 2 + z), (0, -math.degrees(math.atan2(lie(b.x, b.y) - lie(a.x, a.y), L)), rz), TRIM, m='wood', b=0)
        for p in (a, b): k.box(.10, .10, h + .16, (p.x, p.y, lie(p.x, p.y) - .05), col=TRIM, m='wood', b=.014, seg=1); k.ball(.065, (p.x, p.y, lie(p.x, p.y) + h + .14), col=TRIM, n=1, m='wood')

def cat(x, y, z, rz):
    """It owns the place."""
    fur, pale = '#d58a48', '#f1e3cf'
    with moving(k, 'cat', x, y, z, rz):
        k.lathe([(0, 0), (.115, .0), (.140, .05), (.135, .13), (.105, .23), (.075, .31), (.05, .35), (0, .36)], col=fur, n=14, m='cloth', smooth=80); k.ball(.075, (0, -.075, .20), k=(1, .8, 1.35), col=pale, n=2, m='cloth')
        for s in (1, -1): k.tube([(s * .045, -.10, .20), (s * .048, -.125, .08), (s * .048, -.15, .018)], [.030] * 13, col=pale, n=6, m='cloth'); k.ball(.034, (s * .048, -.155, .022), k=(1, 1.35, .65), col=pale, n=1, m='cloth'); k.ball(.07, (s * .10, -.02, .055), k=(.7, 1.3, .8), col=fur, n=2, m='cloth')
        with k.at(0, -.05, .405, rx=6):
            k.ball(.088, k=(1.08, .95, .92), col=fur, n=2, m='cloth'); k.ball(.040, (0, -.070, -.022), k=(1.15, .8, .75), col=pale, n=1, m='cloth'); k.ball(.010, (0, -.104, -.008), col='rose', n=1)
            for s in (1, -1): k.cyl(.036, .075, (s * .052, .005, .058), (0, s * 14, 0), fur, n=4, r2=.004, b=0, m='cloth'); k.ball(.0125, (s * .034, -.080, .018), k=(1, .6, 1.2), col='black', n=1, gloss=.9)
        with k.node('cat_tail', (.05, .10, .04), (0, 0, 0), 'cat'): k.tube([(0, 0, 0), (.12, .06, -.01), (.20, -.04, .0), (.17, -.16, .01), (.09, -.21, .02)], [.028] * 25, col=fur, n=6, m='cloth')

def yard():
    mountain(6.05, -2.25); packing_table(1.75, -2.75, -10); ribbon(RIBBON); hand_truck(4.35, -.95, 24)
    conveyor(6.92, -.35, 5.35); order_gate(6.92, .50); shelves(HOUSE[0] + W / 2 + .02, 2.55, 5.45)
    trailer(6.72, 6.45, 3); bicycle(6.55, 8.40, 6); drone_tower(5.2, 11.0); post_box(7.40, -7.35, 16)
    # the stool somebody just got up from, with a hoodie on it
    with k.at(1.6, -3.75, 0, rz=30): k.cyl(.19, .05, (0, 0, .52), col='oak', n=16, b=.012, seg=1, m='wood'); [k.tube([(.10 * math.cos(a), .10 * math.sin(a), .52), (.20 * math.cos(a), .20 * math.sin(a), 0)], .016, col='oak', n=5, round=False, m='wood') for a in (0, 1.57, 3.14, 4.71)]; soft(k, .42, .34, .13, (.02, .02, .55), (4, 6, 20), 'navy', n=2)
    open_carton(k, .52, .44, .34, (.15, -3.55, 0), 24, flaps=(30, 48, 12, 66), fill=None); cat(.15, -3.55, .02, 50)
    q = random.Random(17)
    for w, d, h, x, y, z, t in ((.62, .46, .40, .30, -.55 - .9, 0, 4), (.56, .44, .36, .28, -1.43, .40, -7), (.42, .36, .30, .34, -1.42, .76, 12), (.50, .42, .34, -.34, -1.50, 0, -10), (.38, .34, .28, -.32, -1.52, .34, 8), (.40, .30, .24, 3.35, -.55, 0, 18)): carton(k, w, d, h, (x, y, z), t, q=q)
    skateboard((-.55, -2.85, 0), 74); carton(k, .46, .38, .32, (-.68, -2.89, .13), 80, q=q); carton(k, .34, .30, .24, (-.66, -2.88, .45), 62, q=q); carton(k, .24, .20, .16, (-.36, -2.80, .13), 70, q=q)
    for x, y, h in ((-.75, .02, 1.95), (-1.20, -.10, 2.25), (-1.62, .04, 1.80), (-2.10, -.12, 2.1), (-.98, -.42, 1.55), (-1.85, -.50, 1.65), (-2.6, -.02, 1.9)): sunflower(x, y, h, q.uniform(-20, 35), q)
    foliage(k, [((-1.6 + i * .42, -.62 + .1 * (i % 2), .16), (.30, .24, .22)) for i in range(-3, 4)], 50, .07, ('leaf', 'sage', 'moss'), 12, .7)
    picket_fence([(-4.6, -5.4), (-2.3, -5.7), (-.1, -5.9)]); picket_fence([(-4.6, -5.4), (-4.9, -2.6), (-4.7, .2)])
    right, left = (HOUSE[0] + W / 2 + .30, .12, 3.18), (HOUSE[0] - W / 2 - .30, .12, 3.18); poles = [(4.75, -7.05), (-.75, -5.45)]
    for x, y in poles: k.box(.10, .10, 3.6, (x, y, lie(x, y) - .4), (0, 0, 12), 'walnut', m='wood', b=.012, seg=1); k.ball(.07, (x, y, lie(x, y) + 3.23), col='walnut', n=1, m='wood'); k.solid(x, y, .2, h=3)
    a, b = ((x, y, lie(x, y) + 3.08) for x, y in poles)
    string_lights(k, right, a, .42, every=6, p=.07); string_lights(k, a, b, .40, every=6, p=.07); string_lights(k, b, left, .40, every=7, p=.07); edging([(-1.05, -.9), (-1.15, -3.0), (-.75, -4.7), (.3, -5.75), (2.2, -6.45), (4.6, -6.75), (6.3, -7.0)])

def edging(points):
    """Field stones hold the paving together."""
    q = random.Random(14); P = ease([Vector((*p, 0)) for p in points], k=8); left = 0
    for a, b in zip(P, P[1:]):
        d = b - a; L = d.length
        while left < L:
            p = a + d * (left / L); s = q.uniform(.20, .36); k.box(s, q.uniform(.13, .18), .16, (p.x, p.y, lie(p.x, p.y) - .09), (q.uniform(-5, 5), q.uniform(-5, 5), math.degrees(math.atan2(d.y, d.x)) + q.uniform(-9, 9)), q.choice(('stone', 'stone2', 'stone')), m='stone', b=.035, seg=1, j=.10); left += s + .03
        left -= L

def by_the_sea(s=110.5):
    """Across the road: a bench, a lamp, and the only calm view of the day."""
    x, y, _, t = road_at(s, 4.7)
    with k.at(x, y, ground(x, y) + .02, rz=t + 86, ry=-3): bench(k, 1.5); carton(k, .34, .28, .24, (.38, .02, .46), 14); mug(k, (-.42, -.04, .46), 'orange', 1.2)
    x, y, _, t = road_at(s - 3.0, 4.2)
    with k.at(x, y, ground(x, y), rz=t): lamppost(k, 3.1, r=8, p=.9); gull(k, (0, 0, 3.52), 150)

def facts():
    """What the car bumps into, where trees stand, and where loose parcels lie."""
    k.solid(*HOUSE, W + .2, D + .2, 7); k.solid(6.05, -2.3, 3.1, h=2); k.solid(1.75, -2.75, 2.3, 1.0, 1); k.solid(6.92, 2.6, .8, 5.4, 1); k.solid(6.72, 6.45, 1.1, 1.3, 1.3); k.solid(6.55, 8.4, .6, 1.9, 1.1)
    for x, y, t in ((8.05, -3.1, 20), (8.35, -1.9, -35), (7.95, -4.2, 70), (8.75, -2.9, 10), (8.15, -.7, 50), (8.6, .9, -12), (9.3, -1.3, 34), (7.7, -6.0, 5), (8.35, -5.4, -50), (8.3, 4.6, 24), (7.9, 7.3, -28), (9.9, 2.6, 64), (10.6, -4.0, 15)): k.spot('prop_parcel', x, y, lie(x, y), t)
    for kind, x, y in (('oak', -3.4, 4.6), ('birch', -5.6, .6), ('birch', 1.6, 9.4), ('oak', -1.6, 9.2), ('birch', 16.6, 4.2), ('oak', 15.8, -9.6)): k.spot('tree_' + kind, x, y, lie(x, y))

with k.at(*YARD['at'], YARD['h'], rz=YARD['rz']):
    with k.at(*HOUSE, 0): house()
    slide(); yard(); facts()
by_the_sea()
k.save()
