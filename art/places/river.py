"""The river front of the winter town: nine old storehouses with their feet in the water, jetties, boats, ice, and the lane behind them.

They stand in a crooked row from the bridge (south) to the bank below the church (north). Every house is drawn facing -y, like everything
in the kit, and then turned so that its front gable looks west over the river. Its right side is then the south side.

    python art/places/river.py          writes build/river.npz
"""
from shore import *

QUAY = -41.0                                                                                   # the face of the quay wall
EMPTY = .47                                                                                    # the seed of a window without curtains or plants, so that one sees the goods

@contextmanager
def stand(k, south, north, front, back, base, skew=0., lean=(0., 0.)):
    """Stand where a house stands: its floor is z = 0. Gives its width, its depth, and where the quay wall runs under it."""
    with k.at((front + back) / 2, (south + north) / 2, base, rz=-90 + skew), k.at(rx=lean[0], ry=lean[1]): yield north - south, back - front, QUAY - (front + back) / 2

def storehouse(k, w, d, h, pitch, col, base, seed, doors={}, drop=0., quay=0., stone='f', trim=TRIM, low=.2, **roofing):
    """Walls, corner boards and a snowy roof, on a stone foot or on posts where the house reaches out over the water."""
    walls(k, w, d, h, pitch, col, doors, drop=drop, quay=quay, low=low); corner_boards(k, w, d, h, trim, -drop, -low); roof(k, w, d, h, pitch, trim=trim, seed=seed, **roofing)
    if drop: under_floor(k, w, d, base, drop, quay, seed)
    if stone: footing(k, w, d, base, stone, seed)
    k.solid(0, 0, w + .2, d + .1, h)


# ---------- parts of houses that only stand here ----------
def landing(k, x0, x1, y, deep, z=-.02, rail='flr', posts=None, trim=TRIM, seed=0):
    """A platform in front of a door: planks on braces, or on posts that go down to the height `posts`. rail: the sides with a railing."""
    q = random.Random(seed); n = round((x1 - x0) / .24); e = y - deep
    with Shapes(k) as p:
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            p.box(a + .01, b - .01, e + q.uniform(-.04, .03), y, z - .07, z, tone(TIMBER, .09, q), skip='bulr' if 0 < i < n - 1 else 'bu')
        p.board((x0, e + .08, z - .16), (x1, e + .08, z - .16), .18, .05, (0, -1, 0), tone(POST, .06, q))
        for x in (x0 + .10, (x0 + x1) / 2, x1 - .10) if x1 - x0 > 2.4 else (x0 + .10, x1 - .10):
            if posts is None: p.beam((x, y + .02, z - .80), (x, e + .14, z - .10), .09, .10, tone(TIMBER, .06, q) * .8)
            else: p.log((x + q.uniform(-.05, .05), e + .12, posts), (x, e + .12, z - .08), .09, tone(POST, .08, q), n=5, caps=(0, 0))
        A, B, C, D = (x0 + .05, y - .04, z), (x0 + .05, e + .06, z), (x1 - .05, e + .06, z), (x1 - .05, y - .04, z)
        for s, line in (('l', [A, B]), ('f', [B, C]), ('r', [C, D])):
            if s in rail: railing(p, line, .84, trim, seed + ord(s), snow=True)
        p.drift(x0 + (x1 - x0) * .24, y - deep * .60, z - .01, (x1 - x0) * .44, deep * .66, .13, seed=seed, n=10)
        p.drift(x1 - (x1 - x0) * .15, y - deep * .42, z - .01, (x1 - x0) * .26, deep * .74, .16, seed=seed + 1, n=9)
        p.icicles((x0 + .05, e + .03, z - .22), (x1 - .05, e + .03, z - .22), 3.5, .40, seed)

def double_door(k, x, z, w, h, y, col, trim=TRIM, seed=0, turn=(0, 0), brace=True):
    """Two leaves in one frame."""
    with Shapes(k) as p:
        for s in (-1, 1): p.board((x + s * (w / 2 + .06), y, z), (x + s * (w / 2 + .06), y, z + h), .12, .07, (0, -1, 0), tone(trim, .03), ends=(0, 0))
        p.board((x - w / 2 - .18, y, z + h + .07), (x + w / 2 + .18, y, z + h + .07), .14, .09, (0, -1, 0), tone(trim, .03))
        p.ridge([(x + (w / 2 + .14) * u, y - .05, z + h + .135) for u in (-1, -.3, .4, 1)], .11, .08, seed)
    for s, t in zip((-1, 1), turn): plank_door(k, x + s * w / 4, z, w / 2 - .01, h, y, col, trim, s, t, brace, posts=False, seed=seed + s)

def low_window(k, x, z, y, w=.58, h=.42, room='shed'):
    """A wide pane just above the water, which carries its light out over the river."""
    pane(k, x, z, w, h, 2, 1, y, room, sill=False, cap=False, snow=False, fw=.09)

def hoist(k, name, z, y, out=1.0, drop=1.7, seed=0):
    """A beam that sticks out of the gable, with a wheel, a rope and a crate that can swing (its own node)."""
    e = y - out + .12
    with Shapes(k) as p:
        p.beam((0, y + .1, z), (0, y - out, z), .15, .17, POST); p.beam((0, y - .02, z - .50), (0, y - out * .55, z - .06), .09, .09, POST)
        p.drift(0, y - out * .55, z + .08, .19, out * .95, .14, seed=seed, n=8, sharp=4)
        p.log((-.04, e, z - .20), (.04, e, z - .20), .10, 'char', m='metal', n=8, caps=(1, 1))
    a = k.point(0, e - .10, z - .20); r = k.direction(1, 0)
    with k.node(name, a, (0, 0, math.degrees(math.atan2(r[1], r[0])))), Shapes(k) as p:
        p.log((0, 0, 0), (0, 0, -drop), .018, 'hay', m='cloth', n=3, caps=(0, 0)); c = -drop - .36
        for sx in (-1, 1):
            for sy in (-1, 1): p.log((0, 0, -drop + .02), (sx * .27, sy * .19, c), .013, 'hay', m='cloth', n=3, caps=(0, 0))
        crate(p, 0, 0, c - .36, .60, .44, .36, full='hay', seed=seed, snow=.08); p.box(-.29, .29, -.21, .21, c - .35, c - .30, '#8a5f38', skip='tfblr')

def fish(l):
    """A fish of length l in flat convex pieces, as (u, v) from its middle, its nose toward +u: the body, two halves of the tail, a fin on its back, and one on its side."""
    body = [(l * (.14 + .36 * math.cos(a)), l * .19 * math.sin(a)) for a in (i * math.tau / 10 for i in range(10))]
    fins = ((-.16, 0), (-.50, .20), (-.40, 0)), ((-.16, 0), (-.40, 0), (-.50, -.20)), ((.24, .16), (.02, .31), (-.03, .14)), ((.16, -.01), (.0, .05), (-.02, -.09))
    return [body] + [[(l * u, l * v) for u, v in f] for f in fins]

def name_board(k, words, x, y, z, w, h=.44, col=TRIM, ink=DEEP, size=.33, at=0.):
    """A shop's name in letters that can be read from the road, on a wall that faces -y. at: how far to the right of the board's middle the word stands."""
    with Shapes(k) as p: p.box(x - w / 2, x + w / 2, y - .05, y, z, z + h, col, skip='bu'); p.ridge([(x + w / 2 * u, y - .05, z + h - .005) for u in (-1, -.4, .3, 1)], .12, .08, len(words))
    k.text(words, size, .02, (x + at, y - .06, z + h / 2), col=ink, m='wood', font='wide', space=1.08)

def hanging_sign(k, x, y, z, kind, out=.78):
    """An iron arm over the street with a sign everybody understands: a fish for the fishmonger, a cup of cocoa for the chocolate shop."""
    c = y - out * .62
    with Shapes(k) as p:
        p.beam((x, y, z), (x, y - out, z), .035, .035, 'char', 'metal'); p.beam((x, y, z - .34), (x, y - out * .45, z - .02), .025, .025, 'char', 'metal', caps=(0, 0))
        p.ridge([(x, y - out * f, z + .015) for f in (.05, .35, .7, 1.)], .08, .06, 3)
        def plate(outline, t, col):                                                            # cut from sheet iron and painted, it is read from both ends of the lane
            n = len(outline); V = [(x + e * t, c - .02 - u, z + v) for e in (-1, 1) for u, v in outline]
            p.put(V, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i + n, (i + 1) % n + n, (i + 1) % n, i) for i in range(n)], col, 'metal', gloss=.3)
        def hang(low, *at): [p.beam((x, c - .02 - u, z), (x, c - .02 - u, z - low), .02, .02, 'char', 'metal', caps=(0, 0)) for u in at]
        if kind == 'fish':
            body, *tail, back, side = [[(u, v - .33) for u, v in part] for part in fish(.84)]; hang(.20, .0, .26)
            plate(body, .030, '#e6edf2'); [plate(part, .022, '#e0662f') for part in (*tail, back)]; plate(side, .042, '#e0662f')
            plate([(.29 + .036 * math.cos(a), .036 * math.sin(a) - .295) for a in (i * math.tau / 6 for i in range(6))], .042, 'char')
        else:
            hang(.20, -.20, .20); plate([(-.25, -.20), (-.20, -.46), (-.10, -.54), (.10, -.54), (.20, -.46), (.25, -.20)], .030, '#f3e7d3')
            plate([(-.27, -.13), (-.27, -.21), (.27, -.21), (.27, -.13), (.13, -.08), (-.10, -.07)], .042, '#8a4a28'); plate([(-.33, -.60), (.33, -.60), (.26, -.54), (-.26, -.54)], .036, '#2b8a8a')
            p.rope([(x, c - .02 + v, z + h) for v, h in ((-.22, -.26), (-.33, -.25), (-.37, -.33), (-.32, -.42), (-.19, -.43))], .032, '#f3e7d3', 4, 'metal', 2, up=(1, 0, 0))

def goods(k, x, z, y, things):
    """What lies in a shop window: flat shapes in front of the warm glass, because that is how one sees them from the dark street."""
    with Shapes(k) as p:
        def cut(u, points, col, out=.020): p.put([(x + u + a, y - out, z + b) for a, b in points], [tuple(range(len(points)))], col)
        def half(w, h, at=(0, 0)): return [(at[0] + w / 2 * math.cos(i * math.pi / 6), at[1] + h * math.sin(i * math.pi / 6)) for i in range(7)]
        for u, kind in things:
            if kind == 'catch':                                                                # three fish on a heap of ice
                cut(u, half(1.0, .20), '#9cc3dc', .016)
                for i, (a, b, turn, col, fin) in enumerate(((-.23, .15, 9, '#c4553a', '#8f3524'), (.24, .14, -8, '#3f6c8c', '#294a66'), (.0, .30, 4, '#6f8a3f', '#c4553a'))):
                    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
                    for j, f in enumerate(fish(.46)[:4]): cut(u + a, [(m * c - n * s, b + m * s + n * c) for m, n in f], fin if j else col, .024 + .004 * i - .002 * (j > 0))
            elif kind == 'smoked':                                                             # and four that hang by their tails, golden from the smoke
                p.log((x - .52, y - .02, z + 1.0), (x + .52, y - .02, z + 1.0), .018, 'char', m='metal', n=4)
                for a in (-.39, -.13, .13, .39): [cut(u + a, [(n, .82 - m) for m, n in f], '#a8652a' if j else '#c07a30', .022 - .002 * (j > 0)) for j, f in enumerate(fish(.36)[:4])]
            elif kind == 'cake':
                cut(u, [(-.07, 0), (.07, 0), (.02, .03), (.02, .11), (-.02, .11), (-.02, .03)], TRIM); cut(u, [(-.17, .11), (.17, .11), (.17, .135), (-.17, .135)], TRIM)
                cut(u, [(-.13, .135), (.13, .135), (.13, .25), (-.13, .25)], '#5b2c1c'); cut(u, half(.27, .07, (0, .25)), '#f3dcd0'); cut(u, half(.06, .06, (0, .31)), '#c9283c', .022)
            elif kind == 'pralines':
                [cut(u + (i - (2 - j) / 2) * .105, half(.10, .085, (0, .03 + j * .08)), '#5b2c1c' if (i + j) % 2 else '#7d4527', .020 + .002 * j) for j in range(3) for i in range(3 - j)]
                cut(u, [(-.17, 0), (.17, 0), (.17, .03), (-.17, .03)], 'gold')

def log_walls(k, w, d, h, pitch, col=SILVER, seed=0):
    """Squared gray logs that cross at the corners, and boards in the gables."""
    q = random.Random(seed); n = round(h / .23); r = h / n; rise = math.tan(math.radians(pitch)) * w / 2
    with Shapes(k) as p:
        for turn, W, D, shift in ((0, w, d, 0), (180, w, d, 0), (90, d, w, .5), (-90, d, w, .5)):
            c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn)); at = lambda u, v, z: (u * c - v * s, u * s + v * c, z)
            for i in range(n + (shift == 0)):
                z = r * (i + shift) + (0 if shift else .04)
                if z >= h: continue
                e, c1 = r / 2 - (.002 if shift else .015), tone(col, .06, q); p.rail([at(-W / 2 - .17, -D / 2 + .05, z), at(W / 2 + .17, -D / 2 + .05, z)], 2 * e, .20, c1, sides='tlr', up=at(0, -1, 0))
                if not shift: m = z + r / 2; p.put([at(s * (W / 2 + .02), -D / 2 - .01, v) for s, v in ((-1, m - .03), (1, m - .03), (1, m + .03), (-1, m + .03))], [(0, 1, 2, 3)], lin(col) * .28)    # moss
                # the ends that stick out have a back
                for a, b in ((-W / 2 - .17, -W / 2), (W / 2, W / 2 + .17)):
                    p.put([at(b, -D / 2 + .15, z - e), at(a, -D / 2 + .15, z - e), at(a, -D / 2 + .15, z + e), at(b, -D / 2 + .15, z + e)], [(0, 1, 2, 3)], c1)
            if not shift: p.flat([(-W / 2, h - .06), (W / 2, h - .06), (W / 2, h), (0, h + rise), (-W / 2, h)], lambda u, v: at(u, -D / 2 - .03, v), tone(col, .03, q) * .85, 'boards')


# ---------- the row, from the bridge to the north ----------
def fish_shop(k):
    """The first house after the bridge sells fish and has a terrace over the water. Its name looks toward the bridge."""
    base = 2.55
    with stand(k, -17.5, -14.0, -41.3, -37.95, base, 1.0, (.4, -.6)) as (w, d, _):
        f, b, side = -d / 2, d / 2, -w / 2; storehouse(k, w, d, 2.5, 46, RED, base, 1, dict(f=[(-.45, .45, 0, 1.85)], b=[(.24, 1.12, 0, 1.88)]), stone='fr', snow=.32)
        house_door(k, 0, .88, 1.83, f, room='shop', step=0); [pane(k, x, .72, .62, .96, y=f, room='shop') for x in (-1.13, 1.13)]; pane(k, 0, 2.86, .66, .72, y=f)
        barn_lamp(k, 0, f, 2.46, p=.85); landing(k, -1.72, 1.72, f, 1.35, posts=-.6 - base, seed=4); low_window(k, .95, -1.32, f - .08)
        with k.at(rz=90):
            name_board(k, 'KALA', 0, side, 1.65, 2.35, .46, size=.37, at=-.38)
            with Shapes(k) as p: [p.put([(.70 + u, side - .062 - .004 * (i == 0), 1.88 + v) for u, v in f], [tuple(range(len(f)))], '#2b6f7c') for i, f in enumerate(fish(.62)[:4])]
            [pane(k, x, .46, .68, .84, y=side, room='shop', cap=False) for x in (-.92, .92)]; barn_lamp(k, 0, side, 1.44, .36, .8)
        with k.at(rz=180):                                                                     # the lane side
            house_door(k, .68, .86, 1.86, -b, room='shop', step=0, seed=2); pane(k, -.72, .62, 1.12, 1.10, 3, 2, -b, 'shop', inside=EMPTY); barn_lamp(k, 0, -b, 2.42, p=.7)
            goods(k, -.72, .62, -b - .015, ((0, 'catch'), (0, 'smoked')))
            hanging_sign(k, -1.45, -b, 2.60, 'fish'); pane(k, 0, 2.90, .56, .60, y=-b, cap=False)
        chimney(k, .62, .45, 3.3, 1.95, .52, seed=1)

def net_shed(k):
    """Small and black with tar, set back from the edge, with room for nets and barrels in front."""
    base = 2.5
    with stand(k, -13.25, -10.75, -40.15, -37.65, base, -2.2, (.8, 1.0)) as (w, d, _):
        f = -d / 2; storehouse(k, w, d, 1.75, 41, TAR, base, 2, dict(f=[(-.78, .02, 0, 1.55)], b=[(-.05, .75, 0, 1.5)]), stone='', trim=WORN, over=.28, front=.36, snow=.28)
        plank_door(k, -.38, 0, .80, 1.52, f, '#8a4a33', WORN, seed=3); pane(k, .66, .72, .50, .56, y=f, room='shed', trim=WORN, cap=False)
        bracket_lantern(k, .20, f, 1.80); pane(k, 0, 2.0, .40, .40, 1, 1, f, 'shed', trim=WORN, cap=False, snow=False)
        with Shapes(k) as p: oars(p, 1.02, f, 0, 2, 5)
        with k.at(rz=180):
            plank_door(k, .35, 0, .78, 1.48, f, '#8a4a33', WORN, 1, seed=5); pane(k, -.66, .80, .46, .50, y=f, room='shed', trim=WORN, cap=False)
            bracket_lantern(k, -.20, f, 1.72, p=.6)

def great_store(k):
    """The biggest one: built out over the water, with a loading door, a loft hatch and a crate on the hoist."""
    base, drop = 2.5, 1.35
    with stand(k, -10.15, -5.75, -42.15, -37.6, base, .7, (-.5, .5)) as (w, d, quay):
        f = -d / 2; storehouse(k, w, d, 3.25, 40, DEEP, base, 3, dict(f=[(-.92, .92, 0, 1.95), (-.46, .46, 2.92, 3.95)], b=[(-1.32, .52, 0, 1.92)]), drop, quay, '', snow=.36, front=.56, over=.40, sag=.08)
        double_door(k, 0, 0, 1.80, 1.92, f, RED, seed=6); k.window(0, 2.94, .90, .98, f - .004, 'shed', 1, spill=1.3)
        [plank_door(k, s * .46, 2.94, .45, .98, f, RED, hinge=s, turn=112 + 10 * s, brace=False, posts=False, seed=8 + s) for s in (-1, 1)]
        with Shapes(k) as p: [p.board((-.62, f, z), (.62, f, z), .13, .07, (0, -1, 0), TRIM) for z in (2.86, 4.00)]
        for x in (-1.60, 1.60): pane(k, x, .82, .56, .74, y=f, room='shed'); low_window(k, x * .95, -.98, f)
        low_window(k, 0, -.98, f); hoist(k, 'hoist1', 4.42, f, 1.05, 1.85, 4); barn_lamp(k, 0, f, 2.52, .46, 1.); landing(k, -1.42, 1.42, f, 1.0, rail='lr', posts=-.6 - base, seed=6)
        with k.at(rz=180):                                                                     # the lane side
            double_door(k, -.40, 0, 1.80, 1.90, f, RED, seed=10); pane(k, 1.42, .90, .60, .78, y=f, room='shed'); pane(k, 0, 3.15, .62, .74, y=f, room='shed', cap=False); barn_lamp(k, -.4, f, 2.50, p=.8)
            with Shapes(k) as p: ladder(p, (-2.05, f - .08, 2.72), (.45, f - .08, 2.76), .32, seed=2)

def chocolate_shop(k):
    """The ochre one, steep and neat, with a shop on the lane."""
    base = 2.5
    with stand(k, -4.4, -1.4, -41.25, -38.1, base, -1.3, (.3, -.9)) as (w, d, _):
        f = -d / 2; storehouse(k, w, d, 2.65, 50, OCHRE, base, 4, dict(b=[(-1.14, -.24, 0, 1.9)]), stone='flr', snow=.30)
        for x in (-.72, .72): pane(k, x, .66, .66, 1.08, 2, 3, f)
        pane(k, 0, 2.72, .60, .88, 2, 2, f); barn_lamp(k, 0, f, 2.36, p=.8); low_window(k, -.55, -1.30, f - .08, room='home')
        with Shapes(k) as p:                                                                   # flower boxes with spruce twigs for the winter
            q = random.Random(4)
            for x in (-.72, .72):
                p.box(x - .42, x + .42, f - .30, f - .06, .28, .48, RED, skip='bu')
                for i in range(9):
                    tip = (x - .42 + .84 * i / 8 + q.uniform(-.05, .05), f - .18 - q.uniform(.02, .14), .62 + q.uniform(0, .10))
                    p.log((x - .34 + .68 * i / 8, f - .18, .44), tip, .05, tone('spruce', .12, q), m='leaf', n=3, k2=.2, caps=(0, 0))
        with k.at(rz=180):
            house_door(k, -.70, .84, 1.86, f, col=DEEP, room='shop', step=0, seed=3); pane(k, .58, .56, 1.18, 1.14, 3, 2, f, 'shop', inside=EMPTY); goods(k, .58, .56, f - .015, ((-.39, 'cake'), (0, 'pralines'), (.39, 'cake')))
            name_board(k, 'SUKLAA', 0, f, 2.10, 2.1, .42, DEEP, 'gold', .30); hanging_sign(k, 1.28, f, 2.50, 'cup'); pane(k, 0, 3.02, .52, .62, y=f, cap=False)
        with k.at(rz=90): bracket_lantern(k, -.5, -w / 2, 1.95, p=.7)                          # it lights the steps between the houses
        chimney(k, -.55, .35, 3.6, 2.0, .48, seed=2)

def boat_store(k):
    """Low, wide and faded. Under its floor is a dock with a light on, and the snow has slid off one side of the roof."""
    base, drop = 2.5, 2.1
    with stand(k, -.5, 3.35, -41.95, -37.7, base, 1.8, (.2, 1.1)) as (w, d, quay):
        f = -d / 2; walls(k, w, d, 1.9, 35, FADED, dict(f=[(-1.32, .24, 0, 1.68), (-1.05, 1.05, -2.02, -.92)], b=[(-.46, .46, 0, 1.66)]), drop=drop, quay=quay, low=.2)
        corner_boards(k, w, d, 1.9, WORN, -drop, -.2); roof(k, w, d, 1.9, 35, trim=WORN, seed=5, bare=(0, .46), snow=.33, sag=.10, front=.50)
        k.solid(0, 0, w + .2, d + .1, 2)
        k.window(0, -2.08, 2.1, 1.16, f + .02, 'shed', 1, spill=1.6); double_door(k, -.54, 0, 1.54, 1.65, f, '#8f3d2e', WORN, 12); low_window(k, 1.05, .72, f, .60, .60)
        pane(k, 0, 2.18, .52, .50, y=f, room='shed', trim=WORN, cap=False); bracket_lantern(k, .46, f, 1.86); landing(k, -1.5, .5, f, .62, rail='', seed=9)
        with Shapes(k) as p:                                                                   # the frame of the dock
            for s in (-1, 1): p.board((s * 1.13, f, -2.6), (s * 1.13, f, -.90), .16, .09, (0, -1, 0), WORN, ends=(0, 0))
            p.board((-1.30, f, -.84), (1.30, f, -.84), .17, .11, (0, -1, 0), WORN)
            [p.board((s * 1.05, f, -1.34), (s * .62, f, -.92), .10, .08, (0, -1, 0), WORN, ends=(0, 0)) for s in (-1, 1)]
            p.icicles((-1.2, f - .10, -.93), (1.2, f - .10, -.93), 4, .42, 5)
            lifebuoy(p, 1.12, f, 1.88, .33)
        with k.at(rz=180):
            plank_door(k, 0, 0, .90, 1.64, f, '#8f3d2e', WORN, seed=15); pane(k, -1.18, .74, .56, .62, y=f, room='shed', trim=WORN, cap=False)
            bracket_lantern(k, .68, f, 1.78, p=.6)
            with Shapes(k) as p: oars(p, 1.05, f, 0, 3, 9)

def log_store(k):
    """A gray log house on corner stones, older than all the others."""
    base = 2.8
    with stand(k, 4.5, 7.05, -40.35, -37.75, base, -2.6, (-.6, -.8)) as (w, d, _):
        f = -d / 2 - .06; log_walls(k, w, d, 1.84, 34, seed=6); roof(k, w, d, 1.84, 34, trim='#7f8796', seed=6, over=.36, front=.60, snow=.32, sag=.09); k.solid(0, 0, w + .3, d + .3, 2)
        with Shapes(k) as p: [p.box(x - .24, x + .24, y - .24, y + .24, -.62, 0, tone(STONE, .08) * 1.1, 'stone', skip='u') for x in (-w / 2 + .16, w / 2 - .16) for y in (-d / 2 + .16, d / 2 - .16)]
        plank_door(k, .42, .04, .76, 1.42, f, '#6d7686', '#b3bac6', seed=17, brace=False); pane(k, -.62, .66, .46, .48, y=f - .04, room='shed', trim='#c9ced8', cap=False)
        bracket_lantern(k, -.14, f - .04, 1.72)
        with k.at(rz=180): pane(k, .2, .66, .50, .50, y=f - .04, room='shed', trim='#c9ced8', cap=False); bracket_lantern(k, -.55, f - .04, 1.62, p=.6)

def tall_house(k):
    """Slim and tall. Someone lives here now: warm windows on three floors and a walkway over the water."""
    base, drop = 2.8, 1.25
    with stand(k, 7.8, 11.05, -41.85, -37.6, base, .9, (.4, -.6)) as (w, d, quay):
        f = -d / 2; storehouse(k, w, d, 3.75, 50, WARM, base, 7, dict(f=[(.52, 1.36, 0, 1.86)], b=[(-.45, .45, 0, 1.9)]), drop, quay, '', snow=.32, front=.50, over=.36)
        house_door(k, .94, .82, 1.84, f, col='duck', step=0, seed=4); [pane(k, x, .66, .60, 1.04, 2, 3, f) for x in (-1.02, -.10)]
        [pane(k, x, 2.44, .64, 1.00, 2, 3, f) for x in (-.76, .76)]; pane(k, 0, 4.22, .50, .60, y=f, cap=False)
        [low_window(k, x, -.92, f, room='home') for x in (-.85, .75)]
        barn_lamp(k, .94, f, 2.18, p=.7); landing(k, -1.80, 1.80, f, 1.05, posts=-.6 - base, seed=12)
        with k.at(rz=90): pane(k, -1.15, .70, .58, .92, 2, 2, -w / 2); pane(k, .6, 2.36, .54, .84, 2, 2, -w / 2, cap=False)
        with k.at(rz=-90): [pane(k, x, z, .58, .92, 2, 2, -w / 2) for x, z in ((-1.0, .74), (.75, .74), (-.1, 2.42))]          # the side you see on the way down to the river
        with k.at(rz=180):
            house_door(k, 0, .86, 1.86, f, .06, 'duck', seed=5); [pane(k, x, .82, .56, .96, y=f) for x in (-1.08, 1.08)]; [pane(k, x, 2.55, .60, .90, y=f) for x in (-.72, .72)]; barn_lamp(k, 0, f, 2.30, p=.7)
        chimney(k, .55, .5, 5.0, 2.15, .54, seed=3)

def little_store(k):
    """Past the end of the quay and lower down, below the wooden stair to the church."""
    base = 1.6
    with stand(k, 11.95, 14.60, -42.3, -39.8, base, 3.0, (.7, .9)) as (w, d, _):
        f = -d / 2; storehouse(k, w, d, 1.9, 43, OLD, base, 8, dict(f=[(-.88, .0, 0, 1.6)]), stone='frl', snow=.31, back=.12)
        plank_door(k, -.44, 0, .84, 1.57, f, RED, seed=19); pane(k, .70, .66, .56, .70, y=f, room='shed'); pane(k, 0, 2.10, .46, .46, y=f, room='shed', cap=False)
        bracket_lantern(k, .16, f, 1.78, p=.6); landing(k, -1.12, .30, f, .85, rail='r', posts=-.6 - base, seed=14)
        for turn in (90, -90):
            with k.at(rz=turn): pane(k, -.2, .66, .54, .64, y=-w / 2, room='shed', cap=False)

def boathouse(k):
    """The last one has its doors down at the ice, one of them ajar, and a slip for hauling boats."""
    base = .95
    with stand(k, 16.0, 19.1, -42.4, -39.75, base, -3.5, (.3, -.7)) as (w, d, _):
        f = -d / 2; storehouse(k, w, d, 1.95, 39, FADED, base, 9, dict(f=[(-1.05, 1.05, 0, 1.78)]), stone='frl', trim=WORN, snow=.33, front=.52, back=.12, sag=.09)
        k.window(0, .02, 2.08, 1.74, f + .01, 'shed', 1, spill=1.5)
        double_door(k, 0, 0, 2.08, 1.75, f, '#7d3428', WORN, 21, (64, 0)); pane(k, 0, 2.18, .48, .42, 2, 1, f, 'shed', trim=WORN, cap=False); bracket_lantern(k, 1.34, f, 1.66)
        with k.at(rz=-90):
            pane(k, .45, .72, .60, .62, y=-w / 2, room='shed', trim=WORN, cap=False)
            with Shapes(k) as p: oars(p, -.75, -w / 2, -.1, 2, 11)
        with Shapes(k) as p:                                                                   # the slip
            q = random.Random(9); a, b = Vector((0, f - .05, -.05)), Vector((0, f - 2.7, -1.12)); n = 10
            [p.beam(a + Vector((s, 0, -.05)), b + Vector((s, 0, -.05)), .13, .15, tone(POST, .06, q)) for s in (-.66, .66)]
            for i in range(n): c = a.lerp(b, (i + .5) / n); p.beam(c - Vector((.90, 0, 0)), c + Vector((.90, 0, 0)), .14, .07, tone(TIMBER, .10, q))


# ---------- the quay ----------
def quay_wall(k):
    """Rough granite with a thick edge of snow, iron rings, bollards, and steps down to the water."""
    q = random.Random(12)
    with Shapes(k) as p:
        for a, b in ((11.3, -1.5), (-5.8, -14.1), (-17.4, -18.95)): stonework(p, (QUAY, a), (QUAY, b), -.7, 2.30, int(a * 7))
        stonework(p, (-39.75, 11.3), (QUAY, 11.3), .2, 2.30, 90)
        for a, b in ((-18.95, -17.6), (-14.0, -10.2), (-1.3, -.6), (3.4, 7.8)): n = max(2, round((b - a) / .9)); p.bank([(QUAY + .24, a + (b - a) * i / n, 2.30) for i in range(n + 1)], .60, .27, int(b * 5))
        # trodden snow from the edge to where the ground is as high as the quay. There it dives under it, or strokes from below would come through
        def across(y): e = -38.4 if y < 8.4 else -37.75; return [(x, y, max(g(x, y) + .06, 2.36 + .05 * (x + 41)) + .02 * math.sin(x * 4 + y * 2.1)) for x in (-40.7, -40.1, -39.5, e - .45)] + [(e, y, g(e, y) - .14)]
        for a, b in ((-18.95, -5.75), (-4.40, 11.3)): n = round((b - a) / .9); p.grid([across(a + (b - a) * i / n) for i in range(n + 1)], 'snow')
        for y in (-12.6, 4.9, 6.7): p.rope([(QUAY - .13, y + .15 * math.cos(w), 1.45 + .15 * math.sin(w)) for w in (i * math.tau / 8 for i in range(8))], .026, 'char', 4, 'metal', 0, True, up=(1, 0, 0))
        for y in (-18.35, -11.6, 3.8): bollard(p, -40.55, y, 2.36, int(y))
        # granite steps between two houses, with a rope to hold on to
        x0, x1, y0, y1, n = -39.4, -41.35, -5.78, -4.36, 9; at = lambda i: x0 + (x1 - x0) * i / n
        for i in range(n):
            z = 2.42 + (.50 - 2.42) * (i + 1) / n; p.box(at(i + 1), at(i) + .04, y0, y1, z - .30, z, tone(q.choice(ROCKS), .05, q), 'stone', skip='rfbu')
            e = q.choice((-1, 1)); p.drift((at(i) + at(i + 1)) / 2, (y0 + y1) / 2 + e * .40, z - .01, .25, q.uniform(.45, .65), .09, seed=i, n=7, sharp=4)
        stonework(p, (QUAY + .04, y1), (x0, y1), -.6, 2.42, 95, rocks=.3); stonework(p, (x0, y0), (QUAY + .04, y0), -.6, 2.42, 96, rocks=.3)
        p.rope([(x0 - .1, y1 - .08, 3.26), (-40.4, y1 - .08, 2.22), (x1 + .1, y1 - .08, 1.40)], .025, 'hay', 4)
    k.solid(-40.85, -18.2, .3, 1.5, h=.8); k.solid(-40.9, 3.95, .3, 1.2, h=.8)

def waterside(k):
    """Crooked jetties just above the water, what lies on them, and lanterns on their tallest posts."""
    decks = (jetty(k, (-42.35, -18.1), (-42.0, -11.0), 1.70, .52, 1, {(1, -1), (3, -1)}),
             jetty(k, (-43.25, -10.95), (-42.95, -6.0), 1.40, .42, 2, {(0, -1), (2, -1)}, sag=.09),
             jetty(k, (-42.0, -5.75), (-42.3, -.95), 1.50, .48, 3, {(2, -1)}),
             jetty(k, (-41.15, 3.95), (-46.6, 4.80), 1.20, .50, 4, {(0, -1), (3, 1), (2, -1)}, sag=.10),
             jetty(k, (-42.75, 7.35), (-42.45, 11.6), 1.30, .44, 6, {(2, -1)}, sag=.08))
    for at, candles in zip(decks, (((1.1, -.62), (3.3, -.60), (5.9, -.62)), ((1.15, -.48), (3.55, -.46)), ((.55, -.52), (4.45, -.50)), ((2.6, .38), (4.95, -.36)), ((.65, -.42), (3.45, -.44)))):
        for u, v in candles: ice_lantern(k, *at(u, v), 1., 0, far=True)                        # candles in ice along the edge, their light doubled by the water
    for x, y, p_ in ((-43.55, 17.35, 0), (-44.55, 16.35, .6), (-45.10, 15.05, 0)): ice_lantern(k, x, y, .06, 1.1, p_)
    for y in (4.75, 7.25): ice_lantern(k, -40.62, y, 2.45, 1., 0, far=True)
    steps(k, (-41.45, -10.55, 2.42), (-41.45, -12.75, .56), .85, 3, 'r'); q = random.Random(41)
    with Shapes(k) as p:
        p.box(-41.95, -40.95, -10.66, -10.17, 2.32, 2.42, TIMBER, skip='u'); ladder(p, (-41.40, 3.95, .30), (-41.05, 3.95, 3.25), .42, seed=8)
        crate(p, -42.55, -11.75, .52, .66, .48, .36, 6, full='hay', seed=2); crate(p, -42.62, -12.45, .52, .60, .46, .34, 16, 'duck', 4)
        rope_coil(p, -42.80, -17.2, .52, .24); barrel(p, -42.72, -1.55, .48, seed=3); crate(p, -42.0, -1.35, .48, .66, .48, .36, 95, seed=7)
        crate(p, -42.02, -1.38, .84, .60, .44, .32, 80, '#a9774c', 8); rope_coil(p, -45.9, 4.7, .50, .22); crate(p, -42.75, 8.1, .44, .62, .46, .34, 85, 'mustard', 9)
        # in front of the net shed, on the quay, and in the gaps between the houses
        barrel(p, -40.35, -13.62, 2.42, .30, .82, seed=1); barrel(p, -40.62, -10.95, 2.42, .27, .74, '#7f4a3a', 5)
        crate(p, -40.55, -11.95, 2.42, .60, .44, .34, 88, full='slate', seed=10); barrel(p, -40.2, -.95, 2.42, .29, .80, seed=6)
        net(p, (-40.75, 7.35, 4.05), (-40.75, 5.75, 3.95), 1.15, 4)
        for y in (7.40, 5.70): p.log((-40.75, y, 2.25), (-40.75, y, 4.20), .05, TIMBER, n=5); p.drift(-40.75, y, 4.19, .16, .16, .10, n=7, sharp=2)
        # poles for mooring, set by eye over a hundred years
        for x, y, h, lean in ((-47.4, -8.9, 1.9, .10), (-46.7, -4.2, 1.3, -.12), (-47.2, 1.4, 1.7, .08), (-46.0, 9.2, 1.5, -.08), (-46.3, -19.2, 1.5, .05), (-43.6, 13.6, 1.2, .10)):
            p.log((x, y, -1.4), (x + lean, y + lean * .7, h), .115, tone(POST, .10, q), n=6, segs=2)
            p.drift(x + lean, y + lean * .7, h - .01, .30, .30, .17, n=7, sharp=2)
            p.drift(x, y, .01, .62, .56, .06, n=8, sharp=2, seed=int(y * 3), col='ice', m='ice', thin=True)
    with k.at(-40.35, -13.62, 2.42, rz=-90), k.at(0, .75): firewood(k, .70, 1.45, 1.1, 3)
    with k.at(-40.35, 7.42, 2.75, rz=-90): firewood(k, .66, 1.25, 1.0, 5)
    with k.at(-42.25, -3.55, .48, rz=93): boat_on_trestles(k, Hull(3.2, 1.25, .48), [(0, .42, RED), (.42, 1, 'duck')], seed=7, high=.36)
    with k.at(-41.6, 21.0, max(g(-41.6, 21.0), .1), rz=30): boat_on_trestles(k, Hull(3.4, 1.30, .50), [(0, .5, TAR), (.5, 1, 'mustard')], seed=8, high=.30)
    for v in ((-43.15, -13.35, 1.22), (-43.98, -6.05, 1.10), (-46.72, 5.52, 1.18), (-43.25, 11.5, 1.12)): small_lantern(k, v, 1.05, .7, 6)


# ---------- boats and ice ----------
def harbor_boat(k):
    """An old wooden fishing boat, lived in for the winter: a warm wheelhouse, a furled sail and lights in the rigging. The water is at z = 0."""
    hull, low = Hull(6.6, 2.15, 1.12, stern=.5, sheer=.42, rake=.55, full=.62), -.42; deck = lambda t: hull.rail_z(t) - .22; T = [i / 10 for i in range(11)]
    with k.at(0, 0, low):
        x0, x1, w, z0 = -2.15, -.45, .68, deck(.4) - .05; z1 = z0 + 1.32; m, top = .05, 5.7; head = Vector((m - .10, 0, top - .12)); bow, stern = hull.at(1, 1), hull.at(0, 1)
        with Shapes(k) as p:
            for u0, u1, c in ((0, .50, RED), (.50, .86, '#f1ead9'), (.86, 1., 'teal')):
                R = [[hull.at(t, u) for t in T] for u in ((u0, (u0 + u1) / 2, u1) if u1 - u0 > .3 else (u0, u1))]; p.grid(R, c, 'wood', 50)
                p.grid([[Vector((v.x, -v.y, v.z)) for v in r[::-1]] for r in R], c, 'wood', 50)
            R = [hull.at(0, u) for u in (0, .4, .75, 1)]; p.put(R + [Vector((v.x, -v.y, v.z)) for v in R[::-1]], [tuple(range(8))], 'teal'); v = hull.at(0, 1)
            p.box(v.x, v.x + .10, v.y, -v.y, deck(0) - .05, v.z + .06, WORN)
            p.grid([[(hull.at(t, .92).x, -hull.at(t, .92).y * f, deck(t)) for t in T] for f in (-1, 0, 1)], TIMBER, 'wood')
            for s in (-1, 1):
                L = [hull.at(t, 1) for t in T]; p.rail([(v.x, s * v.y, v.z + .02) for v in L], .10, .08, WORN, sides='tlr')
                p.grid([[(v.x, -s * max(abs(v.y), .01), v.z) for v in [hull.at(t, u, .06) for t in T][::-s]] for u in (.74, 1)], 'teal', 'wood')
            p.rail([Vector((v.x + .02, 0, v.z)) for v in (hull.at(1, u) for u in (0, .5, 1.))] + [Vector((bow.x + .06, 0, bow.z + .16))], .09, .08, WORN, up=(1, 0, 0), sides='tlr')
            p.drift(hull.L * .33, 0, deck(.84) - .02, 1.5, .95, .24, seed=4, sharp=2.2); p.drift(-hull.L * .43, .10, deck(.08) - .02, .60, .95, .18, seed=6, sharp=2.4)
            # the wheelhouse
            p.box(x0, x1, -w, w, z0, z1, '#c98a4a', 'boards', skip='tu')
            [p.beam((x, s * w, z0), (x, s * w, z1), .11, .11, TRIM, caps=(0, 0)) for x in (x0, x1) for s in (-1, 1)]
            X, W = (x0 - .22, x1 + .30), w + .16; p.grid([[(x, v * W, z1 + h) for x in X] for v, h in ((-1, 0), (0, .10), (1, 0))], 'teal', 'wood')
            [p.board((x, -s * W, z1 - .03), (x, s * W, z1 - .03), .10, .04, (s, 0, 0), TRIM) for x, s in ((X[0], -1), (X[1], 1))]
            [p.board((X[0], s * W, z1 - .03), (X[1], s * W, z1 - .03), .10, .04, (0, s, 0), TRIM) for s in (-1, 1)]
            p.drift(sum(X) / 2, 0, z1 + .04, X[1] - X[0] + .12, 2 * W + .10, .34, seed=8, n=14, sharp=4.5)
            p.log((-1.75, .36, z1), (-1.75, .36, z1 + .72), .06, 'char', m='metal', n=6)
            p.log((-1.75, .36, z1 + .74), (-1.75, .36, z1 + .84), .11, 'char', m='metal', n=6, k2=.4)
            p.box(.45, 1.75, -.50, .50, deck(.6) - .05, deck(.6) + .34, TRIM, 'boards', skip='u'); p.drift(1.10, 0, deck(.6) + .33, 1.42, 1.12, .20, seed=9, n=12, sharp=4.5)
            p.log((m, 0, deck(.5) - .1), (m - .12, 0, top), .085, 'pine', n=6, segs=3, k2=.6); p.log((m, 0, z1 + .42), (-3.0, 0, z1 + .30), .05, 'pine', n=5)
            p.rope([(m - .10 - 2.55 * i / 6, .02 * math.sin(i * 2.1), z1 + .54 - .02 * i) for i in range(7)], [.07, .12, .15, .15, .14, .11, .06], '#c96a45', 6, 'cloth', 0)
            p.ridge([(m - .3 - 2.2 * i / 5, 0, z1 + .66 - .02 * i) for i in range(6)], .26, .13, 3)
            [p.rope([(m - .10 - 2.55 * f, .16 * math.cos(a), z1 + .52 + .16 * math.sin(a)) for a in (j * math.tau / 6 for j in range(6))], .02, TRIM, 3, curve=0, closed=True, up=(1, 0, 0)) for f in (.2, .5, .8)]
            for s in (-1, 1): p.rope([(m - .3, s * hull.B * .47, hull.rail_z(.5)), head], .016, 'char', 3, curve=0)
            for x, s in ((-1.9, -1), (.35, -1), (-.8, 1), (1.5, 1)):
                y = s * (hull.B * .50 + .07) * (1 if abs(x) < 1.2 else .93)
                p.rope([(x + .18 * math.cos(a), y, .78 + .18 * math.sin(a)) for a in (j * math.tau / 8 for j in range(8))], .065, 'rubber', 4, 'plain', 0, True, up=(0, 1, 0))
                p.log((x, y, .95), (x, y - s * .06, 1.16), .015, 'hay', n=3)
            lifebuoy(p, -1.30, -w + .01, z0 + .27, .18)
        for s in (0, 180):
            with k.at((x0 + x1) / 2, 0, 0, rz=s): [pane(k, e * .42, z0 + .56, .56, .50, 1, 1, -w, 'home', cap=False, sill=False, snow=False, fw=.07) for e in (-1, 1)]
        with k.at(x1, 0, 0, rz=90): [pane(k, e * .32, z0 + .58, .46, .48, 1, 1, 0, 'home', cap=False, sill=False, snow=False, fw=.07) for e in (-1, 1)]
        with k.at(x0, 0, 0, rz=-90): plank_door(k, 0, z0 + .06, .62, 1.14, 0, 'teal', posts=False, brace=False)
        k.lamp(x1 + .5, 0, z0 + .95, 4.2, 'lamp', .5, .08, 0); k.spot('smoke', -1.75, .36, z1 + .95)
        lights_on_a_line(k, (bow.x + .04, 0, bow.z + .10), head, .25, 10, every=5); lights_on_a_line(k, head, (stern.x - .02, 0, stern.z + .75), .35, 10, every=5)
        with Shapes(k) as p: p.beam((stern.x + .02, 0, stern.z - .1), (stern.x - .03, 0, stern.z + .82), .05, .05, TRIM)

def boats(k):
    """Everything that floats rocks on its own, so each boat is its own node."""
    white = [(0, .42, RED), (.42, .82, TRIM), (.82, 1, 'teal')]; pine = [(0, .42, TAR), (.42, .82, '#d09552'), (.82, 1, TRIM)]; green = [(0, .42, RED), (.42, .82, 'teal'), (.82, 1, TRIM)]
    with k.node('boat_big', (-44.75, -14.3, 0), (0, 0, 86)): harbor_boat(k)
    with k.node('boat1', (-44.75, -7.9, 0), (0, 0, 76)), k.at(0, 0, -.16): rowing_boat(k, Hull(3.5, 1.36, .52), white, seed=1); small_lantern(k, (.84, .10, .44), .95, .6, 4.5)
    with k.node('boat2', (-42.85, 1.42, 0), (0, 0, 181)), k.at(0, 0, -.16): rowing_boat(k, Hull(3.4, 1.32, .50), pine, seed=2)
    with k.node('boat3', (-44.7, 6.35, 0), (0, 0, 190)), k.at(0, 0, -.16): rowing_boat(k, Hull(3.4, 1.32, .50, sheer=.24), green, seed=3)
    with Shapes(k) as p:                                                                       # mooring lines
        for a, b, s in (((-44.5, -11.1, .95), (-43.1, -13.3, 1.05), .16), ((-44.9, -17.4, .80), (-43.1, -17.0, .72), .10), ((-44.35, -6.3, .55), (-43.95, -6.0, 1.00), .06), ((-46.35, 6.15, .60), (-46.70, 5.50, 1.05), .06)):
            a, b = Vector(a), Vector(b); p.rope([a, a.lerp(b, .5) - Vector((0, 0, s)), b], .02, 'hay', 3)

def frozen_edges(k):
    """Ice where the current is slow: closed at the head of the river, broken plates along the banks, dark open water in the middle."""
    def cover(x, y):
        head = smooth(10.8, 16.0, y + 1.2 * math.sin(x * .8)); west = 1 - smooth(.6, 2.7 + .8 * math.sin(y * .55), x + 54.05)
        quay = .6 * (1 - smooth(.1, 1.0 + .5 * math.sin(y * .9), -41.7 - x)) * (y < 11) * (math.sin(y * .75 + 1) > -.2)
        return float(max(head, west, quay)) if g(x, y) < .12 else 0
    with Shapes(k) as p:
        broken_ice(p, scatter(-54.9, -50.0, -19.5, 13.0, 1.9, 1), cover, .40, 1); broken_ice(p, scatter(-55.0, -40.4, 11.6, 24.4, 3.6, 2), cover, .55, 2)
        broken_ice(p, scatter(-43.8, -40.9, -18.8, 11.4, 1.2, 3), lambda x, y: cover(x, y) if y < 10.8 else 0, .35, 3)
        for i, (x, y, w, d, n, h) in enumerate(((-53.2, 8.9, 1.7, 2.8, 16, 1.35), (-53.3, -7.4, 1.4, 2.4, 13, 1.25), (-53.0, -13.0, 1.5, 2.2, 11, 1.3), (-52.4, 14.6, 2.6, 2.6, 18, 1.5), (-47.6, 21.6, 4.2, 1.8, 20, 1.5))):
            reeds(p, x, y, w, d, n, i, h)

def reeds(p, x, y, w, d, n, seed=0, tall=1.3, lean=(.16, .07)):
    """Dry reeds that stand in the ice all winter: a stem, and a plume that hangs over with the wind."""
    q = random.Random(seed)
    for _ in range(n):
        a, r = q.uniform(0, 6.28), math.sqrt(q.random()); o = Vector((x + math.cos(a) * r * w / 2, y + math.sin(a) * r * d / 2, -.05))
        h = tall * q.uniform(.6, 1.1) * (1.1 - .35 * r); t = o + Vector((lean[0] * h + q.gauss(0, .10), lean[1] * h + q.gauss(0, .10), h))
        c = tone(q.choice(('hay', '#d9a758', '#b98a4e')), .10, q); p.log(o, t, .017, c, m='leaf', n=3, k2=.7, caps=(0, 0))
        p.log(t - Vector((0, 0, .04)), t + Vector((.16, .05, .20)), .042, tone('#8f6a52', .10, q), m='leaf', n=3, k2=.2, caps=(1, 0))


# ---------- the lane behind the houses ----------
def lane(k):
    """What stands behind the back doors: benches, kicksleds, milk churns, lamp posts, and lights across the street."""
    k.solid(-37.80, -5.40, .75, .55, h=.6); k.solid(-37.60, .30, .35, h=.6)
    for x, y in ((-38.35, -18.35), (-37.75, -5.05), (-37.72, 3.92), (-36.75, 11.0)): lamp_post(k, x, y, g(x, y))
    with Shapes(k) as p:
        p.bank([(-37.70, 11.45), (-38.20, 11.95), (-38.90, 12.05)], .85, .58, 7, g); p.bank([(-39.9, -18.6), (-39.0, -18.55)], .6, .34, 8, g)
        # snow that somebody shovelled against the walls and into the gaps. It has a little light of its own, because under the eaves of a narrow lane white would look like brown
        for i, (w, h, *path) in enumerate(((.78, .54, (-37.96, -14.42), (-37.95, -14.05), (-37.80, -13.6), (-37.64, -13.2), (-37.63, -12.25)), (.70, .48, (-37.70, -10.95), (-37.63, -10.4), (-37.60, -9.52)),
                                           (.72, .54, (-37.62, -7.20), (-37.63, -5.93)), (.72, .50, (-38.10, -1.58), (-38.02, -1.2), (-37.86, -.75), (-37.73, -.42), (-37.72, -.06)),
                                           (.80, .52, (-37.72, 2.88), (-37.74, 3.5), (-37.80, 4.3), (-37.76, 5.2), (-37.72, 6.2), (-37.70, 7.15)))): p.bank(path, w, h, i + 1, g, wall=True, col='#e6d8fb', glow=.03)
        for x, y, s in ((-37.72, -5.55, 1.05), (-37.98, -5.35, .95), (-37.60, .30, 1.05)): milk_churn(p, x, y, g(x, y) - .02, s)
    with k.at(-37.70, -16.45, g(-37.70, -16.45), rz=90): bench(k, 1.05); k.solid(0, .05, 1.05, .5, h=.9)
    with k.at(-37.32, 8.20, g(-37.32, 8.20), rz=90): bench(k, 1.1, 'duck'); k.solid(0, .05, 1.1, .5, h=.9)
    ice_lantern(k, -37.60, -17.35, g(-37.60, -17.35)); cat(k, -37.62, -15.52, g(-37.62, -15.52) - .01, 10)
    with k.at(-37.62, -3.98, g(-37.62, -3.98), rz=96): kicksled(k, RED, 'mustard'); k.solid(-.1, 0, 1.3, .5, h=.9)
    with k.at(-37.10, 10.75, g(-37.10, 10.75), rz=64): kicksled(k, 'teal'); k.solid(-.1, 0, 1.3, .5, h=.9)
    oat_sheaf(k, -38.05, -.95, g(-38.05, -.95), 2.3)
    # lights from gable to gable, 4.6 m above the street, because the camera that follows a car has to pass under them
    hook, spike, a, b = (-37.55, -7.95, 7.26), Vector((-38.0, -2.92, 8.28)), (-33.87, -6.75, 7.12), (-34.02, -1.5, 7.32); up = Vector((0, 0, 1))
    with Shapes(k) as p: p.log(spike - up * 1.2, spike + up * .10, .035, 'char', m='metal', n=5); p.log(spike + up * .10, spike + up * .24, .075, 'gold', m='metal', n=6, k2=.5)
    for u, v, sag in ((hook, a, .10), (spike, a, .35), (spike, b, .28)): lights_on_a_line(k, u, v, sag, every=6)

# a third number is the height of a tree that should not become as tall as it likes
SPRUCES = [(-38.9, 21.2), (-67.2, 19.4), (-70.0, 17.0), (-69.0, 14.6), (-70.2, -7.4), (-66.7, -18.6), (-64.2, -31.4)]
BIRCHES = [(-71.0, 9.5), (-55.6, -25.4, 3.6), (-61.0, -32.4), (-38.5, -29.8)]
BARE = [(-66.0, 22.5), (-65.9, -22.0), (-37.6, -33.4)]
ROAD = [(s, *road_at(s)[:2]) for s in range(200, 320)]
def trees(k):
    """Places for the trees, which are made elsewhere. Cars must be able to pass them, and along the west bank they must not stand in front of the town or where the camera hangs."""
    for name, places in (('tree_spruce', SPRUCES), ('tree_birch', BIRCHES), ('tree_bare', BARE)):
        for i, (x, y, *high) in enumerate(places):
            far, s = min((math.hypot(x - a, y - b), s) for s, a, b in ROAD); assert from_road(x, y) >= 1 and (far >= 8 or not 238 <= s <= 272), f'{name} at {x}, {y} is in the way'
            k.spot(name, x, y, g(x, y) - .03, i * 73 % 360)
            if high: k.meta['spots'][-1]['h'] = high[0]

PARTS = (quay_wall, fish_shop, net_shed, great_store, chocolate_shop, boat_store, log_store, tall_house, little_store, boathouse, waterside, boats, frozen_edges, lane, trees)
if __name__ == '__main__':
    k = Kit('river')
    for draw in PARTS: draw(k)
    peel(k, seen_from); k.save()
